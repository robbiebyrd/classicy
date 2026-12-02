import "./ClassicyDesktopMenuWidgetTime.scss";
import "@/SystemFolder/SystemResources/Menu/ClassicyMenu.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useState,
} from "react";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { CLASSICY_PART_ATTRIBUTE } from "@/Appearance/vocabulary/ClassicyVocabulary";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	DATE_AND_TIME_MANAGER_APP_ID,
	DATE_AND_TIME_MANAGER_APP_NAME,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerManifest";
import {
	classicyCycleHour,
	classicyDateFormatOf,
	classicyHourCycle,
	classicyTimeFormatOf,
	formatClassicyShortDate,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateTimeFormats";
import { useClassicyModalMenuState } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenus";
import { useClassicyClockTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/useClassicyClockTime.internal";

// The rendered shape of the clock's moment (a Date whose UTC fields read
// the local time, `useClassicyClockTime`).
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

const daysOfWeek = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
];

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

	// The virtual clock, ticking each second and writing the store on the
	// minute, whether or not the clock is shown.
	const time = computeDisplayTime(useClassicyClockTime());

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
				id: DATE_AND_TIME_MANAGER_APP_ID,
				name: DATE_AND_TIME_MANAGER_APP_NAME,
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
