#!/usr/bin/env node
// Captures the System 7.5 and 7.5.5 reference screenshots and the Simple
// Beep recording from Infinite Mac (plan 0018-dbd §3.1, story 0212-rce;
// docs/system7-reference-screenshots.md). A dev tool, not shipped: the
// captures are references, committed in
// `packages/appearance/system7/resources/screenshots/7.5/` and `7.5.5/`
// (never published; resources/README.md).
//
//   node packages/appearance/system7/bin/capture-references.mjs run <out> [--only <names>] [--disk <disk>]
//   node packages/appearance/system7/bin/capture-references.mjs beep <out>
//   node packages/appearance/system7/bin/capture-references.mjs serve <port> <out> [<disk>]
//
// `run` boots the "System 7.5.5" disk and plays the recipe (SCENES) at 256
// colors, then Black & White (set from the Control Strip's Monitor module),
// then the other depths, saving every capture it names to `<out>` as the
// emulator's own 640 x 480 framebuffer (PNG, exact pixels); `--only` keeps
// the scenes whose `<depth>-755-<scene>` name contains one of its
// comma-separated names (plain text, not a pattern). With `--disk "System
// 7.5"` it plays the 7.5 recipe (SCENES_75, the index's files without `755`)
// on that disk instead: 256 colors, then Black & White set from Monitors,
// `--only` matching `<depth>-<scene>` (`bw-controlpanel-monitors` for the
// Monitors captures the switch to Black & White takes). `beep` records Simple
// Beep from SimpleSound and compares it with the package's WAV
// (`compareSimpleBeep`), exiting 1 when they disagree. `serve` boots a disk
// (default "System 7.5", for which it first plays PREPARE_75 and serves
// SCENES_75) and listens on 127.0.0.1:<port> (POST /do, a JSON
// list of steps in the recipe's format; GET /frame, the current frame as
// PNG; GET /scene/<name>/<depth>, one scene; GET /audio, what the emulator
// played since a `["record"]` step, as a WAV; GET /quit), to work out a new
// scene step by step.
//
// Every output path is resolved against the working directory; nothing is
// written anywhere else: a capture's name is letters, digits, `_`, `.` and
// `-` only (`captureFileName`), so `<name>.png` stays in `<out>`, and
// `serve` refuses a request a web page sends (`refusedCaptureRequest`: an
// `Origin` header, or a `Sec-Fetch-Site` other than `none`), so a page open
// in the developer's browser cannot drive the emulator. Requires the repo's Playwright (a devDependency of
// the workspace root) and its headless Chromium, and a network connection
// to infinitemac.org.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { captureFileName, refusedCaptureRequest } from "./captureSafety.mjs";

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), "../../../../..");
const { chromium } = createRequire(join(REPO_ROOT, "package.json"))(
	"playwright",
);

/** Infinite Mac's `disk` on its default machine, embedded. */
export const emulatorUrl = (disk = "System 7.5") =>
	`https://infinitemac.org/embed?disk=${encodeURIComponent(disk).replaceAll("%20", "+")}&machine=Quadra+650&infinite_hd=false&saved_hd=true&screen_update_messages=true&screen_update_interval=100&screenSize=640x480`;

// Runs in the page before the embed loads: keeps the latest framebuffer the
// emulator posts (`emulator_screen`, RGBA 640 x 480) with a counter, so a
// capture can wait for a frame drawn after its last input; and taps every
// node connected to the audio destination, so `/record` can keep the
// emulator's output as it plays (Float32, the context's rate, channel 0).
const PAGE_INIT = () => {
	window.__frames = 0;
	window.addEventListener("message", (event) => {
		if (event.data?.type === "emulator_screen") {
			window.__frame = event.data;
			window.__frames++;
		}
	});
	window.__audio = { recording: false, rate: 0, chunks: [] };
	const connect = AudioNode.prototype.connect;
	const tapped = new WeakSet();
	AudioNode.prototype.connect = function (target, ...rest) {
		if (target instanceof AudioDestinationNode && !tapped.has(this)) {
			tapped.add(this);
			const context = this.context;
			const tap = context.createScriptProcessor(4096, 1, 1);
			const mute = context.createGain();
			mute.gain.value = 0;
			window.__audio.rate = context.sampleRate;
			tap.onaudioprocess = (e) => {
				if (window.__audio.recording)
					window.__audio.chunks.push(
						Float32Array.from(e.inputBuffer.getChannelData(0)),
					);
			};
			connect.call(this, tap);
			connect.call(tap, mute);
			connect.call(mute, context.destination);
		}
		return connect.call(this, target, ...rest);
	};
};

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Infinite Mac's yellow welcome note (Stickies), #FFFF99 in color. */
const yellow = ([r, g, b]) => r > 200 && g > 200 && b < r - 50;
const same = (a, b) => a.every((v, i) => v === b[i]);

/** The emulator: a page, its canvas's origin, and the input helpers. */
export async function bootEmulator({ disk, log = () => {} } = {}) {
	const browser = await chromium.launch({
		headless: true,
		args: ["--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
	});
	const page = await browser.newPage({
		viewport: { width: 700, height: 620 },
		deviceScaleFactor: 1,
	});
	await page.addInitScript(PAGE_INIT);
	await page.goto(emulatorUrl(disk));
	const canvas = page.locator("canvas").first();
	await canvas.waitFor({ timeout: 120_000 });
	const box = await canvas.boundingBox();
	if (!box) throw new Error("the emulator canvas has no box");
	const at = (x, y) => [box.x + x, box.y + y];
	const frames = () => page.evaluate(() => window.__frames);
	const emulator = {
		out: ".",
		browser,
		page,
		frames,
		/** The latest frame as PNG bytes (after one drawn later than `after`). */
		async frame(after = -1) {
			for (let i = 0; i < 100 && (await frames()) <= after; i++)
				await sleep(50);
			const base64 = await page.evaluate(async () => {
				const f = window.__frame;
				const canvas = new OffscreenCanvas(f.width, f.height);
				canvas
					.getContext("2d")
					.putImageData(
						new ImageData(new Uint8ClampedArray(f.data), f.width, f.height),
						0,
						0,
					);
				const blob = await canvas.convertToBlob({ type: "image/png" });
				const bytes = new Uint8Array(await blob.arrayBuffer());
				let s = "";
				for (const b of bytes) s += String.fromCharCode(b);
				return btoa(s);
			});
			return Buffer.from(base64, "base64");
		},
		async step(step) {
			const [kind, ...args] = Array.isArray(step) ? step : [step];
			switch (kind) {
				// The emulated pointer follows the host's with a lag: every move
				// waits for it to arrive before the next press.
				case "move":
					await page.mouse.move(...at(args[0], args[1]), {
						steps: args[2] ?? 4,
					});
					return sleep(args[3] ?? 400);
				case "down":
					return page.mouse.down();
				case "up":
					return page.mouse.up();
				case "click":
					await page.mouse.move(...at(args[0], args[1]), { steps: 4 });
					await sleep(400);
					await page.mouse.down();
					await sleep(args[2] ?? 80);
					return page.mouse.up();
				case "double":
					await page.mouse.move(...at(args[0], args[1]), { steps: 4 });
					await sleep(400);
					for (let i = 0; i < 2; i++) {
						await page.mouse.down();
						await sleep(60);
						await page.mouse.up();
						await sleep(60);
					}
					return;
				case "key":
					return page.keyboard.press(args[0]);
				// A modifier held across other steps (Option-dragging the
				// Control Strip's tab).
				case "keyDown":
					return page.keyboard.down(args[0]);
				case "keyUp":
					return page.keyboard.up(args[0]);
				case "type":
					return page.keyboard.type(args[0], { delay: 60 });
				case "wait":
					return sleep(args[0]);
				// A capture: the first frame drawn after a pause, so it shows
				// what the last input did.
				case "shot": {
					const before = await frames();
					await sleep(args[1] ?? 300);
					writeFileSync(
						join(emulator.out, captureFileName(args[0])),
						await emulator.frame(before),
					);
					return;
				}
				// `n` consecutive frames, for an animation (the menu blink).
				case "burst": {
					let last = await frames();
					for (let i = 1; i <= args[1]; i++) {
						const png = await emulator.frame(last);
						last = await frames();
						writeFileSync(
							join(emulator.out, captureFileName(`${args[0]}-${i}`)),
							png,
						);
					}
					return;
				}
				// Quits Stickies (a note must be in front for Command-Q to
				// reach it), until the welcome note is gone: where it was, the
				// desktop's checkerboard shows again, two neighbors unalike.
				case "quitStickies":
					for (
						let attempt = 0;
						same(await emulator.pixel(500, 80), await emulator.pixel(501, 80));
						attempt++
					) {
						if (attempt === 6) throw new Error("Stickies did not quit");
						await emulator.step(["click", 380, 380]);
						await sleep(1_500);
						await page.keyboard.press("Meta+q");
						await sleep(3_000);
					}
					return;
				case "record":
					return page.evaluate(() => {
						window.__audio.chunks = [];
						window.__audio.recording = true;
					});
				default:
					throw new Error(`unknown step ${kind}`);
			}
		},
		/** What the emulator played since the last `record` step, as samples. */
		async audio() {
			const { rate, samples } = await page.evaluate(() => {
				window.__audio.recording = false;
				const all = window.__audio.chunks.flatMap((c) => Array.from(c));
				return { rate: window.__audio.rate, samples: all };
			});
			return { rate, samples: Float32Array.from(samples) };
		},
		/** The pixel at x, y of the latest frame, as [r, g, b]. */
		pixel: (x, y) =>
			page.evaluate(
				([x, y]) => {
					const f = window.__frame;
					if (!f) return [0, 0, 0];
					const d = new Uint8Array(f.data.buffer ?? f.data);
					const i = (y * f.width + x) * 4;
					return [d[i], d[i + 1], d[i + 2]];
				},
				[x, y],
			),
		/** Waits until the pixel at x, y passes `test`. */
		async waitFor(x, y, test, timeout = 30_000) {
			const end = Date.now() + timeout;
			while (!test(await emulator.pixel(x, y))) {
				if (Date.now() > end)
					throw new Error(
						`timed out waiting for the pixel at ${x},${y} (${await emulator.pixel(x, y)})`,
					);
				await sleep(250);
			}
		},
		close: () => browser.close(),
	};
	log("emulator: booting");
	// Boot ends when Infinite Mac's welcome notes are up (Stickies, the
	// yellow note's face at 500,80); quit Stickies, then wait for the note
	// to go.
	// Mac OS 8 (Platinum's references, story 0214-c61) shows its welcome
	// notes elsewhere, and they are left up: boot ends when the Finder's
	// Platinum menu bar is drawn, its face (#E7E7E7 on screen, the emulator
	// showing #DDDDDD through its display gamma) above its black bottom edge
	// (row 19), which no startup screen draws there.
	if (/^Mac OS 8/.test(disk ?? "")) {
		const face = ([r, g, b]) => r === 0xe7 && g === 0xe7 && b === 0xe7;
		const black = ([r, g, b]) => r === 0 && g === 0 && b === 0;
		await emulator.waitFor(100, 10, face, 180_000);
		await emulator.waitFor(100, 19, black, 30_000);
		// The Finder draws its desktop and the welcome notes after the bar.
		await sleep(5_000);
		await emulator.step(["move", 630, 300]);
		return emulator;
	}
	await emulator.waitFor(500, 80, yellow, 90_000);
	await sleep(3_000);
	await emulator.step(["quitStickies"]);
	await emulator.step(["move", 630, 300]);
	return emulator;
}

/** A 16-bit mono WAV of float samples (-1..1). */
export const wav = (rate, samples) => {
	const data = Buffer.alloc(samples.length * 2);
	for (let i = 0; i < samples.length; i++)
		data.writeInt16LE(
			Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))),
			i * 2,
		);
	const header = Buffer.alloc(44);
	header.write("RIFF", 0, "latin1");
	header.writeUInt32LE(36 + data.length, 4);
	header.write("WAVEfmt ", 8, "latin1");
	header.writeUInt32LE(16, 16);
	header.writeUInt16LE(1, 20);
	header.writeUInt16LE(1, 22);
	header.writeUInt32LE(rate, 24);
	header.writeUInt32LE(rate * 2, 28);
	header.writeUInt16LE(2, 32);
	header.writeUInt16LE(16, 34);
	header.write("data", 36, "latin1");
	header.writeUInt32LE(data.length, 40);
	return Buffer.concat([header, data]);
};

// The recipe. Every scene starts and ends on the Finder's bare desktop, so
// any one can run alone (`--only`); `d` is the depth, `color` (256 colors)
// or `bw` (Black & White), the files' prefix. Coordinates are the
// emulator's, on System 7.5.5's fresh disk (Infinite Mac's "System 7.5.5"),
// whose windows open where they did when the recipe was written. Menus in
// System 7 stay open only while the button is down, so a held menu or
// pressed control is shot with the button down and the pointer moved off it
// where that keeps it held (a menu stays open), then released where nothing
// happens.

const PARK = ["move", 630, 300];
/** Chooses the Apple menu item at `y`. */
const appleMenu = (y) => [
	["move", 22, 10],
	["down"],
	["wait", 600],
	["move", 60, y, 6],
	["move", 120, y, 4],
	["up"],
	["wait", 3_000],
];
/** Opens the control panel at `y` in the Apple menu's Control Panels submenu. */
const controlPanel = (y) => [
	["move", 22, 10],
	["down"],
	["wait", 600],
	["move", 100, 150, 6],
	["move", 230, 150, 6, 900],
	["move", 250, y, 4],
	["up"],
	["wait", 3_000],
];
/** Chooses the item at y in the menu whose title is at x (top of the bar). */
const menuItem = (x, y) => [
	["move", x, 10],
	["down"],
	["wait", 900],
	["move", x - 26, 30, 6],
	["move", x - 26, y, 4],
	["wait", 400],
	["up"],
	["wait", 2_000],
];
/** Holds the menu at x, y open, the pointer off it, and shoots it. */
const heldMenu = (x, y, name) => [
	["move", x, y],
	["down"],
	["wait", 700],
	["move", 400, 300, 8],
	["shot", name],
	["up"],
	["wait", 600],
];
/** Presses at x, y and shoots, then lets go off the control. */
const pressed = (x, y, name) => [
	["move", x, y],
	["down"],
	["wait", 700],
	["shot", name],
	["move", 400, 300, 8],
	["up"],
	["wait", 600],
];
/** Option-drags the Control Strip's tab, at `from` on the strip's row, to `to`. */
const optionDragTab = (from, to) => [
	["keyDown", "Alt"],
	["move", from, 467],
	["down"],
	["wait", 600],
	["move", 300, 467, 8],
	["move", to < 300 ? 100 : 500, 467, 8],
	["move", to, 467, 8],
	["wait", 600],
	["up"],
	["keyUp", "Alt"],
	["wait", 1_500],
];
/** Drags the Save box's name field (row 286) from x to past its text's
 * end, and shoots the selection with the pointer parked. */
const dragTail = (x, name) => [
	["move", x, 286],
	["down"],
	["wait", 300],
	["move", 300, 286, 6],
	["move", 352, 286, 4],
	["wait", 400],
	["up"],
	["wait", 600],
	PARK,
	["shot", name],
];
/** The Control Strip's Monitor module's depths, by their item's y. */
export const DEPTHS = {
	"black-and-white": 347,
	"4-grays": 360,
	"4-colors": 373,
	"16-grays": 386,
	"16-colors": 399,
	"256-grays": 412,
	"256-colors": 425,
	thousands: 438,
};
/** Sets the depth from the Control Strip's Monitor module. */
const setDepth = (depth) => [
	["move", 50, 477],
	["down"],
	["wait", 900],
	["move", 80, DEPTHS[depth], 6],
	["up"],
	["wait", 4_000],
	PARK,
];
/** Opens Macintosh HD's window (an icon view at 191,172 on a fresh disk). */
const openDisk = [
	["double", 600, 52],
	["wait", 2_500],
];
const deselect = ["click", 300, 440];
/** The Color control panel's Window colors after Standard, in its order. */
const WINDOW_TINTS = [
	"gold",
	"green",
	"turquoise",
	"red",
	"pink",
	"blue",
	"gray",
	"black-and-white",
];
/** Chooses the Window color pop-up's item at `y`. */
const popUpStep = (y) => [
	["move", 300, 141],
	["down"],
	["wait", 800],
	["move", 300, y, 6],
	["up"],
	["wait", 1_500],
];
export const SCENES = {
	// The Application menu's title (the Finder's icon) closed and open.
	appmenu: (d) => [
		PARK,
		["shot", `${d}-755-appmenu-closed`],
		...heldMenu(616, 10, `${d}-755-appmenu-open`),
	],
	// The Control Strip at rest, a module pressed (its menu open) and the
	// collapse box pressed.
	controlstrip: (d) => [
		PARK,
		["shot", `${d}-755-controlstrip`],
		...heldMenu(120, 477, `${d}-755-controlstrip-module-pressed`),
		...pressed(12, 478, `${d}-755-controlstrip-collapse-pressed`),
		PARK,
	],
	// The Control Strip docked at the right edge, Option-dragging its tab
	// there (Control Strip 1.3's own move), then back at the left (story
	// 0214-c61).
	controlstripright: (d) => [
		PARK,
		...optionDragTab(146, 636),
		PARK,
		["shot", `${d}-755-controlstrip-right`],
		...optionDragTab(494, 2),
		PARK,
	],
	// A hidden application (story 0214-c61): Scrapbook in front, Hide
	// Others (the Finder hidden), the Application menu held open, then Show
	// All and Scrapbook closed.
	appmenuhidden: (d) => [
		...appleMenu(276),
		...menuItem(616, 44),
		PARK,
		...heldMenu(616, 10, `${d}-755-appmenu-hidden-app`),
		...menuItem(616, 60),
		["click", 200, 50],
		["wait", 800],
		["key", "Meta+w"],
		["wait", 1_500],
		PARK,
	],
	// Macintosh HD opened, then the window and its list view.
	finder: (d) => [
		...openDisk,
		deselect,
		PARK,
		["shot", `${d}-755-icon-opened-unselected`],
		["click", 316, 180],
		["move", 116, 10],
		["down"],
		["wait", 700],
		["move", 400, 300, 8],
		["shot", `${d}-755-menu-pulldown-view-checkmark`],
		["move", 150, 59, 8],
		["up"],
		["wait", 2_500],
		["click", 221, 256],
		["wait", 1_000],
		PARK,
		["shot", `${d}-755-finder-list-row-selected`],
		...pressed(208, 184, `${d}-755-finder-closebox-pressed`),
		...pressed(431, 184, `${d}-755-finder-zoombox-pressed`),
		// The scroll box dragged off the horizontal bar (y 315-330): the
		// outline follows the pointer to 24 px past the bar, and snaps back
		// at 25, above and below.
		["move", 213, 322],
		["down"],
		["wait", 500],
		["move", 280, 322, 6],
		["move", 280, 354, 4],
		["shot", `${d}-755-scrollbox-drag-24-below`],
		["move", 280, 355, 2],
		["shot", `${d}-755-scrollbox-drag-25-below`],
		["move", 280, 291, 8],
		["shot", `${d}-755-scrollbox-drag-24-above`],
		["move", 280, 290, 2],
		["shot", `${d}-755-scrollbox-drag-25-above`],
		["move", 213, 322, 8],
		["up"],
		["wait", 800],
		// Back to the icon view, so the next depth starts alike.
		["move", 116, 10],
		["down"],
		["wait", 700],
		["move", 150, 43, 8],
		["up"],
		["wait", 2_000],
		["key", "Meta+w"],
		["wait", 1_500],
		deselect,
		PARK,
	],
	// The Clock Options dialog (Date & Time): dimmed checkboxes, pop-ups
	// and a button.
	clockoptions: (d) => [
		...controlPanel(139),
		["click", 378, 279],
		["wait", 3_000],
		PARK,
		["shot", `${d}-755-dialog-clockoptions`],
		["click", 437, 345],
		["wait", 1_500],
		["key", "Meta+w"],
		["wait", 1_500],
		PARK,
	],
	// The Memory control panel: a dimmed pop-up and slider; then its slider
	// dragged (RAM Disk on), put back and RAM Disk off again.
	memory: (d) => [
		...controlPanel(347),
		PARK,
		["shot", `${d}-755-controlpanel-memory`],
		["click", 173, 320],
		["wait", 800],
		["move", 268, 312],
		["down"],
		["wait", 500],
		["move", 330, 312, 8],
		["shot", `${d}-755-slider-dragging`],
		["move", 268, 312, 8],
		["up"],
		["wait", 500],
		["click", 173, 334],
		["wait", 800],
		["key", "Meta+w"],
		["wait", 1_500],
		PARK,
	],
	// A note alert: Energy Saver on a machine it does not support.
	energysaver: (d) => [
		...controlPanel(187),
		PARK,
		["shot", `${d}-755-alert-note-energysaver`],
		["click", 459, 181],
		["wait", 1_500],
		PARK,
	],
	// Stickies' notes: a size box on a window without scroll bars.
	stickies: (d) => [
		...appleMenu(312),
		["wait", 2_000],
		PARK,
		["shot", `${d}-755-stickies-notes`],
		["quitStickies"],
		PARK,
	],
	// A chosen menu item's blink (General Controls' default, three).
	menublink: (d) => [
		["move", 232, 10],
		["down"],
		["wait", 700],
		["move", 250, 27, 6],
		["up"],
		["burst", `${d}-755-menu-blink`, 8],
		PARK,
	],
	// Scrapbook: a no-grow window's horizontal scroll bar, active, its boxes
	// pressed, and inactive.
	scrapbook: (d) => [
		...appleMenu(276),
		PARK,
		["shot", `${d}-755-scrapbook-active`],
		...pressed(35, 56, `${d}-755-scrapbook-closebox-pressed`),
		...pressed(398, 56, `${d}-755-scrapbook-zoombox-pressed`),
		deselect,
		PARK,
		["shot", `${d}-755-scrapbook-inactive`],
		["click", 200, 50],
		["wait", 1_000],
		["key", "Meta+w"],
		["wait", 1_500],
		PARK,
	],
	// The Label menu with its title dimmed (a control panel in front).
	labeldimmed: (d) => [
		...controlPanel(235),
		...heldMenu(180, 10, `${d}-755-menu-pulldown-label-alldimmed`),
		["key", "Meta+w"],
		["wait", 1_500],
		PARK,
	],
	// The Color control panel's window colors (color only), each on an
	// active document window, then Standard again. A pop-up menu opens with
	// its current item over the box (y 141), so the next tint down is always
	// at 157, the one up at 125.
	tints: (d) =>
		d === "bw"
			? []
			: [
					...openDisk,
					...controlPanel(91),
					...WINDOW_TINTS.flatMap((tint) => [
						...popUpStep(157),
						["click", 316, 180],
						["wait", 1_000],
						PARK,
						["shot", `color-755-window-tint-${tint}`],
						["click", 246, 51],
						["wait", 1_000],
					]),
					...WINDOW_TINTS.flatMap(() => popUpStep(125)),
					["key", "Meta+w"],
					["wait", 1_500],
					["key", "Meta+w"],
					["wait", 1_500],
					deselect,
					PARK,
				],
	// The stop alert for erasing the startup disk.
	erasedisk: (d) => [
		["click", 600, 52],
		["move", 232, 10],
		["down"],
		["wait", 700],
		["move", 250, 91, 6],
		["up"],
		["wait", 2_000],
		PARK,
		["shot", `${d}-755-alert-stop-erasedisk`],
		["key", "Enter"],
		["wait", 1_500],
		deselect,
		PARK,
	],
	// Two routes tried for a dimmed checked checkbox (story 0212-rce): Get
	// Info on a locked application while it runs (SimpleText, in Apple
	// Extras), and on a locked item in the Trash (CPU Energy Saver). Both
	// draw the Locked box checked and enabled, so 7.5.5 shows none here
	// either (docs/system7-reference-screenshots.md, "Not captured"). Each
	// item is unlocked again and the Trash emptied of it (Put Away), so the
	// scenes after it start alike.
	lockedgetinfo: (d) => [
		...openDisk,
		["double", 235, 288],
		["wait", 3_000],
		// Lock SimpleText, launch it, and Get Info on it from the Finder.
		["click", 70, 240],
		["key", "Meta+i"],
		["wait", 2_500],
		["click", 22, 320],
		["wait", 800],
		["key", "Meta+w"],
		["wait", 1_500],
		["double", 70, 240],
		["wait", 5_000],
		["click", 605, 320],
		["wait", 2_500],
		["click", 70, 240],
		["key", "Meta+i"],
		["wait", 2_500],
		PARK,
		["shot", `${d}-755-getinfo-locked-running-app`],
		["key", "Meta+w"],
		["wait", 1_500],
		// Quit SimpleText (its icon brings it forward), then unlock it.
		["double", 70, 240],
		["wait", 2_500],
		["key", "Meta+q"],
		["wait", 2_500],
		["click", 70, 240],
		["key", "Meta+i"],
		["wait", 2_500],
		["click", 22, 320],
		["wait", 800],
		["key", "Meta+w"],
		["wait", 1_500],
		// Lock CPU Energy Saver, drag it to the Trash, and Get Info on it
		// there.
		["click", 327, 140],
		["key", "Meta+i"],
		["wait", 2_500],
		["click", 22, 293],
		["wait", 800],
		["key", "Meta+w"],
		["wait", 1_500],
		["move", 327, 140],
		["down"],
		["wait", 300],
		["move", 450, 145, 10],
		["move", 600, 150, 10, 800],
		["up"],
		["wait", 2_500],
		["double", 600, 150],
		["wait", 3_000],
		["click", 190, 420],
		["key", "Meta+i"],
		["wait", 2_500],
		PARK,
		["shot", `${d}-755-getinfo-locked-in-trash`],
		["key", "Meta+w"],
		["wait", 1_500],
		// Put it away, close the Trash, and unlock it where it was.
		["key", "Meta+y"],
		["wait", 2_500],
		["key", "Meta+w"],
		["wait", 1_500],
		["click", 327, 140],
		["key", "Meta+i"],
		["wait", 2_500],
		["click", 22, 293],
		["wait", 800],
		["key", "Meta+w"],
		["wait", 1_500],
		["key", "Meta+w"],
		["wait", 1_500],
		["key", "Meta+w"],
		["wait", 1_500],
		deselect,
		PARK,
	],
	// The Standard File box (SimpleText's Open), over SimpleText. Last in
	// each pass: opening a document adds Recent Documents to the Apple menu,
	// which moves the items below it.
	standardfile: (d) => [
		...openDisk,
		["double", 235, 232],
		["wait", 5_000],
		["key", "Meta+o"],
		["wait", 2_500],
		PARK,
		["shot", `${d}-755-dialog-standardfile-layout`],
		["key", "Meta+Period"],
		["wait", 1_500],
		["key", "Meta+q"],
		["wait", 2_500],
		["key", "Meta+w"],
		["wait", 1_500],
		deselect,
		PARK,
	],
	// A text field's selection that runs from mid-text to its end (story
	// 0217-etx): SimpleText's Save box over a new document, its name
	// ("untitled") dragged from before its fourth character ("i"), then its
	// second ("n"), to past its end; then the box canceled and SimpleText
	// quit without saving. After the Standard File box, which also opens a
	// document.
	textfieldtail: (d) => [
		...openDisk,
		["double", 235, 232],
		["wait", 5_000],
		["key", "Meta+n"],
		["wait", 2_500],
		["type", "hello"],
		["wait", 800],
		["key", "Meta+s"],
		["wait", 3_000],
		...dragTail(187, `${d}-755-textfield-tail-selection`),
		...dragTail(172, `${d}-755-textfield-tail-selection-second`),
		["key", "Meta+Period"],
		["wait", 1_500],
		["key", "Meta+q"],
		["wait", 2_500],
		// The save-changes alert's Don't Save.
		["click", 255, 189],
		["wait", 3_000],
		["key", "Meta+w"],
		["wait", 1_500],
		deselect,
		PARK,
	],
	// SimpleText's save-changes caution alert (Quit with an edited untitled
	// document), the alert the System 7 alert layout is measured from:
	// icon, text and button insets (EVIDENCE.md, "Alert layout").
	savechanges: (d) => [
		...openDisk,
		["double", 235, 232],
		["wait", 5_000],
		["key", "Meta+n"],
		["wait", 2_500],
		["type", "hello"],
		["wait", 800],
		["key", "Meta+q"],
		["wait", 2_500],
		PARK,
		["shot", `${d}-755-alert-caution-savechanges`],
		// Don't Save.
		["click", 255, 189],
		["wait", 3_000],
		["key", "Meta+w"],
		["wait", 1_500],
		deselect,
		PARK,
	],
};

// The System 7.5 recipe (Infinite Mac's "System 7.5" disk, 7.5 of 1994):
// the files the index lists without `755` in their names, each scene at
// 256 colors (`color-`) and Black & White (`bw-`), as the scenes of
// SCENES are. Coordinates are the emulator's on 7.5's fresh disk after
// PREPARE_75. 7.5 has no Control Strip on the Quadra 650, so the depth is
// set from the Monitors control panel (monitorsBw75), which is then left
// open, dragged almost off the screen's bottom right corner: the emulator's
// page crashes shortly after Monitors is closed (after a depth change, and
// in the run that wrote this recipe without one too). The color pass's
// `monitors` scene leaves it there already; the switch drags it back.

/** Chooses the Apple menu item at `y` (7.5's Apple menu). */
const appleMenu75 = (y) => [
	["move", 22, 10],
	["down"],
	["wait", 600],
	["move", 60, y, 6],
	["move", 100, y, 4],
	["up"],
	["wait", 3_000],
];
/** The Apple menu's Control Panels item, its submenu's items by y. */
const CONTROL_PANELS_75 = 132;
/** Opens the control panel at `y` in the Control Panels submenu. */
const controlPanel75 = (y) => [
	["move", 22, 10],
	["down"],
	["wait", 600],
	["move", 100, CONTROL_PANELS_75, 6],
	["move", 230, CONTROL_PANELS_75, 6, 900],
	["move", 250, y, 4],
	["up"],
	["wait", 3_500],
];
/** Holds the menu whose title is at x, y open with the pointer on the item
 * at `itemY` (highlighted), and shoots it. */
const heldItem = (x, itemY, name) => [
	["move", x, 10],
	["down"],
	["wait", 700],
	["move", x + 10, 30, 6],
	["move", x + 10, itemY, 4],
	["shot", name],
	["move", 400, 470, 8],
	["up"],
	["wait", 600],
];
/** Presses at x, y, shoots, then lets go off the control (at 600, 470: the
 * desktop below every window the recipe opens). */
const pressedOff = (x, y, name) => [
	["move", x, y],
	["down"],
	["wait", 700],
	["shot", name],
	["move", 600, 470, 8],
	["up"],
	["wait", 600],
];
/** Opens Macintosh HD's window (48,81 after PREPARE_75). */
const openDisk75 = [
	["double", 600, 52],
	["wait", 2_500],
];
/** Closes the front window. */
const closeWindow = [
	["key", "Meta+w"],
	["wait", 1_500],
];
/** The Finder's View menu item at `y` (by Icon 43, by Name 59). */
const viewBy75 = (y) => [
	["move", 131, 10],
	["down"],
	["wait", 700],
	["move", 150, 30, 6],
	["move", 150, y, 4],
	["wait", 300],
	["up"],
	["wait", 2_500],
];
/** Scrolls the Control Panels window (8,28) to its top (its up arrow held),
 * or so the Sound icon's frame sits at 280,124: from the top, the scroll
 * box dragged 94 px down (the Finder's arrows scroll by 16 px, with a
 * repeat that makes clicks uneven; a drag is exact). */
const controlPanelsToTop = [
	["move", 404, 72],
	["down"],
	["wait", 5_000],
	["up"],
	["wait", 1_500],
];
const controlPanelsToSound = [
	...controlPanelsToTop,
	["move", 404, 88],
	["down"],
	["wait", 500],
	["move", 404, 182, 6],
	["wait", 600],
	["up"],
	["wait", 1_500],
];

/** Run once after boot: Macintosh HD's window moved to 48,81 and sized to
 * 381 x 217 (the frame's right and bottom lines at 427 and 297), where the
 * 7.5 captures show it; the Finder keeps it there for the session. */
export const PREPARE_75 = [
	...openDisk75,
	["move", 100, 36],
	["down"],
	["wait", 500],
	["move", 140, 90, 8],
	["wait", 500],
	["up"],
	["wait", 1_500],
	["move", 380, 190],
	["down"],
	["wait", 500],
	["move", 421, 291, 8],
	["wait", 500],
	["up"],
	["wait", 2_000],
	...closeWindow,
	deselect,
	PARK,
];

/** Monitors brought forward (Apple menu > Control Panels > Monitors) and,
 * when the color pass left it away (`away`), dragged back to 100,42 by its
 * title bar, the inverse of MONITORS_AWAY_75; then Black & White. */
export const monitorsBw75 = (away) => [
	...controlPanel75(427),
	...(away
		? [
				["move", 620, 465],
				["down"],
				["wait", 500],
				["move", 400, 300, 8],
				["move", 128, 51, 8],
				["wait", 500],
				["up"],
				["wait", 1_500],
			]
		: []),
	["click", 195, 86],
	["wait", 5_000],
	PARK,
];
/** Monitors, still in front after the switch: its own captures. */
const MONITORS_SHOTS_75 = [
	["shot", "bw-controlpanel-monitors-bw"],
	...heldMenu(90, 10, "bw-menu-pulldown-edit-cdev"),
	...heldMenu(53, 10, "bw-menu-pulldown-file-cdev"),
	...heldMenu(179, 10, "bw-menu-pulldown-label-alldimmed"),
	...pressedOff(119, 56, "bw-controlpanel-closebox-pressed"),
	PARK,
];
/** Monitors dragged by its title bar (just right of the close box) toward
 * the screen's bottom right corner, almost off screen (its title bar's left
 * end left showing at 592,456), and the Finder brought forward. The pointer
 * stops at 620,465: DragWindow cancels a drag the pointer ends outside the
 * screen inset by a few pixels. */
const MONITORS_AWAY_75 = [
	["move", 128, 51],
	["down"],
	["wait", 500],
	["move", 400, 300, 8],
	["move", 620, 465, 8],
	["wait", 500],
	["up"],
	["wait", 1_500],
	deselect,
	PARK,
];

/** The Finder's menu titles' x (7.5's menu bar). */
const FILE = 53;
const EDIT = 90;
const VIEW = 131;
const LABEL = 179;
const SPECIAL = 232;
const HELP = 588;
export const SCENES_75 = {
	// The desktop and the Finder's menus with no window open: in color with
	// Saved HD selected (the Label menu's checkmark), in 1-bit with nothing
	// selected.
	menus: (d) => [
		...(d === "color"
			? [
					["click", 590, 194],
					PARK,
					["shot", "color-desktop-menubar-icons"],
					...heldMenu(LABEL, 10, "color-menu-pulldown-label"),
					deselect,
					PARK,
				]
			: [
					deselect,
					PARK,
					["shot", "bw-desktop-menubar-icons"],
					...heldMenu(LABEL, 10, "bw-menu-pulldown-label"),
				]),
		...heldMenu(EDIT, 10, `${d}-menu-pulldown-edit`),
		...heldItem(EDIT, 123, `${d}-menu-pulldown-edit-highlight`),
		...heldMenu(FILE, 10, `${d}-menu-pulldown-file`),
		...(d === "color" ? heldMenu(VIEW, 10, "color-menu-pulldown-view") : []),
		...heldMenu(SPECIAL, 10, `${d}-menu-pulldown-special`),
		PARK,
	],
	// Macintosh HD selected and opened (its window open in front).
	iconopened: (d) => [
		...openDisk75,
		PARK,
		["shot", `${d}-desktop-icon-selected-opened`],
		...closeWindow,
		deselect,
		PARK,
	],
	// Macintosh HD's window (fits), then the System Folder's over it, as
	// icons, then as a list: its disclosure triangle, scroll arrows and box
	// pressed, scrolled, inactive, and both windows inactive.
	finder: (d) => [
		...openDisk75,
		PARK,
		["shot", `${d}-finder-window-fits-active`],
		...(d === "bw"
			? [
					...pressedOff(66, 95, "bw-closebox-pressed"),
					...pressedOff(418, 95, "bw-zoombox-pressed"),
				]
			: []),
		["double", 335, 150],
		["wait", 3_000],
		PARK,
		["shot", `${d}-finder-window-fits-iconview-over-inactive`],
		...viewBy75(59),
		PARK,
		["shot", `${d}-finder-list-scrollable-active`],
		...pressedOff(22, 95, `${d}-disclosure-pressed`),
		["click", 18, 90],
		["wait", 2_500],
		PARK,
		["shot", `${d}-disclosure-expanded`],
		["click", 18, 90],
		["wait", 2_000],
		...pressedOff(364, 79, `${d}-scrollarrow-up-pressed`),
		["move", 358, 88],
		["down"],
		["wait", 500],
		["move", 358, 180, 8],
		["shot", `${d}-scrollbox-dragging`],
		["move", 358, 88, 8],
		["wait", 300],
		["up"],
		["wait", 800],
		...pressedOff(364, 274, `${d}-scrollarrow-down-pressed`),
		PARK,
		["shot", `${d}-finder-list-scrollable-active-2`],
		["click", 400, 200],
		["wait", 1_000],
		PARK,
		["shot", `${d}-finder-list-scrollable-inactive`],
		deselect,
		["wait", 800],
		PARK,
		["shot", `${d}-two-inactive-windows-desktop-active`],
		["click", 200, 37],
		["wait", 1_000],
		...viewBy75(43),
		...closeWindow,
		...closeWindow,
		deselect,
		PARK,
	],
	// The System Folder's list view, its horizontal scroll box dragged off
	// the bar (rows 275-290, its lines included): the outline follows the
	// pointer to 24 px past the bar and snaps back at 25, below and above,
	// as SCENES' `finder` shoots on 7.5.5. Let go where the drag began, so
	// nothing scrolls.
	scrollboxdrag: (d) => [
		...openDisk75,
		["double", 335, 150],
		["wait", 3_000],
		...viewBy75(59),
		["move", 30, 283],
		["down"],
		["wait", 500],
		["move", 100, 283, 6],
		["move", 100, 314, 4],
		["shot", `${d}-scrollbox-drag-24-below`],
		["move", 100, 315, 2],
		["shot", `${d}-scrollbox-drag-25-below`],
		["move", 100, 251, 8],
		["shot", `${d}-scrollbox-drag-24-above`],
		["move", 100, 250, 2],
		["shot", `${d}-scrollbox-drag-25-above`],
		["move", 30, 283, 8],
		["up"],
		["wait", 800],
		...viewBy75(43),
		...closeWindow,
		...closeWindow,
		deselect,
		PARK,
	],
	// The Apple menu with Control Panels' submenu open (the pointer on its
	// item), released there to open the Control Panels folder (icon view,
	// both scroll bars); Sound selected under the Help menu, then the Sound
	// and Views control panels, Views' Font pop-up open.
	controlpanels: (d) => [
		["move", 22, 10],
		["down"],
		["wait", 600],
		["move", 100, CONTROL_PANELS_75, 6],
		["wait", 1_500],
		["shot", `${d}-menu-hierarchical-controlpanels`],
		["up"],
		["wait", 3_500],
		PARK,
		["shot", `${d}-finder-iconview-scrollable-both`],
		...controlPanelsToSound,
		["click", 296, 140],
		["wait", 800],
		...heldMenu(HELP, 10, `${d}-menu-help-and-selected-icon`),
		["double", 296, 140],
		["wait", 3_500],
		PARK,
		["shot", `${d}-controlpanel-sound-slider`],
		...closeWindow,
		["double", 296, 190],
		["wait", 3_500],
		PARK,
		["shot", `${d}-controlpanel-views`],
		...heldMenu(395, 86, `${d}-popup-open-views-font`),
		...closeWindow,
		...controlPanelsToTop,
		...closeWindow,
		deselect,
		PARK,
	],
	// SimpleText: the Read Me full size, its File menu; then a new document
	// (its Size menu), Page Setup with no printer chosen, the Save box (a
	// radio button pressed, the name field's caret), the Open box (its
	// pop-up open, its buttons and checkbox pressed), and Quit's
	// save-changes alert (Don't Save pressed).
	simpletext: (d) => [
		...openDisk75,
		["double", 207, 150],
		["wait", 6_000],
		PARK,
		["shot", `${d}-simpletext-document-active`],
		...heldMenu(FILE, 10, `${d}-menu-simpletext-file`),
		["key", "Meta+n"],
		["wait", 2_500],
		["type", "hello"],
		["wait", 500],
		...(d === "color"
			? heldMenu(171, 10, "color-menu-pulldown-checkmark-outline-sizes")
			: []),
		["move", FILE, 10],
		["down"],
		["wait", 800],
		["move", 80, 30, 6],
		["move", 80, 139, 4],
		["wait", 300],
		["up"],
		["wait", 3_000],
		PARK,
		["shot", `${d}-alert-stop-pagesetup`],
		["key", "Enter"],
		["wait", 1_500],
		["key", "Meta+s"],
		["wait", 3_000],
		PARK,
		["shot", `${d}-dialog-standardfile-save`],
		...pressedOff(448, 286, `${d}-radio-pressed`),
		// TextEdit draws the caret at once and blinks it off after about
		// half a second: shoot right after the click.
		["click", 355, 293],
		["move", 630, 300, 2, 50],
		["shot", `${d}-textfield-caret`, 100],
		["key", "Meta+Period"],
		["wait", 1_500],
		["key", "Meta+o"],
		["wait", 3_000],
		PARK,
		["shot", `${d}-dialog-standardfile-open`],
		["move", 384, 135],
		["down"],
		["wait", 800],
		["move", 400, 300, 8],
		["shot", `${d}-popup-open`],
		["move", 385, 128, 8],
		["shot", `${d}-popup-open-highlight`],
		["move", 600, 470, 8],
		["up"],
		["wait", 800],
		...pressedOff(529, 234, `${d}-button-pressed-cancel`),
		...pressedOff(527, 264, `${d}-button-pressed-default`),
		...pressedOff(227, 289, `${d}-checkbox-pressed`),
		["key", "Meta+Period"],
		["wait", 1_500],
		["key", "Meta+q"],
		["wait", 3_000],
		PARK,
		["shot", `${d}-alert-caution-savechanges`],
		...(d === "bw"
			? pressedOff(296, 197, "bw-button-pressed-dontsave-in-alert")
			: []),
		["click", 255, 189],
		["wait", 3_000],
		...closeWindow,
		deselect,
		PARK,
	],
	// Scrapbook (color): a no-grow window's horizontal scroll bar, active,
	// its close and zoom boxes pressed, and inactive (the desktop clicked).
	scrapbook: (d) =>
		d === "bw"
			? []
			: [
					...appleMenu75(258),
					PARK,
					["shot", "color-scrapbook-active"],
					...pressedOff(36, 56, "color-scrapbook-closebox-pressed"),
					...pressedOff(399, 56, "color-scrapbook-zoombox-pressed"),
					deselect,
					PARK,
					["shot", "color-scrapbook-inactive"],
					["click", 200, 51],
					["wait", 800],
					["key", "Meta+q"],
					["wait", 2_500],
					PARK,
				],
	// Macintosh Guide (Help menu) over Macintosh HD's window, which stays
	// active: a floating window, its close box pressed.
	appleguide: (d) => [
		...openDisk75,
		["move", HELP, 10],
		["down"],
		["wait", 800],
		["move", 560, 40, 6],
		["move", 560, 91, 4],
		["wait", 300],
		["up"],
		["wait", 10_000],
		PARK,
		["shot", `${d}-floating-appleguide`],
		...pressedOff(103, 103, `${d}-floating-closebox-pressed`),
		["click", 100, 100],
		["wait", 2_500],
		...closeWindow,
		deselect,
		PARK,
	],
	// Find File (Apple menu), in 1-bit over Macintosh HD's inactive window,
	// and its "No items were found." alert for "zzqqx".
	findfile: (d) => [
		...(d === "bw" ? openDisk75 : []),
		...appleMenu75(150),
		["wait", 3_000],
		PARK,
		["shot", `${d}-dialog-modeless-findfile`],
		["type", "zzqqx"],
		["wait", 500],
		["key", "Enter"],
		["wait", 8_000],
		PARK,
		["shot", `${d}-alert-findfile-noitems`],
		["key", "Enter"],
		["wait", 1_500],
		["key", "Meta+q"],
		["wait", 3_000],
		...(d === "bw" ? closeWindow : []),
		deselect,
		PARK,
	],
	// File > Sharing… on the System Folder (color: File Sharing is not
	// installed), then Duplicate: the Finder's Copy dialog twice as it runs,
	// its Stop button pressed (color), and the copy, when done, put in the
	// Trash and the Trash emptied (color: its alert, the Trash full).
	copy: (d) => [
		...openDisk75,
		["click", 335, 150],
		["wait", 800],
		...(d === "color"
			? [
					["move", FILE, 10],
					["down"],
					["wait", 800],
					["move", 80, 30, 6],
					["move", 80, 123, 4],
					["wait", 300],
					["up"],
					["wait", 3_000],
					PARK,
					["shot", "color-alert-stop-sharing"],
					["key", "Enter"],
					["wait", 1_500],
				]
			: []),
		["key", "Meta+d"],
		["wait", 1_500],
		PARK,
		["shot", `${d}-dialog-movablemodal-copy-progress`, 100],
		["wait", 2_500],
		["shot", `${d}-dialog-movablemodal-copy-progress-2`, 100],
		...(d === "color"
			? pressedOff(447, 164, "color-button-pressed-stop-in-movablemodal")
			: []),
		["wait", 20_000],
		["move", 358, 166],
		["down"],
		["wait", 400],
		["move", 450, 160, 10],
		["move", 600, 150, 10, 800],
		["up"],
		["wait", 3_000],
		["move", SPECIAL, 10],
		["down"],
		["wait", 700],
		["move", 250, 27, 6],
		["move", 250, 43, 4],
		["wait", 300],
		["up"],
		["wait", 3_000],
		PARK,
		...(d === "color" ? [["shot", "color-alert-caution-emptytrash"]] : []),
		["key", "Enter"],
		["wait", 15_000],
		...closeWindow,
		deselect,
		PARK,
	],
	// The Chooser (color), before Monitors is left open: AppleShare chosen (its alert's OK makes
	// AppleTalk active on restart; its dimmed OK button keeps its ring),
	// AppleTalk made inactive again (OK in the stop alert, then the caution
	// alert), StyleWriter II chosen and the Chooser closed (the printer
	// changed alert). Then StyleWriter II is put in the Trash and the Trash
	// emptied, so no printer is chosen again and Page Setup's alert
	// (`simpletext`) shows in the 1-bit pass too.
	chooser: (d) =>
		d === "bw"
			? []
			: [
					...appleMenu75(114),
					["wait", 2_000],
					["click", 148, 108],
					["wait", 4_000],
					["click", 437, 261],
					["wait", 4_000],
					PARK,
					["shot", "color-chooser-dimmed-default-button"],
					["click", 413, 354],
					["wait", 3_000],
					["click", 437, 261],
					["wait", 3_000],
					PARK,
					["shot", "color-alert-caution-appletalk"],
					["key", "Enter"],
					["wait", 3_000],
					["click", 148, 326],
					["wait", 4_000],
					["click", 101, 67],
					["wait", 3_000],
					PARK,
					["shot", "color-alert-caution-printerchanged"],
					["key", "Enter"],
					["wait", 3_000],
					...openDisk75,
					["double", 335, 150],
					["wait", 3_000],
					["double", 186, 95],
					["wait", 4_000],
					["type", "StyleWriter"],
					["wait", 2_500],
					["move", 232, 188],
					["down"],
					["wait", 400],
					["move", 400, 170, 10],
					["move", 600, 150, 10, 800],
					["up"],
					["wait", 3_000],
					["move", SPECIAL, 10],
					["down"],
					["wait", 700],
					["move", 250, 27, 6],
					["move", 250, 43, 4],
					["wait", 300],
					["up"],
					["wait", 3_000],
					["key", "Enter"],
					["wait", 6_000],
					...closeWindow,
					...closeWindow,
					...closeWindow,
					deselect,
					PARK,
				],
	// Date & Time: the panel, the hour selected with its little arrows, and
	// their up half pressed (it sets the clock forward while held).
	datetime: (d) => [
		...controlPanel75(219),
		PARK,
		["shot", `${d}-controlpanel-datetime`],
		["click", 330, 113],
		["wait", 1_000],
		PARK,
		["shot", `${d}-littlearrows`],
		...pressedOff(438, 112, `${d}-littlearrows-up-pressed`),
		...closeWindow,
		deselect,
		PARK,
	],
	// The Color control panel (Highlight Black & White, Window Standard, the
	// defaults every color capture is shot with) and its Window color pop-up
	// held open.
	color: (d) =>
		d === "bw"
			? []
			: [
					...controlPanel75(171),
					PARK,
					["shot", "color-controlpanel-color-standard"],
					...heldMenu(365, 148, "color-popup-open-window-color"),
					...closeWindow,
					deselect,
					PARK,
				],
	// Monitors at 256 colors, opened from the Apple menu, then brought
	// forward from the Control Panels window (its icon opened behind), then
	// dragged away and left open (MONITORS_AWAY_75): closing Monitors
	// crashes the emulator.
	monitors: (d) =>
		d === "bw"
			? []
			: [
					...controlPanel75(427),
					PARK,
					["shot", "color-controlpanel-monitors-256"],
					...appleMenu75(CONTROL_PANELS_75),
					...controlPanelsToTop,
					["move", 404, 88],
					["down"],
					["wait", 500],
					["move", 404, 148, 6],
					["wait", 600],
					["up"],
					["wait", 1_500],
					["double", 38, 185],
					["wait", 3_500],
					PARK,
					["shot", "color-controlpanel-monitors-opened-icon"],
					...MONITORS_AWAY_75,
					["click", 250, 37],
					["wait", 1_000],
					...controlPanelsToTop,
					...closeWindow,
					deselect,
					PARK,
				],
};

/** Every scene at both depths, then the other depths (color first: a
 * return to 256 colors from Black & White leaves a different palette). */
async function run(out, only, disk = "System 7.5.5") {
	mkdirSync(out, { recursive: true });
	const emulator = await bootEmulator({ disk, log: console.log });
	emulator.out = out;
	const names = only?.split(",").filter(Boolean) ?? [];
	const wanted = (name) =>
		names.length === 0 || names.some((part) => name.includes(part));
	if (disk === "System 7.5") {
		try {
			await run75(emulator, wanted);
		} finally {
			await emulator.close();
		}
		return;
	}
	try {
		for (const d of ["color", "bw"]) {
			if (d === "bw")
				for (const step of setDepth("black-and-white"))
					await emulator.step(step);
			for (const [name, scene] of Object.entries(SCENES)) {
				if (!wanted(`${d}-755-${name}`)) continue;
				console.log(`scene ${d}-${name}`);
				for (const step of scene(d)) await emulator.step(step);
			}
		}
		for (const depth of Object.keys(DEPTHS)) {
			if (depth === "black-and-white" || !wanted(`755-depth-${depth}`))
				continue;
			console.log(`depth ${depth}`);
			for (const step of [
				...setDepth(depth),
				...openDisk,
				PARK,
				["shot", `755-depth-${depth}`],
				["key", "Meta+w"],
				["wait", 1_500],
				deselect,
				PARK,
			])
				await emulator.step(step);
		}
	} finally {
		await emulator.close();
	}
}

/** The 7.5 recipe: PREPARE_75, every scene at 256 colors, then Black &
 * White (Monitors' own captures first, when wanted), then every scene
 * again. */
async function run75(emulator, wanted) {
	const play = async (steps) => {
		for (const step of steps) await emulator.step(step);
	};
	const started = Date.now();
	await play(PREPARE_75);
	for (const d of ["color", "bw"]) {
		if (d === "bw") {
			await play(monitorsBw75(wanted("color-monitors")));
			if (wanted("bw-controlpanel-monitors")) await play(MONITORS_SHOTS_75);
			await play(MONITORS_AWAY_75);
		}
		for (const [name, scene] of Object.entries(SCENES_75)) {
			if (!wanted(`${d}-${name}`)) continue;
			console.log(
				`scene ${d}-${name} (${Math.round((Date.now() - started) / 1000)} s)`,
			);
			await play(scene(d));
		}
	}
	console.log(`done in ${Math.round((Date.now() - started) / 1000)} s`);
}

/**
 * Compares an emulator recording of Simple Beep (float samples, the
 * context's rate) with the package's rendered WAV (8-bit unsigned): the
 * levels of the recording's steady samples, half-cycle by half-cycle, its
 * frequency, and the order of its amplitude steps. The emulator hands its
 * 8-bit stream to the page as 16-bit (each byte doubled), so a float sample
 * is a byte again as its high byte, plus 128.
 */
export const compareSimpleBeep = (recording, rate, wavFile) => {
	const wav = readFileSync(wavFile);
	if (wav.readUInt32LE(24) !== rate)
		throw new Error(
			`the recording is at ${rate} Hz, the WAV at ${wav.readUInt32LE(24)}`,
		);
	const rendered = [...wav.subarray(44, 44 + wav.readUInt32LE(40))];
	const recorded = Array.from(
		recording,
		(v) => (Math.round(v * 32768) >> 8) + 128,
	);
	// Runs of one value: a half cycle, or (a run of 1 to 4) the samples the
	// emulator interpolates at an edge, from its 22,254.5 Hz to 22,050 Hz.
	const halves = (samples) => {
		const out = [];
		for (let i = 0; i < samples.length; ) {
			let j = i;
			while (j < samples.length && samples[j] === samples[i]) j++;
			if (j - i >= 5 && samples[i] !== 128 && samples[i] !== 127)
				out.push({ value: samples[i], at: i, length: j - i });
			i = j;
		}
		return out;
	};
	const rec = halves(recorded);
	const ren = halves(rendered);
	// Each step as its high/low pair, in order, each once.
	const steps = (list) => {
		const out = [];
		for (let i = 0; i + 1 < list.length; i++) {
			const hi = Math.max(list[i].value, list[i + 1].value);
			const lo = Math.min(list[i].value, list[i + 1].value);
			const last = out.at(-1);
			if (!last || last[0] !== hi || last[1] !== lo) out.push([hi, lo]);
		}
		return out.filter(([hi, lo]) => hi - 127 === 127 - lo);
	};
	const recSteps = steps(rec);
	const renSteps = steps(ren);
	// Every recorded step is a rendered one, in the same order (the
	// recording may skip a step its buffer schedule passed over).
	let k = 0;
	for (const step of recSteps) {
		while (k < renSteps.length && renSteps[k].join() !== step.join()) k++;
		if (k === renSteps.length)
			return {
				ok: false,
				why: `recorded step ${step} is not rendered in order`,
				recSteps,
				renSteps,
			};
	}
	// Rising edges, a low half then a high one (samples between the
	// halves, at 127 or 128, decide nothing), over the sound.
	const frequency = (samples) => {
		const rises = [];
		let low = false;
		for (let i = 0; i < samples.length; i++)
			if (samples[i] < 127) low = true;
			else if (samples[i] > 128 && low) {
				rises.push(i);
				low = false;
			}
		return (rate * (rises.length - 1)) / (rises.at(-1) - rises[0]);
	};
	const fRec = frequency(recorded);
	const fRen = frequency(rendered);
	const span = (list) => list.at(-1).at + list.at(-1).length - list[0].at;
	return {
		// Within 0.1%: each edge is placed to the whole sample.
		ok: Math.abs(fRec - fRen) / fRen < 1e-3,
		recSteps,
		renSteps,
		frequency: { recorded: fRec, rendered: fRen },
		halfCycle: {
			recorded: [
				Math.min(...rec.map((h) => h.length)),
				Math.max(...rec.map((h) => h.length)),
			],
			rendered: [
				Math.min(...ren.map((h) => h.length)),
				Math.max(...ren.map((h) => h.length)),
			],
		},
		durationMs: {
			recorded: (span(rec) / rate) * 1000,
			rendered: (span(ren) / rate) * 1000,
		},
	};
};

/** Records Simple Beep from SimpleSound's list and compares it (above). */
async function beep(out) {
	mkdirSync(out, { recursive: true });
	const emulator = await bootEmulator({
		disk: "System 7.5.5",
		log: console.log,
	});
	try {
		for (const step of [
			...appleMenu(294),
			["wait", 2_000],
			["record"],
			["click", 70, 123],
			["wait", 2_500],
		])
			await emulator.step(step);
		const { rate, samples } = await emulator.audio();
		writeFileSync(
			join(out, "755-simple-beep-recording.wav"),
			wav(rate, samples),
		);
		const result = compareSimpleBeep(
			samples,
			rate,
			join(
				REPO_ROOT,
				"packages/appearance/system7/src/assets/sounds/system7/sprites/ClassicyAlertSimpleBeep.wav",
			),
		);
		console.log(JSON.stringify(result, null, 1));
		if (!result.ok) process.exitCode = 1;
	} finally {
		await emulator.close();
	}
}

async function serve(port, out, disk) {
	mkdirSync(out, { recursive: true });
	const emulator = await bootEmulator({ disk, log: console.log });
	emulator.out = out;
	// 7.5's scenes expect Macintosh HD's window where PREPARE_75 puts it.
	const scenes = disk === "System 7.5" ? SCENES_75 : SCENES;
	if (scenes === SCENES_75)
		for (const step of PREPARE_75) await emulator.step(step);
	const server = createServer(async (req, res) => {
		const refused = refusedCaptureRequest(req.headers);
		if (refused) {
			res.statusCode = 403;
			res.setHeader("content-type", "text/plain; charset=utf-8");
			res.end(`${refused}\n`);
			return;
		}
		try {
			if (req.url === "/frame") {
				res.setHeader("content-type", "image/png");
				res.end(await emulator.frame());
				return;
			}
			if (req.url === "/audio") {
				const { rate, samples } = await emulator.audio();
				res.setHeader("content-type", "audio/wav");
				res.end(wav(rate, samples));
				return;
			}
			if (req.url === "/quit") {
				res.end("bye\n");
				await emulator.close();
				server.close();
				return;
			}
			const scene = /^\/scene\/([^/]+)\/(color|bw)$/.exec(req.url ?? "");
			if (scene && !Object.hasOwn(scenes, scene[1])) {
				res.statusCode = 404;
				res.setHeader("content-type", "text/plain; charset=utf-8");
				res.end(`no scene ${JSON.stringify(scene[1])}\n`);
				return;
			}
			if (scene) {
				for (const step of scenes[scene[1]](scene[2]))
					await emulator.step(step);
				res.end("ok\n");
				return;
			}
			let body = "";
			for await (const chunk of req) body += chunk;
			for (const step of JSON.parse(body || "[]")) await emulator.step(step);
			res.end("ok\n");
		} catch (error) {
			// Plain text, never HTML: the message can hold anything.
			console.error(error);
			res.statusCode = 500;
			res.setHeader("content-type", "text/plain; charset=utf-8");
			res.end(`${error instanceof Error ? error.message : String(error)}\n`);
		}
	});
	server.listen(port, "127.0.0.1", () =>
		console.log(`emulator: listening on 127.0.0.1:${port}`),
	);
}

const [command, ...args] = process.argv.slice(2);
if (command === "serve")
	await serve(Number(args[0]), resolve(args[1]), args[2]);
else if (command === "beep") await beep(resolve(args[0]));
else if (command === "run") {
	const option = (name) => {
		const at = args.indexOf(name);
		return at >= 0 ? args[at + 1] : undefined;
	};
	await run(resolve(args[0]), option("--only"), option("--disk"));
} else if (command !== undefined)
	throw new Error(`unknown command ${command} (run or serve)`);
