// The core registers no Appearance Package: these tests draw Platinum.
import "@/__tests__/withPlatinum";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	registerClassicyAppearancePackage,
	unregisterClassicyAppearancePackage,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	getAppWindow,
	listAppWindows,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { requestClassicyAppQuit } from "@/SystemFolder/SystemResources/App/ClassicyAppQuit";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import windows98 from "../../../packages/appearance/windows98/src/windows98.json";

// MDXEditor does not run under jsdom: a stand-in that, as MDXEditor does,
// reports its own rewrite of the loaded Markdown once (the second argument,
// `initialMarkdownNormalize`), then each edit.
vi.mock(
	"@/SystemFolder/SystemResources/RichTextEditor/ClassicyRichTextEditor",
	async () => {
		const { useEffect } = await import("react");
		return {
			ClassicyRichTextEditor: ({
				content,
				onChangeFunc,
			}: {
				content: string;
				onChangeFunc?: (markdown: string, normalized?: boolean) => void;
			}) => {
				// Once, at mount, as MDXEditor normalizes its initial markdown.
				useEffect(() => {
					onChangeFunc?.(`${content}\n`, true);
				}, []);
				return (
					<textarea
						data-testid="rich-text"
						defaultValue={content}
						onChange={(e) => onChangeFunc?.(e.target.value)}
					/>
				);
			},
		};
	},
);

const READ_ME = "Macintosh HD:Documents:Read Me.txt";

const SIMPLE_TEXT = { id: "SimpleText.app", name: "SimpleText", icon: "" };

// These are whole-desktop integration tests, so keep each one cheap: no Control
// Strip (SimpleText never touches it, and it triples the desktop's DOM, which
// every React commit and query then walks) and no artificial keystroke delay.
const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

const setupUser = () => userEvent.setup({ delay: null });

const openSimpleText = () =>
	act(() => {
		dispatch({ type: "ClassicyAppOpen", app: SIMPLE_TEXT });
	});

const openFileInSimpleText = (path: string) =>
	act(() => {
		dispatch({
			type: "ClassicyAppSimpleTextOpenFile",
			app: { id: SIMPLE_TEXT.id },
			path,
		});
	});

// A window's title bar showing `name`. (The Apple menu's Recent Documents
// lists an opened file by the same name, so a bare text query finds both.)
const windowTitled = (name: string): HTMLElement | null =>
	[
		...document.querySelectorAll<HTMLElement>(
			".classicyWindow .classicyWindowTitleText",
		),
	].find((el) => el.textContent?.trim() === name) ?? null;

// Whole-desktop integration tests: each boots ClassicyDesktop, opens a real
// window and drives it through the store, costing up to ~1.5 s of CPU on an
// idle machine (mostly React dev-mode rendering and jsdom style computation,
// much of it one-off warm-up in each fresh test worker). A full parallel
// `pnpm test` run on a loaded or small CI machine stretches that several
// times over, past vitest's 5 s default, so this suite gets more headroom.
const INTEGRATION_TIMEOUT_MS = 15_000;

describe("SimpleText", { timeout: INTEGRATION_TIMEOUT_MS }, () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
	});

	// System 7 keeps a document's bars while it fits (layout.scrollBar.fitsBars):
	// the plain-text editor fills the window and draws them itself.
	it("keeps its text area's bars while the text fits under System 7", async () => {
		await import("@classicy/appearance-system7");
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Appearance.packageId = "system7";
			}),
			true,
		);
		renderDesktop();
		openSimpleText();
		await waitFor(() => {
			expect(screen.getByText("untitled")).toBeInTheDocument();
		});
		const editor = document.querySelector(
			".classicyTextEditorArea",
		) as HTMLElement;
		const bars = editor.querySelectorAll('[data-classicy-part="scrollbar"]');
		expect(bars).toHaveLength(2);
	});

	// Regression test for a dispatch loop (7687143): the default window passes an
	// inline appMenu literal and SimpleText selects its whole app slice, so a
	// menuBar-write re-render used to re-fire the focused-menu effect forever.
	it("opens its default untitled window without an infinite menuBar dispatch loop", async () => {
		renderDesktop();
		openSimpleText();
		await waitFor(() => {
			expect(screen.getByText("untitled")).toBeInTheDocument();
		});
	});

	it("opens a plain-text document from the file system showing its content", async () => {
		renderDesktop();
		openFileInSimpleText("Macintosh HD:Documents:Read Me.txt");

		// Window title is the file name…
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).toBeInTheDocument();
		});
		// …and the editor is seeded with the file's complete contents.
		const textbox = screen.getByRole("textbox") as HTMLTextAreaElement;
		expect(textbox.value).toBe(
			"Welcome to Classicy!\n\nThis is a plain text file opened in SimpleText.",
		);
	});

	// Mac OS 8.5's SimpleText zooms a document to fill the screen. Its text
	// editor fills the window, so a content fit would only keep the window
	// at its size: the window's standard state is the whole room instead.
	it("zooms a document to fill the desktop, not to fit its contents", async () => {
		renderDesktop();
		openFileInSimpleText(READ_ME);
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).toBeInTheDocument();
		});
		const desktop = document.querySelector(".classicyDesktop") as HTMLElement;
		Object.defineProperty(desktop, "clientWidth", { value: 640 });
		Object.defineProperty(desktop, "clientHeight", { value: 480 });
		desktop.style.setProperty("--window-zoom-margin", "3px");
		const win = windowTitled("Read Me.txt")?.closest(
			".classicyWindow",
		) as HTMLElement;
		// Contents that would fit in 100 x 100: what a content fit zooms to.
		const inner = win.querySelector(
			".classicyWindowContentsInner",
		) as HTMLElement;
		for (const [key, value] of [
			["scrollWidth", 200],
			["clientWidth", 100],
			["scrollHeight", 200],
			["clientHeight", 100],
		] as const)
			Object.defineProperty(inner, key, { configurable: true, value });
		fireEvent.click(win.querySelector(".classicyWindowZoomBox") as HTMLElement);
		const stored = getAppWindow(
			useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id],
			win.id.slice(`${SIMPLE_TEXT.id}_`.length),
		);
		expect(stored?.zoomed).toBe(true);
		// The room: 640 less 3 on each side; below the band, 3 from the bottom
		// (jsdom draws no frame or shadow).
		expect(stored?.position[0]).toBe(3);
		expect(stored?.size[0]).toBe(634);
		expect(stored?.size[1]).toBe(480 - (stored?.position[1] ?? 0) - 3);
	});

	it("keeps a reopened document's edited content as a working copy", async () => {
		const user = setupUser();
		renderDesktop();
		openFileInSimpleText("Macintosh HD:Documents:Read Me.txt");
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).toBeInTheDocument();
		});

		const textbox = screen.getByRole("textbox") as HTMLTextAreaElement;
		await user.clear(textbox);
		await user.type(textbox, "edited body");
		expect(textbox.value).toBe("edited body");
	});

	// Finding #8: prove the full save round-trip, not just the editor state.
	// Edit the document, drive File → Save through the real menu, then read the
	// file back from the file system and confirm the edit was written to disk.
	// Every ClassicyFileSystem for a storage key shares one in-memory tree, so a
	// fresh instance here observes exactly what SimpleText's Save wrote.
	it("writes an edited document back to the file system on File → Save", async () => {
		const user = setupUser();
		renderDesktop();
		openFileInSimpleText(READ_ME);
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).toBeInTheDocument();
		});

		const textbox = screen.getByRole("textbox") as HTMLTextAreaElement;
		// Paste the edit: each typed key re-renders the whole desktop, and this
		// test is about the save, not the keystrokes (the working-copy test above
		// types).
		await user.clear(textbox);
		await user.paste("ROUNDTRIP EDIT");
		expect(textbox.value).toBe("ROUNDTRIP EDIT");

		// The file still holds its original contents until Save runs.
		const probe = new ClassicyFileSystem();
		expect(probe.resolve(READ_ME)?._data).toBe(
			"Welcome to Classicy!\n\nThis is a plain text file opened in SimpleText.",
		);

		// Click the File → Save menu item. Its action runs when the flash
		// finishes; jsdom never animates, so the menu's fallback timer fires it.
		await user.click(screen.getByText("Save", { exact: true }));

		await waitFor(
			() => {
				expect(new ClassicyFileSystem().resolve(READ_ME)?._data).toBe(
					"ROUNDTRIP EDIT",
				);
			},
			{ timeout: 2000 },
		);
	});

	// A reopened document re-seeds its editor from the file system, so after a
	// Save the edit survives closing and reopening the window — the behavior a
	// user relies on when they double-click the file again in the Finder.
	it("shows the saved edit again after the document is closed and reopened", async () => {
		const user = setupUser();
		renderDesktop();
		openFileInSimpleText(READ_ME);
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).toBeInTheDocument();
		});

		const textbox = screen.getByRole("textbox") as HTMLTextAreaElement;
		await user.clear(textbox);
		await user.paste("PERSISTED EDIT");
		await user.click(screen.getByText("Save", { exact: true }));
		await waitFor(
			() => {
				expect(new ClassicyFileSystem().resolve(READ_ME)?._data).toBe(
					"PERSISTED EDIT",
				);
			},
			{ timeout: 2000 },
		);

		// Close the document, dropping its in-memory working copy.
		act(() => {
			dispatch({
				type: "ClassicyAppSimpleTextCloseFile",
				app: { id: SIMPLE_TEXT.id },
				path: READ_ME,
			});
		});
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).not.toBeInTheDocument();
		});

		// Reopen it: the editor seeds from the file system and shows the edit.
		openFileInSimpleText(READ_ME);
		await waitFor(() => {
			expect(screen.getByDisplayValue("PERSISTED EDIT")).toBeInTheDocument();
		});
	});

	// Mac OS 8.1: closing a document's last window leaves SimpleText open with
	// no window, and its File, Edit and Help menus stay in the bar (the front
	// app keeps its menu bar); it opens an Untitled window only on launch.
	it("leaves no window after its last one closes, and keeps its menus", async () => {
		renderDesktop();
		openFileInSimpleText(READ_ME);
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).toBeInTheDocument();
		});
		act(() => {
			dispatch({
				type: "ClassicyAppSimpleTextCloseFile",
				app: { id: SIMPLE_TEXT.id },
				path: READ_ME,
			});
		});
		await waitFor(() => {
			expect(windowTitled("Read Me.txt")).not.toBeInTheDocument();
		});
		// Give an (unwanted) re-seed effect the chance it used to take.
		await act(async () => {
			await new Promise((r) => setTimeout(r, 50));
		});
		expect(windowTitled("untitled")).not.toBeInTheDocument();
		const st = useAppManager.getState().System.Manager;
		expect(st.Applications.apps[SIMPLE_TEXT.id].open).toBe(true);
		expect(st.Applications.focusedAppId).toBe(SIMPLE_TEXT.id);
		const titles = st.Desktop.appMenu.map((m) => m.title);
		expect(titles).toEqual(expect.arrayContaining(["File", "Edit", "Help"]));
		const file = st.Desktop.appMenu.find((m) => m.title === "File");
		expect(file?.menuChildren?.map((m) => m.title)).toEqual(
			expect.arrayContaining(["New", "Open…"]),
		);
	});

	// Opened again while it runs with no window, and quit and relaunched with
	// none: the windowless menu and the app's windows never disagree (story
	// 0233-c79's RR2-4, on top of 0226-a6f's openApp and closeApp).
	describe("running with no window", () => {
		const simpleText = () =>
			useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id];
		const openRecords = () =>
			listAppWindows(simpleText())
				.filter((w) => !w.closed)
				.map((w) => w.id);
		const barTitles = () =>
			(useAppManager.getState().System.Manager.Desktop.appMenu ?? []).map(
				(m) => m.title,
			);
		const fileMenuIds = () =>
			(
				(useAppManager.getState().System.Manager.Desktop.appMenu ?? []).find(
					(m) => m.title === "File",
				)?.menuChildren ?? []
			).map((m) => m.id);
		const WINDOWLESS_FILE = [
			`${SIMPLE_TEXT.id}_new`,
			`${SIMPLE_TEXT.id}_open`,
			"spacer",
			`${SIMPLE_TEXT.id}_quit`,
		];
		const clickCloseBox = (title: string) => {
			const box = windowTitled(title)
				?.closest(".classicyWindow")
				?.querySelector(".classicyWindowCloseBox");
			if (!box) throw new Error(`no close box on ${title}`);
			fireEvent.click(box);
		};

		// RR2's S1. Mac OS 8.1 (story 0226-a6f, observed): SimpleText running
		// with no window, chosen again, comes forward with a new untitled
		// window, Finder 8's reopen application Apple event (TN1102). The
		// closed untitled record, which nothing draws, stays closed.
		it("opens a new untitled window when opened again, never the closed one", async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			const [first] = openRecords();
			clickCloseBox("untitled");
			await waitFor(() =>
				expect(windowTitled("untitled")).not.toBeInTheDocument(),
			);
			expect(openRecords()).toEqual([]);
			expect(fileMenuIds()).toEqual(WINDOWLESS_FILE);
			expect(barTitles()).not.toContain("Format");

			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			const now = openRecords();
			expect(now).toHaveLength(1);
			expect(now[0]).not.toBe(first);
			expect(getAppWindow(simpleText(), first)?.closed).toBe(true);
			// The new window's menus are the bar's.
			await waitFor(() => expect(barTitles()).toContain("Format"));
			expect(fileMenuIds()).toContain(`${now[0]}_close`);
		});

		// Review C1: a quit clears the reopen count, so a run's first reopen
		// counts 1 again; it must open a window as the first run's did.
		it("opens a new untitled window when opened again after a quit and a relaunch", async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			clickCloseBox("untitled");
			await waitFor(() =>
				expect(windowTitled("untitled")).not.toBeInTheDocument(),
			);
			// Opened again: a new untitled window (the run's reopen 1).
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			clickCloseBox("untitled");
			await waitFor(() =>
				expect(windowTitled("untitled")).not.toBeInTheDocument(),
			);
			act(() => {
				dispatch({ type: "ClassicyAppClose", app: { id: SIMPLE_TEXT.id } });
			});
			expect(simpleText().open).toBe(false);
			// Relaunched: an untitled window, as on every launch.
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			clickCloseBox("untitled");
			await waitFor(() =>
				expect(windowTitled("untitled")).not.toBeInTheDocument(),
			);
			expect(openRecords()).toEqual([]);
			// Opened again: this run's reopen 1 opens a window too.
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			expect(simpleText().reopened).toBe(1);
			expect(openRecords()).toHaveLength(1);
		});

		// RR2's S3: launch, open and close Read Me, close the untitled window,
		// Quit, relaunch, close the new untitled window. No record of a closed
		// document is left open, and the windowless menu comes back.
		it("brings the windowless menu back after a quit, a relaunch and a close", async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			openFileInSimpleText(READ_ME);
			await waitFor(() =>
				expect(windowTitled("Read Me.txt")).toBeInTheDocument(),
			);
			clickCloseBox("Read Me.txt");
			await waitFor(() =>
				expect(windowTitled("Read Me.txt")).not.toBeInTheDocument(),
			);
			clickCloseBox("untitled");
			await waitFor(() =>
				expect(windowTitled("untitled")).not.toBeInTheDocument(),
			);
			expect(fileMenuIds()).toEqual(WINDOWLESS_FILE);

			// Quit from the windowless File menu: the same quit request as a
			// document window's Quit, which quits at once with nothing unsaved.
			const quit = (
				useAppManager.getState().System.Manager.Desktop.appMenu ?? []
			)
				.flatMap((m) => m.menuChildren ?? [])
				.find((m) => m.id === `${SIMPLE_TEXT.id}_quit`);
			act(() => quit?.onClickFunc?.());
			await waitFor(() => expect(simpleText().open).toBe(false));

			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			expect(windowTitled("Read Me.txt")).not.toBeInTheDocument();
			expect(openRecords()).toHaveLength(1);
			clickCloseBox("untitled");
			await waitFor(() =>
				expect(windowTitled("untitled")).not.toBeInTheDocument(),
			);
			expect(openRecords()).toEqual([]);
			expect(simpleText().open).toBe(true);
			await waitFor(() => expect(fileMenuIds()).toEqual(WINDOWLESS_FILE));
			expect(barTitles()).toEqual(["File", "Edit", "Help"]);
		});
	});

	// Found during story 0226-a6f: opening a document into SimpleText reopened
	// every window it had closed, its untitled window too. Mac OS 8.1
	// (Infinite Mac) shows only the document's window when a document opens
	// SimpleText, and a document opened into SimpleText comes to the front.
	describe("a document open (openApp's document mode)", () => {
		const simpleText = () =>
			useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id];
		const docWindowId = `${SIMPLE_TEXT.id}_file_${READ_ME}`;

		it("leaves the untitled window the user closed closed", async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => {
				expect(windowTitled("untitled")).toBeInTheDocument();
			});
			const untitledId = listAppWindows(simpleText()).find((w) => !w.closed)
				?.id as string;
			// Quit SimpleText: every window closes, the app stays mounted.
			act(() => {
				dispatch({ type: "ClassicyAppClose", app: { id: SIMPLE_TEXT.id } });
			});
			expect(getAppWindow(simpleText(), untitledId)?.closed).toBe(true);
			openFileInSimpleText(READ_ME);
			await waitFor(() => {
				expect(windowTitled("Read Me.txt")).toBeInTheDocument();
			});
			expect(getAppWindow(simpleText(), untitledId)?.closed).toBe(true);
			expect(getAppWindow(simpleText(), docWindowId)?.closed).toBe(false);
		});

		it("brings the document's window in front of the untitled window", async () => {
			renderDesktop();
			// A plain launch: SimpleText opens an untitled window.
			openSimpleText();
			await waitFor(() => {
				expect(windowTitled("untitled")).toBeInTheDocument();
			});
			openFileInSimpleText(READ_ME);
			await waitFor(() => {
				expect(windowTitled("Read Me.txt")).toBeInTheDocument();
			});
			// Close the document: the untitled window is in front again.
			act(() => {
				dispatch({
					type: "ClassicyWindowClose",
					app: { id: SIMPLE_TEXT.id },
					window: { id: docWindowId },
				});
				dispatch({
					type: "ClassicyAppSimpleTextCloseFile",
					app: { id: SIMPLE_TEXT.id },
					path: READ_ME,
				});
			});
			await waitFor(() => {
				expect(windowTitled("Read Me.txt")).not.toBeInTheDocument();
			});
			expect(windowTitled("untitled")).toBeInTheDocument();
			// Reopening the document brings its window in front of it.
			openFileInSimpleText(READ_ME);
			await waitFor(() => {
				expect(windowTitled("Read Me.txt")).toBeInTheDocument();
			});
			const front = listAppWindows(simpleText())
				.filter((w) => !w.closed)
				.sort((a, b) => (b.zOrder ?? 0) - (a.zOrder ?? 0))[0];
			expect(front?.id).toBe(docWindowId);
			expect(simpleText().lastAccessedWindowId).toBe(docWindowId);
		});
	});

	// Mac OS 8.1's SimpleText (Infinite Mac, 2026-11-24): closing a window,
	// or quitting, with unsaved text shows a caution alert, "Save changes to
	// the document “untitled” before closing?", buttons Don’t Save, Cancel and
	// Save (the default), for a close and for a Quit alike; Cancel keeps the
	// window, and keeps SimpleText running (story 0226-a6f, N2).
	describe("Save changes before closing", () => {
		const simpleText = () =>
			useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id];
		const SAVE_PROMPT =
			"Save changes to the document “untitled” before closing?";
		const alert = () => screen.queryByRole("alertdialog");
		const closeBoxOf = (title: string) => {
			const win = windowTitled(title)?.closest(".classicyWindow");
			const box = win?.querySelector(".classicyWindowCloseBox");
			if (!box) throw new Error(`no close box on ${title}`);
			return box;
		};
		const typeIntoUntitled = async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			const textbox = screen.getByRole("textbox") as HTMLTextAreaElement;
			fireEvent.change(textbox, { target: { value: "unsaved words" } });
			expect(textbox.value).toBe("unsaved words");
		};
		const quitFromFileMenu = () => {
			const quitItem = (
				useAppManager.getState().System.Manager.Desktop.appMenu ?? []
			)
				.flatMap((menu) => menu.menuChildren ?? [])
				.find((item) => item.id === `${SIMPLE_TEXT.id}_quit`);
			if (!quitItem?.onClickFunc) throw new Error("no Quit item");
			act(() => quitItem.onClickFunc?.());
		};

		it("asks on closing a window with unsaved text, in Mac OS 8.1's words and order", async () => {
			await typeIntoUntitled();
			fireEvent.click(closeBoxOf("untitled"));
			await waitFor(() => expect(alert()).toBeInTheDocument());
			expect(
				within(alert() as HTMLElement).getByText(SAVE_PROMPT),
			).toBeInTheDocument();
			const buttons = within(alert() as HTMLElement).getAllByRole("button");
			expect(buttons.map((b) => b.textContent?.trim())).toEqual([
				"Don’t Save",
				"Cancel",
				"Save",
			]);
			expect(buttons[2].getAttribute("data-classicy-role")).toBe("default");
			expect(buttons[1].getAttribute("data-classicy-role")).toBe("cancel");

			// Cancel keeps the window and its text.
			fireEvent.click(buttons[1]);
			await waitFor(() => expect(alert()).not.toBeInTheDocument());
			expect(screen.getByDisplayValue("unsaved words")).toBeInTheDocument();

			// Don’t Save closes it, the text with it.
			fireEvent.click(closeBoxOf("untitled"));
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Don’t Save"));
			await waitFor(() =>
				expect(
					screen.queryByDisplayValue("unsaved words"),
				).not.toBeInTheDocument(),
			);
		});

		it("closes a window with nothing unsaved without asking", async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			const untitledId = listAppWindows(simpleText()).find((w) => !w.closed)
				?.id as string;
			fireEvent.click(closeBoxOf("untitled"));
			await waitFor(() =>
				expect(getAppWindow(simpleText(), untitledId)?.closed).toBe(true),
			);
			expect(alert()).not.toBeInTheDocument();
		});

		it("saves an edited file and closes it on Save", async () => {
			renderDesktop();
			openFileInSimpleText(READ_ME);
			await waitFor(() =>
				expect(windowTitled("Read Me.txt")).toBeInTheDocument(),
			);
			fireEvent.change(screen.getByRole("textbox"), {
				target: { value: "SAVED ON CLOSE" },
			});
			fireEvent.click(closeBoxOf("Read Me.txt"));
			await waitFor(() => expect(alert()).toBeInTheDocument());
			expect(
				within(alert() as HTMLElement).getByText(
					"Save changes to the document “Read Me.txt” before closing?",
				),
			).toBeInTheDocument();
			fireEvent.click(within(alert() as HTMLElement).getByText("Save"));
			await waitFor(() =>
				expect(windowTitled("Read Me.txt")).not.toBeInTheDocument(),
			);
			expect(new ClassicyFileSystem().resolve(READ_ME)?._data).toBe(
				"SAVED ON CLOSE",
			);
		});

		it("asks before quitting; Cancel keeps SimpleText running", async () => {
			await typeIntoUntitled();
			quitFromFileMenu();
			await waitFor(() => expect(alert()).toBeInTheDocument());
			expect(
				within(alert() as HTMLElement).getByText(SAVE_PROMPT),
			).toBeInTheDocument();
			fireEvent.click(within(alert() as HTMLElement).getByText("Cancel"));
			await waitFor(() => expect(alert()).not.toBeInTheDocument());
			expect(simpleText().open).toBe(true);
			expect(screen.getByDisplayValue("unsaved words")).toBeInTheDocument();

			// Quit again, Don’t Save: SimpleText quits.
			quitFromFileMenu();
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Don’t Save"));
			await waitFor(() => expect(simpleText().open).toBe(false));
		});

		const menuItem = (suffix: string) => {
			const item = (
				useAppManager.getState().System.Manager.Desktop.appMenu ?? []
			)
				.flatMap((menu) => menu.menuChildren ?? [])
				.find((i) => typeof i.id === "string" && i.id.endsWith(suffix));
			if (!item?.onClickFunc) throw new Error(`no ${suffix} item`);
			return item;
		};

		// Re-review 2, A4: what SimpleText cannot ask about itself.
		it("has the browser confirm leaving the page while text is unsaved", async () => {
			const leave = () => {
				const event = new Event("beforeunload", { cancelable: true });
				window.dispatchEvent(event);
				return event.defaultPrevented;
			};
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			expect(leave()).toBe(false);
			fireEvent.change(screen.getByRole("textbox"), {
				target: { value: "unsaved words" },
			});
			await waitFor(() => expect(leave()).toBe(true));
			fireEvent.click(closeBoxOf("untitled"));
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Don’t Save"));
			await waitFor(() => expect(leave()).toBe(false));
		});

		it("asks when a host quits it with requestClassicyAppQuit; a direct ClassicyAppClose quits at once", async () => {
			await typeIntoUntitled();
			let quit: Promise<boolean> | undefined;
			act(() => {
				quit = requestClassicyAppQuit(SIMPLE_TEXT.id);
			});
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Cancel"));
			await expect(quit).resolves.toBe(false);
			expect(simpleText().open).toBe(true);

			// ClassicyAppClose from code is the immediate quit (documented):
			// it discards what SimpleText has not saved, without asking.
			act(() => {
				dispatch({ type: "ClassicyAppClose", app: { id: SIMPLE_TEXT.id } });
			});
			expect(simpleText().open).toBe(false);
			expect(alert()).not.toBeInTheDocument();
		});

		// Re-review 3, N1: a quit from code while the alert is up answers it
		// Cancel and removes it, so it cannot come back and quit a later
		// SimpleText.
		it("drops its alert when quit from code, and asks afresh after a relaunch", async () => {
			await typeIntoUntitled();
			let first: Promise<boolean> | undefined;
			act(() => {
				first = requestClassicyAppQuit(SIMPLE_TEXT.id);
			});
			await waitFor(() => expect(alert()).toBeInTheDocument());
			act(() => {
				dispatch({ type: "ClassicyAppClose", app: { id: SIMPLE_TEXT.id } });
			});
			await expect(first).resolves.toBe(false);
			await waitFor(() => expect(alert()).not.toBeInTheDocument());
			expect(simpleText().open).toBe(false);

			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			expect(alert()).not.toBeInTheDocument();
			expect(simpleText().open).toBe(true);
			fireEvent.change(screen.getByRole("textbox"), {
				target: { value: "fresh words" },
			});
			let second: Promise<boolean> | undefined;
			act(() => {
				second = requestClassicyAppQuit(SIMPLE_TEXT.id);
			});
			expect(second).not.toBe(first);
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Cancel"));
			await expect(second).resolves.toBe(false);
			expect(simpleText().open).toBe(true);
			expect(screen.getByDisplayValue("fresh words")).toBeInTheDocument();
		});

		// Re-review 2, M1: each document closes as it is answered.
		it("closes each answered document during a Quit; Cancel keeps the rest", async () => {
			await typeIntoUntitled();
			act(() => menuItem("_new").onClickFunc?.());
			await waitFor(() =>
				expect(screen.getAllByRole("textbox")).toHaveLength(2),
			);
			const second = screen
				.getAllByRole("textbox")
				.find((t) => (t as HTMLTextAreaElement).value === "") as HTMLElement;
			fireEvent.change(second, { target: { value: "second words" } });

			quitFromFileMenu();
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Don’t Save"));
			// The front document (the second) closed; the first is asked next.
			await waitFor(() =>
				expect(
					screen.queryByDisplayValue("second words"),
				).not.toBeInTheDocument(),
			);
			await waitFor(() => expect(alert()).toBeInTheDocument());
			fireEvent.click(within(alert() as HTMLElement).getByText("Cancel"));
			await waitFor(() => expect(alert()).not.toBeInTheDocument());
			expect(simpleText().open).toBe(true);
			expect(screen.getByDisplayValue("unsaved words")).toBeInTheDocument();
		});

		// Re-review 2, M8: a Save As… chosen while the alert is up is a Save
		// As (the document becomes its file), and answers the alert.
		it("treats a Save As… chosen during the alert as a Save As", async () => {
			const user = setupUser();
			await typeIntoUntitled();
			const saveAs = menuItem("_save_as");
			fireEvent.click(closeBoxOf("untitled"));
			await waitFor(() => expect(alert()).toBeInTheDocument());
			act(() => saveAs.onClickFunc?.());
			// Platinum's Save is Mac OS 8.5's Navigation Services dialog:
			// its field is labeled "Name:".
			const nameField = await screen.findByLabelText("Name:");
			await user.clear(nameField);
			await user.type(nameField, "Plan");
			const dialog = nameField.closest(".classicyWindow") as HTMLElement;
			await user.click(within(dialog).getByRole("button", { name: "Save" }));
			await waitFor(() => expect(windowTitled("Plan.txt")).toBeInTheDocument());
			await waitFor(() => expect(alert()).not.toBeInTheDocument());
			expect(screen.getByDisplayValue("unsaved words")).toBeInTheDocument();
		});

		it("quits at once with nothing unsaved", async () => {
			renderDesktop();
			openSimpleText();
			await waitFor(() => expect(windowTitled("untitled")).toBeInTheDocument());
			quitFromFileMenu();
			await waitFor(() => expect(simpleText().open).toBe(false));
			expect(alert()).not.toBeInTheDocument();
		});
	});
});

// Notepad's ways, under the Windows 98 layout's `document`,
// `window.restoreViewState` and `menu.standardShortcuts` (read from
// windows98.json, over the default layout so the menus keep their plain
// titles): a changed document asks before it closes (the WIG audit's 1.17 /
// 5.25; WIG Ch.1 "Forgiveness", pp.2-3; Ch.5 "View Operations", p.46,
// "Transactions", p.49), with notepad.exe's message box; File ▸ Open… and
// Save take CTRL+O and CTRL+S (B.4; App. B Table B.2, p.358); and a
// document's caret comes back with its window (2.1; Ch.2 "Persistence",
// p.12). Platinum's SimpleText keeps none of them.
const NOTEPAD = "notepad-probe";
// Documents of the tests' own, so no other test's save can reach them.
const LETTER = "Macintosh HD:Documents:Letter.txt";
const NOTES = "Macintosh HD:Documents:Notes.txt";
const LETTER_TEXT = "Dear reader,\n\nThis is a letter.";
const STYLED = "Macintosh HD:Documents:Styled.md";

const useNotepadLayout = (
	documentLayout: Record<string, unknown> = {
		...windows98.layout.document,
		// Its own test below: the others find windows by the document's name.
		titleAppName: false,
	},
) => {
	registerClassicyAppearancePackage({
		id: NOTEPAD,
		name: "Notepad Probe",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: `${NOTEPAD}-default`,
			package: NOTEPAD,
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			window: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window,
				restoreViewState: windows98.layout.window.restoreViewState,
			},
			menu: { standardShortcuts: windows98.layout.menu.standardShortcuts },
			document: documentLayout,
		} as never,
	});
	useAppManager.setState(
		produce(DefaultAppManagerState, (draft) => {
			draft.System.Manager.Appearance.packageId = NOTEPAD;
		}),
		true,
	);
};

const writeDocuments = () => {
	const fs = new ClassicyFileSystem();
	fs.writeFile(LETTER, LETTER_TEXT);
	fs.writeFile(NOTES, "notes");
};

// The window titled `title`, if one is open (the Apple menu's Recent
// Documents lists a document's name too, so a name alone finds more than its
// window).
const queryWindowOf = (title: string) =>
	screen
		.queryAllByText(title)
		.map((el) => el.closest(".classicyWindow"))
		.find((el): el is HTMLElement => el !== null) ?? null;

const windowOf = (title: string) => {
	const win = screen
		.getAllByText(title)
		.map((el) => el.closest(".classicyWindow"))
		.find((el): el is HTMLElement => el !== null);
	if (!win) throw new Error(`no window titled ${title}`);
	return win;
};

const clickCloseBox = (title: string) => {
	const box = windowOf(title).querySelector(".classicyWindowCloseBox");
	if (!box) throw new Error("close box not found");
	fireEvent.click(box);
};

const promptOf = () =>
	document.querySelector(".classicyAlert") as HTMLElement | null;

const answer = (label: "Yes" | "No" | "Cancel") => {
	const prompt = promptOf();
	if (!prompt) throw new Error("no unsaved-changes prompt");
	fireEvent.click(within(prompt).getByRole("button", { name: label }));
};

const dialogOf = (id: string) =>
	document.getElementById(`${SIMPLE_TEXT.id}_${SIMPLE_TEXT.id}_${id}`);

const textOf = (path: string) => new ClassicyFileSystem().resolve(path)?._data;

const editDocument = async (
	user: ReturnType<typeof setupUser>,
	title: string,
	text: string,
) => {
	const field = windowOf(title).querySelector(
		"textarea",
	) as HTMLTextAreaElement;
	await user.clear(field);
	await user.paste(text);
	return field;
};

const simpleTextOpen = () =>
	useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id]
		?.open;

const openLetter = async () => {
	openFileInSimpleText(LETTER);
	await waitFor(() => expect(windowOf("Letter.txt")).toBeInTheDocument());
};

describe("SimpleText under Notepad's keys", {
	timeout: INTEGRATION_TIMEOUT_MS,
}, () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useNotepadLayout();
		writeDocuments();
	});
	afterEach(() => {
		unregisterClassicyAppearancePackage(NOTEPAD);
	});

	it("asks before the close box closes a changed document, and Cancel keeps it open", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		await editDocument(user, "Letter.txt", "CHANGED");

		clickCloseBox("Letter.txt");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		const prompt = promptOf() as HTMLElement;
		expect(prompt.textContent).toContain(
			"The text in the Letter.txt file has changed.",
		);
		expect(prompt.textContent).toContain("Do you want to save the changes?");
		expect(
			within(prompt)
				.getAllByRole("button")
				.map((b) => b.textContent),
		).toEqual(["Yes", "No", "Cancel"]);
		// Titled with the app's name, as Notepad's message box is.
		expect(
			(prompt.closest(".classicyWindow") as HTMLElement).textContent,
		).toContain("SimpleText");

		answer("Cancel");
		await waitFor(() => expect(promptOf()).toBeNull());
		expect(screen.getByDisplayValue("CHANGED")).toBeInTheDocument();
		expect(textOf(LETTER)).toBe(LETTER_TEXT);
	});

	it("saves on Yes and closes", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		await editDocument(user, "Letter.txt", "SAVED ON CLOSE");

		clickCloseBox("Letter.txt");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		answer("Yes");
		await waitFor(() =>
			expect(queryWindowOf("Letter.txt")).not.toBeInTheDocument(),
		);
		expect(textOf(LETTER)).toBe("SAVED ON CLOSE");
	});

	it("discards on No and closes, so a reopen shows the file's text", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		await editDocument(user, "Letter.txt", "THROWN AWAY");

		clickCloseBox("Letter.txt");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		answer("No");
		await waitFor(() =>
			expect(queryWindowOf("Letter.txt")).not.toBeInTheDocument(),
		);
		expect(textOf(LETTER)).toBe(LETTER_TEXT);
		await openLetter();
		expect(screen.getByDisplayValue(/This is a letter/)).toBeInTheDocument();
	});

	it("routes File ▸ Close through the same question", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		await editDocument(user, "Letter.txt", "MENU CLOSE");
		await user.click(screen.getByText("Close", { exact: true }));
		await waitFor(() => expect(promptOf()).not.toBeNull(), { timeout: 2000 });
		answer("Cancel");
		await waitFor(() => expect(promptOf()).toBeNull());
		expect(windowOf("Letter.txt")).toBeInTheDocument();
	});

	it("takes the Markdown editor's rewrite of a file for no change, and asks after an edit", async () => {
		new ClassicyFileSystem().writeFile(STYLED, "# Title", {
			_type: ClassicyFileSystemEntryFileType.Markdown,
		});
		renderDesktop();
		openFileInSimpleText(STYLED);
		await waitFor(() => expect(windowOf("Styled.md")).toBeInTheDocument());
		clickCloseBox("Styled.md");
		await waitFor(() =>
			expect(queryWindowOf("Styled.md")).not.toBeInTheDocument(),
		);
		expect(promptOf()).toBeNull();

		openFileInSimpleText(STYLED);
		await waitFor(() => expect(windowOf("Styled.md")).toBeInTheDocument());
		fireEvent.change(screen.getByTestId("rich-text"), {
			target: { value: "# Retitled" },
		});
		clickCloseBox("Styled.md");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		expect(promptOf()?.textContent).toContain(
			"The text in the Styled.md file has changed.",
		);
	});

	it("closes an unchanged document at once", async () => {
		renderDesktop();
		await openLetter();
		clickCloseBox("Letter.txt");
		await waitFor(() =>
			expect(queryWindowOf("Letter.txt")).not.toBeInTheDocument(),
		);
		expect(promptOf()).toBeNull();
	});

	it("titles a document window '<document> - <application>' under document.titleAppName", async () => {
		unregisterClassicyAppearancePackage(NOTEPAD);
		useNotepadLayout(windows98.layout.document);
		renderDesktop();
		openSimpleText();
		await waitFor(() =>
			expect(windowOf("Untitled - SimpleText")).toBeInTheDocument(),
		);
	});

	it("asks about an untitled document holding text, and its Yes goes through Save As…", async () => {
		const user = setupUser();
		renderDesktop();
		openSimpleText();
		await waitFor(() => expect(windowOf("Untitled")).toBeInTheDocument());
		await editDocument(user, "Untitled", "a new note");

		clickCloseBox("Untitled");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		expect(promptOf()?.textContent).toContain(
			"The text in the Untitled file has changed.",
		);
		answer("Yes");
		// The Save dialog opens; cancelling it keeps the document open.
		await waitFor(() => expect(dialogOf("save_dialog")).not.toBeNull());
		fireEvent.click(
			within(dialogOf("save_dialog") as HTMLElement).getByRole("button", {
				name: "Cancel",
			}),
		);
		await waitFor(() => expect(dialogOf("save_dialog")).toBeNull());
		expect(screen.getByDisplayValue("a new note")).toBeInTheDocument();
	});

	it("closes an untitled document once Save As… has saved it, opening no new window", async () => {
		const user = setupUser();
		renderDesktop();
		openSimpleText();
		await waitFor(() => expect(windowOf("Untitled")).toBeInTheDocument());
		await editDocument(user, "Untitled", "kept for later");

		clickCloseBox("Untitled");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		answer("Yes");
		await waitFor(() => expect(dialogOf("save_dialog")).not.toBeNull());
		const dialog = dialogOf("save_dialog") as HTMLElement;
		const name = dialog.querySelector(
			".classicyFileDialogNameRow input",
		) as HTMLInputElement;
		await user.clear(name);
		await user.type(name, "Kept");
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
		await waitFor(() => expect(dialogOf("save_dialog")).toBeNull());
		await waitFor(() =>
			expect(
				screen.queryByDisplayValue("kept for later"),
			).not.toBeInTheDocument(),
		);
		// Saved where the dialog put it, and not reopened as a document.
		const holds = (node: unknown, name: string): boolean =>
			typeof node === "object" &&
			node !== null &&
			Object.entries(node).some(
				([key, child]) =>
					(key === name &&
						(child as { _data?: unknown })._data === "kept for later") ||
					(!key.startsWith("_") && holds(child, name)),
			);
		expect(holds(new ClassicyFileSystem().fs, "Kept.txt")).toBe(true);
		expect(queryWindowOf("Kept.txt")).not.toBeInTheDocument();
		const openFiles =
			useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id]
				?.data?.openFiles;
		expect(openFiles ?? []).toEqual([]);
	});

	it("walks every changed document on Quit, one at a time, then quits", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		openFileInSimpleText(NOTES);
		await waitFor(() => expect(windowOf("Notes.txt")).toBeInTheDocument());
		await editDocument(user, "Letter.txt", "LETTER CHANGED");
		await editDocument(user, "Notes.txt", "NOTES CHANGED");

		await user.click(screen.getByText("Quit", { exact: true }));
		await waitFor(() => expect(promptOf()).not.toBeNull(), { timeout: 2000 });
		expect(promptOf()?.textContent).toContain(
			"The text in the Letter.txt file",
		);
		answer("Yes");
		await waitFor(() =>
			expect(promptOf()?.textContent).toContain(
				"The text in the Notes.txt file",
			),
		);
		expect(textOf(LETTER)).toBe("LETTER CHANGED");
		answer("No");
		await waitFor(() => expect(simpleTextOpen()).toBe(false));
		expect(textOf(NOTES)).toBe("notes");
	});

	it("stops the Quit on Cancel, leaving the app open", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		await editDocument(user, "Letter.txt", "KEEP ME");
		await user.click(screen.getByText("Quit", { exact: true }));
		await waitFor(() => expect(promptOf()).not.toBeNull(), { timeout: 2000 });
		answer("Cancel");
		await waitFor(() => expect(promptOf()).toBeNull());
		expect(simpleTextOpen()).toBe(true);
		expect(screen.getByDisplayValue("KEEP ME")).toBeInTheDocument();
	});

	it("runs Save on Control-S and Open… on Control-O, keeping the browser's own", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		const field = await editDocument(user, "Letter.txt", "CTRL S");
		const key = (k: string) => {
			const event = new KeyboardEvent("keydown", {
				key: k,
				code: `Key${k.toUpperCase()}`,
				ctrlKey: true,
				bubbles: true,
				cancelable: true,
			});
			act(() => {
				field.dispatchEvent(event);
			});
			return event;
		};
		expect(key("s").defaultPrevented).toBe(true);
		await waitFor(() => expect(textOf(LETTER)).toBe("CTRL S"));
		expect(key("o").defaultPrevented).toBe(true);
		await waitFor(() => expect(dialogOf("open_dialog")).not.toBeNull());
	});

	it("puts a document's caret back when its window opens again", async () => {
		renderDesktop();
		await openLetter();
		const field = windowOf("Letter.txt").querySelector(
			"textarea",
		) as HTMLTextAreaElement;
		field.setSelectionRange(8, 8);
		fireEvent.select(field);
		const record = () =>
			getAppWindow(
				useAppManager.getState().System.Manager.Applications.apps[
					SIMPLE_TEXT.id
				],
				`${SIMPLE_TEXT.id}_file_${LETTER}`,
			);
		await waitFor(() => expect(record()?.caret).toBe(8), { timeout: 2000 });

		clickCloseBox("Letter.txt");
		await waitFor(() =>
			expect(queryWindowOf("Letter.txt")).not.toBeInTheDocument(),
		);
		await openLetter();
		const reopened = windowOf("Letter.txt").querySelector(
			"textarea",
		) as HTMLTextAreaElement;
		expect(reopened.selectionStart).toBe(8);
	});
});

describe("SimpleText without Notepad's keys", {
	timeout: INTEGRATION_TIMEOUT_MS,
}, () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
		writeDocuments();
	});

	// Mac OS 8.1's SimpleText asks with its own alert (Save, Don’t Save,
	// Cancel) before a changed document closes; Notepad's keys are no part of
	// it.
	it("asks with Mac OS 8.1's alert before closing a changed document, takes no Control-S, and keeps no caret", async () => {
		const user = setupUser();
		renderDesktop();
		await openLetter();
		const field = await editDocument(user, "Letter.txt", "UNSAVED");
		const save = new KeyboardEvent("keydown", {
			key: "s",
			code: "KeyS",
			ctrlKey: true,
			bubbles: true,
			cancelable: true,
		});
		act(() => {
			field.dispatchEvent(save);
		});
		expect(save.defaultPrevented).toBe(false);
		field.setSelectionRange(3, 3);
		fireEvent.select(field);
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(textOf(LETTER)).toBe(LETTER_TEXT);
		const record = getAppWindow(
			useAppManager.getState().System.Manager.Applications.apps[SIMPLE_TEXT.id],
			`${SIMPLE_TEXT.id}_file_${LETTER}`,
		);
		expect(record).not.toHaveProperty("caret");

		clickCloseBox("Letter.txt");
		await waitFor(() => expect(promptOf()).not.toBeNull());
		fireEvent.click(
			within(promptOf() as HTMLElement).getByRole("button", {
				name: /Don.t Save/,
			}),
		);
		await waitFor(() =>
			expect(queryWindowOf("Letter.txt")).not.toBeInTheDocument(),
		);
		expect(textOf(LETTER)).toBe(LETTER_TEXT);
	});
});

// Shell addendum B1 (WIG Ch.7 "The File Menu", p.98): under Windows 98's own
// layout (a taskbar, each window its own bar), SimpleText's File menu ends
// with a divider and Exit, its Quit retitled, as Notepad's ends.
describe("SimpleText's window bar under Windows 98's layout", {
	timeout: INTEGRATION_TIMEOUT_MS,
}, () => {
	const SHELL = "simpletext-shell-probe";
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		registerClassicyAppearancePackage({
			id: SHELL,
			name: "Shell Probe",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: `${SHELL}-default`,
				package: SHELL,
			},
			layout: windows98.layout as never,
		});
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Appearance.packageId = SHELL;
			}),
			true,
		);
	});
	afterEach(() => {
		unregisterClassicyAppearancePackage(SHELL);
	});

	it("ends File with a divider and Exit", async () => {
		renderDesktop();
		openSimpleText();
		// Titled as Notepad titles a window ("Untitled - SimpleText").
		await waitFor(() => {
			expect(
				document.querySelector(
					`[id^="${SIMPLE_TEXT.id}_"] .classicyWindowMenuBar`,
				),
			).not.toBeNull();
		});
		const bar = document.querySelector(
			`[id^="${SIMPLE_TEXT.id}_"] .classicyWindowMenuBar`,
		) as HTMLElement;
		expect(bar).not.toBeNull();
		// Its first title, File (its text split by the access key's span).
		const file = bar.querySelector(
			":scope > .classicyMenuWrapper > ul > li",
		) as HTMLElement;
		expect(file.querySelector(":scope > p")?.textContent).toBe("File");
		const rows = Array.from(
			file.querySelectorAll(":scope > .classicyMenuWrapper > ul > *"),
		).map((row) =>
			row.tagName === "HR"
				? "—"
				: (row.querySelector(":scope > p")?.textContent ?? "").trim(),
		);
		expect(rows.slice(-2)).toEqual(["—", "Exit"]);
		expect(rows).not.toContain("Quit");
	});
});
