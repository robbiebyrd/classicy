import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";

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
 */
export const classicyActiveUiScale = (): number =>
	useAppManager.getState().System.Manager.Desktop?.uiScale ?? 1;
