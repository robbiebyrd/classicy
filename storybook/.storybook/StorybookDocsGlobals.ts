// The toolbar globals of a docs page, lent to the stories it draws in
// iframes of their own (#386).
//
// A story with `docs.story.inline: false` (every desktop story, through
// `desktopParameters`) is drawn on a docs page in a nested
// `iframe.html?viewMode=story&id=…`: addon-docs builds that address with no
// `globals`, and the nested preview hears nothing from the manager, so it
// started on `initialGlobals` (Platinum, the default theme) whatever the
// Package and Theme toolbars said, and never followed a switch. The canvas
// and the inline stories of the same page took the toolbars' choice.
//
// So every preview iframe publishes the globals its preview holds (from the
// `setGlobals` and `globalsUpdated` it emits, which reach its own channel's
// listeners too) on its window, and a story iframe nested in another preview
// iframe (same origin) reads its parent's and follows them.

import { useSyncExternalStore } from "react";
import { addons } from "storybook/preview-api";

export type StorybookToolbarGlobals = Readonly<Record<string, unknown>>;

const GLOBALS_KEY = "__classicyStorybookGlobals";
const GLOBALS_EVENT = "classicy-storybook-globals";

type GlobalsWindow = Window & {
	[GLOBALS_KEY]?: StorybookToolbarGlobals;
};

const publish = (globals: unknown) => {
	if (!globals || typeof globals !== "object") return;
	const target = window as GlobalsWindow;
	target[GLOBALS_KEY] = { ...(globals as Record<string, unknown>) };
	target.dispatchEvent(new Event(GLOBALS_EVENT));
};

let publishing = false;

/**
 * Publishes this preview's globals on its window for the story iframes a
 * docs page nests in it. Called once by preview.tsx; a no-op without a
 * window or a channel (tests).
 */
export const publishStorybookDocsGlobals = (): void => {
	if (publishing || typeof window === "undefined") return;
	if (!addons.hasChannel()) return;
	publishing = true;
	const channel = addons.getChannel();
	// The nested story iframes post their own `setGlobals` (their
	// `initialGlobals`) up to this window's channel, which hands them to its
	// listeners too: take only the ones this preview sent itself.
	const own = (channel as unknown as { sender?: string }).sender;
	function onGlobals(
		this: { from?: string } | undefined,
		payload: { globals?: unknown } | undefined,
	) {
		// Storybook's channel calls a listener with the event as `this`, and
		// every event names its sender in `from`: one without it is not known
		// to be this preview's.
		if (own !== undefined && this?.from !== own) return;
		publish(payload?.globals);
	}
	// Set before this module ran, when no story iframe is nested yet.
	const last = channel.last("setGlobals") as
		| [{ globals?: unknown }]
		| undefined;
	if (last) publish(last[0]?.globals);
	channel.on("setGlobals", onGlobals);
	channel.on("globalsUpdated", onGlobals);
};

/** The same-origin window this story iframe is nested in, if any. */
const sameOriginParent = (): GlobalsWindow | null => {
	if (typeof window === "undefined" || window.parent === window) return null;
	try {
		const parent = window.parent as GlobalsWindow;
		// Reading a property throws for another origin.
		void parent[GLOBALS_KEY];
		return parent;
	} catch {
		// Another origin: not a docs page of this Storybook.
		return null;
	}
};

/** The preview iframe this story iframe is nested in, if it publishes. */
const publishingParent = (): GlobalsWindow | null => {
	const parent = sameOriginParent();
	return parent?.[GLOBALS_KEY] ? parent : null;
};

// Listens on a same-origin parent even before it has published, so a story
// mounted first still hears the globals the parent publishes after it.
const subscribe = (onChange: () => void) => {
	const parent = sameOriginParent();
	if (!parent) return () => {};
	parent.addEventListener(GLOBALS_EVENT, onChange);
	return () => parent.removeEventListener(GLOBALS_EVENT, onChange);
};

const snapshot = () => publishingParent()?.[GLOBALS_KEY];

/**
 * The globals of the docs page this story is nested in, live, or
 * `undefined` for a story drawn in its own preview (the canvas, a docs
 * page's inline stories, the manager's iframe), which takes its context's.
 */
export const useStorybookDocsGlobals = ():
	| StorybookToolbarGlobals
	| undefined => useSyncExternalStore(subscribe, snapshot, () => undefined);
