/**
 * One active tab per desktop. Every tab of an origin reads and writes the
 * same saved desktop (`classicyDesktopState`) and file system, each writing
 * its whole copy, so two tabs open at once overwrote each other's changes.
 * The first tab to start takes the session lock (the Web Locks API) and is
 * the only one that saves; a later tab shows that the desktop is open
 * elsewhere and saves nothing, until the user chooses to use it there
 * (`takeOverClassicySession`): the owner writes what it has pending, stops
 * saving and lets the lock go, and the new tab reloads holding it, so it
 * starts from what the owner saved.
 *
 * Store-free: the store's and the file system's writers ask
 * `isClassicySessionWritable()` before writing, and register what they write
 * when the session is gained or given up (`onClassicySessionOwned`,
 * `onClassicySessionReleasing`). Without the Web Locks API, or when the host
 * opts out (`ClassicyDesktop`'s `sessionLock={false}`), the lock is never
 * taken and every tab writes, as before.
 */

/** Where this tab stands: not started (or no Web Locks API), waiting for the
 * lock's answer, holding it, or locked out by another tab. */
export type ClassicySessionStatus =
	| "unlocked"
	| "pending"
	| "owner"
	| "elsewhere";

export const CLASSICY_SESSION_LOCK_NAME = "classicy-desktop-session";
export const CLASSICY_SESSION_CHANNEL_NAME = "classicy-desktop-session";

type ClassicySessionMessage = { type: "takeover" };

let status: ClassicySessionStatus = "unlocked";
let started = false;
let releaseLock: (() => void) | null = null;
let channel: BroadcastChannel | null = null;
const statusListeners = new Set<() => void>();
const ownedCallbacks = new Set<() => void>();
const releasingCallbacks = new Set<() => void>();

function setStatus(next: ClassicySessionStatus): void {
	if (status === next) return;
	status = next;
	if (next === "owner") for (const callback of ownedCallbacks) callback();
	for (const listener of statusListeners) listener();
}

/** This tab's standing. */
export function getClassicySessionStatus(): ClassicySessionStatus {
	return status;
}

/**
 * Whether this tab may write the saved desktop and file system now: it holds
 * the session, or no lock is in use. Not while the lock's answer is pending
 * (writes wait, `onClassicySessionOwned`) or another tab holds it.
 */
export function isClassicySessionWritable(): boolean {
	return status === "owner" || status === "unlocked";
}

/** Runs `callback` each time this tab gains the session (writes held back
 * while the answer was pending land then). Returns an unsubscribe. */
export function onClassicySessionOwned(callback: () => void): () => void {
	ownedCallbacks.add(callback);
	return () => ownedCallbacks.delete(callback);
}

/** Runs `callback` when this tab is about to give the session up, while it
 * may still write: the place to write what is pending. Returns an
 * unsubscribe. */
export function onClassicySessionReleasing(callback: () => void): () => void {
	releasingCallbacks.add(callback);
	return () => releasingCallbacks.delete(callback);
}

/** Subscribes to status changes (for `useSyncExternalStore`). */
export function subscribeClassicySession(listener: () => void): () => void {
	statusListeners.add(listener);
	return () => statusListeners.delete(listener);
}

function locks(): LockManager | undefined {
	return typeof navigator !== "undefined" ? navigator.locks : undefined;
}

function openChannel(): void {
	if (channel || typeof BroadcastChannel === "undefined") return;
	channel = new BroadcastChannel(CLASSICY_SESSION_CHANNEL_NAME);
	channel.onmessage = (event: MessageEvent<ClassicySessionMessage>) => {
		if (event.data?.type === "takeover" && status === "owner")
			giveUpClassicySession();
	};
}

/** Writes what is pending, stops writing, and lets the lock go. */
function giveUpClassicySession(): void {
	for (const callback of releasingCallbacks) callback();
	setStatus("elsewhere");
	releaseLock?.();
	releaseLock = null;
}

/**
 * Asks for the session once per page. Idempotent; a no-op without the Web
 * Locks API (every write then goes ahead, as before).
 */
export function startClassicySessionLock(): void {
	if (started) return;
	const manager = locks();
	if (!manager) return;
	started = true;
	setStatus("pending");
	openChannel();
	void manager
		.request(CLASSICY_SESSION_LOCK_NAME, { ifAvailable: true }, (lock) => {
			if (!lock) {
				setStatus("elsewhere");
				return undefined;
			}
			setStatus("owner");
			// Held until this tab gives it up or the page goes away.
			return new Promise<void>((resolve) => {
				releaseLock = resolve;
			});
		})
		.catch(() => {
			// A lock the browser refuses (an opaque origin): write as before.
			setStatus("unlocked");
		});
}

/**
 * Uses the desktop in this tab: asks the tab holding it to write what it has
 * and let go, then reloads holding the lock, so this tab starts from what
 * the other one saved. `reload` is for tests.
 */
export function takeOverClassicySession(
	reload: () => void = () => window.location.reload(),
): void {
	const manager = locks();
	if (!manager) return;
	openChannel();
	void manager.request(CLASSICY_SESSION_LOCK_NAME, () => {
		reload();
		// Held until the reload takes the page away.
		return new Promise<void>(() => {});
	});
	channel?.postMessage({ type: "takeover" } satisfies ClassicySessionMessage);
}

/** Tests only: back to a page that never asked. The writers' callbacks,
 * registered once when their modules load, stay. */
export function resetClassicySessionForTests(): void {
	releaseLock?.();
	releaseLock = null;
	channel?.close();
	channel = null;
	started = false;
	status = "unlocked";
	statusListeners.clear();
}
