/**
 * The outlines a window gesture draws while the window itself stays where
 * it is: the drag outline of a move and the grow image of a resize, under a
 * package whose `layout.window.dragFeedback` is `"outline"` (Platinum and
 * System 7; a host may choose with `ClassicyDesktop`'s `windowDragFeedback`).
 *
 * - The drag outline is the Window Manager's `DragWindow`: "a dotted outline
 *   of the window moves with the pointer until the user releases the mouse
 *   button. At the release of the button, the full window and its contents
 *   appear at the new location" (HIG7 p.155). It traces the window's
 *   structure region, the frame and its drop shadow, in the 50% gray drawn
 *   in XOR: one pixel wide through Mac OS 8.1 (and System 7.5), two pixels
 *   wide in Mac OS 8.5, for every window measured (Note Pad, Scrapbook, the
 *   Finder's windows, the Application Switcher's palette; the window-core
 *   report's round 3). With the pointer outside the drag's bounds the outline
 *   is gone, and a release there moves nothing.
 * - The grow image is `GrowWindow`'s: the window keeps its size, drawn, while
 *   "a dotted outline of the window moves with the pointer" and the window is
 *   redrawn "in the shape of the dotted outline" at the release (HIG7
 *   pp.156-157, Figure 5-26). It is the outline of the new frame, its
 *   content region, and the grow box at the content's corner: Mac OS 8.5
 *   draws the content region notched around a 15-px grow box, System 7.5
 *   the title bar's line and the scroll bars' lines.
 *
 * The core places the parts; the active package draws them, as it draws the
 * zoom rectangles: `data-classicy-part` `drag-outline`, with
 * `drag-outline-tab` on it for a pop-up window's tab; `grow-outline` (the
 * new frame, its shadow included) and, side by side inside it,
 * `grow-outline-content` (the content region) and `grow-outline-grow-box`
 * (the grow box, at the content's corner). Each carries the desktop's corner
 * from its own as `--classicy-pattern-origin-x` / `-y`, so a package lays its
 * pattern from the desktop, as QuickDraw laid the gray from the screen, and
 * two parts drawn over the same pixels in XOR cancel exactly.
 *
 * Drawn in a layer the core appends to the window's desktop, outside React,
 * so a gesture never re-renders anything: over every window, the Control
 * Strip and the floating layer, and under the menu bar, as the Window
 * Manager drew in its port, the desktop less the menu bar.
 */

import "./ClassicyWindowOutline.scss";
import type { ClassicyAppearanceLayout } from "@/Appearance/ClassicyAppearancePackage";
import { classicyContainingBlockOrigin } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { classicyBoxShadowInkBox } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";
import { classicyWindowContentRect } from "@/SystemFolder/SystemResources/Window/ClassicyZoomRects";

/** The class of the layer that holds a window's outline. */
export const CLASSICY_WINDOW_OUTLINES_CLASS = "classicyWindowOutlines";
/** The class of the drag outline. */
export const CLASSICY_DRAG_OUTLINE_CLASS = "classicyDragOutline";
/** The class of the tab a pop-up window's drag outline has. */
export const CLASSICY_DRAG_OUTLINE_TAB_CLASS = "classicyDragOutlineTab";
/** The class of the grow image's frame. */
export const CLASSICY_GROW_OUTLINE_CLASS = "classicyGrowOutline";
/** The class of the grow image's content region. */
export const CLASSICY_GROW_OUTLINE_CONTENT_CLASS = "classicyGrowOutlineContent";
/** The class of the grow image's grow box. */
export const CLASSICY_GROW_OUTLINE_GROW_BOX_CLASS =
	"classicyGrowOutlineGrowBox";

/** The `data-classicy-part` of each piece a package draws. */
export const CLASSICY_WINDOW_OUTLINE_PARTS = Object.freeze({
	drag: "drag-outline",
	dragTab: "drag-outline-tab",
	grow: "grow-outline",
	growContent: "grow-outline-content",
	growBox: "grow-outline-grow-box",
} as const);

/** How a window move and resize show themselves while the button is down. */
export type ClassicyWindowDragFeedback = NonNullable<
	ClassicyAppearanceLayout["window"]["dragFeedback"]
>;

/** Pixels on each side of a box. */
type Sides = { left: number; top: number; right: number; bottom: number };

/**
 * What a window's outline is drawn from, measured once at the press: how far
 * its painted structure (its outer shadow) reaches past its border box on
 * each side, where its content region lies inside the border box, the size
 * of its grow box, and how far its containing block's corner lies from the
 * desktop's padding box (the outline's coordinates are the desktop's).
 */
export type ClassicyWindowOutlineGeometry = {
	ink: Sides;
	content: Sides;
	growBox: [number, number];
	offset: [number, number];
};

/**
 * Measures `el`, a window on `desktop`, for its outline. Everything is read
 * from the drawn window, since each package draws its own frame, shadow,
 * title bar and grow box.
 */
export function measureClassicyWindowOutline(
	el: HTMLElement,
	desktop: HTMLElement,
): ClassicyWindowOutlineGeometry {
	const box = el.getBoundingClientRect();
	const ink = classicyBoxShadowInkBox(el);
	const content = classicyWindowContentRect(el);
	const grow = Array.from(el.querySelectorAll(".classicyWindowResizer"))
		.find((part) => part.closest(".classicyWindow") === el)
		?.getBoundingClientRect();
	const desktopBox = desktop.getBoundingClientRect();
	const [originX, originY] = classicyContainingBlockOrigin(el);
	return {
		ink: {
			left: Math.max(0, box.left - ink.left),
			top: Math.max(0, box.top - ink.top),
			right: Math.max(0, ink.right - box.right),
			bottom: Math.max(0, ink.bottom - box.bottom),
		},
		content: {
			left: Math.max(0, content.left - box.left),
			top: Math.max(0, content.top - box.top),
			right: Math.max(0, box.right - (content.left + content.width)),
			bottom: Math.max(0, box.bottom - (content.top + content.height)),
		},
		growBox: grow ? [grow.width, grow.height] : [0, 0],
		offset: [
			originX - (desktopBox.left + desktop.clientLeft),
			originY - (desktopBox.top + desktop.clientTop),
		],
	};
}

/** A pop-up window's tab, as its drag outline draws it. */
export type ClassicyWindowOutlineTab = {
	left: number;
	width: number;
	height: number;
};

/** A drawn outline, which follows the gesture until it is removed. */
export type ClassicyWindowOutlineHandle = {
	/**
	 * Draws the outline of the window's border box at `position` (its
	 * `left`/`top`, counted as the window's own are) and `size` (the border
	 * box's), or hides it (`null`): the pointer outside the drag's bounds.
	 * A drag outline given a `tab` is a pop-up window's: `position` and
	 * `size` are its body's, and the tab, its `left` counted as `position`
	 * is, stands on the body's top as the part `drag-outline-tab`. The body
	 * then carries the tab's place from its own corner as
	 * `--classicy-drag-outline-tab-left` and `-width`, so a package can leave
	 * the line between the two out.
	 */
	place: (
		position: readonly [number, number] | null,
		size: readonly [number, number],
		tab?: ClassicyWindowOutlineTab,
	) => void;
	/** Erases it and its layer. */
	remove: () => void;
};

const setPatternOrigin = (el: HTMLElement, x: number, y: number) => {
	el.style.setProperty("--classicy-pattern-origin-x", `${-x}px`);
	el.style.setProperty("--classicy-pattern-origin-y", `${-y}px`);
};

const place = (
	el: HTMLElement,
	left: number,
	top: number,
	width: number,
	height: number,
) => {
	el.style.left = `${left}px`;
	el.style.top = `${top}px`;
	el.style.width = `${Math.max(0, width)}px`;
	el.style.height = `${Math.max(0, height)}px`;
};

const part = (doc: Document, className: string, name: string) => {
	const el = doc.createElement("div");
	el.className = className;
	el.setAttribute("data-classicy-part", name);
	return el;
};

/** Rounds to a whole pixel, as the Window Manager drew on the screen's grid. */
const whole = (value: number) => Math.round(value);

/**
 * Starts the outline of a gesture on `el`, a window: the drag outline
 * (`kind` `"drag"`) or the grow image (`"grow"`, with the grow box in
 * `corner`). Hidden until placed. Null when the window is on no desktop
 * (nothing to draw it on; the gesture then shows itself live).
 *
 * The grow image's root (`grow-outline`, the new frame with its shadow)
 * holds the content region (`grow-outline-content`) and the grow box
 * (`grow-outline-grow-box`, at the content's corner) side by side, never
 * nested, so a package may draw each with a mask; it carries their places
 * from its own corner as `--classicy-grow-outline-content-left`, `-top`,
 * `-width` and `-height`, and the grow box's size as
 * `--classicy-grow-outline-box-width` and `-height`, for a package that
 * draws lines across them (System 7's scroll bars).
 */
export function startClassicyWindowOutline(
	el: HTMLElement,
	kind: "drag" | "grow",
	corner: ClassicyAppearanceLayout["window"]["growBoxCorner"] = "bottom-right",
): ClassicyWindowOutlineHandle | null {
	const desktop = el.closest<HTMLElement>(".classicyDesktop");
	if (!desktop) return null;
	const geometry = measureClassicyWindowOutline(el, desktop);
	const doc = el.ownerDocument;
	const layer = doc.createElement("div");
	layer.className = CLASSICY_WINDOW_OUTLINES_CLASS;
	layer.setAttribute("aria-hidden", "true");
	const outline =
		kind === "drag"
			? part(
					doc,
					CLASSICY_DRAG_OUTLINE_CLASS,
					CLASSICY_WINDOW_OUTLINE_PARTS.drag,
				)
			: part(
					doc,
					CLASSICY_GROW_OUTLINE_CLASS,
					CLASSICY_WINDOW_OUTLINE_PARTS.grow,
				);
	outline.hidden = true;
	layer.append(outline);
	// A pop-up window's tab, made when a drag outline is first given one, so
	// that no other window's outline has the part.
	let dragTab: HTMLElement | null = null;
	const [boxWidth, boxHeight] = geometry.growBox;
	let content: HTMLElement | null = null;
	let growBox: HTMLElement | null = null;
	if (kind === "grow") {
		content = part(
			doc,
			CLASSICY_GROW_OUTLINE_CONTENT_CLASS,
			CLASSICY_WINDOW_OUTLINE_PARTS.growContent,
		);
		growBox = part(
			doc,
			CLASSICY_GROW_OUTLINE_GROW_BOX_CLASS,
			CLASSICY_WINDOW_OUTLINE_PARTS.growBox,
		);
		// A window with no grow box drawn has no notch.
		growBox.hidden = boxWidth <= 0 || boxHeight <= 0;
		outline.style.setProperty(
			"--classicy-grow-outline-box-width",
			`${whole(boxWidth)}px`,
		);
		outline.style.setProperty(
			"--classicy-grow-outline-box-height",
			`${whole(boxHeight)}px`,
		);
		outline.append(content, growBox);
	}
	desktop.append(layer);

	const { ink, offset } = geometry;
	// The tab on an outline whose corner is at `left`, `top`, or none.
	const placeTab = (
		tab: ClassicyWindowOutlineTab | undefined,
		left: number,
		top: number,
	) => {
		if (kind !== "drag") return;
		if (!tab) {
			if (dragTab) dragTab.hidden = true;
			outline.style.removeProperty("--classicy-drag-outline-tab-left");
			outline.style.removeProperty("--classicy-drag-outline-tab-width");
			return;
		}
		if (!dragTab) {
			dragTab = part(
				doc,
				CLASSICY_DRAG_OUTLINE_TAB_CLASS,
				CLASSICY_WINDOW_OUTLINE_PARTS.dragTab,
			);
			// Beside the outline, not in it, so a package may mask either.
			layer.append(dragTab);
		}
		dragTab.hidden = false;
		const tabLeft = whole(tab.left + offset[0]);
		const [width, height] = [whole(tab.width), whole(tab.height)];
		place(dragTab, tabLeft, top - height, width, height);
		setPatternOrigin(dragTab, tabLeft, top - height);
		outline.style.setProperty(
			"--classicy-drag-outline-tab-left",
			`${tabLeft - left}px`,
		);
		outline.style.setProperty(
			"--classicy-drag-outline-tab-width",
			`${width}px`,
		);
	};
	return {
		place: (position, size, tab) => {
			if (!position) {
				outline.hidden = true;
				if (dragTab) dragTab.hidden = true;
				return;
			}
			const left = whole(position[0] + offset[0] - ink.left);
			const top = whole(position[1] + offset[1] - ink.top);
			place(
				outline,
				left,
				top,
				whole(size[0] + ink.left + ink.right),
				whole(size[1] + ink.top + ink.bottom),
			);
			setPatternOrigin(outline, left, top);
			placeTab(tab, left, top);
			if (content && growBox) {
				const c = geometry.content;
				const cLeft = whole(ink.left + c.left);
				const cTop = whole(ink.top + c.top);
				const cWidth = Math.max(0, whole(size[0] - c.left - c.right));
				const cHeight = Math.max(0, whole(size[1] - c.top - c.bottom));
				place(content, cLeft, cTop, cWidth, cHeight);
				setPatternOrigin(content, left + cLeft, top + cTop);
				outline.style.setProperty(
					"--classicy-grow-outline-content-left",
					`${cLeft}px`,
				);
				outline.style.setProperty(
					"--classicy-grow-outline-content-top",
					`${cTop}px`,
				);
				outline.style.setProperty(
					"--classicy-grow-outline-content-width",
					`${cWidth}px`,
				);
				outline.style.setProperty(
					"--classicy-grow-outline-content-height",
					`${cHeight}px`,
				);
				const boxLeft =
					cLeft + (corner.endsWith("left") ? 0 : cWidth - whole(boxWidth));
				const boxTop =
					cTop + (corner.startsWith("top") ? 0 : cHeight - whole(boxHeight));
				place(growBox, boxLeft, boxTop, whole(boxWidth), whole(boxHeight));
				setPatternOrigin(growBox, left + boxLeft, top + boxTop);
			}
			outline.hidden = false;
		},
		remove: () => layer.remove(),
	};
}
