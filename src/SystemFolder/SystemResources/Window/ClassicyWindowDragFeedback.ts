/**
 * Which feedback a window move and resize show while the button is down
 * (`ClassicyAppearanceLayout`'s `window.dragFeedback`): the host's choice
 * (`ClassicyDesktop`'s `windowDragFeedback`, through this context), else the
 * active package's, else `"live"`.
 */

import { createContext, useContext } from "react";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import type { ClassicyWindowDragFeedback } from "@/SystemFolder/SystemResources/Window/ClassicyWindowOutline";

/** The host's choice for every window of a desktop; undefined: the package's. */
export const ClassicyWindowDragFeedbackContext = createContext<
	ClassicyWindowDragFeedback | undefined
>(undefined);

/** The feedback a window's move and resize show (above). */
export function useClassicyWindowDragFeedback(): ClassicyWindowDragFeedback {
	const host = useContext(ClassicyWindowDragFeedbackContext);
	const layout = useClassicyAppearanceLayout();
	return host ?? layout.window.dragFeedback ?? "live";
}
