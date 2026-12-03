import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type FakeWebLocks,
	installFakeWebLocks,
	settleClassicySession,
} from "@/__tests__/fakeWebLocks";

const LOCK = "classicy-desktop-session";

type SessionModule =
	typeof import("@/SystemFolder/SystemResources/Session/ClassicySessionLock");

// Each fresh import is one tab: its own status, channel and callbacks.
const openTab = async (): Promise<SessionModule> => {
	vi.resetModules();
	return import("@/SystemFolder/SystemResources/Session/ClassicySessionLock");
};

describe("ClassicySessionLock", () => {
	let locks: FakeWebLocks | undefined;
	const tabs: SessionModule[] = [];
	const tab = async () => {
		const opened = await openTab();
		tabs.push(opened);
		return opened;
	};

	beforeEach(() => {
		localStorage.clear();
	});

	afterEach(() => {
		for (const opened of tabs.splice(0)) opened.resetClassicySessionForTests();
		locks?.uninstall();
		locks = undefined;
	});

	it("without the Web Locks API, asks for nothing and every tab writes", async () => {
		const a = await tab();
		a.startClassicySessionLock();
		expect(a.getClassicySessionStatus()).toBe("unlocked");
		expect(a.isClassicySessionWritable()).toBe(true);
	});

	it("gives the first tab the session and locks a second one out", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		a.startClassicySessionLock();
		await settleClassicySession();
		expect(a.getClassicySessionStatus()).toBe("owner");
		expect(a.isClassicySessionWritable()).toBe(true);

		const b = await tab();
		b.startClassicySessionLock();
		await settleClassicySession();
		expect(b.getClassicySessionStatus()).toBe("elsewhere");
		expect(b.isClassicySessionWritable()).toBe(false);
	});

	it("holds writes while the answer is pending and runs the owned callbacks once it comes", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		const owned = vi.fn();
		a.onClassicySessionOwned(owned);
		a.startClassicySessionLock();
		expect(a.getClassicySessionStatus()).toBe("pending");
		expect(a.isClassicySessionWritable()).toBe(false);
		await settleClassicySession();
		expect(owned).toHaveBeenCalledTimes(1);
	});

	it("asks once per page", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		const listener = vi.fn();
		a.subscribeClassicySession(listener);
		a.startClassicySessionLock();
		a.startClassicySessionLock();
		await settleClassicySession();
		// pending, then owner: two changes, not four
		expect(listener).toHaveBeenCalledTimes(2);
	});

	it("Use Here: the owner writes what is pending and lets go, and the new tab reloads holding the lock", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		const releasing = vi.fn(() => {
			// Still allowed to write while it hands over.
			expect(a.isClassicySessionWritable()).toBe(true);
			return true;
		});
		a.onClassicySessionReleasing(releasing);
		a.startClassicySessionLock();
		await vi.waitFor(() => expect(a.getClassicySessionStatus()).toBe("owner"));

		const b = await tab();
		b.startClassicySessionLock();
		await vi.waitFor(() =>
			expect(b.getClassicySessionStatus()).toBe("elsewhere"),
		);
		const reload = vi.fn();
		await b.takeOverClassicySession({ reload });

		expect(releasing).toHaveBeenCalledTimes(1);
		expect(a.getClassicySessionStatus()).toBe("elsewhere");
		expect(a.isClassicySessionWritable()).toBe(false);
		expect(reload).toHaveBeenCalledTimes(1);
		expect(locks.isHeld(LOCK)).toBe(true);
	});

	it("refuses the hand-off and keeps the desktop when a pending write fails", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		a.onClassicySessionReleasing(() => false);
		a.startClassicySessionLock();
		await vi.waitFor(() => expect(a.getClassicySessionStatus()).toBe("owner"));

		const b = await tab();
		const reload = vi.fn();
		const takeover = b.takeOverClassicySession({ reload });
		await expect(takeover).rejects.toMatchObject({
			name: "ClassicySessionTakeoverError",
			reason: "refused",
		});
		expect(a.getClassicySessionStatus()).toBe("owner");
		expect(reload).not.toHaveBeenCalled();
	});

	it("stops writing at once but lets the lock go only after backend work settles", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		let finishUpload: () => void = () => {};
		a.onClassicySessionHandoff(
			() =>
				new Promise<void>((resolve) => {
					finishUpload = resolve;
				}),
		);
		a.startClassicySessionLock();
		await vi.waitFor(() => expect(a.getClassicySessionStatus()).toBe("owner"));

		const b = await tab();
		const reload = vi.fn();
		const takeover = b.takeOverClassicySession({ reload });
		await vi.waitFor(() =>
			expect(a.getClassicySessionStatus()).toBe("elsewhere"),
		);
		await settleClassicySession();
		expect(reload).not.toHaveBeenCalled();
		finishUpload();
		await takeover;
		expect(reload).toHaveBeenCalledTimes(1);
	});

	it("waits for a holder that answers nothing, until its answer time runs out", async () => {
		locks = installFakeWebLocks();
		const release = locks.holdElsewhere(LOCK);
		const b = await tab();
		const reload = vi.fn();
		const takeover = b.takeOverClassicySession({
			reload,
			ackTimeoutMs: 60_000,
		});
		await settleClassicySession();
		expect(reload).not.toHaveBeenCalled();
		release();
		await takeover;
		expect(reload).toHaveBeenCalledTimes(1);
	});

	it("takes the lock from a holder that never answers (no channel, a stuck page)", async () => {
		locks = installFakeWebLocks();
		locks.holdElsewhere(LOCK);
		const b = await tab();
		const reload = vi.fn();
		await b.takeOverClassicySession({ reload, ackTimeoutMs: 30 });
		expect(reload).toHaveBeenCalledTimes(1);
		expect(locks.isHeld(LOCK)).toBe(true);
	});

	it("stops writing when another tab takes its lock", async () => {
		locks = installFakeWebLocks();
		const a = await tab();
		a.startClassicySessionLock();
		await vi.waitFor(() => expect(a.getClassicySessionStatus()).toBe("owner"));
		await navigator.locks.request(LOCK, { steal: true }, () => undefined);
		await vi.waitFor(() =>
			expect(a.getClassicySessionStatus()).toBe("elsewhere"),
		);
		expect(a.isClassicySessionWritable()).toBe(false);
	});

	it("writes what was held back when the browser refuses the lock", async () => {
		Object.defineProperty(navigator, "locks", {
			value: {
				request: () =>
					Promise.reject(new DOMException("opaque origin", "SecurityError")),
			},
			configurable: true,
		});
		try {
			const a = await tab();
			const owned = vi.fn();
			a.onClassicySessionOwned(owned);
			a.startClassicySessionLock();
			expect(a.isClassicySessionWritable()).toBe(false);
			await vi.waitFor(() =>
				expect(a.getClassicySessionStatus()).toBe("unlocked"),
			);
			expect(owned).toHaveBeenCalledTimes(1);
		} finally {
			Reflect.deleteProperty(navigator, "locks");
		}
	});
});
