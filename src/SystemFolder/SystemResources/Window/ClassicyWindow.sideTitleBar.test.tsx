// A utility window whose title bar runs down its left side: the prop
// `titleBarSide`, read only by a non-modal utility window and only under a
// package whose layout has `window.sideTitleBar`.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { cleanup, render } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import {
	CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS,
	hasClassicySideTitleBar,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal";

const mockDispatch = vi.hoisted(() => vi.fn());
const mockPlayer = vi.hoisted(() => vi.fn());
// Lets a test collapse the window's stored record.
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
										focused: false,
										dragging: false,
										moving: false,
										resizing: false,
										zoomed: false,
										closed: false,
										size: [300, 200] as [number, number],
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
	() => ({ useSoundDispatch: () => mockPlayer }),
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

// The window's root, looked up in the document: a modal one is portaled out
// of the render's container.
const renderRoot = (
	props: Partial<Parameters<typeof ClassicyWindow>[0]> = {},
): HTMLElement => {
	cleanup();
	render(
		<ClassicyWindow id="TestWindow" appId="TestApp" title="Test" {...props}>
			<p>content</p>
		</ClassicyWindow>,
	);
	const root = document.querySelector<HTMLElement>(".classicyWindow");
	if (!root) throw new Error("no window drawn");
	return root;
};

const isSide = (root: HTMLElement) =>
	root.classList.contains("classicyWindowUtilitySide");

const registerPackage = (sideTitleBar: boolean) => {
	resetClassicyAppearancePackagesForTests();
	registerClassicyAppearancePackage({
		id: "test-side-title-bar",
		name: "Side Title Bar",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: "test-side-title-bar-default",
			package: "test-side-title-bar",
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			window: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window,
				...(sideTitleBar ? { sideTitleBar: true } : {}),
			},
		},
	});
};

describe("ClassicyWindow titleBarSide", () => {
	beforeEach(() => {
		mockCollapsed.value = false;
		registerPackage(true);
	});
	afterEach(() => {
		vi.restoreAllMocks();
		resetClassicyAppearancePackagesForTests();
	});

	it("has the side class under a package with the key", () => {
		const root = renderRoot({ windowType: "utility", titleBarSide: "left" });
		expect(root.classList.contains("classicyWindowUtility")).toBe(true);
		expect(isSide(root)).toBe(true);
	});

	it("keeps its bar on top under a package without the key", () => {
		registerPackage(false);
		const root = renderRoot({ windowType: "utility", titleBarSide: "left" });
		expect(root.classList.contains("classicyWindowUtility")).toBe(true);
		expect(isSide(root)).toBe(false);
	});

	it("keeps its bar on top by default", () => {
		expect(isSide(renderRoot({ windowType: "utility" }))).toBe(false);
		expect(
			isSide(renderRoot({ windowType: "utility", titleBarSide: "top" })),
		).toBe(false);
	});

	it("ignores the side on a document window and on a modal one", () => {
		const documentWindow = renderRoot({
			windowType: "document",
			titleBarSide: "left",
		});
		expect(documentWindow.classList.contains("classicyWindowDocument")).toBe(
			true,
		);
		expect(isSide(documentWindow)).toBe(false);
		const modal = renderRoot({
			windowType: "utility",
			titleBarSide: "left",
			modal: true,
		});
		expect(modal.classList.contains("classicyWindowModal")).toBe(true);
		expect(isSide(modal)).toBe(false);
	});

	it("draws no title text down the side", () => {
		const titled = (titleBarSide: "top" | "left") => {
			const root = renderRoot({
				windowType: "utility",
				title: "Tools",
				utilityTitle: true,
				titleBarSide,
			});
			const bar = root.querySelector(".classicyWindowTitleBar");
			if (!bar) throw new Error("no title bar drawn");
			return {
				text: bar.querySelector(".classicyWindowTitleText") !== null,
				bar: bar.classList.contains("classicyWindowTitleBarUtilityTitle"),
				root: root.classList.contains("classicyWindowUtilityTitled"),
			};
		};
		expect(titled("left")).toEqual({ text: false, bar: false, root: false });
		expect(titled("top")).toEqual({ text: true, bar: true, root: true });
	});

	it("keeps its height and gives up its width when collapsed", () => {
		mockCollapsed.value = true;
		const side = renderRoot({ windowType: "utility", titleBarSide: "left" });
		expect(side.classList.contains("collapsed")).toBe(true);
		expect(side.style.height).toBe("200px");
		expect(side.style.width).toBe("");
		expect(side.style.minWidth).toBe("0px");
		const top = renderRoot({ windowType: "utility", titleBarSide: "top" });
		expect(top.style.width).toBe("300px");
		expect(top.style.height).toBe("");
	});

	// `ClassicyWindow.tsx` writes the class as a literal, for the guard of
	// classes that occur together; the measures look for the constant.
	it("names the class the measures look for", () => {
		const root = renderRoot({ windowType: "utility", titleBarSide: "left" });
		expect(
			Array.from(root.classList).filter((name) => name.endsWith("Side")),
		).toEqual([CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS]);
		expect(hasClassicySideTitleBar(root)).toBe(true);
		expect(hasClassicySideTitleBar(renderRoot({ windowType: "utility" }))).toBe(
			false,
		);
	});

	it("measures its smallest size again when its bar changes sides", () => {
		const rect = (left: number, top: number, width: number, height: number) =>
			new DOMRect(left, top, width, height);
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				const side =
					this.closest(".classicyWindow")?.classList.contains(
						CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS,
					) ?? false;
				if (this.matches(".classicyWindow")) return rect(0, 0, 300, 200);
				if (this.matches(".classicyWindowTitleBar"))
					return side ? rect(0, 0, 10, 200) : rect(0, 0, 300, 10);
				if (this.matches('[data-classicy-control="close"]'))
					return rect(0, 0, 10, 10);
				if (this.matches('[data-classicy-control="collapse"]'))
					return side ? rect(0, 190, 10, 10) : rect(290, 0, 10, 10);
				return rect(0, 0, 0, 0);
			},
		);
		const ui = (titleBarSide: "top" | "left") => (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				windowType="utility"
				resizable
				zoomable={false}
				minimumSize={[0, 0]}
				titleBarSide={titleBarSide}
			>
				<p>content</p>
			</ClassicyWindow>
		);
		const minimum = () => {
			const root = document.querySelector<HTMLElement>(".classicyWindow");
			return [root?.style.minWidth, root?.style.minHeight];
		};
		const view = render(ui("top"));
		// The two boxes side by side, under a bar 10 deep.
		expect(minimum()).toEqual(["20px", "10px"]);
		view.rerender(ui("left"));
		// The bar's width, and the two boxes one above the other.
		expect(minimum()).toEqual(["10px", "20px"]);
	});

	it("still names the window", () => {
		const name = (titleBarSide: "top" | "left") =>
			renderRoot({
				windowType: "utility",
				title: "Tools",
				titleBarSide,
			}).getAttribute("aria-label");
		expect(name("left")).toBe("Tools");
		expect(name("top")).toBe("Tools");
	});
});
