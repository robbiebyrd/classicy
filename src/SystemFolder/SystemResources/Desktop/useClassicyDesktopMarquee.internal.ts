import { type RefObject, useRef } from "react";
import type { ClassicyAppearanceLayout } from "@/Appearance/ClassicyAppearancePackage";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyDesktopBoxKeep,
	classicyDesktopBoxSelection,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopSelectBox.internal";
import {
	type ClassicyMarqueeItem,
	type ClassicyMarqueePress,
	useClassicyMarqueeSelection,
} from "@/SystemFolder/SystemResources/File/useClassicyMarqueeSelection.internal";

/**
 * The desktop's selection rectangle: a drag from the bare desktop selects
 * the desktop icons it touches (`useClassicyMarqueeSelection`), through the
 * store's `Desktop.selectedIcons` (`ClassicyDesktopIconSelectBox`). The
 * desktop calls `start` from its mousedown and renders `marquee` in its root,
 * where it lies under every window, as the Finder drew it. Under Windows'
 * modifiers (`layout.selection.modifiers` "windows"), Shift adds what it
 * covers to the selection the press found and Control (or ⌘) toggles it
 * (`classicyDesktopBoxKeep`, `classicyDesktopBoxSelection`); else Shift
 * toggles it, as the Mac OS 8.1 Finder did.
 * @internal
 */
// The press as `classicyDesktopBoxKeep` reads it.
const pressEvent = (press: ClassicyMarqueePress) => ({
	button: 0,
	shiftKey: press.shiftKey,
	ctrlKey: press.ctrlKey === true,
	metaKey: press.metaKey === true,
});

export function useClassicyDesktopMarquee(
	desktopRef: RefObject<HTMLElement | null>,
	layout?: Pick<ClassicyAppearanceLayout, "selection">,
) {
	const dispatch = useAppManagerDispatch();
	// Whether the first icon a Control rectangle covered was selected
	// (`classicyDesktopBoxSelection`'s rule), for this gesture.
	const firstCoveredRef = useRef<boolean | undefined>(undefined);
	const windows = layout?.selection?.modifiers === "windows";
	return useClassicyMarqueeSelection({
		surfaceRef: desktopRef,
		getItems: () =>
			Array.from(
				desktopRef.current?.querySelectorAll<HTMLElement>(
					":scope > .classicyDesktopIcon",
				) ?? [],
				(el): ClassicyMarqueeItem => ({
					id: el.id.replace(/\.shortcut$/, ""),
					image: el.querySelector<HTMLImageElement>(
						".classicyDesktopIconMask img",
					),
					label: el.querySelector("p"),
				}),
			),
		getSelection: () =>
			useAppManager.getState().System.Manager.Desktop.selectedIcons ?? [],
		onSelect: (iconIds) =>
			dispatch({ type: "ClassicyDesktopIconSelectBox", iconIds }),
		// The desktop's own name for it, kept for hosts that style it.
		className: "classicyDesktopSelect",
		...(windows && layout
			? {
					keepsSelection: (press) => {
						firstCoveredRef.current = undefined;
						return classicyDesktopBoxKeep(pressEvent(press), layout) !== "none";
					},
					combine: (base, hits, press) => {
						const keep = classicyDesktopBoxKeep(pressEvent(press), layout);
						if (
							keep === "toggle" &&
							firstCoveredRef.current === undefined &&
							hits.length > 0
						)
							firstCoveredRef.current = base.includes(hits[0]);
						return classicyDesktopBoxSelection(
							[...base],
							[...hits],
							keep,
							firstCoveredRef.current,
						);
					},
				}
			: {}),
	});
}
