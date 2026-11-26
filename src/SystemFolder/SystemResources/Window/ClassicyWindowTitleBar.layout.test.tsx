import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassicyWindowTitleBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar";

afterEach(() => vi.restoreAllMocks());

describe("ClassicyWindowTitleBar's title layout", () => {
	const title = (container: HTMLElement) =>
		container.querySelector(".classicyWindowTitle") as HTMLElement;

	it("tells the bands how many more boxes stand on one side (8.1 centers the title on the window)", () => {
		const noop = () => {};
		const doc = render(
			<ClassicyWindowTitleBar
				title="Macintosh HD"
				onClose={noop}
				onZoom={noop}
				onCollapse={noop}
			/>,
		);
		expect(
			title(doc.container).style.getPropertyValue("--classicy-title-bar-lead"),
		).toBe("1");
		expect(
			title(doc.container).style.getPropertyValue("--classicy-title-bar-trail"),
		).toBe("0");
		doc.unmount();
		const closeOnly = render(
			<ClassicyWindowTitleBar title="Dialog" onClose={noop} />,
		);
		expect(
			title(closeOnly.container).style.getPropertyValue(
				"--classicy-title-bar-trail",
			),
		).toBe("1");
		closeOnly.unmount();
		const modal = render(
			<ClassicyWindowTitleBar
				title="Dialog"
				modal
				onZoom={noop}
				onCollapse={noop}
			/>,
		);
		// A modal bar draws no zoom box.
		expect(
			title(modal.container).style.getPropertyValue(
				"--classicy-title-bar-lead",
			),
		).toBe("1");
	});

	it("condenses a title too wide for its box (Mac OS 8.5, TN1142)", () => {
		vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(120);
		vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(80);
		const { container } = render(
			<ClassicyWindowTitleBar title="Applications" />,
		);
		expect(
			container
				.querySelector(".classicyWindowTitleText")
				?.classList.contains("classicyWindowTitleCondensed"),
		).toBe(true);
	});

	it("leaves a title that fits as it is", () => {
		vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(80);
		vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(80);
		const { container } = render(
			<ClassicyWindowTitleBar title="Applications" />,
		);
		expect(
			container
				.querySelector(".classicyWindowTitleText")
				?.classList.contains("classicyWindowTitleCondensed"),
		).toBe(false);
	});

	it("shifts the title, and the proxy icon with it, onto the device-pixel grid", () => {
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
			left: 247.5,
			top: 64,
			width: 116,
			height: 18,
			right: 363.5,
			bottom: 82,
			x: 247.5,
			y: 64,
			toJSON: () => ({}),
		} as DOMRect);
		const { container } = render(
			<ClassicyWindowTitleBar title="Untitled" icon="item.png" />,
		);
		const text = container.querySelector(
			".classicyWindowTitleText",
		) as HTMLElement;
		// On the title area both read: at half a pixel Chromium and Firefox
		// drew the icon a pixel apart (re-review finding 7).
		const area = text.parentElement as HTMLElement;
		expect(area.style.getPropertyValue("--classicy-title-snap")).toBe("0.5px");
		expect(area.contains(container.querySelector(".classicyWindowIcon"))).toBe(
			true,
		);
	});

	it("draws no proxy icon without an icon, and marks a volume's", () => {
		const bare = render(<ClassicyWindowTitleBar title="untitled" />);
		expect(bare.container.querySelector(".classicyWindowIcon")).toBeNull();
		bare.unmount();
		const disk = render(
			<ClassicyWindowTitleBar
				title="Macintosh HD"
				icon="/disk.png"
				iconVolume
			/>,
		);
		expect(
			disk.container.querySelector(
				".classicyWindowIcon.classicyWindowIconVolume",
			),
		).not.toBeNull();
	});
});
