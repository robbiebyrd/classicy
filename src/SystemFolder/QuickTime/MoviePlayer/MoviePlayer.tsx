import sampleMovie from "@vid/quicktime/sample.mp4?no-inline";
import {
	type FC as FunctionalComponent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
} from "react";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { classicyWindowPagePath } from "@/SystemFolder/SystemResources/Analytics/ClassicyAnalyticsPath";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeAllWindowsMenuItemHelper,
	closeWindowMenuItemHelper,
	quitMenuItemHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { useClassicyDocumentOpenFailureAlert } from "@/SystemFolder/SystemResources/File/ClassicyDocumentOpenFailure.internal";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { resolveFileSystemEntrySource } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContentResolver";
import { useClassicyFileSystemAccessor } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { useResolvedMediaSource } from "@/SystemFolder/SystemResources/File/useResolvedMediaSource";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import { QuickTimeVideoEmbed } from "@/SystemFolder/SystemResources/QuickTime/QuickTimeMovieEmbed";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import {
	isMoviePlayerData,
	MoviePlayerAppInfo,
	type MoviePlayerOpenFile,
	moviePlayerWindowId,
} from "./MoviePlayerUtils";

/** Handled by the Movie Player reducer (`MoviePlayerContext.tsx`). A literal,
 *  never built from the app's name. */
const CLOSE_FILE = "ClassicyAppMoviePlayerCloseFile";

type ResolvedMovieDocument = {
	key: string;
	path?: string;
	title: string;
	icon?: string;
	url?: string;
	data?: string;
	mimeType?: string;
	type: "audio" | "video";
	options?: object;
	subtitlesUrl?: string;
};

function resolveMovieDocument(
	entry: MoviePlayerOpenFile,
	fs: ClassicyFileSystem,
): ResolvedMovieDocument {
	if (typeof entry === "string") {
		const fsEntry = fs.resolve(entry);
		const source = resolveFileSystemEntrySource(fsEntry);
		return {
			key: entry,
			path: entry,
			title: entry.split(":").pop() || entry,
			icon: fsEntry?._icon,
			url: source.kind === "url" ? source.url : undefined,
			data: source.kind === "data" ? source.data : undefined,
			mimeType: fsEntry?._mimeType,
			type:
				fsEntry?._type === ClassicyFileSystemEntryFileType.Audio
					? "audio"
					: "video",
		};
	}
	return {
		key: entry.url,
		title: entry.name ?? entry.url,
		icon: entry.icon,
		url: entry.url,
		type: entry.type === "audio" ? "audio" : "video",
		options: entry.options,
		subtitlesUrl: entry.subtitlesUrl,
	};
}

const MoviePlayerVideo: FunctionalComponent<{
	appId: string;
	/** The document's window, whose focus turns the embed's shortcuts on. */
	windowId: string;
	name: string;
	url?: string;
	data?: string;
	mimeType?: string;
	type: "audio" | "video";
	options?: object;
	subtitlesUrl?: string;
	/** The document's contents could not be read. */
	onFailed?: () => void;
}> = ({
	appId,
	windowId,
	name,
	url,
	data,
	mimeType,
	type,
	options,
	subtitlesUrl,
	onFailed,
}) => {
	const src = useResolvedMediaSource(url, data, mimeType, onFailed);
	if (!src) {
		return null;
	}
	return (
		<QuickTimeVideoEmbed
			appId={appId}
			// The window is named after the document's key (#306); `src` is the
			// resolved URL — an object or data URL for a file — so the default
			// id built from it would never match and the shortcuts never fire.
			windowId={windowId}
			name={name}
			url={src}
			options={options}
			type={type}
			subtitlesUrl={subtitlesUrl}
			controlsDocked={true}
		/>
	);
};

export const MoviePlayer: FunctionalComponent = () => {
	const { name: appName, id: appId } = MoviePlayerAppInfo;
	const appIcon = useClassicyAsset("icons", "system.quicktime.player") ?? "";
	const defaultDocumentIcon =
		useClassicyAsset("icons", "system.quicktime.movie") ?? "";

	const desktopEventDispatch = useAppManagerDispatch();
	const appData = useAppManager(
		(s) => s.System.Manager.Applications.apps[appId]?.data,
	);
	const appOpen = useAppManager(
		(s) => s.System.Manager.Applications.apps[appId]?.open,
	);
	// Set from a launch (open after not open) until its windows have
	// registered: a Quit and a relaunch in one tick never render the app
	// closed, so the launch itself starts the sample check again.
	const launching = useAppManager(
		(s) => s.System.Manager.Applications.apps[appId]?.launching === true,
	);

	// The desktop's file system (its storage key: fileSystemStorageKey).
	const getFileSystem = useClassicyFileSystemAccessor();
	const fs = useMemo(() => getFileSystem(), [getFileSystem]);

	const rawAppData = appData ?? {};
	const movieData = isMoviePlayerData(rawAppData) ? rawAppData : null;
	const openFiles: MoviePlayerOpenFile[] = movieData?.openFiles ?? [];
	const openDocuments = useMemo(
		() => openFiles.map((entry) => resolveMovieDocument(entry, fs)),
		[openFiles, fs],
	);

	// Load the demo video only the first time the app opens (and only if no
	// files were already open then). Once that check has happened, closing
	// all windows later must leave the app open with zero windows, not
	// reload the demo.
	const hasCheckedInitialLoadRef = useRef(false);
	useEffect(() => {
		// A quit ends the check: a later launch is a launch, and loads the
		// demo again when it opens no document (story 0226-a6f).
		if (!appOpen) {
			hasCheckedInitialLoadRef.current = false;
			return;
		}
		if (launching) hasCheckedInitialLoadRef.current = false;
		if (hasCheckedInitialLoadRef.current) return;
		hasCheckedInitialLoadRef.current = true;
		if (!movieData?.openFiles || movieData.openFiles.length === 0) {
			desktopEventDispatch({
				type: "ClassicyAppMoviePlayerOpenDocuments",
				documents: [
					{
						url: sampleMovie,
						name: "Quick Time",
						icon: defaultDocumentIcon,
						options: {},
						type: "video",
					},
				],
			});
		}
	}, [
		appOpen,
		launching,
		movieData?.openFiles,
		desktopEventDispatch,
		defaultDocumentIcon,
	]);

	const closeFile = useCallback(
		(path: string) => {
			desktopEventDispatch({
				type: CLOSE_FILE,
				app: { id: appId },
				path,
			});
		},
		[desktopEventDispatch],
	);

	const windowEntries = useMemo(
		() =>
			openDocuments.map((doc) => ({
				doc,
				windowId: moviePlayerWindowId(doc.key),
			})),
		[openDocuments],
	);

	const closeWindow = useClassicyWindowClose(appId);
	// A document whose contents cannot be read (any document reaches Movie
	// Player through the Finder's Easy Open dialog): its window closes and
	// Movie Player says so in its own alert, in front (findings 8, 27, C6).
	const openFailure = useClassicyDocumentOpenFailureAlert(appId);
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		appId,
		appName,
		appIcon,
	);
	// The menus' access keys under a package that has them (WIG Appendix B
	// Table B.5: File F, About A, Close C, Help H; Quit unmarked).
	const ak = useClassicyBundledAccessKeys();

	const closeDocAction = useCallback(
		(doc: ResolvedMovieDocument) =>
			doc.path
				? {
						type: CLOSE_FILE,
						app: { id: appId },
						path: doc.path,
					}
				: {
						type: "ClassicyAppMoviePlayerCloseDocument",
						document: { url: doc.url, name: doc.title, icon: doc.icon },
					},
		[],
	);

	const buildAppMenu = useCallback(
		(windowId: string, doc: ResolvedMovieDocument) => [
			{
				id: `${windowId}_file`,
				title: "File",
				accessKey: ak("f"),
				menuChildren: [
					closeWindowMenuItemHelper(
						`${windowId}_close_window`,
						() => closeWindow(windowId, closeDocAction(doc)),
						ak("c"),
					),
					closeAllWindowsMenuItemHelper(`${appId}_close_all_windows`, () => {
						for (const entry of windowEntries) {
							closeWindow(entry.windowId, closeDocAction(entry.doc));
						}
					}),
					quitMenuItemHelper(appId, appName, appIcon, ak("")),
				],
			},
			{
				id: `${windowId}_help`,
				title: "Help",
				accessKey: ak("h"),
				menuChildren: [aboutMenuItem],
			},
		],
		[closeWindow, closeDocAction, windowEntries, aboutMenuItem, appIcon, ak],
	);

	return (
		<ClassicyApp
			id={appId}
			name={appName}
			icon={appIcon}
			showDesktopIcon={false}
			handlesFileTypes={[
				ClassicyFileSystemEntryFileType.Video,
				ClassicyFileSystemEntryFileType.Audio,
			]}
			handlesOwnFiles={true}
		>
			{windowEntries.map(({ doc, windowId }) => (
				<ClassicyWindow
					key={windowId}
					id={windowId}
					title={doc.title}
					icon={doc.icon || undefined}
					minimumSize={[300, 60]}
					appId={appId}
					closable={true}
					resizable={true}
					zoomable={true}
					// A movie is not a document the bars would scroll: the picture
					// and its controller fit the window at any size, so the window
					// never scrolls and draws no bars, under every package
					// (QuickTime Player and Windows 98's Media Player alike).
					scrollable={false}
					collapsable={false}
					initialSize={[400, 100]}
					initialPosition={[300, 50]}
					modal={false}
					// windowId embeds doc.key, which is a filesystem path or a
					// consumer-supplied URL. A relative URL carries no separator for
					// the path deriver's collapse rule to catch, so the document
					// name would land in the analytics path. Only this component
					// knows that segment is user data, so it overrides the path with
					// a code-authored token.
					analyticsPath={classicyWindowPagePath(appId, doc.type)}
					appMenu={buildAppMenu(windowId, doc)}
					onCloseFunc={() =>
						doc.path
							? closeFile(doc.path)
							: desktopEventDispatch({
									type: "ClassicyAppMoviePlayerCloseDocument",
									document: { url: doc.url, name: doc.title, icon: doc.icon },
								})
					}
				>
					<MoviePlayerVideo
						appId={appId}
						windowId={windowId}
						name={doc.title}
						url={doc.url}
						data={doc.data}
						mimeType={doc.mimeType}
						type={doc.type}
						options={doc.options}
						subtitlesUrl={doc.subtitlesUrl}
						onFailed={() => {
							openFailure.report(doc.title);
							closeWindow(windowId, closeDocAction(doc));
						}}
					/>
				</ClassicyWindow>
			))}
			{openFailure.alert}
			{aboutWindow}
		</ClassicyApp>
	);
};
