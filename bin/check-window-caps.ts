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
// Under Platinum, System 7 and Windows 98 (whose cap margin is 0: it
// maximizes instead of zooming), window-core review round 6:
//
// - `desktop-window--opened-below-the-band` on 700x300 and 1024x768: three
//   windows opened 50 px down, a fixed size and one sized by its contents,
//   both taller than the desktop, and one wider than the room right of
//   where it opens, end inside it, their grow boxes on it; on 1024x768 the
//   wide one is drawn at its whole width;
// - the ideal-size window dragged to (300, 100), resized from its grow box
//   to the desktop's corner (not zoomed), then the desktop shrunk to
//   700x500: inside, grow box on it;
// - the same window dragged past the desktop's bottom: drawn at its size
//   (a move never squashes a window);
// - dragged so its frame ends in the desktop's last two pixels, then its
//   grow box pressed and moved 1, 2 and 4 px outward: it does not shrink.
//
// It measures as a browser paints (each window's border box and its outer
// box-shadow), independently of the window's own measurement, against the
// work area: the desktop, less the taskbar's band under Windows 98 (the
// taskbar's top when it is docked to the bottom), where the window's caps
// and placement end (window-core review, round 7).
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
const ALL_PACKAGES = [...PACKAGES, "windows98"] as const;
// The cap margin: the zoom margin, none under the Windows shell.
const capMargin = (pkg: string) => (pkg === "windows98" ? 0 : 3);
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
	/**
	 * The work area: the desktop's padding box (left, top, right, bottom),
	 * less a taskbar's band on its bottom or right edge (Windows 98).
	 */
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
		// The work area: the desktop less a taskbar's band (Windows 98) on
		// the bottom or right edge it is docked to, where the window's caps
		// and placement end; a taskbar that takes no band (Auto hide, or
		// Always on top off) leaves the desktop's edges.
		let [workR, workB] = [dl + desktop.clientWidth, dt + desktop.clientHeight];
		const bar = desktop.querySelector<HTMLElement>(".classicyTaskbar");
		if (
			bar &&
			!bar.classList.contains("classicyTaskbarAutoHide") &&
			!bar.classList.contains("classicyTaskbarBelow")
		) {
			const t = bar.getBoundingClientRect();
			if (t.width > 0 && t.height > 0) {
				if (t.top > dt + desktop.clientHeight / 2)
					workB = Math.min(workB, t.top);
				else if (t.left > dl + desktop.clientWidth / 2)
					workR = Math.min(workR, t.left);
			}
		}
		return {
			frame: [r.left, r.top, r.right, r.bottom],
			ink: [left, top, right, bottom],
			desktop: [dl, dt, workR, workB],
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
	for (const pkg of ALL_PACKAGES) {
		const margin = capMargin(pkg);
		// Windows opened below the band, larger than the room there.
		for (const viewport of [
			[700, 300],
			[1024, 768],
		] as [number, number][]) {
			const { ctx, page } = await openStory(
				browser,
				"desktop-window--opened-below-the-band",
				pkg,
				viewport,
			);
			try {
				for (const id of [
					"storybook.app_below-fixed",
					"storybook.app_below-auto",
					"storybook.app_below-wide",
				]) {
					const what = `${id.slice("storybook.app_".length)} opened below the band on ${viewport.join("x")}`;
					const m = need(await measure(page, id), what);
					inside(pkg, what, m, margin);
					report(
						m.frame[0] >= m.desktop[0] - 0.01,
						pkg,
						`${what}: frame's left (${round(m.frame[0])}) on the desktop`,
					);
					if (id.endsWith("wide") && viewport[0] === 1024)
						report(
							near(m.drawn[0], 480),
							pkg,
							`${what}: drawn at its whole width (${round(m.drawn[0])})`,
						);
				}
			} finally {
				await ctx.close();
			}
		}

		// A window moved and resized, then left over-tall and over-wide by a
		// desktop that shrinks; then moves that must not squash it.
		{
			const what =
				"moved to (300, 100), resized to the corner, desktop shrunk to 700x500";
			const { ctx, page } = await openStory(
				browser,
				"desktop-window--ideal-size-zoom",
				pkg,
				[1100, 760],
			);
			const title = page.locator(`[id="${IDEAL}"] .classicyWindowTitleBar`);
			const dragTitleBy = async (dx: number, dy: number) => {
				const box = await title.boundingBox();
				if (!box) environmentError(`${what}: no title bar`);
				const x = (box?.x ?? 0) + 30;
				const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
				await page.mouse.move(x, y);
				await page.mouse.down();
				await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
				await page.mouse.move(x + dx, y + dy, { steps: 4 });
				await page.mouse.up();
				await page.waitForTimeout(800);
			};
			try {
				let m = need(await measure(page, IDEAL), what);
				await dragTitleBy(
					300 - (m.frame[0] - m.desktop[0]),
					100 - (m.frame[1] - m.desktop[1]),
				);
				m = need(await measure(page, IDEAL), what);
				const grow = m.grow ?? environmentError(`${what}: no grow box`);
				await page.mouse.move(grow[2] - 3, grow[3] - 3);
				await page.mouse.down();
				await page.mouse.move(700, 500, { steps: 4 });
				await page.mouse.move(m.desktop[2] - 1, m.desktop[3] - 1, {
					steps: 4,
				});
				await page.mouse.up();
				await page.waitForTimeout(800);
				m = need(await measure(page, IDEAL), what);
				drawnAsStored(pkg, `${what} (before the shrink)`, m);
				await page.setViewportSize({ width: 700, height: 500 });
				await page.waitForTimeout(1200);
				inside(pkg, what, need(await measure(page, IDEAL), what), margin);
				// Back to a large desktop: a move down past its bottom keeps the
				// window's size.
				await page.setViewportSize({ width: 1100, height: 760 });
				await page.waitForTimeout(1200);
				const low = "dragged past the desktop's bottom";
				const before = need(await measure(page, IDEAL), low);
				await dragTitleBy(0, 300);
				m = need(await measure(page, IDEAL), low);
				report(
					near(m.drawn[1], before.drawn[1]) && m.frame[3] > m.desktop[3],
					pkg,
					`${low}: drawn ${round(m.drawn[1])} tall, as before the move (${round(before.drawn[1])}), its frame past the bottom`,
				);
				// Its frame then ending in the desktop's last 2 px, a grow-box
				// press moving outward.
				const press =
					"grow box pressed and moved outward, frame past the limit";
				await dragTitleBy(0, m.desktop[3] - 2 - m.frame[3]);
				const at = need(await measure(page, IDEAL), press);
				const g = at.grow ?? environmentError(`${press}: no grow box`);
				const [gx, gy] = [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2];
				await page.mouse.move(gx, gy);
				await page.mouse.down();
				for (const d of [1, 2, 4]) await page.mouse.move(gx + d, gy + d);
				await page.mouse.up();
				await page.waitForTimeout(800);
				m = need(await measure(page, IDEAL), press);
				report(
					m.stored[1] >= at.drawn[1] - TOLERANCE &&
						m.drawn[1] >= at.drawn[1] - TOLERANCE,
					pkg,
					`${press}: ${round(at.drawn[1])} tall at the press, ${round(m.drawn[1])} after (stored ${round(m.stored[1])})`,
				);
			} finally {
				await ctx.close();
			}
		}
	}
} finally {
	await browser.close();
}
process.exit(failed ? 1 : 0);
