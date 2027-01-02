// Small scroll bars (`layout.scrollBar.small`): a utility window's bars are
// small unless its app asks for normal ones, any other window's only when it
// asks, and a window's answer holds for the scroll areas inside it. A package
// without the key marks nothing.
import type { ReactNode } from "react";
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
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => {
		const record = (id: string) => ({
			id,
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
		});
		return {
			useAppManager: (selector: (state: unknown) => unknown) =>
				selector({
					System: {
						Manager: {
							Desktop: { doubleClickTitleToCollapse: true },
							Applications: {
								apps: {
									TestApp: {
										id: "TestApp",
										focused: false,
										windows: windowsRecord(
											record("TestWindow"),
											record("InnerWindow"),
											record("InnerModal"),
										),
									},
								},
							},
						},
					},
				}),
			useAppManagerDispatch: () => vi.fn(),
		};
	},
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

const SMALL = "classicyWindowSmallScrollBars";
const FULL = "classicyWindowFullScrollBars";
const SMALL_AREA = "classicyScrollAreaSmall";

const registerSmallBarsPackage = () =>
	registerClassicyAppearancePackage({
		id: "test-small-bars",
		name: "Small Bars",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: "test-small-bars-default",
			package: "test-small-bars",
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			scrollBar: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.scrollBar,
				small: true,
			},
		},
	});

const byId = (id: string) => {
	const el = document.getElementById(id);
	if (!el) throw new Error(`no element #${id}`);
	return el;
};

const renderWindow = (
	props: Partial<Parameters<typeof ClassicyWindow>[0]> = {},
	children: ReactNode = <p>content</p>,
) => {
	const view = render(
		<ClassicyWindow id="TestWindow" appId="TestApp" title="Test" {...props}>
			{children}
		</ClassicyWindow>,
	);
	return { ...view, root: byId("TestApp_TestWindow") };
};

/** The scroll area that is the window's own contents box. */
const contentsOf = (root: HTMLElement) => {
	const area = root.querySelector(":scope > .classicyWindowContents");
	if (!area) throw new Error("the window has no contents");
	expect(area.classList.contains("classicyScrollArea")).toBe(true);
	return area;
};

describe("ClassicyWindow small scroll bars", () => {
	beforeEach(() => resetClassicyAppearancePackagesForTests());
	afterEach(() => resetClassicyAppearancePackagesForTests());

	it("is small by default for a utility window", () => {
		registerSmallBarsPackage();
		const { root } = renderWindow({ windowType: "utility" });
		expect(root.classList.contains(SMALL)).toBe(true);
		expect(root.classList.contains(FULL)).toBe(false);
	});

	it("is normal by default for a document window", () => {
		registerSmallBarsPackage();
		const { root } = renderWindow();
		expect(root.classList.contains(SMALL)).toBe(false);
		expect(root.classList.contains(FULL)).toBe(false);
	});

	it("is small for a document window that asks", () => {
		registerSmallBarsPackage();
		const { root } = renderWindow({ scrollBarSize: "small" });
		expect(root.classList.contains(SMALL)).toBe(true);
		expect(root.classList.contains(FULL)).toBe(false);
	});

	it("keeps a utility window's normal bars when its app asks", () => {
		registerSmallBarsPackage();
		const { root } = renderWindow({
			windowType: "utility",
			scrollBarSize: "normal",
		});
		expect(root.classList.contains(FULL)).toBe(true);
		expect(root.classList.contains(SMALL)).toBe(false);
	});

	it("adds no class under a package without the key", () => {
		for (const scrollBarSize of [undefined, "small", "normal"] as const) {
			const { root, unmount } = renderWindow({
				windowType: "utility",
				scrollBarSize,
			});
			expect(root.classList.contains(SMALL), scrollBarSize).toBe(false);
			expect(root.classList.contains(FULL), scrollBarSize).toBe(false);
			unmount();
		}
	});

	it("makes the scroll areas inside it small", () => {
		registerSmallBarsPackage();
		const inner = <ClassicyScrollArea id="inner" />;
		const small = renderWindow({ scrollBarSize: "small" }, inner);
		expect(contentsOf(small.root).classList.contains(SMALL_AREA)).toBe(true);
		expect(byId("inner").classList.contains(SMALL_AREA)).toBe(true);
		small.unmount();

		const normal = renderWindow({}, inner);
		expect(contentsOf(normal.root).classList.contains(SMALL_AREA)).toBe(false);
		expect(byId("inner").classList.contains(SMALL_AREA)).toBe(false);
	});

	it.each([
		"list",
		"status",
	] as const)("makes the scroll areas in its %s header and its placard small", (headerVariant) => {
		registerSmallBarsPackage();
		const parts = {
			header: <ClassicyScrollArea id="in-header" />,
			headerVariant,
			placard: <ClassicyScrollArea id="in-placard" />,
		};
		const small = renderWindow({ scrollBarSize: "small", ...parts });
		expect(byId("in-header").classList.contains(SMALL_AREA)).toBe(true);
		expect(byId("in-placard").classList.contains(SMALL_AREA)).toBe(true);
		small.unmount();

		renderWindow(parts);
		expect(byId("in-header").classList.contains(SMALL_AREA)).toBe(false);
		expect(byId("in-placard").classList.contains(SMALL_AREA)).toBe(false);
	});

	it("measures its smallest size again when the size of its bars changes", () => {
		registerSmallBarsPackage();
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				if (this.matches(".classicyWindow")) return new DOMRect(0, 0, 300, 200);
				if (this.matches(".classicyWindowTitleBar"))
					return new DOMRect(0, 0, 300, 20);
				// The grow box is as large as the bars it stands between.
				if (this.matches(".classicyWindowResizer"))
					return this.closest(`.${SMALL}`)
						? new DOMRect(289, 189, 11, 11)
						: new DOMRect(283, 183, 17, 17);
				return new DOMRect(0, 0, 0, 0);
			},
		);
		const minimum = (root: HTMLElement) => root.style.minHeight;
		const ui = (scrollBarSize?: "small" | "normal") => (
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				resizable
				minimumSize={[0, 0]}
				scrollBarSize={scrollBarSize}
			>
				<p>content</p>
			</ClassicyWindow>
		);
		const view = render(ui("small"));
		const root = byId("TestApp_TestWindow");
		expect(minimum(root)).toBe("31px");
		view.rerender(ui("normal"));
		expect(minimum(root)).toBe("37px");
		view.rerender(ui("small"));
		expect(minimum(root)).toBe("31px");
	});

	it("gives a window inside a small one its own answer", () => {
		registerSmallBarsPackage();
		// The desktop's root, which a modal window is portaled into.
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		document.body.append(desktop);
		try {
			const { root } = renderWindow(
				{ windowType: "utility" },
				<>
					<ClassicyWindow
						id="InnerWindow"
						appId="TestApp"
						title="Document"
						header={<ClassicyScrollArea id="in-document-header" />}
						placard={<ClassicyScrollArea id="in-document-placard" />}
					>
						<ClassicyScrollArea id="in-document" />
					</ClassicyWindow>
					<ClassicyWindow id="InnerModal" appId="TestApp" title="Modal" modal>
						<ClassicyScrollArea id="in-modal" />
					</ClassicyWindow>
				</>,
			);
			expect(contentsOf(root).classList.contains(SMALL_AREA)).toBe(true);

			const document_ = byId("TestApp_InnerWindow");
			expect(document_.classList.contains(SMALL)).toBe(false);
			expect(contentsOf(document_).classList.contains(SMALL_AREA)).toBe(false);
			for (const id of [
				"in-document",
				"in-document-header",
				"in-document-placard",
			])
				expect(byId(id).classList.contains(SMALL_AREA), id).toBe(false);

			const modal = byId("TestApp_InnerModal");
			expect(desktop.contains(modal)).toBe(true);
			expect(modal.classList.contains(SMALL)).toBe(false);
			expect(byId("in-modal").classList.contains(SMALL_AREA)).toBe(false);
		} finally {
			desktop.remove();
		}
	});
});
