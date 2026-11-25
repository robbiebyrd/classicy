import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearance } from "@/Appearance/useClassicyAppearance";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppManifest } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import { useClassicySelectedIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicySelectedIconImage.internal";
import { withoutZIndex } from "@/SystemFolder/SystemResources/Utils/withoutZIndex.internal";
import "@/SystemFolder/SystemResources/BalloonHelp/ClassicyBalloonHelp.scss";
import {
	type ClassicyIconBalloonHelp,
	useClassicyBalloonHelp,
} from "@/SystemFolder/SystemResources/BalloonHelp/useClassicyBalloonHelp";
import { useClassicyContextualMenu } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";
import {
	isClassicyContextualPress,
	isClassicyControlPress,
	openClassicyControlPressContextMenu,
} from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualPress.internal";
import {
	classicyContainingBlockOrigin,
	holdClassicyDesktopIconLocation,
	useClassicyDesktopResizeEpoch,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { defaultBalloonForKind } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconBalloons";
import { takeClassicyDesktopIconKeyboardSelection } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconKeyboardSelection.internal";
import { isAliasKind } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconKinds";
import {
	CLASSICY_DROP_FOLDER_ATTRIBUTE,
	type ClassicyFileDropDestination,
	startClassicyFileDrag,
} from "@/SystemFolder/SystemResources/File/ClassicyFileDrag";
import {
	classicyFileDragAppearanceCallbacks,
	useClassicyFileDragEndOnUnmount,
} from "@/SystemFolder/SystemResources/File/ClassicyFileDragAppearance.internal";
import type { ClassicyFileDragOutlinePart } from "@/SystemFolder/SystemResources/File/ClassicyFileDragOutline";
import { APP_SHORTCUT_ICON_KIND } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemApplications";
import { useClassicyPointerStreamLost } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

import "./ClassicyDesktopIcon.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	type MouseEvent,
	memo,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { withClassicyLaunchZoom } from "@/SystemFolder/SystemResources/Window/ClassicyLaunchZoom";
import {
	type ClassicyZoomOrigin,
	classicyZoomOriginOf,
	noteClassicyWindowZoomSource,
} from "@/SystemFolder/SystemResources/Window/ClassicyZoomRects";

interface ClassicyDesktopIconProps {
	/**
	 * Id of the app (or other target) the icon stands for. Keys the icon's
	 * store record (position, selection) and forms the DOM id
	 * `${appId}.shortcut`.
	 */
	appId: string;
	/**
	 * App name, used as the label when `label` is unset and as the image alt
	 * text; for an `app_shortcut`, an Appearance Package's `apps` override is
	 * shown instead. The open action and analytics always carry this name.
	 */
	appName: string;
	/**
	 * Icon image (URL or data URI); for an `app_shortcut`, an Appearance
	 * Package's `apps` override is shown instead.
	 */
	icon: string;
	/** Text under the icon. Defaults to the displayed app name. */
	label?: string;
	/**
	 * Icon kind: `drive`, `directory`, `app_shortcut`, `shortcut`, `trash`,
	 * `file` or `icon` (also the desktop's sort order). `app_shortcut` and
	 * `shortcut` draw the alias arrow and an italic label; `trash` and `drive`
	 * get stock balloon help. Defaults to `"icon"`, the same default
	 * `ClassicyDesktopIconAdd` gives a record without one.
	 */
	kind?: string;
	/** Called when the icon is opened (double-click, or Enter/Space when focused). */
	onClickFunc?: () => void;
	/**
	 * Action type dispatched when the icon is opened, with `eventData` spread
	 * in. Dispatched only when `eventData` is also set.
	 */
	event?: string;
	/** Fields spread into the `event` action. */
	eventData?: Record<string, unknown>;
	/**
	 * Skip the default open (`ClassicyDesktopIconOpen`, which opens the app)
	 * so only `onClickFunc` and `event` run — e.g. a web shortcut that
	 * dispatches `ClassicyDesktopOpenUrl`. Defaults to `false`.
	 */
	noLaunch?: boolean;
	/**
	 * Right-click menu for this icon. Right-clicking selects the icon first;
	 * with no menu it shows nothing.
	 */
	contextMenu?: ClassicyMenuItem[];
	/**
	 * Balloon help, `{ title?, content, position?, delay? }`, titled with the
	 * label (or the displayed app name) when it has no title. When omitted, an
	 * `app_shortcut` shows its app's description (an Appearance Package's
	 * `apps` override, else the registered manifest's), `trash` and `drive`
	 * icons use stock copy titled with the label, and other kinds show no
	 * balloon. (`ClassicyApp` fills this from its `desktopIconBalloonHelp`.)
	 */
	balloonHelp?: ClassicyIconBalloonHelp;
	/**
	 * The file system path the icon stands for (a drive, the Trash, or an item
	 * in the Desktop Folder). A drive, `trash` or `directory` icon with a path
	 * is a drop target for Finder drags. Any other kind is itself dragged as a
	 * file: its dotted outline can be let go on the desktop (the icon moves
	 * there) or on a folder (`onMoveFilePaths`).
	 */
	filePath?: string;
	/**
	 * Move file-backed desktop icons' items into a folder. Called with the
	 * paths of every selected file-backed icon when the outline is let go on a
	 * folder, a drive or a Finder window. `ClassicyDesktop` supplies it.
	 */
	onMoveFilePaths?: (
		paths: string[],
		destination: ClassicyFileDropDestination,
	) => void;
	/**
	 * Open a file-backed icon's item (a folder in Finder, a file in its app).
	 * Called with `filePath` when a non-drive file-backed icon is opened, in
	 * addition to `onClickFunc`/`event`, and the icon's zoom origin (its
	 * image's box and desktop, `classicyZoomOriginOf`). `ClassicyDesktop`
	 * supplies it.
	 */
	onOpenFilePath?: (path: string, origin?: ClassicyZoomOrigin) => void;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/**
	 * Inline style, merged onto the root element after the component's own, so
	 * its keys win. A `left`/`top` here overrides the icon's stored desktop
	 * location, so the icon no longer follows a drag.
	 * Stacking belongs to the icon states (ClassicyDesktopIcon.scss: 10, dragging 500), so a
	 * `zIndex` here is dropped.
	 */
	style?: CSSProperties;
}

/** File-backed icons drag as files; drives and the Trash only take drops. */
const draggedAsFile = (kind: string, filePath: string | undefined) =>
	filePath !== undefined && kind !== "drive" && kind !== "trash";

/**
 * A Mac OS 8 desktop icon: image plus label, positioned on the desktop. Click
 * selects it, drag moves it (dragging a selected icon moves the whole
 * selection), and double-click — or Enter/Space when focused — opens it. The
 * icon of an open app, or of a folder with an open Finder window, draws in the
 * shaded "open" state.
 *
 * Icons whose `kind` is `app_shortcut` or `shortcut` — every icon `ClassicyApp`
 * registers — render the alias arrow over the bottom-left corner and an
 * italic label (`isAliasKind`); system kinds get neither. Swap the arrow art by
 * registering your own `aliasBadge` with
 * `registerClassicySystemArt("<package>", { aliasBadge })`
 * (read at render time, so a later registration takes effect).
 *
 * You rarely render this directly: `ClassicyDesktop` draws one for each record
 * in `System.Manager.Desktop.icons`, which `ClassicyApp` and the
 * `ClassicyDesktopIconAdd` action populate. Reads selection, position and
 * open state from the store, so it must render inside a desktop.
 *
 * ```ts
 * dispatch({
 *   type: "ClassicyDesktopIconAdd",
 *   app: { id: "example_site", name: "Example", icon },
 *   kind: "shortcut",
 *   noLaunch: true,
 *   event: "ClassicyDesktopOpenUrl",
 *   eventData: { url: "https://example.com/", disposition: "classicy" },
 * });
 * ```
 */
export const ClassicyDesktopIcon: FunctionalComponent<ClassicyDesktopIconProps> =
	memo(
		({
			appId,
			appName,
			icon,
			label,
			kind = "icon",
			onClickFunc,
			event,
			eventData,
			noLaunch = false,
			contextMenu,
			balloonHelp,
			filePath,
			onMoveFilePaths,
			onOpenFilePath,
			className,
			style,
		}) => {
			const aliasBadge = useClassicyAsset("systemArt", "aliasBadge") ?? "";
			// The icon draws at the theme's desktop icon size: a theme that sets
			// it to the small-icon size or less draws the leaf's small image.
			const desktopIconSize = useAppManager(
				(s) => s.System?.Manager?.Appearance?.activeTheme?.desktop?.iconSize,
			);
			// How the active package shows the app. Only an app shortcut stands
			// for its app: drives share Finder.app's id, and other kinds name
			// their own target.
			const isAppShortcut = kind === APP_SHORTCUT_ICON_KIND;
			const identity = useClassicyAppIdentity(
				isAppShortcut ? appId : undefined,
				{
					name: appName,
					icon,
					description: isAppShortcut
						? getAppManifest(appId)?.description
						: undefined,
				},
			);
			const [clickPosition, setClickPosition] = useState<[number, number]>([
				0, 0,
			]);
			const [dragging, setDragging] = useState<boolean>(false);
			const didDragRef = useRef(false);
			// Whether the current press became a Finder (file) drag: the click
			// ending it over the icon is no click, so a selection dragged
			// together stays selected (Mac OS 8.1). Cleared at each press.
			const fileDraggedRef = useRef(false);

			const isSelected = useAppManager(
				(s) => s.System.Manager.Desktop.selectedIcons?.includes(appId) ?? false,
			);
			// Selected, the image the active package draws for it selected, as
			// ClassicyIcon does (`registerClassicySelectedIconImages`).
			const {
				image: iconImage,
				plain: iconUrl,
				drawsSelectedImage,
			} = useClassicySelectedIconImage(
				identity.icon,
				desktopIconSize ?? Number.POSITIVE_INFINITY,
				isSelected,
			);
			// A click on a selected icon still changes the selection when it
			// collapses a multiple selection down to this icon.
			const isMultipleSelection = useAppManager(
				(s) => (s.System.Manager.Desktop.selectedIcons?.length ?? 0) > 1,
			);
			const iconLocation = useAppManager((s) => {
				const icon = s.System.Manager.Desktop.icons.find(
					(i) => i.appId === appId,
				);
				return icon?.location ?? null;
			});
			const isOpen = useAppManager(
				(s) => !!s.System.Manager.Applications.apps[appId]?.open,
			);
			// Only Finder folder icons — drives, and folders in the Desktop
			// Folder — care about a window: true while the Finder window for this
			// icon's folder path is registered and not closed.
			const finderFolderPath = appId.startsWith("Finder.app")
				? eventData?.path
				: kind === "directory"
					? filePath
					: undefined;
			const finderPathWindowOpen = useAppManager((s) => {
				if (finderFolderPath === undefined) return false;
				const path = finderFolderPath;
				const w = getAppWindow(
					s.System.Manager.Applications.apps["Finder.app"],
					typeof path === "string" ? path : undefined,
				);
				return w !== undefined && !w.closed;
			});
			const desktopEventDispatch = useAppManagerDispatch();
			const { showContextMenu } = useClassicyContextualMenu();

			const iconRef = useRef<HTMLDivElement>(null);
			// The press that selects an icon reports it; the click ending that
			// press must not report it again.
			const selectedOnPressRef = useRef(false);
			// Set when a press or click on the icon has reported the selection
			// change it makes, so the selection effect below does not report it
			// again.
			const selectReportedRef = useRef(false);
			// One dragEnd per dragStart: mouseup also ends presses that never dragged.
			const dragEmittedRef = useRef(false);
			// A file drag in progress ends (canceled) before the icon unmounts.
			const endFileDragOnUnmount = useClassicyFileDragEndOnUnmount();

			// Stock copy, the app's description and the title are resolved here,
			// not stored on the icon record, so revised text ships with the
			// library rather than staying frozen in localStorage, and they follow
			// the active package.
			// The text under the icon, which also titles its balloon: an empty
			// label falls back to the name too. (Only an app shortcut's name can
			// differ from `appName`, and only kinds that are not one get stock
			// copy.)
			const shownName = label || identity.name;
			const effectiveBalloonHelp = balloonHelp
				? { ...balloonHelp, title: balloonHelp.title ?? shownName }
				: identity.description
					? { title: shownName, content: identity.description }
					: defaultBalloonForKind(kind, shownName);
			const { handlers: balloonHandlers, balloon } = useClassicyBalloonHelp(
				iconRef,
				effectiveBalloonHelp,
			);

			const id = `${appId}.shortcut`;
			const { track } = useClassicyAnalytics();
			const analyticsArgs = { appId, appName, icon, label, kind };

			const clickFocus = (e: MouseEvent<HTMLDivElement>) => {
				e.stopPropagation();
				// The click ending a drag is no click; a keyboard's or a
				// script's (`detail` 0) never is a drag's.
				if ((didDragRef.current || fileDraggedRef.current) && e.detail > 0) {
					didDragRef.current = false;
					fileDraggedRef.current = false;
					selectedOnPressRef.current = false;
					return;
				}
				// Only when selection actually changes, so "focus" means the icon
				// BECAME selected rather than "an icon was clicked". The dispatch
				// below stays unconditional -- clicking an already-selected icon
				// still collapses a multi-icon selection down to this one.
				if (!isSelected) {
					track("focus", { type: "ClassicyDesktopIcon", ...analyticsArgs });
				}
				// "select" reports a change of selection: this icon becoming
				// selected, or a multiple selection collapsing to it -- never a
				// click on the icon that already is the selection.
				const selectionChanges = !isSelected || isMultipleSelection;
				desktopEventDispatch({
					type: "ClassicyDesktopIconFocus",
					iconId: appId,
				});
				if (selectedOnPressRef.current) selectedOnPressRef.current = false;
				else if (selectionChanges) {
					selectReportedRef.current = true;
					appearance.emit("select", withClassicyAppearanceInput());
				}
				// Take keyboard focus from whatever window had it, so Delete and
				// the arrow keys act on the desktop's selection.
				iconRef.current?.focus({ preventScroll: true });
			};

			const changeIcon = (e: MouseEvent<HTMLDivElement>) => {
				if (dragging) {
					didDragRef.current = true;
					desktopEventDispatch({
						type: "ClassicyDesktopIconMove",
						app: {
							id: appId,
						},
						location: [
							e.clientX - clickPosition[0],
							e.clientY - clickPosition[1],
						],
					});
				}
			};

			const launchIcon = () => {
				// A double-click or Enter/Space.
				appearance.emit("open", withClassicyAppearanceInput());
				// Zoom rectangles (ClassicyZoomRects.ts): a Finder folder's
				// window not open yet zooms out of this icon when it opens.
				const origin = classicyZoomOriginOf(iconRef.current);
				if (typeof finderFolderPath === "string" && !finderPathWindowOpen) {
					noteClassicyWindowZoomSource("Finder.app", finderFolderPath, origin);
				}
				if (onClickFunc) {
					onClickFunc();
				}
				if (filePath !== undefined && draggedAsFile(kind, filePath)) {
					if (origin) onOpenFilePath?.(filePath, origin);
					else onOpenFilePath?.(filePath);
				}
				if (event && eventData) {
					desktopEventDispatch({
						type: event,
						...eventData,
					});
				}
				track("open", { type: "ClassicyDesktopIcon", ...analyticsArgs });
				if (!noLaunch) {
					// An application this starts zooms out of its icon.
					withClassicyLaunchZoom(origin, () =>
						desktopEventDispatch({
							type: "ClassicyDesktopIconOpen",
							iconId: id,
							app: {
								id: appId,
								name: appName,
								icon: icon,
							},
						}),
					);
				}
			};

			// Drawn where it is stored while any of it shows on the desktop; an
			// icon the desktop shrank away from is drawn back inside it
			// (`holdClassicyDesktopIconLocation`), measured once it is laid out
			// and again when the desktop resizes, never once a drag has moved
			// it. A press alone is no move: the icon stays drawn where it is
			// held, under the pointer, until the first move puts it at the
			// place the pointer takes it to (the press is measured from the
			// held box, so that place is under the pointer too).
			const desktopEpoch = useClassicyDesktopResizeEpoch(iconRef);
			const [laidOut, setLaidOut] = useState(false);
			useLayoutEffect(() => setLaidOut(true), []);
			// biome-ignore lint/correctness/useExhaustiveDependencies: desktopEpoch and laidOut are triggers: the desktop's box and the icon's are read when either changes
			const thisLocation = useMemo(() => {
				if (!iconLocation) return [0, 0];
				const [x, y] =
					dragging && didDragRef.current
						? iconLocation
						: holdClassicyDesktopIconLocation(
								[iconLocation[0], iconLocation[1]],
								iconRef.current,
							);
				return [y, x];
			}, [iconLocation, dragging, desktopEpoch, laidOut]);

			const isLaunched = () => {
				// Check if a Finder window is open
				if (finderFolderPath !== undefined) {
					return finderPathWindowOpen;
				}
				return isOpen;
			};

			const appearance = useClassicyAppearance(
				"DesktopIcon",
				{ selected: isSelected, open: isLaunched(), dragging },
				iconRef,
			);

			// Selection the desktop makes from the keyboard (its arrow keys and
			// type-ahead; ruling I-R14) reaches the icon only as store state, so
			// the icon reports it here, after the commit, when it became
			// selected or a multiple selection collapsed to it. The desktop
			// marks the id it selects (ClassicyDesktopIconKeyboardSelection),
			// and only a marked change is reported: a selection rectangle or a
			// selection set in code carries no mark, whatever key was pressed
			// last. A press or click on the icon has already reported its own
			// change (selectReportedRef).
			const selectionRef = useRef({ isSelected, isMultipleSelection });
			const emitAppearance = appearance.emit;
			useEffect(() => {
				const previous = selectionRef.current;
				selectionRef.current = { isSelected, isMultipleSelection };
				const reported = selectReportedRef.current;
				selectReportedRef.current = false;
				// Deselected mid-press (an arrow key while the mouse is down):
				// the click ending the press re-selects the icon, a new change
				// it must report.
				if (previous.isSelected && !isSelected)
					selectedOnPressRef.current = false;
				const becameSelection =
					isSelected &&
					(!previous.isSelected ||
						(previous.isMultipleSelection && !isMultipleSelection));
				if (!becameSelection) return;
				const fromKeyboard = takeClassicyDesktopIconKeyboardSelection(appId);
				if (fromKeyboard && !reported)
					emitAppearance("select", { input: "keyboard" });
			}, [appId, isSelected, isMultipleSelection, emitAppearance]);

			// `lost`: ended by the pointer stream being lost, not by a release.
			const stopChangeIcon = (lost: boolean) => {
				// Bound to onMouseUp, so this runs on every release on the icon.
				// Report only a drag that actually happened. didDragRef -- not
				// the `dragging` state -- is the signal: setDragging(true) runs
				// in startDrag on mousedown, so `dragging` is already true for a
				// plain click, while didDragRef is set in changeIcon only once
				// the pointer moved while held down.
				if (didDragRef.current) {
					track("halt", { type: "ClassicyDesktopIcon", ...analyticsArgs });
				}
				setDragging(false);
				setClickPosition([0, 0]);
				if (dragEmittedRef.current) {
					dragEmittedRef.current = false;
					appearance.emit("dragEnd", { lost });
				}
			};

			// The pointer stream lost mid-drag (the window blurred, a
			// pointercancel, the page hidden): the icon stays where it was
			// dragged, as if released there, instead of following the pointer
			// back with no button held.
			useClassicyPointerStreamLost(dragging, () => stopChangeIcon(true));

			const startDrag = (e: MouseEvent<HTMLDivElement>) => {
				if (iconRef.current == null) {
					return;
				}

				track("move", { type: "ClassicyDesktopIcon", ...analyticsArgs });
				didDragRef.current = false;
				fileDraggedRef.current = false;

				// If icon is not already selected, select just this one for the drag
				selectedOnPressRef.current = !isSelected;
				if (!isSelected) {
					desktopEventDispatch({
						type: "ClassicyDesktopIconFocus",
						iconId: appId,
					});
					selectReportedRef.current = true;
					appearance.emit("select", withClassicyAppearanceInput());
				}

				// The contextual-menu click (a Control-press or a right-press,
				// HIGOS8 p.93): selected as above, never dragged, and the menu
				// (`ClassicyContextualPress.internal.ts`; Mac OS 8.1).
				if (isClassicyContextualPress(e)) {
					if (isClassicyControlPress(e))
						openClassicyControlPressContextMenu(e.nativeEvent);
					return;
				}

				if (draggedAsFile(kind, filePath)) {
					if (e.button === 0) startFileDrag(e);
					return;
				}

				// The pressed point's place in the icon, plus the corner the
				// icon's location counts from (the desktop's, which is the
				// viewport's for a full-page desktop only), so the pointer less
				// this is the icon's location.
				const rect = iconRef.current.getBoundingClientRect();
				const [originX, originY] = classicyContainingBlockOrigin(
					iconRef.current,
				);
				setClickPosition([
					e.clientX - rect.left + originX,
					e.clientY - rect.top + originY,
				]);

				setDragging(true);
				dragEmittedRef.current = true;
				appearance.emit("dragStart");
			};

			// A file-backed icon drags as Finder items do: a dotted outline of every
			// selected icon follows the pointer, and the icons stay put until it is
			// let go — on the desktop they move there, on a folder their items move
			// into it.
			const startFileDrag = (e: MouseEvent<HTMLDivElement>) => {
				const desktop = useAppManager.getState().System.Manager.Desktop;
				const selected = new Set(desktop.selectedIcons ?? []);
				selected.add(appId);
				const dragged = desktop.icons.filter(
					(i) =>
						selected.has(i.appId) &&
						(i.appId === appId || draggedAsFile(i.kind, i.filePath)),
				);
				const parts: ClassicyFileDragOutlinePart[] = dragged.flatMap((i) => {
					const el =
						i.appId === appId
							? iconRef.current
							: document.getElementById(`${i.appId}.shortcut`);
					return el
						? [
								{
									image: el.querySelector<HTMLImageElement>(
										".classicyDesktopIconMask img",
									),
									label: el.querySelector("p"),
								},
							]
						: [];
				});
				const start: [number, number] = [e.clientX, e.clientY];
				const dragCallbacks = classicyFileDragAppearanceCallbacks(
					appearance.emit,
				);
				const abandon = startClassicyFileDrag({
					start: { clientX: start[0], clientY: start[1] },
					parts,
					source: iconRef.current,
					// The outline drags, not the icon: `dragging` stays off.
					...dragCallbacks,
					onStart: () => {
						fileDraggedRef.current = true;
						dragCallbacks.onStart();
					},
					onDrop: (target, point) => {
						if (!target) return;
						track("halt", { type: "ClassicyDesktopIcon", ...analyticsArgs });
						if (target.destination.kind === "desktop") {
							// Moving one icon moves the selection with it (see the
							// ClassicyDesktopIconMove reducer).
							const from = useAppManager
								.getState()
								.System.Manager.Desktop.icons.find((i) => i.appId === appId)
								?.location ?? [0, 0];
							desktopEventDispatch({
								type: "ClassicyDesktopIconMove",
								app: { id: appId },
								location: [
									from[0] + point[0] - start[0],
									from[1] + point[1] - start[1],
								],
							});
							return;
						}
						const paths = dragged.flatMap((i) =>
							i.filePath !== undefined && draggedAsFile(i.kind, i.filePath)
								? [i.filePath]
								: [],
						);
						onMoveFilePaths?.(paths, target.destination);
					},
				});
				endFileDragOnUnmount(abandon);
			};

			const isAlias = isAliasKind(kind);

			return (
				// biome-ignore lint/a11y/useSemanticElements: desktop icon is a draggable div with ref and complex mouse handling incompatible with <button>
				<div
					{...appearance.attrs}
					role="button"
					tabIndex={0}
					ref={iconRef}
					id={`${id}`}
					onMouseDown={startDrag}
					onMouseMove={changeIcon}
					onMouseUp={() => stopChangeIcon(false)}
					onDoubleClick={launchIcon}
					draggable={false}
					{...(filePath !== undefined &&
					(kind === "drive" || kind === "directory" || kind === "trash")
						? { [CLASSICY_DROP_FOLDER_ATTRIBUTE]: filePath }
						: {})}
					onClick={clickFocus}
					onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							launchIcon();
						}
					}}
					onContextMenu={(e: MouseEvent<HTMLDivElement>) => {
						if (e.defaultPrevented) return;
						e.preventDefault();
						// Selects an unselected icon alone; a selection the icon is
						// in is kept, as Mac OS 8.1's contextual click keeps it.
						// Either way the event stops here.
						if (isSelected) {
							e.stopPropagation();
							iconRef.current?.focus({ preventScroll: true });
						} else clickFocus(e);
						if (contextMenu && contextMenu.length > 0) {
							showContextMenu(contextMenu, [e.clientX, e.clientY]);
						}
					}}
					className={classNames(
						"classicyDesktopIcon",
						appearance.className,
						isAlias ? "classicyDesktopIconAlias" : "",
						className,
					)}
					style={{
						// Package style first: the icon's location is its own (a
						// package never moves it), and only a consumer's wins over it.
						...withoutZIndex(appearance.style),
						top: thisLocation[0],
						left: thisLocation[1],
						...withoutZIndex(style),
					}}
					{...balloonHandlers}
				>
					<div className={"classicyDesktopIconImage"}>
						<div
							className={classNames(
								"classicyDesktopIconMaskOuter",
								drawsSelectedImage && "classicyDesktopIconSelectedImage",
							)}
							style={
								{
									"--classicy-icon-mask": `url("${iconUrl}")`,
								} as CSSProperties
							}
						>
							<div className={"classicyDesktopIconMask"}>
								{/* Not natively draggable: Firefox would start an HTML
								    drag of the image and stop the icon's mousemoves. */}
								<img src={iconImage} alt={identity.name} draggable={false} />
							</div>
						</div>
						{isAlias && (
							<div
								className={
									"classicyDesktopIconMaskOuter classicyDesktopIconAliasBadge"
								}
								style={
									{
										"--classicy-icon-mask": `url("${aliasBadge}")`,
									} as CSSProperties
								}
							>
								<div className={"classicyDesktopIconMask"}>
									<img
										src={aliasBadge}
										alt=""
										aria-hidden="true"
										draggable={false}
									/>
								</div>
							</div>
						)}
					</div>
					<p>{shownName}</p>
					{balloon}
				</div>
			);
		},
	);

ClassicyDesktopIcon.displayName = "ClassicyDesktopIcon";
