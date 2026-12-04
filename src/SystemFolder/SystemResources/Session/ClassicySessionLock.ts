/**
 * One active tab per desktop. Every tab of an origin reads and writes the
 * same saved desktop (`classicyDesktopState`) and file system, each writing
 * its whole copy, so two tabs open at once overwrote each other's changes.
 * The first tab to start takes the session lock (the Web Locks API) and is
 * the only one that saves; a later tab shows that the desktop is open
 * elsewhere and saves nothing, until the user chooses to use it there
 * (`takeOverClassicySession`).
 *
 * The hand-off, over a `BroadcastChannel`: the new tab asks; the holder
 * answers at once (`ack`), writes what it has pending (the
 * `onClassicySessionReleasing` callbacks) and, when a write fails, refuses
 * (`refused`) and keeps the desktop, so nothing unsaved is lost; else it
 * stops writing, waits (at most `CLASSICY_SESSION_HANDOFF_WAIT_MS`) for work
 * still reaching a backend (`onClassicySessionHandoff`), and lets the lock
 * go. The new tab then reloads holding it, starting from what was saved. A
 * holder that never answers (no channel, a stuck page) is taken from after
 * `CLASSICY_SESSION_ACK_TIMEOUT_MS` with the Web Locks API's `steal`; the
 * holder sees its lock taken and stops writing.
 *
 * Store-free: the store's and the file system's writers ask
 * `isClassicySessionWritable()` before writing, and register what they do
 * when the session is gained or given up. Without the Web Locks API, or
 * when the host opts out (`ClassicyDesktop`'s `sessionLock={false}`), the
 * lock is never taken and every tab writes, as before.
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
/** How long a tab asking for the desktop waits for the holder's answer
 * before taking the lock (`steal`). */
export const CLASSICY_SESSION_ACK_TIMEOUT_MS = 2000;
/** How long the holder waits for backend work before letting go anyway. */
export const CLASSICY_SESSION_HANDOFF_WAIT_MS = 5000;

/** Why a hand-off did not happen. */
export class ClassicySessionTakeoverError extends Error {
	constructor(
		readonly reason: "refused" | "failed",
		options?: { cause?: unknown },
	) {
		super(
			reason === "refused"
				? "The other tab could not save its changes and kept the desktop."
				: "The desktop could not be moved to this tab.",
			options,
		);
		this.name = "ClassicySessionTakeoverError";
	}
}

type ClassicySessionMessage =
	| { type: "takeover"; id: string }
	| { type: "ack"; id: string }
	| { type: "refused"; id: string };

let status: ClassicySessionStatus = "unlocked";
let started = false;
let releaseLock: (() => void) | null = null;
let channel: BroadcastChannel | null = null;
const statusListeners = new Set<() => void>();
const ownedCallbacks = new Set<() => void>();
const releasingCallbacks = new Set<() => boolean>();
const handoffWaits = new Set<() => Promise<unknown>>();

const writable = (s: ClassicySessionStatus) =>
	s === "owner" || s === "unlocked";

function setStatus(next: ClassicySessionStatus): void {
	if (status === next) return;
	const was = status;
	status = next;
	// Writing became possible: what was held back lands now.
	if (writable(next) && !writable(was))
		for (const callback of ownedCallbacks) callback();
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
	return writable(status);
}

/** Runs `callback` each time this tab may write again after waiting (the
 * session granted, or the lock unavailable): writes held back land then.
 * Returns an unsubscribe. */
export function onClassicySessionOwned(callback: () => void): () => void {
	ownedCallbacks.add(callback);
	return () => ownedCallbacks.delete(callback);
}

/** Runs `callback` when another tab asks for the desktop, while this one may
 * still write: the place to write what is pending. Returning `false` (a
 * write failed) refuses the hand-off. Returns an unsubscribe. */
export function onClassicySessionReleasing(
	callback: () => boolean,
): () => void {
	releasingCallbacks.add(callback);
	return () => releasingCallbacks.delete(callback);
}

/** Work the holder waits for (at most `CLASSICY_SESSION_HANDOFF_WAIT_MS`)
 * after it stops writing and before it lets the lock go: calls still
 * reaching a backend. Returns an unsubscribe. */
export function onClassicySessionHandoff(
	wait: () => Promise<unknown>,
): () => void {
	handoffWaits.add(wait);
	return () => handoffWaits.delete(wait);
}

/** Subscribes to status changes (for `useSyncExternalStore`). */
export function subscribeClassicySession(listener: () => void): () => void {
	statusListeners.add(listener);
	return () => statusListeners.delete(listener);
}

function locks(): LockManager | undefined {
	return typeof navigator !== "undefined" ? navigator.locks : undefined;
}

function post(message: ClassicySessionMessage): void {
	channel?.postMessage(message);
}

function openChannel(): void {
	if (channel || typeof BroadcastChannel === "undefined") return;
	channel = new BroadcastChannel(CLASSICY_SESSION_CHANNEL_NAME);
	channel.addEventListener(
		"message",
		(event: MessageEvent<ClassicySessionMessage>) => {
			if (event.data?.type === "takeover" && status === "owner")
				void handOver(event.data.id);
		},
	);
}

const withinHandoffWait = (work: Promise<unknown>) =>
	Promise.race([
		work,
		new Promise((resolve) =>
			setTimeout(resolve, CLASSICY_SESSION_HANDOFF_WAIT_MS),
		),
	]);

/** Writes what is pending, then stops writing and lets the lock go; or,
 * when a write fails, refuses and keeps the desktop. */
async function handOver(id: string): Promise<void> {
	post({ type: "ack", id });
	let written = true;
	for (const callback of releasingCallbacks) {
		try {
			if (callback() === false) written = false;
		} catch {
			written = false;
		}
	}
	if (!written) {
		post({ type: "refused", id });
		return;
	}
	setStatus("elsewhere");
	await withinHandoffWait(
		Promise.allSettled([...handoffWaits].map((wait) => wait())),
	);
	releaseLock?.();
	releaseLock = null;
}

/**
 * Asks for the session once per page. Idempotent; a no-op without the Web
 * Locks API (every write then goes ahead, as before).
 */
export function startClassicySessionLock(): void {
	// Only a browser page holds the desktop. Node 24 has `navigator.locks` and
	// `BroadcastChannel` too, and a server render runs the desktop's state
	// initializer: an open channel and a lock never let go would keep the
	// process alive (story 0223-a0y's host-runtime check).
	if (
		started ||
		typeof window === "undefined" ||
		typeof document === "undefined"
	)
		return;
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
			releaseLock = null;
			// Taken by another tab (`steal`): this one stops writing. Else the
			// browser refused the lock (an opaque origin): write as before.
			setStatus(status === "owner" ? "elsewhere" : "unlocked");
		});
}

const newId = () =>
	globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

/**
 * Uses the desktop in this tab: asks the tab holding it to write what it has
 * and let go, then reloads holding the lock, so this tab starts from what
 * the other one saved. Rejects with a `ClassicySessionTakeoverError` when the
 * holder refuses (a write failed: it keeps the desktop) or the lock cannot be
 * had. `options` are for tests: what reloads the page, and how long to wait
 * for the holder's answer.
 */
export function takeOverClassicySession(
	options: { reload?: () => void; ackTimeoutMs?: number } = {},
): Promise<void> {
	const {
		reload = () => window.location.reload(),
		ackTimeoutMs = CLASSICY_SESSION_ACK_TIMEOUT_MS,
	} = options;
	const manager = locks();
	if (!manager)
		return Promise.reject(new ClassicySessionTakeoverError("failed"));
	openChannel();
	const id = newId();
	return new Promise<void>((resolve, reject) => {
		let settled = false;
		let stealing = false;
		const waiting = new AbortController();
		const finish = (error?: unknown) => {
			if (settled) return;
			settled = true;
			clearTimeout(ackTimer);
			channel?.removeEventListener("message", onMessage);
			if (error === undefined) resolve();
			else
				reject(
					error instanceof ClassicySessionTakeoverError
						? error
						: new ClassicySessionTakeoverError("failed", { cause: error }),
				);
		};
		const holdAndReload = () => {
			try {
				reload();
				finish();
			} catch (error) {
				finish(error);
				return undefined;
			}
			// Held until the reload takes the page away.
			return new Promise<void>(() => {});
		};
		const onMessage = (event: MessageEvent<ClassicySessionMessage>) => {
			if (event.data?.id !== id) return;
			if (event.data.type === "ack") clearTimeout(ackTimer);
			if (event.data.type === "refused") {
				waiting.abort();
				finish(new ClassicySessionTakeoverError("refused"));
			}
		};
		channel?.addEventListener("message", onMessage);
		// No answer: the holder cannot be asked (no channel) or is stuck.
		const ackTimer = setTimeout(() => {
			stealing = true;
			waiting.abort();
			manager
				.request(CLASSICY_SESSION_LOCK_NAME, { steal: true }, holdAndReload)
				.catch(finish);
		}, ackTimeoutMs);
		manager
			.request(
				CLASSICY_SESSION_LOCK_NAME,
				{ signal: waiting.signal },
				holdAndReload,
			)
			.catch((error) => {
				if (!stealing) finish(error);
			});
		post({ type: "takeover", id });
	});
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
