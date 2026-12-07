/**
 * Whether the Finder's Special menu offers Restart and Shut Down under the
 * Mac packages (`ClassicyDesktop`'s `shutdownCommands`, through this context).
 * A host embedding Classicy as a component — an embedded desktop that must
 * not reload the page — can turn them off. On by default. Windows 98 is
 * unaffected: it shuts down and restarts from its Start menu, not the Special
 * menu.
 */

import { createContext, useContext } from "react";

/** The host's choice for a desktop; undefined means on (the default). */
export const ClassicyShutdownCommandsContext = createContext<
	boolean | undefined
>(undefined);

/** Whether Restart and Shut Down are offered (above); on unless a host opts out. */
export function useClassicyShutdownCommands(): boolean {
	return useContext(ClassicyShutdownCommandsContext) ?? true;
}
