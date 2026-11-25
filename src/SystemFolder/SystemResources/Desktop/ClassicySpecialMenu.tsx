import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useEffect,
	useRef,
} from "react";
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
 * Mac OS 8.1 dims it; called with its first two arguments only (as 3.7
 * and earlier call it), it is live.
 */
export const classicySpecialMenuItems = (
	dispatch: (action: ActionMessage) => void,
	idPrefix: string,
	{ trashEmpty = false }: { trashEmpty?: boolean } = {},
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
 * `classicyFinderDiskSpace`), and the question, with no second line. With
 * no `size` (a caller that does not know it) the disk space is left out
 * rather than guessed: "The Trash contains 2 items. Are you sure you want
 * to remove these items permanently?"
 */
export const classicyEmptyTrashAlertText = (
	itemCount: number,
	size?: number,
): string => {
	if (size === undefined) {
		return itemCount === 1
			? "The Trash contains 1 item. Are you sure you want to remove it permanently?"
			: `The Trash contains ${itemCount} items. Are you sure you want to remove these items permanently?`;
	}
	const space = classicyFinderDiskSpace(size);
	return itemCount === 1
		? `The Trash contains 1 item. It uses ${space} of disk space. Are you sure you want to remove it permanently?`
		: `The Trash contains ${itemCount} items, which use ${space} of disk space. Are you sure you want to remove these items permanently?`;
};

type ClassicyEmptyTrashAlertProps = {
	/**
	 * Items in the Trash (`classicyTrashItemCount`: those in its folders
	 * too, as 8.1 counts them). With none, nothing is drawn and `onClose` is
	 * called at once.
	 */
	itemCount: number;
	/**
	 * The bytes they hold (`classicyTrashSize`). Without it the text names no
	 * disk space (`classicyEmptyTrashAlertText`).
	 */
	size?: number;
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
 * command), so with no items it draws nothing and closes at once
 * (`onClose`), leaving no caller waiting on an alert that is not there.
 */
export const ClassicyEmptyTrashAlert: FunctionalComponent<
	ClassicyEmptyTrashAlertProps
> = ({ itemCount, size, onEmpty, onClose, className, style }) => {
	const onCloseRef = useRef(onClose);
	onCloseRef.current = onClose;
	const nothingToEmpty = itemCount === 0;
	useEffect(() => {
		if (nothingToEmpty) onCloseRef.current();
	}, [nothingToEmpty]);
	if (nothingToEmpty) return null;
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
