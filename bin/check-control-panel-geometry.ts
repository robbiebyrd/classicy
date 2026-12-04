// Browser check: control panels whose contents fit their windows, at Mac OS
// 8.1's and 8.5's sizes where Classicy's type allows (finder round 4, round
// 3's findings 1, 6 and 7, and the 8.5 audit's F3). jsdom lays nothing out,
// so this is a browser check. Run it against a served static Storybook
// build, as the parity tools are (bin/parity/README.md):
//
//   node bin/check-control-panel-geometry.ts --port <n> [--package platinum|system7]
//
// For each package (both by default) it opens:
//
// - Desktop/Control Panels' EasyOpen: Delete Preferences… and "Translate
//   'TEXT' documents" lie inside the window, and nothing in the panel is
//   wider than it shows (round 3's finding 1: under Platinum both were cut
//   at the window's right edge);
// - Desktop/Control Panels' DateAndTime: the panel and its five dialogs each
//   at the size pinned below, within 4 px either way (round 3's finding 7,
//   round 5's findings 1, 4 and 8; 8.5's own sizes beside them), so a
//   dialog's lost layout rule (round 5's finding 1) fails it, and Server Options' hours field on its "every"
//   line (round 3's finding 6);
// - Desktop/Control Panels' AppleMenuOptions: under Platinum the count
//   fields are 38 x 22 on a 45-px pitch, as 8.5's (the 8.5 audit's F3).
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
		"usage: node bin/check-control-panel-geometry.ts --port <n> [--package platinum|system7]\n",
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

/**
 * Date & Time's boxes under Platinum (window, frame included, in px,
 * Chromium), measured in finder round 5 once the dialogs' groups were flex
 * columns again (its finding 1), each held within `DATE_AND_TIME_TOLERANCE`
 * either way, with Mac OS 8.5's size for reference. They are larger than
 * 8.5's because Platinum's controls are (pop-ups 25.5 px tall and push
 * buttons 27, against 8.5's 20, and 14-px type against Charcoal 12): the
 * owner's ruling of 2026-11-25 (Platinum takes Mac OS 8.x's metrics) gives
 * them to the window-chrome track, which re-measures these boxes against
 * 8.5's and moves these pins with them.
 */
const DATE_AND_TIME_TOLERANCE = 4;

const DATE_AND_TIME_PINS: Record<
	string,
	{ selector: string; button?: string; size: [number, number]; mac: string }
> = {
	panel: {
		selector: ".classicyDateAndTimeManagerContent",
		size: [452, 483],
		mac: "376 x 369",
	},
	dateFormats: {
		selector: ".classicyDateFormatsWindow",
		button: "Date Formats…",
		size: [594, 400],
		mac: "438 x 307",
	},
	timeFormats: {
		selector: ".classicyTimeFormatsWindow",
		button: "Time Formats…",
		size: [373, 342],
		mac: "346 x 256",
	},
	setTimeZone: {
		selector: ".classicySetTimeZoneWindow",
		button: "Set Time Zone…",
		size: [381, 293],
		mac: "381 x 250",
	},
	clockOptions: {
		selector: ".classicyClockOptionsWindow",
		button: "Clock Options…",
		size: [561, 414],
		mac: "506 x 312",
	},
	serverOptions: {
		selector: ".classicyServerOptionsWindow",
		button: "Server Options…",
		size: [325, 254],
		mac: "325 x 221",
	},
};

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

/** A window's box, frame included, of the first element `selector` names. */
const windowBox = (page: Page, selector: string) =>
	page.evaluate((s: string) => {
		const el = document.querySelector(s);
		const win = el?.closest(".classicyWindow") ?? el;
		const r = win?.getBoundingClientRect();
		return r ? [Math.round(r.width), Math.round(r.height)] : null;
	}, selector);

for (const pkg of packages) {
	const open = async (id: string, ready: string) => {
		const { ctx, page } = await newStoryPage(browser);
		await page.goto(
			`${storyUrl(baseUrl, id)}&globals=appearancePackage:${pkg}`,
			{ waitUntil: "load", timeout: 90000 },
		);
		await waitForStoryReady(page);
		await page.waitForSelector(ready, { timeout: 30000 });
		await page.waitForTimeout(600);
		return { ctx, page };
	};
	{
		const story = "desktop-control-panels--easy-open";
		const { ctx, page } = await open(story, ".classicyEasyOpen");
		try {
			const m = await page.evaluate(() => {
				const root = document.querySelector(".classicyEasyOpen") as HTMLElement;
				const win = root.closest(".classicyWindow") as HTMLElement;
				const right = win.getBoundingClientRect().right;
				const button = Array.from(
					root.querySelectorAll(".classicyButton"),
				).find((b) => b.textContent?.includes("Delete Preferences"));
				const label = Array.from(root.querySelectorAll("label")).find((l) =>
					l.textContent?.includes("Translate"),
				);
				return {
					right,
					button: button?.getBoundingClientRect().right ?? Number.NaN,
					label: label?.getBoundingClientRect().right ?? Number.NaN,
					scroll: [root.scrollWidth, root.clientWidth],
				};
			});
			report(
				m.button < m.right && m.label < m.right,
				`${pkg} ${story}: Delete Preferences… ends at ${m.button}, "Translate 'TEXT' documents" at ${m.label}, inside the window's ${m.right}`,
			);
			report(
				m.scroll[0] <= m.scroll[1],
				`${pkg} ${story}: panel scrollWidth ${m.scroll[0]}, clientWidth ${m.scroll[1]}`,
			);
		} finally {
			await ctx.close();
		}
	}
	{
		const story = "desktop-control-panels--date-and-time";
		const { ctx, page } = await open(story, "#time_minutes");
		try {
			for (const [name, pin] of Object.entries(DATE_AND_TIME_PINS)) {
				if (pin.button === "Server Options…") {
					await page
						.getByRole("checkbox", { name: "Use a Network Time Server" })
						.click();
					await page.waitForTimeout(300);
				}
				if (pin.button) {
					await page.getByRole("button", { name: pin.button }).click();
					await page.waitForSelector(pin.selector, { timeout: 10000 });
					await page.waitForTimeout(400);
				}
				const box = await windowBox(page, pin.selector);
				if (pkg === "platinum")
					report(
						!!box &&
							Math.abs(box[0] - pin.size[0]) <= DATE_AND_TIME_TOLERANCE &&
							Math.abs(box[1] - pin.size[1]) <= DATE_AND_TIME_TOLERANCE,
						`${pkg} ${story} ${name}: ${box?.join(" x ")} (pinned at ${pin.size.join(" x ")} ± ${DATE_AND_TIME_TOLERANCE}; 8.5: ${pin.mac})`,
					);
				else
					process.stdout.write(
						`info ${pkg} ${story} ${name}: ${box?.join(" x ")}\n`,
					);
				if (name === "serverOptions") {
					const line = await page.evaluate(() => {
						const every = Array.from(
							document.querySelectorAll(".classicyServerOptionsWindow label"),
						).find((l) => l.textContent?.trim() === "every");
						const hours = document.getElementById(
							"DateAndTimeManager_server_options_hours",
						);
						const e = every?.getBoundingClientRect();
						const h = hours?.getBoundingClientRect();
						return e && h
							? { every: [e.top, e.bottom], middle: (h.top + h.bottom) / 2 }
							: null;
					});
					report(
						!!line &&
							line.middle >= line.every[0] - 4 &&
							line.middle <= line.every[1] + 4,
						`${pkg} ${story} serverOptions: the hours field's middle ${line?.middle} on the "every" line ${line?.every.join("-")}`,
					);
				}
				if (pin.button) {
					await page.keyboard.press("Escape");
					await page.waitForTimeout(300);
				}
			}
		} finally {
			await ctx.close();
		}
	}
	{
		const story = "desktop-control-panels--apple-menu-options";
		const { ctx, page } = await open(story, "#AppleMenuOptions_documents");
		try {
			const f = await page.evaluate(() =>
				["AppleMenuOptions_documents", "AppleMenuOptions_applications"].map(
					(id) => {
						const r = (
							document.getElementById(id) as HTMLElement
						).getBoundingClientRect();
						return [r.left, r.top, r.width, r.height];
					},
				),
			);
			if (pkg === "platinum") {
				report(
					f.every(([, , w, h]) => Math.round(w) === 38 && Math.round(h) === 22),
					`${pkg} ${story}: fields ${f.map(([, , w, h]) => `${Math.round(w)} x ${Math.round(h)}`).join(", ")} (8.5: 38 x 22)`,
				);
				report(
					Math.round(f[1][1] - f[0][1]) === 45 && f[0][0] === f[1][0],
					`${pkg} ${story}: pitch ${Math.round(f[1][1] - f[0][1])}, left edges ${f[0][0]} and ${f[1][0]} (8.5: 45, one column)`,
				);
			} else
				process.stdout.write(
					`info ${pkg} ${story}: fields ${f.map(([, , w, h]) => `${Math.round(w)} x ${Math.round(h)}`).join(", ")}\n`,
				);
		} finally {
			await ctx.close();
		}
	}
}
await browser.close();
process.exit(failed ? 1 : 0);
