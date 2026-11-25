import { useEffect } from "react";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";

/** How often the network time is checked while it is on. */
export const CLASSICY_NETWORK_TIME_CHECK_MS = 60_000;

/**
 * Whether the clock is due a network sync now, by Date & Time's Server
 * Options (Mac OS 8.5, the audit's D19): "automatically, when the system
 * clock is different from the time server", when Classicy's clock reads a
 * second or more off the computer's (Classicy's time server); "every N
 * hours", when N hours have passed since the last sync (or none was made);
 * "manually", never (Set Time Now only). Never while the host locks the
 * clock (`dateTimeLocked`) or holds it (`paused`, `boundaryLocked`).
 */
export function isClassicyNetworkTimeDue(
	state: ReturnType<typeof useAppManager.getState>,
	clockMs: number,
	nowMs: number,
): boolean {
	const dt = state.System.Manager.DateAndTime;
	const nt = dt.networkTime;
	if (!nt?.enabled) return false;
	if (dt.dateTimeLocked || dt.paused || dt.boundaryLocked) return false;
	if (nt.update === "automatic") return Math.abs(clockMs - nowMs) >= 1000;
	if (nt.update === "every") {
		const last = nt.lastSync === null ? Number.NaN : Date.parse(nt.lastSync);
		return !Number.isFinite(last) || nowMs - last >= nt.everyHours * 3_600_000;
	}
	return false;
}

/**
 * Keeps Classicy's clock on the network time while "Use a Network Time
 * Server" is on: checked as Date & Time mounts and once a minute after,
 * each check that is due dispatching `ClassicyManagerDateTimeSync`.
 * Mounted once, by Date & Time (always mounted with the control panels).
 */
export function useClassicyNetworkTime(): void {
	const enabled = useAppManager(
		(s) => s.System.Manager.DateAndTime.networkTime?.enabled === true,
	);
	useEffect(() => {
		if (!enabled || typeof window === "undefined") return;
		const check = () => {
			if (
				isClassicyNetworkTimeDue(
					useAppManager.getState(),
					classicyFileSystemNow().getTime(),
					Date.now(),
				)
			)
				dispatch({ type: "ClassicyManagerDateTimeSync" });
		};
		check();
		const id = setInterval(check, CLASSICY_NETWORK_TIME_CHECK_MS);
		return () => clearInterval(id);
	}, [enabled]);
}
