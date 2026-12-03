import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type FakeWebLocks,
	installFakeWebLocks,
	settleClassicySession,
} from "@/__tests__/fakeWebLocks";

// The writers obey the session: the store's desktop state and the file
// system write only while this tab holds the desktop (or no lock is in use).

const LOCK = "classicy-desktop-session";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Session =
	typeof import("@/SystemFolder/SystemResources/Session/ClassicySessionLock");
type Store =
	typeof import("@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils");
type Files =
	typeof import("@/SystemFolder/SystemResources/File/ClassicyFileSystem");

describe("writing under the session lock", () => {
	let locks: FakeWebLocks;
	let session: Session;
	let store: Store;
	let files: Files;

	beforeEach(async () => {
		localStorage.clear();
		locks = installFakeWebLocks();
		vi.resetModules();
		session = await import(
			"@/SystemFolder/SystemResources/Session/ClassicySessionLock"
		);
		store = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		files = await import(
			"@/SystemFolder/SystemResources/File/ClassicyFileSystem"
		);
	});

	afterEach(() => {
		store.stopAppManagerPersistence();
		session.resetClassicySessionForTests();
		locks.uninstall();
		localStorage.clear();
	});

	const openSomething = () =>
		store.dispatch({
			type: "ClassicyAppOpen",
			app: { id: "Test.app", name: "Test", icon: "" },
		});

	it("saves no desktop state while another tab holds the desktop", async () => {
		locks.holdElsewhere(LOCK);
		session.startClassicySessionLock();
		await settleClassicySession();
		expect(session.getClassicySessionStatus()).toBe("elsewhere");
		openSomething();
		await wait(600);
		window.dispatchEvent(new Event("pagehide"));
		expect(localStorage.getItem("classicyDesktopState")).toBeNull();
	});

	it("writes a change held back while the answer was pending once the desktop is this tab's", async () => {
		session.startClassicySessionLock();
		openSomething();
		store.flushAppManagerPersistence();
		expect(localStorage.getItem("classicyDesktopState")).toBeNull();
		await settleClassicySession();
		const saved = JSON.parse(
			localStorage.getItem("classicyDesktopState") ?? "null",
		);
		expect(saved.System.Manager.Applications.apps["Test.app"]).toBeDefined();
	});

	it("saves what is pending before handing the desktop to another tab", async () => {
		session.startClassicySessionLock();
		await settleClassicySession();
		openSomething();
		expect(localStorage.getItem("classicyDesktopState")).toBeNull();
		// Another tab's Use Here, through its own channel.
		const other = new BroadcastChannel("classicy-desktop-session");
		other.postMessage({ type: "takeover" });
		await settleClassicySession();
		other.close();
		expect(session.getClassicySessionStatus()).toBe("elsewhere");
		expect(localStorage.getItem("classicyDesktopState")).not.toBeNull();
		// And nothing after.
		localStorage.clear();
		openSomething();
		await wait(600);
		expect(localStorage.getItem("classicyDesktopState")).toBeNull();
	});

	it("writes no file system, journal count or adapter delivery while another tab holds the desktop", async () => {
		locks.holdElsewhere(LOCK);
		session.startClassicySessionLock();
		await settleClassicySession();
		const {
			registerClassicyFileSystemAdapter,
			unregisterClassicyFileSystemAdapter,
		} = await import(
			"@/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter"
		);
		const onChange = vi.fn();
		const onSnapshot = vi.fn();
		registerClassicyFileSystemAdapter({
			id: "test-adapter",
			onChange,
			onSnapshot,
		});
		try {
			const fs = new files.ClassicyFileSystem("sessionTestTree");
			fs.mkDir("Macintosh HD:Locked Out");
			fs.flushNow();
			expect(localStorage.getItem("sessionTestTree")).toBeNull();
			expect(localStorage.getItem("sessionTestTree:seq")).toBeNull();
			expect(onChange).not.toHaveBeenCalled();
			expect(onSnapshot).not.toHaveBeenCalled();
		} finally {
			unregisterClassicyFileSystemAdapter("test-adapter");
		}
	});

	it("writes the file system held back while the answer was pending once the desktop is this tab's", async () => {
		session.startClassicySessionLock();
		const fs = new files.ClassicyFileSystem("sessionPendingTree");
		fs.mkDir("Macintosh HD:Made While Pending");
		fs.flushNow();
		expect(localStorage.getItem("sessionPendingTree")).toBeNull();
		await settleClassicySession();
		expect(localStorage.getItem("sessionPendingTree")).toContain(
			"Made While Pending",
		);
	});
});
