import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useEffect,
	useRef,
} from "react";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import type { ActionMessage } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import type { ClassicyDesktopSystemDialog } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { useClassicyFileSystemAccessor } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { listClassicyTrashItems } from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import {
	classicyTrashDisplayName,
	useClassicyTrashName,
} from "@/SystemFolder/SystemResources/File/ClassicyTrashName";
import { classicyFinderDiskSpace } from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

/** Window ids of the system dialogs (they focus like windows): the Special
 * menu's alerts, a state adapter's choice and the Windows shell's dialogs. */
export const SYSTEM_DIALOG_WINDOW_IDS: Record<
	ClassicyDesktopSystemDialog,
	string
> = {
	emptyTrash: "empty_trash",
	resetPram: "reset_pram",
	syncChoice: "sync_choice",
	shutDown: "shut_down",
	run: "run",
	logOff: "log_off",
	taskbarDrop: "taskbar_drop",
};

/**
 * The Finder's Special menu: Empty Trash… and, below it, Reset PRAM… — each
 * opens its confirmation alert, which `ClassicyDesktop` draws, so each
 * `confirms` (the menu adds the ellipsis Mac OS writes, and Windows 98
 * leaves out: `layout.menu.confirmEllipsis`). Shared by the
 * desktop's menu bar and every Finder window's, so the commands are there
 * whichever has focus. `idPrefix` keeps the item ids unique per menu bar.
 * Empty Trash… is dimmed while the Trash holds nothing (`trashEmpty`), as
 * Mac OS 8.1 dims it; called with its first two arguments only (as 3.7
 * and earlier call it), it is live.
 * `trashName` is the Trash's name as the package shows it ("Empty Recycle
 * Bin" under Windows 98, 1.15); omitted, it is read store-free from the
 * active package (`classicyTrashDisplayName`).
 */
export const classicySpecialMenuItems = (
	dispatch: (action: ActionMessage) => void,
	idPrefix: string,
	options:
		| { trashEmpty?: boolean; trashName?: string; shutdown?: boolean }
		| string = {},
): ClassicyMenuItem[] => {
	const {
		trashEmpty = false,
		trashName = classicyTrashDisplayName(),
		shutdown = false,
	} = typeof options === "string" ? { trashName: options } : options;
	return [
		{
			id: `${idPrefix}_special_empty_trash`,
			title: `Empty ${trashName}`,
			confirms: true,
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
			title: "Reset PRAM",
			confirms: true,
			onClickFunc: () => {
				dispatch({
					type: "ClassicyDesktopShowSystemDialog",
					dialog: "resetPram",
				});
			},
		},
		// Restart then Shut Down (Mac OS 8's order), after a divider, under the
		// Mac packages only — no ellipsis and no keyboard shortcut, as Mac OS
		// drew them. They quit every program through its guard first
		// (ClassicyShutdownController); Windows 98 leaves them out (its Start
		// menu's Shut Down… does this).
		...(shutdown
			? ([
					{ id: "spacer" },
					{
						id: `${idPrefix}_special_restart`,
						title: "Restart",
						onClickFunc: () => {
							dispatch({ type: "ClassicyDesktopEndSession", end: "restart" });
						},
					},
					{
						id: `${idPrefix}_special_shut_down`,
						title: "Shut Down",
						onClickFunc: () => {
							dispatch({ type: "ClassicyDesktopEndSession", end: "shutDown" });
						},
					},
				] as ClassicyMenuItem[])
			: []),
	];
};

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
	trashName = "Trash",
): string => {
	if (size === undefined) {
		return itemCount === 1
			? `The ${trashName} contains 1 item. Are you sure you want to remove it permanently?`
			: `The ${trashName} contains ${itemCount} items. Are you sure you want to remove these items permanently?`;
	}
	const space = classicyFinderDiskSpace(size);
	return itemCount === 1
		? `The ${trashName} contains 1 item. It uses ${space} of disk space. Are you sure you want to remove it permanently?`
		: `The ${trashName} contains ${itemCount} items, which use ${space} of disk space. Are you sure you want to remove these items permanently?`;
};

/**
 * Windows 98 SE's confirmation before the Recycle Bin is emptied
 * (shell32.dll's strings, as Empty Recycle Bin shows them): one file, "Confirm
 * File Delete" and "Are you sure you want to delete '<name>'?"; one folder,
 * "Confirm Folder Delete" and "Are you sure you want to remove the folder
 * '<name>' and all its contents?"; more, "Confirm Multiple File Delete" and
 * "Are you sure you want to delete these <n> items?". `name` is the item's
 * original name (the one Restore gives back).
 */
export const classicyEmptyTrashConfirmation = (
	itemCount: number,
	only?: { name: string; folder: boolean },
): { title: string; message: string } => {
	if (itemCount === 1 && only !== undefined) {
		return only.folder
			? {
					title: "Confirm Folder Delete",
					message: `Are you sure you want to remove the folder '${only.name}' and all its contents?`,
				}
			: {
					title: "Confirm File Delete",
					message: `Are you sure you want to delete '${only.name}'?`,
				};
	}
	return {
		title: "Confirm Multiple File Delete",
		message: `Are you sure you want to delete these ${itemCount} items?`,
	};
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
/**
 * The caution alert before the Trash is emptied, worded as in Mac OS 8.1
 * (`classicyEmptyTrashAlertText`), with Cancel and OK. It opens where the
 * Mac OS 8.1 Finder opens its alerts (`ClassicyAlert`'s
 * `position="finderAlert"`). Under Explorer's commands
 * (`layout.finder.commands` "windows", Windows 98) it is Windows 98 SE's own
 * confirmation (`classicyEmptyTrashConfirmation`), Yes and No, counting the
 * items at the Recycle Bin's top, the one item's name read through the file
 * system accessor. An empty Trash has no such alert (8.1 dims the command,
 * as Windows 98 dims Empty Recycle Bin), so with no items it draws nothing
 * and closes at once (`onClose`), leaving no caller waiting on an alert
 * that is not there.
 */
export const ClassicyEmptyTrashAlert: FunctionalComponent<
	ClassicyEmptyTrashAlertProps
> = ({ itemCount, size, onEmpty, onClose, className, style }) => {
	const windowsCommands =
		useClassicyAppearanceLayout().finder?.commands === "windows";
	const getFileSystem = useClassicyFileSystemAccessor();
	// The Trash as the package names it (Windows 98's "Recycle Bin").
	const trashName = useClassicyTrashName();
	const onCloseRef = useRef(onClose);
	onCloseRef.current = onClose;
	const nothingToEmpty = itemCount === 0;
	useEffect(() => {
		if (nothingToEmpty) onCloseRef.current();
	}, [nothingToEmpty]);
	if (nothingToEmpty) return null;
	if (windowsCommands) {
		const fs = getFileSystem();
		const top = fs ? listClassicyTrashItems(fs) : [];
		const count = top.length > 0 ? top.length : itemCount;
		const path = count === 1 ? top[0] : undefined;
		const entry = path !== undefined ? fs?.resolve(path) : undefined;
		const only =
			fs && path !== undefined && entry
				? {
						name: entry._trashedName ?? path.split(fs.separator).pop() ?? path,
						folder: entry._type === ClassicyFileSystemEntryFileType.Directory,
					}
				: undefined;
		const { title, message } = classicyEmptyTrashConfirmation(count, only);
		return (
			<ClassicyAlert
				id={SYSTEM_DIALOG_WINDOW_IDS.emptyTrash}
				appId={"Finder.app"}
				alertType={"caution"}
				movable={true}
				title={title}
				label={message}
				defaultButtonId={"yes"}
				buttons={[
					{ id: "yes", label: "Yes", role: "default", onClick: onEmpty },
					{ id: "no", label: "No", role: "cancel" },
				]}
				onClose={onClose}
				className={className}
				style={style}
			/>
		);
	}
	return (
		<ClassicyAlert
			id={SYSTEM_DIALOG_WINDOW_IDS.emptyTrash}
			appId={"Finder.app"}
			position={"finderAlert"}
			alertType={"caution"}
			label={classicyEmptyTrashAlertText(itemCount, size, trashName)}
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
