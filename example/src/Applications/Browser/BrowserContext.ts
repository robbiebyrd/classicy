import type { ActionMessage, ClassicyStore } from "@classicy/classicy";
import { registerApp } from "@classicy/classicy";
import { normalizeUrl } from "./browserUtils";

export interface BrowserFavorite {
	id: string;
	title: string;
	url: string;
	icon: string;
}

export interface BrowserHistoryEntry {
	url: string;
	visitedAt: string;
}

export interface BrowserHomePage {
	url: string;
	label: string;
	icon: string;
}

export interface BrowserData {
	favorites?: BrowserFavorite[];
	homePage?: BrowserHomePage;
	proxyConfig?: Record<string, unknown>;
	history?: BrowserHistoryEntry[];
	showFavoritesBar?: boolean;
}

export function isBrowserData(d: unknown): d is BrowserData {
	if (d === null || typeof d !== "object") return false;
	if (
		"favorites" in d &&
		!Array.isArray(d.favorites) &&
		d.favorites !== undefined
	)
		return false;
	if ("history" in d && !Array.isArray(d.history) && d.history !== undefined)
		return false;
	if (
		"showFavoritesBar" in d &&
		typeof d.showFavoritesBar !== "boolean" &&
		d.showFavoritesBar !== undefined
	)
		return false;
	return true;
}

const MAX_HISTORY = 500;

export const classicyBrowserEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
) => {
	const appId = "Browser.app";
	if (!ds.System.Manager.Applications.apps[appId]) return ds;
	let appData: Record<string, unknown> =
		ds.System.Manager.Applications.apps[appId].data ?? {};

	switch (action.type) {
		case "ClassicyAppBrowserSetHomePage": {
			appData = {
				...appData,
				homePage: { url: action.url, label: action.label, icon: action.icon },
			};
			break;
		}
		case "ClassicyAppBrowserInitFavorites": {
			if (!("favorites" in appData)) {
				appData = { ...appData, favorites: action.favorites };
			}
			break;
		}
		case "ClassicyAppBrowserAddFavorite": {
			appData = {
				...appData,
				favorites: [
					...((appData.favorites as BrowserFavorite[]) ?? []),
					action.favorite,
				],
			};
			break;
		}
		case "ClassicyAppBrowserRemoveFavorite": {
			if (!appData.favorites) break;
			appData = {
				...appData,
				favorites: (appData.favorites as BrowserFavorite[]).filter(
					(f) => f.id !== action.id,
				),
			};
			break;
		}
		case "ClassicyAppBrowserRecordVisit": {
			if (!("history" in appData)) {
				appData = { ...appData, history: [] };
			}
			const url = action.url as string;
			const normalizedUrl = normalizeUrl(url);
			const history: BrowserHistoryEntry[] = (
				appData.history as BrowserHistoryEntry[]
			).filter(
				(h: BrowserHistoryEntry) => normalizeUrl(h.url) !== normalizedUrl,
			);
			history.push({ url, visitedAt: new Date().toISOString() });
			appData = { ...appData, history: history.slice(-MAX_HISTORY) };
			break;
		}
		case "ClassicyAppBrowserClearHistory": {
			appData = { ...appData, history: [] };
			break;
		}
		case "ClassicyAppBrowserUpdateProxyConfig": {
			appData = { ...appData, proxyConfig: action.proxyConfig };
			break;
		}
		case "ClassicyAppBrowserSetShowFavoritesBar": {
			appData = { ...appData, showFavoritesBar: action.showFavoritesBar };
			break;
		}
		default:
			break;
	}
	ds.System.Manager.Applications.apps[appId].data = appData;
	return ds;
};

registerApp({
	id: "Browser.app",
	description: "A web browser with favorites, history and a home page.",
	prefix: "ClassicyAppBrowser",
	handler: classicyBrowserEventHandler,
	actions: {
		ClassicyAppBrowserSetHomePage: {
			description: "Set the home page's URL, label and icon.",
		},
		ClassicyAppBrowserInitFavorites: {
			description: "Seed the favorites list when none is stored yet.",
		},
		ClassicyAppBrowserAddFavorite: {
			description: "Add a page to the favorites list.",
		},
		ClassicyAppBrowserRemoveFavorite: {
			description: "Remove a page from the favorites list by its id.",
		},
		ClassicyAppBrowserRecordVisit: {
			description: "Record a visit to a URL in the history.",
		},
		ClassicyAppBrowserClearHistory: {
			description: "Clear the browsing history.",
		},
		ClassicyAppBrowserUpdateProxyConfig: {
			description: "Change the proxy settings pages load through.",
		},
		ClassicyAppBrowserSetShowFavoritesBar: {
			description: "Show or hide the favorites bar.",
		},
	},
});
