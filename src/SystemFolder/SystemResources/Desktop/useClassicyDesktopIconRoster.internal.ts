import { useRef } from "react";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import type { ClassicyStoreSystemDesktopManagerIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";

type Icon = ClassicyStoreSystemDesktopManagerIcon;

/**
 * Whether `next` holds the same icons as `previous`, field for field, but
 * for where they are (`location`).
 */
export function sameClassicyDesktopIconsButPlace(
	previous: readonly Icon[],
	next: readonly Icon[],
): boolean {
	if (previous === next) return true;
	if (previous.length !== next.length) return false;
	for (let i = 0; i < next.length; i++) {
		const a = previous[i] as unknown as Record<string, unknown>;
		const b = next[i] as unknown as Record<string, unknown>;
		if (a === b) continue;
		const keys = Object.keys(b);
		if (Object.keys(a).length !== keys.length) return false;
		for (const key of keys) {
			if (key === "location") continue;
			if (!Object.hasOwn(a, key) || !Object.is(a[key], b[key])) return false;
		}
	}
	return true;
}

/**
 * The desktop's icon records, as a list that changes only when an icon is
 * added, removed, reordered or changed in anything but its place. A drag
 * writes an icon's `location` on every frame it moves; the desktop, which
 * draws every application and the menu bar beneath it, need not draw again
 * for that (each `ClassicyDesktopIcon` reads its own place). The records
 * this returns may hold an old `location`: code that needs where the icons
 * are reads the store when it acts (`useAppManager.getState()`).
 */
export function useClassicyDesktopIconRoster(): Icon[] {
	const lastRef = useRef<Icon[] | null>(null);
	return useAppManager((s) => {
		const icons = s.System.Manager.Desktop.icons;
		const last = lastRef.current;
		if (last && sameClassicyDesktopIconsButPlace(last, icons)) return last;
		lastRef.current = icons;
		return icons;
	});
}
