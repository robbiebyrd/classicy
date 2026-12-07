import {
	flushAppManagerPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { requestClassicyAppQuit } from "@/SystemFolder/SystemResources/App/ClassicyAppQuit";
import { resetStartupScreenSession } from "@/SystemFolder/SystemResources/Boot/ClassicyStartupScreenSession";

/**
 * Ending the Windows shell's session (plan 0020-w98 E2): what Shut down,
 * Restart and Log Off do before the screen goes dark or the page reloads.
 * Internal: not exported from the package.
 */

/** The Finder's app id: the desktop itself, which a session end keeps. */
const FINDER_APP_ID = "Finder.app";

/**
 * Closes every program, as Windows does before it shuts down, restarts or
 * logs off: each open app that is neither an extension nor the Finder is quit
 * through its File > Quit path (`requestClassicyAppQuit`), one at a time, so
 * an app with unsaved work runs its quit guard and asks — SimpleText and
 * HyperCard do (Windows' WM_QUERYENDSESSION). If a guard refuses (the user
 * chose Cancel), the close stops and this resolves `false`, so the caller
 * cancels the Shut Down, Restart or Log Off, as Windows 98 did when a program
 * refused to close; programs already closed stay closed, as they quit one at
 * a time. The Finder is the desktop (the Explorer) and is kept, its folder
 * windows with it, since Windows 98's Explorer reopens at logon the folder
 * windows open at shutdown. When every program has closed, the state is
 * written at once (`flushAppManagerPersistence`) so a reload that follows
 * keeps it.
 *
 * Resolves `true` when every program closed, `false` when a guard refused.
 * Internal: not exported from the package.
 */
export const closeClassicySessionPrograms = async (
	isCancelled: () => boolean = () => false,
): Promise<boolean> => {
	// The app list is re-read each pass rather than snapshotted once: a program
	// that opens while a quit guard is awaiting its answer (its confirmation
	// dialog) would otherwise be missed and left open, then flushed as running.
	// Quitting removes programs so this converges; the `done` set stops it
	// retrying one whose guard refused-but-left-it-open or that reopens itself.
	//
	// `isCancelled` lets the caller stop the close when its session end no
	// longer applies — the Mac controller unmounts, or the host turns the
	// shutdown commands off, while a quit guard is still awaiting an answer.
	// Without it the close would keep quitting and persisting programs and
	// then be suppressed, leaving the desktop running with its apps gone.
	const done = new Set<string>();
	for (;;) {
		if (isCancelled()) return false;
		const { apps } = useAppManager.getState().System.Manager.Applications;
		const next = Object.values(apps).find(
			(app) =>
				app?.open === true &&
				app.extension !== true &&
				app.id !== FINDER_APP_ID &&
				!done.has(app.id),
		);
		if (!next) break;
		done.add(next.id);
		if (!(await requestClassicyAppQuit(next.id))) return false;
		if (isCancelled()) return false;
	}
	// The state is written at once; a failed or not-permitted write (another
	// tab holds the session) returns false, so the caller cancels the Restart
	// or Shut Down rather than reload with the session's changes unsaved.
	return flushAppManagerPersistence();
};

/** How a session ends after its programs close. */
export type ClassicySessionEnd =
	/** Restart (and the power coming back after Shut down): the startup
	 * screen plays again. */
	| "restart"
	/** Log Off: the next session starts with no startup screen, as Windows
	 * logs on again without restarting. */
	| "logOff";

/**
 * Starts a fresh session: the page reloads (`reload`, the page's own by
 * default) with every setting and file kept (Classicy's Reset PRAM is the
 * path that clears them). For `"restart"` the startup screen's
 * once-per-session mark is cleared first, so the boot plays again, as
 * Windows restarts.
 */
export const startClassicyFreshSession = (
	end: ClassicySessionEnd,
	reload: () => void = () => window.location.reload(),
): void => {
	if (end === "restart") resetStartupScreenSession();
	reload();
};
