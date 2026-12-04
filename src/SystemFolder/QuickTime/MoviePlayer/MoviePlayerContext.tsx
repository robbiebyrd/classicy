import { z } from "zod";
import { openApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { focusClassicyReopenedWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyDocumentReopen";
import {
	isMoviePlayerData,
	MoviePlayerAppInfo,
	type MoviePlayerData,
	MoviePlayerDataSchema,
	type MoviePlayerOpenFile,
	MoviePlayerOpenFileSchema,
	moviePlayerDocumentKey,
	moviePlayerWindowId,
} from "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerUtils";
import { recordClassicyRecentDocument } from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";

export type ClassicyQuickTimeDocument = {
	url: string;
	name?: string;
	options?: object;
	icon?: string;
	type?: "video" | "audio" | "image";
};

type classicyQuickTimeEvent = {
	type: string;
	document?: ClassicyQuickTimeDocument;
	documents?: ClassicyQuickTimeDocument[];
	path?: string;
};

export const classicyQuickTimeMoviePlayerEventHandler = (
	ds: ClassicyStore,
	action: classicyQuickTimeEvent,
) => {
	const { id: appId } = MoviePlayerAppInfo;

	if (!ds.System.Manager.Applications.apps[appId]) return ds;

	const rawData = ds.System.Manager.Applications.apps[appId].data ?? {};
	if (!isMoviePlayerData(rawData)) {
		ds.System.Manager.Applications.apps[appId].data = { openFiles: [] };
	}
	const appData = ds.System.Manager.Applications.apps[appId]
		.data as MoviePlayerData;

	// Each open document's key: a path string is known by its path, a URL
	// object by its URL (a path string used to map to nothing, so a second
	// one was skipped as already open).
	const openDocKeys = appData.openFiles.map(moviePlayerDocumentKey);

	switch (action.type) {
		case "ClassicyAppMoviePlayerOpenDocument": {
			if (!action.document) {
				break;
			}
			const document = action.document as unknown as MoviePlayerOpenFile;
			const key = moviePlayerDocumentKey(document);
			if (!openDocKeys.includes(key)) {
				appData.openFiles = [...appData.openFiles, document];
				// A document open: its window opens as it mounts; a
				// file-system path is remembered under Recent Documents.
				openApp(
					ds,
					MoviePlayerAppInfo.id,
					MoviePlayerAppInfo.name,
					MoviePlayerAppInfo.icon,
					// Its window: a document is a URL object; one given as a path
					// string (untyped callers) is a file-system path.
					typeof document === "string"
						? { document, windows: [moviePlayerWindowId(key)] }
						: { windows: [moviePlayerWindowId(key)] },
				);
			}
			break;
		}
		case "ClassicyAppMoviePlayerOpenDocuments": {
			const docs = action.documents?.filter(
				(doc, index, all) =>
					!openDocKeys.includes(moviePlayerDocumentKey(doc)) &&
					all.findIndex(
						(other) =>
							moviePlayerDocumentKey(other) === moviePlayerDocumentKey(doc),
					) === index,
			);
			if (!docs) {
				break;
			}
			appData.openFiles = [...appData.openFiles, ...docs];
			openApp(
				ds,
				MoviePlayerAppInfo.id,
				MoviePlayerAppInfo.name,
				MoviePlayerAppInfo.icon,
				{
					windows: docs.map((doc) =>
						moviePlayerWindowId(moviePlayerDocumentKey(doc)),
					),
				},
			);
			for (const doc of docs) recordClassicyRecentDocument(ds, doc);
			break;
		}
		case "ClassicyAppMoviePlayerCloseDocument": {
			if (!action.document) {
				break;
			}
			appData.openFiles = appData.openFiles.filter(
				(p) => typeof p === "string" || p.url !== action.document?.url,
			);
			break;
		}
		// Opened from Finder via a ClassicyFileSystem path — resolved to an
		// actual video/audio source (url or _data) at render time in MoviePlayer.tsx.
		case "ClassicyAppMoviePlayerOpenFile": {
			if (!action.path) break;
			const wasOpen = appData.openFiles.includes(action.path);
			if (!wasOpen) {
				appData.openFiles = [...appData.openFiles, action.path];
			}
			// Opening an already-open file still brings the app forward, as
			// the generic OpenFile handler does, and under
			// `document.reopenActivates` the file's own window with it.
			openApp(
				ds,
				MoviePlayerAppInfo.id,
				MoviePlayerAppInfo.name,
				MoviePlayerAppInfo.icon,
				{ document: action.path, windows: [moviePlayerWindowId(action.path)] },
			);
			focusClassicyReopenedWindow(
				ds,
				appId,
				`${appId}_MoviePlayer_${action.path}`,
				wasOpen,
			);
			break;
		}
		case "ClassicyAppMoviePlayerCloseFile": {
			appData.openFiles = appData.openFiles.filter((p) => p !== action.path);
			break;
		}
	}
	return ds;
};

// Self-register so the kernel router can dispatch ClassicyAppMoviePlayer* events
// without a hard-wired import. registerApp also records the manifest (action
// and state shapes with commentary) for balloon help, discovery, and dev-mode
// kernel state validation.
registerApp({
	id: MoviePlayerAppInfo.id,
	description: "QuickTime movie and audio player.",
	prefix: "ClassicyAppMoviePlayer",
	handler: classicyQuickTimeMoviePlayerEventHandler,
	actions: {
		ClassicyAppMoviePlayerOpenDocument: {
			description: "Open a media document in a new player window.",
			params: z.object({
				document: MoviePlayerOpenFileSchema.describe(
					"The media document to open.",
				),
			}),
		},
		ClassicyAppMoviePlayerOpenDocuments: {
			description: "Open several media documents at once.",
			params: z.object({
				documents: z
					.array(MoviePlayerOpenFileSchema)
					.describe("The media documents to open."),
			}),
		},
		ClassicyAppMoviePlayerCloseDocument: {
			description: "Close the player window for a media document.",
			params: z.object({
				document: MoviePlayerOpenFileSchema.describe(
					"The media document to close, matched by url.",
				),
			}),
		},
		ClassicyAppMoviePlayerOpenFile: {
			description: "Open a media file from the file system by path.",
			params: z.object({
				path: z.string().describe("Path of the media file to open."),
			}),
		},
		ClassicyAppMoviePlayerCloseFile: {
			description: "Close the player window for a file-system path.",
			params: z.object({
				path: z.string().describe("Path of the media file to close."),
			}),
		},
	},
	state: MoviePlayerDataSchema,
});
