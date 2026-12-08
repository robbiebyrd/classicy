import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import {
	ClassicyButtonBar,
	type ClassicyButtonBarOption,
} from "@/SystemFolder/SystemResources/ButtonBar/ClassicyButtonBar";

const OPTIONS: ClassicyButtonBarOption[] = [
	{ value: "http:", label: "HTTP" },
	{ value: "https:", label: "HTTPS" },
	{ value: "ws:", label: "WS" },
	{ value: "wss:", label: "WSS" },
];

const Bar = ({
	initial = "wss:",
	options = OPTIONS,
	onChange,
	disabled,
}: {
	initial?: string;
	options?: ClassicyButtonBarOption[];
	onChange?: (v: string) => void;
	disabled?: boolean;
}) => {
	const [value, setValue] = useState(initial);
	return (
		<ClassicyButtonBar
			label="Protocol"
			options={options}
			value={value}
			disabled={disabled}
			onChangeFunc={(v) => {
				setValue(v);
				onChange?.(v);
			}}
		/>
	);
};

const radio = (name: string) => screen.getByRole("radio", { name });
const checked = () =>
	screen
		.getAllByRole("radio")
		.filter((r) => r.getAttribute("aria-checked") === "true")
		.map((r) => r.textContent);

describe("ClassicyButtonBar", () => {
	it("is a labelled radio group with the chosen button pressed", () => {
		render(<Bar />);
		expect(screen.getByRole("radiogroup", { name: "Protocol" })).toBeTruthy();
		expect(checked()).toEqual(["WSS"]);
	});

	it("chooses one button at a time on click", async () => {
		const onChange = vi.fn();
		render(<Bar onChange={onChange} />);
		await userEvent.click(radio("HTTP"));
		expect(checked()).toEqual(["HTTP"]);
		await userEvent.click(radio("HTTPS"));
		expect(checked()).toEqual(["HTTPS"]);
		expect(onChange.mock.calls.map((c) => c[0])).toEqual(["http:", "https:"]);
	});

	it("does not report a click on the chosen button", async () => {
		const onChange = vi.fn();
		render(<Bar onChange={onChange} />);
		await userEvent.click(radio("WSS"));
		expect(onChange).not.toHaveBeenCalled();
	});

	it("is one Tab stop, the chosen button", () => {
		render(<Bar initial="https:" />);
		expect(
			screen.getAllByRole("radio").map((r) => (r as HTMLElement).tabIndex),
		).toEqual([-1, 0, -1, -1]);
	});

	it("moves the choice and the focus with the arrow keys, wrapping", async () => {
		render(<Bar initial="wss:" />);
		radio("WSS").focus();
		await userEvent.keyboard("{ArrowRight}");
		expect(checked()).toEqual(["HTTP"]);
		expect(document.activeElement).toBe(radio("HTTP"));
		await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
		expect(checked()).toEqual(["WS"]);
		expect(document.activeElement).toBe(radio("WS"));
		await userEvent.keyboard("{Home}");
		expect(checked()).toEqual(["HTTP"]);
		await userEvent.keyboard("{End}");
		expect(checked()).toEqual(["WSS"]);
	});

	it("passes over a disabled choice", async () => {
		render(
			<Bar
				initial="https:"
				options={OPTIONS.map((o) =>
					o.value === "ws:" ? { ...o, disabled: true } : o,
				)}
			/>,
		);
		radio("HTTPS").focus();
		await userEvent.keyboard("{ArrowRight}");
		expect(checked()).toEqual(["WSS"]);
	});

	it("refuses every choice while disabled", async () => {
		const onChange = vi.fn();
		render(<Bar disabled onChange={onChange} />);
		await userEvent.click(radio("HTTP"));
		expect(onChange).not.toHaveBeenCalled();
		expect(checked()).toEqual(["WSS"]);
	});

	it("keeps one button checked when the caller refuses a choice", async () => {
		render(
			<ClassicyButtonBar label="Protocol" options={OPTIONS} value="wss:" />,
		);
		await userEvent.click(radio("HTTP"));
		expect(checked()).toEqual(["WSS"]);
	});

	it("leaves an arrow held with a modifier to the browser", async () => {
		const onChange = vi.fn();
		render(<Bar onChange={onChange} />);
		radio("WSS").focus();
		await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}");
		await userEvent.keyboard("{Control>}{ArrowRight}{/Control}");
		expect(onChange).not.toHaveBeenCalled();
		expect(checked()).toEqual(["WSS"]);
	});

	it("moves from the focused button, not a choice the caller refused", async () => {
		const onChange = vi.fn();
		render(
			<ClassicyButtonBar
				label="Protocol"
				options={OPTIONS}
				value="wss:"
				onChangeFunc={onChange}
			/>,
		);
		radio("HTTPS").focus();
		await userEvent.keyboard("{ArrowRight}");
		expect(onChange).toHaveBeenLastCalledWith("ws:");
		expect(document.activeElement).toBe(radio("WS"));
	});
});
