import type { ReactNode } from "react";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import {
	type ClassicyTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

// Mac OS 8.1's Apple Guide panels are written to fit their panel: none
// scrolls (About Help fills its six lines exactly, Infinite Mac). A topic
// whose page would run longer is split into panels the pager steps through.
// Exported for host topics (`registerAppleGuideTopic`): a live topic's
// `usePages` splits its lists with `appleGuideListPanels`, and any topic
// sizes its pages by `appleGuidePanelLines`, as the Keyboard Shortcuts
// topic does.

/** The rows a one-line lead takes: its line and the paragraph gap under it. */
export const APPLE_GUIDE_LEAD_ROWS = 2;
/** The rows the last page's "- End -" takes: the gap above it and its line. */
export const APPLE_GUIDE_END_ROWS = 2;

const px = (vars: Record<string, string>, name: string): number => {
	const value = Number.parseFloat(vars[name] ?? "");
	return Number.isFinite(value) ? value : 0;
};

/**
 * How many lines of text one panel of a guide topic holds: the content
 * area's height (`appleGuide.contentHeight`) less the header band, the rule
 * and the footer, less the body's padding, in lines of
 * `appleGuide.bodyLineHeight`: six under 8.1's values (146 − 23 − 1 − 25 =
 * 97, less 7 and 6, is 84, six 14 px lines). Read from the theme's
 * variables (`getThemeVars`), so a theme's own values count.
 */
export function appleGuidePanelLines(theme: ClassicyTheme | undefined): number {
	const vars = getThemeVars(theme ?? CLASSICY_CORE_DEFAULT_THEME) as Record<
		string,
		string
	>;
	const body =
		px(vars, "--apple-guide-content-height") -
		px(vars, "--apple-guide-header-height") -
		px(vars, "--window-border-size") -
		px(vars, "--apple-guide-footer-height") -
		px(vars, "--apple-guide-body-padding-top") -
		px(vars, "--apple-guide-body-padding-bottom");
	const line = px(vars, "--apple-guide-body-line-height");
	return line > 0 ? Math.max(1, Math.floor(body / line)) : 1;
}

/** What `appleGuideListPanels` splits, and how. */
export type AppleGuideListPanelsOptions = {
	/** The one-line paragraph above the list, on its first panel only. */
	lead: ReactNode;
	/** The list's items, each kept to one line (`appleGuideLine`). */
	items: { key: string; node: ReactNode }[];
	/** The one line drawn under the lead when there are no items. */
	empty: ReactNode;
	/** The lines a panel holds (`appleGuidePanelLines`). */
	lines: number;
	/** The topic ends with these panels: the last keeps room for "- End -". */
	last?: boolean;
};

/**
 * A list as guide panels that never scroll: the lead and as many items as
 * fit under it on the first panel, then as many items as a panel holds on
 * each next one; the topic's last panel keeps two rows for "- End -". Each
 * item is one line, the list's own CSS keeping it so (`appleGuideLine`).
 */
export function appleGuideListPanels({
	lead,
	items,
	empty,
	lines,
	last = false,
}: AppleGuideListPanelsOptions): ReactNode[] {
	const leadPanel = (chunk: AppleGuideListPanelsOptions["items"]) => (
		<>
			<p className="appleGuideLine">{lead}</p>
			{chunk.length > 0 ? (
				list(chunk)
			) : (
				<p className="appleGuideLine">{empty}</p>
			)}
		</>
	);
	const list = (chunk: AppleGuideListPanelsOptions["items"]) => (
		<ul>
			{chunk.map((item) => (
				<li key={item.key}>
					<span className="appleGuideLine">{item.node}</span>
				</li>
			))}
		</ul>
	);
	const chunks: AppleGuideListPanelsOptions["items"][] = [];
	let rest = items;
	let room = Math.max(1, lines - APPLE_GUIDE_LEAD_ROWS);
	do {
		chunks.push(rest.slice(0, room));
		rest = rest.slice(room);
		room = Math.max(1, lines);
	} while (rest.length > 0);
	if (last) {
		// The last panel's rows, with "- End -" under them, must still fit.
		const final = chunks[chunks.length - 1];
		const leadRows = chunks.length === 1 ? APPLE_GUIDE_LEAD_ROWS : 0;
		const rows = leadRows + Math.max(final.length, 1) + APPLE_GUIDE_END_ROWS;
		// The items that do not fit move to a panel of their own (one stays,
		// so no panel is left with nothing under its lead).
		const moved = Math.min(rows - lines, final.length - 1);
		if (moved > 0) {
			chunks[chunks.length - 1] = final.slice(0, final.length - moved);
			chunks.push(final.slice(final.length - moved));
		}
	}
	return chunks.map((chunk, index) =>
		index === 0 ? leadPanel(chunk) : list(chunk),
	);
}
