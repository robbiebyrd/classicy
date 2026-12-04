// Browser check: Windows 98's Find: All Files keeps every page's controls
// inside its tab control, none on another (finder round 6, finding 2: Browse…
// ended over the tab control's bottom border, the Date page's date pickers
// sat on the month(s) spinner and the day(s) spinner crossed the tab's
// bottom edge). jsdom lays nothing out, so this is a browser check. Run it
// against a served example app (its production build or its dev server):
//
//   node bin/check-find-files-geometry.ts --url <url> [--browser chromium|firefox]
//
// It switches the page's saved desktop to Windows 98, opens Find with F3,
// and on each page (Name & Location, Date, Advanced) checks that each
// visible control (a field, a button, a pop-up, a check box or radio
// button, a static text) lies inside the page's box, the tab control's
// display area, and that no two controls overlap; on the Date page with
// All files chosen it checks that every static text is dimmed with its
// row: drawn as a disabled control label is (its computed color and text
// shadow), whatever classes it carries; with Find all files and between
// chosen, "and" is drawn as an enabled label and the units stay dimmed. `--browser firefox` needs a Playwright with Firefox installed: point
// `$PARITY_PLAYWRIGHT` at one that has it (bin/parity/parityBrowser.ts).
//
// Exit codes: 0 when every check holds, 1 when one fails, 2 on a usage or
// environment error. Build script, not library code: it reports through
// stdout/stderr. Erasable TypeScript only.
import type { Browser, Page } from "playwright";
import {
	launchParityBrowser,
	loadPlaywright,
	PARITY_VIEWPORT,
} from "./parity/parityBrowser.ts";

const usage = () => {
	process.stderr.write(
		"usage: node bin/check-find-files-geometry.ts --url <url> [--browser chromium|firefox]\n",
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
const url = option("--url");
const browserName = option("--browser") ?? "chromium";
if (!url || args.length > 0) usage();
if (browserName !== "chromium" && browserName !== "firefox") usage();

const WINDOW = ".classicyFindFilesWindow";
/** How many files the results' check finds. */
const MANY = 400;

/** What one page's measure returns: each control's box, from the page's. */
type Measured = {
	page: { width: number; height: number };
	controls: {
		name: string;
		box: [number, number, number, number];
		dimmed: boolean;
		disabledRow: boolean;
	}[];
};

// A control: what takes a click or shows text of its own, its outermost
// element (a combo box, not its field and button; a radio's input and its
// label each).
const measure = (page: Page): Promise<Measured> =>
	page.evaluate((selector) => {
		const win = document.querySelector(selector);
		const shown = [
			...(win?.querySelectorAll<HTMLElement>(".classicyFindFilesPage") ?? []),
		].find((p) => p.getBoundingClientRect().width > 0);
		if (!shown) throw new Error("no page is shown");
		const pageBox = shown.getBoundingClientRect();
		const outer = [
			".classicyComboBox",
			".classicyPopUpMenu",
			".classicyDatePicker",
			".classicyLittleArrowsGroup",
			".classicyButton",
			"input.classicyInput:not(.classicyComboBoxInput)",
			"input.classicyCheckbox",
			"input.classicyRadioInput",
			".classicyControlLabel",
			"span[class^='classicyFindFiles']",
		].join(",");
		const all = [...shown.querySelectorAll<HTMLElement>(outer)].filter((el) => {
			const box = el.getBoundingClientRect();
			return box.width > 0 && box.height > 0;
		});
		// The outermost of nested matches (a date picker inside its arrows'
		// group).
		const controls = all.filter(
			(el) => !all.some((other) => other !== el && other.contains(el)),
		);
		// A disabled control label's look (GrayText, embossed: its color and
		// its text shadow), in the same parent, so the same rules reach it.
		// Judged by computed style alone: a class the stylesheet draws
		// nothing for is no dimming (finder round 7, finding 5).
		const looks = (el: HTMLElement) => {
			const style = getComputedStyle(el);
			return `${style.color} | ${style.textShadow}`;
		};
		const labelLook = (el: HTMLElement, disabled: boolean) => {
			const probe = document.createElement("span");
			probe.className = disabled
				? "classicyControlLabel disabled"
				: "classicyControlLabel";
			probe.textContent = "x";
			el.parentElement?.appendChild(probe);
			const look = looks(probe);
			probe.remove();
			return look;
		};
		const dimmedLike = (el: HTMLElement) => {
			const gray = labelLook(el, true);
			// A disabled label that looks like an enabled one proves nothing.
			return gray !== labelLook(el, false) && looks(el) === gray;
		};
		return {
			page: { width: pageBox.width, height: pageBox.height },
			controls: controls.map((el) => {
				const box = el.getBoundingClientRect();
				return {
					name: `${el.className.split(" ")[0]} "${(el.textContent ?? "").trim().slice(0, 20)}"`,
					box: [
						box.left - pageBox.left,
						box.top - pageBox.top,
						box.right - pageBox.left,
						box.bottom - pageBox.top,
					] as [number, number, number, number],
					dimmed: dimmedLike(el),
					disabledRow: el.matches(
						".classicyFindFilesDateAnd, .classicyFindFilesMonthsUnit, .classicyFindFilesDaysUnit",
					),
				};
			}),
		};
	}, WINDOW);

const failures: string[] = [];
const check = (ok: boolean, what: string) => {
	if (!ok) failures.push(what);
	process.stdout.write(`${ok ? "ok  " : "FAIL"} ${what}\n`);
};

const checkPage = (tab: string, measured: Measured) => {
	const { page, controls } = measured;
	check(controls.length > 0, `${tab}: controls found (${controls.length})`);
	for (const c of controls) {
		const [l, t, r, b] = c.box;
		check(
			l >= -0.5 && t >= -0.5 && r <= page.width + 0.5 && b <= page.height + 0.5,
			`${tab}: ${c.name} [${c.box.map(Math.round).join(", ")}] inside the page (${Math.round(page.width)} x ${Math.round(page.height)})`,
		);
	}
	for (let i = 0; i < controls.length; i++)
		for (let j = i + 1; j < controls.length; j++) {
			const a = controls[i];
			const b = controls[j];
			if (!a || !b) continue;
			const overlap =
				Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]) > 0.5 &&
				Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]) > 0.5;
			if (overlap) check(false, `${tab}: ${a.name} and ${b.name} overlap`);
		}
};

let browser: Browser | undefined;
try {
	browser =
		browserName === "chromium"
			? await launchParityBrowser()
			: await (await loadPlaywright()).firefox.launch();
	const ctx = await browser.newContext({ viewport: PARITY_VIEWPORT });
	const page = await ctx.newPage();
	await page.goto(url as string, { timeout: 300_000 });
	await page.waitForSelector(".classicyDesktop[data-classicy-appearance]", {
		timeout: 120_000,
	});
	// The desktop saves its state once it settles.
	await page.waitForFunction(
		() => localStorage.getItem("classicyDesktopState") !== null,
		undefined,
		{ timeout: 120_000 },
	);
	await page.evaluate((MANY) => {
		const saved = localStorage.getItem("classicyDesktopState");
		if (!saved) throw new Error("the page saved no desktop state");
		const state = JSON.parse(saved);
		state.System.Manager.Appearance.packageId = "windows98";
		window.onbeforeunload = null;
		localStorage.setItem("classicyDesktopState", JSON.stringify(state));
		// A folder of many files, for the results' check.
		const tree = JSON.parse(localStorage.getItem("classicyStorage") ?? "{}");
		const many: Record<string, unknown> = { _type: "directory" };
		for (let i = 0; i < MANY; i++)
			many[`Found ${i}.txt`] = { _type: "text", _data: `found ${i}` };
		if (tree["Macintosh HD"]) tree["Macintosh HD"]["Find Geometry"] = many;
		localStorage.setItem("classicyStorage", JSON.stringify(tree));
	}, MANY);
	await page.reload();
	await page.waitForSelector(
		'.classicyDesktop[data-classicy-appearance="windows98"]',
		{ timeout: 120_000 },
	);
	await page.waitForTimeout(2000);
	await page.mouse.click(700, 400);
	await page.keyboard.press("F3");
	await page.waitForSelector(`${WINDOW} .classicyFindFilesPage`, {
		timeout: 30_000,
	});
	await page.waitForTimeout(500);
	for (const tab of ["Name & Location", "Date", "Advanced"]) {
		await page.locator(`${WINDOW} [role=tab]`, { hasText: tab }).click();
		await page.waitForTimeout(300);
		const measured = await measure(page);
		checkPage(tab, measured);
		if (tab === "Date") {
			for (const c of measured.controls.filter((x) => x.disabledRow))
				check(c.dimmed, `Date, All files: ${c.name} dimmed with its row`);
			// Find all files, between: "and" drawn as its row's enabled
			// controls are, the two units still dimmed.
			await page
				.locator(`${WINDOW} label`, { hasText: /^Find all files$/ })
				.click();
			await page.locator(`${WINDOW} label`, { hasText: /^between$/ }).click();
			await page.waitForTimeout(300);
			const between = await measure(page);
			for (const c of between.controls.filter((x) => x.disabledRow)) {
				const isAnd = c.name.includes('"and"');
				check(
					c.dimmed !== isAnd,
					`Date, between: ${c.name} ${isAnd ? "not dimmed" : "dimmed"}`,
				);
			}
			await page.locator(`${WINDOW} label`, { hasText: /^All files$/ }).click();
		}
	}
	// The results: a search finding many items keeps the list, its scroll
	// bar and the status bar inside the window, scrolls the list and draws
	// only the rows in view.
	await page
		.locator(`${WINDOW} [role=tab]`, { hasText: "Name & Location" })
		.click();
	await page.locator(`${WINDOW} button`, { hasText: "New Search" }).click();
	await page.locator(`#FindFile\\.app_named`).fill("Found *.txt");
	await page.locator(`${WINDOW} button`, { hasText: "Find Now" }).click();
	await page.waitForFunction(
		(w) =>
			!document.querySelector(`${w} .classicyFindFilesAnimationRunning`) &&
			document.querySelector(`${w} .classicyFindFilesResults`),
		WINDOW,
		{ timeout: 120_000 },
	);
	await page.waitForTimeout(500);
	const results = await page.evaluate((w) => {
		const win = document.querySelector(w) as HTMLElement;
		const box = (sel: string) =>
			(win.querySelector(sel) as HTMLElement | null)?.getBoundingClientRect();
		const viewport = win.querySelector<HTMLElement>(
			".classicyFindFilesResults .classicyScrollAreaViewport",
		);
		return {
			window: win.getBoundingClientRect().toJSON(),
			list: box(".classicyFindFilesResults")?.toJSON(),
			status: box(".classicyWindowHeaderStatus")?.toJSON(),
			count: win.querySelector(".classicyWindowStatusPart")?.textContent,
			drawn: win.querySelectorAll(
				".classicyFindFilesResults tbody tr[data-row-id]",
			).length,
			scrolls: viewport ? viewport.scrollHeight > viewport.clientHeight : false,
		};
	}, WINDOW);
	const inside = (b: { top: number; bottom: number } | undefined) =>
		!!b &&
		b.top >= results.window.top &&
		b.bottom <= results.window.bottom + 0.5;
	check(results.count === `${MANY} file(s) found`, `results: ${results.count}`);
	check(inside(results.list), "results: the list lies inside the window");
	check(
		inside(results.status),
		"results: the status bar lies inside the window",
	);
	check(results.scrolls, "results: the list scrolls");
	check(
		results.drawn > 0 && results.drawn < MANY,
		`results: ${results.drawn} of ${MANY} rows drawn (those in view)`,
	);
} catch (e) {
	process.stderr.write(`${String(e)}\n`);
	await browser?.close();
	process.exit(2);
}
await browser?.close();
process.stdout.write(
	failures.length === 0
		? "every Find: All Files page holds its controls\n"
		: `${failures.length} check(s) failed\n`,
);
process.exit(failures.length === 0 ? 0 : 1);
