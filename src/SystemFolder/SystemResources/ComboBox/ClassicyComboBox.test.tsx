import type { CSSProperties } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@/__tests__/test-utils";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import { ClassicyContextualMenuProvider } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn() }),
	}),
);
vi.mock(
	"@/SystemFolder/SystemResources/ComboBox/ClassicyComboBox.scss",
	() => ({}),
);
vi.mock(
	"@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu.scss",
	() => ({}),
);
vi.mock("@/SystemFolder/SystemResources/Input/ClassicyInput.scss", () => ({}));
vi.mock(
	"@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel.scss",
	() => ({}),
);

import { ClassicyComboBox } from "@/SystemFolder/SystemResources/ComboBox/ClassicyComboBox";

const options = [
	{ value: "lemon", label: "Lemon" },
	{ value: "lime", label: "Lime" },
	{ value: "peach", label: "Peach" },
	{ value: "plum", label: "Plum" },
];

describe("ClassicyComboBox", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders an ARIA combobox input", () => {
		render(<ClassicyComboBox id="fruit" options={options} />);
		const input = screen.getByRole("combobox");
		expect(input.tagName).toBe("INPUT");
		expect(input).toHaveAttribute("aria-autocomplete", "list");
		expect(input).toHaveAttribute("aria-expanded", "false");
	});

	// The root's `open` state follows the list, for a package that draws the
	// drop-down button pressed while the list is shown (Windows 98) without
	// `:has()`, which the browser floor lacks.
	it("marks its root open while the list is shown", async () => {
		const user = userEvent.setup();
		const { container } = render(
			<ClassicyComboBox id="fruit" options={options} />,
		);
		const root = container.querySelector(".classicyComboBox") as HTMLElement;
		expect(root.classList.contains("open")).toBe(false);
		await user.type(screen.getByRole("combobox"), "l");
		expect(screen.getByRole("combobox")).toHaveAttribute(
			"aria-expanded",
			"true",
		);
		expect(root.classList.contains("open")).toBe(true);
		await user.keyboard("{Escape}");
		expect(root.classList.contains("open")).toBe(false);
	});

	it("typing opens the list and filters by startsWith", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} />);
		await user.type(screen.getByRole("combobox"), "l");
		const listbox = screen.getByRole("listbox");
		const items = within(listbox).getAllByRole("option");
		expect(items.map((i) => i.textContent)).toEqual(["Lemon", "Lime"]);
	});

	it("filter=contains matches inside labels", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} filter="contains" />);
		await user.type(screen.getByRole("combobox"), "um");
		const items = within(screen.getByRole("listbox")).getAllByRole("option");
		expect(items.map((i) => i.textContent)).toEqual(["Plum"]);
	});

	it("ArrowDown + Enter commits the highlighted suggestion", async () => {
		const user = userEvent.setup();
		const onSelect = vi.fn();
		render(
			<ClassicyComboBox id="fruit" options={options} onSelectFunc={onSelect} />,
		);
		const input = screen.getByRole("combobox");
		await user.type(input, "l");
		await user.keyboard("{ArrowDown}{Enter}");
		expect(onSelect).toHaveBeenCalledWith("lime", options[1]);
		expect(input).toHaveValue("Lime");
		expect(screen.queryByRole("listbox")).toBeNull();
	});

	it("clicking a suggestion commits it", async () => {
		const user = userEvent.setup();
		const onSelect = vi.fn();
		render(
			<ClassicyComboBox id="fruit" options={options} onSelectFunc={onSelect} />,
		);
		await user.type(screen.getByRole("combobox"), "pe");
		await user.click(
			within(screen.getByRole("listbox")).getByRole("option", {
				name: "Peach",
			}),
		);
		expect(onSelect).toHaveBeenCalledWith("peach", options[2]);
		expect(screen.getByRole("combobox")).toHaveValue("Peach");
	});

	it("Escape dismisses the list", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} />);
		await user.type(screen.getByRole("combobox"), "l");
		expect(screen.getByRole("listbox")).toBeInTheDocument();
		await user.keyboard("{Escape}");
		expect(screen.queryByRole("listbox")).toBeNull();
	});

	// H-R26: the open list's height cap is the theme's
	// --menu-pop-up-max-height, read from the control when the list opens.
	it.each([
		200, 400,
	])("caps the open list at a --menu-pop-up-max-height of %ipx from an ancestor", async (cap) => {
		const scroll = vi
			.spyOn(HTMLElement.prototype, "scrollHeight", "get")
			.mockReturnValue(1000);
		const user = userEvent.setup();
		render(
			<div style={{ "--menu-pop-up-max-height": `${cap}px` } as CSSProperties}>
				<ClassicyComboBox id="fruit" options={options} />
			</div>,
		);
		await user.click(screen.getByRole("button", { name: "Show options" }));
		expect(screen.getByRole("listbox").style.maxHeight).toBe(`${cap}px`);
		scroll.mockRestore();
	});

	it("the arrow button shows the full list regardless of the text", async () => {
		const user = userEvent.setup();
		render(
			<ClassicyComboBox id="fruit" options={options} prefillValue="Lem" />,
		);
		await user.click(screen.getByRole("button", { name: "Show options" }));
		expect(
			within(screen.getByRole("listbox")).getAllByRole("option"),
		).toHaveLength(4);
	});

	// The list keeps its highlighted row in view with the element's own
	// scroll into view, the one call besides the pop-up menu's that the core
	// keeps (`ClassicyScrollIntoView.internal.ts`): the list is a
	// fixed-position portal inside the desktop's bounds and the viewport.
	// Round 3, round 2's finding 5: nothing pinned this call.
	it("keeps the highlighted suggestion scrolled into view, nearest", async () => {
		const user = userEvent.setup();
		const scrollIntoView = vi.fn();
		// jsdom has no scrollIntoView: define it rather than spy.
		Object.defineProperty(Element.prototype, "scrollIntoView", {
			value: scrollIntoView,
			configurable: true,
			writable: true,
		});
		try {
			render(<ClassicyComboBox id="fruit" options={options} />);
			await user.click(screen.getByRole("button", { name: "Show options" }));
			scrollIntoView.mockClear();
			await user.keyboard("{ArrowDown}{ArrowDown}");
			const active = screen
				.getByRole("combobox")
				.getAttribute("aria-activedescendant");
			const highlighted = active ? document.getElementById(active) : null;
			expect(highlighted).not.toBeNull();
			expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
			expect(scrollIntoView.mock.contexts.at(-1)).toBe(highlighted);
		} finally {
			delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
		}
	});

	it("freeText (default) keeps arbitrary text on dismiss", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} />);
		const input = screen.getByRole("combobox");
		await user.type(input, "zzz");
		fireEvent.mouseDown(document.body);
		expect(input).toHaveValue("zzz");
	});

	it("freeText=false reverts unmatched text to the last committed selection", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} freeText={false} />);
		const input = screen.getByRole("combobox");
		// Commit "Lime" first…
		await user.type(input, "li");
		await user.keyboard("{ArrowDown}{Enter}");
		expect(input).toHaveValue("Lime");
		// …then type junk and dismiss: the combo snaps back.
		await user.clear(input);
		await user.type(input, "zzz");
		fireEvent.mouseDown(document.body);
		expect(input).toHaveValue("Lime");
	});

	it("freeText=false normalizes an exact (case-insensitive) label match", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} freeText={false} />);
		const input = screen.getByRole("combobox");
		await user.type(input, "peach");
		fireEvent.mouseDown(document.body);
		expect(input).toHaveValue("Peach");
	});

	it("shows a No matches row when the filter comes up empty", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} />);
		await user.type(screen.getByRole("combobox"), "zzz");
		const listbox = screen.getByRole("listbox");
		expect(within(listbox).queryAllByRole("option")).toHaveLength(0);
		expect(within(listbox).getByText("No matches")).toBeInTheDocument();
	});

	it("is inert when disabled", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={options} disabled />);
		const input = screen.getByRole("combobox");
		expect(input).toBeDisabled();
		await user.click(screen.getByRole("button", { name: "Show options" }));
		expect(screen.queryByRole("listbox")).toBeNull();
	});
});

describe("ClassicyComboBox — grouped options", () => {
	const grouped = [
		{ value: "none", label: "None" },
		{
			groupLabel: "Citrus",
			options: [
				{ value: "lemon", label: "Lemon" },
				{ value: "lime", label: "Lime" },
			],
		},
		{
			groupLabel: "Stone",
			options: [{ value: "peach", label: "Peach" }],
		},
	];

	it("renders group headers as presentation rows via the arrow button", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={grouped} />);
		await user.click(screen.getByRole("button", { name: "Show options" }));
		const listbox = screen.getByRole("listbox");
		expect(within(listbox).getAllByRole("option")).toHaveLength(4);
		expect(within(listbox).getByText("Citrus")).toHaveAttribute(
			"role",
			"presentation",
		);
	});

	it("filtering keeps only groups with matching members, headers included", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={grouped} />);
		await user.type(screen.getByRole("combobox"), "l");
		const listbox = screen.getByRole("listbox");
		const items = within(listbox).getAllByRole("option");
		expect(items.map((i) => i.textContent)).toEqual(["Lemon", "Lime"]);
		expect(within(listbox).getByText("Citrus")).toBeInTheDocument();
		expect(within(listbox).queryByText("Stone")).toBeNull();
	});

	it("commits a grouped suggestion by keyboard, skipping headers", async () => {
		const user = userEvent.setup();
		const onSelect = vi.fn();
		render(
			<ClassicyComboBox id="fruit" options={grouped} onSelectFunc={onSelect} />,
		);
		const input = screen.getByRole("combobox");
		await user.type(input, "l");
		await user.keyboard("{ArrowDown}{Enter}");
		expect(onSelect).toHaveBeenCalledWith(
			"lime",
			expect.objectContaining({ value: "lime" }),
		);
		expect(input).toHaveValue("Lime");
	});

	it("freeText=false settles against grouped members too", async () => {
		const user = userEvent.setup();
		render(<ClassicyComboBox id="fruit" options={grouped} freeText={false} />);
		const input = screen.getByRole("combobox");
		await user.type(input, "peach");
		fireEvent.mouseDown(document.body);
		expect(input).toHaveValue("Peach");
	});
});

// The remaining chapters' audit's 5.29 (WIG Ch.5 "Command Method", p.59):
// the combo box's field shows its own Edit menu under Windows' text keys.
describe("ClassicyComboBox's field under textField.contextMenu", () => {
	let restore: (() => void) | undefined;
	afterEach(() => {
		restore?.();
		restore = undefined;
	});
	const renderBox = () =>
		render(
			<ClassicyContextualMenuProvider>
				<ClassicyComboBox id="fruit" options={options} />
			</ClassicyContextualMenuProvider>,
		);

	it("shows the field's own Edit menu, and leaves its list closed", () => {
		restore = activateTestWindowsKeysPackage({
			textField: { contextMenu: "edit" },
		});
		renderBox();
		const field = screen.getByRole("combobox");
		expect(fireEvent.contextMenu(field, { clientX: 5, clientY: 5 })).toBe(
			false,
		);
		expect(document.activeElement).toBe(field);
		expect(document.getElementById("classicy-text-field-paste")).not.toBeNull();
		expect(screen.queryByRole("listbox")).toBeNull();
	});

	it("shows none by default", () => {
		renderBox();
		const field = screen.getByRole("combobox");
		expect(fireEvent.contextMenu(field, { clientX: 5, clientY: 5 })).toBe(true);
		expect(document.getElementById("classicy-text-field-paste")).toBeNull();
	});
});
