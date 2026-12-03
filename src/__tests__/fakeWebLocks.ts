/**
 * A Web Locks API (`navigator.locks`) for tests: exclusive locks shared by
 * every module instance on the page, so two fresh imports of the session
 * module (two "tabs", `vi.resetModules()`) contend for one lock as two tabs
 * of a site would. jsdom has none.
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

export function installFakeWebLocks(): FakeWebLocks {
	const held = new Set<string>();
	const waiting = new Map<string, (() => void)[]>();

	const releaseAndWake = (name: string) => {
		held.delete(name);
		const next = waiting.get(name)?.shift();
		next?.();
	};

	// Reserved at once, granted on a later tick, as a browser answers.
	const grant = async (name: string, callback: Grant) => {
		held.add(name);
		await Promise.resolve();
		try {
			return await callback({ name, mode: "exclusive" } as Lock);
		} finally {
			releaseAndWake(name);
		}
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
		if (!held.has(name)) return grant(name, callback);
		if (options.ifAvailable)
			return Promise.resolve().then(() => callback(null));
		return new Promise((resolve, reject) => {
			const queue = waiting.get(name) ?? [];
			queue.push(() => {
				grant(name, callback).then(resolve, reject);
			});
			waiting.set(name, queue);
		});
	};

	Object.defineProperty(navigator, "locks", {
		value: { request, query: async () => ({ held: [], pending: [] }) },
		configurable: true,
	});

	return {
		holdElsewhere(name) {
			held.add(name);
			return () => releaseAndWake(name);
		},
		isHeld: (name) => held.has(name),
		uninstall() {
			Reflect.deleteProperty(navigator, "locks");
		},
	};
}

/** Lets promise callbacks and BroadcastChannel deliveries run. */
export const settleClassicySession = () =>
	new Promise((resolve) => setTimeout(resolve, 20));
