import "@classicy/appearance-platinum";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@/__tests__/test-utils";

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

import {
	ClassicyMenu,
	type ClassicyMenuItem,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyMenuProvider } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuProvider";

// Under a fixed modal the Apple menu and every item in it are dimmed
// (ClassicyModalMenus' dimClassicyMenuItems). A dimmed title still pulls
// down (HIGOS7 1995 p. 54), but a dimmed hierarchical item's submenu opens
// neither on a click nor under the pointer, as Mac OS shows none.

const items = (): ClassicyMenuItem[] => [
	{
		id: "apple",
		title: "Apple",
		disabled: true,
		menuChildren: [
			{ id: "about", title: "About", disabled: true },
			{
				id: "cp",
				title: "Control Panels",
				disabled: true,
				menuChildren: [{ id: "mem", title: "Memory", disabled: true }],
			},
		],
	},
	{
		id: "file",
		title: "File",
		menuChildren: [
			{ id: "new", title: "New" },
			{
				id: "export",
				title: "Export",
				menuChildren: [{ id: "pdf", title: "As PDF" }],
			},
			{
				id: "recent",
				title: "Open Recent",
				disabled: true,
				menuChildren: [{ id: "plan", title: "Plan" }],
			},
		],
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
				menuBar
			/>
		</ClassicyMenuProvider>,
	);

const item = (id: string) => document.getElementById(id) as HTMLElement;
const openTitle = (id: string) => {
	const title = item(id).querySelector("p") as HTMLElement;
	fireEvent.mouseDown(title, { button: 0 });
	fireEvent.mouseUp(title, { button: 0 });
	fireEvent.click(title);
	expect(item(id)).toHaveClass("open");
};
const hover = (id: string) => {
	fireEvent.mouseOver(item(id));
	fireEvent.mouseEnter(item(id));
};

describe("ClassicyMenu — a dimmed submenu item", () => {
	it("opens on neither a click nor the pointer under a dimmed title", () => {
		renderBar();
		openTitle("apple");
		expect(item("apple")).toHaveClass("disabled");
		fireEvent.click(item("cp").querySelector("p") as HTMLElement);
		expect(item("cp")).not.toHaveClass("open");
		hover("cp");
		expect(item("cp")).toHaveClass("disabled");
		expect(item("cp")).not.toHaveClass("open");
	});

	it("stays closed under an enabled title while its enabled sibling opens", () => {
		renderBar();
		openTitle("file");
		hover("recent");
		expect(item("recent")).not.toHaveClass("open");
		hover("export");
		expect(item("export")).toHaveClass("open");
	});

	it("leaves a dimmed title pulling down under the pointer across the bar", () => {
		renderBar();
		openTitle("file");
		hover("apple");
		expect(item("apple")).toHaveClass("open");
		expect(item("file")).not.toHaveClass("open");
	});
});
