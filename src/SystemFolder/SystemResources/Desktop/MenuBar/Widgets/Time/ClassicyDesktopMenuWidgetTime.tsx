import "./ClassicyDesktopMenuWidgetTime.scss";
import "@/SystemFolder/SystemResources/Menu/ClassicyMenu.scss";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { CLASSICY_PART_ATTRIBUTE } from "@/Appearance/vocabulary/ClassicyVocabulary";

// Shared by the resync effect and the tick interval so the two can never
// drift into computing the rendered shape differently.
const computeDisplayTime = (localDate: Date) => ({
	year: localDate.getUTCFullYear(),
	month: localDate.getUTCMonth(),
	date: localDate.getUTCDate(),
	day: localDate.getUTCDay(),
	minutes: localDate.getUTCMinutes(),
	// The clock's own hour, 0 to 23: the 24-hour clock shows it as it is
	// (00:30 half past midnight, never noon's 12:30), and the 12-hour clock
	// maps 0 to 12 itself (`convertTo12HourPeriod`; finding 20, C15).
	hours: localDate.getUTCHours(),
	seconds: localDate.getUTCSeconds(),
	period: localDate.getUTCHours() < 12 ? " AM" : " PM",
});

import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { noteClassicyClockTick } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
import {
	classicyClockOffsetHours,
	computeAnchoredTime,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import {
	classicyCycleHour,
	classicyDateFormatOf,
	classicyHourCycle,
	classicyTimeFormatOf,
	formatClassicyShortDate,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateTimeFormats";
import { useClassicyModalMenuState } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenus";

type ClassicyDesktopMenuWidgetTimeProps = {
	/** Extra class names, merged onto the clock's `<li>` after the component's own. */
	className?: string;
	/** Inline style for the clock's `<li>`. */
	style?: CSSProperties;
};

export const ClassicyDesktopMenuWidgetTime: FunctionalComponent<
	ClassicyDesktopMenuWidgetTimeProps
> = ({ className, style }) => {
	const appIcon =
		useClassicyAsset(
			"icons",
			"controlPanels.dateTimeManager.dateTimeManager",
		) ?? "";
	const dateAndTime = useAppManager((s) => s.System.Manager.DateAndTime);
	const desktopEventDispatch = useAppManagerDispatch();

	const {
		show,
		militaryTime,
		displaySeconds,
		displayPeriod,
		displayDay,
		displayLongDay,
		flashSeparators,
	} = dateAndTime;
	// Date & Time's Time Formats and Date Formats (Mac OS 8.5): the hour
	// cycle, the hour's leading zero, the separator and the before/after-noon
	// strings, and, on a click, the short date ("11/25/26", as 8.1 and 8.5
	// show it).
	const timeFormat = classicyTimeFormatOf(dateAndTime.timeFormat);
	const dateFormat = classicyDateFormatOf(dateAndTime.dateFormat);
	const hourCycle = classicyHourCycle(militaryTime, timeFormat);

	const [showingTime, setShowingTime] = useState(true);

	const [time, setTime] = useState({
		year: new Date(dateAndTime.dateTime).getFullYear(),
		month: new Date(dateAndTime.dateTime).getMonth(),
		date: new Date(dateAndTime.dateTime).getDate(),
		day: new Date(dateAndTime.dateTime).getUTCDay(),
		minutes: new Date(dateAndTime.dateTime).getUTCMinutes(),
		hours: new Date(dateAndTime.dateTime).getUTCHours(),
		seconds: new Date(dateAndTime.dateTime).getUTCSeconds(),
		period: new Date(dateAndTime.dateTime).getUTCHours() > 12 ? " PM" : " AM",
	});

	const daysOfWeek = [
		"Sunday",
		"Monday",
		"Tuesday",
		"Wednesday",
		"Thursday",
		"Friday",
		"Saturday",
	];

	// Wall-clock anchors: virtualAnchorMsRef holds the local (tz-shifted) epoch-ms
	// when the anchor was last set; realAnchorMsRef holds Date.now() at that moment.
	const virtualAnchorMsRef = useRef<number>(
		new Date(dateAndTime.dateTime).getTime() +
			classicyClockOffsetHours(dateAndTime.timeZoneOffset) * 60 * 60 * 1000,
	);
	const realAnchorMsRef = useRef<number>(Date.now());

	const timeZoneOffsetRef = useRef(dateAndTime.timeZoneOffset);
	const prevMinutesRef = useRef(time.minutes);
	const prevSecondsRef = useRef(time.seconds);
	const pausedRef = useRef(dateAndTime.paused);
	// The clock stops at `maxDateTime`, as the store and useClassicyDateTime
	// hold it there (`boundaryLocked`); a set time below it lets it run.
	const boundaryLockedRef = useRef(dateAndTime.boundaryLocked);
	const maxDateTimeRef = useRef(dateAndTime.maxDateTime ?? null);

	// When the store changes (user sets new time/tz), reset both anchors and
	// the second/minute refs so the next tick always updates from the new baseline,
	// and update the rendered display immediately — this must not wait for the
	// tick interval, since that interval no-ops while paused.
	useEffect(() => {
		const newVirtualMs =
			new Date(dateAndTime.dateTime).getTime() +
			classicyClockOffsetHours(dateAndTime.timeZoneOffset) * 60 * 60 * 1000;
		virtualAnchorMsRef.current = newVirtualMs;
		realAnchorMsRef.current = Date.now();
		const d = new Date(newVirtualMs);
		prevSecondsRef.current = d.getUTCSeconds();
		prevMinutesRef.current = d.getUTCMinutes();
		setTime(computeDisplayTime(d));
	}, [dateAndTime.dateTime, dateAndTime.timeZoneOffset]);

	useEffect(() => {
		timeZoneOffsetRef.current = dateAndTime.timeZoneOffset;
	}, [dateAndTime.timeZoneOffset]);

	useEffect(() => {
		pausedRef.current = dateAndTime.paused;
	}, [dateAndTime.paused]);

	useEffect(() => {
		boundaryLockedRef.current = dateAndTime.boundaryLocked;
		maxDateTimeRef.current = dateAndTime.maxDateTime ?? null;
	}, [dateAndTime.boundaryLocked, dateAndTime.maxDateTime]);

	// Pause: snapshot both anchors at the current virtual moment so the formula
	// yields that frozen time on subsequent ticks.
	// Resume: reset only realAnchorMs so the clock continues from the paused instant.
	useEffect(() => {
		if (dateAndTime.paused) {
			const frozenMs =
				virtualAnchorMsRef.current + (Date.now() - realAnchorMsRef.current);
			virtualAnchorMsRef.current = frozenMs;
			realAnchorMsRef.current = Date.now();
		} else {
			realAnchorMsRef.current = Date.now();
		}
	}, [dateAndTime.paused]);

	// Poll every 250ms; evaluate anchor formula and update display only when the
	// second changes. Dispatches the global store update on minute boundaries.
	useEffect(() => {
		const intervalId = setInterval(() => {
			if (pausedRef.current || boundaryLockedRef.current) return;
			const localDate = computeAnchoredTime(
				virtualAnchorMsRef.current,
				realAnchorMsRef.current,
			);
			// Reaching the bound: store it (the reducer locks the clock there,
			// and the store's change shows it), never a second past it.
			const maxMs =
				maxDateTimeRef.current === null
					? Number.NaN
					: Date.parse(maxDateTimeRef.current);
			if (
				localDate.getTime() -
					classicyClockOffsetHours(timeZoneOffsetRef.current) * 3_600_000 >=
				maxMs
			) {
				// The clock running into it: a tick, as the minute's write is.
				noteClassicyClockTick(new Date(maxMs));
				desktopEventDispatch({
					type: "ClassicyManagerDateTimeSet",
					dateTime: new Date(maxMs),
				});
				return;
			}

			const newSeconds = localDate.getUTCSeconds();
			if (newSeconds === prevSecondsRef.current) return;
			prevSecondsRef.current = newSeconds;

			const date = new Date(
				localDate.getTime() -
					classicyClockOffsetHours(timeZoneOffsetRef.current) * 60 * 60 * 1000,
			);

			const newMinutes = localDate.getUTCMinutes();

			setTime(computeDisplayTime(localDate));

			if (newMinutes !== prevMinutesRef.current) {
				prevMinutesRef.current = newMinutes;
				// A tick, not an edit: state adapters send nothing for it.
				noteClassicyClockTick(date);
				desktopEventDispatch({
					type: "ClassicyManagerDateTimeSet",
					dateTime: date,
				});
			}
		}, 250);

		return () => clearInterval(intervalId);
	}, [desktopEventDispatch]);

	const convertToTwoDigit = (num: number) => {
		return num.toLocaleString("en-US", {
			minimumIntegerDigits: 2,
		});
	};

	// The hour in the Time Formats' cycle: 0 … 23, or 12, 1 … 11 (noon and
	// midnight at 12:00), or 0 … 11 (at 0:00), with a leading zero when
	// "Use leading zero for hour" (a 24-hour clock reads 0:30 half past
	// midnight, as Mac OS's does; finding 20 fixed 12:30).
	const hourText = (hour24: number) => {
		const shown = classicyCycleHour(hour24, hourCycle);
		return timeFormat.leadingZeroHour
			? convertToTwoDigit(shown)
			: String(shown);
	};

	const toBlink = () => {
		if (!dateAndTime.paused && flashSeparators) {
			return "textBlinker";
		}

		return;
	};

	// What the clock shows, to the minute, for assistive technology: the
	// readout without its seconds, so a focused clock is not described anew
	// every second.
	const readout = showingTime
		? [
				displayDay
					? displayLongDay
						? daysOfWeek[time.day]
						: daysOfWeek[time.day].slice(0, 3)
					: "",
				`${hourText(time.hours)}${timeFormat.separator}${convertToTwoDigit(time.minutes)}${
					!militaryTime && displayPeriod
						? ` ${time.hours < 12 ? timeFormat.amString : timeFormat.pmString}`
						: ""
				}`,
			]
				.filter(Boolean)
				.join(" ")
		: formatClassicyShortDate(
				new Date(Date.UTC(time.year, time.month, time.date)),
				dateFormat,
			);

	const toggle = () => setShowingTime((shown) => !shown);

	// Under every modal the clock stays live, a click showing the date, as
	// Mac OS 8.1's does under an alert and under a movable dialog (observed on
	// Infinite Mac). Its double-click, Classicy's way to the Date & Time
	// control panel, does nothing under a fixed modal, where the Apple menu
	// that holds the control panels is dimmed.
	const underFixedModal = useClassicyModalMenuState()?.fixed === true;
	const openDateTimeManager = () => {
		if (underFixedModal) return;
		desktopEventDispatch({
			type: "ClassicyAppOpen",
			app: {
				id: "DateAndTimeManager.app",
				name: "Date and Time Manager",
				icon: appIcon,
			},
		});
	};

	return (
		<>
			{show && (
				// biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard toggles it through its button (Enter or Space), whose click reaches this item's
				<li
					className={classNames(
						"classicyMenuItem",
						"classicyMenuItemNoImage",
						"classicyDesktopMenuTime",
						className,
					)}
					style={style}
					{...{ [CLASSICY_PART_ATTRIBUTE.part]: "clock" }}
					// A press anywhere on the clock toggles it and takes no
					// keyboard focus, as the bar's titles take none. A click shows
					// the date (or the time again); a double-click opens Date &
					// Time. The second click of a double-click opens it (its
					// `detail` is 2): the first click redraws the clock (the date
					// has fewer parts than a time without the day of the week), so
					// the browser's `dblclick`, which needs both clicks on one
					// node, never came (finder round 3). The keyboard's click
					// (Enter or Space on the button, `detail` 0) only toggles.
					onMouseDown={(e) => e.preventDefault()}
					onClick={(e) => {
						toggle();
						if (e.detail === 2) openDateTimeManager();
					}}
				>
					{/* A Tab stop, so Enter and Space toggle the date (WCAG 2.1.1,
					    which wins over Mac OS 8.1, whose menu bar had no keyboard
					    path at all): a button, whose click reaches the item's.
					    Its name says what it toggles; it is described by what it
					    shows, to the minute. */}
					<button
						type="button"
						aria-label={
							showingTime ? "Clock: show the date" : "Clock: show the time"
						}
						aria-description={readout}
					>
						{showingTime ? (
							<>
								{displayDay && (
									<span className={"classicyDesktopMenuTimeSeparatorRight"}>
										{displayLongDay
											? daysOfWeek[time.day]
											: daysOfWeek[time.day].slice(0, 3)}
									</span>
								)}
								<span> {hourText(time.hours)}</span>
								<span>
									<span className={displaySeconds ? "" : toBlink()}>
										{timeFormat.separator}
									</span>
									{convertToTwoDigit(time.minutes)}
								</span>
								{displaySeconds && (
									<>
										<span className={toBlink()}>{timeFormat.separator}</span>
										<span>{convertToTwoDigit(time.seconds)}</span>
									</>
								)}
								{!militaryTime && displayPeriod && (
									<span className={"classicyDesktopMenuTimeSeparatorLeft"}>
										{` ${time.hours < 12 ? timeFormat.amString : timeFormat.pmString}`}
									</span>
								)}
							</>
						) : (
							<span>
								{" "}
								{formatClassicyShortDate(
									new Date(Date.UTC(time.year, time.month, time.date)),
									dateFormat,
								)}
							</span>
						)}
					</button>
				</li>
			)}
		</>
	);
};
