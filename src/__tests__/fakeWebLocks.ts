/**
 * A Web Locks API (`navigator.locks`) for tests: exclusive locks shared by
 * every module instance on the page, so two fresh imports of the session
 * module (two "tabs", `vi.resetModules()`) contend for one lock as two tabs
 * of a site would. It grants on a later tick, as a browser does, and takes
 * `ifAvailable`, `signal` (a waiting request aborted) and `steal` (the
 * holder's request rejecting with an `AbortError`). jsdom has none.
 */

type Grant = (lock: Lock | null) => unknown;

export interface FakeWebLocks {
	/** Holds `name` as if another tab did; returns its release. */
	holdElsewhere(name: string): () => void;
	/** Whether `name` is held. */
	isHeld(name: string): boolean;
	/** Removes `navigator.locks`. */
	uninstall(): void;
}

const abortError = (message: string) => new DOMException(message, "AbortError");

export function installFakeWebLocks(): FakeWebLocks {
	// Who holds each lock: a request of this page (with a way to take it
	// away), or another tab (`holdElsewhere`).
	const holders = new Map<string, { takeAway(): void }>();
	const elsewhere = new Set<string>();
	const waiting = new Map<string, (() => void)[]>();

	const isHeld = (name: string) => holders.has(name) || elsewhere.has(name);

	const wake = (name: string) => {
		if (isHeld(name)) return;
		waiting.get(name)?.shift()?.();
	};

	const grant = (
		name: string,
		callback: Grant,
		resolve: (value: unknown) => void,
		reject: (reason: unknown) => void,
	) => {
		let done = false;
		const holder = {
			takeAway: () => end(() => reject(abortError("The lock was stolen."))),
		};
		const end = (settle: () => void) => {
			if (done) return;
			done = true;
			if (holders.get(name) === holder) holders.delete(name);
			settle();
			wake(name);
		};
		holders.set(name, holder);
		Promise.resolve()
			.then(() => callback({ name, mode: "exclusive" } as Lock))
			.then(
				(value) => end(() => resolve(value)),
				(error) => end(() => reject(error)),
			);
	};

	const request = (
		name: string,
		optionsOrCallback: LockOptions | Grant,
		maybeCallback?: Grant,
	): Promise<unknown> => {
		const options =
			typeof optionsOrCallback === "function" ? {} : optionsOrCallback;
		const callback = (
			typeof optionsOrCallback === "function"
				? optionsOrCallback
				: maybeCallback
		) as Grant;
		return new Promise((resolve, reject) => {
			if (options.steal) {
				elsewhere.delete(name);
				holders.get(name)?.takeAway();
				grant(name, callback, resolve, reject);
				return;
			}
			if (!isHeld(name)) {
				grant(name, callback, resolve, reject);
				return;
			}
			if (options.ifAvailable) {
				Promise.resolve()
					.then(() => callback(null))
					.then(resolve, reject);
				return;
			}
			const start = () => grant(name, callback, resolve, reject);
			const queue = waiting.get(name) ?? [];
			queue.push(start);
			waiting.set(name, queue);
			options.signal?.addEventListener("abort", () => {
				const index = queue.indexOf(start);
				if (index === -1) return;
				queue.splice(index, 1);
				reject(abortError("The request was aborted."));
			});
		});
	};

	Object.defineProperty(navigator, "locks", {
		value: { request, query: async () => ({ held: [], pending: [] }) },
		configurable: true,
	});

	return {
		holdElsewhere(name) {
			elsewhere.add(name);
			return () => {
				elsewhere.delete(name);
				wake(name);
			};
		},
		isHeld,
		uninstall() {
			Reflect.deleteProperty(navigator, "locks");
		},
	};
}

/** Lets promise callbacks and BroadcastChannel deliveries run. */
export const settleClassicySession = () =>
	new Promise((resolve) => setTimeout(resolve, 20));
