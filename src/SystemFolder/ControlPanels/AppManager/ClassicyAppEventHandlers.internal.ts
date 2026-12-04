import type { AppEventHandler } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";

/**
 * The kernel's plugin routing table: one reducer per action-type prefix,
 * checked before the generic `ClassicyApp*` handler. `registerApp`
 * (ClassicyAppManifest.ts) is the only public way in; this module is not
 * part of the package's API (4.0 removed `registerAppEventHandler`).
 */
const pluginEventHandlers: Array<{
	prefix: string;
	handler: AppEventHandler;
}> = [];

/**
 * Route actions whose type starts with `prefix` to `handler`. Registering
 * the same prefix a second time is a no-op (the first registration wins).
 */
export function registerClassicyAppEventHandler(
	prefix: string,
	handler: AppEventHandler,
): void {
	if (pluginEventHandlers.some((entry) => entry.prefix === prefix)) {
		return;
	}
	pluginEventHandlers.push({ prefix, handler });
}

/** The first registration whose prefix `actionType` starts with. */
export function findClassicyAppEventHandler(actionType: string) {
	return pluginEventHandlers.find(({ prefix }) =>
		actionType.startsWith(prefix),
	);
}

/** The registration for exactly `prefix`. */
export function getClassicyAppEventHandler(prefix: string) {
	return pluginEventHandlers.find((entry) => entry.prefix === prefix);
}
