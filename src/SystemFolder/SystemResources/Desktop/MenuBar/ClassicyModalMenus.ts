import he from "he";
import { useMemo } from "react";
import type { ClassicyStoreSystemAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	listAppWindows,
	mostRecentAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyModalWindowTraits } from "@/SystemFolder/SystemResources/Window/ClassicyModalWindowTraits.internal";

/**
 * The menu bar while a modal window or alert is up. Mac OS keeps every menu
 * title in the bar and dims the ones the user cannot use (a dimmed menu
 * still pulls down, its items dimmed: HIGOS7 1995 p. 54), so the front
 * application's menus stay, dimmed, and come back as they were when the
 * modal goes (p. 192). Which menus stay usable, as Mac OS 8.1 draws them
 * (observed on Infinite Mac) and HIGOS7 1995 describes them:
 *
 * - The application's own menus are dimmed, except that a modal holding an
 *   editable text field keeps the Edit menu with its Cut, Copy and Paste
 *   (pp. 187 and 191, Figures 6-11 and 6-15; 8.1's Stickies under its
 *   Export Text… save box: Edit enabled with only Cut, Copy and Paste).
 * - Under a **fixed** modal (an alert, or a dialog the user cannot move) the
 *   Apple menu and the Application menu are dimmed too, and the Help menu
 *   keeps its title but dims its items, the balloon toggle aside (8.1's
 *   Empty Trash alert and Standard File box: About Help dimmed; "the Help
 *   menu and the Edit menu are usually active", p. 191).
 * - Under a **movable** modal the system "enables the Application menu, the
 *   Help menu" and the application "should leave the Apple menu enabled"
 *   (p. 187): only the Apple menu's About item is dimmed, as 8.1 dims About
 *   This Computer under the Finder's View Options.
 * - Under a **movable alert box** (Mac OS 8.5's Finder alerts, observed on
 *   Infinite Mac under Page Setup's "no printer" alert) the Apple menu, its
 *   title and every item, is dimmed and Help keeps only its balloon toggle,
 *   as under a fixed modal, but the Application menu stays enabled, as
 *   under a movable one.
 */
export type ClassicyModalMenuState = {
	/** The modal is an alert or a dialog the user cannot move. */
	fixed: boolean;
	/** The modal is a movable alert box (never with `fixed`). Optional:
	 *  absent is `false`. */
	alert?: boolean;
	/** The modal holds an editable text field. */
	editsText: boolean;
};

/** The modal window that is up, as `classicyModalWindowOf` finds it. */
export type ClassicyModalWindow = {
	appId: string;
	windowId: string;
	/** An alert or a dialog the user cannot move (its record's
	 *  `fixedModal`, sent with its `ClassicyWindowOpen`). */
	fixed: boolean;
};

/**
 * The modal window that is up: the most recently focused (`zOrder`) open
 * modal window of an open, shown application, as its scrim blocks the
 * desktop, and its kind. `undefined` with none. Store-free.
 */
export function classicyModalWindowOf(
	applications: Pick<ClassicyStoreSystemAppManager, "apps">,
): ClassicyModalWindow | undefined {
	let top: ClassicyModalWindow | undefined;
	let topZ = Number.NEGATIVE_INFINITY;
	for (const [appId, app] of Object.entries(applications.apps ?? {})) {
		if (app.open === false || app.hidden) continue;
		const w = mostRecentAppWindow(
			listAppWindows(app).filter((w) => w.modal === true && !w.closed),
		);
		if (w && (w.zOrder ?? 0) > topZ) {
			top = { appId, windowId: w.id, fixed: w.fixedModal === true };
			topZ = w.zOrder ?? 0;
		}
	}
	return top;
}

// One string per modal and kind, so the bars re-render only when either
// changes.
const modalKeyOf = (
	applications: Pick<ClassicyStoreSystemAppManager, "apps">,
): string | undefined => {
	const modal = classicyModalWindowOf(applications);
	return modal
		? `${modal.appId}\u0000${modal.windowId}\u0000${modal.fixed ? "fixed" : "movable"}`
		: undefined;
};

/**
 * The modal that is up as the menu bars need it (`ClassicyModalMenuState`),
 * `undefined` with none. Its kind comes from its record, written in the
 * commit it opens in; whether it holds a text field from its window, which
 * records it before that commit (a layout effect).
 */
export function useClassicyModalMenuState():
	| ClassicyModalMenuState
	| undefined {
	const key = useAppManager((s) => modalKeyOf(s.System.Manager.Applications));
	const [appId, windowId, kind] = key ? key.split("\u0000") : [];
	const traits = useClassicyModalWindowTraits(appId, windowId);
	const up = key !== undefined;
	const fixed = kind === "fixed";
	const alert = !fixed && traits?.alert === true;
	const editsText = traits?.editsText === true;
	return useMemo(
		() => (up ? { fixed, alert, editsText } : undefined),
		[up, fixed, alert, editsText],
	);
}

/**
 * The item dimmed, with every item under it, its image or icon drawn dimmed
 * by the package's rule, as 8.1 dims the Apple menu's and the Application
 * menu's titles and items. Dividers stay as they are.
 */
const dimmed = (item: ClassicyMenuItem): ClassicyMenuItem =>
	item.id === "spacer"
		? item
		: {
				...item,
				disabled: true,
				...(item.image || item.icon ? { imageDimmed: true } : {}),
				...(item.menuChildren
					? { menuChildren: item.menuChildren.map(dimmed) }
					: {}),
			};

/** Every item dimmed, at every depth. */
export const dimClassicyMenuItems = (
	items: ClassicyMenuItem[],
): ClassicyMenuItem[] => items.map(dimmed);

// The Edit menu's clipboard commands, by the equivalents HIGOS7 reserves for
// them (pp. 114-115) or their titles.
const CLIPBOARD_SHORTCUTS = new Set(["⌘X", "⌘C", "⌘V"]);
const CLIPBOARD_TITLES = new Set(["Cut", "Copy", "Paste"]);

const isClipboardItem = (item: ClassicyMenuItem): boolean =>
	(item.keyboardShortcut !== undefined &&
		CLIPBOARD_SHORTCUTS.has(item.keyboardShortcut)) ||
	(item.title !== undefined && CLIPBOARD_TITLES.has(he.decode(item.title)));

const isEditMenu = (item: ClassicyMenuItem): boolean =>
	item.title !== undefined &&
	he.decode(item.title) === "Edit" &&
	(item.menuChildren ?? []).some(isClipboardItem);

/**
 * An application's own menus under a modal: dimmed, but for the Edit menu
 * with its Cut, Copy and Paste (each as the app set it) when the modal holds
 * an editable text field. The screen bar passes the front application's;
 * under window placement each window's own bar (`ClassicyWindowMenuBar`)
 * passes its window's, whichever application owns it, so every window's
 * bar dims while a modal is up.
 */
export function classicyAppMenusUnderModal(
	items: ClassicyMenuItem[],
	modal: ClassicyModalMenuState,
): ClassicyMenuItem[] {
	return items.map((item) =>
		modal.editsText && isEditMenu(item)
			? {
					...item,
					menuChildren: (item.menuChildren ?? []).map((child) =>
						isClipboardItem(child) ? child : dimmed(child),
					),
				}
			: dimmed(item),
	);
}

const isAboutItem = (item: ClassicyMenuItem | undefined): boolean =>
	item !== undefined &&
	(item.id === "about" ||
		item.id.endsWith("_about_apple") ||
		(item.title !== undefined && he.decode(item.title).startsWith("About ")));

/**
 * The Apple menu under a modal: all of it dimmed under a fixed modal or a
 * movable alert box, its About item under a movable dialog.
 */
export function classicyAppleMenuUnderModal(
	apple: ClassicyMenuItem,
	modal: ClassicyModalMenuState,
): ClassicyMenuItem {
	if (modal.fixed || modal.alert) return dimmed(apple);
	const [first, ...rest] = apple.menuChildren ?? [];
	return isAboutItem(first)
		? { ...apple, menuChildren: [dimmed(first), ...rest] }
		: apple;
}

/**
 * The Application menu under a modal: dimmed under a fixed modal, enabled
 * under a movable one, a movable alert box included (Mac OS 8.5).
 */
export function classicyAppSwitcherMenuUnderModal(
	switcher: ClassicyMenuItem,
	modal: ClassicyModalMenuState,
): ClassicyMenuItem {
	return modal.fixed ? dimmed(switcher) : switcher;
}

/** The Help menu's balloon toggle (Show/Hide Balloons). */
const isBalloonToggle = (item: ClassicyMenuItem): boolean =>
	item.event === "ClassicyDesktopSetBalloonHelp";

/**
 * The standard Help menu under a modal: under a fixed modal or a movable
 * alert box its title stays and its items are dimmed but the balloon
 * toggle; under a movable dialog it is as it was.
 */
export function classicyHelpMenuUnderModal(
	help: ClassicyMenuItem,
	modal: ClassicyModalMenuState,
): ClassicyMenuItem {
	if (!modal.fixed && !modal.alert) return help;
	return {
		...help,
		menuChildren: (help.menuChildren ?? []).map((child) =>
			isBalloonToggle(child) ? child : dimmed(child),
		),
	};
}
