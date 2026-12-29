// A utility window whose title bar runs down its left side: the prop
// `titleBarSide`, read only by a non-modal utility window and only under a
// package whose layout has `window.sideTitleBar`.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { cleanup, fireEvent, render } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { setClassicyUiScaleReader } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import {
	CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS,
	hasClassicySideTitleBar,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal";

const mockDispatch = vi.hoisted(() => vi.fn());
const mockPlayer = vi.hoisted(() => vi.fn());
// Lets a test collapse the window's stored record.
const mockCollapsed = vi.hoisted(() => ({ value: false }));
// The size of the window's stored record.
const mockSize = vi.hoisted(() => ({ value: [300, 200] as [number, number] }));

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
										size: mockSize.value,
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

const registerPackage = (
	sideTitleBar: boolean,
	centering?: "exact" | "wholePixel",
) => {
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
				...(centering ? { centering } : {}),
			},
		},
	});
};

describe("ClassicyWindow titleBarSide", () => {
	beforeEach(() => {
		mockCollapsed.value = false;
		mockSize.value = [300, 200];
		registerPackage(true);
	});
	afterEach(() => {
		vi.restoreAllMocks();
		setClassicyUiScaleReader(() => 1);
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

	// A window sized by its contents, `openHeight` tall as the open window lays
	// it out: at its contents' width, under its width cap. Contents squeezed
	// to no width wrap at every word, and are 402 tall. A box is drawn at the
	// interface's `scale`, which no inline length knows of.
	const mockContentSized = (openHeight: number, scale = 1) => {
		mockSize.value = [0, 0];
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				if (!(this instanceof HTMLElement) || !this.matches(".classicyWindow"))
					return new DOMRect(0, 0, 0, 0);
				const { width, height, maxWidth } = this.style;
				const open =
					!this.classList.contains("collapsed") &&
					width === "auto" &&
					maxWidth.startsWith("calc(");
				if (height !== "auto")
					return new DOMRect(
						0,
						0,
						18 * scale,
						Number.parseFloat(height) * scale,
					);
				// Its contents' padding is their own: `openHeight` has none.
				const contents = this.querySelector<HTMLElement>(
					".classicyWindowContents",
				);
				const padding =
					Number.parseFloat(contents?.style.paddingBottom ?? "") || 0;
				return open
					? new DOMRect(0, 0, 400 * scale, (openHeight + padding) * scale)
					: new DOMRect(0, 0, 18 * scale, 402 * scale);
			},
		);
	};
	const sideWindow = (titleBarSide: "top" | "left" = "left") => (
		<ClassicyWindow
			id="TestWindow"
			appId="TestApp"
			title="Test"
			windowType="utility"
			resizable={false}
			initialSize={mockSize.value}
			minimumSize={[0, 40]}
			titleBarSide={titleBarSide}
		>
			<p>content</p>
		</ClassicyWindow>
	);
	const theRoot = () => {
		const root = document.querySelector<HTMLElement>(".classicyWindow");
		if (!root) throw new Error("no window drawn");
		return root;
	};

	it("keeps the height its contents gave it when collapsed", () => {
		mockContentSized(78);
		const view = render(sideWindow());
		expect(theRoot().style.height).toBe("auto");
		mockCollapsed.value = true;
		view.rerender(sideWindow());
		expect(theRoot().classList.contains("collapsed")).toBe(true);
		expect(theRoot().style.height).toBe("78px");
		// What the measurement set is taken back.
		expect(theRoot().style.width).toBe("");
		expect(theRoot().style.minWidth).toBe("0px");
		expect(theRoot().style.maxWidth).toBe("");
		mockCollapsed.value = false;
		view.rerender(sideWindow());
		expect(theRoot().style.height).toBe("auto");
	});

	it("keeps that height under an interface scale", () => {
		setClassicyUiScaleReader(() => 1.5);
		mockContentSized(78, 1.5);
		mockCollapsed.value = true;
		render(sideWindow());
		expect(theRoot().style.height).toBe("78px");
		expect(theRoot().getBoundingClientRect().height).toBe(78 * 1.5);
	});

	it("has the height its contents give it when it is drawn collapsed first", () => {
		mockContentSized(78);
		mockCollapsed.value = true;
		render(sideWindow());
		expect(theRoot().style.height).toBe("78px");
		expect(theRoot().classList.contains("collapsed")).toBe(true);
	});

	it("keeps that height on whole pixels under a package that lays windows on them", () => {
		registerPackage(true, "wholePixel");
		mockContentSized(77.5);
		mockCollapsed.value = true;
		render(sideWindow());
		expect(theRoot().style.height).toBe("78px");
	});

	// The open window is given the fraction it lacks as its contents' padding,
	// which it still has in the commit that collapses it.
	it.each([
		// 77.5, and half a pixel to the next whole one.
		[1, "0.5px", "78px"],
		// 116.25 on the screen, and three quarters.
		[1.5, "0.75px", "78.25px"],
	])("counts that fraction once when it collapses (scale %f)", (scale, padding, height) => {
		setClassicyUiScaleReader(() => scale);
		registerPackage(true, "wholePixel");
		mockContentSized(77.5, scale);
		const contents = () =>
			theRoot().querySelector<HTMLElement>(".classicyWindowContents");
		const view = render(sideWindow());
		expect(contents()?.style.paddingBottom).toBe(padding);
		mockCollapsed.value = true;
		view.rerender(sideWindow());
		expect(theRoot().style.height).toBe(height);
	});

	it("keeps its height cap when collapsed, and drops its width cap", () => {
		const view = render(sideWindow());
		const open = theRoot().style.maxHeight;
		expect(open).toContain("calc(");
		expect(theRoot().style.maxWidth).toContain("calc(");
		mockCollapsed.value = true;
		view.rerender(sideWindow());
		expect(theRoot().style.maxHeight).toBe(open);
		expect(theRoot().style.maxWidth).toBe("");
		view.rerender(sideWindow("top"));
		expect(theRoot().style.maxHeight).toBe("");
		expect(theRoot().style.maxWidth).toBe("");
	});

	// Its zoom box is drawn on the collapsed bar. Contents squeezed to no width
	// wrap at every word, and would give the standard state their own shape.
	it.each<
		[string, [number, number], "full" | "vertical" | "horizontal", string[]]
	>([
		["its content's size", [200, 150], "full", ["400px", "90px"]],
		["its content's size", [0, 0], "full", ["400px", "90px"]],
		["the width it has open", [200, 150], "vertical", ["200px", "732px"]],
		["the width it has open", [0, 0], "vertical", ["400px", "732px"]],
		["the height it has open", [200, 150], "horizontal", ["1018px", "150px"]],
		["the height it has open", [0, 0], "horizontal", ["1018px", "90px"]],
	])("zooms from its collapsed bar to %s (%j, %s)", (_what, size, zoomMode, zoomed) => {
		const isOpen = (el: Element) => {
			const root = el.closest<HTMLElement>(".classicyWindow");
			return (
				root !== null &&
				!root.classList.contains("collapsed") &&
				root.style.width !== ""
			);
		};
		const pixels = (length: string, content: number) =>
			length === "auto" ? content : Number.parseFloat(length);
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				if (!(this instanceof HTMLElement) || !this.matches(".classicyWindow"))
					return new DOMRect(0, 0, 0, 0);
				const { width, height } = this.style;
				return isOpen(this)
					? new DOMRect(0, 0, pixels(width, 400), pixels(height, 90))
					: new DOMRect(0, 0, 10, pixels(height, 380));
			},
		);
		// The content's inner scroller fills the window. The room is the page less
		// three pixels on each side and the menu bar.
		const isInner = (el: Element) => el.matches(".classicyWindowContentsInner");
		const boxOf = (el: Element) =>
			el.closest(".classicyWindow")?.getBoundingClientRect();
		const measure = (read: (el: Element) => number | undefined) => ({
			configurable: true,
			get(this: Element) {
				return read(this) ?? 0;
			},
		});
		const spied = {
			scrollWidth: measure((el) => (isInner(el) && isOpen(el) ? 400 : 70)),
			scrollHeight: measure((el) => (isInner(el) && isOpen(el) ? 90 : 380)),
			clientWidth: measure((el) => (isInner(el) ? boxOf(el)?.width : 0)),
			clientHeight: measure((el) => (isInner(el) ? boxOf(el)?.height : 0)),
		};
		const before = Object.keys(spied).map(
			(key) =>
				[key, Object.getOwnPropertyDescriptor(Element.prototype, key)] as const,
		);
		Object.defineProperties(Element.prototype, spied);
		try {
			mockSize.value = size;
			const ui = () => (
				<ClassicyWindow
					id="TestWindow"
					appId="TestApp"
					title="Test"
					windowType="utility"
					titleBarSide="left"
					resizable
					zoomable
					zoomMode={zoomMode}
					initialSize={size}
					minimumSize={[30, 40]}
				>
					<p>content</p>
				</ClassicyWindow>
			);
			mockCollapsed.value = true;
			const view = render(ui());
			const box = theRoot().querySelector(".classicyWindowZoomBox");
			if (!box) throw new Error("no zoom box drawn");
			fireEvent.click(box);
			// Still collapsed in the record, and what the measurement set is
			// taken back.
			expect(theRoot().classList.contains("collapsed")).toBe(true);
			expect(theRoot().style.width).toBe("");
			expect(theRoot().style.minWidth).toBe("0px");
			mockCollapsed.value = false;
			view.rerender(ui());
			expect([theRoot().style.width, theRoot().style.height]).toEqual(zoomed);
		} finally {
			for (const [key, descriptor] of before)
				if (descriptor)
					Object.defineProperty(Element.prototype, key, descriptor);
		}
	});

	it("zooms from its collapsed bar to whole pixels under a package that lays windows on them", () => {
		registerPackage(true, "wholePixel");
		mockSize.value = [0, 0];
		// 400.4 by 90.4 open, and the fraction its contents are given.
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				if (!(this instanceof HTMLElement) || !this.matches(".classicyWindow"))
					return new DOMRect(0, 0, 0, 0);
				if (this.style.width !== "auto") return new DOMRect(0, 0, 10, 380);
				const { paddingRight = "", paddingBottom = "" } =
					this.querySelector<HTMLElement>(".classicyWindowContents")?.style ??
					{};
				return new DOMRect(
					0,
					0,
					400.4 + (Number.parseFloat(paddingRight) || 0),
					90.4 + (Number.parseFloat(paddingBottom) || 0),
				);
			},
		);
		const ui = (zoomMode: "vertical" | "horizontal") => (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				windowType="utility"
				titleBarSide="left"
				resizable
				zoomable
				zoomMode={zoomMode}
				initialSize={[0, 0]}
				minimumSize={[30, 40]}
			>
				<p>content</p>
			</ClassicyWindow>
		);
		const zoomed = (zoomMode: "vertical" | "horizontal") => {
			mockCollapsed.value = true;
			const view = render(ui(zoomMode));
			const box = theRoot().querySelector(".classicyWindowZoomBox");
			if (!box) throw new Error("no zoom box drawn");
			fireEvent.click(box);
			mockCollapsed.value = false;
			view.rerender(ui(zoomMode));
			const { width, height } = theRoot().style;
			view.unmount();
			return [width, height].map(Number.parseFloat);
		};
		expect(zoomed("vertical")[0]).toBeCloseTo(401, 1);
		expect(zoomed("horizontal")[1]).toBeCloseTo(91, 1);
	});

	// Its squeezed contents overflow; bars drawn for that would be counted by a
	// zoom from the collapsed bar.
	it("keeps the scroll bars it has open while it is collapsed", () => {
		let content = 90;
		const measure = (read: (viewport: boolean, open: boolean) => number) => ({
			configurable: true,
			get(this: Element) {
				const root = this.closest(".classicyWindow");
				return read(
					this.matches(".classicyScrollAreaViewport"),
					root !== null && !root.classList.contains("collapsed"),
				);
			},
		});
		const heights = {
			scrollHeight: Object.getOwnPropertyDescriptor(
				Element.prototype,
				"scrollHeight",
			),
			clientHeight: Object.getOwnPropertyDescriptor(
				Element.prototype,
				"clientHeight",
			),
		};
		Object.defineProperties(Element.prototype, {
			scrollHeight: measure((viewport, open) =>
				viewport ? (open ? content : 380) : 0,
			),
			clientHeight: measure((viewport) => (viewport ? 100 : 0)),
		});
		try {
			const bars = () =>
				theRoot().querySelectorAll(".classicyScrollBar").length;
			const ui = () => (
				<ClassicyWindow
					id="TestWindow"
					appId="TestApp"
					title="Test"
					windowType="utility"
					titleBarSide="left"
				>
					<p>content</p>
				</ClassicyWindow>
			);
			const collapse = (collapsed: boolean) => {
				mockCollapsed.value = collapsed;
				view.rerender(ui());
			};
			const view = render(ui());
			expect(bars()).toBe(0);
			collapse(true);
			expect(bars()).toBe(0);
			collapse(false);
			expect(bars()).toBe(0);
			collapse(true);
			// Its content grew meanwhile: the bars come with the open window.
			content = 200;
			view.rerender(ui());
			expect(bars()).toBe(0);
			collapse(false);
			expect(bars()).toBe(2);
			collapse(true);
			expect(bars()).toBe(2);
			content = 90;
			collapse(false);
			expect(bars()).toBe(0);
		} finally {
			for (const [key, descriptor] of Object.entries(heights))
				if (descriptor)
					Object.defineProperty(Element.prototype, key, descriptor);
		}
	});

	// Drawn collapsed first (a page reloaded), it has not been measured open.
	it("counts its frame in the height cap when it is drawn collapsed first", () => {
		const style = { padding: "3px", borderStyle: "solid", borderWidth: "1px" };
		const ui = () => (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				windowType="utility"
				titleBarSide="left"
				style={style}
			>
				<p>content</p>
			</ClassicyWindow>
		);
		const view = render(ui());
		const open = theRoot().style.maxHeight;
		expect(open).toContain(" - 8px");
		view.unmount();
		mockCollapsed.value = true;
		render(ui());
		expect(theRoot().style.maxHeight).toBe(open);
	});

	it("keeps its minimum height when collapsed, and follows a change of side", () => {
		mockCollapsed.value = true;
		const view = render(sideWindow("top"));
		const inline = () => {
			const { width, height, minHeight } = theRoot().style;
			return { width, height, minHeight };
		};
		expect(inline()).toEqual({ width: "300px", height: "", minHeight: "0px" });
		view.rerender(sideWindow("left"));
		expect(inline()).toEqual({
			width: "",
			height: "200px",
			minHeight: "40px",
		});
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
