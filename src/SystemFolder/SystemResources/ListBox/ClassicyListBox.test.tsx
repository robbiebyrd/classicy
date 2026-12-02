import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import {
	act,
	fireEvent,
	render,
	screen,
	userEvent,
} from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyListBox } from "@/SystemFolder/SystemResources/ListBox/ClassicyListBox";

vi.mock(
	"@/SystemFolder/SystemResources/ListBox/ClassicyListBox.scss",
	() => ({}),
);
vi.mock(
	"@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel.scss",
	() => ({}),
);

const options = [
	{ value: "a", label: "Alpha" },
	{ value: "b", label: "Beta" },
	{ value: "c", label: "Gamma" },
	{ value: "d", label: "Delta" },
];

describe("ClassicyListBox", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders an ARIA listbox with one option per entry", () => {
		render(<ClassicyListBox id="lb" options={options} />);
		const listbox = screen.getByRole("listbox");
		expect(listbox).toHaveAttribute("id", "lb");
		expect(screen.getAllByRole("option")).toHaveLength(4);
		expect(listbox).not.toHaveAttribute("aria-multiselectable");
	});

	it("marks multi mode as aria-multiselectable", () => {
		render(<ClassicyListBox id="lb" options={options} selectionMode="multi" />);
		expect(screen.getByRole("listbox")).toHaveAttribute(
			"aria-multiselectable",
			"true",
		);
	});

	it("single mode: a click replaces the selection", () => {
		const onChange = vi.fn();
		render(
			<ClassicyListBox id="lb" options={options} onChangeFunc={onChange} />,
		);
		fireEvent.click(screen.getByRole("option", { name: "Beta" }));
		expect(onChange).toHaveBeenLastCalledWith(["b"]);
		fireEvent.click(screen.getByRole("option", { name: "Gamma" }));
		expect(onChange).toHaveBeenLastCalledWith(["c"]);
		expect(screen.getByRole("option", { name: "Gamma" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(screen.getByRole("option", { name: "Beta" })).toHaveAttribute(
			"aria-selected",
			"false",
		);
	});

	it("multi mode: ⌘/Ctrl-click toggles membership", () => {
		const onChange = vi.fn();
		render(
			<ClassicyListBox
				id="lb"
				options={options}
				selectionMode="multi"
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
		fireEvent.click(screen.getByRole("option", { name: "Gamma" }), {
			metaKey: true,
		});
		expect(onChange).toHaveBeenLastCalledWith(["a", "c"]);
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }), {
			ctrlKey: true,
		});
		expect(onChange).toHaveBeenLastCalledWith(["c"]);
	});

	it("multi mode: Shift-click extends a range from the last plain selection", () => {
		const onChange = vi.fn();
		render(
			<ClassicyListBox
				id="lb"
				options={options}
				selectionMode="multi"
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.click(screen.getByRole("option", { name: "Beta" }));
		fireEvent.click(screen.getByRole("option", { name: "Delta" }), {
			shiftKey: true,
		});
		expect(onChange).toHaveBeenLastCalledWith(["b", "c", "d"]);
		// The anchor survives, so the range can pivot the other way.
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }), {
			shiftKey: true,
		});
		expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
	});

	it("selection follows arrow-key navigation", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<ClassicyListBox id="lb" options={options} onChangeFunc={onChange} />,
		);
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
		await user.keyboard("{ArrowDown}");
		expect(onChange).toHaveBeenLastCalledWith(["b"]);
	});

	// Mac OS 8.1's lists have no keyboard position apart from their
	// selection: with nothing selected, Down Arrow selects the first row and
	// Up Arrow nothing, wherever the focus rests (the finder fix round's
	// findings 9 and 32).
	it("with nothing selected, Down selects the first row and Up nothing", () => {
		const onChange = vi.fn();
		render(
			<ClassicyListBox
				id="lb"
				options={options}
				selected={[]}
				onChangeFunc={onChange}
			/>,
		);
		const first = screen.getAllByRole("option")[0];
		act(() => first.focus());
		fireEvent.keyDown(first, { key: "ArrowUp" });
		expect(onChange).not.toHaveBeenCalled();
		fireEvent.keyDown(first, { key: "ArrowDown" });
		expect(onChange).toHaveBeenLastCalledWith([options[0].value]);
	});

	// finder-fix2 finding 12 (E8): the first row Down selects is the first
	// one that can be chosen; a dimmed row never is.
	it("with nothing selected, Down skips a dimmed first row", () => {
		const onChange = vi.fn();
		render(
			<ClassicyListBox
				id="lb"
				options={[{ ...options[0], disabled: true }, ...options.slice(1)]}
				selected={[]}
				onChangeFunc={onChange}
			/>,
		);
		const row = screen.getAllByRole("option")[1];
		act(() => row.focus());
		fireEvent.keyDown(row, { key: "ArrowDown" });
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenLastCalledWith([options[1].value]);
	});

	it("multi mode: Shift-arrows extend the range", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<ClassicyListBox
				id="lb"
				options={options}
				selectionMode="multi"
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.click(screen.getByRole("option", { name: "Beta" }));
		await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
		expect(onChange).toHaveBeenLastCalledWith(["b", "c", "d"]);
	});

	it("type-select jumps to and selects the matching option", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<ClassicyListBox id="lb" options={options} onChangeFunc={onChange} />,
		);
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
		await user.keyboard("g");
		expect(onChange).toHaveBeenLastCalledWith(["c"]);
	});

	it("disabled options are skipped by selection and range fills", () => {
		const onChange = vi.fn();
		const withDisabled = [
			{ value: "a", label: "Alpha" },
			{ value: "b", label: "Beta", disabled: true },
			{ value: "c", label: "Gamma" },
		];
		render(
			<ClassicyListBox
				id="lb"
				options={withDisabled}
				selectionMode="multi"
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.click(screen.getByRole("option", { name: "Beta" }));
		expect(onChange).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
		fireEvent.click(screen.getByRole("option", { name: "Gamma" }), {
			shiftKey: true,
		});
		expect(onChange).toHaveBeenLastCalledWith(["a", "c"]);
	});

	it("double-click and Enter activate an option", async () => {
		const user = userEvent.setup();
		const onActivate = vi.fn();
		render(
			<ClassicyListBox id="lb" options={options} onActivateFunc={onActivate} />,
		);
		fireEvent.doubleClick(screen.getByRole("option", { name: "Beta" }));
		expect(onActivate).toHaveBeenLastCalledWith("b");
		fireEvent.click(screen.getByRole("option", { name: "Gamma" }));
		await user.keyboard("{Enter}");
		expect(onActivate).toHaveBeenLastCalledWith("c");
	});

	it("honors a controlled selected prop", () => {
		render(<ClassicyListBox id="lb" options={options} selected={["a", "d"]} />);
		expect(screen.getByRole("option", { name: "Alpha" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(screen.getByRole("option", { name: "Delta" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(screen.getByRole("option", { name: "Beta" })).toHaveAttribute(
			"aria-selected",
			"false",
		);
	});

	it("is inert when disabled", () => {
		const onChange = vi.fn();
		render(
			<ClassicyListBox
				id="lb"
				options={options}
				disabled
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
		expect(onChange).not.toHaveBeenCalled();
		expect(screen.getByRole("listbox")).toHaveAttribute(
			"aria-disabled",
			"true",
		);
	});

	it("sets the visible-rows CSS variable", () => {
		render(<ClassicyListBox id="lb" options={options} visibleRows={5} />);
		expect(
			screen
				.getByRole("listbox")
				.style.getPropertyValue("--classicy-listbox-visible-rows"),
		).toBe("5");
	});

	it("renders a tied ClassicyControlLabel", () => {
		render(<ClassicyListBox id="lb" options={options} label="Fruits" />);
		const label = screen.getByText("Fruits");
		expect(label.closest("label")).toHaveAttribute("for", "lb");
	});
});

// jsdom lays nothing out, so every list here fits.
describe("ClassicyListBox scroll bar while its rows fit", () => {
	afterEach(() => resetClassicyAppearancePackagesForTests());

	const bars = (container: HTMLElement) =>
		container.querySelectorAll<HTMLElement>('[data-classicy-part="scrollbar"]');

	it("draws none under a package that declares neither", () => {
		const { container } = render(<ClassicyListBox id="lb" options={options} />);
		expect(bars(container)).toHaveLength(0);
	});

	it("keeps its vertical bar, fits, under a package that keeps the bars (Standard File's list)", () => {
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage({
			id: "test-fits-bars",
			name: "Fits Bars",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-fits-bars-default",
				package: "test-fits-bars",
			},
			layout: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				scrollBar: { fitsBars: "shown" },
			},
		});
		const { container } = render(<ClassicyListBox id="lb" options={options} />);
		const drawn = bars(container);
		expect(drawn).toHaveLength(1);
		expect(drawn[0].classList.contains("classicyScrollBarVertical")).toBe(true);
		expect(drawn[0].classList.contains("fits")).toBe(true);
	});

	const registerWithScrollBar = (
		scrollBar: NonNullable<typeof CLASSICY_DEFAULT_APPEARANCE_LAYOUT.scrollBar>,
	) => {
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage({
			id: "test-list-bars",
			name: "List Bars",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-list-bars-default",
				package: "test-list-bars",
			},
			layout: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT, scrollBar },
		});
	};

	// Mac OS 8.1's List Manager lists keep a dimmed bar while their rows fit
	// (Easy Open's, Standard File's, the Chooser's, Find File's path pane),
	// though its document windows draw none: Platinum declares a list's bars
	// alone (the finder fix round's finding 11).
	it("keeps its vertical bar, fits, under a package that keeps a list's bars only", () => {
		registerWithScrollBar({ listFitsBars: "shown" });
		const { container } = render(<ClassicyListBox id="lb" options={options} />);
		const drawn = bars(container);
		expect(drawn).toHaveLength(1);
		expect(drawn[0].classList.contains("fits")).toBe(true);
	});

	it("draws none when a package keeps the windows' bars but not a list's", () => {
		registerWithScrollBar({ fitsBars: "shown", listFitsBars: "hidden" });
		const { container } = render(<ClassicyListBox id="lb" options={options} />);
		expect(bars(container)).toHaveLength(0);
	});
});
