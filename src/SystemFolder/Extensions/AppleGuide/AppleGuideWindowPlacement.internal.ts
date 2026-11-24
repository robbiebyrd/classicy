import type { ClassicyAppearanceLayout } from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { classicyLayoutThemeVars } from "@/Appearance/useClassicyAppearanceLayout";
import {
	type ClassicyTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

/** Where a guide topic's window opens, and its size, in px. */
export type AppleGuideWindowPlacement = {
	/** Its outer size, frame included (the window is border-box). */
	size: [number, number];
	/** Its top-left corner on the desktop. */
	position: [number, number];
};

const px = (vars: Record<string, string>, name: string): number => {
	const value = Number.parseFloat(vars[name] ?? "");
	return Number.isFinite(value) ? value : 0;
};

/**
 * A guide topic's window as Mac OS 8.1 opens one (observed on Infinite Mac,
 * 640×480 and 1024×768): small, in the lower-left corner of the screen,
 * `appleGuide.windowWidth` × `appleGuide.windowHeight` (349 × 164 with its
 * frame), `appleGuide.windowLeft` (6) from the left edge and its bottom
 * `appleGuide.windowBottom` (21) above the screen's bottom, which at the
 * Control Strip's own place puts it a few pixels under the strip's top, as
 * 8.1 draws it. 8.1 does not follow the strip: moved 100 px up, a guide
 * opened again in the same place. An alert opens near the top (the alert
 * position), so the two do not meet, and the guide can float over every
 * modal (`ClassicyFloatingLayer`). Never above the menu bar's underside
 * (`--menu-bar-height` under `layout`: 0 under window placement). Read from
 * the theme's variables (`getThemeVars`), so a theme's own values place and
 * size it.
 */
export function appleGuideWindowPlacement(
	theme: ClassicyTheme | undefined,
	layout: ClassicyAppearanceLayout,
	viewportHeight: number,
): AppleGuideWindowPlacement {
	const vars: Record<string, string> = {
		...(getThemeVars(theme ?? CLASSICY_CORE_DEFAULT_THEME) as Record<
			string,
			string
		>),
		...classicyLayoutThemeVars(layout),
	};
	const width = px(vars, "--apple-guide-window-width");
	const height = px(vars, "--apple-guide-window-height");
	const left = px(vars, "--apple-guide-window-left");
	const bottom = px(vars, "--apple-guide-window-bottom");
	const menuBar = px(vars, "--menu-bar-height");
	return {
		size: [width, height],
		position: [left, Math.max(menuBar, viewportHeight - bottom - height)],
	};
}
