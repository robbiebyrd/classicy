// Date Formats' short date in the date picker (finder round 3, the 8.5
// audit's D22; Mac OS 8.5's `resources/screenshots/mac-os-8.5/date-time/85-date-formats.png`): the order of
// month, day and year, the separator and the leading zeros. The defaults
// are unchanged: Month/Day/Year, "/", no leading zeros.
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassicyDatePicker } from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker";

afterEach(cleanup);

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const ids = (container: HTMLElement) =>
	Array.from(container.querySelectorAll(".classicyDatePicker input")).map(
		(i) => i.id,
	);

describe("ClassicyDatePicker's short date formats", () => {
	it("keeps the defaults: month/day/year, no leading zeros", () => {
		const { container } = render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-03-05T00:00:00Z")}
			/>,
		);
		expect(ids(container)).toEqual(["d_month", "d_day", "d_year"]);
		expect(container.querySelector(".classicyDatePicker")?.textContent).toBe(
			"//",
		);
		expect(field("d_month").value).toBe("3");
		expect(field("d_day").value).toBe("5");
	});

	it.each([
		["dmy", ["d_day", "d_month", "d_year"]],
		["ymd", ["d_year", "d_month", "d_day"]],
		["myd", ["d_month", "d_year", "d_day"]],
		["dym", ["d_day", "d_year", "d_month"]],
		["ydm", ["d_year", "d_day", "d_month"]],
	] as const)("orders the fields %s", (order, expected) => {
		const { container } = render(
			<ClassicyDatePicker
				id="d"
				utc
				order={order}
				prefillValue={new Date("2026-03-05T00:00:00Z")}
			/>,
		);
		expect(ids(container)).toEqual(expected);
	});

	it("shows the leading zeros and separator given, and keeps a typed field until it is left", () => {
		const onChange = vi.fn();
		const { container } = render(
			<ClassicyDatePicker
				id="d"
				utc
				separator="."
				leadingZeroMonth
				leadingZeroDay
				onChangeFunc={onChange}
				prefillValue={new Date("2026-03-05T00:00:00Z")}
			/>,
		);
		expect(container.querySelector(".classicyDatePicker")?.textContent).toBe(
			"..",
		);
		expect(field("d_month").value).toBe("03");
		expect(field("d_day").value).toBe("05");
		fireEvent.change(field("d_day"), { target: { value: "7" } });
		expect(field("d_day").value).toBe("7");
		expect((onChange.mock.calls.at(-1)?.[0] as Date).toISOString()).toBe(
			"2026-03-07T00:00:00.000Z",
		);
		fireEvent.blur(field("d_day"));
		expect(field("d_day").value).toBe("07");
		fireEvent.keyDown(field("d_month"), { key: "ArrowUp" });
		expect(field("d_month").value).toBe("04");
	});

	// Round 3's finding 13, D21d: a leading-zero change shows at once, with
	// the same date, not at the next prefill.
	it("redraws the fields when the leading-zero settings change", () => {
		const date = new Date("2026-03-05T00:00:00Z");
		const { rerender } = render(
			<ClassicyDatePicker id="d" utc prefillValue={date} />,
		);
		expect(field("d_month").value).toBe("3");
		rerender(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={date}
				leadingZeroMonth
				leadingZeroDay
			/>,
		);
		expect(field("d_month").value).toBe("03");
		expect(field("d_day").value).toBe("05");
	});
});
