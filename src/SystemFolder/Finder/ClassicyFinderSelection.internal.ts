/**
 * What the Finder has selected, for Find File's "in the Finder selection".
 *
 * Mac OS 8.1's Finder had one selection, wherever it was last made: in a
 * folder's window, the active one or not (a folder opened from its window
 * stayed the selection while its new window came forward, and Find File
 * then searched it), or on the desktop (Infinite Mac). Classicy's Finder
 * keeps a selection in each window (`ClassicyFileBrowser`) and one on the
 * desktop (`Desktop.selectedIcons`), all shown at once; the Finder publishes
 * each here as it changes, and the Finder selection is the one the user
 * changed last that still selects something, read whenever Find File asks
 * (8.1 read it when Find was clicked).
 *
 * Session only: a module registry, never in the store, localStorage or a
 * snapshot. A window's selection goes when the window does.
 */
import { useSyncExternalStore } from "react";

/** The desktop's place in the registry (a window's is its folder's path). */
export const CLASSICY_FINDER_DESKTOP_SELECTION = "desktop";

const windowKey = (path: string) => `window:${path}`;

type Published = { paths: readonly string[]; seq: number };

const EMPTY: readonly string[] = Object.freeze([]);
const published = new Map<string, Published>();
const listeners = new Set<() => void>();
let seq = 0;
let current: readonly string[] = EMPTY;

const same = (a: readonly string[], b: readonly string[]) =>
	a.length === b.length && a.every((path, i) => path === b[i]);

const recompute = () => {
	let best: Published | undefined;
	for (const entry of published.values()) {
		if (entry.paths.length === 0) continue;
		if (!best || entry.seq > best.seq) best = entry;
	}
	const next = best?.paths ?? EMPTY;
	if (same(next, current)) return;
	current = next;
	for (const listener of [...listeners]) listener();
};

const publish = (key: string, paths: readonly string[]) => {
	const before = published.get(key);
	if (before && same(before.paths, paths)) return;
	seq += 1;
	published.set(key, { paths: Object.freeze([...paths]), seq });
	recompute();
};

const withdraw = (key: string) => {
	if (!published.delete(key)) return;
	recompute();
};

/** A Finder window's selection (its items' paths) changed. */
export const setClassicyFinderWindowSelection = (
	windowPath: string,
	paths: readonly string[],
) => publish(windowKey(windowPath), paths);

/** A Finder window closed: its selection is no longer the Finder's. */
export const clearClassicyFinderWindowSelection = (windowPath: string) =>
	withdraw(windowKey(windowPath));

/** The desktop's selection (its selected icons' paths) changed. */
export const setClassicyFinderDesktopSelection = (paths: readonly string[]) =>
	publish(CLASSICY_FINDER_DESKTOP_SELECTION, paths);

/**
 * The Finder selection: the paths selected where the user last changed a
 * selection that still selects something, a window's or the desktop's;
 * empty when nothing is selected anywhere. The same array until it changes.
 */
export const getClassicyFinderSelection = (): readonly string[] => current;

/** Listen for the Finder selection changing; returns the unsubscribe. */
export const subscribeClassicyFinderSelection = (
	listener: () => void,
): (() => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

/** The Finder selection, live (`getClassicyFinderSelection`). */
export const useClassicyFinderSelection = (): readonly string[] =>
	useSyncExternalStore(
		subscribeClassicyFinderSelection,
		getClassicyFinderSelection,
		() => EMPTY,
	);

/** Forget every selection (tests). */
export const resetClassicyFinderSelectionForTests = () => {
	published.clear();
	seq = 0;
	current = EMPTY;
	for (const listener of [...listeners]) listener();
};
