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
import {
	adoptPersistedClassicyState,
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	classicyEasyOpenKind,
	classicyEasyOpenSettings,
	classicyFinderCanOpenWith,
	classicyFinderEventHandler,
	classicyFinderOpenWithOffered,
} from "@/SystemFolder/Finder/FinderContext";
import { markClassicyAppMounted } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { ensureClassicyTrash } from "@/SystemFolder/SystemResources/File/ClassicyTrash";

const DOC = "Macintosh HD:Users:Shared";

const apps = (ds: ClassicyStore) => ds.System.Manager.Applications.apps;
const finderData = (ds: ClassicyStore) =>
	apps(ds)["Finder.app"].data as Record<string, unknown>;
/** The document the Finder's question is about, if it asks. */
const askedPath = (ds: ClassicyStore) =>
	(finderData(ds).openWith as { path?: string } | undefined)?.path;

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
		expect(finderData(result).openWith).toEqual({
			path: DOC,
			kind: `${T.File}|`,
		});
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
			kind: `${T.Audio}|`,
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

// Finder round 3, finder 2: Mac OS Easy Open in full, as Mac OS 8.1 with its
// defaults behaves (Infinite Mac, the reviewer's captures b4-reopen,
// c5-opencopy, shotsC/c2-open, d3-eo, d4-del, d6-reask, k7-dialog): the
// application chosen for a kind of document opens the next one without a
// question while it is offered; the one application that can open a
// document opens it at once; 'Always show dialog box' asks with the
// remembered application selected; Delete Preferences… forgets.
describe("Mac OS Easy Open's preferences", () => {
	const COPY = "Macintosh HD:Users:Shared copy";
	const OTHER = "Macintosh HD:Users:Notes";
	let unmount: (() => void)[] = [];
	const mount = (...ids: string[]) => {
		for (const id of ids) unmount.push(markClassicyAppMounted(id));
	};
	afterEach(() => {
		for (const u of unmount) u();
		unmount = [];
	});
	const twoApps = () =>
		store({
			"ChoicePad.app": { name: "ChoicePad" },
			"Pad.app": { name: "Pad", handlesFileTypes: [T.TextFile] },
		});
	const openKind = (
		ds: ClassicyStore,
		path: string,
		file: Record<string, unknown> = { _type: T.File, _creator: "Blpt" },
		trust: ClassicyActionTrust = "trusted",
	) => reduce(ds, { type: "ClassicyAppFinderOpenFile", file, path }, trust);
	const chosen = (ds: ClassicyStore, id: string, path = DOC) =>
		reduce(openKind(ds, path), {
			type: "ClassicyAppFinderOpenWith",
			path,
			app: { id },
		});

	it("remembers the application chosen for the document's kind", () => {
		mount("ChoicePad.app", "Pad.app");
		const asked = openKind(twoApps(), DOC);
		expect(finderData(asked).openWith).toEqual({
			path: DOC,
			kind: `${T.File}|Blpt`,
		});
		const result = reduce(asked, {
			type: "ClassicyAppFinderOpenWith",
			path: DOC,
			app: { id: "ChoicePad.app" },
		});
		expect(finderData(result).openWithChoices).toEqual({
			[`${T.File}|Blpt`]: "ChoicePad.app",
		});
		expect(classicyEasyOpenKind({ _type: T.File, _creator: "Blpt" })).toBe(
			`${T.File}|Blpt`,
		);
		expect(classicyEasyOpenKind({ _type: T.File })).toBe(`${T.File}|`);
	});

	it("opens the next document of that kind, and a copy, in it without asking", () => {
		mount("ChoicePad.app", "Pad.app");
		const remembered = chosen(twoApps(), "ChoicePad.app");
		// Another application in front, as when the Finder opens it again.
		const away = produce(remembered, (draft) => {
			draft.System.Manager.Applications.focusedAppId = "FindFile.app";
			draft.System.Manager.Applications.apps["ChoicePad.app"].data = {};
		});
		const again = openKind(away, DOC);
		expect(finderData(again).openWith).toBeUndefined();
		expect(apps(again)["ChoicePad.app"].data?.lastOpened).toBe(DOC);
		const copy = openKind(again, COPY);
		expect(finderData(copy).openWith).toBeUndefined();
		expect(apps(copy)["ChoicePad.app"].data?.lastOpened).toBe(COPY);
	});

	it("asks again for another kind", () => {
		mount("ChoicePad.app", "Pad.app");
		const remembered = chosen(twoApps(), "ChoicePad.app");
		const other = openKind(remembered, OTHER, {
			_type: T.File,
			_creator: "ttxt",
		});
		expect(finderData(other).openWith).toEqual({
			path: OTHER,
			kind: `${T.File}|ttxt`,
		});
	});

	it("asks when the remembered application is no longer offered", () => {
		mount("Pad.app");
		const stop = markClassicyAppMounted("ChoicePad.app");
		const remembered = chosen(twoApps(), "ChoicePad.app");
		stop();
		// Pad alone is offered, but auto pick is off here: the question,
		// with nothing selected.
		const noAuto = reduce(remembered, {
			type: "ClassicyAppFinderSetEasyOpenOption",
			option: "autoPick",
			value: false,
		});
		const asked = openKind(noAuto, DOC);
		expect(finderData(asked).openWith).toEqual({
			path: DOC,
			kind: `${T.File}|Blpt`,
		});
	});

	it("with 'Always show dialog box', asks with the remembered application selected", () => {
		mount("ChoicePad.app", "Pad.app");
		const remembered = chosen(twoApps(), "ChoicePad.app");
		const always = reduce(remembered, {
			type: "ClassicyAppFinderSetEasyOpenOption",
			option: "alwaysAsk",
			value: true,
		});
		expect(finderData(always).openWithAlwaysAsk).toBe(true);
		const asked = openKind(always, DOC);
		expect(finderData(asked).openWith).toEqual({
			path: DOC,
			kind: `${T.File}|Blpt`,
			selected: "ChoicePad.app",
		});
		expect(asked.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("opens a document at once in the one application offered (Auto pick if only 1 choice)", () => {
		mount("ChoicePad.app");
		const result = openKind(
			store({ "ChoicePad.app": { name: "ChoicePad" } }),
			DOC,
		);
		expect(finderData(result).openWith).toBeUndefined();
		expect(apps(result)["ChoicePad.app"].data?.lastOpened).toBe(DOC);
		// Nothing is remembered: no choice was made.
		expect(finderData(result).openWithChoices).toBeUndefined();
	});

	it("asks with one application offered when auto pick is off", () => {
		mount("ChoicePad.app");
		const off = reduce(store({ "ChoicePad.app": { name: "ChoicePad" } }), {
			type: "ClassicyAppFinderSetEasyOpenOption",
			option: "autoPick",
			value: false,
		});
		const asked = openKind(off, DOC);
		expect(askedPath(asked)).toBe(DOC);
		expect(apps(asked)["ChoicePad.app"].data?.lastOpened).toBeUndefined();
	});

	it("asks with two applications offered", () => {
		mount("ChoicePad.app", "Pad.app");
		const asked = openKind(twoApps(), DOC);
		expect(askedPath(asked)).toBe(DOC);
	});

	it("counts only mounted applications as offered", () => {
		// Two records, one mounted: auto pick opens in it.
		mount("ChoicePad.app");
		const result = openKind(twoApps(), DOC);
		expect(apps(result)["ChoicePad.app"].data?.lastOpened).toBe(DOC);
		expect(classicyFinderOpenWithOffered(result)).toEqual(["ChoicePad.app"]);
	});

	it("forgets every choice on Delete Preferences…, so each kind asks again", () => {
		mount("ChoicePad.app", "Pad.app");
		const remembered = chosen(twoApps(), "ChoicePad.app");
		const deleted = reduce(remembered, {
			type: "ClassicyAppFinderDeleteEasyOpenPreferences",
		});
		expect(finderData(deleted).openWithChoices).toBeUndefined();
		const asked = openKind(deleted, DOC);
		expect(finderData(asked).openWith).toEqual({
			path: DOC,
			kind: `${T.File}|Blpt`,
		});
	});

	it("with translation off, shows the Finder's own alert and opens nothing", () => {
		mount("ChoicePad.app");
		const remembered = chosen(
			produce(twoApps(), () => {}),
			"ChoicePad.app",
		);
		const off = reduce(
			produce(remembered, (draft) => {
				draft.System.Manager.Applications.apps["ChoicePad.app"].data = {};
			}),
			{
				type: "ClassicyAppFinderSetEasyOpenOption",
				option: "translation",
				value: false,
			},
		);
		const result = openKind(off, DOC);
		expect(finderData(result).openWith).toEqual({
			path: DOC,
			finderAlert: true,
		});
		expect(apps(result)["ChoicePad.app"].data?.lastOpened).toBeUndefined();
		expect(result.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("sets only its three options, and only to a boolean", () => {
		const ds = store();
		for (const bad of [
			{ option: "openWithChoices", value: true },
			{ option: "alwaysAsk", value: "yes" },
			{ option: "constructor", value: true },
			{ value: true },
		]) {
			const result = reduce(ds, {
				type: "ClassicyAppFinderSetEasyOpenOption",
				...bad,
			});
			expect(finderData(result)).toEqual(finderData(ds));
		}
		const settings = classicyEasyOpenSettings({});
		expect(settings).toEqual({
			translation: true,
			alwaysAsk: false,
			autoPick: true,
			choices: {},
		});
	});

	it("asks instead when an untrusted open may not reach the application", () => {
		mount("ChoicePad.app");
		// The Finder's handler itself, as the kernel calls it for an untrusted
		// open a host allowlisted (ClassicyAppFinderOpenFile): the
		// application's OpenFile is not allowlisted, so nothing opens without
		// the user, who is asked.
		const result = produce(
			store({ "ChoicePad.app": { name: "ChoicePad" } }),
			(draft) => {
				classicyFinderEventHandler(
					draft,
					{
						type: "ClassicyAppFinderOpenFile",
						file: { _type: T.File, _creator: "Blpt" },
						path: DOC,
					},
					"untrusted",
				);
			},
		);
		expect(apps(result)["ChoicePad.app"].data?.lastOpened).toBeUndefined();
		expect(askedPath(result)).toBe(DOC);
		// Trusted, the same open goes straight to it.
		const trusted = openKind(
			store({ "ChoicePad.app": { name: "ChoicePad" } }),
			DOC,
		);
		expect(apps(trusted)["ChoicePad.app"].data?.lastOpened).toBe(DOC);
	});

	it("keeps the choices and options in the saved state, and opens from them after a reload", () => {
		mount("ChoicePad.app", "Pad.app");
		const remembered = reduce(chosen(twoApps(), "ChoicePad.app"), {
			type: "ClassicyAppFinderSetEasyOpenOption",
			option: "autoPick",
			value: false,
		});
		const saved = JSON.parse(
			JSON.stringify(sanitizeStateForPersistence(remembered)),
		) as ClassicyStore;
		const data = saved.System.Manager.Applications.apps["Finder.app"]
			.data as Record<string, unknown>;
		expect(data.openWithChoices).toEqual({
			[`${T.File}|Blpt`]: "ChoicePad.app",
		});
		expect(data.openWithAutoPick).toBe(false);
		expect(data).not.toHaveProperty("openWith");
		// The localStorage load path itself.
		expect(adoptPersistedClassicyState(saved)).toBe(true);
		const reloaded = produce(useAppManager.getState(), (draft) => {
			draft.System.Manager.Applications.apps["ChoicePad.app"].data = {};
		});
		const again = openKind(reloaded, COPY);
		expect(apps(again)["ChoicePad.app"].data?.lastOpened).toBe(COPY);
		expect(finderData(again).openWith).toBeUndefined();
	});
});
