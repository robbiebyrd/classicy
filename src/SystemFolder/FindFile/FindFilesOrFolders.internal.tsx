import "./FindFilesOrFolders.scss";
import classNames from "classnames";
import {
	type FC as FunctionalComponent,
	type KeyboardEvent as ReactKeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { classicyClockOffsetHours } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import { CLASSICY_EXPLORER_STATUS_ZONE } from "@/SystemFolder/Finder/FinderStatusBar";
import { classicyFindClockDay } from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import {
	type ClassicyFindFileResult,
	type ClassicyFindLocation,
	classicyFindDisks,
	classicyFindFolderLocation,
	classicyFindLocationFolder,
	searchClassicyFileSystem,
} from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	CLASSICY_FIND_FILES_ALL_TYPES,
	CLASSICY_FIND_FILES_DATE_FIELDS,
	CLASSICY_FIND_FILES_MONITORING,
	CLASSICY_FIND_FILES_SIZE_OPERATORS,
	type ClassicyFindFilesForm,
	classicyFindFilesCriteria,
	classicyFindFilesDate,
	classicyFindFilesFound,
	classicyFindFilesLocalDrives,
	classicyFindFilesSize,
	classicyFindFilesTitle,
} from "@/SystemFolder/FindFile/ClassicyFindFilesOrFolders";
import {
	classicyFindReadSize,
	createClassicyFindLookupMemory,
} from "@/SystemFolder/FindFile/ClassicyFindLookups.internal";
import {
	type ClassicyFindSourceResult,
	openClassicyFindSourceResult,
	searchClassicyFindSources,
	useClassicyFindSourceLabels,
	useClassicyFindSources,
} from "@/SystemFolder/FindFile/ClassicyFindSources";
import {
	FIND_FILE_APP_ID,
	FIND_FILE_APP_NAME,
	FIND_FILE_LOOK_IN_MY_COMPUTER,
	FIND_FILE_WINDOW_ID,
	type FindFileData,
} from "@/SystemFolder/FindFile/FindFileContext";
import { FindFileChannelsForm } from "@/SystemFolder/FindFile/FindFileForm.internal";
import { FindFilesBrowseForFolder } from "@/SystemFolder/FindFile/FindFilesBrowseForFolder.internal";
import {
	type ClassicyFindFilesLister,
	createClassicyFindFilesLister,
} from "@/SystemFolder/FindFile/FindFilesListing.internal";
import {
	classicyFindFilesKeepOrder,
	createClassicyFindFilesRows,
	type FindFilesRow,
} from "@/SystemFolder/FindFile/FindFilesRows.internal";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import {
	closeWindowMenuItemHelper,
	quitAppHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyComboBox } from "@/SystemFolder/SystemResources/ComboBox/ClassicyComboBox";
import { useClassicyContextualMenu } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuContext.internal";
import { ClassicyControlLabel } from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import { ClassicyDatePicker } from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker";
import {
	formatClassicyDisplayPath,
	parseClassicyDisplayPath,
} from "@/SystemFolder/SystemResources/File/ClassicyDisplayPath";
import { fileTypeDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import {
	classicyCanRename,
	classicyCopyItems,
	classicyCopyMenuItem,
	classicyCreateShortcutMenuItem,
	classicyCreateShortcuts,
	classicyCutItems,
	classicyCutMenuItem,
	classicyDeleteMenuItem,
	classicyRenameMenuItem,
	classicyVerbMenuItems,
	useClassicyFileVerbs,
} from "@/SystemFolder/SystemResources/File/ClassicyFileCommands.internal";
import {
	classicyDesktopFolderPath,
	classicyStartupDisk,
	moveClassicyItemsToTrash,
	renameClassicyFileSystemItem,
} from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import {
	openClassicyFileSystemPath,
	revealClassicyFileSystemPath,
} from "@/SystemFolder/SystemResources/File/ClassicyFileOpen";
import {
	CLASSICY_PROPERTIES_TITLE,
	classicyPropertiesOpenAction,
} from "@/SystemFolder/SystemResources/File/ClassicyFileProperties";
import {
	useClassicyFileSystem,
	useClassicyFileSystemAccessor,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import { ClassicyInput } from "@/SystemFolder/SystemResources/Input/ClassicyInput";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyRadioInput } from "@/SystemFolder/SystemResources/RadioInput/ClassicyRadioInput";
import { ClassicySpinner } from "@/SystemFolder/SystemResources/Spinner/ClassicySpinner";
import {
	ClassicyTable,
	type ClassicyTableColumn,
} from "@/SystemFolder/SystemResources/Table/ClassicyTable";
import { ClassicyTabs } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const LOG = "ClassicyFindFile";

/** The results list's columns, by id, in Windows 98's order. */
type FindFilesSortKey = "name" | "folder" | "size" | "type" | "modified";

/** A search source's result's row id, before its index. */
const sourceRowPrefix = "\u0000source:";

/** Names compared as the list sorts them (a collator: tens of thousands of rows). */
const byName = new Intl.Collator(undefined, { sensitivity: "base" }).compare;

/** Look in's value for every disk (Windows 98's "My Computer"). */
const LOOK_IN_ALL: ClassicyFindLocation = "all";
/** Look in's "Local hard drives (…)". */
const LOOK_IN_LOCAL: ClassicyFindLocation = "local";

/** The day a form's dates start at: the clock's. */
const newForm = (today: string): ClassicyFindFilesForm => ({
	named: "",
	containing: "",
	caseSensitive: false,
	byDate: false,
	dateField: "modified",
	dateRange: "months",
	from: today,
	to: today,
	months: 1,
	days: 1,
	ofType: "",
	sizeOperator: "",
	sizeKb: 0,
});

/** A `YYYY-MM-DD` day as the date pickers' Date (UTC midnight). */
const dayDate = (day: string): Date => new Date(`${day}T00:00:00Z`);
const dateDay = (date: Date): string => date.toISOString().slice(0, 10);

/**
 * Windows 98's Find: All Files (Windows 98 SE's shell32.dll dialog 1062 and
 * its pages 1066 to 1068; finder round 5), Find File's window under a
 * package whose layout says `find.window: "filesOrFolders"`. The Name &
 * Location, Date and Advanced pages, Find Now, Stop, New Search and the
 * search animation, then, once a search has run, the results list (Name,
 * In Folder, Size, Type, Modified) under its status bar. It searches with
 * Find File's engine (`searchClassicyFileSystem`), which follows the live
 * tree: a finished search runs again when the tree changes ("Monitoring
 * New Items").
 */
export const FindFilesOrFolders: FunctionalComponent<{ appIcon: string }> = ({
	appIcon,
}) => {
	const dispatch = useAppManagerDispatch();
	const ak = useClassicyBundledAccessKeys();
	const identity = useClassicyAppIdentity(FIND_FILE_APP_ID, {
		name: FIND_FILE_APP_NAME,
		icon: appIcon,
	});
	const fs = useClassicyFileSystem();
	const getFs = useClassicyFileSystemAccessor();
	const verbsFor = useClassicyFileVerbs();
	const { showContextMenu } = useClassicyContextualMenu();
	const packageId = useAppManager(
		(s) => s.System.Manager.Appearance?.packageId,
	);
	const offsetHours = useAppManager((s) =>
		classicyClockOffsetHours(s.System.Manager.DateAndTime.timeZoneOffset),
	);
	const today = useAppManager((s) =>
		classicyFindClockDay(
			String(s.System.Manager.DateAndTime.dateTime),
			classicyClockOffsetHours(s.System.Manager.DateAndTime.timeZoneOffset),
		),
	);
	const lookInAsked = useAppManager(
		(s) =>
			(
				s.System.Manager.Applications.apps[FIND_FILE_APP_ID]?.data as
					| FindFileData
					| undefined
			)?.lookIn,
	);
	const lookInSeq = useAppManager(
		(s) =>
			(
				s.System.Manager.Applications.apps[FIND_FILE_APP_ID]?.data as
					| FindFileData
					| undefined
			)?.lookInSeq,
	);

	const desktopIcon = useClassicyAsset("icons", "system.desktop.desktop") ?? "";
	const computerIcon = useClassicyAsset("icons", "system.mac") ?? "";
	const diskIcon = useClassicyAsset("icons", "system.drives.disk") ?? "";
	const folderIcon =
		useClassicyAsset("icons", "system.folders.directory") ?? "";
	const fileIcon = useClassicyAsset("icons", "system.files.file") ?? "";

	const [form, setForm] = useState<ClassicyFindFilesForm>(() => newForm(today));
	const patch = useCallback(
		(next: Partial<ClassicyFindFilesForm>) =>
			setForm((prev) => ({ ...prev, ...next })),
		[],
	);
	const [lookIn, setLookIn] = useState<ClassicyFindLocation>(LOOK_IN_LOCAL);
	const [subfolders, setSubfolders] = useState(true);
	// Re-keyed by New Search and a new Look in, to refill the uncontrolled
	// fields.
	const [fieldsKey, setFieldsKey] = useState(0);
	const [namedHistory, setNamedHistory] = useState<string[]>([]);
	const [running, setRunning] = useState(false);
	const [progress, setProgress] = useState(0);
	const [results, setResults] = useState<ClassicyFindFileResult[] | undefined>(
		undefined,
	);
	const [selected, setSelected] = useState<string[]>([]);
	// The list's sort: the table sorts on a header click and reports it; View
	// ▸ Arrange Icons sets it, and remounts the table to start from it.
	const [sort, setSort] = useState<{ key: FindFilesSortKey; desc: boolean }>({
		key: "name",
		desc: false,
	});
	const sortKey = sort.key;
	const [arrangeSeq, setArrangeSeq] = useState(0);
	const [browsing, setBrowsing] = useState(false);
	const [confirmNew, setConfirmNew] = useState(false);
	const [renaming, setRenaming] = useState<string | undefined>(undefined);
	const [sizes, setSizes] = useState<Record<string, number>>({});
	// The registered search sources (`registerClassicyFindSource`): their
	// page after Advanced, as Find File's Search Internet tab.
	const sources = useClassicyFindSources();
	const labels = useClassicyFindSourceLabels();
	const [tab, setTab] = useState(0);
	const [channelsOff, setChannelsOff] = useState<string[]>([]);
	const [words, setWords] = useState("");
	const [sourceFound, setSourceFound] = useState<
		ClassicyFindSourceResult[] | undefined
	>(undefined);
	const onSourcesPage = sources.length > 0 && tab === 3;
	const searchRef = useRef<AbortController | null>(null);
	/** The running search's items found so far, kept by Stop. */
	const partialRef = useRef<{
		controller: AbortController;
		lister: ClassicyFindFilesLister;
	} | null>(null);
	/** The listing of a search's items, which may outlast the search. */
	const listingRef = useRef<ClassicyFindFilesLister | null>(null);
	// Whether the list shown is watched for new items: a Find Now's search
	// once it ends, never one Stop ended or a search source's.
	const [monitored, setMonitored] = useState(false);
	// Whether the list is still listing items found (after the search's end
	// or Stop, a batch a turn): the status bar counts every item found.
	const [listing, setListing] = useState(false);
	/** The last search's criteria and place, run again as the tree changes. */
	const lastSearchRef = useRef<{
		criteria: ReturnType<typeof classicyFindFilesCriteria>;
		location: ClassicyFindLocation;
		subfolders: boolean;
	} | null>(null);
	const memory = useMemo(() => createClassicyFindLookupMemory(), []);
	const namedRef = useRef<HTMLElement | null>(null);

	// Each Show Find (F3 in a folder window, the Start button's Find...)
	// looks in what it names, else Windows 98's default.
	// biome-ignore lint/correctness/useExhaustiveDependencies: on each Show Find
	useEffect(() => {
		// The Desktop is its Desktop Folder, made only when something first
		// lands there: an empty desktop is still the Desktop.
		const desktop = classicyDesktopFolderPath(fs);
		const folder =
			lookInAsked && (lookInAsked === desktop || fs.resolve(lookInAsked))
				? lookInAsked
				: undefined;
		setLookIn(
			lookInAsked === FIND_FILE_LOOK_IN_MY_COMPUTER
				? LOOK_IN_ALL
				: folder === undefined
					? LOOK_IN_LOCAL
					: classicyFindFolderLocation(folder),
		);
		setFieldsKey((k) => k + 1);
	}, [lookInSeq]);

	// A search in flight ends with the session (Close).
	useEffect(
		() => () => {
			searchRef.current?.abort();
			listingRef.current?.cancel();
		},
		[],
	);

	const desktopFolder = classicyDesktopFolderPath(fs);
	const lookInFolder = classicyFindLocationFolder(lookIn);
	const lookInChoices = useMemo(() => {
		const disks = classicyFindDisks(fs);
		const choices: { value: string; label: string; icon?: string }[] = [];
		if (desktopFolder)
			choices.push({
				value: classicyFindFolderLocation(desktopFolder),
				label: "Desktop",
				icon: desktopIcon,
			});
		choices.push({
			value: LOOK_IN_ALL,
			label: CLASSICY_EXPLORER_STATUS_ZONE,
			icon: computerIcon,
		});
		for (const disk of disks) {
			const entry = fs.resolve(disk);
			choices.push({
				value: classicyFindFolderLocation(disk),
				// The disk by its shown name (Windows 98's "(C:)").
				label: classicyDriveDisplayName(fs, disk, packageId),
				icon:
					typeof entry?._icon === "string" && entry._icon !== ""
						? entry._icon
						: diskIcon,
			});
		}
		choices.push({
			value: LOOK_IN_LOCAL,
			label: classicyFindFilesLocalDrives(
				disks.map((disk) => classicyDriveDisplayName(fs, disk, packageId)),
			),
			icon: diskIcon,
		});
		// A folder Browse... or F3 chose, by its path.
		if (lookInFolder !== undefined && !choices.some((c) => c.value === lookIn))
			choices.push({
				value: lookIn,
				label: formatClassicyDisplayPath(fs, lookInFolder, packageId),
				icon: folderIcon,
			});
		return choices;
	}, [
		fs,
		desktopFolder,
		desktopIcon,
		computerIcon,
		diskIcon,
		folderIcon,
		lookIn,
		lookInFolder,
		packageId,
	]);
	const lookInLabel =
		lookInChoices.find((c) => c.value === lookIn)?.label ??
		(lookInFolder === undefined
			? ""
			: formatClassicyDisplayPath(fs, lookInFolder, packageId));

	// Of type: All Files and Folders, then every type by its name.
	const typeChoices = useMemo(() => {
		const seen = new Set<string>();
		return Object.values(ClassicyFileSystemEntryFileType)
			.map((type) => ({
				value: type,
				label: fileTypeDisplayName(type, packageId),
			}))
			.filter((choice) => {
				if (seen.has(choice.label)) return false;
				seen.add(choice.label);
				return true;
			})
			.sort((a, b) => a.label.localeCompare(b.label));
	}, [packageId]);
	const typeName =
		typeChoices.find((c) => c.value === form.ofType)?.label ?? form.ofType;
	const title = classicyFindFilesTitle(form, typeName);

	const quit = useMemo(
		() => quitAppHelper(FIND_FILE_APP_ID, FIND_FILE_APP_NAME, appIcon),
		[appIcon],
	);
	const close = useCallback(() => {
		searchRef.current?.abort();
		listingRef.current?.cancel();
		dispatch({
			type: "ClassicyWindowClose",
			app: { id: FIND_FILE_APP_ID },
			window: { id: FIND_FILE_WINDOW_ID },
		});
		dispatch(quit);
	}, [dispatch, quit]);

	/** Look in as the engine takes it, a typed path included. */
	const searchLocation = (): ClassicyFindLocation => {
		if (lookIn === LOOK_IN_ALL || lookIn === LOOK_IN_LOCAL) return lookIn;
		return lookIn;
	};

	const runSearch = useCallback(
		(
			criteria: ReturnType<typeof classicyFindFilesCriteria>,
			location: ClassicyFindLocation,
			deep: boolean,
			quiet: boolean,
		) => {
			searchRef.current?.abort();
			// A search run again lists its items at its end, with the rest.
			listingRef.current?.cancel();
			listingRef.current = null;
			const controller = new AbortController();
			searchRef.current = controller;
			// The items found so far, listed as they come: a few times a
			// second, a batch at most a listing (`FindFilesListing.internal.ts`).
			const lister = quiet
				? undefined
				: createClassicyFindFilesLister((listed) => setResults(listed));
			if (lister) {
				listingRef.current = lister;
				setListing(true);
				partialRef.current = { controller, lister };
				setRunning(true);
				setMonitored(false);
				setProgress(0);
				setResults([]);
				setSelected([]);
			}
			searchClassicyFileSystem(getFs(), {
				location,
				criteria,
				subfolders: deep,
				signal: controller.signal,
				timeZoneOffsetMinutes: offsetHours * 60,
				onProgress: quiet ? undefined : setProgress,
				onResult: lister ? (result) => lister.add(result) : undefined,
				memory,
			})
				.then((found) => {
					if (controller.signal.aborted) return;
					setProgress(found.length);
					// In the order the list had them, so the rows already made
					// and sorted stay (the engine's order is its own: the table
					// sorts).
					const done = () => {
						setListing(false);
						setMonitored(true);
						setResults((before) =>
							classicyFindFilesKeepOrder(lister ? lister.found : before, found),
						);
					};
					if (lister) lister.flush(done);
					else done();
					const kept = new Set(found.map((r) => r.path));
					if (quiet) setSelected((prev) => prev.filter((p) => kept.has(p)));
				})
				.catch((error: unknown) => {
					if (controller.signal.aborted) return;
					lister?.cancel();
					setListing(false);
					classicyLog("error", LOG, "The search failed", { error });
					setResults([]);
				})
				.finally(() => {
					if (partialRef.current?.controller === controller)
						partialRef.current = null;
					if (searchRef.current !== controller) return;
					searchRef.current = null;
					setRunning(false);
				});
		},
		[getFs, offsetHours, memory],
	);

	const searchSources = () => {
		searchRef.current?.abort();
		listingRef.current?.cancel();
		listingRef.current = null;
		setListing(false);
		const controller = new AbortController();
		searchRef.current = controller;
		lastSearchRef.current = null;
		partialRef.current = null;
		setMonitored(false);
		setRunning(true);
		setProgress(0);
		setResults(undefined);
		setSourceFound([]);
		setSelected([]);
		const found: ClassicyFindSourceResult[] = [];
		searchClassicyFindSources(words, {
			sourceIds: sources
				.filter((source) => !channelsOff.includes(source.id))
				.map((source) => source.id),
			signal: controller.signal,
			onResults: (sourceId, list) => {
				if (controller.signal.aborted) return;
				found.push(...list.map((r) => ({ ...r, sourceId })));
				setSourceFound([...found]);
				setProgress(found.length);
			},
		}).finally(() => {
			if (searchRef.current !== controller) return;
			searchRef.current = null;
			setRunning(false);
		});
	};

	const findNow = () => {
		if (onSourcesPage) {
			searchSources();
			return;
		}
		setSourceFound(undefined);
		const criteria = classicyFindFilesCriteria(form, today);
		const location = searchLocation();
		lastSearchRef.current = { criteria, location, subfolders };
		const named = form.named.trim();
		if (named !== "")
			setNamedHistory((prev) => [named, ...prev.filter((n) => n !== named)]);
		runSearch(criteria, location, subfolders, false);
	};

	// Stop keeps what the search found so far, and the list is no longer
	// watched: a later change to the tree runs nothing (Windows 98's Find).
	const stop = () => {
		const partial = partialRef.current;
		partialRef.current = null;
		searchRef.current?.abort();
		searchRef.current = null;
		lastSearchRef.current = null;
		setMonitored(false);
		setRunning(false);
		if (partial) {
			// Every item found, those not listed yet too, a batch a turn.
			partial.lister.flush(() => setListing(false));
			setProgress(partial.lister.found.length);
		}
	};

	const newSearch = () => {
		stop();
		listingRef.current?.cancel();
		listingRef.current = null;
		setListing(false);
		lastSearchRef.current = null;
		setForm(newForm(today));
		setLookIn(LOOK_IN_LOCAL);
		setSubfolders(true);
		setResults(undefined);
		setSourceFound(undefined);
		setWords("");
		setSelected([]);
		setProgress(0);
		setFieldsKey((k) => k + 1);
		setConfirmNew(false);
		requestAnimationFrame(() => namedRef.current?.focus());
	};

	// Monitoring New Items: once a search has ended, a change to the tree
	// runs it again, quietly, so new items join and gone ones leave.
	// biome-ignore lint/correctness/useExhaustiveDependencies: on each change to the tree
	useEffect(() => {
		const last = lastSearchRef.current;
		if (!last || running || results === undefined) return;
		const timer = window.setTimeout(
			() => runSearch(last.criteria, last.location, last.subfolders, true),
			100,
		);
		return () => window.clearTimeout(timer);
	}, [fs]);

	// The rows, from the entries now at the found paths; a listing makes
	// rows for its new items alone (`createClassicyFindFilesRows`).
	const makeRows = useMemo(() => createClassicyFindFilesRows(), []);
	// The startup disk's key and shown name, for Name and In Folder.
	const startupDiskKey = classicyStartupDisk(fs);
	const startupDiskName =
		startupDiskKey === undefined
			? undefined
			: classicyDriveDisplayName(fs, startupDiskKey, packageId);
	// In Folder, as the package writes a path (one function per tree and
	// package, so a listing still adds rows for its new items alone).
	const displayPath = useCallback(
		(path: string) => formatClassicyDisplayPath(fs, path, packageId),
		[fs, packageId],
	);
	const rows = useMemo<FindFilesRow[]>(() => {
		if (sourceFound)
			return sourceFound.map((result, i) => {
				const source = sources.find((s) => s.id === result.sourceId);
				return {
					path: `${sourceRowPrefix}${i}`,
					name: result.name,
					folder: source?.name ?? "",
					icon: result.icon ?? source?.icon ?? fileIcon,
					isFolder: false,
					type: result.kind,
					size: undefined,
					modified: undefined,
				};
			});
		if (!results) return [];
		return makeRows(results, {
			fs,
			displayPath,
			sizes,
			packageId,
			offsetHours,
			folderIcon,
			fileIcon,
			...(startupDiskKey === undefined || startupDiskName === undefined
				? {}
				: { startupDisk: { key: startupDiskKey, name: startupDiskName } }),
		});
	}, [
		makeRows,
		results,
		sourceFound,
		sources,
		fs,
		sizes,
		packageId,
		offsetHours,
		folderIcon,
		fileIcon,
		startupDiskKey,
		startupDiskName,
		displayPath,
	]);

	// Sizes not recorded are read as the rows show (a file held by URL),
	// each once while the tree stands: a listing asks for its new rows'.
	const sizeReadsRef = useRef<{
		fs: typeof fs;
		controller: AbortController;
		asked: Set<string>;
	} | null>(null);
	useEffect(() => {
		let reads = sizeReadsRef.current;
		if (!reads || reads.fs !== fs || reads.controller.signal.aborted) {
			reads?.controller.abort();
			reads = { fs, controller: new AbortController(), asked: new Set() };
			sizeReadsRef.current = reads;
		}
		const { controller, asked } = reads;
		for (const row of rows) {
			if (row.isFolder || row.size !== undefined || asked.has(row.path))
				continue;
			const entry = fs.resolve(row.path);
			if (!entry) continue;
			asked.add(row.path);
			void classicyFindReadSize(fs, entry, {
				signal: controller.signal,
				memory,
			}).then((size) => {
				if (controller.signal.aborted || size === undefined) return;
				setSizes((prev) => ({ ...prev, [row.path]: size }));
			});
		}
	}, [rows, fs, memory]);
	useEffect(() => () => sizeReadsRef.current?.controller.abort(), []);

	const open = useCallback(
		(paths: readonly string[]) => {
			for (const path of paths) {
				if (path.startsWith(sourceRowPrefix)) {
					const result =
						sourceFound?.[Number(path.slice(sourceRowPrefix.length))];
					if (result) openClassicyFindSourceResult(result);
					continue;
				}
				openClassicyFileSystemPath(getFs(), path, dispatch);
			}
		},
		[getFs, dispatch, sourceFound],
	);
	const openContainingFolder = useCallback(
		(paths: readonly string[]) => {
			const path = paths[0];
			if (path !== undefined)
				revealClassicyFileSystemPath(getFs(), path, dispatch);
		},
		[getFs, dispatch],
	);
	// The rename being edited: Enter, Escape and the field's blur end it
	// once, whichever comes first.
	const renamingRef = useRef<string | undefined>(undefined);
	renamingRef.current = renaming;
	const commitRename = (path: string, name: string) => {
		if (renamingRef.current !== path) return;
		renamingRef.current = undefined;
		setRenaming(undefined);
		const renamed = renameClassicyFileSystemItem(getFs(), path, name, dispatch);
		if (!renamed) return;
		setResults((prev) =>
			prev?.map((r) =>
				r.path === path
					? {
							...r,
							path: renamed,
							name: renamed.split(fs.separator).pop() ?? r.name,
						}
					: r,
			),
		);
		setSelected([renamed]);
	};

	const commitRenameRef = useRef(commitRename);
	commitRenameRef.current = commitRename;

	/**
	 * Explorer's item menu for the results' `targets`; `clipboard` false
	 * leaves Cut and Copy out (the File menu's copy: they are in Edit, and
	 * Copy's C would be Close's).
	 */
	const itemMenu = useCallback(
		(
			path: string,
			targets: readonly string[],
			clipboard = true,
		): ClassicyMenuItem[] => {
			const entry = fs.resolve(path);
			const type = typeof entry?._type === "string" ? entry._type : undefined;
			return [
				{
					id: `${FIND_FILE_APP_ID}_item_open`,
					title: "Open",
					...(ak("O") !== undefined ? { accessKey: ak("O") } : {}),
					isDefault: true,
					onClickFunc: () => open(targets),
				},
				...classicyVerbMenuItems(
					`${FIND_FILE_APP_ID}_item`,
					ak,
					verbsFor(type),
					() => targets,
					dispatch,
				),
				{
					id: `${FIND_FILE_APP_ID}_item_open_folder`,
					title: "Open Containing Folder",
					...(ak("i") !== undefined ? { accessKey: ak("i") } : {}),
					onClickFunc: () => openContainingFolder(targets),
				},
				{ id: "spacer" },
				...(clipboard
					? [
							classicyCutMenuItem(`${FIND_FILE_APP_ID}_item`, ak, () =>
								classicyCutItems(getFs(), targets),
							),
							classicyCopyMenuItem(`${FIND_FILE_APP_ID}_item`, ak, () =>
								classicyCopyItems(getFs(), targets),
							),
							{ id: "spacer" },
						]
					: []),
				classicyCreateShortcutMenuItem(`${FIND_FILE_APP_ID}_item`, ak, () =>
					classicyCreateShortcuts(getFs(), targets, dispatch),
				),
				classicyDeleteMenuItem(`${FIND_FILE_APP_ID}_item`, ak, () =>
					moveClassicyItemsToTrash(getFs(), [...targets], dispatch),
				),
				classicyRenameMenuItem(
					`${FIND_FILE_APP_ID}_item`,
					ak,
					() => setRenaming(path),
					targets.length !== 1 || !classicyCanRename(fs, path),
				),
				{ id: "spacer" },
				{
					id: `${FIND_FILE_APP_ID}_item_properties`,
					title: CLASSICY_PROPERTIES_TITLE,
					...(ak("r") !== undefined ? { accessKey: ak("r") } : {}),
					onClickFunc: () =>
						dispatch(classicyPropertiesOpenAction({ paths: [...targets] })),
				},
			];
		},
		[fs, ak, open, openContainingFolder, verbsFor, getFs, dispatch],
	);

	const onResultsContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
		if (e.defaultPrevented) return;
		const row = (e.target as Element).closest("tr[data-row-id]");
		const path = row?.getAttribute("data-row-id");
		if (!path) return;
		e.preventDefault();
		const targets = selected.includes(path) ? selected : [path];
		if (!selected.includes(path)) setSelected([path]);
		showContextMenu(
			path.startsWith(sourceRowPrefix)
				? [
						{
							id: `${FIND_FILE_APP_ID}_item_open`,
							title: "Open",
							...(ak("O") !== undefined ? { accessKey: ak("O") } : {}),
							isDefault: true,
							onClickFunc: () => open(targets),
						},
					]
				: itemMenu(path, targets),
			[e.clientX, e.clientY],
		);
	};

	// Alt+Enter, ahead of the list (whose Enter opens the row), as the file
	// browser takes it: the selection's Properties.
	const onResultsKeyDownCapture = (e: ReactKeyboardEvent<HTMLDivElement>) => {
		if (
			e.defaultPrevented ||
			e.key !== "Enter" ||
			!e.altKey ||
			e.ctrlKey ||
			e.metaKey ||
			e.shiftKey ||
			selectedFiles.length === 0 ||
			(e.target as HTMLElement).closest("input, textarea")
		)
			return;
		e.preventDefault();
		e.stopPropagation();
		dispatch(classicyPropertiesOpenAction({ paths: [...selectedFiles] }));
	};
	// An Alt double-click on a file, ahead of the row's own (which opens
	// it): the Properties of the selection holding it, else of the file.
	const onResultsDoubleClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
		if (!e.altKey) return;
		const path = (e.target as Element)
			.closest("tr[data-row-id]")
			?.getAttribute("data-row-id");
		if (!path || path.startsWith(sourceRowPrefix)) return;
		e.preventDefault();
		e.stopPropagation();
		dispatch(
			classicyPropertiesOpenAction({
				paths: selectedFiles.includes(path) ? [...selectedFiles] : [path],
			}),
		);
	};

	// The list's own keys: Explorer's Delete, F2 and the clipboard's Ctrl+X
	// and Ctrl+C on the selection (Enter opens it in the table).
	const onResultsKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
		const selected = selectedFiles;
		if (e.defaultPrevented || selected.length === 0) return;
		if ((e.target as HTMLElement).closest("input, textarea")) return;
		const ctrl = e.ctrlKey || e.metaKey;
		if (e.key === "Delete" && !ctrl && !e.altKey) {
			e.preventDefault();
			moveClassicyItemsToTrash(getFs(), [...selected], dispatch);
		} else if (e.key === "F2" && selected.length === 1) {
			const only = selected[0];
			if (only !== undefined && classicyCanRename(fs, only)) {
				e.preventDefault();
				setRenaming(only);
			}
		} else if (ctrl && !e.altKey && e.key.toLowerCase() === "x") {
			e.preventDefault();
			classicyCutItems(getFs(), selected);
		} else if (ctrl && !e.altKey && e.key.toLowerCase() === "c") {
			e.preventDefault();
			classicyCopyItems(getFs(), selected);
		}
	};

	const columns = useMemo<ClassicyTableColumn<FindFilesRow>[]>(
		() => [
			{
				id: "name",
				title: "Name",
				width: 150,
				accessor: (row) => row.name.toLocaleLowerCase(),
				compare: (a, b) => byName(a.name, b.name),
				render: (row) =>
					renaming === row.path ? (
						<input
							className="classicyFindFilesRename"
							defaultValue={row.name}
							// biome-ignore lint/a11y/noAutofocus: a rename's field takes the keyboard, as Explorer's does
							autoFocus={true}
							aria-label="Name"
							onKeyDown={(e) => {
								e.stopPropagation();
								if (e.key === "Enter")
									commitRenameRef.current(row.path, e.currentTarget.value);
								if (e.key === "Escape") {
									renamingRef.current = undefined;
									setRenaming(undefined);
								}
							}}
							onBlur={(e) =>
								commitRenameRef.current(row.path, e.currentTarget.value)
							}
						/>
					) : (
						<span className="classicyFindFilesName">
							<img
								className="classicyFindFilesNameIcon"
								src={row.icon}
								alt=""
								draggable={false}
							/>
							<span>{row.name}</span>
						</span>
					),
			},
			{
				id: "folder",
				title: "In Folder",
				width: 150,
				accessor: (row) => row.folder.toLocaleLowerCase(),
				compare: (a, b) => byName(a.folder, b.folder) || byName(a.name, b.name),
				render: (row) => <span>{row.folder}</span>,
			},
			{
				id: "size",
				title: "Size",
				width: 60,
				align: "right",
				accessor: (row) => row.size ?? -1,
				compare: (a, b) =>
					(a.size ?? -1) - (b.size ?? -1) || byName(a.name, b.name),
				render: (row) => <span>{classicyFindFilesSize(row.size)}</span>,
			},
			{
				id: "type",
				title: "Type",
				width: 110,
				accessor: (row) => row.type.toLocaleLowerCase(),
				compare: (a, b) => byName(a.type, b.type) || byName(a.name, b.name),
				render: (row) => <span>{row.type}</span>,
			},
			{
				id: "modified",
				title: "Modified",
				width: 110,
				accessor: (row) => row.modified?.getTime() ?? 0,
				compare: (a, b) =>
					(a.modified?.getTime() ?? 0) - (b.modified?.getTime() ?? 0) ||
					byName(a.name, b.name),
				render: (row) => <span>{classicyFindFilesDate(row.modified)}</span>,
			},
		],
		[renaming],
	);

	const searched = results !== undefined || sourceFound !== undefined;
	const selectedPaths = useMemo(() => {
		if (selected.length === 0) return selected;
		const shown = new Set(rows.map((r) => r.path));
		return selected.filter((p) => shown.has(p));
	}, [selected, rows]);
	// The selection's files (a search source's results take Open alone).
	const selectedFiles = useMemo(
		() => selectedPaths.filter((p) => !p.startsWith(sourceRowPrefix)),
		[selectedPaths],
	);
	const first = selectedFiles[0];

	// The window's menus (shell32.dll's menu 303 under the shell's window
	// bar): File (the selection's commands, Open Containing Folder, Close),
	// Edit (Cut, Copy, Select All, Invert Selection), View (Arrange Icons),
	// Options (Case Sensitive).
	const appMenu = useMemo<ClassicyMenuItem[]>(
		() => [
			{
				id: `${FIND_FILE_APP_ID}_file`,
				title: "File",
				...(ak("F") !== undefined ? { accessKey: ak("F") } : {}),
				menuChildren: [
					...(first !== undefined
						? [...itemMenu(first, selectedFiles, false), { id: "spacer" }]
						: [
								{
									id: `${FIND_FILE_APP_ID}_file_open_folder`,
									title: "Open Containing Folder",
									...(ak("i") !== undefined ? { accessKey: ak("i") } : {}),
									disabled: true,
								},
								{ id: "spacer" },
							]),
					closeWindowMenuItemHelper(
						`${FIND_FILE_APP_ID}_file_close`,
						close,
						ak("C"),
					),
				],
			},
			{
				id: `${FIND_FILE_APP_ID}_edit`,
				title: "Edit",
				...(ak("E") !== undefined ? { accessKey: ak("E") } : {}),
				menuChildren: [
					classicyCutMenuItem(
						`${FIND_FILE_APP_ID}_edit`,
						ak,
						() => classicyCutItems(getFs(), selectedFiles),
						{ disabled: selectedFiles.length === 0, shortcut: true },
					),
					classicyCopyMenuItem(
						`${FIND_FILE_APP_ID}_edit`,
						ak,
						() => classicyCopyItems(getFs(), selectedFiles),
						{ disabled: selectedFiles.length === 0, shortcut: true },
					),
					{ id: "spacer" },
					{
						id: `${FIND_FILE_APP_ID}_edit_select_all`,
						title: "Select All",
						...(ak("A") !== undefined ? { accessKey: ak("A") } : {}),
						disabled: rows.length === 0,
						onClickFunc: () => setSelected(rows.map((r) => r.path)),
					},
					{
						id: `${FIND_FILE_APP_ID}_edit_invert`,
						title: "Invert Selection",
						...(ak("I") !== undefined ? { accessKey: ak("I") } : {}),
						disabled: rows.length === 0,
						onClickFunc: () => {
							const was = new Set(selected);
							setSelected(rows.map((r) => r.path).filter((p) => !was.has(p)));
						},
					},
				],
			},
			{
				id: `${FIND_FILE_APP_ID}_view`,
				title: "View",
				...(ak("V") !== undefined ? { accessKey: ak("V") } : {}),
				menuChildren: [
					{
						id: `${FIND_FILE_APP_ID}_view_arrange`,
						title: "Arrange Icons",
						...(ak("I") !== undefined ? { accessKey: ak("I") } : {}),
						menuChildren: (
							[
								["name", "by Name", "N"],
								["folder", "by In Folder", "F"],
								["size", "by Size", "S"],
								["type", "by Type", "T"],
								["modified", "by Modified", "M"],
							] as const
						).map(([key, label, letter]) => ({
							id: `${FIND_FILE_APP_ID}_view_arrange_${key}`,
							title: label,
							...(ak(letter) !== undefined ? { accessKey: ak(letter) } : {}),
							checked: sortKey === key,
							disabled: !searched,
							onClickFunc: () => {
								setSort({ key, desc: false });
								setArrangeSeq((n) => n + 1);
							},
						})),
					},
				],
			},
			{
				id: `${FIND_FILE_APP_ID}_options`,
				title: "Options",
				...(ak("O") !== undefined ? { accessKey: ak("O") } : {}),
				menuChildren: [
					{
						id: `${FIND_FILE_APP_ID}_options_case`,
						title: "Case Sensitive",
						...(ak("C") !== undefined ? { accessKey: ak("C") } : {}),
						checked: form.caseSensitive,
						onClickFunc: () => patch({ caseSensitive: !form.caseSensitive }),
					},
				],
			},
		],
		[
			ak,
			first,
			itemMenu,
			selectedFiles,
			close,
			getFs,
			rows,
			selected,
			sortKey,
			searched,
			form.caseSensitive,
			patch,
		],
	);

	const namedId = `${FIND_FILE_APP_ID}_named`;
	const containingId = `${FIND_FILE_APP_ID}_containing`;
	const lookInId = `${FIND_FILE_APP_ID}_look_in`;
	const ofTypeId = `${FIND_FILE_APP_ID}_of_type`;
	const sizeOpId = `${FIND_FILE_APP_ID}_size_operator`;
	const sizeId = `${FIND_FILE_APP_ID}_size`;
	const dateFieldId = `${FIND_FILE_APP_ID}_date_field`;
	const datesOff = !form.byDate;
	// Each range's controls, its static text included, dim with it.
	const betweenOff = datesOff || form.dateRange !== "between";
	const monthsOff = datesOff || form.dateRange !== "months";
	const daysOff = datesOff || form.dateRange !== "days";
	const dateGroupName = `${FIND_FILE_APP_ID}_date_range`;

	const nameAndLocation = (
		<div className="classicyFindFilesPage classicyFindFilesNamePage">
			<ClassicyControlLabel
				className="classicyFindFilesNamedLabel"
				label="Named:"
				labelFor={namedId}
				accessKey={ak("N")}
			/>
			<div
				className="classicyFindFilesNamed"
				ref={(el) => {
					namedRef.current = el?.querySelector("input") ?? null;
				}}
			>
				<ClassicyComboBox
					key={`named-${fieldsKey}`}
					id={namedId}
					options={namedHistory.map((n) => ({ value: n, label: n }))}
					prefillValue={form.named}
					filter={false}
					analyticsPrivate={true}
					onChangeFunc={(text) => patch({ named: text })}
					onSelectFunc={(value) => patch({ named: value })}
				/>
			</div>
			<ClassicyControlLabel
				className="classicyFindFilesContainingLabel"
				label="Containing text:"
				labelFor={containingId}
				accessKey={ak("C")}
			/>
			<ClassicyInput
				key={`containing-${fieldsKey}`}
				id={containingId}
				className="classicyFindFilesContaining"
				prefillValue={form.containing}
				analyticsPrivate={true}
				onChangeFunc={(e) => patch({ containing: e.target.value })}
				onEnterFunc={findNow}
			/>
			<ClassicyControlLabel
				className="classicyFindFilesLookInLabel"
				label="Look in:"
				labelFor={lookInId}
				accessKey={ak("L")}
			/>
			<div className="classicyFindFilesLookIn">
				<ClassicyComboBox
					key={`look-in-${fieldsKey}-${lookIn}`}
					id={lookInId}
					options={lookInChoices}
					prefillValue={lookInLabel}
					filter={false}
					analyticsPrivate={true}
					onSelectFunc={(value) => setLookIn(value as ClassicyFindLocation)}
					onChangeFunc={(text) => {
						// A path typed in: a folder of the tree is looked in.
						const choice = lookInChoices.find((c) => c.label === text);
						if (choice) setLookIn(choice.value as ClassicyFindLocation);
						else if (text.trim() !== "")
							// In the form paths are shown in (Windows 98's
							// `C:\Documents`), read back to the tree's path.
							setLookIn(
								classicyFindFolderLocation(
									parseClassicyDisplayPath(fs, text, packageId) ?? text.trim(),
								),
							);
					}}
				/>
			</div>
			<ClassicyButton
				className="classicyFindFilesBrowseButton"
				accessKey={ak("B")}
				onClickFunc={() => setBrowsing(true)}
			>
				Browse...
			</ClassicyButton>
			<ClassicyCheckbox
				id={`${FIND_FILE_APP_ID}_subfolders`}
				className="classicyFindFilesSubfolders"
				label="Include subfolders"
				accessKey={ak("s")}
				checked={subfolders}
				onClickFunc={setSubfolders}
			/>
		</div>
	);

	const date = (
		<div className="classicyFindFilesPage classicyFindFilesDatePage">
			<ClassicyRadioInput
				name={`${FIND_FILE_APP_ID}_date_mode`}
				className="classicyFindFilesDateMode"
				onClickFunc={(id) =>
					patch({ byDate: id === `${FIND_FILE_APP_ID}_date_find` })
				}
				inputs={[
					{
						id: `${FIND_FILE_APP_ID}_date_all`,
						label: "All files",
						accessKey: ak("A"),
						checked: !form.byDate,
					},
					{
						id: `${FIND_FILE_APP_ID}_date_find`,
						label: "Find all files",
						accessKey: ak("n"),
						checked: form.byDate,
					},
				]}
			/>
			<ClassicyPopUpMenu
				id={dateFieldId}
				className="classicyFindFilesDateField"
				disabled={datesOff}
				selected={form.dateField}
				// Classicy keeps no access date: "Last accessed" is dimmed.
				options={CLASSICY_FIND_FILES_DATE_FIELDS.map((f) => ({
					value: f.value,
					label: f.label,
					...(f.value === "accessed" ? { disabled: true } : {}),
				}))}
				onChangeFunc={(e) =>
					patch({
						dateField: e.target.value as ClassicyFindFilesForm["dateField"],
					})
				}
			/>
			<ClassicyRadioInput
				name={dateGroupName}
				className="classicyFindFilesDateRange"
				disabled={datesOff}
				onClickFunc={(id) =>
					patch({
						dateRange: id.slice(
							`${dateGroupName}_`.length,
						) as ClassicyFindFilesForm["dateRange"],
					})
				}
				inputs={[
					{
						id: `${dateGroupName}_between`,
						label: "between",
						accessKey: ak("b"),
						checked: form.dateRange === "between",
						disabled: datesOff,
					},
					{
						id: `${dateGroupName}_months`,
						label: "during the previous",
						accessKey: ak("s"),
						checked: form.dateRange === "months",
						disabled: datesOff,
					},
					{
						id: `${dateGroupName}_days`,
						label: "during the previous",
						accessKey: ak("d"),
						checked: form.dateRange === "days",
						disabled: datesOff,
					},
				]}
			/>
			<ClassicyDatePicker
				key={`from-${fieldsKey}`}
				id={`${FIND_FILE_APP_ID}_date_from`}
				className="classicyFindFilesDateFrom"
				utc={true}
				disabled={betweenOff}
				prefillValue={dayDate(form.from)}
				onChangeFunc={(d) => patch({ from: dateDay(d) })}
			/>
			<span
				className={classNames(
					"classicyFindFilesDateAnd",
					classicyStateClasses({ disabled: betweenOff }),
				)}
			>
				and
			</span>
			<ClassicyDatePicker
				key={`to-${fieldsKey}`}
				id={`${FIND_FILE_APP_ID}_date_to`}
				className="classicyFindFilesDateTo"
				utc={true}
				disabled={betweenOff}
				prefillValue={dayDate(form.to)}
				onChangeFunc={(d) => patch({ to: dateDay(d) })}
			/>
			<ClassicySpinner
				key={`months-${fieldsKey}`}
				id={`${FIND_FILE_APP_ID}_months`}
				className="classicyFindFilesMonths"
				minValue={1}
				maxValue={999}
				prefillValue={form.months}
				disabled={monthsOff}
				onChangeFunc={(e) => patch({ months: Number(e.target.value) || 1 })}
			/>
			<span
				className={classNames(
					"classicyFindFilesMonthsUnit",
					classicyStateClasses({ disabled: monthsOff }),
				)}
			>
				month(s)
			</span>
			<ClassicySpinner
				key={`days-${fieldsKey}`}
				id={`${FIND_FILE_APP_ID}_days`}
				className="classicyFindFilesDays"
				minValue={1}
				maxValue={999}
				prefillValue={form.days}
				disabled={daysOff}
				onChangeFunc={(e) => patch({ days: Number(e.target.value) || 1 })}
			/>
			<span
				className={classNames(
					"classicyFindFilesDaysUnit",
					classicyStateClasses({ disabled: daysOff }),
				)}
			>
				day(s)
			</span>
		</div>
	);

	const advanced = (
		<div className="classicyFindFilesPage classicyFindFilesAdvancedPage">
			<ClassicyControlLabel
				className="classicyFindFilesOfTypeLabel"
				label="Of type:"
				labelFor={ofTypeId}
				accessKey={ak("t")}
			/>
			<ClassicyPopUpMenu
				id={ofTypeId}
				className="classicyFindFilesOfType"
				selected={form.ofType}
				options={[
					{ value: "", label: CLASSICY_FIND_FILES_ALL_TYPES },
					...typeChoices,
				]}
				onChangeFunc={(e) => patch({ ofType: e.target.value })}
			/>
			<ClassicyControlLabel
				className="classicyFindFilesSizeLabel"
				label="Size is:"
				labelFor={sizeOpId}
				accessKey={ak("S")}
			/>
			<ClassicyPopUpMenu
				id={sizeOpId}
				className="classicyFindFilesSizeOperator"
				selected={form.sizeOperator}
				options={CLASSICY_FIND_FILES_SIZE_OPERATORS.map((o) => ({
					value: o.value,
					label: o.label,
				}))}
				onChangeFunc={(e) =>
					patch({
						sizeOperator: e.target
							.value as ClassicyFindFilesForm["sizeOperator"],
					})
				}
			/>
			<ClassicySpinner
				key={`size-${fieldsKey}`}
				id={sizeId}
				className="classicyFindFilesSize"
				minValue={0}
				maxValue={99_999_999}
				prefillValue={form.sizeKb}
				disabled={form.sizeOperator === ""}
				onChangeFunc={(e) => patch({ sizeKb: Number(e.target.value) || 0 })}
			/>
			<span
				className={classNames(
					"classicyFindFilesSizeUnit",
					classicyStateClasses({ disabled: form.sizeOperator === "" }),
				)}
			>
				KB
			</span>
		</div>
	);

	return (
		<>
			<ClassicyWindow
				id={FIND_FILE_WINDOW_ID}
				appId={FIND_FILE_APP_ID}
				className="classicyFindFilesWindow"
				title={title}
				icon={identity.icon}
				closable={true}
				resizable={searched}
				zoomable={true}
				collapsable={true}
				scrollable={false}
				initialSize={[0, 0]}
				initialPosition={[60, 40]}
				appMenu={appMenu}
				onCloseFunc={() => {
					searchRef.current?.abort();
					listingRef.current?.cancel();
					dispatch(quit);
				}}
				initialFocusRef={namedRef}
				header={
					searched ? (
						<>
							<span className="classicyWindowStatusPart">
								{classicyFindFilesFound(
									running || listing ? progress : rows.length,
								)}
							</span>
							<span className="classicyWindowStatusPart">
								{!running && monitored ? CLASSICY_FIND_FILES_MONITORING : ""}
							</span>
						</>
					) : undefined
				}
				headerVariant={searched ? "status" : undefined}
			>
				<div
					className={classNames(
						"classicyFindFiles",
						searched && "classicyFindFilesSearched",
					)}
				>
					<div className="classicyFindFilesTop">
						{/* Enter in a page's field is Find Now, the default button
						    (the sources' page keeps its own form's Search). */}
						{/* biome-ignore lint/a11y/noStaticElementInteractions: Enter from the fields inside */}
						<div
							className="classicyFindFilesForm"
							onKeyDown={(e) => {
								if (
									e.key !== "Enter" ||
									e.defaultPrevented ||
									e.altKey ||
									running ||
									onSourcesPage ||
									(e.target as HTMLElement).tagName !== "INPUT"
								)
									return;
								e.preventDefault();
								findNow();
							}}
						>
							<ClassicyTabs
								className="classicyFindFilesTabs"
								tabs={[
									{ title: "Name & Location", children: nameAndLocation },
									{ title: "Date", children: date },
									{ title: "Advanced", children: advanced },
									...(sources.length > 0
										? [
												{
													title: labels.tab,
													children: (
														<div className="classicyFindFilesPage classicyFindFilesSourcesPage">
															<FindFileChannelsForm
																sources={sources}
																off={channelsOff}
																onToggle={(id, on) =>
																	setChannelsOff((prev) =>
																		on
																			? prev.filter((x) => x !== id)
																			: [...prev, id],
																	)
																}
																words={words}
																onWordsChange={setWords}
																running={running}
																onSearch={searchSources}
																onStop={stop}
																sitesLabel={labels.sites}
															/>
														</div>
													),
												},
											]
										: []),
								]}
								onTabChange={setTab}
							/>
						</div>
						<div className="classicyFindFilesButtons">
							<ClassicyButton
								isDefault={true}
								accessKey={ak("i")}
								disabled={running}
								onClickFunc={findNow}
							>
								Find Now
							</ClassicyButton>
							<ClassicyButton
								accessKey={ak("p")}
								disabled={!running}
								onClickFunc={stop}
							>
								Stop
							</ClassicyButton>
							<ClassicyButton
								accessKey={ak("w")}
								onClickFunc={() => {
									if (searched) setConfirmNew(true);
									else newSearch();
								}}
							>
								New Search
							</ClassicyButton>
							<div
								className={classNames(
									"classicyFindFilesAnimation",
									running && "classicyFindFilesAnimationRunning",
								)}
								data-classicy-part="find-animation"
								role="img"
								aria-label={running ? "Searching" : "Search"}
							/>
						</div>
					</div>
					{searched && (
						// biome-ignore lint/a11y/noStaticElementInteractions: the list's keys and menu; the table inside is the focus target
						<div
							className="classicyFindFilesResults"
							onContextMenu={onResultsContextMenu}
							onKeyDown={onResultsKeyDown}
							onKeyDownCapture={onResultsKeyDownCapture}
							onDoubleClickCapture={onResultsDoubleClickCapture}
						>
							<ClassicyTable
								key={arrangeSeq}
								columns={columns}
								rows={rows}
								windowed={true}
								defaultSort={{ columnId: sort.key, desc: sort.desc }}
								getRowId={(row) => row.path}
								selectionMode="multi"
								selected={selectedPaths}
								onSelectionChange={setSelected}
								onActivateRow={(id) => open([id])}
								onActivateSelection={(ids) => open(ids)}
								headerPlacement="aboveList"
								onSortChange={(next) => {
									if (next)
										setSort({
											key: next.columnId as FindFilesSortKey,
											desc: next.desc,
										});
								}}
							/>
						</div>
					)}
				</div>
			</ClassicyWindow>
			{browsing && (
				<FindFilesBrowseForFolder
					appId={FIND_FILE_APP_ID}
					fs={fs}
					initialPath={lookInFolder}
					onChoose={(path) => {
						setBrowsing(false);
						setLookIn(classicyFindFolderLocation(path));
					}}
					onCancel={() => setBrowsing(false)}
				/>
			)}
			{confirmNew && (
				<ClassicyAlert
					id={`${FIND_FILE_APP_ID}_new_search`}
					appId={FIND_FILE_APP_ID}
					alertType="caution"
					title={title}
					label="This will clear your current search."
					defaultButtonId="ok"
					buttons={[
						{ id: "ok", label: "OK", role: "default", onClick: newSearch },
						{
							id: "cancel",
							label: "Cancel",
							role: "cancel",
							onClick: () => setConfirmNew(false),
						},
					]}
					onClose={() => setConfirmNew(false)}
				/>
			)}
		</>
	);
};
