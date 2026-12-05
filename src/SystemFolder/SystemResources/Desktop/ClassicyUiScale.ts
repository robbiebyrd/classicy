import {
	CLASSICY_UI_SCALE_MAX,
	CLASSICY_UI_SCALE_MIN,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";

/**
 * A stored `uiScale` clamped to the accepted range (#365). A persisted or
 * seeded value that is not a finite number, or is out of range (0 included),
 * falls back to life size (1) rather than letting `zoom` make the desktop
 * unusable or a scale of 0 divide pointer math by zero. Read on every use, so
 * a malformed saved value never reaches the CSS `zoom` or a coordinate
 * conversion.
 */
export const classicyNormalizeUiScale = (raw: unknown): number => {
	if (typeof raw !== "number" || !Number.isFinite(raw)) return 1;
	if (raw < CLASSICY_UI_SCALE_MIN) return CLASSICY_UI_SCALE_MIN;
	if (raw > CLASSICY_UI_SCALE_MAX) return CLASSICY_UI_SCALE_MAX;
	return raw;
};

/**
 * The active whole-interface scale factor (#365). The desktop root is drawn at
 * this CSS `zoom`, so everything grows together; 1 (the default, and the value
 * read when the preference is unset) is life size.
 *
 * Read store-free so event handlers can call it: a pointer coordinate from the
 * viewport (`event.clientX`/`clientY` and `getBoundingClientRect()`, both in
 * the scaled viewport's space) is this many layout pixels, so dividing a
 * viewport coordinate by the scale converts it to the layout coordinates a
 * window's stored position and size use, and multiplying does the reverse.
 *
 * The store is read defensively, falling back to life size (1): the Zustand
 * store always has `getState` in a browser and under SSR, but a unit test may
 * mock `@/…/ClassicyAppManagerUtils` with only its hook (selector) form, or
 * omit `useAppManager` entirely — accessing a missing named export throws
 * under vitest — and a menu or window handler that reads the scale must not
 * throw in those tests.
 */
export const classicyActiveUiScale = (): number => {
	try {
		const getState = (useAppManager as { getState?: () => ClassicyStore })
			.getState;
		if (typeof getState !== "function") return 1;
		return classicyNormalizeUiScale(getState().System.Manager.Desktop?.uiScale);
	} catch {
		return 1;
	}
};

/**
 * A viewport length or coordinate (from a pointer event or
 * `getBoundingClientRect()`, both in the scaled viewport's space) in the layout
 * pixels that stored positions, sizes and CSS `left`/`top`/`width`/`height` on
 * elements inside the zoomed desktop use. Divides out the active scale; a no-op
 * at life size.
 */
export const classicyViewportToLayout = (px: number): number =>
	px / classicyActiveUiScale();

/**
 * The reverse of {@link classicyViewportToLayout}: a layout pixel length or
 * coordinate in the scaled viewport's space. Multiplies by the active scale; a
 * no-op at life size.
 */
export const classicyLayoutToViewport = (px: number): number =>
	px * classicyActiveUiScale();
