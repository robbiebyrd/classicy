// A shaded window (a rolled-up one, a closed pop-up window) keeps the scroll
// bars it had open. Its contents have no height, so its scroll area reports an
// overflow whatever they hold, and bars drawn for that take room of their own:
// contents that fit with less than a bar to spare would keep them once open.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { render } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const mockCollapsed = vi.hoisted(() => ({ value: false }));

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: (selector: (state: unknown) => unknown) =>
			selector({
				System: {
					Manager: {
						Desktop: { doubleClickTitleToCollapse: true },
						Applications: {
							apps: {
								TestApp: {
									id: "TestApp",
									focused: true,
									windows: windowsRecord({
										id: "TestWindow",
										appId: "TestApp",
										collapsed: mockCollapsed.value,
										focused: true,
										dragging: false,
										moving: false,
										resizing: false,
										zoomed: false,
										closed: false,
										size: [416, 216] as [number, number],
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
		useAppManagerDispatch: () => vi.fn(),
	}),
);

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => vi.fn() }),
);

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

// jsdom lays nothing out: the height of the contents, and the height a window
// leaves for them, open or shaded, less a bar while its bars are drawn.
const BAR = 17;
const ROOM = 190;
let content = 0;

const roomOf = (viewport: Element): number => {
	const root = viewport.closest(".classicyWindow");
	const bars = root?.querySelector(".classicyScrollBar") ? BAR : 0;
	return Math.max(0, (root?.matches(".collapsed") ? 0 : ROOM) - bars);
};

const stubbed = ["scrollHeight", "clientHeight"] as const;
const originals = stubbed.map((key) =>
	Object.getOwnPropertyDescriptor(Element.prototype, key),
);

beforeEach(() => {
	mockCollapsed.value = false;
	resetClassicyAppearancePackagesForTests();
	registerClassicyAppearancePackage({
		id: "test-shaded-bars",
		name: "Shaded Bars",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: "test-shaded-bars-default",
			package: "test-shaded-bars",
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			window: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window, popup: true },
		},
	});
	const height = (read: (viewport: Element) => number) => ({
		configurable: true,
		get(this: Element) {
			return this.matches(".classicyScrollAreaViewport") ? read(this) : 0;
		},
	});
	Object.defineProperties(Element.prototype, {
		scrollHeight: height((viewport) => Math.max(content, roomOf(viewport))),
		clientHeight: height(roomOf),
	});
});

afterEach(() => {
	resetClassicyAppearancePackagesForTests();
	for (const [i, key] of stubbed.entries()) {
		const original = originals[i];
		if (original) Object.defineProperty(Element.prototype, key, original);
	}
});

describe.each([
	["a pop-up window, closed and opened", "popup"],
	["a document window, rolled up and down", undefined],
] as const)("the scroll bars of %s", (_, windowType) => {
	const open = () => {
		const ui = () => (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				windowType={windowType}
			>
				<p>content</p>
			</ClassicyWindow>
		);
		const { container, rerender } = render(ui());
		return {
			bars: () => container.querySelectorAll(".classicyScrollBar").length,
			shade: (shaded: boolean) => {
				mockCollapsed.value = shaded;
				rerender(ui());
				expect(
					container
						.querySelector(".classicyWindow")
						?.classList.contains("collapsed"),
				).toBe(shaded);
			},
		};
	};

	it("stay away when the contents fit with 10 pixels to spare", () => {
		content = ROOM - 10;
		const { bars, shade } = open();
		expect(bars()).toBe(0);
		for (const _again of [1, 2]) {
			shade(true);
			expect(bars()).toBe(0);
			shade(false);
			expect(bars()).toBe(0);
		}
	});

	it("stay where the contents overflow", () => {
		content = ROOM + 10;
		const { bars, shade } = open();
		expect(bars()).toBe(2);
		shade(true);
		expect(bars()).toBe(2);
		shade(false);
		expect(bars()).toBe(2);
	});

	it("come with the open window when its contents grew meanwhile", () => {
		content = ROOM - 10;
		const { bars, shade } = open();
		shade(true);
		content = ROOM + 10;
		expect(bars()).toBe(0);
		shade(false);
		expect(bars()).toBe(2);
	});

	it("are none in a window that starts shaded, once it is open", () => {
		content = ROOM - 10;
		mockCollapsed.value = true;
		const { bars, shade } = open();
		expect(bars()).toBe(0);
		shade(false);
		expect(bars()).toBe(0);
	});
});
