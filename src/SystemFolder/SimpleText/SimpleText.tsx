import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { SIMPLE_TEXT_APP_ID } from "@/SystemFolder/SimpleText/SimpleTextManifest";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyEditMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	registerClassicyAppQuitGuard,
	requestClassicyAppQuit,
} from "@/SystemFolder/SystemResources/App/ClassicyAppQuit";
import { quitMenuItemHelper } from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { useClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import type {
	ClassicyFileOpenSelection,
	ClassicyFileSaveFormat,
	ClassicyFileSaveResult,
} from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialog";
import { desktopVolume } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogVolume";
import { ClassicyFileOpenDialog } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileOpenDialog";
import { ClassicyFileSaveDialog } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileSaveDialog";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { ClassicyRichTextEditor } from "@/SystemFolder/SystemResources/RichTextEditor/ClassicyRichTextEditor";
import { useClassicyFitsScrollBars } from "@/SystemFolder/SystemResources/ScrollArea/useClassicyFitsScrollBars";
import { ClassicyTextEditor } from "@/SystemFolder/SystemResources/TextEditor/ClassicyTextEditor";
import {
	ClassicyWindow,
	type ClassicyWindowSizeDimension,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { useClassicyWindowViewState } from "@/SystemFolder/SystemResources/Window/ClassicyWindowViewState.internal";

const appName = "SimpleText";
const appId = SIMPLE_TEXT_APP_ID;
// SimpleText registers no reducer, so these reach the kernel's generic
// OpenFile/CloseFile handler. Literals, never built from the app's name.
const OPEN_FILE = "ClassicyAppSimpleTextOpenFile";
const CLOSE_FILE = "ClassicyAppSimpleTextCloseFile";
// A document window's standard state: the whole desktop (ClassicyWindow's
// `idealSize`), as Mac OS 8.5's SimpleText zooms.
const SIMPLE_TEXT_ZOOM_SIZE: [
	ClassicyWindowSizeDimension,
	ClassicyWindowSizeDimension,
] = ["100%", "100%"];
// SimpleText edits plain text and styled (Markdown) text; the two map to the
// same underlying string, distinguished only by which editor renders it.
type SimpleTextFileType =
	| ClassicyFileSystemEntryFileType.TextFile
	| ClassicyFileSystemEntryFileType.Markdown;

// A document that has never been written to disk. It lives only in component
// state until the user saves it, at which point it becomes a path-backed doc.
type UntitledDoc = {
	id: string;
	content: string;
	type: SimpleTextFileType;
	/** Typed in: closing or quitting asks to save it first. */
	unsaved?: boolean;
};

// Identifies the document a Save / Save As… dialog is acting on.
type SaveTarget =
	| { kind: "untitled"; id: string }
	| { kind: "path"; path: string };

// The normalized view of an open document — untitled or path-backed — used to
// render its window and build its menus.
type OpenDoc = {
	key: string;
	windowId: string;
	title: string;
	content: string;
	type: SimpleTextFileType;
	target: SaveTarget;
};

const isSimpleTextType = (value: unknown): value is SimpleTextFileType =>
	value === ClassicyFileSystemEntryFileType.TextFile ||
	value === ClassicyFileSystemEntryFileType.Markdown;

const sameTarget = (a: SaveTarget, b: SaveTarget): boolean =>
	a.kind === "untitled" && b.kind === "untitled"
		? a.id === b.id
		: a.kind === "path" && b.kind === "path"
			? a.path === b.path
			: false;

/**
 * A document window's editor, with the window's view state put back under
 * a package's `layout.window.restoreViewState` (WIG Ch.2 "Persistence",
 * p.12): the plain-text editor's caret and scroll offsets, for a document
 * with a file (an untitled one is new each time). The Markdown editor grows
 * with its text, so its window scrolls, and the window keeps that offset.
 */
const SimpleTextDocumentEditor = ({
	doc,
	fitsScrollBars,
	onTextChange,
}: {
	doc: OpenDoc;
	fitsScrollBars: boolean;
	onTextChange: (doc: OpenDoc, text: string, normalized?: boolean) => void;
}) => {
	const viewState = useClassicyWindowViewState(appId, doc.windowId);
	const keepsView = doc.target.kind === "path";
	if (doc.type === ClassicyFileSystemEntryFileType.Markdown) {
		return (
			<ClassicyRichTextEditor
				content={doc.content}
				onChangeFunc={(markdown, normalized) =>
					onTextChange(doc, markdown, normalized)
				}
			/>
		);
	}
	return (
		<ClassicyTextEditor
			content={doc.content}
			// A document: its bars stay while the text fits when the
			// package keeps them (System 7's SimpleText).
			fitsScrollBars={fitsScrollBars}
			onChangeFunc={(e) => onTextChange(doc, e.target.value)}
			{...(keepsView
				? {
						initialCaret: viewState.initialCaret,
						onCaretSettled: viewState.onCaretSettled,
						initialScroll: viewState.initialScroll,
						onScrollSettled: viewState.onScrollSettled,
					}
				: {})}
		/>
	);
};
export const SimpleText = () => {
	const appIcon =
		useClassicyAsset("icons", "applications.simpletext.app") ?? "";
	const desktopEventDispatch = useAppManagerDispatch();
	const appState = useAppManager(
		(state) => state.System.Manager.Applications.apps[appId],
	);

	const fs = useClassicyFileSystem();

	const rawOpenFiles = appState?.data?.openFiles;
	const openFiles: string[] = Array.isArray(rawOpenFiles) ? rawOpenFiles : [];
	const openFilesKey = openFiles.join("\u0000");

	// Working copy of each path-backed document's text, seeded from disk and
	// updated on every keystroke so Save has something to write back.
	const [pathContent, setPathContent] = useState<Record<string, string>>({});
	// Live plain/styled view overrides keyed by path (the choice is also
	// persisted onto the entry via setMetadata so it survives a reload).
	const [pathTypeOverrides, setPathTypeOverrides] = useState<
		Record<string, SimpleTextFileType>
	>({});
	// Untitled (never-saved) documents.
	const [untitledDocs, setUntitledDocs] = useState<UntitledDoc[]>([]);

	// Files edited since they were opened or last saved: closing or quitting
	// asks to save them first, as an untitled document typed in does.
	const [unsavedPaths, setUnsavedPaths] = useState<Record<string, true>>({});

	const [showOpenDialog, setShowOpenDialog] = useState(false);
	const keepsFitsBars = useClassicyFitsScrollBars();
	const [saveTarget, setSaveTarget] = useState<SaveTarget | null>(null);

	const untitledCounter = useRef(0);

	const makeUntitled = useCallback((): UntitledDoc => {
		untitledCounter.current += 1;
		return {
			id: `${appId}_untitled_${untitledCounter.current}`,
			content: "",
			type: ClassicyFileSystemEntryFileType.TextFile,
		};
	}, []);

	// A newly launched SimpleText with nothing to show opens a fresh Untitled
	// window, as the Mac's does. Only on launch: closing the last window leaves
	// the app open with none, its menus kept in the bar by `noWindowMenu`.
	// Launching via a file leaves openFiles non-empty, so no stray window opens.
	const launchedRef = useRef(false);
	useEffect(() => {
		if (!appState?.open) {
			launchedRef.current = false;
			return;
		}
		if (launchedRef.current) return;
		launchedRef.current = true;
		if (openFiles.length === 0 && untitledDocs.length === 0) {
			setUntitledDocs([makeUntitled()]);
		}
	}, [appState?.open, openFiles.length, untitledDocs.length, makeUntitled]);

	// Quitting discards the untitled documents, as quitting SimpleText did: a
	// later launch by a document shows that document alone, and a plain one
	// a fresh Untitled window (found during story 0226-a6f).
	const quit = appState !== undefined && !appState.open;
	useEffect(() => {
		if (quit) setUntitledDocs([]);
	}, [quit]);

	// Keep a working-content entry for every open path, seeding new ones from the
	// file system and pruning ones that were closed. Existing entries are left
	// untouched so in-progress edits survive unrelated file-system rebuilds.
	// biome-ignore lint/correctness/useExhaustiveDependencies: openFilesKey is the stable invalidation key for the openFiles array; fs re-seeds content when the tree is rebuilt
	useEffect(() => {
		setPathContent((prev) => {
			const next: Record<string, string> = {};
			for (const path of openFiles) {
				if (path in prev) {
					next[path] = prev[path];
				} else {
					const entry = fs.resolve(path);
					next[path] = typeof entry?._data === "string" ? entry._data : "";
				}
			}
			const changed =
				Object.keys(next).length !== Object.keys(prev).length ||
				openFiles.some((p) => !(p in prev));
			return changed ? next : prev;
		});
	}, [openFilesKey, fs]);

	// A closed file's edits go with it: reopened, it is read from disk.
	// biome-ignore lint/correctness/useExhaustiveDependencies: openFilesKey is the stable invalidation key for the openFiles array
	useEffect(() => {
		setUnsavedPaths((prev) => {
			const kept = Object.keys(prev).filter((path) => openFiles.includes(path));
			return kept.length === Object.keys(prev).length
				? prev
				: Object.fromEntries(kept.map((path) => [path, true as const]));
		});
	}, [openFilesKey]);

	const setUntitledContent = useCallback((id: string, content: string) => {
		setUntitledDocs((prev) =>
			prev.map((d) => (d.id === id ? { ...d, content, unsaved: true } : d)),
		);
	}, []);

	const setPathDocContent = useCallback((path: string, content: string) => {
		setPathContent((prev) => ({ ...prev, [path]: content }));
		setUnsavedPaths((prev) => (prev[path] ? prev : { ...prev, [path]: true }));
	}, []);

	// An editor's text. `normalized`: the rich-text editor rewrote the text
	// it was given in its own form (on load), which is no edit, so the
	// document stays saved.
	const setDocText = useCallback(
		(doc: OpenDoc, text: string, normalized?: boolean) => {
			if (normalized) {
				if (doc.target.kind === "untitled") {
					const { id } = doc.target;
					setUntitledDocs((prev) =>
						prev.map((d) => (d.id === id ? { ...d, content: text } : d)),
					);
				} else {
					const { path } = doc.target;
					setPathContent((prev) => ({ ...prev, [path]: text }));
				}
				return;
			}
			if (doc.target.kind === "untitled") {
				setUntitledContent(doc.target.id, text);
			} else {
				setPathDocContent(doc.target.path, text);
			}
		},
		[setUntitledContent, setPathDocContent],
	);

	// Notepad's ways under a package that declares them: a changed document
	// asks in Notepad's message box (`document.confirmUnsavedClose`; WIG Ch.1
	// "Forgiveness", pp.2-3, Ch.5 "View Operations", p.46, "Transactions",
	// p.49), in place of Mac OS 8.1's "Save changes…" alert, and File ▸
	// Open… and Save carry CTRL+O and CTRL+S (`menu.standardShortcuts`; WIG
	// Appendix B Table B.2, p.358).
	const layout = useClassicyAppearanceLayout();
	const confirmsUnsaved = layout.document?.confirmUnsavedClose === true;
	// "Untitled - Notepad" (`document.titleAppName`; WIG Figure 6.6).
	const titleAppName = layout.document?.titleAppName === true;
	// Windows' document rules (any `layout.document` key: Windows 98's).
	const windowsDocument = confirmsUnsaved || titleAppName;
	const standardShortcuts = layout.menu?.standardShortcuts === "windows";
	// The name the message box is titled with: the app as the package shows
	// it (Notepad's MessageBox caption is the application's name).
	const shownName = useClassicyAppIdentity(appId, {
		name: appName,
		icon: appIcon,
	}).name;
	const ak = useClassicyBundledAccessKeys();
	const shortcut = useClassicyMenuItemShortcuts();

	const closeWindow = useClassicyWindowClose(appId);
	const editMenu = useClassicyEditMenu(appId);
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		appId,
		appName,
		appIcon,
	);

	// --- Document commands -------------------------------------------------

	const newFile = useCallback(() => {
		setUntitledDocs((prev) => [...prev, makeUntitled()]);
	}, [makeUntitled]);

	const openSelections = useCallback(
		(selections: ClassicyFileOpenSelection[]) => {
			setShowOpenDialog(false);
			for (const selection of selections) {
				const path = String(
					selection.entry.meta?.classicyPath ?? selection.entry.id,
				);
				desktopEventDispatch({
					type: OPEN_FILE,
					app: { id: appId },
					path,
				});
			}
		},
		[desktopEventDispatch],
	);

	// Write a path-backed document's current text straight back to its entry,
	// preserving the entry's other metadata (unlike a full writeFile) and
	// stamping Date Modified. Refuses locked documents and reports a write that
	// the file system rejects (e.g. the path no longer resolves). True when
	// the text is on disk.
	const saveExisting = useCallback(
		(path: string): boolean => {
			const entry = fs.resolve(path);
			if (entry?._readOnly || entry?._system) {
				desktopEventDispatch({
					type: "ClassicyDesktopShowErrorDialog",
					message: "This document is locked and cannot be saved.",
				});
				return false;
			}
			const wrote = fs.setMetadata(path, {
				_data: pathContent[path] ?? "",
				// Classicy's running clock, as Date Created is stamped.
				_modifiedOn: classicyFileSystemNow(),
			});
			if (!wrote) {
				desktopEventDispatch({
					type: "ClassicyDesktopShowErrorDialog",
					message:
						"This document could not be saved. It may have been moved or deleted.",
				});
				return false;
			}
			setUnsavedPaths((prev) => {
				if (!prev[path]) return prev;
				const { [path]: _saved, ...rest } = prev;
				return rest;
			});
			return true;
		},
		[fs, pathContent, desktopEventDispatch],
	);

	// Save writes straight to disk for a titled document; an untitled one has no
	// location yet, so it falls through to the Save As… dialog.
	const saveDoc = useCallback(
		(target: SaveTarget) => {
			if (target.kind === "path") {
				saveExisting(target.path);
			} else {
				setSaveTarget(target);
			}
		},
		[saveExisting],
	);

	// --- Save changes before closing (Mac OS 8.1's SimpleText) --------------
	// Closing a window, or quitting, with unsaved text asks first:
	// "Save changes to the document “…” before closing?" with Don’t Save,
	// Cancel and Save (the default), the wording and order of SimpleText's
	// alert on Mac OS 8.1, for a close and for a Quit alike. Cancel keeps the
	// document open, and stops a Quit. Save on an untitled document goes
	// through the Save dialog; cancelling that cancels the close too.
	const [saveAlert, setSaveAlert] = useState<{
		target: SaveTarget;
		title: string;
	} | null>(null);
	const saveAlertResolveRef = useRef<((proceed: boolean) => void) | null>(null);
	// The document whose Save dialog the alert's Save opened: only that save
	// answers the alert (a Save As… chosen from the menu meanwhile does not).
	const alertSaveTargetRef = useRef<SaveTarget | null>(null);
	// The document the alert is asking about.
	const saveAlertTargetRef = useRef<SaveTarget | null>(null);

	const settleSaveAlert = useCallback((proceed: boolean) => {
		const resolve = saveAlertResolveRef.current;
		saveAlertResolveRef.current = null;
		alertSaveTargetRef.current = null;
		saveAlertTargetRef.current = null;
		setSaveAlert(null);
		resolve?.(proceed);
	}, []);

	// Quit from code (a direct ClassicyAppClose) while the alert is up: the
	// documents it asks about are gone, so it is answered Cancel and removed
	// (a quit request waiting on it resolves false), and a Save dialog it
	// opened closes. Left up, it came back with the next launch, and
	// answering it quit that fresh SimpleText.
	useEffect(() => {
		if (!quit) return;
		if (saveAlertResolveRef.current) settleSaveAlert(false);
		setSaveTarget(null);
	}, [quit, settleSaveAlert]);

	const isUnsaved = useCallback(
		(target: SaveTarget): boolean =>
			target.kind === "untitled"
				? untitledDocs.some((d) => d.id === target.id && d.unsaved === true)
				: unsavedPaths[target.path] === true,
		[untitledDocs, unsavedPaths],
	);

	/** True (now, or once answered) when `doc` may close: saved, or the user said so. */
	const confirmClose = useCallback(
		(doc: {
			target: SaveTarget;
			title: string;
		}): boolean | Promise<boolean> => {
			if (!isUnsaved(doc.target)) return true;
			// One alert at a time: a second close while one is up waits on none.
			if (saveAlertResolveRef.current) return false;
			return new Promise<boolean>((resolve) => {
				saveAlertResolveRef.current = resolve;
				saveAlertTargetRef.current = doc.target;
				setSaveAlert({ target: doc.target, title: doc.title });
			});
		},
		[isUnsaved],
	);

	// Called by the save dialog after it has already written the file through
	// the volume. Make the new file visible everywhere and open it as a document
	// (unless the save answered "Save changes…?": the window then closes, or
	// the Quit goes on).
	const handleSaved = useCallback(
		(saved: ClassicyFileSaveResult) => {
			const target = saveTarget;
			setSaveTarget(null);
			const answersAlert =
				saveAlertResolveRef.current !== null &&
				target !== null &&
				alertSaveTargetRef.current !== null &&
				sameTarget(alertSaveTargetRef.current, target);
			if (answersAlert) {
				fs.flushNow();
				desktopEventDispatch({ type: "ClassicyDesktopFileSystemVersionBump" });
				if (target?.kind === "untitled") {
					setUntitledDocs((prev) =>
						prev.map((d) =>
							d.id === target.id ? { ...d, unsaved: false } : d,
						),
					);
				}
				settleSaveAlert(true);
				return;
			}

			const fullPath = [...saved.path, saved.fileName].join(fs.separator);

			// The volume's write only scheduled a debounced localStorage flush, and
			// every consumer builds its own fs seeded from localStorage. Flush now,
			// then bump fsVersion so the Finder (and other apps) rebuild and see the
			// new file — otherwise it would stay invisible until the next rebuild.
			fs.flushNow();
			desktopEventDispatch({ type: "ClassicyDesktopFileSystemVersionBump" });

			desktopEventDispatch({
				type: OPEN_FILE,
				app: { id: appId },
				path: fullPath,
			});

			if (target?.kind === "untitled") {
				setUntitledDocs((prev) => prev.filter((d) => d.id !== target.id));
			}
			// A Save As… of the document the alert asks about, chosen from the
			// menu while it was up: the document is saved, and reopened as its
			// file as Save As does, which answers the alert as Save.
			if (
				saveAlertResolveRef.current &&
				target &&
				saveAlertTargetRef.current &&
				sameTarget(saveAlertTargetRef.current, target)
			)
				settleSaveAlert(true);
		},
		[saveTarget, fs, desktopEventDispatch, settleSaveAlert],
	);

	const closeUntitled = useCallback((id: string) => {
		setUntitledDocs((prev) => prev.filter((d) => d.id !== id));
	}, []);

	const closePathDoc = useCallback(
		(path: string) => {
			desktopEventDispatch({
				type: CLOSE_FILE,
				app: { id: appId },
				path,
			});
		},
		[desktopEventDispatch],
	);

	const toggleType = useCallback(
		(target: SaveTarget, currentType: SimpleTextFileType) => {
			const nextType =
				currentType === ClassicyFileSystemEntryFileType.Markdown
					? ClassicyFileSystemEntryFileType.TextFile
					: ClassicyFileSystemEntryFileType.Markdown;

			if (target.kind === "untitled") {
				setUntitledDocs((prev) =>
					prev.map((d) => (d.id === target.id ? { ...d, type: nextType } : d)),
				);
				return;
			}
			const entry = fs.resolve(target.path);
			if (entry?._readOnly || entry?._system) {
				desktopEventDispatch({
					type: "ClassicyDesktopShowErrorDialog",
					message: "This document is locked and cannot be changed.",
				});
				return;
			}
			// Persist the format choice through the journaled mutation path and
			// reflect it immediately in this session.
			fs.setMetadata(target.path, { _type: nextType });
			setPathTypeOverrides((prev) => ({ ...prev, [target.path]: nextType }));
		},
		[fs, desktopEventDispatch],
	);

	// --- Assemble the open documents ---------------------------------------

	const docs: OpenDoc[] = [
		...openFiles.map((path): OpenDoc => {
			const entry = fs.resolve(path);
			const storedType = entry?._type;
			const type =
				pathTypeOverrides[path] ??
				(isSimpleTextType(storedType)
					? storedType
					: ClassicyFileSystemEntryFileType.TextFile);
			return {
				key: `path:${path}`,
				windowId: `${appId}_file_${path}`,
				title: path.split(fs.separator).pop() || path,
				content:
					pathContent[path] ??
					(typeof entry?._data === "string" ? entry._data : ""),
				type,
				target: { kind: "path", path },
			};
		}),
		...untitledDocs.map(
			(doc): OpenDoc => ({
				key: `untitled:${doc.id}`,
				windowId: doc.id,
				// Mac OS 8.1's SimpleText names a new document "untitled";
				// Notepad "Untitled" (under Windows' document rules).
				title: windowsDocument ? "Untitled" : "untitled",
				content: doc.content,
				type: doc.type,
				target: { kind: "untitled", id: doc.id },
			}),
		),
	];

	// Close a document now (its window, then its file or untitled state).
	const closeDocNow = useCallback(
		(doc: OpenDoc) => {
			if (doc.target.kind === "untitled") {
				// An untitled doc has no file to clean up — just close its window.
				desktopEventDispatch({
					type: "ClassicyWindowClose",
					app: { id: appId },
					window: { id: doc.windowId },
				});
				closeUntitled(doc.target.id);
			} else {
				closeWindow(doc.windowId, {
					type: CLOSE_FILE,
					app: { id: appId },
					path: doc.target.path,
				});
			}
		},
		[desktopEventDispatch, closeUntitled, closeWindow],
	);

	// Quit (SimpleText's quit guard, run by requestClassicyAppQuit): ask
	// about each unsaved document, front window first (in opening order
	// under Windows' document rules), each coming to the
	// front as it is asked about and closing once answered (Save or Don’t
	// Save), as the Mac closed each window in turn; Cancel on any stops the
	// Quit and leaves the documents not yet answered open.
	const docsRef = useRef(docs);
	docsRef.current = docs;
	const quitGuardRef = useRef<() => Promise<boolean>>(async () => true);
	quitGuardRef.current = async () => {
		const windows =
			useAppManager.getState().System.Manager.Applications.apps[appId]?.windows;
		const changed = docsRef.current.filter((doc) => isUnsaved(doc.target));
		// Under Windows' document rules each document is asked about in the
		// order it was opened, as Notepad's windows would each ask in turn.
		const unsaved = windowsDocument
			? changed
			: changed.sort(
					(a, b) =>
						(windows?.[b.windowId]?.zOrder ?? 0) -
						(windows?.[a.windowId]?.zOrder ?? 0),
				);
		for (const doc of unsaved) {
			desktopEventDispatch({
				type: "ClassicyWindowFocus",
				app: { id: appId },
				window: { id: doc.windowId },
			});
			if (!(await confirmClose(doc))) return false;
			closeDocNow(doc);
		}
		return true;
	};
	useEffect(
		() => registerClassicyAppQuitGuard(appId, () => quitGuardRef.current()),
		[],
	);
	const quitAsking = useCallback(() => {
		void requestClassicyAppQuit(appId);
	}, []);

	// A reload or closing the browser tab would lose unsaved text with no
	// alert of SimpleText's to ask: the browser's own confirmation asks
	// instead, while any document is unsaved.
	const anyUnsaved =
		untitledDocs.some((d) => d.unsaved === true) ||
		Object.keys(unsavedPaths).length > 0;
	useEffect(() => {
		if (!anyUnsaved) return;
		const ask = (event: BeforeUnloadEvent) => {
			event.preventDefault();
			// Older browsers show the confirmation only when this is set.
			event.returnValue = "";
		};
		window.addEventListener("beforeunload", ask);
		return () => window.removeEventListener("beforeunload", ask);
	}, [anyUnsaved]);

	// --- Menus -------------------------------------------------------------

	const buildAppMenu = useCallback(
		(doc: OpenDoc): ClassicyMenuItem[] => {
			const isMarkdown = doc.type === ClassicyFileSystemEntryFileType.Markdown;
			const closeNow = () => closeDocNow(doc);
			const closeThis = () => {
				const proceed = confirmClose(doc);
				if (proceed === true) closeNow();
				else if (proceed !== false)
					void proceed.then((ok) => {
						if (ok) closeNow();
					});
			};

			return [
				{
					id: `${doc.windowId}_file`,
					title: "File",
					accessKey: ak("f"),
					menuChildren: [
						{
							id: `${doc.windowId}_new`,
							title: "New",
							accessKey: ak("n"),
							onClickFunc: newFile,
						},
						{
							id: `${doc.windowId}_open`,
							title: "Open…",
							accessKey: ak("o"),
							...(standardShortcuts
								? { keyboardShortcut: shortcut(`${appId}_file_open`, "⌃O") }
								: {}),
							onClickFunc: () => setShowOpenDialog(true),
						},
						{ id: "spacer" },
						{
							id: `${doc.windowId}_close`,
							title: "Close",
							accessKey: ak("c"),
							onClickFunc: closeThis,
						},
						{
							id: `${doc.windowId}_save`,
							title: "Save",
							accessKey: ak("s"),
							...(standardShortcuts
								? { keyboardShortcut: shortcut(`${appId}_file_save`, "⌃S") }
								: {}),
							onClickFunc: () => saveDoc(doc.target),
						},
						{
							id: `${doc.windowId}_save_as`,
							title: "Save As…",
							accessKey: ak("A"),
							onClickFunc: () => setSaveTarget(doc.target),
						},
						{ id: "spacer" },
						// Quit asks about each unsaved document first.
						{
							...quitMenuItemHelper(appId, appName, appIcon, ak("")),
							onClickFunc: quitAsking,
						},
					],
				},
				editMenu,
				{
					id: `${doc.windowId}_format`,
					title: "Format",
					accessKey: ak("o"),
					menuChildren: [
						{
							id: `${doc.windowId}_toggle_format`,
							title: isMarkdown ? "View as Plain Text" : "View as Rich Text",
							onClickFunc: () => toggleType(doc.target, doc.type),
						},
					],
				},
				{
					id: `${doc.windowId}_help`,
					title: "Help",
					accessKey: ak("h"),
					menuChildren: [aboutMenuItem],
				},
			];
		},
		[
			newFile,
			saveDoc,
			toggleType,
			closeDocNow,
			confirmClose,
			quitAsking,
			editMenu,
			aboutMenuItem,
			appIcon,
			ak,
			standardShortcuts,
			shortcut,
		],
	);

	// The menus SimpleText keeps in the bar with no window open: File (New,
	// Open…, Quit), Edit and Help; Close, Save and Format need a document.
	const noWindowMenu = useMemo<ClassicyMenuItem[]>(
		() => [
			{
				id: `${appId}_file`,
				title: "File",
				accessKey: ak("f"),
				menuChildren: [
					{
						id: `${appId}_new`,
						title: "New",
						accessKey: ak("n"),
						onClickFunc: newFile,
					},
					{
						id: `${appId}_open`,
						title: "Open…",
						accessKey: ak("o"),
						...(standardShortcuts
							? { keyboardShortcut: shortcut(`${appId}_file_open`, "⌃O") }
							: {}),
						onClickFunc: () => setShowOpenDialog(true),
					},
					{ id: "spacer" },
					// The same Quit as a document window's (the quit request,
					// which asks about unsaved documents), so ⌥Q and File ▸
					// Quit are one command with or without a window.
					{
						...quitMenuItemHelper(appId, appName, appIcon, ak("")),
						onClickFunc: quitAsking,
					},
				],
			},
			editMenu,
			{
				id: `${appId}_help`,
				title: "Help",
				accessKey: ak("h"),
				menuChildren: [aboutMenuItem],
			},
		],
		[
			newFile,
			quitAsking,
			editMenu,
			aboutMenuItem,
			appIcon,
			ak,
			standardShortcuts,
			shortcut,
		],
	);

	// --- Dialog inputs -----------------------------------------------------

	const volumes = useMemo(() => [desktopVolume(fs)], [fs]);

	const saveTargetDoc = saveTarget
		? (docs.find((d) => sameTarget(d.target, saveTarget)) ?? null)
		: null;

	// Offer both formats, defaulting to the document's current one. `data` is a
	// lazy snapshot of the live content, read only when the user commits.
	const saveFormats: ClassicyFileSaveFormat[] = (() => {
		const content = saveTargetDoc?.content ?? "";
		const plain: ClassicyFileSaveFormat = {
			label: "Plain Text",
			extension: ".txt",
			fileType: ClassicyFileSystemEntryFileType.TextFile,
			data: () => content,
		};
		const styled: ClassicyFileSaveFormat = {
			label: "Styled Text",
			extension: ".md",
			fileType: ClassicyFileSystemEntryFileType.Markdown,
			data: () => content,
		};
		return saveTargetDoc?.type === ClassicyFileSystemEntryFileType.Markdown
			? [styled, plain]
			: [plain, styled];
	})();

	// Strip SimpleText's own extension from the suggested name so the save
	// dialog (which appends the chosen format's extension) doesn't double it —
	// e.g. saving "Read Me.txt" as Styled Text should offer "Read Me", not
	// "Read Me.txt.md".
	const saveDefaultName =
		saveTargetDoc?.target.kind === "path"
			? saveTargetDoc.title.replace(/\.(txt|md|markdown)$/i, "")
			: "untitled";

	return (
		<ClassicyApp
			id={appId}
			name={appName}
			icon={appIcon}
			showDesktopIcon={false}
			defaultWindow={docs[0]?.windowId}
			handlesFileTypes={[
				ClassicyFileSystemEntryFileType.TextFile,
				ClassicyFileSystemEntryFileType.Markdown,
			]}
			handlesOwnFiles={true}
			windowlessMenu={noWindowMenu}
			// Opened again with no window (Finder 8's reopen event, TN1102;
			// Mac OS 8.1's SimpleText, observed): a new untitled window.
			onReopen={newFile}
		>
			{docs.map((doc, idx) => (
				<ClassicyWindow
					key={doc.key}
					id={doc.windowId}
					title={titleAppName ? `${doc.title} - ${shownName}` : doc.title}
					appId={appId}
					initialSize={[400, 350]}
					// Its zoom fills the screen, as Mac OS 8.5's SimpleText's does: a
					// text editor fills the window, so a content fit would keep it at
					// its size.
					idealSize={SIMPLE_TEXT_ZOOM_SIZE}
					initialPosition={[200 + idx * 30, 100 + idx * 30]}
					appMenu={buildAppMenu(doc)}
					onBeforeClose={() => confirmClose(doc)}
					onCloseFunc={() => {
						if (doc.target.kind === "untitled") {
							closeUntitled(doc.target.id);
						} else {
							closePathDoc(doc.target.path);
						}
					}}
					// A plain-text file edits in a full-window <textarea>, which scrolls
					// itself; letting the window scroll too drew a second set of bars
					// (#271). The Markdown editor grows with its content instead, so the
					// window stays its scroller.
					scrollable={doc.type === ClassicyFileSystemEntryFileType.Markdown}
				>
					<SimpleTextDocumentEditor
						doc={doc}
						fitsScrollBars={keepsFitsBars}
						onTextChange={setDocText}
					/>
				</ClassicyWindow>
			))}
			<ClassicyFileOpenDialog
				id={`${appId}_open_dialog`}
				appId={appId}
				open={showOpenDialog}
				volumes={volumes}
				selectionMode={"single"}
				// Only SimpleText's own types are selectable: opening some other
				// file as text would render it garbled and a later Save would
				// overwrite its data while keeping its original type, corrupting it.
				fileTypeFilters={[
					{
						label: "Text Documents",
						types: [
							ClassicyFileSystemEntryFileType.TextFile,
							ClassicyFileSystemEntryFileType.Markdown,
						],
					},
				]}
				onOpenFunc={openSelections}
				onCancelFunc={() => setShowOpenDialog(false)}
			/>
			<ClassicyFileSaveDialog
				id={`${appId}_save_dialog`}
				appId={appId}
				open={saveTarget !== null}
				volumes={volumes}
				defaultFileName={saveDefaultName}
				formats={saveFormats}
				onSaveFunc={handleSaved}
				onCancelFunc={() => {
					const target = saveTarget;
					setSaveTarget(null);
					// Cancelling the Save dialog a "Save changes…?" Save opened
					// cancels the close (or the Quit).
					if (
						saveAlertResolveRef.current &&
						target &&
						alertSaveTargetRef.current &&
						sameTarget(alertSaveTargetRef.current, target)
					)
						settleSaveAlert(false);
				}}
			/>
			{saveAlert ? (
				confirmsUnsaved ? (
					// Notepad's message box (Windows 98 SE's notepad.exe
					// strings): its caption the application's name, Yes, No
					// and Cancel.
					<ClassicyAlert
						id={`${appId}_unsaved_changes`}
						appId={appId}
						alertType={"caution"}
						movable={true}
						title={shownName}
						label={`The text in the ${saveAlert.title} file has changed.`}
						message={"Do you want to save the changes?"}
						defaultButtonId={"yes"}
						buttons={[
							{
								id: "yes",
								label: "Yes",
								role: "default",
								onClick: () => {
									const { target } = saveAlert;
									if (target.kind === "path") {
										settleSaveAlert(saveExisting(target.path));
										return;
									}
									// An untitled document has nowhere to go yet: the Save
									// dialog answers (handleSaved, or its Cancel).
									alertSaveTargetRef.current = target;
									setSaveAlert(null);
									setSaveTarget(target);
								},
							},
							{
								id: "no",
								label: "No",
								onClick: () => settleSaveAlert(true),
							},
							{
								id: "cancel",
								label: "Cancel",
								role: "cancel",
								onClick: () => settleSaveAlert(false),
							},
						]}
					/>
				) : (
					<ClassicyAlert
						id={`${appId}_save_changes`}
						appId={appId}
						alertType={"caution"}
						movable={true}
						// Mac OS 8.1's SimpleText asks in a movable modal dialog box
						// (gray title bar), not a movable alert box (red highlights).
						dialogBox={true}
						label={`Save changes to the document “${saveAlert.title}” before closing?`}
						defaultButtonId={"save"}
						buttons={[
							{
								id: "dont-save",
								label: "Don’t Save",
								role: "normal",
								onClick: () => settleSaveAlert(true),
							},
							{
								id: "cancel",
								label: "Cancel",
								role: "cancel",
								onClick: () => settleSaveAlert(false),
							},
							{
								id: "save",
								label: "Save",
								role: "default",
								onClick: () => {
									const { target } = saveAlert;
									if (target.kind === "path") {
										settleSaveAlert(saveExisting(target.path));
										return;
									}
									// An untitled document has nowhere to go yet: the Save
									// dialog answers (handleSaved, or its Cancel).
									alertSaveTargetRef.current = target;
									setSaveAlert(null);
									setSaveTarget(target);
								},
							},
						]}
					/>
				)
			) : null}
			{aboutWindow}
		</ClassicyApp>
	);
};
