// A pop-up menu's item can be dimmed (HIG7 p.83: an unavailable item in a
// pop-up menu is dimmed): Mac OS 8.1's Find File dims "in the Finder
// selection" while the Finder has no folder or disk selected, and "on
// mounted servers" with none mounted (Infinite Mac). A dimmed item is shown
// but never highlighted or chosen, by the pointer or the keyboard.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";

const OPTIONS = [
	{ value: "all", label: "on all disks" },
	{ value: "local", label: "on local disks" },
	{ value: "desktop", label: "on the desktop", dividerBefore: true },
	{ value: "selection", label: "in the Finder selection", disabled: true },
	{ value: "disk", label: "on the disk", dividerBefore: true },
];

const setup = (selected = "desktop") => {
	const onChange = vi.fn();
	render(
		<div id="classicyDesktop">
			<ClassicyPopUpMenu
				id="where"
				selected={selected}
				onChangeFunc={(e) => onChange(e.target.value)}
				options={OPTIONS}
			/>
		</div>,
	);
	const button = document.getElementById("where") as HTMLElement;
	const open = () => fireEvent.click(button);
	const item = (label: string) =>
		within(screen.getByRole("listbox"))
			.getByText(label)
			.closest('[role="option"]') as HTMLElement;
	const highlighted = () =>
		screen
			.getByRole("listbox")
			.querySelector(".classicyPopUpMenuListItemHighlight")?.textContent;
	return { onChange, button, open, item, highlighted };
};

describe("ClassicyPopUpMenu dimmed items", () => {
	it("draws a dimmed item, marked disabled", () => {
		const { open, item } = setup();
		open();
		const dimmed = item("in the Finder selection");
		expect(dimmed.getAttribute("aria-disabled")).toBe("true");
		expect(dimmed.classList.contains("disabled")).toBe(true);
		expect(item("on the desktop").hasAttribute("aria-disabled")).toBe(false);
		expect(item("on the desktop").classList.contains("disabled")).toBe(false);
	});

	it("never chooses it: a click closes the menu with no change", () => {
		const { open, item, onChange } = setup();
		open();
		fireEvent.mouseEnter(item("in the Finder selection"));
		fireEvent.click(item("in the Finder selection"));
		expect(onChange).not.toHaveBeenCalled();
		expect(screen.queryByRole("listbox")).toBeNull();
	});

	it("never highlights it under the pointer", () => {
		const { open, item, highlighted } = setup();
		open();
		fireEvent.mouseEnter(item("in the Finder selection"));
		expect(highlighted()).toBeUndefined();
		fireEvent.mouseEnter(item("on the disk"));
		expect(highlighted()).toBe("on the disk");
	});

	it("goes on from nothing highlighted as it always did: Down and Up to the first item", () => {
		const { open, item, button, highlighted } = setup();
		open();
		fireEvent.mouseEnter(item("in the Finder selection"));
		fireEvent.keyDown(button, { key: "ArrowUp" });
		expect(highlighted()).toBe("on all disks");
		fireEvent.mouseEnter(item("in the Finder selection"));
		fireEvent.keyDown(button, { key: "ArrowDown" });
		expect(highlighted()).toBe("on all disks");
	});

	it("passes it by with the arrow keys, Home and End", () => {
		const { open, button, highlighted, onChange } = setup();
		open();
		expect(highlighted()).toBe("on the desktop");
		fireEvent.keyDown(button, { key: "ArrowDown" });
		expect(highlighted()).toBe("on the disk");
		fireEvent.keyDown(button, { key: "ArrowUp" });
		expect(highlighted()).toBe("on the desktop");
		fireEvent.keyDown(button, { key: "End" });
		expect(highlighted()).toBe("on the disk");
		fireEvent.keyDown(button, { key: "Home" });
		expect(highlighted()).toBe("on all disks");
		fireEvent.keyDown(button, { key: "Enter" });
		expect(onChange).toHaveBeenCalledWith("all");
	});

	it("skips it when typing a name", () => {
		const { open, button, highlighted } = setup();
		open();
		fireEvent.keyDown(button, { key: "i" });
		expect(highlighted()).toBe("on the desktop");
	});

	it("shows a dimmed current choice on the button, and opens on the first item that can be chosen", () => {
		const { open, button, highlighted } = setup("selection");
		expect(button.textContent).toContain("in the Finder selection");
		open();
		expect(highlighted()).toBe("on all disks");
	});
});
