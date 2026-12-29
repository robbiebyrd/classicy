import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { render } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import {
	type ClassicyAppearanceLayout,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const mockDispatch = vi.hoisted(() => vi.fn());
// The stored record's fields a test sets; the store is mocked, so a dispatch
// changes none of them.
const mockRecord = vi.hoisted(() => ({
	value: {} as { closed?: boolean; windowType?: string },
}));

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
										collapsed: false,
										focused: false,
										dragging: false,
										moving: false,
										resizing: false,
										zoomed: false,
										closed: false,
										size: [350, 200] as [number, number],
										position: [110, 110] as [number, number],
										minimumSize: [0, 0] as [number, number],
										menuBar: [] as unknown[],
										default: false,
										...mockRecord.value,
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
	() => ({ useSoundDispatch: () => vi.fn() }),
);

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

vi.mock("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons", () => ({
	ClassicyIcons: { system: { files: { file: "file.png" } } },
}));

vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

/** Registers a package drawn by `layout` as the active one. */
const registerLayout = (layout: ClassicyAppearanceLayout) => {
	resetClassicyAppearancePackagesForTests();
	registerClassicyAppearancePackage({
		id: "test-popup",
		name: "Pop-up",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: "test-popup-default",
			package: "test-popup",
		},
		layout,
	});
};

const POPUP_LAYOUT: ClassicyAppearanceLayout = {
	...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
	window: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window, popup: true },
};

type WindowProps = Partial<Parameters<typeof ClassicyWindow>[0]>;

const windowOf = (props: WindowProps) => (
	<ClassicyWindow id="TestWindow" appId="TestApp" title="Test" {...props}>
		<p>content</p>
	</ClassicyWindow>
);

const renderWindow = (props: WindowProps = {}) => {
	const { rerender } = render(windowOf(props));
	return {
		// A modal is drawn in a portal, outside the render's container.
		root: () => document.querySelector(".classicyWindow") as HTMLElement,
		again: (next: WindowProps) => rerender(windowOf(next)),
	};
};

/** The kinds the window has sent with `ClassicyWindowOpen`, in order. */
const kindsSent = () =>
	mockDispatch.mock.calls
		.map(([action]) => action)
		.filter((action) => action.type === "ClassicyWindowOpen")
		.map((action) => action.window.windowType);

beforeEach(() => {
	mockDispatch.mockClear();
	mockRecord.value = {};
});
afterEach(() => resetClassicyAppearancePackagesForTests());

describe("ClassicyWindow's pop-up kind", () => {
	it("is a document window under a package without the key", () => {
		registerLayout(CLASSICY_DEFAULT_APPEARANCE_LAYOUT);
		const { root } = renderWindow({ windowType: "popup" });
		expect(root().classList.contains("classicyWindowDocument")).toBe(true);
		expect(root().classList.contains("classicyWindowPopup")).toBe(false);
		expect(kindsSent()).toEqual(["document"]);
	});

	it("has the pop-up class under a package with the key", () => {
		registerLayout(POPUP_LAYOUT);
		const { root } = renderWindow({ windowType: "popup" });
		expect(root().classList.contains("classicyWindowPopup")).toBe(true);
		expect(root().classList.contains("classicyWindowDocument")).toBe(false);
		expect(kindsSent()).toEqual(["popup"]);
	});

	it("ignores the pop-up kind on a modal window", () => {
		registerLayout(POPUP_LAYOUT);
		const { root } = renderWindow({ windowType: "popup", modal: true });
		expect(root().classList.contains("classicyWindowPopup")).toBe(false);
		expect(root().classList.contains("classicyWindowDocument")).toBe(true);
		expect(kindsSent()).toEqual(["document"]);
	});

	it("registers again when its kind changes", () => {
		registerLayout(POPUP_LAYOUT);
		mockRecord.value = { windowType: "popup" };
		const { again } = renderWindow({ windowType: "popup" });
		expect(kindsSent()).toEqual(["popup"]);
		again({ windowType: "document" });
		expect(kindsSent()).toEqual(["popup", "document"]);
		again({ windowType: "document" });
		expect(kindsSent()).toEqual(["popup", "document"]);
	});

	it("does not reopen a closed window when its kind changes", () => {
		registerLayout(POPUP_LAYOUT);
		mockRecord.value = { windowType: "popup", closed: true };
		const { again } = renderWindow({ windowType: "popup" });
		mockDispatch.mockClear();
		again({ windowType: "document" });
		expect(kindsSent()).toEqual([]);
		mockRecord.value = { windowType: "popup", closed: false };
		again({ windowType: "document" });
		expect(kindsSent()).toEqual(["document"]);
	});
});
