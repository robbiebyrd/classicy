#!/usr/bin/env node
// Captures the System 7.5 and 7.5.5 reference screenshots and the Simple
// Beep recording from Infinite Mac (plan 0018-dbd §3.1, story 0212-rce;
// docs/system7-reference-screenshots.md). A dev tool, not shipped: the
// captures are references, committed in
// `packages/appearance/system7/resources/screenshots/7.5/` (never
// published; resources/README.md). The 7.5.5 set, which this tool also
// captures into a `7.5.5/` directory, is kept in the git tag
// `archive/system7-7.5.5-screenshots`, not in the tree.
//
//   node packages/appearance/system7/bin/capture-references.mjs run <out> [--only <names>] [--disk <disk>]
//   node packages/appearance/system7/bin/capture-references.mjs run <out> --disk "Mac OS 8.5" [--scenes <names>]
//   node packages/appearance/system7/bin/capture-references.mjs beep <out>
//   node packages/appearance/system7/bin/capture-references.mjs serve <port> <out> [<disk> [<WxH>]]
//
// `run` boots the "System 7.5.5" disk and plays the recipe (SCENES) at 256
// colors, then Black & White (set from the Control Strip's Monitor module),
// then the other depths, saving every capture it names to `<out>` as the
// emulator's own 640 x 480 framebuffer (PNG, exact pixels); `--only` keeps
// the scenes whose `<depth>-755-<scene>` name contains one of its
// comma-separated names (plain text, not a pattern). With `--disk "System
// 7.5"` it plays the 7.5 recipe (SCENES_75, the index's files without `755`)
// on that disk instead: 256 colors, then Black & White set from Monitors,
// then the other depths (DEPTHS_75, also from Monitors), `--only` matching
// `<depth>-<scene>` (`bw-controlpanel-monitors` for the Monitors captures
// the switch to Black & White takes, `depth-<depth>` for the other
// depths). With `--disk "Mac
// OS 8.5"` it plays the Mac OS 8.5 recipe into Platinum's screenshots
// folder, each group of scenes (GROUPS_85) on its own boot; `--scenes`
// names the scenes to capture (exact names, comma-separated; a scene's
// whole group runs), and a run that ends with failed groups exits 1 naming
// them for `--scenes`. `beep` records Simple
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

/** The machine each disk is captured on: the Quadra 650, except Mac OS
 * 8.5's Power Macintosh 9500, which draws at true color (#DDDDDD as
 * #DDDDDD; Platinum's resources/README.md). */
export const machineFor = (disk = "System 7.5") =>
	disk === "Mac OS 8.5" ? "Power Macintosh 9500" : "Quadra 650";

/** Infinite Mac's `disk` on its machine (`machineFor`), embedded, at
 * `screenSize`, with or without the Infinite HD disk. Mac OS 8.5's frames
 * are posted every 20 ms (others' every 100 ms), so its startup screen's
 * progress bar is caught at more of its steps (`recordBoot`). */
export const emulatorUrl = (
	disk = "System 7.5",
	{ screenSize = "640x480", infiniteHd = false } = {},
) =>
	`https://infinitemac.org/embed?disk=${encodeURIComponent(disk).replaceAll("%20", "+")}&machine=${encodeURIComponent(machineFor(disk)).replaceAll("%20", "+")}&infinite_hd=${infiniteHd}&saved_hd=true&screen_update_messages=true&screen_update_interval=${disk === "Mac OS 8.5" ? 20 : 100}&screenSize=${screenSize}`;

/**
 * Records Mac OS 8.5's startup screen while it boots (every frame the
 * emulator posts, `PAGE_INIT`'s boot watch) and saves two of them: `progress`, the first whose Appearance
 * progress bar (frame x 240-399, y 338-349) is filled `fill` pixels (its
 * black end line at x 241 + fill), and `parade`, the last frame before the
 * Finder's menu bar is drawn (the bar full, the parade of extension icons
 * complete). Returns when the bar is drawn.
 */
async function recordBoot(emulator, { out, progress, fill, parade }, log) {
	const { page } = emulator;
	await page.evaluate((fill) => {
		window.__bootWatch = { fill, seen: [], bar: false, hit: null, last: null };
	}, fill);
	const end = Date.now() + 240_000;
	while (
		Date.now() < end &&
		!(await page.evaluate(() => window.__bootWatch.bar))
	)
		await sleep(250);
	const png = (which) =>
		page.evaluate(async (which) => {
			const f = window.__bootWatch[which];
			if (!f) return null;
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
		}, which);
	const hit = await png("hit");
	if (hit) {
		writeFileSync(
			join(out, captureFileName(progress)),
			Buffer.from(hit, "base64"),
		);
		log(`boot: ${progress}`);
	} else
		log(
			`boot: no frame with the bar filled ${fill} pixels (seen: ${(await page.evaluate(() => window.__bootWatch.seen)).join(", ")})`,
		);
	const last = await png("last");
	if (last) {
		writeFileSync(
			join(out, captureFileName(parade)),
			Buffer.from(last, "base64"),
		);
		log(`boot: ${parade}`);
	}
}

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
			window.__onFrame?.(event.data);
			// Mac OS 8.5's startup screen (`recordBoot`): every frame until
			// the Finder's menu bar, the progress bar's fill measured on each.
			const watch = window.__bootWatch;
			if (watch && !watch.bar) {
				const f = event.data;
				const d = new Uint8Array(f.data.buffer ?? f.data);
				const at = (x, y) => {
					const i = (y * f.width + x) * 4;
					return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
				};
				if (at(100, 10) === 0xdddddd && at(100, 19) === 0) {
					watch.bar = true;
					return;
				}
				// Copies: the emulator may post its frames from one buffer.
				const copy = () => ({
					width: f.width,
					height: f.height,
					data: Uint8ClampedArray.from(d),
				});
				watch.last = copy();
				if (at(240, 343) === 0 && at(399, 343) === 0)
					for (let x = 241; x < 399; x++)
						if (at(x, 343) === 0) {
							const filled = x - 241;
							if (!watch.seen.includes(filled)) watch.seen.push(filled);
							if (filled === watch.fill && !watch.hit) watch.hit = copy();
							break;
						}
			}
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

/** `base` joined with `path`, a relative path of `/`-separated names, each
 * letters, digits, `_`, `.` and `-` (as a capture's, `captureFileName`)
 * and neither `.` nor `..`, so a folder a recipe names stays inside the
 * output folder. */
const subfolder = (base, path = "") =>
	join(
		base,
		...path
			.split("/")
			.filter(Boolean)
			.map((part) => {
				if (part === "." || part === "..") throw new Error(`folder ${path}`);
				return captureFileName(part).slice(0, -".png".length);
			}),
	);

/** Infinite Mac's yellow welcome note (Stickies), #FFFF99 in color. */
const yellow = ([r, g, b]) => r > 200 && g > 200 && b < r - 50;
const same = (a, b) => a.every((v, i) => v === b[i]);

/** The emulator: a page, its canvas's origin, and the input helpers. */
export async function bootEmulator({
	disk,
	log = () => {},
	screenSize = "640x480",
	infiniteHd = false,
	bootShots,
} = {}) {
	const browser = await chromium.launch({
		headless: true,
		args: ["--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
	});
	const page = await browser.newPage({
		viewport: { width: 700, height: 620 },
		deviceScaleFactor: 1,
	});
	await page.addInitScript(PAGE_INIT);
	await page.goto(emulatorUrl(disk, { screenSize, infiniteHd }));
	const canvas = page.locator("canvas").first();
	await canvas.waitFor({ timeout: 120_000 });
	const box = await canvas.boundingBox();
	if (!box) throw new Error("the emulator canvas has no box");
	const at = (x, y) => [box.x + x, box.y + y];
	const frames = () => page.evaluate(() => window.__frames);
	const emulator = {
		out: ".",
		base: ".",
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
				// Moves the pointer to x, y and checks where the emulator drew
				// it, moving the host's pointer on by the difference until the
				// emulated one is there (at most `tries` times): on the 9500
				// the emulated pointer falls short of the host's while a menu
				// tracks it. The pointer is found in the frame as the arrow's
				// black tip and white outline (`findPointer`); where it is not
				// found (over black) the move stands.
				case "seek": {
					const [x, y, tries = 10] = args;
					let hx = x;
					let hy = y;
					for (let i = 0; i < tries; i++) {
						await page.mouse.move(...at(hx, hy), { steps: i === 0 ? 8 : 2 });
						emulator.host = [hx, hy];
						await emulator.step(["wait", 800]);
						await emulator.step(["settle", 500, 4_000]);
						const p = await emulator.pointer(x, y);
						if (!p || (p[0] === x && p[1] === y)) return;
						hx += x - p[0];
						hy += y - p[1];
					}
					return;
				}
				// The first floating (utility) window whose close box is found
				// in the region [x0, y0, x1, y1]: Mac OS 8.5's close box on a
				// utility window is an 8-pixel #222222 square inside a #888888
				// line, three pixels in from the window's left and four down
				// from its top (the Application Switcher's palette, whose place
				// a tear-off decides). ["palette", region, "drag", x, y] drags
				// it by its title bar (gx, gy from its frame's top left, 40, 7 by
				// default; buttons across, the drag bar is the left edge's strip)
				// so its frame's top left lands at x, y;
				// ["palette", region, "click", dx, dy] clicks dx, dy from its
				// frame's top left (its boxes and buttons, wherever it is).
				case "palette": {
					const [[x0, y0, x1, y1], op, x, y, gx = 40, gy = 7] = args;
					const box = await page.evaluate(
						([x0, y0, x1, y1]) => {
							const f = window.__frame;
							const d = new Uint8Array(f.data.buffer ?? f.data);
							const at = (x, y) => {
								const i = (y * f.width + x) * 4;
								return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
							};
							for (let y = y0; y <= y1; y++)
								for (let x = x0; x <= x1; x++)
									if (
										at(x, y) === 0x222222 &&
										at(x - 1, y) === 0x888888 &&
										at(x, y - 1) === 0x888888 &&
										at(x + 7, y) === 0x222222 &&
										at(x + 8, y) === 0xffffff &&
										at(x, y + 7) === 0x222222 &&
										at(x, y + 8) === 0xffffff
									)
										return [x, y];
							return null;
						},
						[x0, y0, x1, y1],
					);
					if (!box) {
						console.log(`palette: no close box in ${[x0, y0, x1, y1]}`);
						return;
					}
					const [fx, fy] = [box[0] - 3, box[1] - 4];
					const steps =
						op === "drag"
							? [
									["seek", fx + gx, fy + gy],
									["down"],
									["wait", 500],
									["seek", x + gx, y + gy],
									["up"],
									["settle", 800, 8_000],
								]
							: [
									["seek", fx + x, fy + y],
									["down"],
									["wait", 150],
									["up"],
									["settle", 1_000, 8_000],
								];
					for (const s of steps) await emulator.step(s);
					return;
				}
				// Types text a key at a time, Shift held down around each
				// character that needs it: Mac OS 8.5's emulator misses the
				// Shift of a fast chord (`type` gave "finder" for "Finder").
				case "type85": {
					const shifted = '~!@#$%^&*()_+{}|:"<>?';
					const base = "`1234567890-=[]\\;',./";
					for (const c of args[0]) {
						const upper = c >= "A" && c <= "Z";
						const at = shifted.indexOf(c);
						if (upper || at >= 0) {
							await page.keyboard.down("Shift");
							await sleep(60);
							await page.keyboard.press(upper ? `Key${c}` : base[at]);
							await sleep(60);
							await page.keyboard.up("Shift");
						} else await page.keyboard.press(c === " " ? "Space" : c);
						await sleep(80);
					}
					return;
				}
				// Saves two consecutive frames of a blink: the first frame in
				// which the region [x0, y0, x1, y1] holds black ink right
				// before one in which it does not (the Application menu's
				// title blinking between the front application's name and a
				// background application's icon, a notification), within
				// `limit` ms.
				case "blinkPair": {
					const [first, second, x0, y0, x1, y1, limit = 20_000] = args;
					await page.evaluate(
						([x0, y0, x1, y1]) => {
							window.__blink = { prev: null, pair: null };
							window.__onFrame = (f) => {
								const b = window.__blink;
								if (b.pair) return;
								const d = new Uint8Array(f.data.buffer ?? f.data);
								let ink = false;
								for (let y = y0; y <= y1 && !ink; y++)
									for (let x = x0; x <= x1 && !ink; x++) {
										const i = (y * f.width + x) * 4;
										if (d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 0)
											ink = true;
									}
								const copy = {
									width: f.width,
									height: f.height,
									data: Uint8ClampedArray.from(d),
								};
								if (b.prev?.ink && !ink) b.pair = [b.prev.copy, copy];
								b.prev = { ink, copy };
							};
						},
						[x0, y0, x1, y1],
					);
					const end = Date.now() + limit;
					while (
						Date.now() < end &&
						!(await page.evaluate(() => window.__blink.pair))
					)
						await sleep(200);
					const pngs = await page.evaluate(async () => {
						window.__onFrame = null;
						const pair = window.__blink.pair;
						if (!pair) return null;
						const out = [];
						for (const f of pair) {
							const canvas = new OffscreenCanvas(f.width, f.height);
							canvas
								.getContext("2d")
								.putImageData(new ImageData(f.data, f.width, f.height), 0, 0);
							const blob = await canvas.convertToBlob({ type: "image/png" });
							const bytes = new Uint8Array(await blob.arrayBuffer());
							let s = "";
							for (const b of bytes) s += String.fromCharCode(b);
							out.push(btoa(s));
						}
						return out;
					});
					if (!pngs) {
						console.log(`blinkPair: no blink seen for ${first}`);
						return;
					}
					writeFileSync(
						join(emulator.out, captureFileName(first)),
						Buffer.from(pngs[0], "base64"),
					);
					writeFileSync(
						join(emulator.out, captureFileName(second)),
						Buffer.from(pngs[1], "base64"),
					);
					return;
				}
				// Drags the Application menu title's grip (found on the menu
				// bar's row 8 between x 380 and 630: white, face, #BBBBBB,
				// white, face, #999999) to x and lets go there, setting the
				// title's width for every application; dragged to (or past)
				// where the front application's name fits whole, every name is
				// shown whole.
				case "grip": {
					const gx = await page.evaluate(() => {
						const f = window.__frame;
						const d = new Uint8Array(f.data.buffer ?? f.data);
						const at = (x) => {
							const i = (8 * f.width + x) * 4;
							return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
						};
						for (let x = 380; x < 630; x++)
							if (
								at(x) === 0xffffff &&
								at(x + 2) === 0xbbbbbb &&
								at(x + 3) === 0xffffff &&
								at(x + 5) === 0x999999
							)
								return x + 2;
						return null;
					});
					if (gx === null) {
						console.log("grip: no grip on the menu bar");
						return;
					}
					// A press and release in place toggles the title to its
					// icon alone: leave a grip already there alone.
					if (Math.abs(gx - args[0]) < 3) return;
					for (const s of [
						["seek", gx, 10],
						["down"],
						["wait", 600],
						["move", args[0], 10, 20, 0],
						["wait", 1_000],
						["settle", 400, 3_000],
						["up"],
						["settle", 800, 5_000],
					])
						await emulator.step(s);
					return;
				}
				// Starts recording every frame the emulator posts, with its time
				// (ms since the start), for `recordStop`.
				case "recordStart":
					return page.evaluate(() => {
						const rec = { t0: performance.now(), frames: [] };
						window.__rec = rec;
						window.__onFrame = (f) =>
							rec.frames.push({
								t: performance.now() - rec.t0,
								width: f.width,
								height: f.height,
								data: Uint8ClampedArray.from(
									new Uint8Array(f.data.buffer ?? f.data),
								),
							});
					});
				// Stops the recording and saves, in the subfolder `dir`, the
				// frames from the first to the last that XOR a zoom rectangle
				// over the one before (at least 40 pixels the exact inverse of
				// the previous frame's), as frame-NNN.png (NNN the frame's
				// number in the recording, from 001), and frames.txt: each
				// saved frame and its time in ms.
				case "recordStop": {
					const dir = subfolder(emulator.base, args[0]);
					mkdirSync(dir, { recursive: true });
					const kept = await page.evaluate(async () => {
						window.__onFrame = null;
						const { frames } = window.__rec;
						const inverted = (a, b) => {
							let n = 0;
							for (let i = 0; i < a.data.length; i += 4)
								if (
									a.data[i] === 255 - b.data[i] &&
									a.data[i + 1] === 255 - b.data[i + 1] &&
									a.data[i + 2] === 255 - b.data[i + 2] &&
									a.data[i] !== b.data[i]
								)
									n++;
							return n;
						};
						const marks = frames.map(
							(f, i) => i > 0 && inverted(f, frames[i - 1]) >= 40,
						);
						const first = marks.indexOf(true);
						const last = marks.lastIndexOf(true);
						if (first < 0) return [];
						const out = [];
						for (let i = first; i <= last; i++) {
							const f = frames[i];
							const canvas = new OffscreenCanvas(f.width, f.height);
							canvas
								.getContext("2d")
								.putImageData(new ImageData(f.data, f.width, f.height), 0, 0);
							const blob = await canvas.convertToBlob({ type: "image/png" });
							const bytes = new Uint8Array(await blob.arrayBuffer());
							let s = "";
							for (const b of bytes) s += String.fromCharCode(b);
							out.push({ n: i + 1, t: f.t, png: btoa(s) });
						}
						return out;
					});
					const lines = [];
					for (const { n, t, png } of kept) {
						const name = `frame-${String(n).padStart(3, "0")}.png`;
						writeFileSync(join(dir, name), Buffer.from(png, "base64"));
						lines.push(`${name} ${t.toFixed(1)}`);
					}
					writeFileSync(join(dir, "frames.txt"), `${lines.join("\n")}\n`);
					if (kept.length === 0)
						console.log(`recordStop: no zoom rectangle in ${args[0]}`);
					return;
				}
				// Clicks at x, y until the region [x0, y0, x1, y1] changes (at
				// most `tries` clicks, each followed by `wait` ms): a link in
				// Help Viewer sometimes takes no click while its page settles.
				case "tapUntilChange": {
					const [x, y, [x0, y0, x1, y1], tries = 4, wait = 8_000] = args;
					const sum = () =>
						page.evaluate(
							([x0, y0, x1, y1]) => {
								const f = window.__frame;
								const d = new Uint8Array(f.data.buffer ?? f.data);
								let h = 0;
								for (let y = y0; y <= y1; y++)
									for (let x = x0; x <= x1; x++) {
										const i = (y * f.width + x) * 4;
										h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) >>> 0;
									}
								return h;
							},
							[x0, y0, x1, y1],
						);
					const before = await sum();
					for (let i = 0; i < tries; i++) {
						for (const s of [
							["seek", x, y],
							["down"],
							["wait", 150],
							["up"],
							["wait", wait],
							["settle", 2_000, 40_000],
						])
							await emulator.step(s);
						if ((await sum()) !== before) return;
					}
					console.log(`tapUntilChange: ${x},${y} changed nothing`);
					return;
				}
				// Nudges the pointer where the last `seek` left it (x, y when
				// none) until the pixel at px, py is rgb (at most `tries`
				// times, 400 ms apart): a menu item drawn highlighted before
				// the button is let go on it, where the pointer over the
				// highlight is not found to seek by.
				case "hover": {
					const [x, y, px, py, rgb, tries = 10] = args;
					for (let i = 0; i < tries; i++) {
						const hit = await page.evaluate(
							([px, py, rgb]) => {
								const f = window.__frame;
								const d = new Uint8Array(f.data.buffer ?? f.data);
								const i = (py * f.width + px) * 4;
								return ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) === rgb;
							},
							[px, py, rgb],
						);
						if (hit) return;
						const [hx, hy] = emulator.host ?? [x, y];
						await page.mouse.move(...at(hx + (i % 2), hy), { steps: 2 });
						await sleep(400);
					}
					console.log(`hover: ${px},${py} never turned ${rgb.toString(16)}`);
					return;
				}
				// Runs `steps` until every [x, y, rgb] pixel matches (at most
				// `tries` times), running `undo` after each miss: a menu
				// choice the lagging pointer let go on the wrong item (the
				// Apple menu's Control Panels for Calculator) is undone and
				// made again.
				case "ensure": {
					const [pixels, steps, undo = [], tries = 3] = args;
					const match = () =>
						page.evaluate((pixels) => {
							const f = window.__frame;
							const d = new Uint8Array(f.data.buffer ?? f.data);
							return pixels.every(([x, y, rgb]) => {
								const i = (y * f.width + x) * 4;
								return ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) === rgb;
							});
						}, pixels);
					for (let i = 0; i < tries; i++) {
						for (const s of steps) await emulator.step(s);
						if (await match()) return;
						console.log(`ensure: miss ${i + 1}, undoing`);
						// CAPTURE_DEBUG=<folder> keeps each miss's frame there.
						if (process.env.CAPTURE_DEBUG)
							writeFileSync(
								join(
									process.env.CAPTURE_DEBUG,
									`ensure-miss-${Date.now()}.png`,
								),
								await emulator.frame(await frames()),
							);
						for (const s of undo) await emulator.step(s);
					}
					throw new Error("ensure: the pixels never matched");
				}
				// Grows the front window, a Finder window whose title bar is at
				// the screen's top, until its frame's right and bottom edges
				// (the first of each double black line) are at rx, by. Its
				// right edge is found on row 48 (the header), its grow box's
				// top as the lowest black, white, #CCCCCC run down the column
				// 6 pixels in from that edge: so a window that opened at
				// another size, even with its grow box partly below the
				// screen's bottom, is grown from where its grow box is.
				case "growTo": {
					const [rx, by] = args;
					for (let i = 0; i < 3; i++) {
						const box = await page.evaluate(() => {
							const f = window.__frame;
							const d = new Uint8Array(f.data.buffer ?? f.data);
							const at = (x, y) => {
								const i = (y * f.width + x) * 4;
								return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
							};
							let r = -1;
							for (let x = 20; x < f.width - 1; x++)
								if (at(x, 48) === 0 && at(x + 1, 48) === 0) {
									r = x;
									break;
								}
							if (r < 0) return null;
							for (let y = f.height - 3; y > 60; y--)
								if (
									at(r - 6, y) === 0 &&
									at(r - 6, y + 1) === 0xffffff &&
									at(r - 6, y + 2) === 0xcccccc
								)
									return [r, y];
							return null;
						});
						if (!box) throw new Error("growTo: no window edge or grow box");
						const [r, top] = box;
						if (r === rx && top + 20 === by) return;
						for (const s of [
							["seek", r - 9, Math.min(top + 6, 476)],
							["down"],
							["wait", 600],
							["seek", rx - 9, Math.min(top + 6, 476) + by - top - 20],
							["up"],
							["settle", 800, 8_000],
						])
							await emulator.step(s);
					}
					throw new Error(`growTo: never reached ${rx}, ${by}`);
				}
				// Sets the folder the next shots go in, a subfolder of the
				// output folder (`date-time`), or the output folder itself.
				case "outdir":
					emulator.out = subfolder(emulator.base, args[0]);
					mkdirSync(emulator.out, { recursive: true });
					return;
				// Waits until the emulator has posted no new frame for `quiet`
				// ms (default 600), at most `limit` ms (default 10 s): the
				// 9500 (Mac OS 8.5) follows the host's pointer and draws more
				// slowly than the Quadra, so a fixed wait is not enough there.
				case "settle": {
					const quiet = args[0] ?? 600;
					const end = Date.now() + (args[1] ?? 10_000);
					let last = await frames();
					let since = Date.now();
					while (Date.now() < end && Date.now() - since < quiet) {
						await sleep(100);
						const now = await frames();
						if (now !== last) {
							last = now;
							since = Date.now();
						}
					}
					return;
				}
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
		/** The arrow pointer's tip in the latest frame (its black tip, the
		 * black rows widening by a pixel a row for eight rows between white
		 * outline pixels), the one nearest x, y, or null. */
		pointer: (x, y) =>
			page.evaluate(
				([x0, y0]) => {
					const f = window.__frame;
					if (!f) return null;
					const d = new Uint8Array(f.data.buffer ?? f.data);
					const W = f.width;
					const H = f.height;
					const px = (x, y, test) => {
						if (x < 0 || y < 0 || x >= W || y >= H) return false;
						const i = (y * W + x) * 4;
						return test(d[i], d[i + 1], d[i + 2]);
					};
					const black = (x, y) =>
						px(x, y, (r, g, b) => r < 0x20 && g < 0x20 && b < 0x20);
					const white = (x, y) =>
						px(x, y, (r, g, b) => r > 0xf0 && g > 0xf0 && b > 0xf0);
					let best = null;
					let bestD = Infinity;
					for (let y = 0; y < H - 9; y++)
						for (let x = 1; x < W - 9; x++) {
							if (!black(x, y) || !white(x - 1, y + 1)) continue;
							let ok = true;
							for (let r = 1; r < 8 && ok; r++) {
								for (let c = 0; c <= r && ok; c++)
									if (!black(x + c, y + r)) ok = false;
								if (ok && !(white(x + r + 1, y + r) && white(x - 1, y + r)))
									ok = false;
							}
							if (!ok) continue;
							const dist = Math.abs(x - x0) + Math.abs(y - y0);
							if (dist < bestD) {
								bestD = dist;
								best = [x, y];
							}
						}
					return best;
				},
				[x, y],
			),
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
	// showing #DDDDDD through its display gamma; the 9500, Mac OS 8.5's
	// machine, shows it #DDDDDD) above its black bottom edge (row 19), which
	// no startup screen draws there.
	if (/^Mac OS 8/.test(disk ?? "")) {
		const face = ([r, g, b]) =>
			r === g && g === b && (r === 0xe7 || r === 0xdd);
		const black = ([r, g, b]) => r === 0 && g === 0 && b === 0;
		if (bootShots) await recordBoot(emulator, bootShots, log);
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
/** The Application menu's title (7.5's, as 7.5.5's). */
const APP_MENU = 616;
/** Chooses the Application menu's item at `y` (Hide Others 43, Show All
 * 59). */
const appMenuItem75 = (y) => [
	["move", APP_MENU, 10],
	["down"],
	["wait", 900],
	["move", 590, 30, 6],
	["move", 590, y, 4],
	["wait", 400],
	["up"],
	["wait", 2_000],
];
/** The Apple menu's Scrapbook and Stickies items, the Control Panels
 * submenu's Color, Date & Time, Memory and Monitors. */
const SCRAPBOOK_75 = 258;
const STICKIES_75 = 276;
const COLOR_75 = 171;
const DATE_TIME_75 = 219;
const MEMORY_75 = 411;
const MONITORS_75 = 427;
/** Apple Extras (Macintosh HD's window after PREPARE_75) and, in its window
 * (3,23 on 7.5's disk), SimpleText and CPU Energy Saver. */
const APPLE_EXTRAS_75 = [80, 148];
const SIMPLETEXT_75 = [99, 132];
const ENERGY_SAVER_75 = [164, 82];
/** Opens Get Info on the icon at x, y and clicks its Locked checkbox at
 * `lockedY` (an application's at 320, a control panel's at 293), locking
 * or unlocking it, then closes it. */
const toggleLocked75 = ([x, y], lockedY) => [
	["click", x, y],
	["key", "Meta+i"],
	["wait", 2_500],
	["click", 22, lockedY],
	["wait", 800],
	...closeWindow,
];
/** Drags the Save box's name field (row 286) from x to past its text's
 * end, as SCENES' dragTail on 7.5.5 (the field is where 7.5.5 draws it). */
const dragTail75 = (x, name) => [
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
/** Monitors' depth list rows (Black & White 86, 4 97, 16 108, 256 119,
 * Thousands 130) and its Grays (89) or Colors (105) radio button, for each
 * depth after Black & White that 7.5.5's Control Strip offers. */
export const DEPTHS_75 = {
	"4-grays": [97, 89],
	"4-colors": [97, 105],
	"16-grays": [108, 89],
	"16-colors": [108, 105],
	"256-grays": [119, 89],
	"256-colors": [119, 105],
	thousands: [130, 105],
};
/** Sets a depth from Monitors, left away by the 1-bit pass (dragged back,
 * its row and radio button clicked, dragged away again), then shoots
 * Macintosh HD's window opened at that depth, as 7.5.5's `755-depth-*`. */
const depth75 = (depth) => {
	const [row, radio] = DEPTHS_75[depth];
	return [
		...controlPanel75(MONITORS_75),
		["move", 620, 465],
		["down"],
		["wait", 500],
		["move", 400, 300, 8],
		["move", 128, 51, 8],
		["wait", 500],
		["up"],
		["wait", 1_500],
		["click", 200, row],
		["wait", 3_000],
		["click", 115, radio],
		["wait", 6_000],
		...MONITORS_AWAY_75,
		...openDisk75,
		PARK,
		["shot", `depth-${depth}`],
		...closeWindow,
		deselect,
		PARK,
	];
};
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
	// The scenes below shoot on 7.5 what SCENES shoots on 7.5.5 alone,
	// under 7.5.5's names without `755`; each scene is SCENES' of the
	// same name unless it says otherwise. The Application menu's title
	// (the Finder's icon) closed and open.
	appmenu: (d) => [
		deselect,
		PARK,
		["shot", `${d}-appmenu-closed`],
		...heldMenu(APP_MENU, 10, `${d}-appmenu-open`),
		PARK,
	],
	// A hidden application: Scrapbook in front, Hide Others (the Finder
	// hidden), the Application menu held open, then Show All and Scrapbook
	// quit.
	appmenuhidden: (d) => [
		...appleMenu75(SCRAPBOOK_75),
		...appMenuItem75(43),
		PARK,
		...heldMenu(APP_MENU, 10, `${d}-appmenu-hidden-app`),
		...appMenuItem75(59),
		["click", 200, 51],
		["wait", 800],
		["key", "Meta+q"],
		["wait", 2_500],
		deselect,
		PARK,
	],
	// Macintosh HD's window active (its empty space clicked), the View
	// menu held open (by Icon checked), then by Name and Apple Extras'
	// row selected (by its icon: a click on the name starts editing it);
	// then by Icon again. SCENES' `finder` shoots both on 7.5.5.
	viewlist: (d) => [
		...openDisk75,
		["click", 250, 230],
		["wait", 1_000],
		...heldMenu(VIEW, 10, `${d}-menu-pulldown-view-checkmark`),
		...viewBy75(59),
		["click", 73, 128],
		["wait", 1_000],
		PARK,
		["shot", `${d}-finder-list-row-selected`],
		...viewBy75(43),
		...closeWindow,
		deselect,
		PARK,
	],
	// The Clock Options dialog (Date & Time): dimmed checkboxes, pop-ups
	// and a button; Cancel, then Date & Time closed.
	clockoptions: (d) => [
		...controlPanel75(DATE_TIME_75),
		["click", 378, 279],
		["wait", 3_000],
		PARK,
		["shot", `${d}-dialog-clockoptions`],
		["click", 437, 345],
		["wait", 1_500],
		...closeWindow,
		deselect,
		PARK,
	],
	// The Memory control panel: a dimmed pop-up and slider; then its slider
	// dragged (RAM Disk on), put back and RAM Disk off again.
	memory: (d) => [
		...controlPanel75(MEMORY_75),
		PARK,
		["shot", `${d}-controlpanel-memory`],
		["click", 173, 320],
		["wait", 800],
		["move", 268, 312],
		["down"],
		["wait", 500],
		["move", 330, 312, 8],
		["shot", `${d}-slider-dragging`],
		["move", 268, 312, 8],
		["up"],
		["wait", 500],
		["click", 173, 334],
		["wait", 800],
		...closeWindow,
		deselect,
		PARK,
	],
	// Stickies' notes: a size box on a window without scroll bars.
	stickies: (d) => [
		deselect,
		...appleMenu75(STICKIES_75),
		["wait", 2_000],
		PARK,
		["shot", `${d}-stickies-notes`],
		["quitStickies"],
		PARK,
	],
	// A chosen menu item's blink (Special > Clean Up Desktop).
	menublink: (d) => [
		deselect,
		PARK,
		["move", SPECIAL, 10],
		["down"],
		["wait", 700],
		["move", 250, 27, 6],
		["up"],
		["burst", `${d}-menu-blink`, 8],
		PARK,
	],
	// The Color control panel's window colors (color only), each on
	// Macintosh HD's window brought in front of the panel, then the panel
	// brought back (its title bar) for the next; then Standard again. The
	// pop-up opens with its current item over the box (y 141), so the next
	// tint down is always at 157, the one up at 125.
	tints: (d) =>
		d === "bw"
			? []
			: [
					...openDisk75,
					...controlPanel75(COLOR_75),
					...WINDOW_TINTS.flatMap((tint) => [
						...popUpStep(157),
						["click", 250, 230],
						["wait", 1_000],
						PARK,
						["shot", `color-window-tint-${tint}`],
						["click", 246, 51],
						["wait", 1_000],
					]),
					...WINDOW_TINTS.flatMap(() => popUpStep(125)),
					...closeWindow,
					...closeWindow,
					deselect,
					PARK,
				],
	// Get Info on a locked application while it runs (SimpleText, in
	// Apple Extras), and on a locked item in the Trash (CPU Energy Saver),
	// as SCENES' `lockedgetinfo` tries on 7.5.5. Each item is unlocked
	// again and put away, so the scenes after it start alike.
	lockedgetinfo: (d) => [
		...openDisk75,
		["double", ...APPLE_EXTRAS_75],
		["wait", 3_000],
		...toggleLocked75(SIMPLETEXT_75, 320),
		["double", ...SIMPLETEXT_75],
		["wait", 5_000],
		// The desktop, right of SimpleText's window: the Finder in front.
		["click", 605, 320],
		["wait", 2_500],
		["click", ...SIMPLETEXT_75],
		["key", "Meta+i"],
		["wait", 2_500],
		PARK,
		["shot", `${d}-getinfo-locked-running-app`],
		...closeWindow,
		// Quit SimpleText (its icon brings it forward), then unlock it.
		["double", ...SIMPLETEXT_75],
		["wait", 2_500],
		["key", "Meta+q"],
		["wait", 2_500],
		...toggleLocked75(SIMPLETEXT_75, 320),
		// Lock CPU Energy Saver, drag it to the Trash, and Get Info on it
		// there (the Trash's window opens at 155,362).
		...toggleLocked75(ENERGY_SAVER_75, 293),
		["move", ...ENERGY_SAVER_75],
		["down"],
		["wait", 300],
		["move", 400, 120, 10],
		["move", 600, 150, 10, 800],
		["up"],
		["wait", 2_500],
		["double", 600, 150],
		["wait", 3_000],
		["click", 190, 420],
		["key", "Meta+i"],
		["wait", 2_500],
		PARK,
		["shot", `${d}-getinfo-locked-in-trash`],
		...closeWindow,
		// Put it away, close the Trash, and unlock it where it was.
		["key", "Meta+y"],
		["wait", 2_500],
		...closeWindow,
		...toggleLocked75(ENERGY_SAVER_75, 293),
		...closeWindow,
		...closeWindow,
		deselect,
		PARK,
	],
	// A text field's selection that runs from mid-text to its end:
	// SimpleText's Save box over a new document, its name ("untitled 1")
	// dragged from its fourth character ("i"), then its second ("n"), to
	// past its end; then the box canceled and SimpleText quit without
	// saving (the save-changes alert's Don't Save).
	textfieldtail: (d) => [
		...openDisk75,
		["double", 207, 150],
		["wait", 6_000],
		["key", "Meta+n"],
		["wait", 2_500],
		["type", "hello"],
		["wait", 800],
		["key", "Meta+s"],
		["wait", 3_000],
		...dragTail75(187, `${d}-textfield-tail-selection`),
		...dragTail75(172, `${d}-textfield-tail-selection-second`),
		["key", "Meta+Period"],
		["wait", 1_500],
		["key", "Meta+q"],
		["wait", 2_500],
		["click", 255, 189],
		["wait", 3_000],
		...closeWindow,
		deselect,
		PARK,
	],
};

// The Mac OS 8.5 recipe (Infinite Mac's "Mac OS 8.5" disk on the Power
// Macintosh 9500, true color): Platinum's references in
// packages/appearance/platinum/resources/screenshots/mac-os-8.5/ (and its
// date-time/ folder) and zoom-rects/mac-os-8.5/, under their names there
// (Platinum's resources/README.md describes each). The 9500 follows the
// host's pointer late and draws slowly, so every input waits for the
// screen to settle (`settle`) instead of a fixed time, and a click is a
// press and a release with the pointer settled between them. Coordinates
// are the emulator's on 8.5's fresh disk, whose windows open where they
// did when the recipe was written. The scenes are played in groups
// (GROUPS_85), each on its own boot, so a scene depends only on the scenes
// before it in its group (named in its comment).

/** Chooses the item at itemY (x itemX) in the menu whose title is at x,
 * let go once its row is drawn highlighted. */
const menu85 = (x, itemY, itemX = x + 20) => [
	["seek", x, 10],
	["down"],
	["wait", 800],
	["seek", itemX, itemY],
	["hover", itemX, itemY, itemX + 25, itemY - 7, 0x333399],
	["up"],
	["settle", 1_000, 15_000],
];
/** The Apple menu's items' y (8.5's, with Stickies last). */
const APPLE_85 = {
	about: 28,
	profiler: 68,
	videoPlayer: 86,
	calculator: 140,
	controlPanels: 176,
	notePad: 302,
	scrapbook: 374,
	sherlock: 392,
	stickies: 428,
};
/** Opens the control panel at `y` in the Control Panels submenu (16 px a
 * row from Appearance at 43). */
const controlPanel85 = (y) => [
	["seek", 22, 10],
	["down"],
	["wait", 800],
	["seek", 100, APPLE_85.controlPanels],
	["wait", 800],
	["seek", 250, APPLE_85.controlPanels],
	["seek", 260, y],
	["hover", 260, y, 340, y, 0x333399],
	["up"],
	["wait", 3_000],
	["settle", 2_000, 30_000],
];
/** Macintosh HD's desktop icon. */
const HD_85 = [592, 52];

/** The startup screen's two captures, recorded as 8.5 boots. */
const BOOT_SHOTS_85 = {
	progress: "platinum-85-startup-progress",
	fill: 53,
	parade: "platinum-85-startup-parade",
};

/** A click at x, y, the pointer sought there first. */
const tap85 = (x, y) => [
	["seek", x, y],
	["down"],
	["wait", 150],
	["up"],
	["settle", 800, 8_000],
];
/** A double-click at x, y, then a wait for what it opens. */
const dbl85 = (x, y, wait = 3_000) => [
	["seek", x, y],
	["down"],
	["wait", 60],
	["up"],
	["wait", 60],
	["down"],
	["wait", 60],
	["up"],
	["wait", wait],
	["settle", 1_500, 30_000],
];
/** Presses at x, y, seeks the pointer to x2, y2 (shooting `name` there,
 * when given) and lets go there. */
const press85 = (x, y, x2, y2, name) => [
	["seek", x, y],
	["down"],
	["wait", 600],
	["seek", x2, y2],
	...(name ? [["shot", name]] : []),
	["up"],
	["settle", 800, 8_000],
];
/** Chooses the Apple menu item at `y`, let go at x, y. */
const appleItem85 = (y, x = 80) => [
	["seek", 22, 10],
	["down"],
	["wait", 800],
	["seek", x, y],
	["hover", x, y, 180, y - 7, 0x333399],
	["up"],
	["wait", 3_000],
	["settle", 1_500, 60_000],
];
/** Stickies quit (a click in the welcome note brings it forward): the
 * desktop clear of its notes. */
const quitStickies85 = [
	// Tried again while a note still covers the desktop at 520,100 or
	// 350,400 (a first click that only brought Stickies forward).
	[
		"ensure",
		[
			[520, 100, 0x9999cc],
			[350, 400, 0x9999cc],
		],
		[
			...tap85(550, 160),
			["key", "Meta+q"],
			["wait", 3_000],
			["settle", 1_500, 15_000],
		],
	],
];
/** Selects the item `name` in the front Finder window by typing it and
 * opens it (Command-O), then waits for what it opens: a double-click at
 * a fixed place opens whatever the window, wherever it was left, has
 * there. */
const openByName85 = (name, wait = 3_000) => [
	["type85", name],
	["wait", 600],
	["key", "Meta+o"],
	["wait", wait],
	["settle", 1_500, 30_000],
];
/** Opens a Date & Time dialog by its button at x, y, shoots it and
 * cancels it by its Cancel button at cx, cy. */
const dateTimeDialog85 = (x, y, name, cx, cy) => [
	...tap85(x, y),
	["wait", 2_000],
	["settle", 1_500, 20_000],
	["seek", 630, 300],
	["shot", name],
	...tap85(cx, cy),
];
/** Presses at x, y and holds (a pop-up or menu button's menu open),
 * shoots, then lets go off it, low on the screen. */
const heldPress85 = (x, y, name, off = [300, 470]) => [
	["seek", x, y],
	["wait", 600],
	["seek", x, y],
	["down"],
	["wait", 1_200],
	["settle", 500, 4_000],
	["shot", name],
	["seek", ...off],
	["up"],
	["settle", 1_000, 6_000],
];
/** The Finder's View menu's items. */
const VIEW_AS_ICONS_85 = 28;
const VIEW_AS_BUTTONS_85 = 44;
const VIEW_AS_LIST_85 = 60;
const VIEW_AS_POPUP_85 = 98;
const VIEW_ARRANGE_85 = 136;
const VIEW_OPTIONS_85 = 174;
/** Page Down `n` times in the front window. */
const pageDown85 = (n) => [
	...Array.from({ length: n }, () => ["key", "PageDown"]),
	["settle", 1_500, 8_000],
];
/** Grows the front Finder window (at the screen's top) once it has
 * finished opening, from wherever its grow box is, until its frame's
 * right and bottom edges are at x, y (`growTo`). A folder window with no
 * size of its own (Apple Menu Items, Control Panels) opens either at
 * 7,25-422,270 or as wide as its content and past the screen's bottom. */
const grow85 = (x, y) => [
	["wait", 1_500],
	["settle", 800, 8_000],
	["growTo", x, y],
];
/** View > Arrange > by Name in the front Finder window. */
const arrangeByName85 = () => [
	["seek", VIEW_85, 10],
	["down"],
	["wait", 800],
	["seek", 150, VIEW_ARRANGE_85],
	["wait", 1_000],
	["seek", 300, VIEW_ARRANGE_85],
	["up"],
	["wait", 2_500],
	["settle", 1_500, 15_000],
];
/** Opens the folder `folder` (by its name, in the front window), sizes its
 * window (`size`: its grow box's x, y and where it is dragged to, or
 * "zoom", the zoom box of a window opened at 7,25-422,270), arranges it
 * by name when `arrange`, and shoots it as icons (scrolled to its top)
 * and as buttons (scrolled by `buttonsKey`)
 * (`platinum-85-icons-<name>` and `…-buttons`, the pointer at `park`),
 * then closes it. */
const folderIconsButtons85 = (
	folder,
	size,
	name,
	park,
	{ arrange = false, buttonsKey = "Home" } = {},
) => [
	...openByName85(folder),
	...(size === "zoom"
		? tap85(396, 35)
		: size.length === 2
			? grow85(...size)
			: press85(...size)),
	...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
	...(arrange ? arrangeByName85() : []),
	["key", "Home"],
	["settle", 1_000, 5_000],
	["seek", ...park],
	["shot", `platinum-85-icons-${name}`],
	...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
	["key", buttonsKey],
	["settle", 1_000, 5_000],
	["seek", ...park],
	["shot", `platinum-85-icons-${name}-buttons`],
	["key", "Meta+w"],
	["settle", 1_500, 8_000],
];
/** Where the palette (`palette` step) is looked for: the whole screen
 * below the menu bar. */
const PAL = [0, 20, 639, 470];
/** The palette's boxes, from its frame's top left: in a list (names), in
 * small or large icons without names, and with its buttons across (the
 * drag bar down its left side, the boxes stacked in it). */
const PAL_CLOSE = [6, 7];
const PAL_ZOOM_LIST = [139, 7];
const PAL_COLLAPSE_LIST = [150, 7];
const PAL_ZOOM_SMALL = [24, 7];
const PAL_ZOOM_LARGE = [29, 7];
const PAL_ZOOM_ACROSS = [6, 30];
/** The Finder's menu titles' x (8.5's menu bar). */
const FILE_85 = 53;
const EDIT_85 = 90;
const VIEW_85 = 131;
const SPECIAL_85 = 180;
const HELP_85 = 233;
/** The Application menu's title (its right end) and Finder's item when
 * the title is the front application's icon and name. */
const APP_MENU_85 = [590, 10];

/** Mac OS 8.5 at 1024 x 768 (its own boot). */
export const SCENES_85_1024 = {
	// Macintosh HD (its desktop icon at 975,52) selected and put away (the
	// Finder's movable stop alert at 325,138); then font smoothing off and
	// General Controls (Control Panels).
	big: () => [
		["wait", 10_000],
		["settle", 3_000, 60_000],
		...tap85(975, 52),
		["key", "Meta+y"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["seek", 975, 52],
		["shot", "platinum-85-finder-putaway-alert-1024x768"],
		["key", "Enter"],
		["settle", 1_000, 8_000],
		// Font smoothing off (Appearance, as at 640 x 480: its submenu's first
		// item, here at y 176), as the capture was shot; then General
		// Controls: at 1024 x 768 the submenu hangs from Control Panels'
		// row, General Controls its 14th item, at y 384.
		...controlPanel85(176),
		...tap85(373, 110),
		["wait", 1_000],
		...tap85(219, 315),
		...tap85(171, 77),
		...controlPanel85(384),
		["seek", 250, 383],
		["shot", "platinum-85-general-controls-1024x768"],
	],
};
/** Mac OS 8.5 at 512 x 384 (its own boot). */
export const SCENES_85_512 = {
	// Graphing Calculator (Apple menu): its menu titles crowd the bar; then
	// SimpleText (Macintosh HD > Applications), its untitled window.
	small: () => [
		["wait", 10_000],
		["settle", 3_000, 60_000],
		...appleItem85(212, 100),
		["wait", 15_000],
		["settle", 3_000, 60_000],
		["seek", 100, 212],
		["shot", "platinum-85-menu-bar-crowded-512x384"],
		["key", "Meta+q"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...dbl85(464, 50),
		...dbl85(196, 92),
		...dbl85(82, 278, 8_000),
		["seek", 505, 370],
		["shot", "platinum-85-menu-bar-simpletext-512x384"],
		// Appearance (moved to 17,37), Desktop > Place Picture: a picture
		// chosen (3D Graphics > Capsule), removed, and Place Picture again
		// (Recent enabled), up to Desktop Pictures; 3D Graphics disclosed.
		...controlPanel85(43),
		...press85(300, 78, 154, 45),
		...tap85(292, 77),
		["wait", 1_000],
		...tap85(358, 286),
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...dbl85(128, 152, 2_000),
		...tap85(128, 152),
		...tap85(412, 320),
		["wait", 4_000],
		["settle", 2_000, 30_000],
		...tap85(358, 286),
		["wait", 2_000],
		["settle", 1_500, 20_000],
		...tap85(358, 286),
		["wait", 3_000],
		["settle", 1_500, 20_000],
		["key", "Meta+ArrowUp"],
		["wait", 2_000],
		["settle", 1_500, 15_000],
		["seek", 480, 370],
		["shot", "platinum-85-nav-recent-enabled-512x384"],
		...tap85(68, 152),
		["wait", 1_500],
		["seek", 480, 370],
		["shot", "platinum-85-nav-disclosed-512x384"],
	],
};

export const SCENES_85 = {
	// From boot (the welcome notes up, font smoothing on): the Application
	// menu's title at rest; Apple System Profiler opened (its long name in
	// the title, the pointer where the Apple menu let it go), the title's
	// grip dragged left (the name cut), then with the Finder in front the
	// grip held, and dragged right (the icon alone), and back. Leaves Apple
	// System Profiler open behind the Finder.
	appmenu: () => [
		["wait", 10_000],
		["settle", 3_000, 60_000],
		["seek", 400, 300],
		["shot", "platinum-85-appmenu-title-finder"],
		...appleItem85(68, 110),
		["wait", 10_000],
		["settle", 3_000, 60_000],
		["shot", "platinum-85-appmenu-title-long-name"],
		// Let go there: the title keeps that width, which the Finder's name
		// fits.
		...press85(456, 10, 530, 10, "platinum-85-appmenu-grip-drag-cut"),
		...tap85(15, 250),
		["grip", 549],
		["seek", 551, 10],
		["down"],
		["wait", 800],
		["seek", 545, 10],
		["shot", "platinum-85-appmenu-grip-pressed"],
		["seek", 630, 10],
		["up"],
		["settle", 1_000, 5_000],
		["seek", 400, 300],
		["shot", "platinum-85-appmenu-title-icon-only"],
		// Back to the whole title: the grip let go where the name fits.
		["grip", 549],
	],
	// The Application menu torn off (Finder and Stickies running): dragged
	// past the menu's bottom (its outline), let go (the palette), the
	// palette moved to 328,147; a click on Stickies' button; the zoom box
	// (names hidden), Option-click on it (large icons), Option-Shift-click
	// (buttons across); Option-click on Finder's button (Stickies hidden),
	// the Application menu held open; Command-Tab (Stickies shown, in
	// front). Then Calculator and Note Pad opened from the Apple menu and
	// the Application menu held open over them (alphabetical). Leaves the
	// palette open, buttons across, and Note Pad in front.
	switcher: () => [
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...tap85(300, 250),
		["seek", ...APP_MENU_85],
		["down"],
		["wait", 800],
		["move", 590, 60, 10, 0],
		["wait", 500],
		["move", 585, 120, 10, 0],
		["wait", 500],
		["move", 575, 150, 10, 0],
		["wait", 1_500],
		["seek", 575, 150],
		["shot", "platinum-85-tearoff-outline"],
		["up"],
		["settle", 1_000, 8_000],
		["seek", 300, 200],
		["shot", "platinum-85-tearoff-palette"],
		["palette", PAL, "drag", 328, 147],
		...tap85(400, 198),
		["seek", 100, 300],
		["shot", "platinum-85-switcher-click"],
		["palette", PAL, "click", ...PAL_ZOOM_LIST],
		["seek", 100, 300],
		["shot", "platinum-85-switcher-no-names"],
		["keyDown", "Alt"],
		["palette", PAL, "click", ...PAL_ZOOM_SMALL],
		["keyUp", "Alt"],
		["seek", 100, 300],
		["shot", "platinum-85-switcher-large-icons"],
		["keyDown", "Alt"],
		["keyDown", "Shift"],
		["palette", PAL, "click", ...PAL_ZOOM_LARGE],
		["keyUp", "Shift"],
		["keyUp", "Alt"],
		["seek", 100, 300],
		["shot", "platinum-85-switcher-horizontal"],
		["keyDown", "Alt"],
		...tap85(353, 183),
		["keyUp", "Alt"],
		["settle", 1_500, 8_000],
		["seek", 100, 300],
		["shot", "platinum-85-switcher-hidden-app"],
		["seek", 600, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-appmenu-hidden-app"],
		["seek", 300, 300],
		["up"],
		["settle", 800, 5_000],
		["seek", 600, 10],
		["keyDown", "Meta"],
		["key", "Tab"],
		["wait", 1_500],
		["settle", 800, 8_000],
		["shot", "platinum-85-command-tab"],
		["keyUp", "Meta"],
		["settle", 800, 5_000],
		// Calculator's face (#CCCCCC) left of its display (white).
		[
			"ensure",
			[
				[268, 130, 0xcccccc],
				[276, 130, 0xffffff],
			],
			appleItem85(APPLE_85.calculator),
			[
				["key", "Meta+w"],
				["settle", 1_000, 10_000],
			],
		],
		...appleItem85(APPLE_85.notePad),
		["seek", 600, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-appmenu-order"],
		["seek", 300, 450],
		["up"],
		["settle", 800, 5_000],
	],
	// Mac OS Help (Help menu, from the Finder) searched for "application
	// switcher", "Switching between open programs" opened and paged down
	// once (the switcher's views) and twice (switching); its "Help me
	// modify the keyboard shortcuts" script: use a shortcut (Yes), the
	// modifier (Control), the key (Cancel). Then the palette closed and
	// the Application menu torn off again (its outline; the palette back,
	// as it was), turned to a list of names and moved to 306,83. Leaves
	// Help Viewer in front.
	help: () => [
		...tap85(400, 230),
		...menu85(233, 70, 260),
		["wait", 15_000],
		["settle", 2_000, 60_000],
		...tap85(150, 63),
		["type", "application switcher"],
		["tapUntilChange", 350, 62, [20, 60, 280, 120], 4, 15_000],
		["tapUntilChange", 150, 162, [20, 60, 280, 120]],
		["key", "PageDown"],
		["settle", 1_500, 10_000],
		["seek", 630, 300],
		["shot", "platinum-85-help-switcher"],
		["key", "PageDown"],
		["settle", 1_500, 10_000],
		["seek", 630, 300],
		["shot", "platinum-85-help-switching"],
		["tapUntilChange", 170, 382, [130, 150, 450, 250], 3, 15_000],
		["seek", 170, 382],
		["shot", "platinum-85-help-shortcut-on"],
		...tap85(440, 237),
		["wait", 6_000],
		["settle", 1_500, 20_000],
		// "Would you like to change the keyboard shortcut?": Yes.
		...tap85(452, 227),
		["wait", 6_000],
		["settle", 1_500, 20_000],
		["seek", 452, 227],
		["shot", "platinum-85-help-shortcut-modifier"],
		...tap85(318, 216),
		["wait", 6_000],
		["settle", 1_500, 20_000],
		["seek", 318, 216],
		["shot", "platinum-85-help-shortcut-key"],
		...tap85(382, 237),
		["wait", 5_000],
		["settle", 1_500, 20_000],
		// "Changing the keyboard shortcut was unsuccessful.": OK.
		["key", "Enter"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		// The palette (buttons across) closed by its close box, the
		// Application menu torn off again (the outline, the pointer at
		// 515,275), the palette moved to 445,130; then turned
		// (Option-Shift-click on its zoom box), small (Option-click) and
		// named (click), and moved to 455,119.
		["palette", PAL, "click", ...PAL_CLOSE],
		["seek", ...APP_MENU_85],
		["down"],
		["wait", 800],
		["move", 590, 80, 10, 0],
		["wait", 500],
		["move", 540, 200, 10, 0],
		["wait", 500],
		["move", 515, 275, 10, 0],
		["wait", 1_500],
		["seek", 515, 275],
		["shot", "platinum-85-tearoff-outline-2"],
		["up"],
		["settle", 1_000, 8_000],
		["palette", PAL, "drag", 445, 130, 6, 19],
		["seek", 515, 275],
		["shot", "platinum-85-tearoff-reopened"],
		["keyDown", "Alt"],
		["keyDown", "Shift"],
		["palette", PAL, "click", ...PAL_ZOOM_ACROSS],
		["keyUp", "Shift"],
		["keyUp", "Alt"],
		["keyDown", "Alt"],
		["palette", PAL, "click", ...PAL_ZOOM_LARGE],
		["keyUp", "Alt"],
		["palette", PAL, "click", ...PAL_ZOOM_SMALL],
		["palette", PAL, "drag", 455, 119],
		["seek", 630, 300],
		["shot", "platinum-85-switcher-palette"],
	],
	// Date & Time (Mac OS 8.5's, its captures in `date-time/`): the
	// Control Panels folder opened from the Apple menu, Date & Time opened
	// from it (the panel at 131,38); Date Formats, Time Formats, Set Time
	// Zone and Clock Options, each cancelled; a click on the menu bar's
	// clock (the date); Use a Network Time Server checked, its Server
	// Options, cancelled, and unchecked; the Help button held; the panel
	// and the folder closed. Then SimpleText's Open box (SimpleText from
	// the Applications folder): its list's selected row in the Highlight
	// Color.
	datetime: () => [
		["outdir", "mac-os-8.5/date-time"],
		...tap85(300, 250),
		...appleItem85(APPLE_85.controlPanels),
		...dbl85(65, 210, 5_000),
		["seek", 630, 300],
		["shot", "85-date-time"],
		...dateTimeDialog85(232, 132, "85-date-formats", 495, 302),
		...dateTimeDialog85(408, 132, "85-time-formats", 450, 261),
		...dateTimeDialog85(418, 229, "85-set-time-zone", 400, 290),
		...dateTimeDialog85(426, 365, "85-clock-options", 443, 341),
		["seek", 488, 10],
		["down"],
		["wait", 150],
		["up"],
		["wait", 600],
		["shot", "85-menu-bar-clock-date"],
		["settle", 1_000, 8_000],
		...tap85(167, 265),
		["seek", 630, 300],
		["shot", "85-network-time-on"],
		...dateTimeDialog85(420, 295, "85-server-options", 371, 266),
		...tap85(167, 265),
		["seek", 157, 380],
		["down"],
		["wait", 600],
		["seek", 166, 389],
		["shot", "85-help-button-pressed"],
		["seek", 300, 300],
		["up"],
		["settle", 1_000, 8_000],
		...tap85(141, 47),
		// SimpleText (Macintosh HD > Applications), its untitled window
		// closed, and its Open box.
		...dbl85(592, 49),
		...dbl85(196, 92),
		...dbl85(82, 278, 8_000),
		["key", "Meta+w"],
		["settle", 1_000, 8_000],
		["key", "Meta+o"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		["seek", 630, 300],
		["shot", "85-standard-file-highlight"],
		["key", "Escape"],
		["settle", 1_000, 8_000],
		["key", "Meta+q"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["key", "Meta+Alt+w"],
		["settle", 1_000, 10_000],
		["outdir", "mac-os-8.5"],
	],
	// From the Finder in front, no printer chosen: the File menu held open
	// over the selected startup disk (its first item highlighted); then,
	// nothing selected, File > Page Setup (the
	// Finder's stop alert, the Apple title dimmed); then Mac OS Help
	// opened, its window moved to 295,284, and Page Setup again, the Apple,
	// Help and Application menus held open under the alert.
	pagesetup: () => [
		...tap85(592, 50),
		["seek", FILE_85, 10],
		["down"],
		["wait", 1_000],
		["seek", 90, 27],
		["shot", "platinum-85-file-title-open"],
		["seek", 300, 470],
		["up"],
		["settle", 800, 5_000],
		...tap85(300, 250),
		...menu85(FILE_85, 251, 70),
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["seek", 80, 253],
		["shot", "platinum-85-apple-title-dimmed"],
		["key", "Enter"],
		["settle", 1_000, 8_000],
		...menu85(HELP_85, 70, 260),
		["wait", 15_000],
		["settle", 2_000, 60_000],
		...press85(100, 33, 392, 294),
		...tap85(300, 250),
		...menu85(FILE_85, 251, 70),
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["seek", 100, 253],
		["shot", "platinum-85-pagesetup-alert"],
		["seek", 22, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-pagesetup-alert-apple-menu"],
		["seek", 300, 460],
		["up"],
		["settle", 800, 5_000],
		["seek", 233, 9],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-pagesetup-alert-help-menu"],
		["seek", 300, 460],
		["up"],
		["settle", 800, 5_000],
		["seek", 600, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-pagesetup-alert-application-menu"],
		["seek", 300, 460],
		["up"],
		["settle", 800, 5_000],
		["key", "Enter"],
		["settle", 1_000, 8_000],
	],
	// Script Editor (Macintosh HD > Apple Extras > AppleScript), with Help
	// Viewer, Calculator and Note Pad quit first: a script that brings the
	// Finder forward and then displays a dialog, run: the Application
	// menu's title blinks (the Finder's name, then Script Editor's icon,
	// two consecutive frames), the palette (names, at 398,194) and the
	// menu held open show the notification; Script Editor brought forward
	// (the dialog OK'd), the palette collapsed and expanded again; a script
	// that displays a dialog in front, the palette moved to 455,221 first:
	// the Application menu's title pressed, Command-Tab, a click on the
	// Finder's button, all doing nothing. Then Script Editor quit without
	// saving and its windows closed.
	scripteditor: () => [
		["key", "Escape"],
		["settle", 1_000, 5_000],
		["key", "Meta+q"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...menu85(APP_MENU_85[0], 82, 590),
		["key", "Meta+q"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...menu85(APP_MENU_85[0], 98, 590),
		["key", "Meta+q"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...tap85(300, 250),
		...dbl85(592, 49),
		...openByName85("Apple Extras"),
		...openByName85("AppleScript"),
		...openByName85("Script Editor", 10_000),
		["type85", 'tell application "Finder" to activate'],
		["key", "Enter"],
		["type85", 'display dialog "hello"'],
		["settle", 800, 5_000],
		["key", "Meta+r"],
		["wait", 3_000],
		[
			"blinkPair",
			"platinum-85-appmenu-blink-name",
			"platinum-85-appmenu-blink-request",
			600,
			5,
			620,
			13,
		],
		["palette", PAL, "drag", 398, 194],
		["seek", 585, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-switcher-notification"],
		["seek", 300, 460],
		["up"],
		["settle", 800, 5_000],
		...menu85(APP_MENU_85[0], 98, 590),
		["wait", 2_000],
		["key", "Enter"],
		["settle", 1_000, 8_000],
		["palette", PAL, "click", ...PAL_COLLAPSE_LIST],
		["seek", 585, 10],
		["shot", "platinum-85-switcher-collapsed"],
		["palette", PAL, "click", ...PAL_COLLAPSE_LIST],
		["palette", PAL, "drag", 455, 221],
		["key", "Meta+a"],
		["type85", 'display dialog "modal"'],
		["key", "Meta+r"],
		["wait", 3_000],
		["settle", 1_500, 20_000],
		["seek", 585, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-appmenu-modal"],
		["up"],
		["settle", 800, 5_000],
		["keyDown", "Meta"],
		["key", "Tab"],
		["wait", 1_500],
		["settle", 800, 8_000],
		["shot", "platinum-85-command-tab-modal"],
		["keyUp", "Meta"],
		["palette", PAL, "click", 72, 28],
		["seek", 630, 470],
		["shot", "platinum-85-switcher-modal"],
		// The dialog OK'd, the Command-Tab it held brings Stickies forward:
		// Script Editor brought back by its button, quit without saving
		// (Don't Save), the palette closed.
		["key", "Enter"],
		["settle", 1_000, 8_000],
		["palette", PAL, "click", 72, 52],
		["key", "Meta+q"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		...tap85(239, 175),
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["palette", PAL, "click", ...PAL_CLOSE],
		["key", "Meta+Alt+w"],
		["settle", 1_000, 10_000],
	],
	// Appearance (from the Control Panels folder), its Desktop tab's Place
	// Picture: Navigation Services' Choose a File (Desktop Pictures); the
	// box moved to 165,156 and grown 32 x 25, its Favorites, Shortcuts and
	// Location menus held open (Convergency selected); cancelled,
	// Appearance's window and the folder closed (Appearance left running).
	navchoose: () => [
		...tap85(300, 250),
		...appleItem85(APPLE_85.controlPanels),
		...dbl85(65, 85, 8_000),
		...tap85(438, 112),
		["wait", 1_000],
		...tap85(504, 319),
		["wait", 3_000],
		["settle", 1_500, 20_000],
		["seek", 630, 300],
		["shot", "platinum-85-nav-choose-file"],
		...press85(300, 116, 360, 166),
		// Grown 30 x 25 by its size box, as the references' box was.
		...press85(585, 433, 615, 458),
		...tap85(253, 271),
		...heldPress85(552, 200, "platinum-85-nav-favorites"),
		...heldPress85(518, 200, "platinum-85-nav-shortcuts"),
		...heldPress85(280, 200, "platinum-85-nav-location"),
		["key", "Escape"],
		["settle", 1_000, 8_000],
		// Appearance's window closed, the application left open: quitting
		// Appearance crashes the emulator's page.
		...tap85(171, 77),
		...tap85(300, 250),
		["key", "Meta+Alt+w"],
		["settle", 1_000, 10_000],
	],
	// Stickies brought forward by a click in the welcome note, the note
	// closed (Stickies' fixed alert), the Edit menu pulled down under it;
	// cancelled.
	stickiesalert: () => [
		...tap85(550, 160),
		["key", "Meta+w"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["seek", EDIT_85, 10],
		["down"],
		["wait", 1_000],
		["settle", 500, 4_000],
		["shot", "platinum-85-edit-title-open-under-alert"],
		["seek", 300, 470],
		["up"],
		["settle", 800, 5_000],
		["key", "Escape"],
		["settle", 1_000, 8_000],
	],
	// Note Pad (Apple menu) zoomed, the Application menu torn off past
	// its four applications (the palette, names) and moved over the
	// Control Strip, its frame at 30,392; then the zoom undone, Note Pad
	// quit and the palette closed.
	overstrip: () => [
		...appleItem85(APPLE_85.notePad),
		["type", "abcdexfghij"],
		...tap85(236, 41),
		["seek", ...APP_MENU_85],
		["down"],
		["wait", 800],
		["move", 590, 60, 10, 0],
		["wait", 500],
		["move", 585, 120, 10, 0],
		["wait", 500],
		["move", 575, 230, 10, 0],
		["wait", 1_500],
		["seek", 575, 230],
		["up"],
		["settle", 1_000, 8_000],
		// Right of the zoomed Note Pad's close box, which the search
		// would take for the palette's; dragged again until its close box
		// shows at 33,396 (a drag made before the torn-off palette had
		// settled left it where it was).
		[
			"ensure",
			[[33, 396, 0x222222]],
			[
				["wait", 1_000],
				["settle", 800, 8_000],
				["palette", [100, 40, 639, 470], "drag", 30, 392],
			],
		],
		["seek", 400, 150],
		["shot", "platinum-85-switcher-over-strip"],
		...tap85(609, 33),
		["key", "Meta+q"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["palette", PAL, "click", ...PAL_CLOSE],
	],
	// Stickies quit (the desktop clear of its notes); the Control Strip
	// application (Control Panels) and its window; the Trash empty, then
	// full (a new folder dragged to it), Special > Empty Trash (the
	// Finder's movable alert, then dragged), cancelled; Macintosh HD
	// selected and put away (its movable stop alert).
	desktop: () => [
		...quitStickies85,
		...controlPanel85(123),
		["seek", 630, 305],
		["shot", "platinum-85-control-strip-panel"],
		["key", "Meta+w"],
		["settle", 1_000, 8_000],
		...tap85(300, 250),
		["seek", 630, 305],
		["shot", "platinum-85-trash-empty"],
		["key", "Meta+n"],
		["wait", 2_000],
		["settle", 1_000, 8_000],
		["key", "Enter"],
		["settle", 1_000, 8_000],
		["key", "Meta+Backspace"],
		["wait", 2_000],
		["settle", 1_000, 8_000],
		["seek", 600, 330],
		["shot", "platinum-85-trash-full"],
		...menu85(SPECIAL_85, 28, 200),
		["wait", 1_500],
		["settle", 1_000, 8_000],
		["seek", 630, 305],
		["shot", "platinum-85-finder-empty-trash-alert-640x480"],
		["shot", "platinum-85-icons-empty-trash-alert"],
		...press85(300, 72, 327, 177),
		["seek", 325, 335],
		["shot", "platinum-85-finder-empty-trash-alert-dragged"],
		["key", "Escape"],
		["settle", 1_000, 8_000],
		...tap85(...HD_85),
		["key", "Meta+y"],
		["wait", 1_500],
		["settle", 1_000, 8_000],
		["seek", 630, 305],
		["shot", "platinum-85-finder-putaway-alert-640x480"],
		["key", "Enter"],
		["settle", 1_000, 8_000],
	],
	// The Appearance control panel (from the Control Panels submenu) with
	// Themes chosen, then Fonts; font smoothing off there (its Fonts tab),
	// the Views Font pop-up held open; the window closed and
	// Stickies brought forward (its notes). Then, smoothing off, the
	// Finder at rest, its Apple menu, Control Panels submenu (and scrolled)
	// and Edit menu held open; Macintosh HD's window; moved down and the
	// Applications window opened above it, Macintosh HD's brought forward
	// again; Apple Video Player and its Apple Guide window; the
	// Applications window made narrower than its title.
	smoothingoff: () => [
		...controlPanel85(43),
		// The Appearance control panel's tab control, the reference for
		// Platinum's components/_Tabs.scss: with Themes chosen (the first
		// tab), then with Fonts chosen (a tab between two others). Its
		// window can draw after the screen first settles (a click on a tab
		// made before it did chose nothing), so the scene waits for the
		// pane's frame (row 121) under the window's body.
		[
			"ensure",
			[
				[300, 95, 0xdddddd],
				[300, 121, 0x000000],
			],
			[["wait", 1_000]],
			[],
			30,
		],
		...tap85(205, 110),
		["seek", 560, 420],
		["shot", "platinum-85-appearance-themes"],
		...tap85(373, 110),
		["wait", 1_000],
		["seek", 560, 420],
		["shot", "platinum-85-appearance-fonts"],
		...tap85(219, 315),
		["seek", 414, 244],
		["down"],
		["wait", 1_200],
		["seek", 560, 420],
		["shot", "platinum-85-views-font-popup"],
		["seek", 100, 470],
		["up"],
		["settle", 1_000, 6_000],
		...tap85(171, 77),
		...appleItem85(APPLE_85.stickies),
		["wait", 3_000],
		["settle", 1_500, 20_000],
		...tap85(300, 250),
		["seek", 300, 250],
		["shot", "platinum-85-apple-title"],
		["seek", 22, 10],
		["down"],
		["wait", 1_000],
		["seek", 420, 300],
		["shot", "platinum-85-apple-menu"],
		["seek", 100, APPLE_85.controlPanels],
		["wait", 1_000],
		["seek", 250, APPLE_85.controlPanels],
		// Down in two steps: a long seek can overshoot onto the scroll
		// arrow, which scrolls the submenu.
		["seek", 280, 380],
		["wait", 500],
		["seek", 280, 440],
		["shot", "platinum-85-control-panels-submenu"],
		["seek", 230, 459],
		["wait", 2_000],
		["settle", 1_000, 6_000],
		["shot", "platinum-85-control-panels-submenu-scrolled"],
		["seek", 420, 300],
		["up"],
		["settle", 800, 5_000],
		["seek", EDIT_85, 10],
		["down"],
		["wait", 1_000],
		["seek", 420, 300],
		["shot", "platinum-85-edit-menu"],
		["up"],
		["settle", 800, 5_000],
		...dbl85(592, 49),
		["seek", 632, 305],
		["shot", "platinum-85-finder-document-window"],
		...press85(215, 35, 215, 345),
		...dbl85(196, 405),
		...tap85(300, 345),
		["seek", 632, 305],
		["shot", "platinum-85-finder-inactive-window"],
		["shot", "platinum-85-finder-menu-bar"],
		...appleItem85(APPLE_85.videoPlayer),
		["wait", 12_000],
		["settle", 2_000, 60_000],
		...menu85(290, 72, 320),
		["wait", 8_000],
		["settle", 2_000, 40_000],
		["seek", 632, 305],
		["shot", "platinum-85-guide-floating-window"],
		// The Guide window closed (its close box), then the Applications
		// window brought forward.
		...tap85(96, 101),
		["wait", 1_500],
		["settle", 1_000, 10_000],
		...tap85(200, 30),
		...press85(397, 326, 174, 326),
		["seek", 632, 305],
		["shot", "platinum-85-finder-long-title"],
	],
	// From boot, Stickies quit (no notes on the desktop) and a new folder
	// put in the Trash (full, as `desktop` leaves it). The icons:
	// Macintosh HD's window in icon
	// view (its desktop icon just opened), as a list (active, then
	// inactive), with small icons kept arranged, as buttons (scrolled to
	// its end); the System Folder zoomed, as icons (top, end) and buttons
	// (top, a page down, end); Extensions zoomed in its list view, as
	// icons (top, five, six and seven pages down), arranged by name and
	// two pixels wider (top, a page down, end), as buttons (the same);
	// Apple Menu Items, Preferences and Applications grown to their
	// captures' sizes, Fonts and the System suitcase zoomed, each as
	// icons and buttons.
	icons: () => [
		...quitStickies85,
		...tap85(300, 250),
		["key", "Meta+n"],
		["wait", 2_000],
		["settle", 1_000, 8_000],
		["key", "Enter"],
		["settle", 1_000, 8_000],
		["key", "Meta+Backspace"],
		["wait", 2_000],
		["settle", 1_000, 8_000],
		...tap85(300, 300),
		...dbl85(...HD_85),
		["seek", 591, 52],
		["shot", "platinum-85-icons-hd"],
		["seek", 630, 305],
		["shot", "platinum-85-folder-icon-view"],
		...menu85(VIEW_85, VIEW_AS_LIST_85, 150),
		["seek", 450, 330],
		["shot", "platinum-85-icons-hd-list"],
		...tap85(300, 400),
		["seek", 630, 305],
		["shot", "platinum-85-folder-list-view"],
		...tap85(215, 35),
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		...menu85(VIEW_85, VIEW_OPTIONS_85, 150),
		["wait", 1_500],
		...tap85(288, 264),
		...tap85(217, 188),
		...tap85(427, 343),
		["seek", 450, 330],
		["shot", "platinum-85-icons-hd-small"],
		// Standard icons, still kept arranged (by name: the grid's order
		// is no longer the disk's), then arranged by none, the icons left
		// where that put them.
		...menu85(VIEW_85, VIEW_OPTIONS_85, 150),
		["wait", 1_500],
		...tap85(348, 264),
		...tap85(427, 343),
		...menu85(VIEW_85, VIEW_OPTIONS_85, 150),
		["wait", 1_500],
		...tap85(224, 141),
		...tap85(427, 343),
		...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
		["key", "End"],
		["settle", 1_000, 5_000],
		["seek", 600, 330],
		["shot", "platinum-85-icons-hd-buttons"],
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		// The System Folder.
		...openByName85("System Folder"),
		...tap85(396, 35),
		["seek", 396, 34],
		["shot", "platinum-85-icons-system-folder"],
		["key", "End"],
		["settle", 1_000, 5_000],
		["seek", 549, 440],
		["shot", "platinum-85-icons-system-folder-2"],
		["key", "Home"],
		...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
		["seek", 600, 330],
		["shot", "platinum-85-icons-system-folder-buttons"],
		["key", "PageDown"],
		["settle", 1_000, 5_000],
		["shot", "platinum-85-icons-system-folder-buttons-2"],
		["key", "End"],
		["settle", 1_000, 5_000],
		["shot", "platinum-85-icons-system-folder-buttons-3"],
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		// Extensions.
		...openByName85("Extensions"),
		...tap85(396, 35),
		["wait", 1_500],
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		["seek", 630, 305],
		["shot", "platinum-85-icons-extensions-generic"],
		...pageDown85(5),
		["shot", "platinum-85-icons-extensions-printinglib"],
		...pageDown85(1),
		["shot", "platinum-85-icons-extensions-quicktime"],
		...pageDown85(1),
		["shot", "platinum-85-icons-extensions-sound-manager"],
		...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		["seek", 600, 330],
		["shot", "platinum-85-icons-extensions-generic-buttons"],
		// Buttons are taller than icons: nine and eleven pages down show
		// the icons' QuickTime and Sound Manager pages.
		...pageDown85(9),
		["shot", "platinum-85-icons-extensions-quicktime-buttons"],
		...pageDown85(2),
		["shot", "platinum-85-icons-extensions-sound-manager-buttons"],
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		...arrangeByName85(),
		...press85(558, 470, 560, 470),
		["key", "Home"],
		["settle", 1_000, 5_000],
		["seek", 600, 300],
		["shot", "platinum-85-icons-extensions"],
		...pageDown85(1),
		["shot", "platinum-85-icons-extensions-2"],
		["key", "End"],
		["settle", 1_000, 5_000],
		["shot", "platinum-85-icons-extensions-3"],
		...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		["seek", 600, 330],
		["shot", "platinum-85-icons-extensions-buttons"],
		// A page and two clicks of the down arrow: FM Radio Extension's row
		// in view.
		...pageDown85(1),
		...tap85(551, 447),
		...tap85(551, 447),
		["seek", 600, 330],
		["shot", "platinum-85-icons-extensions-buttons-2"],
		["key", "End"],
		["settle", 1_000, 5_000],
		["shot", "platinum-85-icons-extensions-buttons-3"],
		["key", "Meta+w"],
		["settle", 1_500, 8_000],
		// Apple Menu Items, Fonts and Preferences (the System Folder's top).
		// Arranged by name (four columns), its buttons scrolled to the end.
		...folderIconsButtons85(
			"Apple Menu Items",
			[553, 447],
			"apple-menu-items",
			[600, 330],
			{ arrange: true, buttonsKey: "End" },
		),
		...folderIconsButtons85("Fonts", "zoom", "fonts", [630, 305]),
		// Preferences (icons only), and a copy of Apple Menu Options Prefs
		// Option-dragged from it to the desktop.
		...openByName85("Preferences"),
		...grow85(538, 415),
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		["seek", 600, 300],
		["shot", "platinum-85-icons-preferences"],
		// Pressed 19,16 into the icon (at 62,72) and let go so the copy's
		// top left is at 585,248, the reference's; again while no copy
		// shows there (a press that only selected the icon).
		[
			"ensure",
			[
				[600, 255, 0xeaeaea],
				[584, 260, 0x9999cc],
			],
			[
				// While an icon drags the emulated pointer falls short of
				// the host's (38 pixels over this one), and `seek`'s
				// corrections push it past the screen's edge: it is moved
				// to the right edge, where the emulated pointer stops at
				// 639 whatever it lost, then 36 pixels left, slowly.
				["keyDown", "Alt"],
				["seek", 81, 88],
				["down"],
				["wait", 600],
				["move", 300, 180, 8, 500],
				["move", 639, 264, 8, 800],
				["move", 639, 264, 2, 500],
				["move", 603, 264, 35, 1_000],
				["up"],
				["settle", 800, 8_000],
				["keyUp", "Alt"],
				["wait", 2_000],
				["settle", 1_000, 8_000],
			],
		],
		["seek", 620, 200],
		["shot", "platinum-85-icons-preferences-desktop"],
		["key", "Meta+w"],
		["settle", 1_500, 8_000],
		// The System suitcase (the System Folder's end).
		["key", "End"],
		["settle", 1_000, 5_000],
		...folderIconsButtons85("System", "zoom", "system-suitcase", [630, 305]),
		["key", "Meta+w"],
		["settle", 1_500, 8_000],
		// Applications (Macintosh HD's).
		...folderIconsButtons85(
			"Applications",
			[397, 326, 397, 376],
			"applications",
			[600, 330],
		),
		["key", "Meta+Alt+w"],
		["settle", 1_500, 8_000],
		// Control Panels (Apple menu), grown as Apple Menu Items and
		// arranged by name (four columns); its buttons two clicks of the
		// down arrow (at 544,419) from the top.
		...appleItem85(APPLE_85.controlPanels),
		...grow85(553, 447),
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		...arrangeByName85(),
		["key", "Home"],
		["settle", 1_000, 5_000],
		["seek", 600, 300],
		["shot", "platinum-85-icons-control-panels"],
		...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
		["key", "Home"],
		["settle", 1_000, 5_000],
		...tap85(544, 419),
		...tap85(544, 419),
		["seek", 600, 330],
		["shot", "platinum-85-icons-control-panels-buttons"],
		["key", "Meta+Alt+w"],
		["settle", 1_500, 8_000],
		// The first click in an inactive Finder window: Applications opened
		// from Macintosh HD's window and moved down to y 292; a click on
		// Utilities in the (inactive) Macintosh HD window activates it and
		// selects the icon.
		...dbl85(...HD_85),
		...openByName85("Applications"),
		...press85(200, 35, 200, 302),
		["seek", 500, 450],
		["shot", "platinum-85-first-click-icon-before"],
		// Utilities, the name grid's first column, third row.
		...tap85(43, 214),
		["seek", 500, 450],
		["shot", "platinum-85-first-click-icon"],
		["key", "Meta+Alt+w"],
		["settle", 1_500, 8_000],
		// The desktop with the Trash full (since `desktop`), as icons and
		// as buttons; the Trash emptied, as icons and as buttons; back to
		// icons.
		...tap85(300, 300),
		["seek", 450, 330],
		["shot", "platinum-85-icons-desktop-trash-full"],
		...menu85(VIEW_85, VIEW_AS_BUTTONS_85, 150),
		["seek", 450, 330],
		["shot", "platinum-85-icons-desktop-trash-full-buttons"],
		...menu85(SPECIAL_85, 28, 200),
		["wait", 1_500],
		["key", "Enter"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["seek", 600, 330],
		["shot", "platinum-85-icons-desktop-buttons"],
		...menu85(VIEW_85, VIEW_AS_ICONS_85, 150),
		["seek", 560, 100],
		["shot", "platinum-85-icons-desktop"],
	],
	// From boot, Stickies quit. The Finder's zoom rectangles: Macintosh HD
	// selected on the desktop
	// and opened (File > Open), recorded; then its window closed (Command-W),
	// recorded.
	zoomrects: () => [
		...quitStickies85,
		...tap85(300, 250),
		...tap85(...HD_85),
		["recordStart"],
		...menu85(FILE_85, 44, 70),
		["wait", 3_000],
		["settle", 1_000, 8_000],
		["recordStop", "zoom-rects/mac-os-8.5/open-from-desktop"],
		["recordStart"],
		["key", "Meta+w"],
		["wait", 3_000],
		["settle", 1_000, 8_000],
		["recordStop", "zoom-rects/mac-os-8.5/close-to-desktop-icon"],
	],
	// Sherlock (Apple menu), "read" typed in its name criterion, then
	// Navigation Services' boxes: File > Save Search Criteria (Save: Find,
	// the Desktop), Macintosh HD opened, the box moved 60 left and 50 down
	// and grown 80 x 30 and cancelled, then Save again (back at that rect,
	// in Macintosh HD), Command-D (the Desktop) and Command-N in it (New
	// Folder, cancelled, as the references' were, in that order); File >
	// Open Search Criteria (Open: Find), its list in Apple Extras sorted by
	// Date Modified. Then Sherlock quit.
	sherlock: () => [
		...appleItem85(APPLE_85.sherlock),
		["wait", 8_000],
		["settle", 2_000, 60_000],
		["type", "read"],
		["settle", 800, 5_000],
		["key", "Meta+s"],
		["wait", 4_000],
		["settle", 1_500, 30_000],
		["seek", 630, 300],
		["shot", "platinum-85-nav-save"],
		...dbl85(190, 199),
		...press85(320, 115, 260, 165),
		...press85(464, 435, 544, 465),
		...tap85(400, 450),
		["key", "Meta+s"],
		["wait", 4_000],
		["settle", 1_500, 30_000],
		["seek", 630, 300],
		["shot", "platinum-85-nav-save-resized"],
		["key", "Meta+d"],
		["wait", 1_500],
		["settle", 1_000, 10_000],
		["key", "Meta+n"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
		["shot", "platinum-85-nav-new-folder"],
		["key", "Escape"],
		["settle", 1_000, 8_000],
		["key", "Escape"],
		["settle", 1_000, 8_000],
		// Open: Find (File > Open Search Criteria…, which has no keyboard
		// equivalent: Command-O is Open Item), its box at the Save box's
		// first place; chosen again, after Escape, when another box came.
		[
			"ensure",
			[
				[106, 200, 0xdddddd],
				[300, 116, 0xcccccc],
			],
			[
				["wait", 1_500],
				...menu85(FILE_85, 183, 100),
				["wait", 4_000],
				["settle", 1_500, 30_000],
			],
			[
				["key", "Escape"],
				["settle", 1_000, 8_000],
			],
		],
		["seek", 630, 300],
		["shot", "platinum-85-nav-open"],
		...dbl85(190, 202),
		...dbl85(190, 202),
		...tap85(461, 181),
		["seek", 630, 300],
		["shot", "platinum-85-nav-open-sorted-by-date"],
		["key", "Escape"],
		["settle", 1_000, 8_000],
		["key", "Meta+q"],
		["wait", 3_000],
		["settle", 1_000, 15_000],
	],
	// Note Pad (Apple menu) over Apple System Profiler, "abcdefghijklmnop"
	// typed, the Finder brought forward from the Application menu, then one
	// click in Note Pad's text after "abc" (it only activates the window)
	// and "x" typed. Then Apple System Profiler quit.
	firstclick: () => [
		...appleItem85(APPLE_85.notePad),
		["key", "Meta+a"],
		["type", "abcdefghijklmnop"],
		["settle", 800, 5_000],
		["seek", ...APP_MENU_85],
		["down"],
		["wait", 800],
		["seek", 510, 100],
		["up"],
		["settle", 1_000, 8_000],
		["seek", 510, 100],
		["shot", "platinum-85-first-click-finder-front"],
		...tap85(59, 65),
		["shot", "platinum-85-first-click-text"],
		["type", "x"],
		["settle", 800, 5_000],
		["shot", "platinum-85-first-click-typed"],
		...tap85(450, 300),
		["key", "Meta+q"],
		["wait", 2_000],
		["settle", 1_000, 15_000],
	],
	// Note Pad's window (frame 29,29) dragged by its title bar to 515,200,
	// then from there toward 300,24 (the outline's top at 14, under the
	// menu bar) and let go; by its bottom frame edge up under the menu bar,
	// then from that edge down to 111,324 (the outline back at 29,29) and
	// let go there. Then its text cleared and the window zoomed, and its
	// grow box held at 400,305, let go where it was, the zoom undone, the
	// text cleared and Note Pad quit.
	notepad: () => [
		["wait", 8_000],
		["settle", 1_500, 20_000],
		// Note Pad brought forward from the Application menu (Finder,
		// Note Pad, Stickies).
		...menu85(APP_MENU_85[0], 98, 590),
		["wait", 1_500],
		...press85(79, 39, 565, 210),
		...press85(
			565,
			210,
			300,
			24,
			"platinum-85-window-drag-outline-under-menu-bar",
		),
		...press85(332, 309, 332, 24),
		...press85(332, 24, 111, 324, "platinum-85-window-drag-outline"),
		["key", "Meta+a"],
		["key", "Backspace"],
		["settle", 600, 4_000],
		...tap85(236, 41),
		["seek", 575, 395],
		["shot", "platinum-85-window-zoomed"],
		["key", "Meta+a"],
		["type", "abcdexfghi"],
		["seek", 626, 466],
		["down"],
		["wait", 600],
		["seek", 400, 305],
		["shot", "platinum-85-window-grow-image"],
		["seek", 626, 466],
		["up"],
		["settle", 800, 5_000],
		...tap85(609, 33),
		["key", "Meta+a"],
		["key", "Backspace"],
		["key", "Meta+q"],
		["wait", 2_000],
		["settle", 1_000, 10_000],
	],
	// Held controls, from the bare desktop: the Control Strip's first
	// module held (its menu open over the cell's top three rows, the
	// pointer moved off the menu) and let go outside it; the strip's
	// collapse box held, the pointer's tip on the box's last pixel so the
	// arrow hides none of it, and let go off the box; Date & Time opened
	// from the Control Panels submenu (the panel at 131,38) and its Set
	// Time Zone button held, the pointer's tip in the button's bottom
	// right corner, let go off the button; its Date Formats box opened and
	// the default button, OK, held the same way, let go off it, and the
	// box cancelled; the panel closed.
	pressed: () => [
		["seek", 44, 468],
		["down"],
		["wait", 1_000],
		["seek", 250, 300],
		["settle", 500, 5_000],
		["shot", "platinum-85-control-strip-module-pressed"],
		["seek", 400, 250],
		["up"],
		["settle", 800, 8_000],
		["seek", 13, 478],
		["down"],
		["wait", 800],
		["shot", "platinum-85-control-strip-collapse-pressed"],
		["seek", 300, 250],
		["up"],
		["settle", 800, 8_000],
		...controlPanel85(139),
		["seek", 474, 236],
		["down"],
		["wait", 800],
		["shot", "platinum-85-push-button-pressed"],
		["seek", 560, 400],
		["up"],
		["settle", 800, 8_000],
		...tap85(232, 132),
		["wait", 2_000],
		["settle", 1_500, 20_000],
		["seek", 519, 340],
		["down"],
		["wait", 800],
		["shot", "platinum-85-default-button-pressed"],
		["seek", 300, 440],
		["up"],
		["settle", 800, 8_000],
		...tap85(495, 302),
		...tap85(141, 47),
	],
	// The Finder's pop-up window, Macintosh HD's: the View menu held open,
	// "as Pop-up Window" chosen. The command docks the window at the
	// screen's left edge, its left frame off the screen and its closed tab
	// under the Control Strip, so it is not shot there: its tab is dragged
	// up, which makes it a window again, and the window is dragged by its
	// title bar to the bottom edge, right of the strip (shot with the
	// button held: the outline is a tab's) and let go. The drop leaves it
	// closed; a click on the tab opens it, and a click on the desktop
	// closes it again.
	popup: () => [
		...quitStickies85,
		...dbl85(...HD_85),
		...heldPress85(VIEW_85, 10, "platinum-85-view-menu"),
		...menu85(VIEW_85, VIEW_AS_POPUP_85, 150),
		["wait", 2_000],
		["settle", 1_000, 8_000],
		...press85(100, 245, 300, 95),
		["seek", 300, 95],
		["down"],
		["wait", 600],
		// A seek cannot check a pointer below y 470: the finder needs the
		// arrow's first rows on the screen. This one overshoots; the capture
		// has the pointer at (375, 479).
		["seek", 366, 478],
		["wait", 800],
		["shot", "platinum-85-popup-window-drag"],
		["up"],
		["wait", 1_000],
		["settle", 1_500, 8_000],
		["seek", 620, 320],
		["shot", "platinum-85-popup-window-dropped"],
		...tap85(366, 470),
		["wait", 1_000],
		["settle", 1_000, 8_000],
		["seek", 620, 320],
		["shot", "platinum-85-popup-window-open"],
		...tap85(620, 320),
		["wait", 1_500],
		["settle", 1_000, 8_000],
		["shot", "platinum-85-popup-window-closed"],
	],
	// What a drag does to that window, from the bare desktop: Macintosh HD's
	// window dragged down by its title bar, shot on the last row where its
	// outline is a window's (459) and the first where it is a pop-up
	// window's (460), and let go below, which docks it closed. Then its
	// closed tab: moved sideways first it only slides, however high the
	// pointer goes after that; moved up first it lifts the open window's
	// outline out of the edge, and one pixel past the window's full height
	// the outline is a document window's.
	popupdrag: () => [
		...quitStickies85,
		...dbl85(...HD_85),
		["seek", 300, 35],
		["down"],
		["wait", 600],
		["seek", 366, 459],
		["shot", "platinum-85-popup-drag-window-459"],
		["seek", 366, 460],
		["shot", "platinum-85-popup-drag-window-460"],
		["seek", 366, 465],
		["up"],
		["wait", 1_000],
		["settle", 1_500, 8_000],
		["seek", 366, 470],
		["down"],
		["wait", 600],
		["seek", 440, 470],
		["seek", 440, 300],
		["shot", "platinum-85-popup-drag-tab-slide"],
		// Not back where it was pressed: that is a click, which opens it.
		["seek", 376, 470],
		["up"],
		["wait", 1_000],
		["settle", 1_500, 8_000],
		["seek", 376, 470],
		["down"],
		["wait", 600],
		["seek", 376, 350],
		["shot", "platinum-85-popup-drag-tab-lift"],
		["seek", 376, 246],
		["shot", "platinum-85-popup-drag-tab-246"],
		["seek", 376, 245],
		["shot", "platinum-85-popup-drag-tab-245"],
		["seek", 376, 200],
		["up"],
		["settle", 1_500, 8_000],
	],
};

/** The 8.5 recipe's groups, each played on its own boot: a group's scenes
 * depend on each other (each leaves what the next expects, named in its
 * comment), the first starting from the bare desktop the boot leaves (the
 * welcome notes up, font smoothing on), so no group depends on another
 * and any group can be captured again alone (`--scenes`). */
export const GROUPS_85 = [
	["appmenu", "firstclick", "notepad"],
	["switcher", "help", "scripteditor"],
	["datetime"],
	["navchoose"],
	["pagesetup"],
	["sherlock"],
	["stickiesalert"],
	["overstrip"],
	["desktop"],
	["icons"],
	["zoomrects"],
	["smoothingoff"],
	["pressed"],
	["popup"],
	["popupdrag"],
];
/** Every 640 x 480 scene, in the order `run` plays them. */
export const ORDER_85 = GROUPS_85.flat();

/** The 8.5 recipe, into `out`, Platinum's screenshots folder: its shots
 * in `mac-os-8.5/` (and `mac-os-8.5/date-time/`), its zoom rectangles in
 * `zoom-rects/mac-os-8.5/`. Each of GROUPS_85 on its own boot at 640 x
 * 480 (the startup screen's two captures, `startup`, recorded as the first
 * boots), then a boot at 1024 x 768 (SCENES_85_1024, `big`) and one at
 * 512 x 384 (SCENES_85_512, `small`). A group runs whole when `wanted`
 * takes any of its scenes. A group that fails is reported and the next
 * one played; the run then exits 1, naming the groups to capture again
 * (`--scenes <their names>`). */
async function run85(out, wanted) {
	const started = Date.now();
	const time = () => `${Math.round((Date.now() - started) / 1000)} s`;
	const runs = [
		...GROUPS_85.map((names) => [
			"640x480",
			names.map((name) => [name, SCENES_85[name]]),
		]),
		["1024x768", Object.entries(SCENES_85_1024)],
		["512x384", Object.entries(SCENES_85_512)],
	].filter(([, scenes]) => scenes.some(([name]) => wanted(name)));
	let startup = wanted("startup");
	if (startup && !runs.some(([size]) => size === "640x480"))
		runs.unshift(["640x480", []]);
	const shots = subfolder(out, "mac-os-8.5");
	mkdirSync(shots, { recursive: true });
	const failed = [];
	for (const [screenSize, scenes] of runs) {
		const names = scenes.map(([name]) => name);
		console.log(
			`boot ${screenSize} for ${names.join(", ") || "startup"} (${time()})`,
		);
		const bootShots =
			startup && screenSize === "640x480"
				? { bootShots: { out: shots, ...BOOT_SHOTS_85 } }
				: {};
		if (bootShots.bootShots) startup = false;
		let emulator;
		try {
			emulator = await bootEmulator({
				disk: "Mac OS 8.5",
				log: console.log,
				screenSize,
				...bootShots,
			});
			emulator.base = out;
			emulator.out = shots;
			// The boot ends at the menu bar; at 640 x 480 a group starts
			// once the Finder has drawn the desktop and the welcome notes
			// (the yellow note's face at 500,80) and the screen is quiet.
			if (screenSize === "640x480") {
				await emulator.waitFor(500, 80, yellow, 120_000);
				await emulator.step(["wait", 3_000]);
				await emulator.step(["settle", 3_000, 60_000]);
			}
			for (const [name, scene] of scenes) {
				console.log(`scene ${name} (${time()})`);
				for (const step of scene()) await emulator.step(step);
				emulator.out = shots;
			}
		} catch (error) {
			console.log(`failed: ${names.join(", ")}: ${error.message}`);
			failed.push(...names);
		} finally {
			await emulator?.close();
		}
	}
	console.log(`done in ${time()}`);
	if (failed.length > 0) {
		console.log(`capture again: --scenes ${failed.join(",")}`);
		process.exitCode = 1;
	}
}

/** Every scene at both depths, then the other depths (color first: a
 * return to 256 colors from Black & White leaves a different palette). */
async function run(out, only, disk = "System 7.5.5", scenes) {
	mkdirSync(out, { recursive: true });
	if (disk === "Mac OS 8.5") {
		const names = only?.split(",").filter(Boolean) ?? [];
		const exact = scenes?.split(",").filter(Boolean);
		const known = [
			"startup",
			...ORDER_85,
			...Object.keys(SCENES_85_1024),
			...Object.keys(SCENES_85_512),
		];
		const unknown = exact?.filter((name) => !known.includes(name)) ?? [];
		if (unknown.length > 0)
			throw new Error(
				`unknown scene ${unknown.join(", ")} (${known.join(", ")})`,
			);
		await run85(out, (name) =>
			exact
				? exact.includes(name)
				: names.length === 0 || names.some((part) => name.includes(part)),
		);
		return;
	}
	const emulator = await bootEmulator({ disk, log: console.log });
	emulator.out = out;
	emulator.base = out;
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
 * again, then the other depths (depth75). */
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
	// The other depths, from Monitors, which the 1-bit pass left away.
	for (const depth of Object.keys(DEPTHS_75)) {
		if (!wanted(`depth-${depth}`)) continue;
		console.log(
			`depth ${depth} (${Math.round((Date.now() - started) / 1000)} s)`,
		);
		await play(depth75(depth));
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

async function serve(port, out, disk, screenSize) {
	mkdirSync(out, { recursive: true });
	const emulator = await bootEmulator({
		disk,
		log: console.log,
		...(screenSize ? { screenSize } : {}),
		...(disk === "Mac OS 8.5" ? { bootShots: { out, ...BOOT_SHOTS_85 } } : {}),
	});
	emulator.out = out;
	emulator.base = out;
	// 7.5's scenes expect Macintosh HD's window where PREPARE_75 puts it.
	const scenes =
		disk === "System 7.5"
			? SCENES_75
			: disk === "Mac OS 8.5"
				? SCENES_85
				: SCENES;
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
	await serve(Number(args[0]), resolve(args[1]), args[2], args[3]);
else if (command === "beep") await beep(resolve(args[0]));
else if (command === "run") {
	const option = (name) => {
		const at = args.indexOf(name);
		return at >= 0 ? args[at + 1] : undefined;
	};
	await run(
		resolve(args[0]),
		option("--only"),
		option("--disk"),
		option("--scenes"),
	);
} else if (command !== undefined)
	throw new Error(`unknown command ${command} (run or serve)`);
