// The Finder's answer to a document no application opens (fix round 3 of the
// feature-review integration, re-review 2, R2-2). Mac OS 8.1 put the Finder
// in front with Mac OS Easy Open's dialog, "Could not find the application
// program that created the document named “…” .", and a list of applications
// to open it with (Infinite Mac); Classicy queued the document on the
// Finder's own record, which drew a stub window showing its path. The
// reducer side: what an open asks, what the dialog's Open and Cancel do, and
// that the question is never saved.
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ClassicyActionTrust } from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust";
import {
	type ActionMessage,
	type ClassicyStore,
	classicyDesktopStateEventReducer,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { sanitizeStateForPersistence } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { classicyFinderCanOpenWith } from "@/SystemFolder/Finder/FinderContext";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { ensureClassicyTrash } from "@/SystemFolder/SystemResources/File/ClassicyTrash";

const DOC = "Macintosh HD:Users:Shared";

const apps = (ds: ClassicyStore) => ds.System.Manager.Applications.apps;
const finderData = (ds: ClassicyStore) =>
	apps(ds)["Finder.app"].data as Record<string, unknown>;

const reduce = (
	ds: ClassicyStore,
	action: ActionMessage,
	trust: ClassicyActionTrust = "trusted",
): ClassicyStore =>
	produce(ds, (draft) => {
		classicyDesktopStateEventReducer(draft, action, trust);
	});

// A host application with its own OpenFile case.
registerApp({
	id: "ChoicePad.app",
	description: "A host note pad.",
	prefix: "ClassicyAppChoicePad",
	handler: (ds, action) => {
		if (action.type === "ClassicyAppChoicePadOpenFile") {
			const app = ds.System.Manager.Applications.apps["ChoicePad.app"];
			app.data = { ...app.data, lastOpened: action.path };
		}
		return ds;
	},
	actions: {
		ClassicyAppChoicePadOpenFile: { description: "Open a note." },
	},
});

/** The default store, another app in front, plus these app records. */
const store = (
	records: Record<string, { name: string; handlesFileTypes?: T[] }> = {},
): ClassicyStore =>
	produce(DefaultAppManagerState, (draft) => {
		for (const [id, r] of Object.entries(records)) {
			draft.System.Manager.Applications.apps[id] = {
				id,
				name: r.name,
				icon: "",
				windows: {},
				open: false,
				data: {},
				...(r.handlesFileTypes ? { handlesFileTypes: r.handlesFileTypes } : {}),
			};
		}
		draft.System.Manager.Applications.apps["Finder.app"].focused = false;
		draft.System.Manager.Applications.focusedAppId = "FindFile.app";
	});

const openFile = (ds: ClassicyStore, type: T, path: string) =>
	reduce(ds, {
		type: "ClassicyAppFinderOpenFile",
		file: { _type: type },
		path,
	});

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
	warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
	warn.mockRestore();
});

describe("a document no application opens", () => {
	it("brings the Finder forward with its question, and opens nothing", () => {
		const result = openFile(store(), T.File, DOC);
		expect(finderData(result).openWith).toEqual({ path: DOC });
		expect(result.System.Manager.Applications.focusedAppId).toBe("Finder.app");
		expect(finderData(result).openFiles).toBeUndefined();
		expect(
			getAppWindow(apps(result)["Finder.app"], `Finder.app_file_${DOC}`),
		).toBeUndefined();
		expect(result.System.Manager.Desktop.errorDialog ?? null).toBeNull();
	});

	it("asks for a type no application registered at all", () => {
		const ds = produce(store(), (draft) => {
			delete (
				draft.System.Manager.Applications.fileTypeHandlers as Partial<
					Record<T, string>
				>
			)[T.Audio];
		});
		const result = openFile(ds, T.Audio, "Macintosh HD:Music:song.aiff");
		expect(finderData(result).openWith).toEqual({
			path: "Macintosh HD:Music:song.aiff",
		});
		expect(result.System.Manager.Desktop.errorDialog ?? null).toBeNull();
	});

	// The tree's own entries, as `fs.resolve` gives them: the Trash is a
	// `_system` folder, which got the system-file alert (finding 28, C7).
	it.each([
		["a folder", "Macintosh HD:Documents"],
		["a disk", "Macintosh HD"],
		["the Trash", "Trash"],
	])("opens %s in its Finder window, in front, never the question", (_l, path) => {
		const fs = new ClassicyFileSystem();
		ensureClassicyTrash(fs);
		const file = fs.resolve(path);
		expect(file).toBeDefined();
		const result = reduce(store(), {
			type: "ClassicyAppFinderOpenFile",
			file,
			path,
		});
		expect(finderData(result).openWith).toBeUndefined();
		expect(finderData(result).openPaths).toContain(path);
		expect(finderData(result).openFiles).toBeUndefined();
		expect(result.System.Manager.Desktop.errorDialog ?? null).toBeNull();
		expect(result.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("still answers a system file with the system-file alert", () => {
		const result = reduce(store(), {
			type: "ClassicyAppFinderOpenFile",
			file: { _type: T.File, _system: true },
			path: "Macintosh HD:System Folder:System",
		});
		expect(result.System.Manager.Desktop.errorDialog?.message).toBe(
			"This file is used by the system software. It cannot be opened.",
		);
		expect(finderData(result).openWith).toBeUndefined();
	});
});

describe("the question's Open", () => {
	it("opens the document in the chosen application's own OpenFile case", () => {
		const asked = openFile(
			store({ "ChoicePad.app": { name: "ChoicePad" } }),
			T.File,
			DOC,
		);
		const result = reduce(asked, {
			type: "ClassicyAppFinderOpenWith",
			path: DOC,
			app: { id: "ChoicePad.app" },
		});
		expect(apps(result)["ChoicePad.app"].data?.lastOpened).toBe(DOC);
		expect(finderData(result).openWith).toBeUndefined();
	});

	it("queues it for an application that registered the file types it opens (SimpleText's way)", () => {
		const asked = openFile(
			store({ "Pad.app": { name: "Pad", handlesFileTypes: [T.TextFile] } }),
			T.File,
			DOC,
		);
		const result = reduce(asked, {
			type: "ClassicyAppFinderOpenWith",
			path: DOC,
			app: { id: "Pad.app" },
		});
		expect(apps(result)["Pad.app"].data?.openFiles).toEqual([DOC]);
		expect(apps(result)["Pad.app"].open).toBe(true);
		expect(result.System.Manager.Applications.focusedAppId).toBe("Pad.app");
		expect(finderData(result).openWith).toBeUndefined();
	});

	it.each([
		["the Finder itself", "Finder.app"],
		["an application that opens no documents", "Plain.app"],
		["an application with no record", "Gone.app"],
	])("refuses %s, and closes the question", (_l, id) => {
		const asked = openFile(
			store({ "Plain.app": { name: "Plain" } }),
			T.File,
			DOC,
		);
		const result = reduce(asked, {
			type: "ClassicyAppFinderOpenWith",
			path: DOC,
			app: { id },
		});
		expect(finderData(result).openWith).toBeUndefined();
		expect(finderData(result).openFiles).toBeUndefined();
		expect(apps(result)["Plain.app"].data?.openFiles).toBeUndefined();
		expect(warn).toHaveBeenCalled();
	});
});

describe("the question's Cancel", () => {
	it("closes it, opening nothing, the Finder still in front", () => {
		const asked = openFile(
			store({ "ChoicePad.app": { name: "ChoicePad" } }),
			T.File,
			DOC,
		);
		const result = reduce(asked, { type: "ClassicyAppFinderOpenWithCancel" });
		expect(finderData(result).openWith).toBeUndefined();
		expect(apps(result)["ChoicePad.app"].data?.lastOpened).toBeUndefined();
		expect(result.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});
});

describe("which applications the Finder can hand a document", () => {
	it("is one with its own OpenFile or registered file types, never the Finder", () => {
		const ds = store({
			"ChoicePad.app": { name: "ChoicePad" },
			"Pad.app": { name: "Pad", handlesFileTypes: [T.TextFile] },
			"Plain.app": { name: "Plain" },
		});
		expect(classicyFinderCanOpenWith(ds, "ChoicePad.app")).toBe(true);
		expect(classicyFinderCanOpenWith(ds, "Pad.app")).toBe(true);
		expect(classicyFinderCanOpenWith(ds, "Plain.app")).toBe(false);
		expect(classicyFinderCanOpenWith(ds, "Finder.app")).toBe(false);
		expect(classicyFinderCanOpenWith(ds, "Gone.app")).toBe(false);
	});
});

describe("persistence", () => {
	it("never saves the question", () => {
		const asked = openFile(store(), T.File, DOC);
		const saved = sanitizeStateForPersistence(asked);
		expect(
			(saved.System.Manager.Applications.apps["Finder.app"].data ??
				{}) as Record<string, unknown>,
		).not.toHaveProperty("openWith");
	});
});
