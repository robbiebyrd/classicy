import "@classicy/appearance-platinum";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

// Every menu item reads its tracked state through this hook once a render:
// counting its calls by the item's id counts the items' renders.
const renders = vi.hoisted(() => ({ ids: [] as string[] }));
vi.mock(
	"@/SystemFolder/SystemResources/Menu/ClassicyMenuTrackedItem.internal",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/SystemFolder/SystemResources/Menu/ClassicyMenuTrackedItem.internal")
			>();
		return {
			...actual,
			useClassicyMenuItemTracked: (
				...args: Parameters<typeof actual.useClassicyMenuItemTracked>
			) => {
				renders.ids.push(args[1].current?.id ?? "(mounting)");
				return actual.useClassicyMenuItemTracked(...args);
			},
		};
	},
);

import {
	ClassicyMenu,
	type ClassicyMenuItem,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyMenuProvider } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuProvider";

// The hover design's cost bound (ClassicyMenuTrackedItem.internal.ts): a
// pointer move re-renders the item it left and the item it reached, never
// the whole menu, and a move within the same row renders nothing.

const items = (): ClassicyMenuItem[] => [
	{
		id: "file",
		title: "File",
		menuChildren: [
			{ id: "new", title: "New" },
			{ id: "open", title: "Open" },
			{ id: "save", title: "Save" },
			{ id: "close", title: "Close", disabled: true },
			{ id: "quit", title: "Quit" },
		],
	},
	{
		id: "edit",
		title: "Edit",
		menuChildren: [{ id: "undo", title: "Undo" }],
	},
];

const item = (id: string) => document.getElementById(id) as HTMLElement;
const counts = () =>
	renders.ids.reduce<Record<string, number>>((all, id) => {
		all[id] = (all[id] ?? 0) + 1;
		return all;
	}, {});

describe("ClassicyMenu — what a pointer move re-renders", () => {
	beforeEach(() => {
		renders.ids.length = 0;
	});

	it("renders only the row it left and the row it reached, and nothing within a row", () => {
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
		const title = item("file").querySelector("p") as HTMLElement;
		fireEvent.mouseDown(title, { button: 0 });
		fireEvent.mouseUp(title, { button: 0 });
		fireEvent.click(title);
		expect(item("file")).toHaveClass("open");

		// Onto the first row: it alone renders.
		renders.ids.length = 0;
		fireEvent.mouseOver(item("new"));
		expect(item("new")).toHaveClass("hover");
		expect(counts()).toEqual({ new: 1 });

		// Row to row: the one left and the one reached, once each.
		for (const [from, to] of [
			["new", "open"],
			["open", "save"],
			["save", "close"],
			["close", "quit"],
		]) {
			renders.ids.length = 0;
			fireEvent.mouseOver(item(to));
			expect(item(to)).toHaveClass("hover");
			expect(counts()).toEqual({ [from]: 1, [to]: 1 });
		}

		// Within the same row (its title, then the row again): nothing.
		renders.ids.length = 0;
		fireEvent.mouseOver(item("quit").querySelector("p") as HTMLElement);
		fireEvent.mouseOver(item("quit"));
		expect(renders.ids).toEqual([]);
	});
});
