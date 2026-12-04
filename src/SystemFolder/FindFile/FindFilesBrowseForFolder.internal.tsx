import {
	type FC as FunctionalComponent,
	useCallback,
	useMemo,
	useState,
} from "react";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { isClassicyFindFolder } from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import { classicyFindDisks } from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import type { ClassicyFileSystemEntry } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import {
	ClassicyTree,
	type ClassicyTreeNode,
} from "@/SystemFolder/SystemResources/Tree/ClassicyTree";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

/** The Browse for Folder window's id. */
export const FIND_FILES_BROWSE_WINDOW_ID = "FindFile.app_browse";

/**
 * The prompt Find's Browse... gives (Windows 98 SE's shell32.dll string
 * 9235).
 */
export const FIND_FILES_BROWSE_PROMPT =
	"Select the drive and folder where you want to begin the search.";

const isChildFolder = (key: string, value: unknown): boolean =>
	!key.startsWith("_") &&
	typeof value === "object" &&
	value !== null &&
	isClassicyFindFolder(value as ClassicyFileSystemEntry) &&
	(value as ClassicyFileSystemEntry)._invisible !== true;

/**
 * The tree's nodes: each disk, its visible folders at any depth, the node
 * id a folder's path.
 */
const folderNodes = (
	fs: ClassicyFileSystem,
	path: string,
	entry: ClassicyFileSystemEntry,
	icon: string,
): ClassicyTreeNode[] =>
	Object.entries(entry)
		.filter(([key, value]) => isChildFolder(key, value))
		.sort(([a], [b]) => a.localeCompare(b, undefined, { sensitivity: "base" }))
		.map(([key, value]) => {
			const childPath = `${path}${fs.separator}${key}`;
			const children = folderNodes(
				fs,
				childPath,
				value as ClassicyFileSystemEntry,
				icon,
			);
			return {
				id: childPath,
				label: key,
				leftIcon: icon,
				// Every folder is a place to look in, one that holds others too.
				branchSelectable: true,
				...(children.length > 0 ? { children } : {}),
			};
		});

/**
 * Find's Browse for Folder (Windows 98 SE's shell32.dll dialog 1079,
 * SHBrowseForFolder): its prompt, a tree of the disks and their folders,
 * and OK and Cancel. OK hands back the folder chosen; Cancel, Escape or
 * the Close box nothing. A modal of Find's own.
 */
export const FindFilesBrowseForFolder: FunctionalComponent<{
	appId: string;
	fs: ClassicyFileSystem;
	initialPath?: string;
	onChoose: (path: string) => void;
	onCancel: () => void;
}> = ({ appId, fs, initialPath, onChoose, onCancel }) => {
	const diskIcon = useClassicyAsset("icons", "system.drives.disk") ?? "";
	const folderIcon =
		useClassicyAsset("icons", "system.folders.directory") ?? "";
	const nodes = useMemo<ClassicyTreeNode[]>(
		() =>
			classicyFindDisks(fs).flatMap((disk) => {
				const entry = fs.resolve(disk);
				if (!entry) return [];
				const children = folderNodes(fs, disk, entry, folderIcon);
				return [
					{
						id: disk,
						// The disk by its shown name (Windows 98's "(C:)").
						label: classicyDriveDisplayName(fs, disk),
						branchSelectable: true,
						leftIcon:
							typeof entry._icon === "string" && entry._icon !== ""
								? entry._icon
								: diskIcon,
						...(children.length > 0 ? { children } : {}),
					},
				];
			}),
		[fs, diskIcon, folderIcon],
	);
	const [selected, setSelected] = useState<string | undefined>(
		initialPath && fs.resolve(initialPath) ? initialPath : undefined,
	);
	// The folders above the one shown open, so it is in view.
	const [openIds, setOpenIds] = useState<string[]>(() => {
		if (!initialPath) return [];
		const parts = initialPath.split(fs.separator);
		return parts
			.slice(0, -1)
			.map((_, i) => parts.slice(0, i + 1).join(fs.separator));
	});
	const ok = useCallback(() => {
		if (selected !== undefined) onChoose(selected);
	}, [selected, onChoose]);
	return (
		<ClassicyWindow
			id={FIND_FILES_BROWSE_WINDOW_ID}
			appId={appId}
			title="Browse for Folder"
			modal={true}
			closable={true}
			resizable={false}
			zoomable={false}
			collapsable={false}
			scrollable={false}
			initialSize={[0, 0]}
			initialPosition={["center", "center"]}
			onCloseFunc={onCancel}
			analyticsExclude={true}
		>
			<div className="classicyFindFilesBrowse">
				<p className="classicyFindFilesBrowsePrompt">
					{FIND_FILES_BROWSE_PROMPT}
				</p>
				<ClassicyTree
					className="classicyFindFilesBrowseTree"
					nodes={nodes}
					openIds={openIds}
					onToggleNode={(id, open) =>
						setOpenIds((prev) =>
							open ? [...prev, id] : prev.filter((x) => x !== id),
						)
					}
					selectionMode="single"
					selectedIds={selected === undefined ? [] : [selected]}
					onSelectNode={(id) => setSelected(id)}
					onActivateNode={(id) => onChoose(id)}
				/>
				<div className="classicyFindFilesBrowseButtons">
					<ClassicyButton
						isDefault={true}
						disabled={selected === undefined}
						onClickFunc={ok}
					>
						OK
					</ClassicyButton>
					<ClassicyButton onClickFunc={onCancel}>Cancel</ClassicyButton>
				</div>
			</div>
		</ClassicyWindow>
	);
};
