// A desktop icon dragged by its pointer: its location counts from the
// desktop's corner (the icon's containing block), which is the viewport's
// for a full-page desktop only. On a desktop embedded lower or further right
// in its page, a drag that took the viewport's corner threw the icon off by
// the desktop's own offset.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@/__tests__/test-utils";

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
// A move with no button down is a missed release only when trusted, which
// jsdom's events never are: a test says when to read one that way.
const missedRelease = vi.hoisted(() => ({ on: false }));
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal",
	async (importOriginal) => ({
		...(await importOriginal<object>()),
		isClassicyPressReleaseMissed: (event: { buttons: number }) =>
			missedRelease.on && event.buttons === 0,
	}),
);

import { ClassicyDesktopIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon";

// Where the desktop is in the page, and its size.
let desktopAt: [number, number] = [0, 0];
let desktopSize: [number, number] = [800, 500];
let offsetParent: PropertyDescriptor | undefined;
let offsetWidth: PropertyDescriptor | undefined;
let offsetHeight: PropertyDescriptor | undefined;

// jsdom has no ResizeObserver: one that records what it watches, so a test
// can say the desktop resized.
const resizeObservers = new Set<{
	targets: Set<Element>;
	callback: ResizeObserverCallback;
}>();
class TestResizeObserver {
	private entry: { targets: Set<Element>; callback: ResizeObserverCallback };
	constructor(callback: ResizeObserverCallback) {
		this.entry = { targets: new Set(), callback };
		resizeObservers.add(this.entry);
	}
	observe(el: Element) {
		this.entry.targets.add(el);
	}
	unobserve(el: Element) {
		this.entry.targets.delete(el);
	}
	disconnect() {
		this.entry.targets.clear();
		resizeObservers.delete(this.entry);
	}
}
const realResizeObserver = globalThis.ResizeObserver;
const resizeDesktop = (width: number, height: number) => {
	desktopSize = [width, height];
	const desktop = document.getElementById("classicyDesktop") as HTMLElement;
	act(() => {
		for (const { targets, callback } of [...resizeObservers])
			if (targets.has(desktop))
				callback([], undefined as unknown as ResizeObserver);
	});
};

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
	desktopSize = [800, 500];
	resizeObservers.clear();
	globalThis.ResizeObserver =
		TestResizeObserver as unknown as typeof ResizeObserver;
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	Object.defineProperty(desktop, "clientWidth", { get: () => desktopSize[0] });
	Object.defineProperty(desktop, "clientHeight", {
		get: () => desktopSize[1],
	});
	document.body.append(desktop);
	// The layout jsdom does not run: the desktop where it is, the icon at its
	// stored location in it.
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			if (this === desktop) return box(...desktopAt, ...desktopSize);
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
	// The icon's own box is 64 square.
	offsetWidth = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetWidth",
	);
	offsetHeight = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetHeight",
	);
	for (const side of ["offsetWidth", "offsetHeight"] as const)
		Object.defineProperty(HTMLElement.prototype, side, {
			configurable: true,
			get(this: HTMLElement) {
				return this.classList.contains("classicyDesktopIcon") ? 64 : 0;
			},
		});
});

afterEach(() => {
	if (offsetParent)
		Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParent);
	if (offsetWidth)
		Object.defineProperty(HTMLElement.prototype, "offsetWidth", offsetWidth);
	if (offsetHeight)
		Object.defineProperty(HTMLElement.prototype, "offsetHeight", offsetHeight);
	globalThis.ResizeObserver = realResizeObserver;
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

describe("a desktop icon the desktop shrinks away from", () => {
	const drawnAt = (icon: HTMLElement): [number, number] => [
		Number.parseFloat(icon.style.left),
		Number.parseFloat(icon.style.top),
	];
	const mount = () => {
		const { container } = render(
			<ClassicyDesktopIcon
				appId="TestApp"
				appName="Test Application"
				icon="/icons/test.png"
				kind="app_shortcut"
			/>,
			{ container: document.getElementById("classicyDesktop") as HTMLElement },
		);
		return container.querySelector(".classicyDesktopIcon") as HTMLElement;
	};

	it("is drawn where it is stored while any of it shows", () => {
		const icon = mount();
		expect(drawnAt(icon)).toEqual([100, 200]);

		// Cut by the new right edge, but still showing.
		resizeDesktop(140, 500);
		expect(drawnAt(icon)).toEqual([100, 200]);
	});

	it("is drawn back inside the desktop when none of it shows, and returns when the desktop grows back", () => {
		const icon = mount();

		resizeDesktop(90, 150);
		expect(drawnAt(icon)).toEqual([90 - 64, 150 - 64]);

		resizeDesktop(800, 500);
		expect(drawnAt(icon)).toEqual([100, 200]);
	});

	it("is drawn inside a desktop smaller than the one that placed it, from its first paint", () => {
		desktopSize = [90, 150];
		const icon = mount();

		expect(drawnAt(icon)).toEqual([90 - 64, 150 - 64]);
	});
});

// Pressing an icon the shrunken desktop holds back drew it at its stored
// place, out of view, from the press (`dragging` switched to the stored
// place): the pointer was no longer over it, so neither the move nor the
// release reached it and it stayed out of sight, stuck dragging (the
// window-core review). A press is no move: it stays where it is drawn.
describe("a desktop icon the shrunken desktop holds, pressed", () => {
	const drawnAt = (icon: HTMLElement): [number, number] => [
		Number.parseFloat(icon.style.left),
		Number.parseFloat(icon.style.top),
	];

	it("stays where it is drawn while the button is down, and a move takes it from there", () => {
		desktopSize = [90, 150];
		// The icon laid out where its style draws it.
		vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(
			function (this: Element) {
				const icon = this.closest<HTMLElement>(".classicyDesktopIcon");
				if (!icon) return box(...desktopAt, ...desktopSize);
				return box(
					desktopAt[0] + (Number.parseFloat(icon.style.left) || 0),
					desktopAt[1] + (Number.parseFloat(icon.style.top) || 0),
					64,
					64,
				);
			},
		);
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
		expect(drawnAt(icon)).toEqual([26, 86]);

		fireEvent.mouseDown(icon, { clientX: 36, clientY: 98 });
		expect(icon.classList).toContain("dragging");
		expect(drawnAt(icon)).toEqual([26, 86]);

		fireEvent.mouseMove(icon, { clientX: 41, clientY: 103 });
		const moved = mockDispatch.mock.calls
			.map(([action]) => action as { type: string; location?: number[] })
			.filter((action) => action.type === "ClassicyDesktopIconMove")
			.at(-1)?.location;
		// Under the pointer: pressed 10 across and 12 down the held icon.
		expect(moved).toEqual([31, 91]);
		fireEvent.mouseUp(icon, { clientX: 41, clientY: 103 });
		expect(icon.classList).not.toContain("dragging");
	});

	it("is drawn where it is held again after a press and release with no move", () => {
		desktopSize = [90, 150];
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
		fireEvent.mouseDown(icon, { clientX: 36, clientY: 98 });
		expect(drawnAt(icon)).toEqual([26, 86]);
		fireEvent.mouseUp(icon, { clientX: 36, clientY: 98 });
		expect(drawnAt(icon)).toEqual([26, 86]);
		expect(
			mockDispatch.mock.calls.some(
				([action]) =>
					(action as { type: string }).type === "ClassicyDesktopIconMove",
			),
		).toBe(false);
	});
});

// The owner's report: dragged fast across a Finder window, the icon fell
// behind the pointer and then floated, following it with no button held,
// because its moves and its release were heard on the icon alone. And every
// move wrote the store, so a busy desktop fell further behind.
describe("a desktop icon dragged by a pointer that outruns it", () => {
	const moves = () =>
		mockDispatch.mock.calls
			.map(([action]) => action as { type: string; location?: number[] })
			.filter((action) => action.type === "ClassicyDesktopIconMove")
			.map((action) => action.location);
	const mount = () => {
		const view = render(
			<ClassicyDesktopIcon
				appId="TestApp"
				appName="Test Application"
				icon="/icons/test.png"
				kind="app_shortcut"
			/>,
			{ container: document.getElementById("classicyDesktop") as HTMLElement },
		);
		const icon = view.container.querySelector(
			".classicyDesktopIcon",
		) as HTMLElement;
		return { ...view, icon };
	};
	// Frames run when the test says.
	let frames: FrameRequestCallback[] = [];
	const runFrame = () => {
		const due = frames;
		frames = [];
		act(() => {
			for (const callback of due) callback(performance.now());
		});
	};
	beforeEach(() => {
		frames = [];
		missedRelease.on = false;
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
			frames.push(cb);
			return frames.length;
		});
		vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
			frames[id - 1] = () => {};
		});
	});

	it("follows moves and ends at a release heard off the icon", () => {
		const { icon } = mount();
		// Pressed 10 across and 12 down the icon.
		fireEvent.mouseDown(icon, { clientX: 110, clientY: 212 });
		// The pointer far past the icon, over something else entirely.
		fireEvent.mouseMove(document.body, { clientX: 510, clientY: 412 });
		expect(moves()).toEqual([[500, 400]]);
		runFrame();
		fireEvent.mouseMove(document.body, { clientX: 610, clientY: 312 });
		fireEvent.mouseUp(document.body, { clientX: 610, clientY: 312 });
		expect(moves()).toEqual([
			[500, 400],
			[600, 300],
		]);
		expect(icon.classList).not.toContain("dragging");
		// Released: a pointer that comes back over the icon carries it no
		// further.
		fireEvent.mouseMove(icon, { clientX: 120, clientY: 220 });
		fireEvent.mouseMove(document.body, { clientX: 700, clientY: 100 });
		runFrame();
		expect(moves()).toHaveLength(2);
	});

	it("stores at most one place a frame, the latest", () => {
		const { icon } = mount();
		fireEvent.mouseDown(icon, { clientX: 110, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 120, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 130, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 140, clientY: 212 });
		// The first move shows at once; the rest of its frame wait.
		expect(moves()).toEqual([[110, 200]]);
		runFrame();
		expect(moves()).toEqual([
			[110, 200],
			[130, 200],
		]);
		// A quiet frame, then a move shows at once again.
		runFrame();
		fireEvent.mouseMove(document, { clientX: 150, clientY: 212 });
		expect(moves()).toHaveLength(3);
		expect(moves().at(-1)).toEqual([140, 200]);
		fireEvent.mouseUp(document);
	});

	it("takes a move with no button down as the release it never heard", () => {
		missedRelease.on = true;
		const { icon } = mount();
		fireEvent.mouseDown(icon, { clientX: 110, clientY: 212, buttons: 1 });
		fireEvent.mouseMove(document, { clientX: 210, clientY: 212, buttons: 1 });
		runFrame();
		fireEvent.mouseMove(document, { clientX: 310, clientY: 212, buttons: 0 });
		expect(icon.classList).not.toContain("dragging");
		expect(moves()).toEqual([
			[200, 200],
			[300, 200],
		]);
		fireEvent.mouseMove(document, { clientX: 410, clientY: 212, buttons: 0 });
		runFrame();
		expect(moves()).toHaveLength(2);
	});

	it("ends where it was when the pointer stream is lost", () => {
		const { icon } = mount();
		fireEvent.mouseDown(icon, { clientX: 110, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 210, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 220, clientY: 212 });
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(icon.classList).not.toContain("dragging");
		expect(moves()).toEqual([
			[200, 200],
			[210, 200],
		]);
		fireEvent.mouseMove(document, { clientX: 400, clientY: 212 });
		runFrame();
		expect(moves()).toHaveLength(2);
	});

	it("hears nothing once unmounted mid-drag", () => {
		const { icon, unmount } = mount();
		fireEvent.mouseDown(icon, { clientX: 110, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 210, clientY: 212 });
		fireEvent.mouseMove(document, { clientX: 220, clientY: 212 });
		unmount();
		runFrame();
		fireEvent.mouseMove(document, { clientX: 400, clientY: 212 });
		fireEvent.mouseUp(document);
		expect(moves()).toEqual([[200, 200]]);
	});
});
