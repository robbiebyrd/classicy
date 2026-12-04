import { render } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	classicyDevicePixelSnap,
	classicyWholePixelShortfall,
	useClassicyWholePixelWindow,
} from "@/SystemFolder/SystemResources/Window/useClassicyWholePixelWindow.internal";

const rect = (left: number, top: number, width: number, height: number) =>
	({
		left,
		top,
		width,
		height,
		right: left + width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => ({}),
	}) as DOMRect;

/** A window and its contents box, measured as `windowRect` and `contentsRect`. */
const Window = ({
	enabled = true,
	contentSized = [false, true] as [boolean, boolean],
	modal = true,
}) => {
	const [el, setEl] = useState<HTMLDivElement | null>(null);
	useClassicyWholePixelWindow(el, enabled, contentSized);
	return (
		<div className="desktop">
			<div ref={setEl} className="classicyWindow">
				<div
					className={
						modal ? "classicyWindowContentsModal" : "classicyWindowContents"
					}
				/>
			</div>
		</div>
	);
};

const measure = (
	windowRect: DOMRect,
	contentsRect: DOMRect,
	containerRect = rect(0, 0, 800, 600),
) => {
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
		function (this: HTMLElement) {
			if (this.classList.contains("classicyWindow")) return windowRect;
			if (this.classList.contains("desktop")) return containerRect;
			return contentsRect;
		},
	);
	vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockImplementation(
		function (this: HTMLElement) {
			return this.classList.contains("classicyWindow")
				? (this.parentElement as Element)
				: null;
		},
	);
};

afterEach(() => vi.restoreAllMocks());

describe("useClassicyWholePixelWindow", () => {
	it("measures the shortfall to the next whole CSS and device pixel", () => {
		expect(classicyWholePixelShortfall(152.53125, 1)).toBe(0.46875);
		expect(classicyWholePixelShortfall(152.53125, 2)).toBe(0.46875);
		expect(classicyWholePixelShortfall(151.75, 2)).toBe(0.25);
		// A half CSS pixel is a whole device pixel at 2x, but Firefox draws
		// the ring's bottom row a device row thin on it: the next whole one.
		expect(classicyWholePixelShortfall(151.5, 2)).toBe(0.5);
		expect(classicyWholePixelShortfall(151.4, 2)).toBeCloseTo(0.6, 9);
		expect(classicyWholePixelShortfall(129.5, 2)).toBe(0.5);
		expect(classicyWholePixelShortfall(153, 1)).toBe(0);
		expect(classicyWholePixelShortfall(153, 2)).toBe(0);
		// At 1.5x a whole CSS pixel is whole on the device every other pixel.
		expect(classicyWholePixelShortfall(151.2, 1.5)).toBeCloseTo(0.8, 9);
		expect(classicyWholePixelShortfall(152.2, 1.5)).toBeCloseTo(1.8, 9);
		// A length a layout unit past a whole pixel is not rounded up a pixel.
		expect(classicyWholePixelShortfall(153 + 1 / 4096, 1)).toBe(0);
	});

	it("rounds to the next whole CSS pixel alone at a zoom no ring can be whole at (finding 4)", () => {
		// 90% and 110%: a whole device length is ten CSS pixels apart, and a
		// one-pixel ring is 0.9 or 1.1 device rows wherever it lies.
		expect(classicyWholePixelShortfall(151, 1.1)).toBe(0);
		expect(classicyWholePixelShortfall(151, 0.9)).toBe(0);
		expect(classicyWholePixelShortfall(150.25, 1.1)).toBeCloseTo(0.75, 9);
		expect(classicyWholePixelShortfall(150.25, 0.9)).toBeCloseTo(0.75, 9);
		expect(classicyWholePixelShortfall(150.25, 0.8)).toBeCloseTo(0.75, 9);
		expect(classicyWholePixelShortfall(150.25, 1.25)).toBeCloseTo(0.75, 9);
		expect(classicyWholePixelShortfall(150.25, 1.75)).toBeCloseTo(0.75, 9);
		// Never more than a CSS pixel at any ratio.
		for (const ratio of [0.67, 0.8, 0.9, 1.1, 1.25, 1.33, 1.75, 2.2])
			for (let length = 140; length < 160; length += 0.125)
				expect(
					classicyWholePixelShortfall(length, ratio),
					`${length} at ${ratio}`,
				).toBeLessThan(1);
	});

	it("measures the shift that puts a fractional page offset on the device grid", () => {
		expect(classicyDevicePixelSnap(10.5, 1)).toBe(0.5);
		expect(classicyDevicePixelSnap(10.25, 1)).toBe(-0.25);
		expect(classicyDevicePixelSnap(10.5, 2)).toBe(0);
		expect(classicyDevicePixelSnap(10, 1)).toBe(0);
	});

	it("gives a content-sized window's contents the fraction, so the window is whole", () => {
		// The Note alert Firefox laid out 152.53 px tall: its contents get
		// the 0.47 px it lacks, and the window ends on a whole pixel.
		measure(rect(202, 274, 496, 152.53125), rect(203, 275, 494, 150.53125));
		const { container } = render(<Window />);
		const contents = container.querySelector(
			".classicyWindowContentsModal",
		) as HTMLElement;
		// More bottom padding, never a minimum (which held the window at its
		// tallest contents): the window grows by the fraction alone.
		const padding = Number.parseFloat(contents.style.paddingBottom);
		expect(padding).toBe(0.46875);
		expect(152.53125 + padding).toBe(153);
		expect(contents.style.minHeight).toBe("");
		expect(contents.style.paddingRight).toBe("");
	});

	it("leaves a window whose height is its own, or a package that does not ask, alone", () => {
		measure(rect(202, 274, 496, 152.53125), rect(203, 275, 494, 150.53125));
		const fixed = render(<Window contentSized={[false, false]} />);
		expect(
			(
				fixed.container.querySelector(
					".classicyWindowContentsModal",
				) as HTMLElement
			).style.paddingBottom,
		).toBe("");
		fixed.unmount();
		const exact = render(<Window enabled={false} />);
		expect(
			(
				exact.container.querySelector(
					".classicyWindowContentsModal",
				) as HTMLElement
			).style.paddingBottom,
		).toBe("");
	});

	it("drops an axis's minimum once the window takes a size of its own (a resize or zoom)", () => {
		// The HyperCard Script window, [440, 0]: its height content sized,
		// then a grow-box drag gives it a height, and its contents must shrink.
		measure(rect(202, 274, 440, 471.5), rect(203, 275, 438, 446.5));
		const Resized = ({ sized }: { sized: [boolean, boolean] }) => (
			<Window contentSized={sized} modal={false} />
		);
		const view = render(<Resized sized={[false, true]} />);
		const contents = () =>
			view.container.querySelector(".classicyWindowContents") as HTMLElement;
		expect(contents().style.paddingBottom).toBe("0.5px");
		view.rerender(<Resized sized={[false, false]} />);
		expect(contents().style.paddingBottom).toBe("");
		// Likewise a width the window no longer takes from its contents.
		measure(rect(202, 274, 130.5, 300), rect(203, 275, 128.5, 280));
		view.rerender(<Resized sized={[true, false]} />);
		expect(contents().style.paddingRight).toBe("0.5px");
		view.rerender(<Resized sized={[false, false]} />);
		expect(contents().style.paddingRight).toBe("");
	});

	it("shifts a window under a container at a half-pixel page offset onto whole pixels", () => {
		// A host centering the desktop puts it at 10.5, 7.5.
		measure(
			rect(90.5, 67.5, 450, 306),
			rect(95.5, 88.5, 440, 270),
			rect(10.5, 7.5, 900, 700),
		);
		const { container } = render(<Window contentSized={[false, false]} />);
		const win = container.querySelector(".classicyWindow") as HTMLElement;
		expect(win.style.getPropertyValue("--classicy-window-snap-x")).toBe(
			"0.5px",
		);
		expect(win.style.getPropertyValue("--classicy-window-snap-y")).toBe(
			"0.5px",
		);
		// Under a package that does not ask, no shift.
		const other = render(
			<Window enabled={false} contentSized={[false, false]} />,
		);
		const plain = other.container.querySelector(
			".classicyWindow",
		) as HTMLElement;
		expect(plain.style.getPropertyValue("--classicy-window-snap-x")).toBe("");
	});
	it("lets a content-sized window shrink and grow with its contents (the Appearance Manager's tabs)", () => {
		// A small layout model: the contents are their natural height, at
		// least any inline min-height, plus any inline bottom padding, and
		// the window two pixels more; the window's ResizeObserver fires only
		// when the window's own height changes, as a browser's does. A
		// minimum held the window at its tallest tab, since a shorter tab
		// left the window's box unchanged and nothing re-fitted it.
		let natural = 393.1875;
		const observers = new Set<() => void>();
		class FakeResizeObserver {
			cb: () => void;
			constructor(cb: () => void) {
				this.cb = cb;
			}
			observe() {
				observers.add(this.cb);
			}
			disconnect() {
				observers.delete(this.cb);
			}
		}
		vi.stubGlobal("ResizeObserver", FakeResizeObserver);
		let contentsEl: HTMLElement | null = null;
		const windowHeight = () => {
			const style = contentsEl?.style;
			const min = Number.parseFloat(style?.minHeight ?? "") || 0;
			const pad = Number.parseFloat(style?.paddingBottom ?? "") || 0;
			return Math.max(natural, min) + pad + 2;
		};
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
			function (this: HTMLElement) {
				if (this.classList.contains("classicyWindow")) {
					contentsEl = this.firstElementChild as HTMLElement;
					return rect(300, 50, 480, windowHeight());
				}
				if (this.classList.contains("desktop")) return rect(0, 0, 1100, 760);
				return rect(301, 51, 478, windowHeight() - 2);
			},
		);
		const { container } = render(<Window modal={false} />);
		const win = container.querySelector(".classicyWindow") as HTMLElement;
		contentsEl = win.firstElementChild as HTMLElement;
		// The browser re-lays out: the observers hear a window height change.
		let drawn = windowHeight();
		const relayout = () => {
			for (let i = 0; i < 4; i++) {
				const now = windowHeight();
				if (now === drawn) return;
				drawn = now;
				for (const cb of [...observers]) cb();
			}
		};
		relayout();
		expect(windowHeight()).toBe(396);
		// A shorter tab: the window shrinks to it, on a whole pixel.
		natural = 121.1875;
		relayout();
		expect(windowHeight()).toBe(124);
		// A taller one again: it grows.
		natural = 328.25;
		relayout();
		expect(windowHeight()).toBe(331);
		vi.unstubAllGlobals();
	});
});
