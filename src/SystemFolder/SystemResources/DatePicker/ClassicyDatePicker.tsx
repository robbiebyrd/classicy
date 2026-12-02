import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	ClassicyControlLabel,
	type ClassicyControlLabelSize,
	type ClassicyLabelPosition,
	labelPositionClass,
} from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import "./ClassicyDatePicker.scss";
import classNames from "classnames";
import {
	type ChangeEvent,
	type CSSProperties,
	type ForwardedRef,
	Fragment,
	type FC as FunctionalComponent,
	forwardRef,
	type KeyboardEvent,
	type MouseEvent,
	type MutableRefObject,
	useEffect,
	useRef,
	useState,
} from "react";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import {
	validateDayOfMonth,
	validateMonth,
} from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePickerUtils";
import { ClassicyLittleArrows } from "@/SystemFolder/SystemResources/LittleArrows/ClassicyLittleArrows";

type ClassicyDatePart = "month" | "day" | "year";

// A Date's date fields: the browser's local ones, or (`utc`) its UTC ones,
// taken as given with no zone or daylight-saving change.
const fieldFullYear = (d: Date, utc: boolean) =>
	utc ? d.getUTCFullYear() : d.getFullYear();
const fieldMonth = (d: Date, utc: boolean) =>
	utc ? d.getUTCMonth() : d.getMonth();
const fieldDate = (d: Date, utc: boolean) =>
	utc ? d.getUTCDate() : d.getDate();
const setFieldDate = (d: Date, v: number, utc: boolean) =>
	utc ? d.setUTCDate(v) : d.setDate(v);

/**
 * Moves `d` to `year` and `month0` (0-11) with its day kept inside that month
 * (January 31 a month on reads February 28, never March 3; February 29 a
 * year on, February 28), in one call so no setter rolls into the next
 * month. Returns the day kept (findings 37, C16).
 */
const moveToFieldYearMonth = (
	d: Date,
	year: number,
	month0: number,
	utc: boolean,
): number => {
	const day = validateDayOfMonth(fieldDate(d, utc), month0 + 1, year);
	if (utc) d.setUTCFullYear(year, month0, day);
	else d.setFullYear(year, month0, day);
	return day;
};

/**
 * The year as the field shows it: its last two digits, as Mac OS 8.1's
 * default short date does ("11/25/26"; Date Formats with Show century off,
 * finding 21), or all of it with `showCentury`.
 */
const yearText = (fullYear: number, showCentury: boolean) =>
	showCentury
		? fullYear.toString()
		: String(((fullYear % 100) + 100) % 100).padStart(2, "0");

/** A month or a day, with a leading zero when `on` (Date Formats). */
const zeroPadded = (n: number, on: boolean) =>
	on ? String(n).padStart(2, "0") : String(n);

interface ClassicyDatePickerProps {
	/**
	 * Base id. The month, day and year fields get `${id}_month`, `${id}_day`
	 * and `${id}_year`, and the label `${id}_label`. The label points at the
	 * month field, and the fields form a group labeled by it.
	 */
	id: string;
	/** Called with the new (range-clamped) `Date` after every edit or step. */
	onChangeFunc?: (date: Date) => void;
	/** Visible label text. Omit for no label. */
	labelTitle?: string;
	/** Label text size. Defaults to `"medium"`. */
	labelSize?: ClassicyControlLabelSize;
	/** Where the label sits relative to the field. Defaults to `"above"`. */
	labelPosition?: ClassicyLabelPosition;
	/**
	 * @deprecated Has no effect: the fields always show a date. Removed in the
	 * next major version.
	 */
	placeholder?: string;
	/**
	 * The date to show. Defaults to the Classicy virtual clock
	 * (`System.Manager.DateAndTime.dateTime`). The field re-syncs whenever a
	 * different date is passed.
	 */
	prefillValue?: Date;
	/** Disables the fields and little arrows (and dims the label). Defaults to `false`. */
	disabled?: boolean;
	/** Dims the label independently of the fields. Defaults to `disabled`. */
	labelDisabled?: boolean;
	/**
	 * @deprecated Has no effect: Mac OS 8 clock controls have no default state. Still adds the `classicyDatePickerDefault` class
	 * for any host styling that targets it; removed in the next major version.
	 */
	isDefault?: boolean;
	/** Forwarded to the month field (the first field). */
	ref?: ForwardedRef<HTMLInputElement>;
	/** Earliest allowed date; earlier edits snap to it. */
	minValue?: Date;
	/** Latest allowed date; later edits snap to it. */
	maxValue?: Date;
	/**
	 * Read and write the Date's UTC fields instead of the browser's local
	 * ones, so the date shown is taken as given, with no zone and no
	 * daylight-saving change. Give `prefillValue`, `minValue` and `maxValue`
	 * in that frame (Date & Time passes Classicy's clock's wall time this
	 * way, `toLocalDate`). Without `prefillValue` the seed is the virtual
	 * clock's instant, read in UTC. Defaults to `false`.
	 */
	utc?: boolean;
	/**
	 * Show the year with its century ("2026") instead of its last two digits
	 * ("26"), Mac OS's Date Formats "Show century" setting. Defaults to
	 * `false`, as Mac OS 8.1's short date: two digits typed are a year of the
	 * century the date is in (27 in 2026 is 2027), and a step moves the whole
	 * year (99 up reads 00 of the next century).
	 */
	showCentury?: boolean;
	/**
	 * The fields' order, Mac OS's Date Formats Short Date pop-up: `"mdy"`
	 * (Month/Day/Year, the default), `"dmy"`, `"ymd"`, `"myd"`, `"dym"` or
	 * `"ydm"`.
	 */
	order?: "mdy" | "dmy" | "ymd" | "myd" | "dym" | "ydm";
	/** The text between the fields, Date Formats' Separator. Defaults to `"/"`. */
	separator?: string;
	/** Show the month with a leading zero ("03"). Defaults to `false`. */
	leadingZeroMonth?: boolean;
	/** Show the day with a leading zero ("05"). Defaults to `false`. */
	leadingZeroDay?: boolean;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
}

/**
 * The `<input type="date">` equivalent: a Mac OS 8 clock control (HIGOS8
 * Ch.2 "Clock Controls", p.36) — month / day / year edit fields with shared
 * little arrows. Click a field to select it; Up/Down (or the arrows) step the
 * focused part, with the day kept valid for the month and year.
 *
 * The control keeps its own date: it seeds from `prefillValue` (else the
 * Classicy virtual clock in the store, so it must render inside
 * `ClassicyAppManagerProvider`) and reports every change through
 * `onChangeFunc`, clamped to `minValue`/`maxValue`. Pair it with
 * `ClassicyTimePicker` for a full date and time.
 */
export const ClassicyDatePicker: FunctionalComponent<ClassicyDatePickerProps> =
	forwardRef<HTMLInputElement, ClassicyDatePickerProps>(
		function ClassicyDatePicker(
			{
				id,
				labelTitle,
				labelSize = "medium",
				labelPosition = "above",
				prefillValue,
				disabled = false,
				labelDisabled,
				isDefault,
				onChangeFunc,
				minValue,
				maxValue,
				utc = false,
				showCentury = false,
				order = "mdy",
				separator = "/",
				leadingZeroMonth = false,
				leadingZeroDay = false,
				className,
				style,
			},
			ref,
		) {
			const dateTime = useAppManager(
				(s) => s.System.Manager.DateAndTime.dateTime,
			);
			// The month and day as the fields show them (Date Formats'
			// leading zeros); a field being typed in keeps what is typed.
			const monthText = (month1: number) =>
				zeroPadded(month1, leadingZeroMonth);
			const dayText = (day: number) => zeroPadded(day, leadingZeroDay);

			// `prefillValue` (matching TimePicker's API) overrides the shared
			// date/time store as the field's seed value.
			const seed = prefillValue ?? new Date(dateTime);

			const yearRef = useRef<HTMLInputElement>(null);
			const monthRef = useRef<HTMLInputElement>(null);
			const dayRef = useRef<HTMLInputElement>(null);

			// Merge the internal month-field ref with the forwarded ref so callers
			// can focus/measure the control (previously the ref was ignored).
			const setMonthRef = (node: HTMLInputElement | null) => {
				monthRef.current = node;
				if (typeof ref === "function") {
					ref(node);
				} else if (ref) {
					(ref as MutableRefObject<HTMLInputElement | null>).current = node;
				}
			};

			const [selectedDate, setSelectedDate] = useState<Date>(
				() => new Date(seed),
			);
			const [month, setMonth] = useState<string>(() =>
				monthText(fieldMonth(new Date(seed), utc) + 1),
			);
			const [day, setDay] = useState<string>(() =>
				dayText(fieldDate(new Date(seed), utc)),
			);
			const [year, setYear] = useState<string>(() =>
				yearText(fieldFullYear(new Date(seed), utc), showCentury),
			);
			// Which field the visible little-arrows (and Up/Down keys) act on.
			const [focusedPart, setFocusedPart] = useState<ClassicyDatePart>("month");

			// Re-sync when the parent passes a different date (#312), as
			// ClassicyInput and ClassicySpinner do with their initial values.
			// Keyed on the timestamp, so a new Date for the same moment (a
			// parent re-render) leaves the user's edits alone.
			const prefillTime = prefillValue?.getTime();
			useEffect(() => {
				if (prefillTime === undefined) return;
				const next = new Date(prefillTime);
				setSelectedDate(next);
				setMonth(zeroPadded(fieldMonth(next, utc) + 1, leadingZeroMonth));
				setDay(zeroPadded(fieldDate(next, utc), leadingZeroDay));
				setYear(yearText(fieldFullYear(next, utc), showCentury));
			}, [prefillTime, utc, showCentury, leadingZeroMonth, leadingZeroDay]);

			const selectText = (e: MouseEvent<HTMLInputElement>) => {
				e.currentTarget.focus();
				e.currentTarget.select();
			};

			const clampDate = (date: Date): Date => {
				if (minValue !== undefined && date.getTime() < minValue.getTime())
					return new Date(minValue.getTime());
				if (maxValue !== undefined && date.getTime() >= maxValue.getTime())
					return new Date(maxValue.getTime());
				return date;
			};

			const handleDateChange = (date: Date) => {
				const clamped = clampDate(date);
				if (clamped !== date) {
					setSelectedDate(clamped);
					setMonth(monthText(fieldMonth(clamped, utc) + 1));
					setDay(dayText(fieldDate(clamped, utc)));
					setYear(yearText(fieldFullYear(clamped, utc), showCentury));
				}
				if (onChangeFunc) {
					onChangeFunc(clamped);
				}
			};

			const handleDatePartChange = (
				e: ChangeEvent<HTMLInputElement>,
				part: "month" | "day" | "year",
			) => {
				let inputValue = parseInt(e.currentTarget.value, 10);

				if (Number.isNaN(inputValue)) {
					return;
				}

				const updatedDate = new Date(selectedDate);

				const fullYear = fieldFullYear(updatedDate, utc);
				switch (part) {
					case "month": {
						inputValue--;
						if (inputValue < 0 || inputValue > 11) {
							setMonth("1");
							return;
						}
						const kept = moveToFieldYearMonth(
							updatedDate,
							fullYear,
							inputValue,
							utc,
						);
						setMonth(e.currentTarget.value);
						setDay(dayText(kept));
						break;
					}
					case "day":
						inputValue = validateDayOfMonth(
							inputValue,
							fieldMonth(updatedDate, utc) + 1,
							fullYear,
						);
						setFieldDate(updatedDate, inputValue, utc);
						setDay(e.currentTarget.value);
						break;
					case "year": {
						if (inputValue < 0) {
							return;
						}
						// Two digits are a year of the date's own century.
						const typedYear = showCentury
							? inputValue
							: Math.floor(fullYear / 100) * 100 + (inputValue % 100);
						const kept = moveToFieldYearMonth(
							updatedDate,
							typedYear,
							fieldMonth(updatedDate, utc),
							utc,
						);
						setYear(e.currentTarget.value);
						setDay(dayText(kept));
						break;
					}
				}

				setSelectedDate(updatedDate);
				handleDateChange(updatedDate);
			};

			// Shared increment core: used by both the Up/Down keys and the visible
			// little-arrows widget so mouse-only users can adjust the date too.
			const stepDatePart = (part: ClassicyDatePart, direction: 1 | -1) => {
				const updatedDate = new Date(selectedDate);

				const fullYear = fieldFullYear(updatedDate, utc);
				const currentMonth0 = fieldMonth(updatedDate, utc);

				switch (part) {
					case "month": {
						const nextMonth = validateMonth(currentMonth0 + 1 + direction);
						const kept = moveToFieldYearMonth(
							updatedDate,
							fullYear,
							nextMonth - 1,
							utc,
						);
						setMonth(monthText(nextMonth));
						setDay(dayText(kept));
						break;
					}
					case "day": {
						const currentDay = validateDayOfMonth(
							fieldDate(updatedDate, utc) + direction,
							currentMonth0 + 1,
							fullYear,
						);
						setFieldDate(updatedDate, currentDay, utc);
						setDay(dayText(currentDay));
						break;
					}
					case "year": {
						const nextYear = fullYear + direction;
						const kept = moveToFieldYearMonth(
							updatedDate,
							nextYear,
							currentMonth0,
							utc,
						);
						setYear(yearText(nextYear, showCentury));
						setDay(dayText(kept));
						break;
					}
				}

				setSelectedDate(updatedDate);
				handleDateChange(updatedDate);
			};

			// Leaving a field shows the date it holds (a day typed past the
			// month's end reads the day kept, two year digits the year's
			// two). Every valid keystroke was reported on change, so leaving
			// reports nothing: a field left as it was never sets the date.
			const handleDatePartBlur = (part: ClassicyDatePart) => {
				if (part === "month")
					setMonth(monthText(fieldMonth(selectedDate, utc) + 1));
				else if (part === "day") setDay(dayText(fieldDate(selectedDate, utc)));
				else setYear(yearText(fieldFullYear(selectedDate, utc), showCentury));
			};

			const incrementDatePartChange = (
				e: KeyboardEvent<HTMLInputElement>,
				part: ClassicyDatePart,
			) => {
				if (e.key === "ArrowDown") stepDatePart(part, -1);
				else if (e.key === "ArrowUp") stepDatePart(part, 1);
			};

			return (
				<div
					className={classNames(
						"classicyDatePickerHolder",
						labelPositionClass(labelPosition),
						className,
					)}
					style={style}
				>
					{labelTitle && (
						<ClassicyControlLabel
							id={`${id}_label`}
							label={labelTitle}
							labelFor={`${id}_month`}
							labelSize={labelSize}
							disabled={labelDisabled ?? disabled}
						></ClassicyControlLabel>
					)}
					{/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings its own border, padding and min-width rules into this flex row; role="group" names the fields without them */}
					<div
						className="classicyDatePickerField classicyLittleArrowsGroup"
						role="group"
						aria-labelledby={labelTitle ? `${id}_label` : undefined}
					>
						<div
							className={classNames(
								"classicyDatePicker",
								isDefault ? "classicyDatePickerDefault" : "",
								// The frame's state, for a package's disabled look.
								classicyStateClasses({ disabled }),
							)}
						>
							{order.split("").map((key, index) => (
								<Fragment key={key}>
									{index > 0 && separator}
									{key === "m" ? (
										<input
											id={`${id}_month`}
											tabIndex={0}
											onChange={(e) => handleDatePartChange(e, "month")}
											onBlur={() => handleDatePartBlur("month")}
											onKeyDown={(e) => incrementDatePartChange(e, "month")}
											onClick={selectText}
											onFocus={() => setFocusedPart("month")}
											name={`${id}_month`}
											type="text"
											ref={setMonthRef}
											disabled={disabled}
											value={month}
											maxLength={2}
											className={"classicyDatePickerInputShort"}
										></input>
									) : key === "d" ? (
										<input
											id={`${id}_day`}
											tabIndex={0}
											onChange={(e) => handleDatePartChange(e, "day")}
											onBlur={() => handleDatePartBlur("day")}
											onKeyDown={(e) => incrementDatePartChange(e, "day")}
											onClick={selectText}
											onFocus={() => setFocusedPart("day")}
											name={`${id}_day`}
											type="text"
											ref={dayRef}
											disabled={disabled}
											value={day}
											maxLength={2}
											className={"classicyDatePickerInputShort"}
										></input>
									) : (
										<input
											id={`${id}_year`}
											tabIndex={0}
											onClick={selectText}
											onFocus={() => setFocusedPart("year")}
											onChange={(e) => handleDatePartChange(e, "year")}
											onBlur={() => handleDatePartBlur("year")}
											onKeyDown={(e) => incrementDatePartChange(e, "year")}
											name={`${id}_year`}
											type="text"
											ref={yearRef}
											disabled={disabled}
											value={year}
											maxLength={showCentury ? 4 : 2}
											className={
												showCentury
													? "classicyDatePickerInputLong"
													: "classicyDatePickerInputShort"
											}
										></input>
									)}
								</Fragment>
							))}
						</div>
						<ClassicyLittleArrows
							disabled={disabled}
							upLabel="Increment date"
							downLabel="Decrement date"
							onStep={(direction) => stepDatePart(focusedPart, direction)}
						/>
					</div>
				</div>
			);
		},
	);
