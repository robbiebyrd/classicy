import { z } from "zod";
import { focusWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type {
	ActionMessage,
	ClassicyStore,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import {
	appleGuideWindowId,
	getAppleGuideTopic,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";

export const APPLE_GUIDE_APP_ID = "AppleGuide.app";
export const APPLE_GUIDE_APP_NAME = "Apple Guide";

/**
 * Event that opens (or re-focuses) a topic's window. Exported so consumers
 * registering a topic via `registerAppleGuideTopic` don't have to hardcode
 * the reducer's action-type string to open it.
 */
export const APPLE_GUIDE_SHOW_TOPIC_EVENT =
	"ClassicyAppAppleGuideShowTopic" as const;

export type AppleGuideData = {
	/** Topic ids with an open window, in the order they were opened. */
	openTopics?: string[];
	/** Current zero-based page index per topic id. */
	pages?: Record<string, number>;
};

/** Manifest schema for AppleGuide.app's `data` (see registerApp). */
export const AppleGuideDataSchema = z.looseObject({
	openTopics: z
		.array(z.string())
		.optional()
		.describe("Topic ids with an open window, in the order they were opened."),
	pages: z
		.record(z.string(), z.number())
		.optional()
		.describe("Current zero-based page index per topic id."),
});

export function isAppleGuideData(
	d: Record<string, unknown>,
): d is AppleGuideData {
	if (d === null || typeof d !== "object") return false;
	if ("openTopics" in d) {
		if (!Array.isArray(d.openTopics)) return false;
		if (!d.openTopics.every((t) => typeof t === "string")) return false;
	}
	if ("pages" in d) {
		if (
			typeof d.pages !== "object" ||
			d.pages === null ||
			Array.isArray(d.pages)
		) {
			return false;
		}
		if (
			!Object.values(d.pages as Record<string, unknown>).every(
				(p) => typeof p === "number" && Number.isFinite(p),
			)
		) {
			return false;
		}
	}
	return true;
}

/** Drop any topic id no longer registered, so a removed/renamed id can never get stuck. */
function pruneUnregisteredTopics(data: AppleGuideData): AppleGuideData {
	const open = data.openTopics;
	if (!open || open.every((id) => getAppleGuideTopic(id) !== undefined)) {
		return data;
	}
	const kept = open.filter((id) => getAppleGuideTopic(id) !== undefined);
	const pages = data.pages
		? Object.fromEntries(
				Object.entries(data.pages).filter(([id]) => kept.includes(id)),
			)
		: data.pages;
	return { ...data, openTopics: kept, pages };
}

const topicIdOf = (action: ActionMessage): string | undefined =>
	"topicId" in action && typeof action.topicId === "string"
		? action.topicId
		: undefined;

export const classicyAppleGuideEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
): ClassicyStore => {
	const app = ds.System.Manager.Applications.apps[APPLE_GUIDE_APP_ID];
	if (!app) return ds;

	const raw = app.data ?? {};
	let appData: AppleGuideData = pruneUnregisteredTopics(
		isAppleGuideData(raw) ? raw : {},
	);
	const topicId = topicIdOf(action);

	switch (action.type) {
		case APPLE_GUIDE_SHOW_TOPIC_EVENT: {
			if (!topicId) break;
			if (!getAppleGuideTopic(topicId)) {
				classicyLog("warn", "AppleGuide", "Unknown topic id", topicId);
				break;
			}
			const open = appData.openTopics ?? [];
			appData = {
				...appData,
				openTopics: open.includes(topicId) ? open : [...open, topicId],
				pages: { ...(appData.pages ?? {}), [topicId]: 0 },
			};
			app.data = appData;
			// Focus explicitly: ClassicyWindowOpen only focuses brand-new windows,
			// and a reopened topic's window persists as closed after its first open.
			return focusWindow(ds, APPLE_GUIDE_APP_ID, appleGuideWindowId(topicId));
		}
		case "ClassicyAppAppleGuideCloseTopic": {
			if (!topicId) break;
			appData = {
				...appData,
				openTopics: (appData.openTopics ?? []).filter((t) => t !== topicId),
			};
			break;
		}
		case "ClassicyAppAppleGuideSetPage": {
			if (!topicId) break;
			const topic = getAppleGuideTopic(topicId);
			if (!topic) break;
			const requested =
				"page" in action && typeof action.page === "number" ? action.page : 0;
			// A live topic's pages (`usePages`) are counted where its window
			// renders, which shows the stored page or its last: only the start
			// is held here.
			const last = topic.usePages
				? Number.MAX_SAFE_INTEGER
				: Math.max(topic.pages.length - 1, 0);
			const clamped = Math.min(
				Math.max(Number.isFinite(requested) ? Math.trunc(requested) : 0, 0),
				last,
			);
			appData = {
				...appData,
				pages: { ...(appData.pages ?? {}), [topicId]: clamped },
			};
			break;
		}
	}

	app.data = appData;
	return ds;
};

// Self-register so the kernel router can dispatch ClassicyAppAppleGuide*
// events without a hard-wired import. registerApp also records the manifest
// (action and state shapes with commentary) for balloon help, discovery, and
// dev-mode kernel state validation.
registerApp({
	id: APPLE_GUIDE_APP_ID,
	description: "Step-by-step system help topics (Apple Guide).",
	prefix: "ClassicyAppAppleGuide",
	handler: classicyAppleGuideEventHandler,
	actions: {
		[APPLE_GUIDE_SHOW_TOPIC_EVENT]: {
			description: "Open (or re-focus) the window for a guide topic.",
			params: z.object({
				topicId: z.string().describe("Id of the registered topic to show."),
			}),
		},
		ClassicyAppAppleGuideCloseTopic: {
			description: "Close the window for an open guide topic.",
			params: z.object({
				topicId: z.string().describe("Id of the topic to close."),
			}),
		},
		ClassicyAppAppleGuideSetPage: {
			description: "Jump an open guide topic to a page (clamped to range).",
			params: z.object({
				topicId: z.string().describe("Id of the topic to page."),
				page: z.number().describe("Zero-based page index to show."),
			}),
		},
	},
	state: AppleGuideDataSchema,
});
