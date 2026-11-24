import {
	type CSSProperties,
	createContext,
	type FC as FunctionalComponent,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from "react";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useClassicyPressKeepsModalFocus } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenuFocus.internal";
import { classicyModalWindowOf } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenus";

/** The id of the desktop's floating layer. */
export const CLASSICY_FLOATING_LAYER_ID = "classicy-floating-layer";

/**
 * The layer's box: it spans the desktop (a floating window's percentage sizes
 * resolve against it) at z-index 354, above the palettes (350) and under the
 * Control Strip (355) and the modal bands (360 and up), and catches no pointer
 * itself: its windows opt back in. While a movable modal is up it rises to
 * `CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX`.
 */
export const CLASSICY_FLOATING_LAYER_STYLE: CSSProperties = {
	position: "absolute",
	left: 0,
	top: 0,
	width: "100%",
	height: "100%",
	zIndex: 354,
	pointerEvents: "none",
};

/**
 * The layer's z-index while a movable modal (a movable dialog or alert) is
 * up: over its scrim (360) and its band (370), under the alert band (99998)
 * and the menu bar raised over a modal (99999). Mac OS 8.1 draws Apple
 * Guide's windows over a movable dialog and lets the user drag them there
 * (observed on Infinite Mac), so a topic opened from Help under the dialog
 * can be read and used. Under a fixed modal (an alert, or a dialog the user
 * cannot move) Help's guide items are dimmed and the layer stays below:
 * 8.1 floats a guide over an alert too, but a topic here opens large in the
 * middle of the screen, where it would hide the alert.
 */
export const CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX = 380;

type FloatingLayerContextValue = {
	/** The live layer element; `null` until the desktop has committed it. */
	element: HTMLElement | null;
	setElement: (element: HTMLElement | null) => void;
};

/**
 * Set by `ClassicyDesktop`, which owns the one floating layer: a floating
 * extension window (Apple Guide's topics) portals into `element`. Without a
 * provider (a window rendered outside a desktop) it is `undefined`.
 */
export const ClassicyFloatingLayerContext = createContext<
	FloatingLayerContextValue | undefined
>(undefined);

/** Provides the floating layer's element to the desktop's windows. */
export const ClassicyFloatingLayerProvider: FunctionalComponent<{
	children?: ReactNode;
}> = ({ children }) => {
	const [element, setElement] = useState<HTMLElement | null>(null);
	const value = useMemo(() => ({ element, setElement }), [element]);
	return (
		<ClassicyFloatingLayerContext.Provider value={value}>
			{children}
		</ClassicyFloatingLayerContext.Provider>
	);
};

/**
 * The floating layer itself, an element of the desktop's own React tree: one
 * per desktop, removed with it, no DOM access during render (so a server
 * render is untouched), and registered with the provider once committed.
 */
export const ClassicyFloatingLayer: FunctionalComponent = () => {
	const ctx = useContext(ClassicyFloatingLayerContext);
	const overModal = useAppManager(
		(s) =>
			classicyModalWindowOf(s.System.Manager.Applications)?.fixed === false,
	);
	// A press in the layer leaves the keyboard focus in a modal that is up,
	// as the guide never took the keyboard from a dialog on Mac OS.
	const modalUp = useAppManager(
		(s) => classicyModalWindowOf(s.System.Manager.Applications) !== undefined,
	);
	const layerRef = useRef<HTMLDivElement | null>(null);
	const setElement = ctx?.setElement;
	const setLayer = useCallback(
		(element: HTMLDivElement | null) => {
			layerRef.current = element;
			setElement?.(element);
		},
		[setElement],
	);
	useClassicyPressKeepsModalFocus(layerRef, modalUp);
	return (
		<div
			id={CLASSICY_FLOATING_LAYER_ID}
			ref={setLayer}
			style={
				overModal
					? {
							...CLASSICY_FLOATING_LAYER_STYLE,
							zIndex: CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX,
						}
					: CLASSICY_FLOATING_LAYER_STYLE
			}
		/>
	);
};

/**
 * The layer for a window rendered with no desktop around it (a story or a
 * test): found among the root's own children or appended there once, never
 * under a desktop that is still mounting.
 */
export const classicyFallbackFloatingLayer = (
	root: HTMLElement,
): HTMLElement => {
	const existing = Array.from(root.children).find(
		(c): c is HTMLElement =>
			c instanceof HTMLElement && c.id === CLASSICY_FLOATING_LAYER_ID,
	);
	if (existing) return existing;
	const layer = document.createElement("div");
	layer.id = CLASSICY_FLOATING_LAYER_ID;
	Object.assign(layer.style, {
		position: "absolute",
		left: "0",
		top: "0",
		width: "100%",
		height: "100%",
		zIndex: "354",
		pointerEvents: "none",
	});
	root.appendChild(layer);
	return layer;
};
