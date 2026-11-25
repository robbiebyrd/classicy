import { type RefObject, useEffect } from "react";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { onClassicyDesktopResize } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";

/**
 * Keeps the desktop's icons where it shows them: when the desktop mounts (a
 * session saved on a larger desktop, restored on this one) and whenever its
 * box changes size, icons it no longer shows any of go to the nearest free
 * cell of its grid (`ClassicyDesktopIconBringIntoView`,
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
		return onClassicyDesktopResize(desktop, bringIntoView);
	}, [dispatch, desktopRef]);
}
