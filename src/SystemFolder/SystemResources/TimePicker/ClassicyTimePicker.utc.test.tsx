// `utc`: the time picker reads and writes the Date's UTC fields, so a time
// is taken as given, with no zone and no daylight-saving change (fix round 3
// of the feature-review integration, re-review 2, R2-1). Date & Time passes
// Classicy's clock this way. The default, the browser's local fields, is
// unchanged. The browser runs in Europe/Berlin: 2:30 on 2026-03-29 has no
// local Date there.
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClassicyTimePicker } from "@/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
	process.env.TZ = "Europe/Berlin";
});
afterEach(() => {
	cleanup();
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
});

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const shown = () =>
	`${field("t_hour").value}:${field("t_minutes").value.padStart(2, "0")}:${field("t_seconds").value.padStart(2, "0")}`;
const period = () =>
	(document.getElementById("t_ampm") as HTMLElement).textContent?.trim();
const lastIso = (fn: ReturnType<typeof vi.fn>) =>
	(fn.mock.calls.at(-1)?.[0] as Date).toISOString();

describe("ClassicyTimePicker utc", () => {
	it("shows the UTC fields, an hour the browser's zone skips included", () => {
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-29T02:30:15.000Z")}
			/>,
		);
		expect(shown()).toBe("2:30:15");
		expect(period()).toContain("am");
	});

	it("writes an edited field as a UTC field", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-29T02:30:15.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.change(field("t_minutes"), { target: { value: "40" } });
		expect(lastIso(onChange)).toBe("2026-03-29T02:40:15.000Z");
		fireEvent.change(field("t_seconds"), { target: { value: "5" } });
		expect(lastIso(onChange)).toBe("2026-03-29T02:40:05.000Z");
		fireEvent.change(field("t_hour"), { target: { value: "11" } });
		expect(lastIso(onChange)).toBe("2026-03-29T11:40:05.000Z");
	});

	it("steps the hour as a UTC field", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-29T01:30:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("t_hour"));
		fireEvent.keyDown(field("t_hour"), { key: "ArrowUp" });
		expect(lastIso(onChange)).toBe("2026-03-29T02:30:00.000Z");
		expect(shown()).toBe("2:30:00");
	});

	it("re-syncs to a new prefillValue by its UTC fields", () => {
		const { rerender } = render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-29T01:30:00.000Z")}
			/>,
		);
		rerender(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-29T14:05:09.000Z")}
			/>,
		);
		expect(shown()).toBe("2:05:09");
		expect(period()).toContain("pm");
	});

	it("shows a clamped time by its UTC fields", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={new Date("2026-03-29T02:30:00.000Z")}
				minValue={new Date("2026-03-29T02:15:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.change(field("t_minutes"), { target: { value: "10" } });
		expect(lastIso(onChange)).toBe("2026-03-29T02:15:00.000Z");
		expect(shown()).toBe("2:15:00");
	});

	it("reads and writes the browser's local fields by default", () => {
		const onChange = vi.fn();
		// 10:00 UTC on a summer day is 12:00 in Berlin (UTC+2).
		render(
			<ClassicyTimePicker
				id="t"
				prefillValue={new Date("2026-07-15T10:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		expect(shown()).toBe("12:00:00");
		expect(period()).toContain("pm");
		fireEvent.change(field("t_minutes"), { target: { value: "30" } });
		expect(lastIso(onChange)).toBe("2026-07-15T10:30:00.000Z");
	});
});
