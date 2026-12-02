// Browser check: Platinum's dialogs and floating windows are whole pixels,
// their rings crisp, at 1x and 2x, in Chromium and Firefox alike (the
// window-chrome track's re-review, findings 5 and 11; the unit tests in
// useClassicyWholePixelWindow.test.tsx run on a layout model, since jsdom
// lays nothing out). Run it against a served static Storybook build, as the
// parity tools are (bin/parity/README.md):
//
//   node bin/check-dialog-rings.ts --port <n> [--browser chromium|firefox|both] [--scale 1|2|both]
//
// `--browser firefox` (and `both`) needs a Playwright with Firefox
// installed: point `$PARITY_PLAYWRIGHT` at one that has it
// (bin/parity/parityBrowser.ts). Firefox's 2x is its own device pixel ratio
// (the `layout.css.devPixelsPerPx` preference, with the context's
// `deviceScaleFactor`: either alone leaves its page at 1). For the movable dialog
// box, the movable note alert, the input dialog and the Application
// Switcher's palette, under Platinum, it checks that:
//
// - the window's box is whole CSS pixels (a 64th of a pixel, the browsers'
//   layout unit, is the tolerance), so its border, rings and shadow end on
//   whole device rows;
// - no CSS pixel of the frame (the window's first and last four rows and
//   columns) is drawn in two colors at 2x: each ring is two device rows,
//   none one device row thin;
// - every push button is 20 rows tall (Mac OS 8.x's, `control.height`);
// - with both browsers, each window is the same size in both.
//
// Exit codes: 0 when every check passes, 1 when one fails, 2 on a usage or
// environment error. Build script, not library code: it reports through
// stdout/stderr. Erasable TypeScript only.

import type { Browser, Page } from "playwright";
import { PNG } from "pngjs";
import {
	loadPlaywright,
	PARITY_CHROMIUM_ARGS,
	PARITY_STORY_TIME,
	PARITY_VIEWPORT,
	waitForStoryReady,
} from "./parity/parityBrowser.ts";
import { storyUrl } from "./parity/parityStories.ts";

/** Each story and the window in it to measure. */
const STORIES: readonly { id: string; window: string }[] = [
	{ id: "dialogs-alert--movable-dialog-box", window: ".classicyWindowModal" },
	{ id: "dialogs-alert--movable-note", window: ".classicyWindowModal" },
	{ id: "dialogs-inputdialog--default", window: ".classicyWindowModal" },
	{
		id: "desktop-application-switcher--palette",
		window: ".classicyApplicationSwitcherPalette",
	},
];
/** A push button's height at Platinum's default metrics. */
const BUTTON_HEIGHT = 20;
/** The frame band checked at 2x, in CSS pixels: the border and the two
 * rings inside it (a dialog's), or the floating window's bevel and groove;
 * the title's text and a palette's icons start further in. */
const FRAME = 4;
const LAYOUT_UNIT = 1 / 64;

const usage = () => {
	process.stderr.write(
		"usage: node bin/check-dialog-rings.ts --port <n> [--browser chromium|firefox|both] [--scale 1|2|both]\n",
	);
	process.exit(2);
};

const args = process.argv.slice(2);
const option = (name: string, fallback?: string) => {
	const at = args.indexOf(name);
	if (at === -1) return fallback;
	const value = args[at + 1];
	if (!value) usage();
	return value;
};
const port = option("--port");
if (!port || !/^\d+$/.test(port)) usage();
const browsers = (() => {
	const b = option("--browser", "both");
	if (b === "both") return ["chromium", "firefox"] as const;
	if (b === "chromium" || b === "firefox") return [b] as const;
	return usage();
})();
const scales = (() => {
	const s = option("--scale", "both");
	if (s === "both") return [1, 2];
	if (s === "1" || s === "2") return [Number(s)];
	return usage();
})();
const baseUrl = `http://127.0.0.1:${port}`;

let failed = 0;
const check = (ok: boolean, message: string) => {
	process.stdout.write(`${ok ? "PASS" : "FAIL"} ${message}\n`);
	if (!ok) failed++;
};

const isWhole = (v: number) => Math.abs(v - Math.round(v)) < LAYOUT_UNIT;

type Measured = { rect: number[]; buttons: number[] };

/** The window's box, its push buttons' heights and the clip around it. */
const measure = (page: Page, selector: string) =>
	page.evaluate((sel) => {
		const found = document.querySelector(sel);
		const w = found?.closest(".classicyWindow") ?? found;
		if (!w) return null;
		const r = w.getBoundingClientRect();
		return {
			rect: [r.left, r.top, r.width, r.height],
			buttons: [...w.querySelectorAll("button.classicyButton")].map(
				(b) => b.getBoundingClientRect().height,
			),
		};
	}, selector);

/** CSS pixels of the frame band drawn in more than one color at `scale`. */
const splitPixels = (png: PNG, scale: number): [number, number][] => {
	const cssW = Math.floor(png.width / scale);
	const cssH = Math.floor(png.height / scale);
	const split: [number, number][] = [];
	for (let y = 0; y < cssH; y++)
		for (let x = 0; x < cssW; x++) {
			const inFrame =
				x < FRAME || y < FRAME || x >= cssW - FRAME || y >= cssH - FRAME;
			if (!inFrame) continue;
			const at = (dx: number, dy: number) => {
				const i = ((y * scale + dy) * png.width + x * scale + dx) * 4;
				return (png.data[i] << 16) | (png.data[i + 1] << 8) | png.data[i + 2];
			};
			const first = at(0, 0);
			for (let dy = 0; dy < scale; dy++)
				for (let dx = 0; dx < scale; dx++)
					if (at(dx, dy) !== first) {
						split.push([x, y]);
						dy = scale;
						break;
					}
		}
	return split;
};

const launch = async (
	name: "chromium" | "firefox",
	scale: number,
): Promise<Browser> => {
	const pw = await loadPlaywright();
	if (name === "chromium")
		return pw.chromium.launch({ args: [...PARITY_CHROMIUM_ARGS] });
	return pw.firefox.launch({
		firefoxUserPrefs: { "layout.css.devPixelsPerPx": scale.toFixed(1) },
	});
};

const sizes = new Map<string, number[]>();
for (const scale of scales)
	for (const name of browsers) {
		let browser: Browser | undefined;
		try {
			browser = await launch(name, scale);
		} catch (e) {
			process.stderr.write(
				`cannot launch ${name}: ${String(e).split("\n")[0]}\n`,
			);
			process.exit(2);
		}
		try {
			for (const story of STORIES) {
				// Firefox draws at 2x with the preference and the context's
				// deviceScaleFactor together (either alone left its page at 1).
				const ctx = await browser.newContext({
					viewport: { ...PARITY_VIEWPORT },
					deviceScaleFactor: scale,
				});
				try {
					const page = await ctx.newPage();
					await page.clock.setFixedTime(PARITY_STORY_TIME);
					await page.goto(storyUrl(baseUrl, story.id));
					await waitForStoryReady(page);
					await page.waitForTimeout(2000);
					const label = `${story.id} ${name} ${scale}x`;
					const ratio = await page.evaluate(() => window.devicePixelRatio);
					check(ratio === scale, `${label}: device pixel ratio ${ratio}`);
					const m: Measured | null = await measure(page, story.window);
					if (!m) {
						check(false, `${label}: no window ${story.window}`);
						continue;
					}
					check(
						m.rect.every(isWhole),
						`${label}: window box [${m.rect.join(", ")}] on whole pixels`,
					);
					check(
						m.buttons.every((h) => Math.abs(h - BUTTON_HEIGHT) < LAYOUT_UNIT),
						`${label}: push buttons [${m.buttons.join(", ")}] ${BUTTON_HEIGHT} rows`,
					);
					sizes.set(`${story.id} ${scale}x ${name}`, m.rect.slice(2));
					if (scale > 1) {
						const [x, y, w, h] = m.rect.map(Math.round);
						const shot = await page.screenshot({
							clip: { x, y, width: w, height: h },
							scale: "device",
							animations: "disabled",
						});
						const split = splitPixels(PNG.sync.read(shot), scale);
						check(
							split.length === 0,
							`${label}: ${split.length} CSS pixels of the frame drawn in two colors${
								split.length
									? ` (at ${split
											.slice(0, 6)
											.map((p) => p.join(","))
											.join(" ")} of the window)`
									: ""
							}`,
						);
					}
				} finally {
					await ctx.close();
				}
			}
		} finally {
			await browser.close();
		}
	}

if (browsers.length > 1)
	for (const scale of scales)
		for (const story of STORIES) {
			const a = sizes.get(`${story.id} ${scale}x chromium`);
			const b = sizes.get(`${story.id} ${scale}x firefox`);
			if (!a || !b) continue;
			check(
				a[0] === b[0] && a[1] === b[1],
				`${story.id} ${scale}x: Chromium ${a.join(" x ")}, Firefox ${b.join(" x ")}`,
			);
		}

process.stdout.write(failed ? `${failed} failed\n` : "all passed\n");
process.exit(failed ? 1 : 0);
