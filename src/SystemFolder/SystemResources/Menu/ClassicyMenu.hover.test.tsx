import "@classicy/appearance-platinum";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@/__tests__/test-utils";

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManagerDispatch: () => vi.fn(),
		useAppManager: (selector: (state: unknown) => unknown) =>
			selector({
				System: { Manager: { Desktop: { disableBalloonHelp: false } } },
			}),
	}),
);
vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({
		useSoundDispatch: () => vi.fn(),
	}),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn() }),
	}),
);
vi.mock("@/SystemFolder/SystemResources/Menu/ClassicyMenu.scss", () => ({}));

import { registerClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { connectClassicyAssetPackageSource } from "@/Appearance/ClassicyAssetPackageSource.internal";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import {
	ClassicyMenu,
	type ClassicyMenuItem,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyMenuProvider } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuProvider";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

// The row an open menu tracks under the pointer carries the vocabulary's
// `hover` state, the one a package draws its highlight from (Platinum's
// `_Menu.scss`), never CSS `:hover`: one item at a time, off when the
// pointer leaves it, when the menus close and while the keyboard tracks;
// never a bar's title (Mac OS 8 highlights a title only while it is open).

const activePackage = { id: "platinum" };
connectClassicyAssetPackageSource({
	getId: () => activePackage.id,
	subscribe: () => () => {},
});
registerClassicyAppearancePackage({
	id: "hover-windows-keys",
	name: "hover-windows-keys",
	css: "",
	defaults: {
		...CLASSICY_CORE_DEFAULT_THEME,
		id: "hover-windows-keys-default",
		package: "hover-windows-keys",
	},
	layout: {
		...windows98.layout,
		window: { ...windows98.layout.window, collapse: undefined },
		menuBar: { placement: "screen" },
		taskbar: undefined,
		menu: { keys: "windows" },
	} as never,
});

afterEach(() => {
	vi.useRealTimers();
	activePackage.id = "platinum";
});

const items = (): ClassicyMenuItem[] => [
	{
		id: "file",
		title: "File",
		menuChildren: [
			{ id: "new", title: "New" },
			{ id: "open", title: "Open", onClickFunc: vi.fn() },
			{ id: "spacer" },
			{ id: "close", title: "Close", disabled: true },
			{
				id: "export",
				title: "Export",
				menuChildren: [
					{ id: "pdf", title: "As PDF" },
					{ id: "text", title: "As Text" },
				],
			},
		],
	},
	{
		id: "edit",
		title: "Edit",
		menuChildren: [{ id: "undo", title: "Undo" }],
	},
];

const renderBar = () =>
	render(
		<ClassicyMenuProvider>
			<ClassicyMenu
				name="bar"
				menuItems={items()}
				navClass="classicyDesktopMenu"
				subNavClass="classicySubMenu"
			/>
		</ClassicyMenuProvider>,
	);

const item = (id: string) => document.getElementById(id) as HTMLElement;
const hovered = () =>
	[...document.querySelectorAll(".classicyMenuItem.hover")].map((el) => el.id);
const barList = () =>
	document.querySelector(".classicyDesktopMenu") as HTMLElement;
const openFile = () => {
	const title = item("file").querySelector("p") as HTMLElement;
	fireEvent.mouseDown(title, { button: 0 });
	fireEvent.mouseUp(title, { button: 0 });
	fireEvent.click(title);
	expect(item("file")).toHaveClass("open");
};

describe("ClassicyMenu — the tracked row's hover state", () => {
	it("marks the item under the pointer, and only it, moving with the pointer", () => {
		renderBar();
		openFile();
		fireEvent.mouseOver(item("new"));
		expect(hovered()).toEqual(["new"]);
		fireEvent.mouseOver(item("open"));
		expect(hovered()).toEqual(["open"]);
		// A descendant of the row (its title) is the row.
		fireEvent.mouseOver(item("new").querySelector("p") as HTMLElement);
		expect(hovered()).toEqual(["new"]);
		// A dimmed item is tracked too; the package draws no highlight on it.
		fireEvent.mouseOver(item("close"));
		expect(hovered()).toEqual(["close"]);
		// A divider is no row.
		fireEvent.mouseOver(item("close").previousElementSibling as HTMLHRElement);
		expect(item("close").previousElementSibling?.tagName).toBe("HR");
		expect(hovered()).toEqual([]);
	});

	it("never marks a bar's title, open or closed", () => {
		renderBar();
		fireEvent.mouseOver(item("file"));
		expect(hovered()).toEqual([]);
		openFile();
		fireEvent.mouseOver(item("new"));
		expect(hovered()).toEqual(["new"]);
		fireEvent.mouseOver(item("file").querySelector("p") as HTMLElement);
		expect(hovered()).toEqual([]);
		fireEvent.mouseOver(item("edit"));
		expect(item("file")).not.toHaveClass("hover");
		expect(item("edit")).not.toHaveClass("hover");
	});

	it("marks a submenu's item alone, its parent drawn by its open state", () => {
		renderBar();
		openFile();
		fireEvent.mouseOver(item("export"));
		fireEvent.mouseEnter(item("export"));
		expect(item("export")).toHaveClass("open");
		expect(hovered()).toEqual(["export"]);
		fireEvent.mouseOver(item("pdf"));
		expect(hovered()).toEqual(["pdf"]);
		expect(item("export")).toHaveClass("open");
		expect(item("export")).not.toHaveClass("hover");
		// The submenu's own list, between rows, is no row of the parent's.
		fireEvent.mouseOver(item("pdf").parentElement as HTMLElement);
		expect(hovered()).toEqual([]);
	});

	it("comes off when the pointer leaves the menus", () => {
		renderBar();
		openFile();
		fireEvent.mouseOver(item("open"));
		expect(hovered()).toEqual(["open"]);
		fireEvent.mouseLeave(barList());
		expect(hovered()).toEqual([]);
	});

	it("comes off when the menus close", () => {
		vi.useFakeTimers();
		renderBar();
		openFile();
		fireEvent.mouseOver(item("open"));
		expect(hovered()).toEqual(["open"]);
		fireEvent.click(item("open"));
		act(() => {
			vi.advanceTimersByTime(450);
		});
		expect(item("file")).not.toHaveClass("open");
		expect(hovered()).toEqual([]);
	});

	it("marks a pop-up root menu's rows (a contextual menu, a bevel pop-up)", () => {
		render(
			<ClassicyMenuProvider startActive>
				<ClassicyMenu
					name="popup"
					navClass="classicyContextMenu"
					subNavClass="classicyContextSubMenu"
					menuItems={[
						{ id: "copy", title: "Copy" },
						{ id: "paste", title: "Paste" },
					]}
				/>
			</ClassicyMenuProvider>,
		);
		fireEvent.mouseOver(item("copy"));
		expect(hovered()).toEqual(["copy"]);
		fireEvent.mouseOver(item("paste"));
		expect(hovered()).toEqual(["paste"]);
	});

	it("comes off while the keyboard moves the tracking, and back on when the pointer moves (layout.menu.keys windows)", () => {
		activePackage.id = "hover-windows-keys";
		renderBar();
		openFile();
		fireEvent.mouseOver(item("open"));
		fireEvent.mouseMove(item("open"), { clientX: 10, clientY: 40 });
		expect(hovered()).toEqual(["open"]);
		item("open").focus();
		fireEvent.keyDown(item("open"), { key: "ArrowDown" });
		expect(barList()).toHaveClass("focused");
		expect(item("export")).toHaveFocus();
		expect(hovered()).toEqual([]);
		// A move with no travel (content moving under a resting pointer)
		// leaves the tracking the keyboard's.
		fireEvent.mouseMove(item("open"), { clientX: 10, clientY: 40 });
		expect(hovered()).toEqual([]);
		// The pointer itself moves: its row is tracked again.
		fireEvent.mouseMove(item("open"), { clientX: 11, clientY: 41 });
		expect(barList()).not.toHaveClass("focused");
		expect(hovered()).toEqual(["open"]);
	});
});

// Firefox starts a native drag of an `<img>` pressed and moved, which took
// the pointer's events from the menus: a press on the Apple menu's title
// dragged down its menu chose nothing and tracked no row.
describe("ClassicyMenu — image titles and items", () => {
	it("never start a native image drag", () => {
		render(
			<ClassicyMenuProvider>
				<ClassicyMenu
					name="bar"
					navClass="classicyDesktopMenu"
					subNavClass="classicySubMenu"
					menuItems={[
						{
							id: "apple",
							image: "apple.png",
							imageAlt: "Apple",
							menuChildren: [
								{ id: "about", title: "About", icon: "about.png" },
							],
						},
					]}
				/>
			</ClassicyMenuProvider>,
		);
		const images = [...document.querySelectorAll(".classicyMenuItem img")];
		expect(images).toHaveLength(2);
		for (const img of images) expect(img).toHaveAttribute("draggable", "false");
	});
});
