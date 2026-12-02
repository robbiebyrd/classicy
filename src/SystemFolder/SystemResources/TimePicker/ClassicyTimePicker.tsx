import "./ClassicyTimePicker.scss";
import classNames from "classnames";
import {
	type ChangeEvent,
	type CSSProperties,
	type ForwardedRef,
	type FC as FunctionalComponent,
	forwardRef,
	type KeyboardEvent,
	useEffect,
	useState,
} from "react";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	ClassicyControlLabel,
	type ClassicyControlLabelSize,
	type ClassicyLabelPosition,
	labelPositionClass,
} from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import { ClassicyLittleArrows } from "@/SystemFolder/SystemResources/LittleArrows/ClassicyLittleArrows";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";

type ClassicyTimePart = "hour" | "minutes" | "seconds";
type ClassicyPeriod = "am" | "pm";

/**
 * Converts a 12-hour-clock hour (1-12) plus its am/pm period into the
 * 24-hour hour value `Date#setHours` expects. This is the single source of
 * truth for that conversion -- every call site in this file that turns the
 * visible hour field + period into a value for `setHours` must route
 * through here, so the two boundary cases can't drift out of sync between
 * call sites the way they previously did:
 *   - 12 AM -> 0  (midnight, not noon)
 *   - 12 PM -> 12 (noon, not midnight)
 */
function to24h(hour12: number, period: ClassicyPeriod): number {
	const base = hour12 % 12; // 12 -> 0, 1-11 unchanged
	return period === "pm" ? base + 12 : base;
}

/**
 * The hour cycle the fields show (Mac OS's Time Formats): `"h12"`, the
 * 12-hour clock with noon and midnight at 12:00 (12, 1 … 11); `"h11"`, at
 * 0:00 (0 … 11); `"h23"`, the 24-hour clock (0 … 23), with no am/pm.
 */
export type ClassicyTimePickerHourCycle = "h12" | "h11" | "h23";

/** The hour field's range in `cycle`. */
const hourRange = (cycle: ClassicyTimePickerHourCycle): [number, number] =>
	cycle === "h23" ? [0, 23] : cycle === "h11" ? [0, 11] : [1, 12];

/** The clock's hour (0 … 23) as the hour field shows it in `cycle`. */
const cycleHour = (hour24: number, cycle: ClassicyTimePickerHourCycle) =>
	cycle === "h23" ? hour24 : cycle === "h11" ? hour24 % 12 : hour24 % 12 || 12;

/** The hour field's value in `cycle`, with its period, as the clock's 0 … 23. */
const clockHour = (
	shown: number,
	period: ClassicyPeriod,
	cycle: ClassicyTimePickerHourCycle,
) =>
	cycle === "h23"
		? shown
		: cycle === "h11"
			? shown + (period === "pm" ? 12 : 0)
			: to24h(shown, period);

// A Date's time fields: the browser's local ones, or (`utc`) its UTC ones,
// taken as given with no zone or daylight-saving change.
const fieldHours = (d: Date, utc: boolean) =>
	utc ? d.getUTCHours() : d.getHours();
const fieldMinutes = (d: Date, utc: boolean) =>
	utc ? d.getUTCMinutes() : d.getMinutes();
const fieldSeconds = (d: Date, utc: boolean) =>
	utc ? d.getUTCSeconds() : d.getSeconds();
const setFieldHours = (d: Date, v: number, utc: boolean) =>
	utc ? d.setUTCHours(v) : d.setHours(v);
const setFieldMinutes = (d: Date, v: number, utc: boolean) =>
	utc ? d.setUTCMinutes(v) : d.setMinutes(v);
const setFieldSeconds = (d: Date, v: number, utc: boolean) =>
	utc ? d.setUTCSeconds(v) : d.setSeconds(v);

/**
 * Minutes and seconds as Mac OS shows them, with a leading zero (8.1's Date &
 * Time reads "3:03:54"; findings 19 and 38). A field the user is typing in
 * keeps the text typed until it is left.
 */
const twoDigits = (n: number) => String(n).padStart(2, "0");

interface ClassicyTimePickerProps {
	/**
	 * Base id. The hour, minute and second fields get `${id}_hour`,
	 * `${id}_minutes` and `${id}_seconds`, the am/pm pop-up `${id}_ampm`, and
	 * the label `${id}_label`. The label points at the hour field, and the
	 * fields form a group labeled by it.
	 */
	id: string;
	/** Called with the new (range-clamped) `Date` after every edit, step or am/pm change. */
	onChangeFunc?: (updatedDate: Date) => void;
	/** Visible label text. Omit for no label. */
	labelTitle?: string;
	/** Label text size. Defaults to `"medium"`. */
	labelSize?: ClassicyControlLabelSize;
	/** Where the label sits relative to the field. Defaults to `"above"`. */
	labelPosition?: ClassicyLabelPosition;
	/** Native placeholder on the hour field (rarely visible: it always holds a value). */
	placeholder?: string;
	/**
	 * The time to show; its date part is carried through to `onChangeFunc`.
	 * Defaults to the Classicy virtual clock
	 * (`System.Manager.DateAndTime.dateTime`), as `ClassicyDatePicker` does.
	 * The field re-syncs whenever a different time is passed.
	 */
	prefillValue?: Date;
	/** Disables the fields, little arrows and am/pm pop-up (and dims the label). Defaults to `false`. */
	disabled?: boolean;
	/** Dims the label independently of the fields. Defaults to `disabled`. */
	labelDisabled?: boolean;
	/**
	 * @deprecated Has no effect: Mac OS 8 clock controls have no default state. Still adds the `classicyTimePickerDefault` class
	 * for any host styling that targets it; removed in the next major version.
	 */
	isDefault?: boolean;
	/**
	 * Forwarded to the hours input only (the first field and the natural
	 * focus target) -- the minutes and seconds inputs are never bound to
	 * this ref, so `ref.current` always resolves to the hours `<input>`.
	 */
	ref?: ForwardedRef<HTMLInputElement>;
	/** Earliest allowed date-time; earlier edits snap to it. */
	minValue?: Date;
	/** Latest allowed date-time; later edits snap to it. */
	maxValue?: Date;
	/**
	 * Read and write the Date's UTC fields instead of the browser's local
	 * ones, so the time shown is taken as given, with no zone and no
	 * daylight-saving change: a 2:30 the browser's zone skips shows as 2:30.
	 * Give `prefillValue`, `minValue` and `maxValue` in that frame (Date &
	 * Time passes Classicy's clock's wall time this way, `toLocalDate`).
	 * Without `prefillValue` the seed is the virtual clock's instant, read in
	 * UTC. Defaults to `false`.
	 */
	utc?: boolean;
	/**
	 * The hour cycle, Mac OS's Time Formats: `"h12"` (the default; noon and
	 * midnight at 12:00), `"h11"` (at 0:00) or `"h23"` (the 24-hour clock,
	 * no am/pm pop-up).
	 */
	hourCycle?: ClassicyTimePickerHourCycle;
	/** Show the hour with a leading zero ("09"). Defaults to `false`. */
	leadingZeroHour?: boolean;
	/** The text between the fields, Time Formats' Separator. Defaults to `":"`. */
	separator?: string;
	/**
	 * The am/pm pop-up's labels, Time Formats' Before noon and After noon.
	 * Defaults to `{ am: "am", pm: "pm" }`.
	 */
	periodLabels?: { am: string; pm: string };
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
}

/**
 * The `<input type="time">` equivalent: a Mac OS 8 clock control (HIGOS8
 * Ch.2 "Clock Controls", p.36) — hour : minute : second edit fields on a
 * 12-hour clock with shared little arrows, plus an am/pm `ClassicyPopUpMenu`.
 * Click a field to select it; Up/Down (or the arrows) step the focused part
 * within its range (hours 1–12, minutes and seconds 0–59, no wrap-around).
 *
 * The control keeps its own time, seeded from `prefillValue` (else the
 * Classicy virtual clock in the store, so it must render inside
 * `ClassicyAppManagerProvider`) and re-synced when that changes, and reports a
 * full `Date` through `onChangeFunc` on every change, clamped to
 * `minValue`/`maxValue` (compared as full date-times, so give them the same
 * date as `prefillValue`). Pair it with `ClassicyDatePicker` for a full date
 * and time.
 */
export const ClassicyTimePicker: FunctionalComponent<ClassicyTimePickerProps> =
	forwardRef<HTMLInputElement, ClassicyTimePickerProps>(
		function ClassicyTimePicker(
			{
				id,
				labelTitle,
				labelSize = "medium",
				labelPosition = "above",
				placeholder,
				prefillValue,
				disabled = false,
				labelDisabled,
				isDefault,
				onChangeFunc,
				minValue,
				maxValue,
				utc = false,
				hourCycle = "h12",
				leadingZeroHour = false,
				separator = ":",
				periodLabels,
				className,
				style,
			},
			ref,
		) {
			// The hour as the field shows it, from the clock's 0 … 23.
			const hourText = (hour24: number) => {
				const shown = cycleHour(hour24, hourCycle);
				return leadingZeroHour ? twoDigits(shown) : String(shown);
			};
			const dateTime = useAppManager(
				(s) => s.System.Manager.DateAndTime.dateTime,
			);
			// The virtual clock (#312), like DatePicker; `prefillValue` overrides it.
			const seed = prefillValue ?? new Date(dateTime);

			const [selectedDate, setSelectedDate] = useState<Date>(seed);
			// Normalized to the 12-hour range (1-12) up front so `hour` state is
			// always in the same representation `stepTimePart`/`handleTimePartChange`
			// expect -- `fieldHours()` returns 0-23, and `0 -> 12` is the midnight
			// boundary case (`x % 12 || 12` maps both 0 and 12 to 12).
			const [hour, setHour] = useState<string>(() =>
				hourText(fieldHours(seed, utc)),
			);
			const [minutes, setMinutes] = useState<string>(
				twoDigits(fieldMinutes(seed, utc)),
			);
			const [seconds, setSeconds] = useState<string>(
				twoDigits(fieldSeconds(seed, utc)),
			);
			const [period, setPeriod] = useState<ClassicyPeriod>(
				fieldHours(seed, utc) < 12 ? "am" : "pm",
			);

			// Re-sync when the parent passes a different time (#312), as
			// ClassicyInput and ClassicySpinner do with their initial values.
			// Keyed on the timestamp, so a new Date for the same moment (a
			// parent re-render) leaves the user's edits alone.
			const prefillTime = prefillValue?.getTime();
			useEffect(() => {
				if (prefillTime === undefined) return;
				const next = new Date(prefillTime);
				setSelectedDate(next);
				const shown = cycleHour(fieldHours(next, utc), hourCycle);
				setHour(leadingZeroHour ? twoDigits(shown) : String(shown));
				setMinutes(twoDigits(fieldMinutes(next, utc)));
				setSeconds(twoDigits(fieldSeconds(next, utc)));
				setPeriod(fieldHours(next, utc) < 12 ? "am" : "pm");
			}, [prefillTime, utc, hourCycle, leadingZeroHour]);
			// Which field the visible little-arrows (and Up/Down keys) act on.
			const [focusedPart, setFocusedPart] = useState<ClassicyTimePart>("hour");

			const clampDateTime = (date: Date): Date => {
				if (minValue !== undefined && date.getTime() < minValue.getTime())
					return new Date(minValue.getTime());
				if (maxValue !== undefined && date.getTime() >= maxValue.getTime())
					return new Date(maxValue.getTime());
				return date;
			};

			const handleDateChange = (date: Date) => {
				const clamped = clampDateTime(date);
				if (clamped !== date) {
					const h = fieldHours(clamped, utc);
					const isPm = h >= 12;
					setSelectedDate(clamped);
					setHour(hourText(h));
					setMinutes(twoDigits(fieldMinutes(clamped, utc)));
					setSeconds(twoDigits(fieldSeconds(clamped, utc)));
					setPeriod(isPm ? "pm" : "am");
				}
				onChangeFunc?.(clamped);
			};

			const handlePeriodChange = (e: ChangeEvent<HTMLSelectElement>) => {
				const nextPeriod: ClassicyPeriod =
					e.target.value === "pm" ? "pm" : "am";
				setPeriod(nextPeriod);

				const updatedDate = new Date(selectedDate);
				setFieldHours(
					updatedDate,
					clockHour(parseInt(hour, 10), nextPeriod, hourCycle),
					utc,
				);
				setSelectedDate(updatedDate);
				handleDateChange(updatedDate);
			};

			const handleTimePartChange = (
				e: ChangeEvent<HTMLInputElement>,
				part: "hour" | "minutes" | "seconds",
			) => {
				const inputValue = parseInt(e.currentTarget.value, 10);
				const updatedDate = new Date(selectedDate);

				if (Number.isNaN(inputValue)) {
					return;
				}

				switch (part) {
					case "hour": {
						const [low, high] = hourRange(hourCycle);
						if (inputValue < low || inputValue > high) {
							return;
						}
						setFieldHours(
							updatedDate,
							clockHour(inputValue, period, hourCycle),
							utc,
						);
						setHour(e.currentTarget.value);
						break;
					}
					case "minutes":
						if (inputValue < 0 || inputValue > 59) {
							return;
						}
						setFieldMinutes(updatedDate, inputValue, utc);
						setMinutes(e.currentTarget.value);
						break;
					case "seconds":
						if (inputValue < 0 || inputValue > 59) {
							return;
						}
						setFieldSeconds(updatedDate, inputValue, utc);
						setSeconds(e.currentTarget.value);
						break;
				}

				setSelectedDate(updatedDate);
				handleDateChange(updatedDate);
			};

			// Leaving a field shows what it holds as Mac OS does ("5" typed
			// reads "05"). Every valid keystroke was already reported on
			// change, so leaving it reports nothing: a field left as it was
			// never sets the time again (Date & Time keeps its clock running
			// while no field holds the keyboard).
			const handleTimePartBlur = (part: ClassicyTimePart) => {
				if (part === "hour") setHour(hourText(fieldHours(selectedDate, utc)));
				else if (part === "minutes")
					setMinutes(twoDigits(fieldMinutes(selectedDate, utc)));
				else setSeconds(twoDigits(fieldSeconds(selectedDate, utc)));
			};

			// Shared increment core: used by both the Up/Down keys and the visible
			// little-arrows widget so mouse-only users can adjust the clock too.
			const stepTimePart = (part: ClassicyTimePart, direction: 1 | -1) => {
				const updatedDate = new Date(selectedDate);

				switch (part) {
					case "hour": {
						const currentHour = parseInt(hour, 10) + direction;
						const [low, high] = hourRange(hourCycle);
						if (currentHour > high || currentHour < low) {
							return;
						}
						setFieldHours(
							updatedDate,
							clockHour(currentHour, period, hourCycle),
							utc,
						);
						setHour(
							leadingZeroHour ? twoDigits(currentHour) : String(currentHour),
						);
						break;
					}
					case "minutes": {
						const currentMinutes = parseInt(minutes, 10) + direction;
						if (currentMinutes < 0 || currentMinutes > 59) {
							return;
						}
						setFieldMinutes(updatedDate, currentMinutes, utc);
						setMinutes(twoDigits(currentMinutes));
						break;
					}
					case "seconds": {
						const currentSeconds = parseInt(seconds, 10) + direction;
						if (currentSeconds < 0 || currentSeconds > 59) {
							return;
						}
						setFieldSeconds(updatedDate, currentSeconds, utc);
						setSeconds(twoDigits(currentSeconds));
						break;
					}
				}

				setSelectedDate(updatedDate);
				handleDateChange(updatedDate);
			};

			const incrementTimePartChange = (
				e: KeyboardEvent<HTMLInputElement>,
				part: ClassicyTimePart,
			) => {
				if (e.key === "ArrowDown") stepTimePart(part, -1);
				else if (e.key === "ArrowUp") stepTimePart(part, 1);
			};

			return (
				<div
					className={classNames(
						"classicyTimePickerHolder",
						labelPositionClass(labelPosition),
						className,
					)}
					style={style}
				>
					{labelTitle && (
						<ClassicyControlLabel
							id={`${id}_label`}
							label={labelTitle}
							labelFor={`${id}_hour`}
							labelSize={labelSize}
							disabled={labelDisabled ?? disabled}
						></ClassicyControlLabel>
					)}
					{/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings its own border, padding and min-width rules into this flex row; role="group" names the fields without them */}
					<div
						className="classicyTimePickerField classicyLittleArrowsGroup"
						role="group"
						aria-labelledby={labelTitle ? `${id}_label` : undefined}
					>
						<div
							className={classNames(
								"classicyTimePicker",
								isDefault ? "classicyTimePickerDefault" : "",
								// The frame's state, for a package's disabled look.
								classicyStateClasses({ disabled }),
							)}
						>
							<input
								id={`${id}_hour`}
								tabIndex={0}
								name={`${id}_hour`}
								type="text"
								// The forwarded ref lands here only -- see the `ref` doc
								// comment on ClassicyTimePickerProps above. Minutes and
								// seconds are deliberately unref'd.
								ref={ref}
								disabled={disabled}
								placeholder={placeholder}
								onClick={(e) => e.currentTarget.select()}
								onFocus={() => setFocusedPart("hour")}
								onChange={(e) => handleTimePartChange(e, "hour")}
								onBlur={() => handleTimePartBlur("hour")}
								onKeyDown={(e) => incrementTimePartChange(e, "hour")}
								value={hour}
								maxLength={2}
								className={"classicyTimePickerInput"}
							></input>
							{separator}
							<input
								id={`${id}_minutes`}
								tabIndex={0}
								name={`${id}_minutes`}
								type="text"
								disabled={disabled}
								value={minutes}
								onClick={(e) => e.currentTarget.select()}
								onFocus={() => setFocusedPart("minutes")}
								onChange={(e) => handleTimePartChange(e, "minutes")}
								onBlur={() => handleTimePartBlur("minutes")}
								onKeyDown={(e) => incrementTimePartChange(e, "minutes")}
								maxLength={2}
								className={"classicyTimePickerInput"}
							></input>
							{separator}
							<input
								id={`${id}_seconds`}
								tabIndex={0}
								name={`${id}_seconds`}
								type="text"
								disabled={disabled}
								value={seconds}
								onClick={(e) => e.currentTarget.select()}
								onFocus={() => setFocusedPart("seconds")}
								onChange={(e) => handleTimePartChange(e, "seconds")}
								onBlur={() => handleTimePartBlur("seconds")}
								onKeyDown={(e) => incrementTimePartChange(e, "seconds")}
								maxLength={2}
								className={"classicyTimePickerInput"}
							></input>
						</div>
						<ClassicyLittleArrows
							disabled={disabled}
							upLabel="Increment time"
							downLabel="Decrement time"
							onStep={(direction) => stepTimePart(focusedPart, direction)}
						/>
					</div>
					{hourCycle !== "h23" && (
						<ClassicyPopUpMenu
							selected={period}
							id={`${id}_ampm`}
							options={[
								{ label: periodLabels?.am ?? "am", value: "am" },
								{ label: periodLabels?.pm ?? "pm", value: "pm" },
							]}
							className={"classicyTimePickerPeriod"}
							onChangeFunc={handlePeriodChange}
							disabled={disabled}
						></ClassicyPopUpMenu>
					)}
				</div>
			);
		},
	);
