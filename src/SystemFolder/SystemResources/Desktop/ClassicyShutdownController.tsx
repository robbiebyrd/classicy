import { type FC, useCallback, useEffect, useState } from "react";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	closeClassicySessionPrograms,
	startClassicyFreshSession,
} from "@/SystemFolder/SystemResources/Taskbar/ClassicyShellSession.internal";
import "./ClassicyShutdownController.scss";

/**
 * The line Shut Down leaves on a Macintosh without soft power (System 7 /
 * Mac OS 8), drawn on a dark screen until a key or click powers it back on.
 */
export const CLASSICY_MAC_SAFE_TO_SWITCH_OFF =
	"It is now safe to switch off your Macintosh.";

/**
 * The dark screen Shut Down leaves. A key press or click powers back on; the
 * waking press is swallowed (capture) and the click that follows a press too,
 * so neither reaches the page. Mirrors the Windows shell's power screen
 * (`ClassicyPowerScreen`, `"off"`), Mac-worded and Mac-styled.
 */
const ClassicyMacShutdownScreen: FC<{ onWake: () => void }> = ({ onWake }) => {
	useEffect(() => {
		let woken = false;
		const swallowClick = (e: Event) => {
			e.preventDefault();
			e.stopPropagation();
			window.removeEventListener("click", swallowClick, true);
		};
		const wake = (e: Event) => {
			e.preventDefault();
			e.stopPropagation();
			if (woken) return;
			woken = true;
			if (e.type === "mousedown")
				window.addEventListener("click", swallowClick, true);
			onWake();
		};
		window.addEventListener("keydown", wake, true);
		window.addEventListener("mousedown", wake, true);
		return () => {
			window.removeEventListener("keydown", wake, true);
			window.removeEventListener("mousedown", wake, true);
			// The click that follows a press may land after the unmount.
			setTimeout(
				() => window.removeEventListener("click", swallowClick, true),
				0,
			);
		};
	}, [onWake]);
	return (
		<div className="classicyMacShutdownScreen" role="status">
			<p className="classicyMacShutdownScreenMessage">
				{CLASSICY_MAC_SAFE_TO_SWITCH_OFF}
			</p>
		</div>
	);
};

/**
 * Carries out the Finder Special menu's Restart and Shut Down under the Mac
 * packages (plan: issue #373). The menu dispatches `ClassicyDesktopEndSession`
 * ({ end }); this consumes each request once, keyed on the monotonic
 * `sessionEndRequestId` (the same rail `ClassicyOpenUrlController` uses), so a
 * reducer stays pure and the reload/side effects run here.
 *
 * Both first quit every program through its quit guard
 * (`closeClassicySessionPrograms`, which asks an app with unsaved work and
 * writes the desktop state once every program has closed). If a guard refuses
 * — the user chose Cancel — the Restart or Shut Down stops. Then Restart
 * replays the startup screen (`startClassicyFreshSession("restart")`), and
 * Shut Down shows the dark "safe to switch off" screen until a key or click
 * powers back on into a fresh startup.
 *
 * `ClassicyDesktop` mounts it only under a Mac package (no taskbar) and only
 * while `shutdownCommands` is on.
 */
export const ClassicyShutdownController: FC = () => {
	const dispatch = useAppManagerDispatch();
	const requestId = useAppManager(
		(s) => s.System.Manager.Desktop.sessionEndRequestId ?? 0,
	);
	const [shutDownScreen, setShutDownScreen] = useState(false);

	// requestId is the intentional trigger; the request is read fresh via
	// getState. The request is cleared before the async close runs (as
	// ClassicyOpenUrlController does), so a reload never replays it.
	useEffect(() => {
		if (requestId === 0) return;
		const request =
			useAppManager.getState().System.Manager.Desktop.sessionEndRequest;
		if (!request) return;
		dispatch({ type: "ClassicyDesktopClearSessionEndRequest" });
		let cancelled = false;
		void (async () => {
			// A program's quit guard may refuse (Cancel on an unsaved document):
			// that stops the Restart or Shut Down, as it does on the app's own
			// File > Quit. `cancelled` (the controller unmounted, or the host
			// turned the shutdown commands off) also stops the close mid-flight,
			// so it never keeps quitting programs once the session end no longer
			// applies.
			if (!(await closeClassicySessionPrograms(() => cancelled))) return;
			if (cancelled) return;
			if (request === "restart") startClassicyFreshSession("restart");
			else setShutDownScreen(true);
		})();
		return () => {
			cancelled = true;
		};
	}, [requestId, dispatch]);

	const wake = useCallback(() => {
		// A key or click powers the Macintosh back on into a fresh startup, as
		// the power switch did after Shut Down.
		startClassicyFreshSession("restart");
	}, []);

	if (!shutDownScreen) return null;
	return <ClassicyMacShutdownScreen onWake={wake} />;
};
