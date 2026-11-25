import { type RefObject, useEffect } from "react";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { onClassicyDesktopResize } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";

/**
 * Keeps the desktop's icons where it shows them: when the desktop mounts (a
 * session saved on a larger desktop, restored on this one), whenever its
 * box changes size and whenever the browser window does (a desktop larger
 * than the browser window shows less of itself when the window shrinks,
 * its own box unchanged), icons out of reach in the part that shows go to
 * the nearest free cell of its grid (`ClassicyDesktopIconBringIntoView`,
 * `ClassicyDesktopIconReach.internal.ts`). Mounted after the icons' own
 * registrations, which are its children's effects.
 */
export function useClassicyDesktopIconsInView(
	desktopRef: RefObject<HTMLElement | null>,
): void {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		const desktop = desktopRef.current;
		if (!desktop) return;
		const bringIntoView = () =>
			dispatch({ type: "ClassicyDesktopIconBringIntoView" });
		bringIntoView();
		const stopWatching = onClassicyDesktopResize(desktop, bringIntoView);
		window.addEventListener("resize", bringIntoView);
		return () => {
			stopWatching();
			window.removeEventListener("resize", bringIntoView);
		};
	}, [dispatch, desktopRef]);
}
