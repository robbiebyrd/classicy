// A desktop icon dragged by its pointer: its location counts from the
// desktop's corner (the icon's containing block), which is the viewport's
// for a full-page desktop only. On a desktop embedded lower or further right
// in its page, a drag that took the viewport's corner threw the icon off by
// the desktop's own offset.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@/__tests__/test-utils";

const mockDispatch = vi.hoisted(() => vi.fn());

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: (selector: (state: unknown) => unknown) =>
			selector({
				System: {
					Manager: {
						Desktop: {
							selectedIcons: [],
							icons: [{ appId: "TestApp", location: [100, 200] }],
						},
						Applications: {
							apps: {
								"Finder.app": { windows: {} as Record<string, unknown> },
								TestApp: { open: false },
							},
						},
					},
				},
			}),
		useAppManagerDispatch: () => mockDispatch,
	}),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({ useClassicyAnalytics: () => ({ track: vi.fn() }) }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon.scss",
	() => ({}),
);

import { ClassicyDesktopIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon";

// Where the desktop is in the page.
let desktopAt: [number, number] = [0, 0];
let offsetParent: PropertyDescriptor | undefined;

const box = (left: number, top: number, width: number, height: number) =>
	({
		left,
		top,
		width,
		height,
		right: left + width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => {},
	}) as DOMRect;

beforeEach(() => {
	mockDispatch.mockClear();
	desktopAt = [0, 0];
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	document.body.append(desktop);
	// The layout jsdom does not run: the desktop where it is, the icon at its
	// stored location in it.
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			if (this === desktop) return box(...desktopAt, 800, 500);
			if (this.closest(".classicyDesktopIcon"))
				return box(desktopAt[0] + 100, desktopAt[1] + 200, 64, 64);
			return box(0, 0, 0, 0);
		},
	);
	offsetParent = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetParent",
	);
	Object.defineProperty(HTMLElement.prototype, "offsetParent", {
		configurable: true,
		get(this: HTMLElement) {
			return this.classList.contains("classicyDesktopIcon") ? desktop : null;
		},
	});
});

afterEach(() => {
	if (offsetParent)
		Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParent);
	document.getElementById("classicyDesktop")?.remove();
	vi.restoreAllMocks();
});

const dragBy = (dx: number, dy: number) => {
	const { container } = render(
		<ClassicyDesktopIcon
			appId="TestApp"
			appName="Test Application"
			icon="/icons/test.png"
			kind="app_shortcut"
		/>,
		{ container: document.getElementById("classicyDesktop") as HTMLElement },
	);
	const icon = container.querySelector(".classicyDesktopIcon") as HTMLElement;
	// Pressed 10 across and 12 down the icon.
	const start: [number, number] = [
		desktopAt[0] + 100 + 10,
		desktopAt[1] + 200 + 12,
	];
	fireEvent.mouseDown(icon, { clientX: start[0], clientY: start[1] });
	fireEvent.mouseMove(icon, {
		clientX: start[0] + dx,
		clientY: start[1] + dy,
	});
	return mockDispatch.mock.calls
		.map(([action]) => action as { type: string; location?: number[] })
		.filter((action) => action.type === "ClassicyDesktopIconMove")
		.at(-1)?.location;
};

describe("a desktop icon dragged by the pointer", () => {
	it("moves by the pointer's travel on a full-page desktop", () => {
		expect(dragBy(30, 20)).toEqual([130, 220]);
	});

	it("moves by the pointer's travel on a desktop embedded in its page", () => {
		desktopAt = [120, 90];
		expect(dragBy(30, 20)).toEqual([130, 220]);
	});
});
