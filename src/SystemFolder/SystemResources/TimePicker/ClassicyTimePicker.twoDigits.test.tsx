// The time picker shows minutes and seconds with a leading zero, as Mac OS
// 8.1's Date & Time does ("3:03:54 AM"), sized for two digits; a field the
// user types in keeps the text typed until it is left (findings 19 and 38,
// C17, of the feature-review integration's finder fix round). Leaving a field
// reports nothing: the keystrokes were reported as they came.
import path from "node:path";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import * as sass from "sass";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClassicyTimePicker } from "@/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
});
afterEach(() => {
	cleanup();
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
});

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const shown = () =>
	`${field("t_hour").value}:${field("t_minutes").value}:${field("t_seconds").value}`;
const lastIso = (fn: ReturnType<typeof vi.fn>) =>
	(fn.mock.calls.at(-1)?.[0] as Date).toISOString();

describe("ClassicyTimePicker's two-digit fields", () => {
	it("shows minutes and seconds with a leading zero", () => {
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T12:00:00.000Z")}
			/>,
		);
		expect(shown()).toBe("12:00:00");
	});

	it("keeps the leading zero through a step and a re-sync", () => {
		const { rerender } = render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T15:03:09.000Z")}
			/>,
		);
		expect(shown()).toBe("3:03:09");
		fireEvent.focus(field("t_seconds"));
		fireEvent.keyDown(field("t_seconds"), { key: "ArrowUp" });
		expect(shown()).toBe("3:03:10");
		fireEvent.focus(field("t_minutes"));
		fireEvent.keyDown(field("t_minutes"), { key: "ArrowDown" });
		expect(shown()).toBe("3:02:10");
		rerender(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T21:05:00.000Z")}
			/>,
		);
		expect(shown()).toBe("9:05:00");
	});

	// Finding 11 of fix round 5 (T3, T4): a step and a clamp that land on
	// one digit still read two.
	it("reads two digits after a seconds step from :08", () => {
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T15:03:08.000Z")}
			/>,
		);
		fireEvent.focus(field("t_seconds"));
		fireEvent.keyDown(field("t_seconds"), { key: "ArrowUp" });
		expect(field("t_seconds").value).toBe("09");
		fireEvent.focus(field("t_minutes"));
		fireEvent.keyDown(field("t_minutes"), { key: "ArrowDown" });
		expect(field("t_minutes").value).toBe("02");
	});

	it("reads two digits after a clamp to 3:00:05", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T15:01:00.000Z")}
				minValue={new Date("2026-03-04T15:00:05.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("t_minutes"));
		fireEvent.keyDown(field("t_minutes"), { key: "ArrowDown" });
		expect(lastIso(onChange)).toBe("2026-03-04T15:00:05.000Z");
		expect(shown()).toBe("3:00:05");
	});

	it("keeps the digits typed until the field is left, then shows two", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T15:30:07.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("t_minutes"));
		fireEvent.change(field("t_minutes"), { target: { value: "4" } });
		expect(field("t_minutes").value).toBe("4");
		expect(lastIso(onChange)).toBe("2026-03-04T15:04:07.000Z");
		fireEvent.change(field("t_minutes"), { target: { value: "40" } });
		expect(field("t_minutes").value).toBe("40");
		expect(lastIso(onChange)).toBe("2026-03-04T15:40:07.000Z");
		fireEvent.change(field("t_minutes"), { target: { value: "5" } });
		const calls = onChange.mock.calls.length;
		fireEvent.blur(field("t_minutes"));
		expect(field("t_minutes").value).toBe("05");
		// Leaving it reports nothing more.
		expect(onChange.mock.calls.length).toBe(calls);
	});

	it("reports nothing when a field is entered and left unchanged", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-04T15:30:07.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		for (const part of ["t_hour", "t_minutes", "t_seconds"]) {
			fireEvent.focus(field(part));
			fireEvent.blur(field(part));
		}
		expect(onChange).not.toHaveBeenCalled();
		expect(shown()).toBe("3:30:07");
	});

	it("sizes each field for two digits", () => {
		const css = sass.compile(
			path.resolve(
				process.cwd(),
				"src/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker.scss",
			),
			{ style: "expanded" },
		).css;
		const rule = css.match(/^\.classicyTimePickerInput \{\n([^}]*)\n\}/m)?.[1];
		expect(rule).toContain("width: 2ch;");
		expect(rule).toContain("flex: none;");
	});
});

// C12 (2) and (3): in `utc` mode the am/pm pop-up and every step write the
// Date's UTC fields, in a browser zone whatever its offset.
describe("ClassicyTimePicker utc, in other browser zones", () => {
	it("turns am into pm on the UTC hour (New York)", () => {
		process.env.TZ = "America/New_York";
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-07T02:30:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.click(document.getElementById("t_ampm") as HTMLElement);
		fireEvent.click(
			within(screen.getByRole("listbox")).getByRole("option", { name: "pm" }),
		);
		expect(lastIso(onChange)).toBe("2026-03-07T14:30:00.000Z");
		expect(shown()).toBe("2:30:00");
	});

	it("steps the minutes on the UTC minute (Kolkata, +5:30)", () => {
		process.env.TZ = "Asia/Kolkata";
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-07T02:30:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("t_minutes"));
		fireEvent.keyDown(field("t_minutes"), { key: "ArrowUp" });
		expect(lastIso(onChange)).toBe("2026-03-07T02:31:00.000Z");
		fireEvent.focus(field("t_seconds"));
		fireEvent.keyDown(field("t_seconds"), { key: "ArrowUp" });
		expect(lastIso(onChange)).toBe("2026-03-07T02:31:01.000Z");
	});
});
