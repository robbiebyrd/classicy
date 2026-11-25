import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import {
	type ClassicyTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

/** Where a guide topic's window opens, in px. */
export type AppleGuideWindowPlacement = {
	/** Its left edge, from the desktop's left edge. */
	left: number;
	/** Its bottom edge, above the desktop's bottom edge. */
	bottom: number;
};

const px = (vars: Record<string, string>, name: string): number => {
	const value = Number.parseFloat(vars[name] ?? "");
	return Number.isFinite(value) ? value : 0;
};

/**
 * A guide topic's window as Mac OS 8.1 opens one (observed on Infinite Mac,
 * 640×480 and 1024×768; About Help): `appleGuide.windowLeft` (6) from the
 * desktop's left edge and its bottom `appleGuide.windowBottom` (21) above
 * the desktop's bottom, which at the Control Strip's own place puts it a few
 * pixels under the strip's top, as 8.1 draws it. 8.1 does not follow the
 * strip: moved 100 px up, a guide opened again in the same place. An alert
 * opens near the top (the alert position), so the two do not meet, and the
 * guide can float over every modal (`ClassicyFloatingLayer`).
 *
 * The window is a windoid sized by its content: the content area is
 * `appleGuide.contentWidth` (341) wide and as tall as its page
 * (AppleGuide.scss; Mac OS 8.5 sizes each page's window), and the window
 * around it is whatever the package's windoid draws (8.1's frame, 4 px at
 * the sides and bottom and 14 px at the top, makes About Help, six lines,
 * 349 × 164, at (6, 295) on a 640×480 screen). So it is placed by its
 * bottom edge (`ClassicyWindow`'s `{ bottom }` top), against the desktop it
 * opens in, never above the menu bar's underside, and placed again as a
 * page turn resizes it, until the user moves it: 8.5 grows and shrinks the
 * window upward, its bottom-left corner fixed.
 *
 * Read from the theme's variables (`getThemeVars`), so a theme's own values
 * place it.
 */
export function appleGuideWindowPlacement(
	theme: ClassicyTheme | undefined,
): AppleGuideWindowPlacement {
	const vars = getThemeVars(theme ?? CLASSICY_CORE_DEFAULT_THEME) as Record<
		string,
		string
	>;
	return {
		left: px(vars, "--apple-guide-window-left"),
		bottom: px(vars, "--apple-guide-window-bottom"),
	};
}
