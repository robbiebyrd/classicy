// Browser check: list boxes whose rows fit do not scroll, and Mac OS Easy
// Open's box is Mac OS 8.1's size, as a browser lays them out (finder round
// 3, round 2's findings 1 and 5: Platinum's 18-px rows held a 19-px label
// line, so in Chromium a list whose rows fit scrolled a pixel and drew a
// thumb instead of its `fits` bar; and nothing measured the Easy Open box,
// 437 x 278 in 8.1's capture, `resources/screenshots/easy-open/
// 81-easy-open-dialog.png`). jsdom lays nothing out, so this is a browser
// check. Run it against a served static Storybook build, as the parity
// tools are (bin/parity/README.md):
//
//   node bin/check-list-geometry.ts --port <n> [--package platinum|system7]
//
// For each package (both by default) it opens:
//
// - Controls/ListBox's Fits (three rows of six) and ExactlyVisibleRows (six
//   of six): the viewport's scrollHeight equals its clientHeight (nothing
//   to scroll), every row's scrollHeight its clientHeight (its label within
//   it), and the vertical bar, where the package draws one while the rows
//   fit, is in the `fits` state with no thumb;
// - Desktop/Finder/Easy Open's Dialog: its list is the same; under Platinum
//   the box (the window, its frame included) is 437 x 278, each within a
//   pixel;
// - Desktop/FileBrowser's ListViewWithOptions: under Platinum the last
//   column keeps its own 150 px in a window narrower than the columns, the
//   list wider than the window (round 5's finding 6);
// - Desktop/Finder/Easy Open's NoApplication: Easy Open's stop alert, under
//   Platinum 380 px wide with its frame (8.1: 380 x 170; its height follows
//   the text, which Classicy's type sets wider than 8.1's, and is
//   reported).
//
// Exit codes: 0 when every check holds, 1 when one fails, 2 on a usage or
// environment error. Build script, not library code: it reports through
// stdout/stderr. Erasable TypeScript only.
import type { Page } from "playwright";
import {
	launchParityBrowser,
	newStoryPage,
	waitForStoryReady,
} from "./parity/parityBrowser.ts";
import { storyUrl } from "./parity/parityStories.ts";

const usage = () => {
	process.stderr.write(
		"usage: node bin/check-list-geometry.ts --port <n> [--package platinum|system7]\n",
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
const only = option("--package");
if (!port || args.length > 0) usage();
if (only && only !== "platinum" && only !== "system7") usage();
const packages = only ? [only] : ["platinum", "system7"];
const baseUrl = `http://127.0.0.1:${port}`;

type ListMeasure = {
	viewport: [number, number];
	rows: [number, number][];
	bar: { fits: boolean; thumb: boolean } | null;
};

/** The first list box's viewport, rows and vertical bar, in the page. */
const measureList = (page: Page, within: string) =>
	page.evaluate((scope: string): ListMeasure | null => {
		const list = document.querySelector(`${scope} .classicyListBox`);
		const viewport = list?.querySelector(".classicyListBoxViewport");
		if (!list || !viewport) return null;
		const bar = list.querySelector(
			'.classicyScrollBarVertical[data-classicy-part="scrollbar"], .classicyScrollBarVertical',
		);
		const thumb = bar?.querySelector('[data-classicy-part="scroll-thumb"]');
		return {
			viewport: [viewport.scrollHeight, viewport.clientHeight],
			rows: Array.from(list.querySelectorAll(".classicyListBoxOption")).map(
				(row) => [row.scrollHeight, row.clientHeight] as [number, number],
			),
			bar: bar
				? {
						fits: bar.classList.contains("fits"),
						thumb:
							!!thumb &&
							getComputedStyle(thumb).display !== "none" &&
							(thumb as HTMLElement).getBoundingClientRect().height > 0,
					}
				: null,
		};
	}, within);

let browser: Awaited<ReturnType<typeof launchParityBrowser>>;
try {
	browser = await launchParityBrowser();
} catch (e) {
	process.stderr.write(`${String(e)}\n`);
	process.exit(2);
}

let failed = false;
const report = (ok: boolean, what: string) => {
	if (!ok) failed = true;
	process.stdout.write(`${ok ? "ok  " : "FAIL"} ${what}\n`);
};
const checkList = (pkg: string, story: string, m: ListMeasure | null) => {
	if (!m) {
		report(false, `${pkg} ${story}: no list box`);
		return;
	}
	report(
		m.viewport[0] === m.viewport[1],
		`${pkg} ${story}: viewport scrollHeight ${m.viewport[0]}, clientHeight ${m.viewport[1]}`,
	);
	report(
		m.rows.every(([sh, ch]) => sh === ch),
		`${pkg} ${story}: rows' scrollHeight equals their height (${m.rows.map(([sh, ch]) => `${sh}/${ch}`).join(" ")})`,
	);
	if (m.bar)
		report(
			m.bar.fits && !m.bar.thumb,
			`${pkg} ${story}: bar fits ${m.bar.fits}, thumb ${m.bar.thumb}`,
		);
};

for (const pkg of packages) {
	const open = async (id: string) => {
		const { ctx, page } = await newStoryPage(browser);
		await page.goto(
			`${storyUrl(baseUrl, id)}&globals=appearancePackage:${pkg}`,
			{ waitUntil: "load", timeout: 90000 },
		);
		await waitForStoryReady(page);
		// The scroll area measures its content once a frame.
		await page.waitForTimeout(400);
		return { ctx, page };
	};
	for (const story of [
		"controls-listbox--fits",
		"controls-listbox--exactly-visible-rows",
	]) {
		const { ctx, page } = await open(story);
		try {
			checkList(pkg, story, await measureList(page, "body"));
		} finally {
			await ctx.close();
		}
	}
	{
		const story = "desktop-finder-easy-open--dialog";
		const { ctx, page } = await open(story);
		try {
			await page.waitForSelector(".finderOpenWith .classicyListBox", {
				timeout: 30000,
			});
			await page.waitForTimeout(400);
			checkList(pkg, story, await measureList(page, ".finderOpenWith"));
			const box = await page.evaluate(() => {
				const win = document.querySelector(".finderOpenWithWindow");
				const r = win?.getBoundingClientRect();
				return r ? [r.width, r.height] : null;
			});
			if (pkg === "platinum")
				report(
					!!box && Math.abs(box[0] - 437) <= 1 && Math.abs(box[1] - 278) <= 1,
					`${pkg} ${story}: box ${box?.join(" x ")} (8.1: 437 x 278)`,
				);
			else
				process.stdout.write(`info ${pkg} ${story}: box ${box?.join(" x ")}\n`);
		} finally {
			await ctx.close();
		}
	}
	{
		// Platinum's 8.5 list (finder round 5, finding 6): in a window
		// narrower than its columns (Desktop/FileBrowser's ListViewWithOptions,
		// 480 px against Name 215, Date Modified and Date Created 178 each,
		// Size 66, Kind 170 and Label, the last, at the table's own 150) the
		// last column keeps its own width and the list scrolls sideways, never
		// squeezed to a stub (it was TanStack's 20).
		const story = "desktop-filebrowser--list-view-with-options";
		const { ctx, page } = await open(story);
		try {
			await page.waitForSelector(".classicyTable thead th", {
				timeout: 30000,
			});
			await page.waitForTimeout(400);
			const list = await page.evaluate(() => {
				const ths = Array.from(
					document.querySelectorAll(".classicyTable thead th"),
				).filter((th) => (th as HTMLElement).offsetParent !== null);
				const last = ths[ths.length - 1];
				const table = last?.closest("table");
				return {
					last: last ? last.getBoundingClientRect().width : 0,
					table: table ? table.getBoundingClientRect().width : 0,
					fill: !!table?.classList.contains("classicyTableFillLast"),
				};
			});
			if (pkg === "platinum")
				report(
					list.fill && list.last >= 150 - 1 && list.table > 480,
					`${pkg} ${story}: last column ${list.last} px (its own 150), list ${list.table} px wide (the window 480)`,
				);
			else
				process.stdout.write(
					`info ${pkg} ${story}: last column ${list.last} px\n`,
				);
		} finally {
			await ctx.close();
		}
	}
	{
		const story = "desktop-finder-easy-open--no-application";
		const { ctx, page } = await open(story);
		try {
			await page.waitForSelector(".finderOpenWithAlertWindow", {
				timeout: 30000,
			});
			await page.waitForTimeout(400);
			const box = await page.evaluate(() => {
				const r = document
					.querySelector(".finderOpenWithAlertWindow")
					?.getBoundingClientRect();
				return r ? [r.width, r.height] : null;
			});
			if (pkg === "platinum")
				report(
					!!box && Math.abs(box[0] - 380) <= 1,
					`${pkg} ${story}: box ${box?.join(" x ")} (8.1: 380 x 170)`,
				);
			else
				process.stdout.write(`info ${pkg} ${story}: box ${box?.join(" x ")}\n`);
		} finally {
			await ctx.close();
		}
	}
}
await browser.close();
process.exit(failed ? 1 : 0);
