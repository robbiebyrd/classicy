// A topic's window with the real store, the real reducer and the AppleGuide
// extension: live pages (`HelpTopic.usePages`) as the window renders them,
// stepped with the window's own pager, and topics registered or replaced
// while their window is open.
import { act } from "@testing-library/react";
import { Component, type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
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
import {
	getAppleGuideTopic,
	type HelpTopic,
	registerAppleGuideTopic,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import { KEYBOARD_SHORTCUTS_TOPIC_ID } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyStandardHelpMenu";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

class Boundary extends Component<
	{ children: ReactNode; onError: (e: Error) => void },
	{ failed: boolean }
> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch(e: Error) {
		this.props.onError(e);
	}
	render() {
		return this.state.failed ? <p>CRASHED</p> : this.props.children;
	}
}

const show = (topicId: string) =>
	act(() => {
		dispatch({
			type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
			app: { id: APPLE_GUIDE_APP_ID },
			topicId,
		});
	});

const setPage = (topicId: string, page: number) =>
	act(() => {
		dispatch({
			type: "ClassicyAppAppleGuideSetPage",
			app: { id: APPLE_GUIDE_APP_ID },
			topicId,
			page,
		});
	});

const storedPage = (topicId: string) =>
	(
		useAppManager.getState().System.Manager.Applications.apps[
			APPLE_GUIDE_APP_ID
		]?.data as { pages?: Record<string, number> } | undefined
	)?.pages?.[topicId];

const mount = () => {
	const errors: Error[] = [];
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: APPLE_GUIDE_APP_ID, name: "Apple Guide", icon: "" },
		});
	});
	render(
		<Boundary onError={(e) => errors.push(e)}>
			<AppleGuide />
		</Boundary>,
	);
	return errors;
};

const body = () =>
	document.querySelector(".appleGuideWindow")?.textContent ?? "";
const next = () => fireEvent.click(screen.getByLabelText("Next page"));
const register = (topic: HelpTopic) =>
	act(() => {
		registerAppleGuideTopic(topic);
	});

const useHostLive = (): ReactNode[] => {
	const [n] = useState(1);
	return [<p key="0">host live {n}</p>, <p key="1">host live 2</p>];
};

// The menus the topic reads: a front application's with two equivalents.
const APP_MENU: ClassicyMenuItem[] = [
	{
		id: "file",
		title: "File",
		menuChildren: [
			{ id: "new", title: "New", keyboardShortcut: "⌃N" },
			{ id: "open", title: "Open…", keyboardShortcut: "⌃O" },
		],
	},
];

const builtInShortcuts = getAppleGuideTopic(KEYBOARD_SHORTCUTS_TOPIC_ID);

beforeEach(() => {
	useAppManager.setState(DefaultAppManagerState, true);
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
	if (builtInShortcuts) registerAppleGuideTopic(builtInShortcuts);
});

// Review of fix round 4, finding 11: the window's live pages were tested
// only by calling the hook; nothing stepped them where they show.
describe("Keyboard Shortcuts in its window", () => {
	it("steps through the three panels on why to the front application's list, the system's and switching applications", () => {
		const errors = mount();
		act(() => {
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
		show(KEYBOARD_SHORTCUTS_TOPIC_ID);
		expect(body()).toContain("Most keyboard equivalents on the Macintosh");
		next();
		next();
		expect(body()).toContain("The next pages list the ones in effect now.");
		// The fourth page: past the topic's three static pages, so the reducer
		// must not hold a live topic to them.
		next();
		expect(storedPage(KEYBOARD_SHORTCUTS_TOPIC_ID)).toBe(3);
		expect(body()).toContain("the front application:");
		const items = [...document.querySelectorAll(".appleGuideWindow li")].map(
			(li) => li.textContent ?? "",
		);
		expect(items.some((text) => text.includes("New (File menu)"))).toBe(true);
		expect(items.some((text) => text.includes("Open… (File menu)"))).toBe(true);
		next();
		expect(storedPage(KEYBOARD_SHORTCUTS_TOPIC_ID)).toBe(4);
		expect(body()).toContain("In every application:");
		expect(
			document.querySelectorAll(".appleGuideWindow li").length,
		).toBeGreaterThan(0);
		// Then its pages on switching applications (story 0231-8c6), each
		// fitting the guide's six lines: the chord; the palette, where the
		// package tears the Application menu off (Platinum); turning the
		// chord on or off; and changing it, which ends the topic.
		next();
		expect(storedPage(KEYBOARD_SHORTCUTS_TOPIC_ID)).toBe(5);
		expect(body()).toContain("Switching applications");
		expect(body()).not.toContain("- End -");
		next();
		expect(body()).toContain("Application Switcher appears");
		next();
		expect(
			screen.getByRole("checkbox", {
				name: "Use a keyboard shortcut to switch applications",
			}),
		).toBeInTheDocument();
		next();
		expect(storedPage(KEYBOARD_SHORTCUTS_TOPIC_ID)).toBe(8);
		expect(body()).toContain("Switch to the next application:");
		expect(body()).toContain("- End -");
		expect(screen.getByLabelText("Next page")).toBeDisabled();
		expect(errors).toEqual([]);
	});

	it("shows its last page when the stored page is past the pages it has now", () => {
		const errors = mount();
		show(KEYBOARD_SHORTCUTS_TOPIC_ID);
		setPage(KEYBOARD_SHORTCUTS_TOPIC_ID, 40);
		// The reducer keeps the start; the window draws the last page there is.
		expect(storedPage(KEYBOARD_SHORTCUTS_TOPIC_ID)).toBe(40);
		expect(body()).toContain("Switch to the next application:");
		expect(body()).toContain("- End -");
		expect(errors).toEqual([]);
	});
});

// Review of fix round 4, finding 9: the window called a topic's `usePages`
// only when the topic had one, so a topic replaced under its id while its
// window was open (or registered with `usePages` after the window rendered)
// ran another set of hooks and crashed the window, and with it the desktop.
describe("a topic replaced while its window is open", () => {
	it("takes a host's static pages over the built-in live ones", () => {
		const errors = mount();
		show(KEYBOARD_SHORTCUTS_TOPIC_ID);
		expect(body()).toContain("Most keyboard equivalents");
		register({
			id: KEYBOARD_SHORTCUTS_TOPIC_ID,
			title: "Host Shortcuts",
			pages: [<p key="a">host page a</p>, <p key="b">host page b</p>],
		});
		expect(body()).toContain("host page a");
		setPage(KEYBOARD_SHORTCUTS_TOPIC_ID, 1);
		expect(body()).toContain("host page b");
		expect(errors).toEqual([]);
	});

	it("takes live pages over static ones", () => {
		register({
			id: "host-late",
			title: "Host Static",
			pages: [<p key="a">static a</p>, <p key="b">static b</p>],
		});
		const errors = mount();
		show("host-late");
		expect(body()).toContain("static a");
		register({
			id: "host-late",
			title: "Host Late",
			pages: [],
			usePages: useHostLive,
		});
		expect(body()).toContain("host live 1");
		setPage("host-late", 1);
		expect(body()).toContain("host live 2");
		expect(errors).toEqual([]);
	});

	it("shows a live topic registered after its restored window rendered", () => {
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: APPLE_GUIDE_APP_ID, name: "Apple Guide", icon: "" },
			});
			useAppManager.setState((s) => {
				const apps = s.System.Manager.Applications.apps;
				return {
					System: {
						...s.System,
						Manager: {
							...s.System.Manager,
							Applications: {
								...s.System.Manager.Applications,
								apps: {
									...apps,
									[APPLE_GUIDE_APP_ID]: {
										...apps[APPLE_GUIDE_APP_ID],
										data: {
											openTopics: ["host-lazy"],
											pages: { "host-lazy": 0 },
										},
									},
								},
							},
						},
					},
				};
			});
		});
		const errors: Error[] = [];
		render(
			<Boundary onError={(e) => errors.push(e)}>
				<AppleGuide />
			</Boundary>,
		);
		// Not registered yet: nothing to draw.
		expect(document.querySelector(".appleGuideWindow")).toBeNull();
		register({
			id: "host-lazy",
			title: "Host Lazy",
			pages: [],
			usePages: useHostLive,
		});
		expect(body()).toContain("host live 1");
		setPage("host-lazy", 1);
		expect(body()).toContain("host live 2");
		expect(errors).toEqual([]);
	});

	it("takes one live topic's hooks over another's", () => {
		register({
			id: "host-live2",
			title: "Live 1",
			pages: [],
			usePages: useHostLive,
		});
		const errors = mount();
		show("host-live2");
		register({
			id: "host-live2",
			title: "Live 2",
			pages: [],
			usePages: () => {
				const [a] = useState("x");
				const [b] = useState("y");
				const [c] = useState("z");
				return [<p key="0">{a + b + c}</p>, <p key="1">two</p>];
			},
		});
		expect(body()).toContain("xyz");
		setPage("host-live2", 1);
		expect(body()).toContain("two");
		expect(errors).toEqual([]);
	});
});
