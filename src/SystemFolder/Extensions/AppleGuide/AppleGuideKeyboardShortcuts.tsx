import he from "he";
import type { ReactNode } from "react";
import { useMemo } from "react";
import {
	classicyAppIdentityFrom,
	useClassicyAppIdentityOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useFrontAppId } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontApp";
import { APPLE_GUIDE_APP_ID } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import {
	appleGuideListPanels,
	appleGuidePanelLines,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuidePanels";
import { registerAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import {
	classicyApplicationSwitcherShortcutPages,
	useClassicyApplicationSwitcherTearsOff,
} from "@/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherShortcutPage.internal";
import {
	BALLOON_HELP_SHORTCUT,
	KEYBOARD_SHORTCUTS_TOPIC_ID,
	useClassicyStandardHelpMenu,
} from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyStandardHelpMenu";
import { ClassicyKbd } from "@/SystemFolder/SystemResources/Kbd/ClassicyKbd";
import {
	isClassicyMacPlatform,
	parseKeyboardShortcut,
} from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

/** One menu item that carries a keyboard equivalent, with where it lives. */
export type ClassicyShortcutEntry = {
	/** The item's chord, in the menu-item form ("⌃⌘S"). */
	shortcut: string;
	/** The item's title, as plain text. */
	title: string;
	/** The top-level menu it is under; empty for a top-level item. */
	menu: string;
	/** The browser handles the chord itself (the editing commands). */
	native?: boolean;
};

/**
 * Every item with a keyboard equivalent in `items`, depth first, each with
 * its top-level menu's title (entities decoded, as `ClassicyMenu` draws them).
 * Items without a title (spacers) are skipped.
 */
export function collectShortcutEntries(
	items: ClassicyMenuItem[] | undefined,
	menuTitle = "",
): ClassicyShortcutEntry[] {
	const out: ClassicyShortcutEntry[] = [];
	const walk = (list: ClassicyMenuItem[], menu: string) => {
		for (const item of list) {
			const title = item.title ? he.decode(item.title) : "";
			if (item.keyboardShortcut && title) {
				out.push({
					shortcut: item.keyboardShortcut,
					title,
					menu,
					...(item.nativeShortcut ? { native: true } : {}),
				});
			}
			if (item.menuChildren?.length) walk(item.menuChildren, menu || title);
		}
	};
	walk(items ?? [], menuTitle);
	return out;
}

/**
 * A chord the browser itself handles, spelled for the host: the Command key
 * on a Mac, Control (and Alt for Option) elsewhere.
 */
function nativeKeys(shortcut: string, mac: boolean): ReactNode {
	if (mac) return <ClassicyKbd shortcut={shortcut} />;
	const p = parseKeyboardShortcut(shortcut);
	const parts = [
		...(p.control || p.command ? ["Ctrl"] : []),
		...(p.option ? ["Alt"] : []),
		...(p.shift ? ["Shift"] : []),
		p.key,
	];
	return <ClassicyKbd>{parts.join("+")}</ClassicyKbd>;
}

/** One equivalent as a guide line: its keys, its title, where it lives. */
function shortcutLine(e: ClassicyShortcutEntry, mac: boolean): ReactNode {
	return (
		<>
			{e.native ? (
				nativeKeys(e.shortcut, mac)
			) : (
				<ClassicyKbd shortcut={e.shortcut} />
			)}{" "}
			{e.title}
			{e.menu ? <> ({e.menu} menu)</> : null}
			{e.native ? <>, the browser&rsquo;s own</> : null}
		</>
	);
}

const shortcutItems = (entries: ClassicyShortcutEntry[], mac: boolean) =>
	entries.map((e) => ({
		key: `${e.menu}|${e.title}|${e.shortcut}`,
		node: shortcutLine(e, mac),
	}));

// Why Control and Option stand in for Command: three panels, each written
// to fit the topic's body (six lines) without scrolling, as 8.1's are.
const WHY_PANELS: ReactNode[] = [
	<p key="command">
		Most keyboard equivalents on the Macintosh use the Command key,{" "}
		<ClassicyKbd shortcut="⌘" />. Classicy runs inside a web browser, and the
		browser keeps those combinations for itself.
	</p>,
	<p key="control">
		So Classicy uses the Control key, <ClassicyKbd shortcut="⌃" />, or the
		Option key, <ClassicyKbd shortcut="⌥" />, where the Macintosh would use
		Command. For example, Move To Trash is <ClassicyKbd shortcut="⌃⌫" />, and
		Show or Hide Balloons is <ClassicyKbd shortcut={BALLOON_HELP_SHORTCUT} />.
	</p>,
	<>
		<p>
			The editing commands (Undo, Cut, Copy, Paste and Select All) are the one
			exception: they keep the browser&rsquo;s own keys, Command on a Mac and
			Control elsewhere.
		</p>
		<p>The next pages list the ones in effect now.</p>
	</>,
];

// The static form's last pages, and the live form's: the Application
// Switcher's chord, and changing it (story 0231-8c6), each a page that fits.
// The static form is read with no package: it leaves the palette's page out.
const SWITCHING_PAGES: ReactNode[] = classicyApplicationSwitcherShortcutPages(
	APPLE_GUIDE_APP_ID,
	false,
);

/**
 * The topic's pages, live: the three panels on why, then the front
 * application's equivalents and the system's, read from the menus in effect
 * and split into panels that fit (`appleGuideListPanels`).
 */
export function useKeyboardShortcutsPages(): ReactNode[] {
	const frontId = useFrontAppId();
	const app = useAppManager((s) =>
		frontId ? s.System.Manager.Applications.apps[frontId] : undefined,
	);
	const appMenu = useAppManager((s) => s.System.Manager.Desktop.appMenu);
	const systemMenu = useAppManager((s) => s.System.Manager.Desktop.systemMenu);
	const global = useAppManager((s) => s.System.Manager.Keyboard.global);
	const apps = useAppManager((s) => s.System.Manager.Applications.apps);
	const theme = useAppManager((s) => s.System.Manager.Appearance?.activeTheme);
	const overrides = useClassicyAppIdentityOverrides();
	// The standard Help menu's own items, from the one builder both menu bars
	// use; the front app's help items are not "every application".
	const { helpItem } = useClassicyStandardHelpMenu({
		appMenu: undefined,
		appId: undefined,
	});
	const tearsOff = useClassicyApplicationSwitcherTearsOff();
	const name = app
		? classicyAppIdentityFrom(overrides, app.id, app).name
		: "Finder";
	return useMemo(() => {
		const mac = isClassicyMacPlatform();
		const lines = appleGuidePanelLines(theme);
		const system: ClassicyShortcutEntry[] = [
			...collectShortcutEntries(systemMenu),
			...collectShortcutEntries(helpItem.menuChildren, "Help"),
			...Object.entries(global).map(([chord, g]) => ({
				shortcut: g.shortcut ?? chord,
				title:
					g.title ??
					(apps[g.appId]
						? classicyAppIdentityFrom(overrides, g.appId, apps[g.appId]).name
						: g.appId),
				menu: "",
			})),
		];
		return [
			...WHY_PANELS,
			...appleGuideListPanels({
				lead: (
					<>
						In <strong>{name}</strong>, the front application:
					</>
				),
				items: shortcutItems(collectShortcutEntries(appMenu), mac),
				empty: `${name} has no keyboard equivalents.`,
				lines,
			}),
			...appleGuideListPanels({
				lead: "In every application:",
				items: shortcutItems(system, mac),
				empty: "None.",
				lines,
			}),
			// The last pages: the Application Switcher's chord, and changing it
			// (story 0231-8c6), as Mac OS 8.5's Mac OS Help offered it.
			...classicyApplicationSwitcherShortcutPages(APPLE_GUIDE_APP_ID, tearsOff),
		];
	}, [
		name,
		appMenu,
		systemMenu,
		helpItem,
		global,
		apps,
		overrides,
		theme,
		tearsOff,
	]);
}

registerAppleGuideTopic({
	id: KEYBOARD_SHORTCUTS_TOPIC_ID,
	title: "Keyboard Shortcuts",
	// Read without a window (the static form): why, no lists, and switching.
	pages: [...WHY_PANELS, ...SWITCHING_PAGES],
	usePages: useKeyboardShortcutsPages,
});
