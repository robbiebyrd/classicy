// Time Formats in the time picker (finder round 3, the 8.5 audit's D22;
// Mac OS 8.5's `resources/screenshots/mac-os-8.5/date-time/85-time-formats.png`): the 24-hour clock (0 … 23,
// no am/pm), the 12-hour clock with noon and midnight at 0:00 (0 … 11), a
// leading zero for the hour, the separator and the before/after-noon
// strings. The defaults are unchanged: 12:00, no leading zero, ":", "am".
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassicyTimePicker } from "@/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker";

afterEach(cleanup);

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const at = (iso: string) => new Date(iso);
const lastIso = (fn: ReturnType<typeof vi.fn>) =>
	(fn.mock.calls.at(-1)?.[0] as Date).toISOString();

describe("ClassicyTimePicker's time formats", () => {
	it("keeps the defaults: 12, 1 … 11, no leading zero, ':' and am/pm", () => {
		const { container } = render(
			<ClassicyTimePicker
				id="t"
				utc
				prefillValue={at("2026-11-25T00:05:09Z")}
			/>,
		);
		expect(field("t_hour").value).toBe("12");
		expect(container.querySelector(".classicyTimePicker")?.textContent).toBe(
			"::",
		);
		expect(document.getElementById("t_ampm")?.textContent).toContain("am");
	});

	it("shows the 24-hour clock with no am/pm, and sets an hour 0 … 23", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				hourCycle="h23"
				onChangeFunc={onChange}
				prefillValue={at("2026-11-25T21:05:09Z")}
			/>,
		);
		expect(field("t_hour").value).toBe("21");
		expect(document.getElementById("t_ampm")).toBeNull();
		fireEvent.change(field("t_hour"), { target: { value: "0" } });
		expect(lastIso(onChange)).toBe("2026-11-25T00:05:09.000Z");
		fireEvent.change(field("t_hour"), { target: { value: "23" } });
		expect(lastIso(onChange)).toBe("2026-11-25T23:05:09.000Z");
		fireEvent.keyDown(field("t_hour"), { key: "ArrowUp" });
		// 23 is the top: no wrap.
		expect(lastIso(onChange)).toBe("2026-11-25T23:05:09.000Z");
	});

	it("shows noon and midnight at 0:00 with h11, stepping 0 … 11", () => {
		const onChange = vi.fn();
		render(
			<ClassicyTimePicker
				id="t"
				utc
				hourCycle="h11"
				onChangeFunc={onChange}
				prefillValue={at("2026-11-25T12:30:00Z")}
			/>,
		);
		expect(field("t_hour").value).toBe("0");
		expect(document.getElementById("t_ampm")?.textContent).toContain("pm");
		fireEvent.keyDown(field("t_hour"), { key: "ArrowUp" });
		expect(lastIso(onChange)).toBe("2026-11-25T13:30:00.000Z");
		fireEvent.change(field("t_hour"), { target: { value: "11" } });
		expect(lastIso(onChange)).toBe("2026-11-25T23:30:00.000Z"); // 0 is an h11 hour: typed, it is noon here (round 3's finding 13,
		// D24b).
		fireEvent.change(field("t_hour"), { target: { value: "0" } });
		expect(lastIso(onChange)).toBe("2026-11-25T12:30:00.000Z");
	});

	it("shows a leading zero for the hour, the separator and the strings given", () => {
		const { container } = render(
			<ClassicyTimePicker
				id="t"
				utc
				leadingZeroHour
				separator="."
				periodLabels={{ am: "vorm.", pm: "nachm." }}
				prefillValue={at("2026-11-25T09:05:09Z")}
			/>,
		);
		expect(field("t_hour").value).toBe("09");
		expect(container.querySelector(".classicyTimePicker")?.textContent).toBe(
			"..",
		);
		expect(document.getElementById("t_ampm")?.textContent).toContain("vorm.");
		// A typed hour keeps what is typed until the field is left.
		fireEvent.change(field("t_hour"), { target: { value: "7" } });
		expect(field("t_hour").value).toBe("7");
		fireEvent.blur(field("t_hour"));
		expect(field("t_hour").value).toBe("07"); // A stepped hour keeps its leading zero (D27).
		fireEvent.keyDown(field("t_hour"), { key: "ArrowUp" });
		expect(field("t_hour").value).toBe("08");
	});
});
