import { getClassicyDesktopIconOverrides } from "@/Appearance/ClassicyAppIdentity";
import type { ActionMessage } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	CLASSICY_CONTROL_PANEL_FOLDER_NAME,
	CLASSICY_FINDER_OPEN_SHELL_FOLDER_ACTION,
} from "@/SystemFolder/Finder/FinderShellFolderIds";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

/**
 * My Computer and its Control Panel (Windows 98 SE's shell folders, shell32's
 * `CLSID_MyComputer` {20D04FE0-…} and `CLSID_ControlPanel` {21EC2020-…}):
 * two Finder windows that stand for no path in the tree. They exist only
 * while the active Appearance Package shows the startup disk as something
 * else (`desktopIcons.startupDisk`, Windows 98's My Computer): opening that
 * desktop icon opens My Computer, which lists every drive at the tree's root
 * and a Control Panel folder; Control Panel lists the mounted control panels
 * as Start ▸ Settings ▸ Control Panel does. Nothing is added to the tree:
 * the windows are Finder's session-only `shellFolders`, never persisted, and
 * a package without the override (Platinum, System 7) never opens one.
 * Store-free and pure.
 */

/**
 * Whether `packageId`'s package (the active one when omitted) shows the
 * startup disk as My Computer: it declares `desktopIcons.startupDisk`.
 * Store-free, so the reducer may read it.
 */
export const classicyFinderShowsMyComputer = (packageId?: string): boolean =>
	getClassicyDesktopIconOverrides(packageId).startupDisk !== undefined;

/** One item a shell folder lists. */
export type ClassicyFinderShellFolderItem = {
	/** Unique in its folder: `drive:<path>`, `controlPanel`, `panel:<appId>`. */
	id: string;
	/** The name shown under the icon. */
	name: string;
	/** Its icon (a core icon URL stands for its key). */
	icon: string;
	/** What it is: a drive, the Control Panel folder, or a control panel. */
	kind: "drive" | "folder" | "controlPanel";
	/** A drive's path (its window's id, and a drop target). */
	path?: string;
	/** A control panel's app id. */
	appId?: string;
	/** Opening it: the action Finder dispatches. */
	open: ActionMessage;
};

/**
 * My Computer's items, as Windows 98 SE lists them: the drives first, in
 * the tree's order (Windows' drive letters), each by its shown name
 * (`classicyDriveDisplayName`: the startup disk's "(C:)") and its icon
 * (the Trash lies at the root too, but is no drive), then the Control Panel
 * folder, drawn with `controlPanelIcon` (`system.folders.controlPanels`).
 * Windows 98's Printers, Dial-Up Networking and Scheduled Tasks folders are
 * left out: Classicy has none of them.
 */
export const classicyMyComputerItems = (
	fs: ClassicyFileSystem,
	controlPanelIcon: string,
	driveIcon: (type: string) => string,
): ClassicyFinderShellFolderItem[] => [
	...Object.entries(
		fs.filterByType("", ClassicyFileSystemEntryFileType.Drive),
	).map(([path, metadata]) => {
		const icon = (metadata as { _icon?: unknown })._icon;
		return {
			id: `drive:${path}`,
			name: classicyDriveDisplayName(fs, path),
			icon:
				typeof icon === "string" && icon !== ""
					? icon
					: driveIcon(ClassicyFileSystemEntryFileType.Drive),
			kind: "drive" as const,
			path,
			open: { type: "ClassicyAppFinderOpenFolder", path },
		};
	}),
	{
		id: "controlPanel",
		name: CLASSICY_CONTROL_PANEL_FOLDER_NAME,
		icon: controlPanelIcon,
		kind: "folder",
		open: {
			type: CLASSICY_FINDER_OPEN_SHELL_FOLDER_ACTION,
			folder: "controlPanel",
		},
	},
];

/**
 * Control Panel's items: Start ▸ Settings ▸ Control Panel's entries
 * (`classicyControlPanelMenuItems`, the mounted control panels by display
 * name, sorted), each opening its panel through the entry's own event.
 * Entries with no event are left out.
 */
export const classicyControlPanelFolderItems = (
	entries: readonly ClassicyMenuItem[],
	prefix: string,
): ClassicyFinderShellFolderItem[] =>
	entries.flatMap((entry) => {
		if (typeof entry.event !== "string") return [];
		const appId = entry.id.startsWith(prefix)
			? entry.id.slice(prefix.length)
			: entry.id;
		return [
			{
				id: `panel:${appId}`,
				name: entry.title ?? appId,
				icon: entry.image ?? "",
				kind: "controlPanel" as const,
				appId,
				open: { type: entry.event, ...(entry.eventData ?? {}) },
			},
		];
	});
