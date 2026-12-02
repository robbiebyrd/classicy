import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	collectShortcutEntries,
	useKeyboardShortcutsPages,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideKeyboardShortcuts";
import { getAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import {
	BALLOON_HELP_SHORTCUT,
	KEYBOARD_SHORTCUTS_TOPIC_ID,
} from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyStandardHelpMenu";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

const menuFor = (title: string, shortcut: string): ClassicyMenuItem[] => [
	{
		id: "m",
		title: "File",
		menuChildren: [
			{ id: "i", title, keyboardShortcut: shortcut },
			{ id: "spacer" },
			{ id: "plain", title: "No Shortcut" },
		],
	},
];

function setFront(appId: string, name: string, appMenu: ClassicyMenuItem[]) {
	act(() => {
		useAppManager.setState((s) => {
			const apps = { ...s.System.Manager.Applications.apps };
			for (const id of Object.keys(apps)) {
				apps[id] = { ...apps[id], focused: false };
			}
			apps[appId] = {
				id: appId,
				name,
				icon: "",
				windows: {},
				open: true,
				focused: true,
				data: {},
			};
			return {
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Applications: {
							...s.System.Manager.Applications,
							apps,
							focusedAppId: appId,
						},
						Desktop: { ...s.System.Manager.Desktop, appMenu },
					},
				},
			};
		});
	});
}

// The topic's pages as its window reads them (live, `usePages`), each in a
// section: the three on why, then the front application's panels, then the
// system's, which start with "In every application:".
const AllPages = () => (
	<>
		{useKeyboardShortcutsPages().map((body, index) => (
			// biome-ignore lint/suspicious/noArrayIndexKey: the pages are positional
			<section key={index}>{body}</section>
		))}
	</>
);
type Part = "why" | "front" | "system";
const renderPages = () => {
	const view = render(<AllPages />);
	const sections = (part: Part) => {
		const all = [...view.container.querySelectorAll("section")];
		const system = all.findIndex((s) =>
			s.textContent?.startsWith("In every application:"),
		);
		return part === "why"
			? all.slice(0, 3)
			: part === "front"
				? all.slice(3, system)
				: all.slice(system);
	};
	const text = (part: Part) =>
		sections(part)
			.map((s) => s.textContent)
			.join("\n");
	return { ...view, sections, text };
};

describe("Keyboard Shortcuts topic", () => {
	beforeEach(() => {
		setFront("Finder.app", "Finder", []);
	});

	// Review of round 3, findings 5 and 19: page 1 was four paragraphs, 256
	// px of text in the 97 px body, cut through a line at its bottom edge and
	// scrolled with a 7 px bar, where 8.1's guide panels are written to fit.
	// The last pages are on switching applications (story 0231-8c6): the
	// chord, turning it on or off, and changing it (the palette's page needs
	// a package, so the static form leaves it out).
	it("is registered with its three panels on why, lists live, and the last on switching applications", () => {
		const topic = getAppleGuideTopic(KEYBOARD_SHORTCUTS_TOPIC_ID);
		expect(topic?.title).toBe("Keyboard Shortcuts");
		expect(topic?.pages).toHaveLength(6);
		expect(topic?.usePages).toBe(useKeyboardShortcutsPages);
	});

	it("explains why Control and Option stand in for Command", () => {
		const { text, sections } = renderPages();
		expect(text("why")).toContain("browser keeps");
		expect(
			sections("why").flatMap((s) => [...s.querySelectorAll("kbd")]).length,
		).toBeGreaterThan(2);
		expect(text("why")).toContain("⌃");
		expect(text("why")).toContain("⌥");
	});

	it("lists the frontmost app's equivalents and follows a change of front app", () => {
		setFront("Alpha.app", "Alpha", menuFor("Do Alpha", "⌃A"));
		const { text } = renderPages();
		expect(screen.getByText("Alpha")).toBeInTheDocument();
		expect(text("front")).toContain("Do Alpha");
		expect(text("front")).toContain("⌃A");
		expect(text("front")).not.toContain("No Shortcut");

		setFront("Beta.app", "Beta", menuFor("Do Beta", "⌥B"));
		expect(screen.getByText("Beta")).toBeInTheDocument();
		expect(text("front")).toContain("Do Beta");
		expect(text("front")).toContain("⌥B");
		expect(text("front")).not.toContain("Do Alpha");
	});

	it("keeps the app that was in front while the Apple Guide window holds focus", () => {
		setFront("Alpha.app", "Alpha", menuFor("Do Alpha", "⌃A"));
		// The guide window takes focus; it publishes no menus, so (data level,
		// `focusWindow`) the bar's menus stay Alpha's.
		act(() => {
			useAppManager.setState((s) => {
				const apps = { ...s.System.Manager.Applications.apps };
				for (const id of Object.keys(apps)) {
					apps[id] = { ...apps[id], focused: false };
				}
				apps["Alpha.app"] = { ...apps["Alpha.app"], lastFocusedAt: 10 };
				apps["AppleGuide.app"] = {
					id: "AppleGuide.app",
					name: "Apple Guide",
					icon: "",
					windows: {},
					open: true,
					focused: true,
					extension: true,
					data: {},
				};
				return {
					...s,
					System: {
						...s.System,
						Manager: {
							...s.System.Manager,
							Applications: {
								...s.System.Manager.Applications,
								apps,
								focusedAppId: "AppleGuide.app",
							},
						},
					},
				};
			});
		});
		const { text } = renderPages();
		expect(screen.getByText("Alpha")).toBeInTheDocument();
		expect(text("front")).toContain("Do Alpha");
	});

	it("names Finder, not a quit app, when the guide holds focus and no app is open", () => {
		setFront("Alpha.app", "Alpha", menuFor("Do Alpha", "⌃A"));
		act(() => {
			useAppManager.setState((s) => {
				const apps = { ...s.System.Manager.Applications.apps };
				apps["Alpha.app"] = {
					...apps["Alpha.app"],
					open: false,
					focused: false,
				};
				apps["AppleGuide.app"] = {
					id: "AppleGuide.app",
					name: "Apple Guide",
					icon: "",
					windows: {},
					open: true,
					focused: true,
					extension: true,
					data: {},
				};
				return {
					...s,
					System: {
						...s.System,
						Manager: {
							...s.System.Manager,
							Applications: {
								...s.System.Manager.Applications,
								apps,
								focusedAppId: "AppleGuide.app",
							},
							Desktop: { ...s.System.Manager.Desktop, appMenu: [] },
						},
					},
				};
			});
		});
		renderPages();
		expect(screen.getByText("Finder")).toBeInTheDocument();
		expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
	});

	it("marks the editing commands as the browser's own", () => {
		setFront("Edit.app", "Edit", [
			{
				id: "e",
				title: "Edit",
				menuChildren: [
					{
						id: "undo",
						title: "Undo",
						keyboardShortcut: "⌘Z",
						nativeShortcut: true,
					},
				],
			},
		]);
		const { text } = renderPages();
		expect(text("front")).toContain("Undo (Edit menu), the browser’s own");
		expect(text("front")).toMatch(/⌘Z|Ctrl\+Z/);
		expect(
			collectShortcutEntries(
				useAppManager.getState().System.Manager.Desktop.appMenu,
			)[0].native,
		).toBe(true);
	});

	it("marks a native Select All in a Finder-like Edit menu as the browser's own", () => {
		setFront("Finder.app", "Finder", [
			{
				id: "fe",
				title: "Edit",
				menuChildren: [
					{
						id: "fsa",
						title: "Select All",
						keyboardShortcut: "⌘A",
						nativeShortcut: true,
					},
				],
			},
		]);
		const { text } = renderPages();
		expect(text("front")).toContain(
			"Select All (Edit menu), the browser’s own",
		);
	});

	it("page 1 explains the editing commands keep the browser's keys", () => {
		const { text } = renderPages();
		expect(text("why")).toContain("keep the browser’s own keys");
	});

	it("decodes entities in item titles", () => {
		expect(
			collectShortcutEntries([
				{
					id: "f",
					title: "File",
					menuChildren: [
						{ id: "s", title: "Save As&hellip;", keyboardShortcut: "⌥S" },
					],
				},
			])[0].title,
		).toBe("Save As…");
	});

	it("lists extension global shortcuts on the system page", () => {
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Keyboard: {
							...s.System.Manager.Keyboard,
							global: {
								"control+space": {
									appId: "Ext.app",
									event: "X",
									shortcut: "⌃Space",
									title: "Do The Thing",
								},
							},
						},
					},
				},
			}));
		});
		const { text } = renderPages();
		expect(text("system")).toContain("Do The Thing");
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Keyboard: { ...s.System.Manager.Keyboard, global: {} },
					},
				},
			}));
		});
	});

	it("page 3 does not list the front app's own help-menu items as 'every application'", () => {
		setFront("Calc.app", "Calc", []);
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Desktop: {
							...s.System.Manager.Desktop,
							helpMenu: {
								"Calc.app": [
									{ id: "ch", title: "Calc Help", keyboardShortcut: "⌥/" },
								],
							},
						},
					},
				},
			}));
		});
		const { text } = renderPages();
		expect(text("system")).not.toContain("Calc Help");
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Desktop: { ...s.System.Manager.Desktop, helpMenu: {} },
					},
				},
			}));
		});
	});

	it("says so when the front app has none", () => {
		setFront("Gamma.app", "Gamma", []);
		renderPages();
		expect(
			screen.getByText("Gamma has no keyboard equivalents."),
		).toBeInTheDocument();
	});

	it("lists the system equivalents whichever app is in front", () => {
		setFront("Alpha.app", "Alpha", []);
		const { text } = renderPages();
		expect(text("system")).toContain("Hide Balloons");
		expect(text("system")).toContain(BALLOON_HELP_SHORTCUT);
		expect(text("system")).not.toContain("Do Alpha");
	});

	it("includes shortcuts the Apple menu itself carries", () => {
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						Desktop: {
							...s.System.Manager.Desktop,
							systemMenu: [
								{ id: "sys", title: "Sys Command", keyboardShortcut: "⌃Y" },
							],
						},
					},
				},
			}));
		});
		const { text } = renderPages();
		expect(text("system")).toContain("Sys Command");
		expect(text("system")).toContain("⌃Y");
	});
});

describe("collectShortcutEntries", () => {
	it("records each item's top-level menu and skips items without a shortcut", () => {
		expect(collectShortcutEntries(menuFor("Open", "⌃O"))).toEqual([
			{ shortcut: "⌃O", title: "Open", menu: "File" },
		]);
		expect(collectShortcutEntries(undefined)).toEqual([]);
	});
});
