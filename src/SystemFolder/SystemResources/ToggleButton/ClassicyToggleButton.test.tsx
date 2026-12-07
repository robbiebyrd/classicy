import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { ClassicyToggleButton } from "@/SystemFolder/SystemResources/ToggleButton/ClassicyToggleButton";

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn() }),
	}),
);

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({
		useSoundDispatch: () => vi.fn(),
	}),
);

vi.mock(
	"@/SystemFolder/SystemResources/Button/ClassicyButton.scss",
	() => ({}),
);

describe("ClassicyToggleButton", () => {
	it("renders a released push button", () => {
		render(<ClassicyToggleButton>Bold</ClassicyToggleButton>);
		const btn = screen.getByRole("button", { name: "Bold" });
		expect(btn).toHaveClass("classicyButton");
		expect(btn).not.toHaveClass("pressed");
		expect(btn).toHaveAttribute("aria-pressed", "false");
	});

	it("latches on the first click and releases on the second", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<ClassicyToggleButton onChangeFunc={onChange}>Bold</ClassicyToggleButton>,
		);
		const btn = screen.getByRole("button", { name: "Bold" });
		await user.click(btn);
		expect(btn).toHaveClass("pressed");
		expect(btn).toHaveAttribute("aria-pressed", "true");
		await user.click(btn);
		expect(btn).not.toHaveClass("pressed");
		expect(btn).toHaveAttribute("aria-pressed", "false");
		expect(onChange.mock.calls).toEqual([[true], [false]]);
	});

	it("still calls onClickFunc with the click", async () => {
		const user = userEvent.setup();
		const onClick = vi.fn();
		render(
			<ClassicyToggleButton onClickFunc={onClick}>Bold</ClassicyToggleButton>,
		);
		await user.click(screen.getByRole("button"));
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it("starts latched with pressed and follows the prop when it changes", () => {
		const onChange = vi.fn();
		const { rerender } = render(
			<ClassicyToggleButton pressed onChangeFunc={onChange}>
				Bold
			</ClassicyToggleButton>,
		);
		const btn = screen.getByRole("button");
		expect(btn).toHaveClass("pressed");
		expect(btn).toHaveAttribute("aria-pressed", "true");
		rerender(
			<ClassicyToggleButton pressed={false} onChangeFunc={onChange}>
				Bold
			</ClassicyToggleButton>,
		);
		expect(btn).not.toHaveClass("pressed");
		expect(btn).toHaveAttribute("aria-pressed", "false");
		// A prop change is no click: nothing is reported.
		expect(onChange).not.toHaveBeenCalled();
	});

	it("works controlled by a parent", async () => {
		const user = userEvent.setup();
		const Parent = () => {
			const [on, setOn] = useState(false);
			return (
				<>
					<ClassicyToggleButton pressed={on} onChangeFunc={setOn}>
						Bold
					</ClassicyToggleButton>
					<output>{on ? "on" : "off"}</output>
				</>
			);
		};
		render(<Parent />);
		await user.click(screen.getByRole("button"));
		expect(screen.getByRole("status")).toHaveTextContent("on");
		expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
		await user.click(screen.getByRole("button"));
		expect(screen.getByRole("status")).toHaveTextContent("off");
	});

	it("does not toggle while disabled", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<ClassicyToggleButton disabled onChangeFunc={onChange}>
				Bold
			</ClassicyToggleButton>,
		);
		const btn = screen.getByRole("button");
		expect(btn).toBeDisabled();
		await user.click(btn);
		expect(btn).toHaveAttribute("aria-pressed", "false");
		expect(onChange).not.toHaveBeenCalled();
	});

	it("passes className, style and other button props to its root", () => {
		render(
			<ClassicyToggleButton
				className="host"
				style={{ color: "red" }}
				buttonSize="small"
				title="t"
			>
				Bold
			</ClassicyToggleButton>,
		);
		const btn = screen.getByRole("button");
		expect(btn).toHaveClass("classicyButton", "classicyButtonSmall", "host");
		expect(btn).toHaveStyle({ color: "rgb(255, 0, 0)" });
		expect(btn).toHaveAttribute("title", "t");
	});

	it("toggles twice for two clicks before React commits the first", () => {
		const onChange = vi.fn();
		render(
			<ClassicyToggleButton onChangeFunc={onChange}>Bold</ClassicyToggleButton>,
		);
		const btn = screen.getByRole("button", { name: "Bold" });
		act(() => {
			btn.click();
			btn.click();
		});
		expect(onChange.mock.calls.map((c) => c[0])).toEqual([true, false]);
		expect(btn).toHaveAttribute("aria-pressed", "false");
	});
});
