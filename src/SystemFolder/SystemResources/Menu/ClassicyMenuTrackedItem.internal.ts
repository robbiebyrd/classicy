import { type RefObject, useCallback, useSyncExternalStore } from "react";
import {
	type ClassicyMenuTree,
	classicyMenuItemOf,
	classicyMenuListOf,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuTree.internal";

/**
 * The row an open menu tracks under the pointer (HIGOS8 Ch.4, "Menus": the
 * item the user is choosing is highlighted as the pointer moves over it).
 * The root `ClassicyMenu` publishes it from its delegated pointer events
 * (the same `mouseover` that keeps the keyboard's `hovered` pick-up item),
 * and each item reads whether it is the one, so a pointer move re-renders
 * the item it left and the item it reached, never the whole menu. The item
 * carries the vocabulary's `hover` state meanwhile, which a package draws
 * instead of CSS `:hover` (Platinum's `_Menu.scss`).
 * @internal
 */

type TrackedStore = {
	item: Element | null;
	readonly listeners: Set<() => void>;
};

const stores = new WeakMap<ClassicyMenuTree, TrackedStore>();

const storeOf = (tree: ClassicyMenuTree): TrackedStore => {
	let store = stores.get(tree);
	if (!store) {
		store = { item: null, listeners: new Set() };
		stores.set(tree, store);
	}
	return store;
};

/** The item `tree` tracks under the pointer now; null for none. */
export const getClassicyMenuTrackedItem = (
	tree: ClassicyMenuTree,
): Element | null => stores.get(tree)?.item ?? null;

/** Makes `item` the tree's tracked row (null: none), telling its readers. */
export const setClassicyMenuTrackedItem = (
	tree: ClassicyMenuTree,
	item: Element | null,
): void => {
	const store = storeOf(tree);
	if (store.item === item) return;
	store.item = item;
	for (const listener of [...store.listeners]) listener();
};

/**
 * The item whose own row the pointer is over at `target`, or null: over a
 * divider, a list's padding, a submenu's list (its items are rows of their
 * own) or its scroll indicators, and over a menu bar's titles (`horizontal`
 * root), which Mac OS 8 never highlights for the pointer alone (an open
 * title is drawn by its `open` state).
 */
export const classicyMenuPointerItemOf = (
	tree: ClassicyMenuTree,
	target: EventTarget | null,
	horizontal: boolean,
): HTMLElement | null => {
	const item = classicyMenuItemOf(tree, target);
	if (!item || !(target instanceof Element)) return null;
	const list = classicyMenuListOf(tree, item);
	if (!list) return null;
	// The pointer is in the item's own list's wrapper, not in a submenu's
	// (a submenu's wrapper lies inside its parent item).
	if (target.closest(".classicyMenuWrapper") !== list.parentElement)
		return null;
	if (horizontal && list === tree.rootRef.current) return null;
	return item;
};

/** True while `itemRef`'s item is its tree's tracked row. */
export const useClassicyMenuItemTracked = (
	tree: ClassicyMenuTree | null,
	itemRef: RefObject<Element | null>,
): boolean => {
	const subscribe = useCallback(
		(listener: () => void) => {
			if (!tree) return () => {};
			const { listeners } = storeOf(tree);
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		[tree],
	);
	const read = () =>
		tree !== null &&
		itemRef.current !== null &&
		getClassicyMenuTrackedItem(tree) === itemRef.current;
	return useSyncExternalStore(subscribe, read, () => false);
};
