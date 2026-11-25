import { render } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	classicyDevicePixelSnap,
	classicyWholeDevicePixelShortfall,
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
	it("measures the shortfall to the next whole device pixel", () => {
		expect(classicyWholeDevicePixelShortfall(152.53125, 1)).toBe(0.46875);
		expect(classicyWholeDevicePixelShortfall(152.53125, 2)).toBe(0.46875);
		expect(classicyWholeDevicePixelShortfall(151.75, 2)).toBe(0.25);
		expect(classicyWholeDevicePixelShortfall(151.5, 2)).toBe(0);
		expect(classicyWholeDevicePixelShortfall(153, 1)).toBe(0);
		// A length a layout unit past a whole pixel is not rounded up a pixel.
		expect(classicyWholeDevicePixelShortfall(153 + 1 / 4096, 1)).toBe(0);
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
		const minHeight = Number.parseFloat(contents.style.minHeight);
		expect(minHeight).toBe(151);
		expect(152.53125 + (minHeight - 150.53125)).toBe(153);
		expect(contents.style.minWidth).toBe("");
	});

	it("leaves a window whose height is its own, or a package that does not ask, alone", () => {
		measure(rect(202, 274, 496, 152.53125), rect(203, 275, 494, 150.53125));
		const fixed = render(<Window contentSized={[false, false]} />);
		expect(
			(
				fixed.container.querySelector(
					".classicyWindowContentsModal",
				) as HTMLElement
			).style.minHeight,
		).toBe("");
		fixed.unmount();
		const exact = render(<Window enabled={false} />);
		expect(
			(
				exact.container.querySelector(
					".classicyWindowContentsModal",
				) as HTMLElement
			).style.minHeight,
		).toBe("");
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
});
