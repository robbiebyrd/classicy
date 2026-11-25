// The date picker shows Mac OS 8.1's default short date, the year in two
// digits ("11/25/26"; finding 21 of the feature-review integration's finder
// fix round), with `showCentury` for all four; it keeps the day inside the
// month a month or year step or a typed month lands on (finding 37, C16:
// January 31 a month on read 2/31 and set March 3); and in `utc` mode every
// step writes the Date's UTC fields whatever the browser's zone (C12 (3)).
import path from "node:path";
import { cleanup, fireEvent, render } from "@testing-library/react";
import * as sass from "sass";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClassicyDatePicker } from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker";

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
	`${field("d_month").value}/${field("d_day").value}/${field("d_year").value}`;
const lastIso = (fn: ReturnType<typeof vi.fn>) =>
	(fn.mock.calls.at(-1)?.[0] as Date).toISOString();
const step = (part: string, key: "ArrowUp" | "ArrowDown") => {
	fireEvent.focus(field(`d_${part}`));
	fireEvent.keyDown(field(`d_${part}`), { key });
};

describe("ClassicyDatePicker's year", () => {
	it("reads two digits, and two digits typed stay in the date's century", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-11-25T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		expect(shown()).toBe("11/25/26");
		expect(field("d_year").maxLength).toBe(2);
		fireEvent.change(field("d_year"), { target: { value: "27" } });
		expect(lastIso(onChange)).toBe("2027-11-25T12:00:00.000Z");
		fireEvent.change(field("d_year"), { target: { value: "5" } });
		expect(lastIso(onChange)).toBe("2005-11-25T12:00:00.000Z");
		fireEvent.blur(field("d_year"));
		expect(field("d_year").value).toBe("05");
	});

	// Finding 11 of fix round 5 (P1): the date's own century, not 20xx.
	it("reads two digits typed in a 1998 date in its own century", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("1998-06-15T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		expect(shown()).toBe("6/15/98");
		fireEvent.focus(field("d_year"));
		fireEvent.change(field("d_year"), { target: { value: "99" } });
		expect(lastIso(onChange)).toBe("1999-06-15T12:00:00.000Z");
	});

	it("types two digits in the browser's own fields too", () => {
		process.env.TZ = "America/New_York";
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				prefillValue={new Date(2026, 10, 25, 12)}
				onChangeFunc={onChange}
			/>,
		);
		expect(field("d_year").value).toBe("26");
		fireEvent.change(field("d_year"), { target: { value: "27" } });
		expect((onChange.mock.calls.at(-1)?.[0] as Date).getFullYear()).toBe(2027);
	});

	it("steps the whole year, into the next century", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2099-06-15T00:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		step("year", "ArrowUp");
		expect(shown()).toBe("6/15/00");
		expect(lastIso(onChange)).toBe("2100-06-15T00:00:00.000Z");
	});

	it("shows the century with showCentury", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				showCentury
				prefillValue={new Date("2026-11-25T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		expect(shown()).toBe("11/25/2026");
		expect(field("d_year").maxLength).toBe(4);
		fireEvent.change(field("d_year"), { target: { value: "1998" } });
		expect(lastIso(onChange)).toBe("1998-11-25T12:00:00.000Z");
	});
});

describe("ClassicyDatePicker keeps the day inside the month", () => {
	it.each([true, false])("a month step from January 31 (utc %s)", (utc) => {
		process.env.TZ = "Europe/Paris";
		const onChange = vi.fn();
		const prefill = utc
			? new Date("2026-01-31T12:00:00.000Z")
			: new Date(2026, 0, 31, 12);
		render(
			<ClassicyDatePicker
				id="d"
				utc={utc}
				prefillValue={prefill}
				onChangeFunc={onChange}
			/>,
		);
		step("month", "ArrowUp");
		expect(shown()).toBe("2/28/26");
		const reported = onChange.mock.calls.at(-1)?.[0] as Date;
		expect(utc ? reported.getUTCMonth() : reported.getMonth()).toBe(1);
		expect(utc ? reported.getUTCDate() : reported.getDate()).toBe(28);
		// The next step goes on from the date shown, the 28th.
		step("month", "ArrowUp");
		expect(shown()).toBe("3/28/26");
	});

	it("a typed month on the 31st", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-03-31T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.change(field("d_month"), { target: { value: "4" } });
		expect(lastIso(onChange)).toBe("2026-04-30T12:00:00.000Z");
		expect(field("d_day").value).toBe("30");
		fireEvent.change(field("d_month"), { target: { value: "2" } });
		expect(lastIso(onChange)).toBe("2026-02-28T12:00:00.000Z");
	});

	it("a year step from February 29", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2028-02-29T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		step("year", "ArrowUp");
		expect(shown()).toBe("2/28/29");
		expect(lastIso(onChange)).toBe("2029-02-28T12:00:00.000Z");
		// The day then steps from the date shown, never a month apart.
		step("day", "ArrowDown");
		expect(lastIso(onChange)).toBe("2029-02-27T12:00:00.000Z");
	});

	// Finding 11 of fix round 5 (P5): a typed year keeps the day inside
	// the month, as a year step does.
	it("a typed year from February 29", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2028-02-29T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("d_year"));
		fireEvent.change(field("d_year"), { target: { value: "29" } });
		expect(lastIso(onChange)).toBe("2029-02-28T12:00:00.000Z");
		expect(shown()).toBe("2/28/29");
	});

	it("a day typed past the month's end reads the day kept once left", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-02-10T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("d_day"));
		fireEvent.change(field("d_day"), { target: { value: "31" } });
		expect(lastIso(onChange)).toBe("2026-02-28T12:00:00.000Z");
		const calls = onChange.mock.calls.length;
		fireEvent.blur(field("d_day"));
		expect(field("d_day").value).toBe("28");
		expect(onChange.mock.calls.length).toBe(calls);
	});
});

describe("ClassicyDatePicker utc steps in other browser zones", () => {
	it("steps the month on the UTC month (New York)", () => {
		process.env.TZ = "America/New_York";
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-03-01T00:30:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		step("month", "ArrowUp");
		expect(lastIso(onChange)).toBe("2026-04-01T00:30:00.000Z");
	});

	it("steps the year on the UTC year (Kolkata, +5:30)", () => {
		process.env.TZ = "Asia/Kolkata";
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-12-31T20:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		step("year", "ArrowUp");
		expect(lastIso(onChange)).toBe("2027-12-31T20:00:00.000Z");
		expect(shown()).toBe("12/31/27");
	});
});

describe("ClassicyDatePicker's fields", () => {
	it("are sized for their digits", () => {
		const css = sass.compile(
			path.resolve(
				process.cwd(),
				"src/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker.scss",
			),
			{ style: "expanded" },
		).css;
		const rule = (name: string) =>
			css.match(new RegExp(`^\\.${name} \\{\\n([^}]*)\\n\\}`, "m"))?.[1];
		expect(rule("classicyDatePickerInputShort")).toContain("width: 2ch;");
		expect(rule("classicyDatePickerInputLong")).toContain("width: 4ch;");
	});
});

// Finding 11 of fix round 5 (P2): every keystroke is reported as it comes,
// so leaving a field reports nothing; Date & Time would set the clock to
// the time its fields stopped at.
describe("ClassicyDatePicker's fields left unchanged", () => {
	it.each(["month", "day", "year"])("the %s field reports nothing", (part) => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2026-11-25T12:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field(`d_${part}`));
		fireEvent.blur(field(`d_${part}`));
		expect(onChange).not.toHaveBeenCalled();
		expect(shown()).toBe("11/25/26");
	});
});
