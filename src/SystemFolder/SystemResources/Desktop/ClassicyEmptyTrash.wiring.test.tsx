import "@/__tests__/withPlatinum";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { listAppWindows } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { Finder } from "@/SystemFolder/Finder/Finder";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { trashClassicyFileSystemItems } from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import { CLASSICY_TRASH_SIZE_WAIT_MS } from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

// Review of fix round 4, finding 13: Empty Trash… dims while the Trash is
// empty (Mac OS 8.1 does) and its alert waits for the Trash's size, but only
// the menu helper was tested: the desktop's and every Finder window's
// Special menu could pass a live item, the Trash icon's contextual item
// could stay live, a dispatched alert with nothing to empty could stay up,
// and the alert could be drawn before its size was known or wait for it
// forever, with every test passing. These run the desktop and the Finder.

const desktop = () => useAppManager.getState().System.Manager.Desktop;

const find = (
	items: ClassicyMenuItem[] | undefined,
	id: string,
): ClassicyMenuItem | undefined => {
	for (const item of items ?? []) {
		if (item.id === id) return item;
		const inside = find(item.menuChildren, id);
		if (inside) return inside;
	}
	return undefined;
};

// The desktop's own Special item, in the menu bar while no window is in
// front.
const desktopEmptyTrash = () =>
	find(desktop().appMenu, "finder_special_empty_trash");

// A Finder window's Special item, in the menus its record carries.
const windowEmptyTrash = () => {
	const windows = listAppWindows(
		useAppManager.getState().System.Manager.Applications.apps["Finder.app"],
	);
	for (const record of windows) {
		const item = (record.menuBar ?? [])
			.flatMap((menu) => menu.menuChildren ?? [])
			.find((child) => child.id?.endsWith("_special_empty_trash"));
		if (item) return item;
	}
	return undefined;
};

// The Trash icon's contextual Empty Trash….
const iconEmptyTrash = () =>
	find(
		desktop().icons.find((icon) => icon.appId === "Trash")?.contextMenu,
		"finder_trash_empty",
	);

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop startupScreen={false} controlStrip={false}>
				<Finder />
			</ClassicyDesktop>
		</ClassicyAppManagerProvider>,
	);

const trashFile = (name: string) =>
	act(() => {
		const fs = new ClassicyFileSystem();
		fs.writeFile(`Macintosh HD:${name}`, "", {
			_type: ClassicyFileSystemEntryFileType.TextFile,
		});
		trashClassicyFileSystemItems(fs, [`Macintosh HD:${name}`]);
	});

// A file in the Trash whose bytes are behind a URL (no data of its own and
// no size recorded), so its size is a server's answer.
const trashUrlFile = (name: string, url: string) =>
	act(() => {
		const fs = new ClassicyFileSystem();
		const tree = JSON.parse(JSON.stringify(fs.fs));
		tree.Trash[name] = {
			_type: ClassicyFileSystemEntryFileType.Video,
			_url: url,
			_trashed: true,
			_trashedFrom: "Macintosh HD",
		};
		fs.load(JSON.stringify(tree));
	});

const showEmptyTrash = () =>
	act(() => {
		dispatch({ type: "ClassicyDesktopShowSystemDialog", dialog: "emptyTrash" });
	});

const alertText = () =>
	document.querySelector(".classicyAlert")?.textContent ??
	screen.queryByText(/The Trash contains/)?.textContent ??
	null;

beforeEach(() => {
	localStorage.clear();
	useAppManager.setState(DefaultAppManagerState, true);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	// Each case's debounced file-system write lands in its own storage, as
	// `pagehide` writes it on a page, not in the next case's fresh one.
	window.dispatchEvent(new Event("pagehide"));
	useAppManager.setState(DefaultAppManagerState, true);
});

describe("Empty Trash… is dimmed where it is offered while the Trash is empty", () => {
	it("on the desktop's Special menu and the Trash icon's contextual menu, live once something is trashed", async () => {
		renderDesktop();
		await waitFor(() => expect(desktopEmptyTrash()).toBeDefined());
		await waitFor(() => expect(iconEmptyTrash()).toBeDefined());
		expect(desktopEmptyTrash()?.disabled).toBe(true);
		expect(iconEmptyTrash()?.disabled).toBe(true);
		trashFile("Plan.txt");
		await waitFor(() => expect(desktopEmptyTrash()?.disabled).toBe(false));
		await waitFor(() => expect(iconEmptyTrash()?.disabled).toBe(false));
	});

	it("on a Finder window's Special menu, live once something is trashed", async () => {
		renderDesktop();
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFolder",
				path: "Macintosh HD",
			});
		});
		await waitFor(() => expect(windowEmptyTrash()).toBeDefined());
		expect(windowEmptyTrash()?.disabled).toBe(true);
		trashFile("Plan.txt");
		await waitFor(() => expect(windowEmptyTrash()?.disabled).toBe(false));
	});
});

describe("the Empty Trash alert", () => {
	it("closes at once, drawing nothing, when there is nothing to empty", async () => {
		renderDesktop();
		showEmptyTrash();
		await waitFor(() => expect(desktop().systemDialog ?? null).toBeNull());
		expect(alertText()).toBeNull();
	});

	it("is drawn only once the Trash's size is known, with its size in place", async () => {
		let answer: (response: Response) => void = () => {};
		vi.stubGlobal(
			"fetch",
			vi.fn(
				() =>
					new Promise<Response>((resolve) => {
						answer = resolve;
					}),
			),
		);
		renderDesktop();
		trashUrlFile("Movie.mov", "https://example.test/movie.mov");
		showEmptyTrash();
		await waitFor(() => expect(fetch).toHaveBeenCalled());
		// Asked, not answered: no alert yet, and none with a size guessed.
		expect(alertText()).toBeNull();
		act(() => {
			answer(
				new Response(null, {
					status: 200,
					headers: { "Content-Length": String(504 * 1024) },
				}),
			);
		});
		await waitFor(() =>
			expect(alertText()).toContain(
				"The Trash contains 1 item. It uses 504K of disk space.",
			),
		);
	});

	it(`waits ${CLASSICY_TRASH_SIZE_WAIT_MS} ms at most for a server that does not answer`, async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(
				(_url: string, init?: RequestInit) =>
					new Promise<Response>((_, reject) => {
						init?.signal?.addEventListener("abort", () =>
							reject(new DOMException("aborted", "AbortError")),
						);
					}),
			),
		);
		renderDesktop();
		trashUrlFile("Movie.mov", "https://example.test/movie.mov");
		const asked = Date.now();
		showEmptyTrash();
		await waitFor(() => expect(fetch).toHaveBeenCalled());
		expect(alertText()).toBeNull();
		await waitFor(
			() =>
				expect(alertText()).toContain(
					"The Trash contains 1 item. It uses zero K of disk space.",
				),
			{ timeout: CLASSICY_TRASH_SIZE_WAIT_MS * 4 },
		);
		// Not the fetch's own 8 s timeout: the alert's wait.
		expect(Date.now() - asked).toBeLessThan(CLASSICY_TRASH_SIZE_WAIT_MS * 4);
		expect(Date.now() - asked).toBeGreaterThanOrEqual(
			CLASSICY_TRASH_SIZE_WAIT_MS - 50,
		);
	});
});
