// Browser check: a window is drawn at the size it stores, and its frame,
// drop shadow and grow box stay on the desktop, three pixels
// (`--window-zoom-margin`) from its right and bottom edges, under Platinum
// and System 7 (window-core review, round 5: an inline `max-height` let
// windows opened at the menu bar's band draw past the desktop's bottom, and
// a zoom filled before the desktop shrank kept its grow box off it; jsdom
// lays nothing out, so only a browser shows what is drawn). Run it against a
// served static Storybook build, as the parity tools are
// (bin/parity/README.md):
//
//   node bin/check-window-caps.ts --port <n> [--browser chromium|firefox]
//
// `--browser firefox` needs a Playwright with Firefox installed: point
// `$PARITY_PLAYWRIGHT` at one that has it (bin/parity/parityBrowser.ts). In
// each package it checks:
//
// - `desktop-window--fill-zoom` (`idealSize` 100%) zoomed on 700x300 and
//   700x360 desktops: drawn at the stored size, its ink three pixels from
//   the desktop's right and bottom;
// - the same zoom on 1100x760, the desktop then shrunk to 700x500: the frame,
//   shadow and grow box are still on the desktop, three pixels in;
// - `desktop-window--ideal-size-zoom` (520 x 320) zoomed on 700x300 (a fill,
//   three pixels from the bottom) and 700x360 (its ideal size, drawn whole);
// - its window resized from the grow box to the desktop's last pixel: it
//   stops three pixels in, and is drawn at the size it stores;
// - `desktop-window--opened-at-the-band` on 700x300 and 1024x768: both
//   windows, a fixed size and one sized by its contents, both taller than
//   the desktop, end inside it, their grow boxes on it.
//
// It measures as a browser paints (each window's border box and its outer
// box-shadow), independently of the window's own measurement.
//
// Exit codes: 0 when every check passes, 1 when one fails, 2 on a usage or
// environment error. Build script, not library code: it reports through
// stdout/stderr. Erasable TypeScript only.
import type { Browser, Page } from "playwright";
import {
	launchParityBrowser,
	loadPlaywright,
	PARITY_STORY_TIME,
	waitForStoryReady,
} from "./parity/parityBrowser.ts";
import { storyUrl } from "./parity/parityStories.ts";

const PACKAGES = ["platinum", "system7"] as const;
const FILL = "storybook.app_fill-zoom";
const IDEAL = "storybook.app_ideal-zoom";
// Sub-pixel layout: Chromium lays a Platinum fill out 3.016 px from the
// bottom.
const TOLERANCE = 0.1;

const usage = () => {
	process.stderr.write(
		"usage: node bin/check-window-caps.ts --port <n> [--browser chromium|firefox]\n",
	);
	process.exit(2);
};

const args = process.argv.slice(2);
const option = (name: string) => {
	const at = args.indexOf(name);
	if (at === -1) return undefined;
	const value = args[at + 1];
	if (!value) usage();
	args.splice(at, 2);
	return value;
};
const port = option("--port");
const browserName = option("--browser") ?? "chromium";
if (!port || (browserName !== "chromium" && browserName !== "firefox")) usage();
const baseUrl = `http://127.0.0.1:${port}`;

type Measured = {
	/** The window's border box: left, top, right, bottom. */
	frame: [number, number, number, number];
	/** Its border box with its outer box-shadow. */
	ink: [number, number, number, number];
	/** The desktop's padding box: left, top, right, bottom. */
	desktop: [number, number, number, number];
	/** The size the window stores (its inline width and height). */
	stored: [number, number];
	/** The content-box size it is drawn at. */
	drawn: [number, number];
	/** Its grow box's border box, when it has one. */
	grow: [number, number, number, number] | null;
};

const measure = (page: Page, id: string): Promise<Measured | null> =>
	page.evaluate((windowId) => {
		const el = document.getElementById(windowId);
		const desktop = el?.closest<HTMLElement>(".classicyDesktop");
		if (!el || !desktop) return null;
		const px = (v: string) => Number.parseFloat(v) || 0;
		const r = el.getBoundingClientRect();
		const s = getComputedStyle(el);
		let [left, top, right, bottom] = [r.left, r.top, r.right, r.bottom];
		if (s.boxShadow && s.boxShadow !== "none")
			for (const shadow of s.boxShadow.split(/,(?![^(]*\))/)) {
				if (/\binset\b/.test(shadow)) continue;
				const [x = 0, y = 0, blur = 0, spread = 0] = shadow
					.replace(/[a-z-]+\([^)]*\)/gi, " ")
					.split(/\s+/)
					.filter((t) => /^-?[\d.]+(px)?$/.test(t))
					.map(Number.parseFloat);
				const out = Math.max(blur, 0) + spread;
				left = Math.min(left, r.left + x - out);
				right = Math.max(right, r.right + x + out);
				top = Math.min(top, r.top + y - out);
				bottom = Math.max(bottom, r.bottom + y + out);
			}
		const chrome = [
			px(s.paddingLeft) +
				px(s.paddingRight) +
				px(s.borderLeftWidth) +
				px(s.borderRightWidth),
			px(s.paddingTop) +
				px(s.paddingBottom) +
				px(s.borderTopWidth) +
				px(s.borderBottomWidth),
		];
		const d = desktop.getBoundingClientRect();
		const dl = d.left + desktop.clientLeft;
		const dt = d.top + desktop.clientTop;
		const g = el
			.querySelector(".classicyWindowResizer")
			?.getBoundingClientRect();
		return {
			frame: [r.left, r.top, r.right, r.bottom],
			ink: [left, top, right, bottom],
			desktop: [dl, dt, dl + desktop.clientWidth, dt + desktop.clientHeight],
			stored: [px(el.style.width), px(el.style.height)],
			drawn: [r.width - chrome[0], r.height - chrome[1]],
			grow: g ? [g.left, g.top, g.right, g.bottom] : null,
		};
	}, id) as Promise<Measured | null>;

let failed = false;
const report = (ok: boolean, pkg: string, what: string) => {
	if (!ok) failed = true;
	process.stdout.write(
		`${ok ? "ok  " : "FAIL"} [${browserName} ${pkg}] ${what}\n`,
	);
};

const round = (n: number) => Math.round(n * 1000) / 1000;
const near = (a: number, b: number) => Math.abs(a - b) <= TOLERANCE;

/** Drawn at the stored size, on both axes. */
const drawnAsStored = (pkg: string, what: string, m: Measured) =>
	report(
		near(m.drawn[0], m.stored[0]) && near(m.drawn[1], m.stored[1]),
		pkg,
		`${what}: drawn ${m.drawn.map(round)} at the stored ${m.stored.map(round)}`,
	);

/** The ink's right and bottom gaps to the desktop's edges. */
const gaps = (m: Measured): [number, number] => [
	round(m.desktop[2] - m.ink[2]),
	round(m.desktop[3] - m.ink[3]),
];

/** The ink ends at least `margin` in (less the tolerance), grow box on it. */
const inside = (pkg: string, what: string, m: Measured, margin = 3) => {
	const [gx, gy] = gaps(m);
	report(
		gx >= margin - TOLERANCE && gy >= margin - TOLERANCE,
		pkg,
		`${what}: frame and shadow ${gx}, ${gy} px from the desktop's right and bottom`,
	);
	if (m.grow)
		report(
			m.grow[2] <= m.desktop[2] + 0.01 && m.grow[3] <= m.desktop[3] + 0.01,
			pkg,
			`${what}: grow box (${m.grow.map(round)}) on the desktop (${m.desktop.map(round)})`,
		);
};

const environmentError = (message: string): never => {
	process.stderr.write(`check-window-caps: ${message}\n`);
	process.exit(2);
};

const openStory = async (
	browser: Browser,
	story: string,
	pkg: string,
	viewport: [number, number],
) => {
	const ctx = await browser.newContext({
		viewport: { width: viewport[0], height: viewport[1] },
	});
	const page = await ctx.newPage();
	await page.clock.setFixedTime(PARITY_STORY_TIME);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	try {
		await page.goto(
			`${storyUrl(baseUrl, story)}&globals=appearancePackage:${pkg}`,
			{ waitUntil: "load", timeout: 90000 },
		);
		await waitForStoryReady(page);
	} catch (e) {
		await ctx.close();
		environmentError(
			`cannot load story ${story} from ${baseUrl}: ${String(e).split("\n")[0]}`,
		);
	}
	await page.waitForTimeout(800);
	const drawn = await page.evaluate(
		() =>
			document
				.querySelector(".classicyDesktop")
				?.getAttribute("data-classicy-appearance") ?? "",
	);
	report(drawn === pkg, pkg, `${story} draws ${pkg} (found "${drawn}")`);
	return { ctx, page, errors };
};

const zoom = async (page: Page, id: string) => {
	await page.locator(`[id="${id}"] .classicyWindowZoomBox`).click();
	await page.waitForTimeout(1200);
};

const need = (m: Measured | null, what: string): Measured =>
	m ?? environmentError(`${what}: no window to measure`);

let browser: Browser;
try {
	browser =
		browserName === "chromium"
			? await launchParityBrowser()
			: await (await loadPlaywright()).firefox.launch();
} catch (e) {
	process.stderr.write(`check-window-caps: ${String(e).split("\n")[0]}\n`);
	process.exit(2);
}

try {
	for (const pkg of PACKAGES) {
		// A fill on a short desktop and a taller one.
		for (const viewport of [
			[700, 300],
			[700, 360],
		] as [number, number][]) {
			const what = `fill zoom on ${viewport.join("x")}`;
			const { ctx, page, errors } = await openStory(
				browser,
				"desktop-window--fill-zoom",
				pkg,
				viewport,
			);
			try {
				await zoom(page, FILL);
				const m = need(await measure(page, FILL), what);
				drawnAsStored(pkg, what, m);
				const [gx, gy] = gaps(m);
				report(
					near(gx, 3) && near(gy, 3),
					pkg,
					`${what}: frame and shadow end 3 px from the desktop's right and bottom (${gx}, ${gy})`,
				);
				report(
					errors.length === 0,
					pkg,
					`${what}: no page errors ${errors.join("; ")}`,
				);
			} finally {
				await ctx.close();
			}
		}

		// A fill made on a large desktop, which then shrinks.
		{
			const what = "fill zoom on 1100x760, desktop shrunk to 700x500";
			const { ctx, page } = await openStory(
				browser,
				"desktop-window--fill-zoom",
				pkg,
				[1100, 760],
			);
			try {
				await zoom(page, FILL);
				const before = need(await measure(page, FILL), what);
				await page.setViewportSize({ width: 700, height: 500 });
				await page.waitForTimeout(1200);
				const m = need(await measure(page, FILL), what);
				report(
					before.stored[1] > 500,
					pkg,
					`${what}: the fill stored ${round(before.stored[1])} tall, more than the shrunk desktop`,
				);
				inside(pkg, what, m);
			} finally {
				await ctx.close();
			}
		}

		// The 520 x 320 ideal size: a fill at 300, whole at 360.
		for (const viewport of [
			[700, 300],
			[700, 360],
		] as [number, number][]) {
			const what = `ideal-size zoom on ${viewport.join("x")}`;
			const { ctx, page } = await openStory(
				browser,
				"desktop-window--ideal-size-zoom",
				pkg,
				viewport,
			);
			try {
				await zoom(page, IDEAL);
				const m = need(await measure(page, IDEAL), what);
				drawnAsStored(pkg, what, m);
				if (viewport[1] === 300) {
					const [, gy] = gaps(m);
					report(
						near(gy, 3),
						pkg,
						`${what}: a fill, 3 px from the bottom (${gy})`,
					);
				} else {
					report(
						near(m.stored[1], 320),
						pkg,
						`${what}: its ideal 320 (${round(m.stored[1])})`,
					);
					inside(pkg, what, m);
				}
			} finally {
				await ctx.close();
			}
		}

		// A resize from the grow box to the desktop's last pixel.
		{
			const what = "resize to the desktop's corner on 700x300";
			const { ctx, page } = await openStory(
				browser,
				"desktop-window--ideal-size-zoom",
				pkg,
				[700, 300],
			);
			try {
				await page.locator(`[id="${IDEAL}"] .classicyWindowTitleText`).click();
				await page.waitForTimeout(300);
				const start = need(await measure(page, IDEAL), what);
				const grow = start.grow ?? environmentError(`${what}: no grow box`);
				await page.mouse.move(grow[2] - 3, grow[3] - 3);
				await page.mouse.down();
				await page.mouse.move(400, 200, { steps: 4 });
				await page.mouse.move(start.desktop[2] - 1, start.desktop[3] - 1, {
					steps: 4,
				});
				await page.mouse.up();
				await page.waitForTimeout(800);
				const m = need(await measure(page, IDEAL), what);
				drawnAsStored(pkg, what, m);
				const [gx, gy] = gaps(m);
				report(
					near(gx, 3) && near(gy, 3),
					pkg,
					`${what}: stops 3 px from the desktop's right and bottom (${gx}, ${gy})`,
				);
			} finally {
				await ctx.close();
			}
		}

		// Windows opened at the band, taller than the desktop.
		for (const viewport of [
			[700, 300],
			[1024, 768],
		] as [number, number][]) {
			const { ctx, page } = await openStory(
				browser,
				"desktop-window--opened-at-the-band",
				pkg,
				viewport,
			);
			try {
				for (const id of [
					"storybook.app_band-fixed",
					"storybook.app_band-auto",
				]) {
					const what = `${id.slice("storybook.app_".length)} opened at the band on ${viewport.join("x")}`;
					inside(pkg, what, need(await measure(page, id), what));
				}
			} finally {
				await ctx.close();
			}
		}
	}
} finally {
	await browser.close();
}
process.exit(failed ? 1 : 0);
