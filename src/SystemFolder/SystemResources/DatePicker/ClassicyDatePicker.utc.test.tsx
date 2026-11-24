// `utc`: the date picker reads and writes the Date's UTC fields, so a date is
// taken as given, with no zone and no daylight-saving change (fix round 3 of
// the feature-review integration, re-review 2, R2-1). Date & Time passes
// Classicy's clock this way. The default, the browser's local fields, is
// unchanged. The browser runs in America/New_York, where 02:30 UTC on
// 2026-03-08 is still the evening of the 7th.
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClassicyDatePicker } from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
	process.env.TZ = "America/New_York";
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

const prefill = new Date("2026-03-08T02:30:00.000Z");

describe("ClassicyDatePicker utc", () => {
	it("shows the UTC fields", () => {
		render(<ClassicyDatePicker id="d" utc prefillValue={prefill} />);
		expect(shown()).toBe("3/8/2026");
	});

	it("writes an edited field as a UTC field", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={prefill}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.change(field("d_day"), { target: { value: "9" } });
		expect(lastIso(onChange)).toBe("2026-03-09T02:30:00.000Z");
		fireEvent.change(field("d_month"), { target: { value: "4" } });
		expect(lastIso(onChange)).toBe("2026-04-09T02:30:00.000Z");
		fireEvent.change(field("d_year"), { target: { value: "2001" } });
		expect(lastIso(onChange)).toBe("2001-04-09T02:30:00.000Z");
	});

	it("steps a field as a UTC field", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={prefill}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.focus(field("d_day"));
		fireEvent.keyDown(field("d_day"), { key: "ArrowDown" });
		expect(lastIso(onChange)).toBe("2026-03-07T02:30:00.000Z");
		expect(shown()).toBe("3/7/2026");
	});

	it("re-syncs to a new prefillValue by its UTC fields", () => {
		const { rerender } = render(
			<ClassicyDatePicker id="d" utc prefillValue={prefill} />,
		);
		rerender(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={new Date("2001-09-12T01:00:00.000Z")}
			/>,
		);
		expect(shown()).toBe("9/12/2001");
	});

	it("shows a clamped date by its UTC fields", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				utc
				prefillValue={prefill}
				maxValue={new Date("2026-03-10T01:00:00.000Z")}
				onChangeFunc={onChange}
			/>,
		);
		fireEvent.change(field("d_day"), { target: { value: "20" } });
		expect(lastIso(onChange)).toBe("2026-03-10T01:00:00.000Z");
		expect(shown()).toBe("3/10/2026");
	});

	it("reads and writes the browser's local fields by default", () => {
		const onChange = vi.fn();
		render(
			<ClassicyDatePicker
				id="d"
				prefillValue={prefill}
				onChangeFunc={onChange}
			/>,
		);
		// 9:30 PM on the 7th in New York; the 6th at 9:30 PM is 02:30 UTC on the 7th.
		expect(shown()).toBe("3/7/2026");
		fireEvent.change(field("d_day"), { target: { value: "6" } });
		expect(lastIso(onChange)).toBe("2026-03-07T02:30:00.000Z");
	});
});
