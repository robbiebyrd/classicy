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
	type KeyboardEvent,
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

	const openDateTimeManager = () => {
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
				<li
					className={classNames(
						"classicyMenuItem",
						"classicyMenuItemNoImage",
						"classicyDesktopMenuTime",
						className,
					)}
					style={style}
					{...{ [CLASSICY_PART_ATTRIBUTE.part]: "clock" }}
					// A click shows the date (or the time again); a double-click
					// opens Date & Time. The second click of a double-click opens
					// it (its `detail` is 2): the first click redraws the clock
					// (the date has fewer parts than a time without the day of
					// the week), so the browser's `dblclick`, which needs both
					// clicks on one node, never came (finder round 3).
					onClick={(e) => {
						setShowingTime(!showingTime);
						if (e.detail === 2) openDateTimeManager();
					}}
					onKeyDown={(e: KeyboardEvent) => {
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							setShowingTime(!showingTime);
						}
					}}
				>
					{showingTime ? (
						<div>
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
						</div>
					) : (
						<div>
							<span>
								{" "}
								{formatClassicyShortDate(
									new Date(Date.UTC(time.year, time.month, time.date)),
									dateFormat,
								)}
							</span>
						</div>
					)}
				</li>
			)}
		</>
	);
};
