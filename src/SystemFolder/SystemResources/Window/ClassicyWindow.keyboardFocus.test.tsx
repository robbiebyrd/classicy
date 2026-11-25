// A window's hold on the keyboard (`ClassicyWindowKeyboardFocus.internal.ts`).
// Mac OS 8.1 gives the keys to the active window only, and a window that
// comes forward again has its insertion point back (observed on Infinite
// Mac with Note Pad: by the Application menu and by a click on its title
// bar). The window remembers the element inside it that had the DOM focus,
// gives the focus up when it stops being the active window and takes it
// back when it is active again.
import { type ReactNode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const mockDispatch = vi.hoisted(() => vi.fn());
// The store's view of the window and its app, mutable per test so a rerender
// models a flag flipping (the mocked useAppManager re-reads it every call).
const mockWindow = vi.hoisted(() => ({
	focused: false,
	collapsed: false,
	closed: false,
}));
const mockApp = vi.hoisted(() => ({ hidden: false, extension: false }));

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: (selector: (state: unknown) => unknown) =>
			selector({
				System: {
					Manager: {
						Applications: {
							focusedAppId: "TestApp",
							apps: {
								TestApp: {
									id: "TestApp",
									open: true,
									focused: mockWindow.focused,
									hidden: mockApp.hidden,
									extension: mockApp.extension,
									windows: windowsRecord({
										id: "TestWindow",
										appId: "TestApp",
										collapsed: mockWindow.collapsed,
										focused: mockWindow.focused,
										dragging: false,
										moving: false,
										resizing: false,
										zoomed: false,
										closed: mockWindow.closed,
										size: [350, 200] as [number, number],
										position: [110, 110] as [number, number],
										minimumSize: [0, 0] as [number, number],
										menuBar: [] as unknown[],
										default: false,
									}),
								},
							},
						},
					},
				},
			}),
		useAppManagerDispatch: () => mockDispatch,
	}),
);
vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => () => {} }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({ useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }) }),
);
vi.mock("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons", () => ({
	ClassicyIcons: { system: { files: { file: "file.png" } } },
}));
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

// A document window: a text field (SimpleText's), a second field, and, when
// `withInitial`, a list that is its `initialFocusRef` (the Finder's).
const Harness = ({
	withInitial = false,
	showText = true,
	children,
}: {
	withInitial?: boolean;
	showText?: boolean;
	children?: ReactNode;
}) => {
	const targetRef = useRef<HTMLDivElement | null>(null);
	return (
		<ClassicyWindow
			id="TestWindow"
			appId="TestApp"
			title="Test"
			appMenu={[{ id: "file", title: "File" }]}
			initialFocusRef={withInitial ? targetRef : undefined}
		>
			{showText && <textarea aria-label="Text" />}
			<input aria-label="Name" />
			{withInitial && (
				<div ref={targetRef} role="listbox" tabIndex={0} aria-label="List" />
			)}
			{children}
		</ClassicyWindow>
	);
};

const text = () => screen.getByLabelText("Text") as HTMLTextAreaElement;
const list = () => screen.getByLabelText("List") as HTMLElement;

/**
 * Flip the store's flags, then re-render, as a store change does. `ui` makes
 * a new element each time: React skips a re-render of the very same one.
 */
const set = (
	rerender: (ui: ReactNode) => void,
	ui: () => ReactNode,
	change: Partial<typeof mockWindow> & Partial<typeof mockApp>,
) => {
	const { hidden, extension, ...windowFlags } = change;
	Object.assign(mockWindow, windowFlags);
	if (hidden !== undefined) mockApp.hidden = hidden;
	if (extension !== undefined) mockApp.extension = extension;
	rerender(ui());
};

beforeEach(() => {
	mockDispatch.mockClear();
	Object.assign(mockWindow, {
		focused: false,
		collapsed: false,
		closed: false,
	});
	Object.assign(mockApp, { hidden: false, extension: false });
	(document.activeElement as HTMLElement | null)?.blur?.();
});

afterEach(() => {
	for (const el of document.querySelectorAll("[data-test-outside]"))
		el.remove();
	vi.restoreAllMocks();
});

describe("a window that comes forward again has the keyboard back", () => {
	it("returns the focus to the text field that had it when the window stopped being active", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();
		expect(document.activeElement).toBe(text());

		// Another application comes forward: the window is no longer active.
		set(rerender, ui, { focused: false });
		expect(document.activeElement).not.toBe(text());

		// Back by a switch (the Application menu, the palette, the chord).
		set(rerender, ui, { focused: true });
		expect(document.activeElement).toBe(text());
	});

	it("returns it when the press that led away had already moved the focus to the page (a menu's)", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();
		// The press on the menu bar blurs the field before anything else.
		text().blur();
		expect(document.activeElement).toBe(document.body);

		set(rerender, ui, { focused: false });
		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(text());
	});

	it("returns the element focused last, not the first", () => {
		mockWindow.focused = true;
		const ui = () => <Harness withInitial />;
		const { rerender } = render(ui());
		// Its first activation gave the focus to its initial target (#270).
		expect(document.activeElement).toBe(list());
		const name = screen.getByLabelText("Name");
		name.focus();

		set(rerender, ui, { focused: false });
		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(name);
	});

	it("gives the focus up when it stops being the active window with the focus still inside it", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();

		// A click on another window's title bar moves no DOM focus.
		set(rerender, ui, { focused: false });

		expect(document.activeElement).toBe(document.body);
	});

	it("leaves a focus outside it alone when it stops being the active window", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		const outside = document.createElement("button");
		outside.setAttribute("data-test-outside", "");
		document.body.append(outside);
		outside.focus();

		set(rerender, ui, { focused: false });

		expect(document.activeElement).toBe(outside);
	});

	it("takes the focus back from another window's field when it becomes active again", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();
		set(rerender, ui, { focused: false });
		const outside = document.createElement("input");
		outside.setAttribute("data-test-outside", "");
		document.body.append(outside);
		outside.focus();

		// A click on its title bar: the press is prevented, so the focus is
		// still in the other window's field when it becomes active.
		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(text());
	});

	it("keeps a focus already inside it (a click on one of its fields focuses that field first)", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();
		set(rerender, ui, { focused: false });
		const name = screen.getByLabelText("Name");
		name.focus();

		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(name);
	});

	it("takes nothing while a modal window is up", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();
		set(rerender, ui, { focused: false });
		// A dialog over the desktop, the focus in it.
		const modal = document.createElement("div");
		modal.className = "classicyWindow classicyWindowModal";
		modal.setAttribute("data-test-outside", "");
		const ok = document.createElement("button");
		modal.append(ok);
		document.body.append(modal);
		ok.focus();

		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(ok);
	});

	it("does not count a hidden application's modal as up", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();
		set(rerender, ui, { focused: false });
		const modal = document.createElement("div");
		modal.className = "classicyWindow classicyWindowModal";
		modal.style.display = "none";
		modal.setAttribute("data-test-outside", "");
		document.body.append(modal);

		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(text());
	});

	it("takes it back on a press on the active window's own title bar", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { container } = render(ui());
		text().focus();
		// A menu's press, or a click on the window's blank content.
		text().blur();
		expect(document.activeElement).toBe(document.body);

		fireEvent.mouseDown(
			container.querySelector(".classicyWindowTitle") as Element,
		);

		expect(document.activeElement).toBe(text());
	});

	it("takes it back when its application is shown again", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();

		set(rerender, ui, { hidden: true });
		expect(document.activeElement).toBe(document.body);
		set(rerender, ui, { hidden: false });

		expect(document.activeElement).toBe(text());
	});

	// Mac OS 8.1: "d" typed into Note Pad while it was collapsed was in its
	// text when it was expanded. Collapsing changes nothing of the keyboard.
	it("keeps the focus while it is collapsed and expanded", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender } = render(ui());
		text().focus();

		set(rerender, ui, { collapsed: true });
		expect(document.activeElement).toBe(text());
		set(rerender, ui, { collapsed: false });

		expect(document.activeElement).toBe(text());
	});

	it("remembers its contents, not a box of its title bar", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender, container } = render(ui());
		text().focus();
		// Tab onto the zoom box focuses it (it is a keyboard stop; a click
		// does not, ClassicyWindowTitleBar's boxes keep the keyboard).
		const zoomBox = container.querySelector(
			".classicyWindowZoomBox",
		) as HTMLElement;
		zoomBox.focus();
		expect(document.activeElement).toBe(zoomBox);

		set(rerender, ui, { focused: false });
		// An inactive window holds no focus, its title bar's included.
		expect(document.activeElement).toBe(document.body);
		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(text());
	});

	it("leaves the collapse box the focus a key gave it while the window collapses and expands", () => {
		mockWindow.focused = true;
		const ui = () => <Harness />;
		const { rerender, container } = render(ui());
		text().focus();
		const collapseBox = container.querySelector(
			".classicyWindowCollapseBox",
		) as HTMLElement;
		collapseBox.focus();

		set(rerender, ui, { collapsed: true });
		expect(document.activeElement).toBe(collapseBox);
		set(rerender, ui, { collapsed: false });
		expect(document.activeElement).toBe(collapseBox);
	});

	it("gives up a focus on its title bar when it stops being active while collapsed", () => {
		mockWindow.focused = true;
		mockWindow.collapsed = true;
		const ui = () => <Harness />;
		const { rerender, container } = render(ui());
		const collapseBox = container.querySelector(
			".classicyWindowCollapseBox",
		) as HTMLElement;
		collapseBox.focus();

		set(rerender, ui, { focused: false });

		expect(document.activeElement).toBe(document.body);
	});

	it("falls back to its initial target when the element it remembers is gone", () => {
		mockWindow.focused = true;
		const { rerender } = render(<Harness withInitial />);
		text().focus();
		set(rerender, () => <Harness withInitial />, { focused: false });

		// The field is no longer drawn when the window comes back.
		set(rerender, () => <Harness withInitial showText={false} />, {
			focused: true,
		});

		expect(document.activeElement).toBe(list());
	});

	it("skips a remembered control in a part the window hides now (a tab panel not shown)", () => {
		mockWindow.focused = true;
		const ui = (hide: boolean) => (
			<Harness withInitial>
				<div hidden={hide}>
					<input aria-label="Tabbed" />
				</div>
			</Harness>
		);
		const { rerender } = render(ui(false));
		(screen.getByLabelText("Tabbed") as HTMLElement).focus();
		set(rerender, () => ui(false), { focused: false });

		set(rerender, () => ui(true), { focused: true });

		expect(document.activeElement).toBe(list());
	});

	it("skips a remembered control that is disabled now", () => {
		mockWindow.focused = true;
		const ui = () => <Harness withInitial />;
		const { rerender } = render(ui());
		const name = screen.getByLabelText("Name") as HTMLInputElement;
		name.focus();
		set(rerender, ui, { focused: false });
		name.disabled = true;

		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(list());
	});

	it("opens as before: a window opened again starts from its initial target, not from memory", () => {
		mockWindow.focused = true;
		const ui = () => <Harness withInitial />;
		const { rerender } = render(ui());
		screen.getByLabelText("Name").focus();

		set(rerender, ui, { closed: true, focused: false });
		set(rerender, ui, { closed: false, focused: true });

		expect(document.activeElement).toBe(list());
	});

	it("a window with nothing remembered and no initial target takes nothing", () => {
		const ui = () => <Harness />;
		const { rerender } = render(ui());

		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(document.body);
	});
});

// A rich-text document (SimpleText's Markdown, MDXEditor's contenteditable)
// keeps its insertion point in the document's selection, not in the element:
// a focus() alone puts it at the start in Chromium (and where the browser
// last had it in Firefox), so the window keeps the range the host had when
// it lost the focus and puts it back (the window-core review: "helloX world"
// came back as "Xhello world").
describe("a window whose remembered element is a contenteditable", () => {
	const Editor = () => (
		<ClassicyWindow
			id="TestWindow"
			appId="TestApp"
			title="Test"
			appMenu={[{ id: "file", title: "File" }]}
		>
			<div
				data-testid="document"
				contentEditable
				suppressContentEditableWarning
				tabIndex={-1}
			>
				hello world
			</div>
			<input aria-label="Name" />
		</ClassicyWindow>
	);
	const editor = () => screen.getByTestId("document") as HTMLElement;
	const caretAt = (node: Node, offset: number) => {
		const range = document.createRange();
		range.setStart(node, offset);
		range.collapse(true);
		const selection = document.getSelection() as Selection;
		selection.removeAllRanges();
		selection.addRange(range);
	};

	it("puts the insertion point back where it was when it comes forward again", () => {
		mockWindow.focused = true;
		const ui = () => <Editor />;
		const { rerender } = render(ui());
		const text = editor().firstChild as Text;
		editor().focus();
		caretAt(text, 5);

		set(rerender, ui, { focused: false });
		expect(document.activeElement).not.toBe(editor());
		// What Chromium's focus() does to a contenteditable: the caret at its
		// start.
		const focus = editor().focus.bind(editor());
		editor().focus = (options?: FocusOptions) => {
			focus(options);
			caretAt(text, 0);
		};
		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(editor());
		const selection = document.getSelection() as Selection;
		expect(selection.anchorNode).toBe(text);
		expect(selection.anchorOffset).toBe(5);
		expect(selection.isCollapsed).toBe(true);
	});

	it("keeps a selection across the text, not only a caret", () => {
		mockWindow.focused = true;
		const ui = () => <Editor />;
		const { rerender } = render(ui());
		const text = editor().firstChild as Text;
		editor().focus();
		const range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, 5);
		document.getSelection()?.removeAllRanges();
		document.getSelection()?.addRange(range);

		set(rerender, ui, { focused: false });
		// Another field's text selected in the meantime.
		caretAt(text, 11);
		document.getSelection()?.removeAllRanges();
		set(rerender, ui, { focused: true });

		expect(document.getSelection()?.toString()).toBe("hello");
	});

	// The range is the host's: a remembered element that holds the host (a
	// focusable wrapper around the editor, which took the focus after it)
	// gets its focus back, not the host's insertion point.
	it("puts back no range for another element that holds the host", () => {
		mockWindow.focused = true;
		const ui = () => (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				appMenu={[{ id: "file", title: "File" }]}
			>
				{/* biome-ignore lint/a11y/noNoninteractiveTabindex: a host's focusable wrapper around its editor, the case under test */}
				<div data-testid="wrapper" tabIndex={0}>
					<div
						data-testid="document"
						contentEditable
						suppressContentEditableWarning
						tabIndex={-1}
					>
						hello world
					</div>
				</div>
			</ClassicyWindow>
		);
		const { rerender } = render(ui());
		const text = editor().firstChild as Text;
		editor().focus();
		const range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, 5);
		document.getSelection()?.removeAllRanges();
		document.getSelection()?.addRange(range);
		// The wrapper takes the focus: the host's range is kept as it leaves.
		const wrapper = screen.getByTestId("wrapper");
		wrapper.focus();
		document.getSelection()?.removeAllRanges();

		set(rerender, ui, { focused: false });
		set(rerender, ui, { focused: true });

		expect(document.activeElement).toBe(wrapper);
		expect(document.getSelection()?.toString()).toBe("");
	});
});

describe("a floating extension window keeps 0233's rule", () => {
	// An extension's window that publishes no menus floats beside the front
	// application's window: it neither remembers a focus nor gives one up.
	const Floating = () => {
		const targetRef = useRef<HTMLButtonElement | null>(null);
		return (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Guide"
				initialFocusRef={targetRef}
			>
				<button type="button" ref={targetRef}>
					First
				</button>
				<button type="button">Second</button>
			</ClassicyWindow>
		);
	};

	it("keeps a focus inside it when it stops being focused, and takes only its initial target", () => {
		mockApp.extension = true;
		mockWindow.focused = true;
		const ui = () => <Floating />;
		const { rerender } = render(ui());
		const first = screen.getByText("First");
		const second = screen.getByText("Second");
		expect(document.activeElement).toBe(first);
		second.focus();

		set(rerender, ui, { focused: false });
		expect(document.activeElement).toBe(second);

		second.blur();
		set(rerender, ui, { focused: true });
		expect(document.activeElement).toBe(first);
	});
});
