import type { CSSProperties, FC as FunctionalComponent } from "react";
import type { ActionMessage } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import type { ClassicyDesktopSystemDialog } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { classicyFinderDiskSpace } from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

/** Window ids of the desktop's system alerts: the Special menu's, and a
 * state adapter's choice (they focus like windows). */
export const SYSTEM_DIALOG_WINDOW_IDS: Record<
	ClassicyDesktopSystemDialog,
	string
> = {
	emptyTrash: "empty_trash",
	resetPram: "reset_pram",
	syncChoice: "sync_choice",
};

/**
 * The Finder's Special menu: Empty Trash… and, below it, Reset PRAM… — each
 * opens its confirmation alert, which `ClassicyDesktop` draws. Shared by the
 * desktop's menu bar and every Finder window's, so the commands are there
 * whichever has focus. `idPrefix` keeps the item ids unique per menu bar.
 * Empty Trash… is dimmed while the Trash holds nothing (`trashEmpty`), as
 * Mac OS 8.1 dims it.
 */
export const classicySpecialMenuItems = (
	dispatch: (action: ActionMessage) => void,
	idPrefix: string,
	{ trashEmpty }: { trashEmpty: boolean },
): ClassicyMenuItem[] => [
	{
		id: `${idPrefix}_special_empty_trash`,
		title: "Empty Trash…",
		disabled: trashEmpty,
		onClickFunc: () => {
			dispatch({
				type: "ClassicyDesktopShowSystemDialog",
				dialog: "emptyTrash",
			});
		},
	},
	{ id: "spacer" },
	{
		id: `${idPrefix}_special_reset_pram`,
		title: "Reset PRAM…",
		onClickFunc: () => {
			dispatch({
				type: "ClassicyDesktopShowSystemDialog",
				dialog: "resetPram",
			});
		},
	},
];

/**
 * The Empty Trash alert's text, Mac OS 8.1's: how many items the Trash
 * holds, the disk space they use (`size` bytes, in the Finder's K format:
 * `classicyFinderDiskSpace`), and the question, with no second line.
 */
export const classicyEmptyTrashAlertText = (
	itemCount: number,
	size: number,
): string => {
	const space = classicyFinderDiskSpace(size);
	return itemCount === 1
		? `The Trash contains 1 item. It uses ${space} of disk space. Are you sure you want to remove it permanently?`
		: `The Trash contains ${itemCount} items, which use ${space} of disk space. Are you sure you want to remove these items permanently?`;
};

type ClassicyEmptyTrashAlertProps = {
	/** Items directly in the Trash. With none, nothing is drawn. */
	itemCount: number;
	/** The bytes they hold (`classicyTrashSize`). */
	size: number;
	/** Remove them for good (called after the user confirms). */
	onEmpty: () => void;
	/** Close the alert (after either button). */
	onClose: () => void;
	/** Extra class names, forwarded to the alert's window root. */
	className?: string;
	/** Inline style, forwarded to the alert's window root. */
	style?: CSSProperties;
};

/**
 * The caution alert before the Trash is emptied, worded as in Mac OS 8.1
 * (`classicyEmptyTrashAlertText`), with Cancel and OK. It opens where the
 * Mac OS 8.1 Finder opens its alerts (`ClassicyAlert`'s
 * `position="finderAlert"`). An empty Trash has no such alert (8.1 dims the
 * command), so with no items it draws nothing.
 */
export const ClassicyEmptyTrashAlert: FunctionalComponent<
	ClassicyEmptyTrashAlertProps
> = ({ itemCount, size, onEmpty, onClose, className, style }) => {
	if (itemCount === 0) return null;
	return (
		<ClassicyAlert
			id={SYSTEM_DIALOG_WINDOW_IDS.emptyTrash}
			appId={"Finder.app"}
			position={"finderAlert"}
			alertType={"caution"}
			label={classicyEmptyTrashAlertText(itemCount, size)}
			defaultButtonId={"ok"}
			buttons={[
				{ id: "cancel", label: "Cancel", role: "cancel" },
				{ id: "ok", label: "OK", role: "default", onClick: onEmpty },
			]}
			onClose={onClose}
			className={className}
			style={style}
		/>
	);
};
