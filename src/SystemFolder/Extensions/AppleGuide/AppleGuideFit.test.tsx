// Every page of every registered Apple Guide topic fits its panel, as Mac OS
// 8.1's guide panels do (none scrolls; About Help fills its six lines). jsdom
// lays out no text, so a page is counted in rows of the body's line pitch,
// as the stylesheet lays it out (AppleGuide.scss): a line of a list, a lead
// or "- End -" is one row (`appleGuideLine` keeps it to one line), a gap
// between paragraphs is `appleGuide.paragraphGap` (one row), and a prose
// paragraph or item takes the rows a browser wraps it to, measured. Those
// measurements are the prose's budget: a paragraph not measured, or edited
// since, fails here until it is measured again in a browser.
//
// Review of fix round 4, finding 11: the six-line fit was stated only in
// comments, and a "why" panel lengthened past six lines, or About Help given
// more items, passed every test.

import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/__tests__/withPlatinum";
import { render } from "@/__tests__/test-utils";
import { getThemeVars } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { AppleGuide } from "@/SystemFolder/Extensions/AppleGuide/AppleGuide";
import {
	APPLE_GUIDE_APP_ID,
	APPLE_GUIDE_SHOW_TOPIC_EVENT,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import { appleGuidePanelLines } from "@/SystemFolder/Extensions/AppleGuide/AppleGuidePanels";
import { listAppleGuideTopics } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
// The Date & Time control panel's topic (Mac OS 8.5's panel has a Help
// button), registered by its module.
import "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeHelp";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

// The rows each prose paragraph or item wraps to in the guide's body, the
// most of Chromium and Firefox under Platinum and System 7 at 640 × 480 on
// the example's production build (fix round 5 of the shell track: every
// page of both topics measured 97 of 97 px, none scrolling; the report
// lists the measurements). Keyed by the text as the DOM holds it. To
// measure a new or edited paragraph, open its page in each browser under
// each package and take the paragraph's height over the body's line pitch
// (`getBoundingClientRect().height` / 14): a line of keycaps or bold text
// keeps the pitch, so the quotient is a whole number of rows.
const MEASURED_PROSE_ROWS: Record<string, number> = {
	// About Help.
	"The Help menu includes:": 1,
	"Balloons—to help you identify items on the screen.": 1,
	"Help—to guide you step-by-step through tasks.": 1,
	// Keyboard Shortcuts' three panels on why.
	"Most keyboard equivalents on the Macintosh use the Command key, ⌘. Classicy runs inside a web browser, and the browser keeps those combinations for itself.": 3,
	"So Classicy uses the Control key, ⌃, or the Option key, ⌥, where the Macintosh would use Command. For example, Move To Trash is ⌃⌫, and Show or Hide Balloons is ⌥H.": 4,
	"The editing commands (Undo, Cut, Copy, Paste and Select All) are the one exception: they keep the browser’s own keys, Command on a Mac and Control elsewhere.": 4,
	"The next pages list the ones in effect now.": 1,
	// Keyboard Shortcuts' pages on switching applications (story 0231-8c6),
	// with the default chord, ⌃`.
	"Press ⌃` to switch to the next application, and ⌃⇧` to the one before, in the Application menu’s order. A hidden application shows again when you switch to it.": 3,
	"To keep the open applications on the screen, drag past the bottom of the Application menu and let go: the Application Switcher appears. Click its zoom box to show or hide the names, Option-click it for large or small icons, and Option-Shift-click it to set the buttons across or down.": 6,
};

// The rows a control takes on a page (its border box over the line pitch,
// rounded up), measured the same way: the most of Chromium and Firefox under
// Platinum and System 7 at 640 × 480 on the example's production build.
// Keyed by the control's text.
const MEASURED_CONTROL_ROWS: Record<string, number> = {
	// The checkbox and its label.
	"Use a keyboard shortcut to switch applications": 2,
	// The chord's display and the button that changes it, on one row.
	"⌃ + `Change keyboard equivalent…": 2,
};

const theme = () =>
	useAppManager.getState().System.Manager.Appearance.activeTheme;

const px = (name: string) =>
	Number.parseFloat(
		(getThemeVars(theme()) as Record<string, string>)[name] ?? "",
	);

// A front application's menus, so Keyboard Shortcuts lists a page of them.
const APP_MENU: ClassicyMenuItem[] = [
	{
		id: "file",
		title: "File",
		menuChildren: [
			{ id: "new", title: "New", keyboardShortcut: "⌃N" },
			{ id: "open", title: "Open…", keyboardShortcut: "⌃O" },
			{ id: "close", title: "Close", keyboardShortcut: "⌃W" },
			{ id: "save", title: "Save", keyboardShortcut: "⌃S" },
			{ id: "print", title: "Print…", keyboardShortcut: "⌃P" },
			{ id: "quit", title: "Quit", keyboardShortcut: "⌃Q" },
			{ id: "find", title: "Find…", keyboardShortcut: "⌥F" },
		],
	},
];

const unmeasured: string[] = [];

// The rows a page's body takes, by the stylesheet's rules.
const rowsOf = (body: Element): number => {
	const first = body.querySelector("p, ul");
	const container = first?.parentElement;
	if (!container) return 0;
	const line = px("--apple-guide-body-line-height");
	const paragraphGap = px("--apple-guide-paragraph-gap") / line;
	const itemGap = px("--apple-guide-list-item-gap") / line;
	const linesOf = (el: Element): number => {
		if (
			el.classList.contains("appleGuideLine") ||
			el.classList.contains("appleGuideEnd") ||
			el.querySelector(":scope > .appleGuideLine")
		) {
			return 1;
		}
		const text = el.textContent ?? "";
		const rows = MEASURED_PROSE_ROWS[text];
		if (rows === undefined) {
			unmeasured.push(text);
			return Number.POSITIVE_INFINITY;
		}
		return rows;
	};
	const blocks = [...container.children];
	let rows = 0;
	blocks.forEach((block, index) => {
		if (block.tagName === "UL") {
			const items = [...block.children];
			items.forEach((item, i) => {
				rows += linesOf(item) + (i < items.length - 1 ? itemGap : 0);
			});
		} else if (block.tagName === "P") {
			rows += linesOf(block);
		} else if (block.tagName === "DIV") {
			// A control on a page (Keyboard Shortcuts' pages on switching
			// applications): its measured rows.
			const text = block.textContent ?? "";
			const controlRows = MEASURED_CONTROL_ROWS[text];
			if (controlRows === undefined) {
				unmeasured.push(text);
				rows += Number.POSITIVE_INFINITY;
			} else rows += controlRows;
		} else {
			throw new Error(`a page block the count does not know: ${block.tagName}`);
		}
		if (index < blocks.length - 1) rows += paragraphGap;
	});
	return rows;
};

const storedPageCount = () =>
	document.querySelectorAll(".appleGuideWindow").length;

beforeEach(() => {
	useAppManager.setState(DefaultAppManagerState, true);
	unmeasured.length = 0;
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("every page of every registered Apple Guide topic fits its panel", () => {
	it("has the six lines 8.1's knobs give, whole rows of the line pitch", () => {
		expect(appleGuidePanelLines(theme())).toBe(6);
		expect(
			px("--apple-guide-paragraph-gap") % px("--apple-guide-body-line-height"),
		).toBe(0);
		expect(px("--apple-guide-list-item-gap")).toBe(0);
	});

	it.each(
		listAppleGuideTopics().map((topic) => [topic.id]),
	)("%s", (topicId) => {
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: APPLE_GUIDE_APP_ID, name: "Apple Guide", icon: "" },
			});
			useAppManager.setState((s) => ({
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Desktop: { ...s.System.Manager.Desktop, appMenu: APP_MENU },
					},
				},
			}));
		});
		render(<AppleGuide />);
		act(() => {
			dispatch({
				type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
				app: { id: APPLE_GUIDE_APP_ID },
				topicId,
			});
		});
		expect(storedPageCount()).toBe(1);
		const lines = appleGuidePanelLines(theme());
		const fits: [number, number][] = [];
		let previous = "";
		for (let page = 0; page < 40; page++) {
			act(() => {
				dispatch({
					type: "ClassicyAppAppleGuideSetPage",
					app: { id: APPLE_GUIDE_APP_ID },
					topicId,
					page,
				});
			});
			const body = document.querySelector(
				".appleGuideWindow .classicyAssistantBody",
			);
			expect(body).not.toBeNull();
			const text = body?.textContent ?? "";
			// Past the last page the window shows the last again.
			if (page > 0 && text === previous) break;
			previous = text;
			fits.push([page, rowsOf(body as Element)]);
		}
		expect(unmeasured).toEqual([]);
		expect(fits.length).toBeGreaterThan(0);
		for (const [page, rows] of fits) {
			expect({ page, rows: rows <= lines }).toEqual({ page, rows: true });
		}
	});
});
