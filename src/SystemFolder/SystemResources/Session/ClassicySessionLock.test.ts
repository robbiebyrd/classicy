import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type FakeWebLocks,
	installFakeWebLocks,
	settleClassicySession,
} from "@/__tests__/fakeWebLocks";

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
		});
		a.onClassicySessionReleasing(releasing);
		a.startClassicySessionLock();
		await settleClassicySession();

		const b = await tab();
		b.startClassicySessionLock();
		await settleClassicySession();
		const reload = vi.fn();
		b.takeOverClassicySession(reload);
		await settleClassicySession();

		expect(releasing).toHaveBeenCalledTimes(1);
		expect(a.getClassicySessionStatus()).toBe("elsewhere");
		expect(a.isClassicySessionWritable()).toBe(false);
		expect(reload).toHaveBeenCalledTimes(1);
		expect(locks.isHeld("classicy-desktop-session")).toBe(true);
	});

	it("waits for the owner before reloading", async () => {
		locks = installFakeWebLocks();
		const release = locks.holdElsewhere("classicy-desktop-session");
		const b = await tab();
		const reload = vi.fn();
		b.takeOverClassicySession(reload);
		await settleClassicySession();
		expect(reload).not.toHaveBeenCalled();
		release();
		await settleClassicySession();
		expect(reload).toHaveBeenCalledTimes(1);
	});
});
