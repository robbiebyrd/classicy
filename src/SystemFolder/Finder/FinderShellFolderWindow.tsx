import classNames from "classnames";
import {
	type FunctionComponent,
	type KeyboardEvent,
	type MouseEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	classicyAppIdentityFrom,
	useClassicyAppIdentityOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppManifest } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import {
	type ClassicyFinderShellFolder,
	classicyFinderShellFolderWindowId,
} from "@/SystemFolder/Finder/FinderShellFolderIds";
import type { ClassicyFinderShellFolderItem } from "@/SystemFolder/Finder/FinderShellFolders";
import {
	CLASSICY_EXPLORER_STATUS_ZONE,
	classicyExplorerStatusObjects,
} from "@/SystemFolder/Finder/FinderStatusBar";
import { useClassicyContextualMenu } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuContext.internal";
import type { ArrowDirection } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopKeyNav";
import {
	CLASSICY_FILE_BROWSER_TYPEAHEAD_MS,
	type ClassicyFileBrowserIconSelection,
	classicyIconClickSelection,
	classicyIconInDirection,
	classicyIconTypeahead,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserIconSelection";
import {
	cleanupIcon,
	readClassicyDesktopIconMetrics,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import { ClassicyIcon } from "@/SystemFolder/SystemResources/Icon/ClassicyIcon";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** Props for `FinderShellFolderWindow`. */
export type FinderShellFolderWindowProps = {
	/** Finder's app id. */
	appId: string;
	/** Which shell folder: My Computer or Control Panel. */
	folder: ClassicyFinderShellFolder;
	/** Its title: the package's name for the startup disk, or "Control Panel". */
	title: string;
	/** Its title bar's icon. */
	icon: string;
	/** What it lists, in order (`classicyMyComputerItems`, `classicyControlPanelFolderItems`). */
	items: ClassicyFinderShellFolderItem[];
	/** Its place in the cascade of Finder's windows. */
	idx: number;
	/** Opens an item (a drive's window, Control Panel, a control panel). */
	openItem: (item: ClassicyFinderShellFolderItem) => void;
	/** An item's contextual menu. */
	itemContextMenu: (item: ClassicyFinderShellFolderItem) => ClassicyMenuItem[];
	/** Closes the window (File ▸ Close). */
	close: () => void;
	/** The close box closed the window: forget the folder. */
	onClosed: () => void;
	/** Explorer's status bar in place of the header (`finder.commands` "windows"). */
	windowsCommands: boolean;
	/** The window bar's Help menu's items after its own (Finder's About). */
	helpItems: ClassicyMenuItem[];
};

/**
 * My Computer's or Control Panel's window (Windows 98 SE's shell folders,
 * `FinderShellFolders.ts`): its items as large icons laid out on the icon
 * view's lattice (`cleanupIcon`), in the folder's order (no item moves: a
 * shell folder keeps no places), with Explorer's status bar. A click selects
 * an icon (modified clicks as the file browser's icon view takes them under
 * `layout.fileBrowser.keys`), the arrows go to the nearest icon, typing
 * selects by name, a double-click or Enter opens one, and button 2 opens its
 * menu. Windows 98 SE drew these windows in Web View by default; Classicy has
 * none, so they show Windows' classic style, Large Icons. Internal.
 */
export const FinderShellFolderWindow: FunctionComponent<
	FinderShellFolderWindowProps
> = ({
	appId,
	folder,
	title,
	icon,
	items,
	idx,
	openItem,
	itemContextMenu,
	close,
	onClosed,
	windowsCommands,
	helpItems,
}) => {
	const windowId = classicyFinderShellFolderWindowId(folder);
	const layout = useClassicyAppearanceLayout();
	const keys = layout.fileBrowser?.keys === "windows" ? "windows" : "mac";
	const ak = useClassicyBundledAccessKeys();
	const shortcut = useClassicyMenuItemShortcuts();
	const { showContextMenu } = useClassicyContextualMenu();
	const overrides = useClassicyAppIdentityOverrides();
	const activeTheme = useAppManager(
		(s) => s.System.Manager.Appearance.activeTheme,
	);
	const holderRef = useRef<HTMLDivElement>(null);
	const [selection, setSelection] = useState<ClassicyFileBrowserIconSelection>({
		selected: [],
	});
	const [places, setPlaces] = useState<[number, number][]>([]);
	const typeaheadRef = useRef<{ buffer: string; at: number }>({
		buffer: "",
		at: 0,
	});

	const itemsKey = items.map((item) => item.id).join("\u0000");
	// The items' places: the icon view's cells, measured against the window.
	// biome-ignore lint/correctness/useExhaustiveDependencies: itemsKey stands for the items; the theme is the trigger for the icon metrics read from the desktop
	useLayoutEffect(() => {
		const holder = holderRef.current;
		if (!holder) return;
		const rect = holder.getBoundingClientRect();
		const metrics = readClassicyDesktopIconMetrics(activeTheme);
		setPlaces(
			items.map((_, i) =>
				cleanupIcon(
					activeTheme,
					i,
					items.length,
					[rect.width, rect.height],
					undefined,
					metrics,
				),
			),
		);
	}, [itemsKey, activeTheme]);

	// An item no longer listed leaves the selection.
	const listed = new Set(items.map((item) => item.id));
	const selected = selection.selected.filter((id) => listed.has(id));
	const order = items.map((item) => item.id);
	const iconPlaces = items.map((item, i) => ({
		path: item.id,
		name: item.name,
		location: places[i] ?? [0, 0],
	}));

	const focusItem = (id: string) => {
		const index = order.indexOf(id);
		const el =
			holderRef.current?.querySelectorAll<HTMLElement>(".classicyIcon")[index];
		el?.focus({ preventScroll: true });
	};
	const select = (id: string) => {
		setSelection({ selected: [id], anchor: id });
		focusItem(id);
	};
	const openSelection = () => {
		for (const item of items) if (selected.includes(item.id)) openItem(item);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.defaultPrevented || order.length === 0) return;
		const modified = e.metaKey || e.ctrlKey || e.altKey;
		const from = selection.anchor ?? selected[0];
		if (ARROWS.has(e.key) && !modified) {
			e.preventDefault();
			const next = from
				? classicyIconInDirection(iconPlaces, from, e.key as ArrowDirection)
				: order[0];
			if (next) select(next);
			return;
		}
		if (
			keys === "windows" &&
			!modified &&
			(e.key === "Home" || e.key === "End")
		) {
			e.preventDefault();
			select(e.key === "Home" ? order[0] : order[order.length - 1]);
			return;
		}
		if (e.key.length === 1 && e.key !== " " && !modified) {
			const now = Date.now();
			const pending = typeaheadRef.current;
			const buffer =
				now - pending.at < CLASSICY_FILE_BROWSER_TYPEAHEAD_MS
					? pending.buffer + e.key
					: e.key;
			typeaheadRef.current = { buffer, at: now };
			const next = classicyIconTypeahead(keys, iconPlaces, buffer, from);
			if (next) {
				e.preventDefault();
				select(next);
			}
		}
	};

	const onMouseDown = (e: MouseEvent<HTMLDivElement>) => {
		// A press on the white space clears the selection.
		if (e.target === e.currentTarget && e.button === 0) {
			setSelection({ selected: [] });
		}
	};

	const onContextMenu = (e: MouseEvent<HTMLDivElement>) => {
		if (e.defaultPrevented) return;
		const iconEl = (e.target as HTMLElement).closest(".classicyIcon");
		if (!iconEl || !holderRef.current?.contains(iconEl)) return;
		const index = Array.from(
			holderRef.current.querySelectorAll(".classicyIcon"),
		).indexOf(iconEl);
		const item = items[index];
		if (!item) return;
		e.preventDefault();
		e.stopPropagation();
		if (!selected.includes(item.id))
			setSelection({ selected: [item.id], anchor: item.id });
		const menu = itemContextMenu(item);
		if (menu.length > 0) showContextMenu(menu, [e.clientX, e.clientY]);
	};

	// Explorer's status bar: the objects, then (a lone control panel
	// selected) its description, as Control Panel's status bar shows it, and
	// the zone.
	const lone =
		selected.length === 1
			? items.find((item) => item.id === selected[0])
			: undefined;
	const loneDescription =
		lone?.kind === "controlPanel" && lone.appId
			? classicyAppIdentityFrom(overrides, lone.appId, {
					name: lone.name,
					icon: lone.icon,
					description: getAppManifest(lone.appId)?.description,
				}).description
			: undefined;
	const objects =
		loneDescription ??
		classicyExplorerStatusObjects(items.length, 0, selected.length);
	const header = windowsCommands ? (
		<>
			<span className="classicyWindowStatusPart">{objects}</span>
			<span className="classicyWindowStatusPart" />
			<span className="classicyWindowStatusPart">
				{CLASSICY_EXPLORER_STATUS_ZONE}
			</span>
		</>
	) : (
		<span>{`${items.length} item${items.length === 1 ? "" : "s"}`}</span>
	);

	const appMenu: ClassicyMenuItem[] = [
		{
			id: `${appId}_${windowId}_file`,
			title: "File",
			accessKey: ak("f"),
			menuChildren: [
				{
					id: `${appId}_${windowId}_file_open`,
					title: "Open",
					...(ak("o") !== undefined ? { accessKey: ak("o") } : {}),
					keyboardShortcut: shortcut("finder_file_open", "⌘O"),
					disabled: selected.length === 0,
					onClickFunc: openSelection,
				},
				{ id: "spacer" },
				{
					id: `${appId}_${windowId}_file_close`,
					title: "Close",
					...(ak("c") !== undefined ? { accessKey: ak("c") } : {}),
					onClickFunc: close,
				},
			],
		},
		{
			id: `${appId}_${windowId}_edit`,
			title: "Edit",
			accessKey: ak("e"),
			menuChildren: [
				{
					id: `${appId}_${windowId}_edit_select_all`,
					title: "Select All",
					accessKey: ak("a"),
					keyboardShortcut: shortcut("finder_edit_select_all", "⌘A"),
					onClickFunc: () =>
						setSelection({ selected: [...order], anchor: order[0] }),
				},
			],
		},
		{
			id: `${appId}_${windowId}_view`,
			title: "View",
			accessKey: ak("v"),
			menuChildren: [
				{
					id: `${appId}_${windowId}_view_large_icons`,
					title: "Large Icons",
					...(ak("g") !== undefined ? { accessKey: ak("g") } : {}),
					checked: true,
					mark: "bullet" as const,
				},
			],
		},
		{
			id: `${appId}_${windowId}_help`,
			title: "Help",
			accessKey: ak("h"),
			menuChildren: helpItems,
		},
	];

	return (
		<ClassicyWindow
			id={windowId}
			appId={appId}
			title={title}
			icon={icon}
			defaultWindow={false}
			hidden={false}
			initialSize={[425, 300]}
			initialPosition={[50 + idx * 50, 50 + idx * 50]}
			header={header}
			headerVariant={windowsCommands ? "status" : undefined}
			onCloseFunc={onClosed}
			appMenu={appMenu}
		>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: keys bubble here from the focused icon; a press on the white space clears the selection */}
			<div
				ref={holderRef}
				className={classNames(
					"classicyFileBrowserFill",
					"classicyFinderShellFolder",
				)}
				tabIndex={-1}
				onMouseDown={onMouseDown}
				onKeyDown={onKeyDown}
				onContextMenu={onContextMenu}
			>
				{items.map((item, i) => (
					<ClassicyIcon
						key={item.id}
						appId={`${appId}.${windowId}`}
						name={item.name}
						icon={item.icon}
						holder={holderRef}
						initialPosition={places[i] ?? [0, 0]}
						style={
							places[i] ? { left: places[i][0], top: places[i][1] } : undefined
						}
						positionLocked={true}
						dropFolderPath={item.kind === "drive" ? item.path : undefined}
						selected={selected.includes(item.id)}
						onSelectClick={(e) => {
							setSelection(
								classicyIconClickSelection(keys, order, selection, item.id, e),
							);
						}}
						onClickFunc={() => openItem(item)}
					/>
				))}
			</div>
		</ClassicyWindow>
	);
};
