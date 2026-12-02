import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { resetClassicyDefaultStateSeedForTests } from "@/SystemFolder/ControlPanels/AppManager/ClassicyDefaultStateSeed.internal";
import { resetClassicyFileSystemSharedTrees } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { flushClassicyFileSystemPending } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter";
import { resetClassicyRecentDocuments } from "@/SystemFolder/SystemResources/File/ClassicyRecentDocuments.internal";
import { resetClassicyTaskbarBandForTests } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarBand.internal";

// Node 23+ ships an experimental, file-backed global `localStorage` that throws
// `SecurityError: Cannot initialize local storage without a --localstorage-file
// path` and, when a path is supplied, is shared across all Vitest workers —
// breaking per-test isolation. It shadows jsdom's own in-memory storage. Replace
// it with a fresh in-memory Storage before every test so each test (and each
// worker) gets an isolated, spec-compliant localStorage.
class MemoryStorage implements Storage {
	private store = new Map<string, string>();

	get length(): number {
		return this.store.size;
	}

	clear(): void {
		this.store.clear();
	}

	getItem(key: string): string | null {
		return this.store.has(key) ? (this.store.get(key) as string) : null;
	}

	key(index: number): string | null {
		return Array.from(this.store.keys())[index] ?? null;
	}

	removeItem(key: string): void {
		this.store.delete(key);
	}

	setItem(key: string, value: string): void {
		this.store.set(key, String(value));
	}
}

// jsdom has no media playback: HTMLMediaElement's load(), play() and pause()
// report "Not implemented" to the console on every call (play() then returns
// undefined, not a Promise). Replace just those three with silent no-ops, play()
// resolving as a browser's does once playback starts, so the run's output keeps
// only real errors. Each stays a writable, configurable prototype method, so a
// test can still vi.spyOn / mock it. Node-environment test files have no
// HTMLMediaElement and are left alone.
if (typeof HTMLMediaElement !== "undefined") {
	const stubs: Pick<HTMLMediaElement, "load" | "pause" | "play"> = {
		load: () => {},
		pause: () => {},
		play: () => Promise.resolve(),
	};
	for (const [method, value] of Object.entries(stubs)) {
		Object.defineProperty(HTMLMediaElement.prototype, method, {
			value,
			configurable: true,
			writable: true,
		});
	}
}

// Likewise jsdom has no 2D canvas without the optional `canvas` package:
// getContext() reports "Not implemented" and returns null. Return null
// silently, the same result, so code that falls back without a context still
// takes that path. Writable and configurable, so a test can assign or spy on
// it to supply a context of its own.
if (typeof HTMLCanvasElement !== "undefined") {
	Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
		value: () => null,
		configurable: true,
		writable: true,
	});
}

// Nor does jsdom compute a pseudo-element's style: getComputedStyle(el,
// "::before") reports "Not implemented" and returns the element's own. A
// menu measures its frame's shadow (drawn by ::before/::after) to keep it on
// the desktop (ClassicyMenuPlacement.internal.ts): answer silently as a
// browser does for a pseudo-element that is not generated (`content: none`,
// no box), since jsdom generates none. Writable and configurable, so a test
// can spy on it to supply a pseudo-element of its own.
if (typeof window !== "undefined") {
	const elementStyle = window.getComputedStyle.bind(window);
	const notGenerated = {
		content: "none",
		display: "none",
		position: "static",
		getPropertyValue: (property: string) =>
			property === "content" || property === "display" ? "none" : "",
	} as unknown as CSSStyleDeclaration;
	Object.defineProperty(window, "getComputedStyle", {
		value: (el: Element, pseudo?: string | null) =>
			pseudo ? notGenerated : elementStyle(el),
		configurable: true,
		writable: true,
	});
}

beforeEach(() => {
	// The last case's debounced file-system writes (500 ms) go to its own
	// storage first: left pending, the next case's first ClassicyFileSystem
	// would drain them into the fresh storage below and read them back as its
	// stored tree, the last case's files and all (CI on PR #347: Find File's
	// Items Found test searched the previous case's 100 files, not its own 6,
	// whenever that case ended within 500 ms of a write).
	flushClassicyFileSystemPending();
	Object.defineProperty(globalThis, "localStorage", {
		value: new MemoryStorage(),
		configurable: true,
		writable: true,
	});
	// File systems share one live tree per storage key; with storage wiped,
	// the next one must read it afresh rather than attach to the last test's.
	resetClassicyFileSystemSharedTrees();
	// A provider seeds once per page session; each test is a new one.
	resetClassicyDefaultStateSeedForTests();
	// No taskbar is mounted when a test starts, so no band a test published
	// reaches the next one's window, icon or menu geometry.
	resetClassicyTaskbarBandForTests();
	// Start ▸ Documents lists this page's opens: each test is a new page.
	resetClassicyRecentDocuments();
});

afterEach(() => {
	cleanup();
});
