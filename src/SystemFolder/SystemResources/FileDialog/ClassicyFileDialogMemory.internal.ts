/**
 * What a Navigation Services file dialog remembers (Mac OS 8.5; NavSvcs.5
 * and NavSvcs.8, observed on Infinite Mac): per application and per dialog
 * kind, Open apart from Save, its place and size, the folder it showed,
 * the item selected there and the list's sort. A Save moved, grown and
 * cancelled reopens at that rect; Open in the same application still opens
 * centered; each reopens in the folder it was left in, with its item
 * selected. A stored rect that would not show falls back to the centered
 * one (NavSvcs.22, `location`). Its Favorites and Recent menus are the
 * system's, one list each.
 *
 * Persisted in `System.Manager.Desktop.fileDialogs`, written by
 * `ClassicyDesktopFileDialogRemember` (one dialog's place) and
 * `ClassicyDesktopFileDialogFavorites` / `…Recent` (the shared lists), each
 * payload checked here before it is stored.
 */

/** A folder, or an item in one, on one of a dialog's volumes. */
export type ClassicyFileDialogLocation = {
	/** The volume's id (`ClassicyFileDialogVolume.id`). */
	volumeId: string;
	/** Folder names from the volume's root (`[]` = the root). */
	path: string[];
	/** The name shown in a menu. */
	name: string;
	/** An item in that folder to select there (a document's id). */
	select?: string;
};

/** The list's sort: its column and order (NavSvcs.5). */
export type ClassicyFileDialogSort = {
	column: "name" | "modified";
	descending: boolean;
};

/** One dialog kind's memory, for one application. */
export type ClassicyFileDialogPlace = {
	/** The window's rect, `[left, top, width, height]` on its desktop. */
	rect?: [number, number, number, number];
	/** The volume and folder it showed. */
	volumeId?: string;
	path?: string[];
	/** The id of the row selected in that folder. */
	selected?: string;
	sort?: ClassicyFileDialogSort;
};

/** `System.Manager.Desktop.fileDialogs`. */
export type ClassicyStoreFileDialogs = {
	/** By application id, then by kind. */
	places?: Record<
		string,
		{ open?: ClassicyFileDialogPlace; save?: ClassicyFileDialogPlace }
	>;
	/** The Favorites menu's items, oldest first. */
	favorites?: ClassicyFileDialogLocation[];
	/** The Recent menu's items, newest first. */
	recent?: ClassicyFileDialogLocation[];
};

/** How many items the Recent menu keeps. */
export const CLASSICY_FILE_DIALOG_RECENT_LIMIT = 10;

const isRecordKey = (key: unknown): key is string =>
	typeof key === "string" &&
	key.length > 0 &&
	key.length <= 256 &&
	key !== "__proto__" &&
	key !== "constructor" &&
	key !== "prototype";

const isName = (value: unknown): value is string =>
	typeof value === "string" && value.length > 0 && value.length <= 1024;

const isPath = (value: unknown): value is string[] =>
	Array.isArray(value) && value.length <= 256 && value.every(isName);

const isFiniteNumber = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value);

/** A stored location, or `undefined` when the value is not one. */
export function readClassicyFileDialogLocation(
	value: unknown,
): ClassicyFileDialogLocation | undefined {
	if (!value || typeof value !== "object") return undefined;
	const { volumeId, path, name, select } = value as Record<string, unknown>;
	if (!isRecordKey(volumeId) || !isPath(path) || !isName(name))
		return undefined;
	return isName(select)
		? { volumeId, path: [...path], name, select }
		: { volumeId, path: [...path], name };
}

/** A stored place, keeping only its well-formed fields. */
export function readClassicyFileDialogPlace(
	value: unknown,
): ClassicyFileDialogPlace {
	if (!value || typeof value !== "object") return {};
	const v = value as Record<string, unknown>;
	const place: ClassicyFileDialogPlace = {};
	if (
		Array.isArray(v.rect) &&
		v.rect.length === 4 &&
		v.rect.every(isFiniteNumber) &&
		v.rect[2] > 0 &&
		v.rect[3] > 0
	)
		place.rect = [v.rect[0], v.rect[1], v.rect[2], v.rect[3]];
	if (isRecordKey(v.volumeId)) place.volumeId = v.volumeId;
	if (isPath(v.path)) place.path = [...v.path];
	if (isName(v.selected)) place.selected = v.selected;
	if (v.sort && typeof v.sort === "object") {
		const { column, descending } = v.sort as Record<string, unknown>;
		if (
			(column === "name" || column === "modified") &&
			typeof descending === "boolean"
		)
			place.sort = { column, descending };
	}
	return place;
}

const sameLocation = (
	a: ClassicyFileDialogLocation,
	b: ClassicyFileDialogLocation,
) =>
	a.volumeId === b.volumeId &&
	a.select === b.select &&
	a.path.length === b.path.length &&
	a.path.every((name, i) => name === b.path[i]);

/**
 * The store's file dialog memory after one action, or `undefined` when the
 * action changes nothing: `remember` stores one application's dialog kind's
 * place, `favorites` adds or removes a favorite, `recent` puts a location
 * at the head of the Recent list.
 */
export function nextClassicyFileDialogs(
	current: ClassicyStoreFileDialogs | undefined,
	action: Record<string, unknown>,
): ClassicyStoreFileDialogs | undefined {
	const state: ClassicyStoreFileDialogs = current ?? {};
	switch (action.type) {
		case "ClassicyDesktopFileDialogRemember": {
			const { appId, mode } = action;
			if (!isRecordKey(appId) || (mode !== "open" && mode !== "save"))
				return undefined;
			const places = { ...(state.places ?? {}) };
			const own = Object.hasOwn(places, appId) ? places[appId] : {};
			places[appId] = {
				...own,
				[mode]: readClassicyFileDialogPlace(action.place),
			};
			return { ...state, places };
		}
		case "ClassicyDesktopFileDialogFavorites": {
			const location = readClassicyFileDialogLocation(action.location);
			if (!location) return undefined;
			const favorites = (state.favorites ?? []).filter(
				(f) => !sameLocation(f, location),
			);
			if (action.remove === true) {
				if (favorites.length === (state.favorites ?? []).length)
					return undefined;
				return { ...state, favorites };
			}
			return { ...state, favorites: [...favorites, location] };
		}
		case "ClassicyDesktopFileDialogRecent": {
			const location = readClassicyFileDialogLocation(action.location);
			if (!location) return undefined;
			const recent = [
				location,
				...(state.recent ?? []).filter((r) => !sameLocation(r, location)),
			].slice(0, CLASSICY_FILE_DIALOG_RECENT_LIMIT);
			return { ...state, recent };
		}
		default:
			return undefined;
	}
}

/** One application's remembered place for one dialog kind. */
export function classicyFileDialogPlaceOf(
	dialogs: ClassicyStoreFileDialogs | undefined,
	appId: string,
	mode: "open" | "save",
): ClassicyFileDialogPlace | undefined {
	const places = dialogs?.places;
	if (!places || !Object.hasOwn(places, appId)) return undefined;
	return places[appId]?.[mode];
}

/**
 * Whether a remembered rect shows wholly in `room` (a width and height on
 * the desktop) under the menu bar's underside `bar`: NavSvcs.22 falls back
 * to the centered place for one that would be off screen.
 */
export function classicyFileDialogRectShows(
	rect: readonly [number, number, number, number],
	room: readonly [number, number],
	bar: number,
): boolean {
	const [x, y, w, h] = rect;
	return x >= 0 && y >= bar && x + w <= room[0] && y + h <= room[1];
}
