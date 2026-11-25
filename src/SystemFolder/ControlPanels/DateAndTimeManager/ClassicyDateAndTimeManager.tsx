import "./ClassicyDateAndTimeManager.scss";
import {
	type FocusEvent,
	Fragment,
	type FC as FunctionalComponent,
	useCallback,
	useEffect,
	useState,
} from "react";
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	ClassicyClockOptionsDialog,
	ClassicyDateFormatsDialog,
	ClassicyServerOptionsDialog,
	ClassicySetTimeZoneDialog,
	ClassicyTimeFormatsDialog,
	classicyNetworkTimeServerLabel,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeDialogs.internal";
import { DATE_AND_TIME_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerManifest";
import {
	classicyClockOffsetHours,
	toLocalDate,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import {
	classicyDateFormatOf,
	classicyHourCycle,
	classicyTimeFormatOf,
	formatClassicyShortDate,
	formatClassicyTime,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateTimeFormats";
import { useClassicyNetworkTime } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyNetworkTime.internal";
import {
	classicyCityInstantForWall,
	findClassicyTimeZoneCity,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyTimeZones";
import { APPLE_GUIDE_SHOW_TOPIC_EVENT } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import { registerAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyEditMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeWindowMenuItemHelper,
	quitAppHelper,
	quitMenuItemHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import { ClassicyDatePicker } from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { ClassicyHelpButton } from "@/SystemFolder/SystemResources/HelpButton/ClassicyHelpButton";
import { ClassicyRadioInput } from "@/SystemFolder/SystemResources/RadioInput/ClassicyRadioInput";
import { ClassicyTimePicker } from "@/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP_ID = DATE_AND_TIME_MANAGER_APP_ID;
const APP_NAME = "Date and Time Manager";
const WINDOW_ID = "DateAndTimeManager_1";

/** The Apple Guide topic the panel's Help button opens. */
export const DATE_AND_TIME_HELP_TOPIC_ID = "date-and-time";

registerAppleGuideTopic({
	id: DATE_AND_TIME_HELP_TOPIC_ID,
	title: "Date & Time",
	pages: [
		<Fragment key="date-time">
			<p>Use the Date &amp; Time control panel to set your computer's clock.</p>
			<ul>
				<li>
					Current Date and Current Time: click a part and type, or click the
					arrows. Date Formats and Time Formats set how dates and times look.
				</li>
				<li>
					Time Zone: click Set Time Zone to choose a city in your time zone.
					With "Set Daylight-Saving Time Automatically" on, the clock follows
					that city's daylight-saving time.
				</li>
			</ul>
		</Fragment>,
		<ul key="server-clock">
			<li>
				Use a Network Time Server: keep the clock set to the time server. Click
				Server Options to choose when it is set, or to set it now.
			</li>
			<li>
				Menu Bar Clock: show or hide the clock in the menu bar. Click Clock
				Options to choose what it shows.
			</li>
		</ul>,
	],
});

/** Classicy's clock as it runs, to the second (`classicyFileSystemNow`,
 * the store's running clock: the stored time plus the real time since it was
 * written, as the menu bar's clock runs it, held while paused or at a bound). */
const readRunningClockSecond = () =>
	Math.floor(classicyFileSystemNow().getTime() / 1000) * 1000;

/**
 * `readRunningClockSecond`, read at render so a window opened, a zone changed
 * or a time set shows at once; while `live`, the caller renders again each
 * time the second turns.
 */
const useRunningClockSecond = (live: boolean): number => {
	const [, setSecond] = useState(readRunningClockSecond);
	useEffect(() => {
		if (!live) return;
		setSecond(readRunningClockSecond());
		const id = setInterval(() => setSecond(readRunningClockSecond()), 250);
		return () => clearInterval(id);
	}, [live]);
	return readRunningClockSecond();
};

/** The first family of a CSS font list, unquoted ("Charcoal"). */
const firstFamily = (list: string | undefined) =>
	(list ?? "")
		.split(",")[0]
		?.trim()
		.replace(/^["']|["']$/g, "") ?? "";

type DateAndTimeDialogName = "date" | "time" | "zone" | "server" | "clock";

/**
 * The Date & Time control panel as Mac OS 8.5 lays it out (finder round 3,
 * the 8.5 audit's D16 to D23; `resources/screenshots/mac-os-8.5/date-time/85-date-time.png`): Current Date and
 * Current Time side by side, each with its Formats… button; the Time Zone
 * box, with automatic and manual daylight-saving time, the city chosen and
 * Set Time Zone…; the Use a Network Time Server box, with the server, the
 * last sync and Server Options…; the Menu Bar Clock's On / Off and Clock
 * Options…; the Help button. Each button opens 8.5's movable modal dialog.
 */
export const ClassicyDateAndTimeManager: FunctionalComponent = () => {
	const appIcon =
		useClassicyAsset(
			"icons",
			"controlPanels.dateTimeManager.dateTimeManager",
		) ?? "";
	// Display only: the app's id, record, stored menus and Quit keep APP_NAME
	// and appIcon; the menu bars title the About item at render (K-R8).
	const identity = useClassicyAppIdentity(APP_ID, {
		name: APP_NAME,
		icon: appIcon,
	});
	// While a field of the pickers holds the keyboard, what the pickers are
	// given: the time they showed when it took it, so the fields stop ticking
	// while the user edits them, as Mac OS 8.1's Date & Time stops (finding
	// 1). An edit in one picker is given to the other one only (`date` seeds
	// the date picker, `time` the time picker), so the picker being edited is
	// never re-seeded under a half-typed field, and each holds, reports and
	// is bounded on the whole date and time the panel shows (findings 1 and 5
	// of fix round 5). Undefined: both follow the running clock.
	const [held, setHeld] = useState<{ date: Date; time: Date } | undefined>(
		undefined,
	);
	const [dialog, setDialog] = useState<DateAndTimeDialogName | null>(null);

	const dateAndTimeState = useAppManager(
			(state) => state.System.Manager.DateAndTime,
		),
		desktopEventDispatch = useAppManagerDispatch();
	const windowOpen = useAppManager((state) => {
		const app = state.System.Manager.Applications.apps[APP_ID];
		const record = getAppWindow(app, WINDOW_ID);
		return app?.open === true && record !== undefined && !record.closed;
	});
	const typography = useAppManager(
		(s) => s.System.Manager.Appearance.activeTheme?.typography,
	);

	// "Use a Network Time Server" keeps the clock set while the panel is
	// installed, open or not (Server Options' update rule).
	useClassicyNetworkTime();

	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		APP_ID,
		APP_NAME,
		appIcon,
	);
	const windowClose = useClassicyWindowClose(APP_ID);
	const editMenu = useClassicyEditMenu(APP_ID);

	const syncClock = useCallback(() => {
		desktopEventDispatch({ type: "ClassicyManagerDateTimeSync" });
	}, [desktopEventDispatch]);

	const dateFormat = classicyDateFormatOf(dateAndTimeState.dateFormat);
	const timeFormat = classicyTimeFormatOf(dateAndTimeState.timeFormat);
	const city = findClassicyTimeZoneCity(dateAndTimeState.timeZoneCity);
	const autoDst = dateAndTimeState.autoDaylightSaving !== false;
	const networkTime = dateAndTimeState.networkTime;

	// Each picker reports the whole date and time the panel shows: the
	// fields it holds, and the other picker's as the panel shows them (the
	// running clock, or, while a field holds the keyboard, the time frozen
	// with every edit since). That wall time, in the pickers' UTC fields
	// (`utc`), is set on the clock as it stands, in milliseconds (a
	// fractional zone keeps its minutes), then taken back to the instant the
	// store keeps: with a city, at the offset its zone has at that wall time,
	// so a date set across a daylight-saving change keeps the time shown.
	// Nothing is read from the store's last write, which the menu bar's clock
	// makes once a minute and nothing makes without it.
	const setClockToWallTime = useCallback(
		(wall: Date) => {
			const dt = useAppManager.getState().System.Manager.DateAndTime;
			const chosen = findClassicyTimeZoneCity(dt.timeZoneCity);
			const atCity = chosen
				? classicyCityInstantForWall(
						chosen,
						wall.getTime(),
						dt.autoDaylightSaving !== false,
						dt.daylightSavingInEffect === true,
					)
				: undefined;
			const offsetMs = classicyClockOffsetHours(dt.timeZoneOffset) * 3_600_000;
			desktopEventDispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date(atCity ?? wall.getTime() - offsetMs),
			});
		},
		[desktopEventDispatch],
	);
	const updateSystemTime = (updatedDate: Date) => {
		setHeld((h) => h && { ...h, date: updatedDate });
		setClockToWallTime(updatedDate);
	};
	const updateSystemDate = (updatedDate: Date) => {
		setHeld((h) => h && { ...h, time: updatedDate });
		setClockToWallTime(updatedDate);
	};

	// Mac OS 8 HIG control-panel menu bar (audit ch. 6 §35): Apple / File / Edit.
	// The About entry is discovery data for the desktop menu bar (HIG #209):
	// ClassicyDesktopMenuBar hoists it into the Apple menu and strips it from
	// this menu before rendering, so it must stay published but never shows here.
	//
	// A divider is an item with id "spacer"; ClassicyMenu keys dividers by
	// position, so a menu may hold any number of them.
	const appMenu = [
		{
			id: `${APP_ID}_file`,
			title: "File",
			menuChildren: [
				{ ...aboutMenuItem, title: `About ${APP_NAME}` },
				{
					...closeWindowMenuItemHelper(`${APP_ID}_close_window`, () =>
						windowClose(WINDOW_ID, quitAppHelper(APP_ID, APP_NAME, appIcon)),
					),
					keyboardShortcut: "⌥W",
				},
				{ id: "spacer" },
				{
					...quitMenuItemHelper(APP_ID, APP_NAME, appIcon),
					keyboardShortcut: "⌥Q",
				},
			],
		},
		// Edit menu — this panel has date/time entry fields. Commands act on the
		// focused field; ⌘Z/⌘X/⌘C/⌘V/⌘A work natively there.
		editMenu,
	];

	// The pickers get the clock's wall time in a Date's UTC fields (their
	// `utc` mode, `toLocalDate`): a frame with no zone, so the browser's
	// offsets never apply, neither today's (a summer clock date read on a
	// winter day read an hour off) nor the date's own (a clock time inside
	// the browser zone's spring-forward hour has no local Date, and read an
	// hour later).
	const tzOffset = classicyClockOffsetHours(dateAndTimeState.timeZoneOffset);

	// What the pickers show: the clock as it runs, in its own zone, ticking
	// each second while the window is open, as 8.1's panel does; a time set,
	// a Sync or a zone chosen here shows at once (finding 1, C2: a value
	// captured when the panel mounted read the page's load time, and an edit
	// stored its stale hour and seconds). While a field holds the keyboard
	// the fields keep the time they showed when it took it, so a half-typed
	// entry is never overwritten. The pickers re-sync whenever this changes
	// (their `prefillValue`), so they need no key.
	const editing = windowOpen && held !== undefined;
	const runningMs = useRunningClockSecond(windowOpen && !editing);
	const pickerDate = toLocalDate(new Date(runningMs).toISOString(), tzOffset);
	const datePickerDate = editing && held ? held.date : pickerDate;
	const timePickerDate = editing && held ? held.time : pickerDate;
	// A window closed with a field focused takes its fields with it.
	useEffect(() => {
		if (!windowOpen) {
			setHeld(undefined);
			setDialog(null);
		}
	}, [windowOpen]);
	const isInsidePickers = (
		e: FocusEvent<HTMLDivElement>,
		node: EventTarget | null,
	) =>
		node instanceof Element &&
		node.closest(".classicyDateAndTimeManagerPicker") !== null &&
		e.currentTarget.contains(node);
	const onPickersFocus = (e: FocusEvent<HTMLDivElement>) => {
		if (!isInsidePickers(e, e.target)) return;
		if (isInsidePickers(e, e.relatedTarget)) return;
		setHeld({ date: pickerDate, time: pickerDate });
	};
	const onPickersBlur = (e: FocusEvent<HTMLDivElement>) => {
		if (!isInsidePickers(e, e.target)) return;
		if (isInsidePickers(e, e.relatedTarget)) return;
		setHeld(undefined);
	};

	const adjustToDisplay = (isoString: string): Date =>
		toLocalDate(isoString, tzOffset);

	const minValue = dateAndTimeState.minDateTime
		? adjustToDisplay(dateAndTimeState.minDateTime)
		: undefined;
	const maxValue = dateAndTimeState.maxDateTime
		? adjustToDisplay(dateAndTimeState.maxDateTime)
		: undefined;

	const lastSync = networkTime?.lastSync
		? Date.parse(networkTime.lastSync)
		: Number.NaN;
	const lastSyncText = Number.isFinite(lastSync)
		? (() => {
				const wall = toLocalDate(new Date(lastSync).toISOString(), tzOffset);
				return `Clock was last synchronized on ${formatClassicyShortDate(wall, dateFormat)} at ${formatClassicyTime(
					wall,
					{ militaryTime: dateAndTimeState.militaryTime, format: timeFormat },
				)}.`;
			})()
		: "Clock has not been synchronized.";

	const closeDialog = () => setDialog(null);
	const clockSample = (o: {
		displaySeconds: boolean;
		displayPeriod: boolean;
		displayDay: boolean;
	}) => {
		const wall = new Date(Date.UTC(1992, 0, 2, 12, 34, 56));
		const time = formatClassicyTime(wall, {
			militaryTime: dateAndTimeState.militaryTime,
			format: timeFormat,
			seconds: o.displaySeconds,
			period: o.displayPeriod,
		});
		return o.displayDay ? `Thu ${time}` : time;
	};

	return (
		<ClassicyApp
			id={APP_ID}
			name={APP_NAME}
			icon={appIcon}
			defaultWindow={"DateAndTimeManager_1"}
			showDesktopIcon={false}
			showInApplicationsFolder={false}
			addSystemMenu={true}
		>
			<ClassicyWindow
				id={WINDOW_ID}
				title={identity.name}
				appId={APP_ID}
				icon={identity.icon}
				closable={true}
				resizable={false}
				zoomable={false}
				scrollable={false}
				collapsable={true}
				// Sized by its contents: 8.5's are 364 px wide in 8.5's type;
				// Classicy's type and its am/pm pop-up set them a little wider.
				initialSize={[0, 0]}
				initialPosition={[131, 38]}
				modal={false}
				backgroundColor="var(--color-system-03)"
				appMenu={appMenu}
			>
				{/* biome-ignore lint/a11y/noStaticElementInteractions: focus only, to know when a field of the pickers holds the keyboard; the fields are the controls */}
				<div
					className={"classicyDateAndTimeManagerContent"}
					onFocus={onPickersFocus}
					onBlur={onPickersBlur}
				>
					<div className={"classicyDateAndTimeManagerRow"}>
						<ClassicyControlGroup label={"Current Date"} columns={true}>
							<div className={"classicyDateAndTimeManagerPicker"}>
								<ClassicyDatePicker
									utc
									id={"date"}
									labelTitle={""}
									prefillValue={datePickerDate}
									onChangeFunc={updateSystemDate}
									minValue={minValue}
									maxValue={maxValue}
									disabled={dateAndTimeState.dateTimeLocked}
									order={dateFormat.order}
									separator={dateFormat.separator}
									leadingZeroMonth={dateFormat.leadingZeroMonth}
									leadingZeroDay={dateFormat.leadingZeroDay}
									showCentury={dateFormat.showCentury}
								/>
							</div>
							<div className={"classicyDateAndTimeManagerButtons"}>
								<ClassicyButton onClickFunc={() => setDialog("date")}>
									Date Formats…
								</ClassicyButton>
							</div>
						</ClassicyControlGroup>
						<ClassicyControlGroup label={"Current Time"} columns={true}>
							<div className={"classicyDateAndTimeManagerPicker"}>
								<ClassicyTimePicker
									utc
									id={"time"}
									labelTitle={""}
									labelPosition="left"
									onChangeFunc={updateSystemTime}
									prefillValue={timePickerDate}
									minValue={minValue}
									maxValue={maxValue}
									disabled={dateAndTimeState.dateTimeLocked}
									hourCycle={classicyHourCycle(
										dateAndTimeState.militaryTime,
										timeFormat,
									)}
									leadingZeroHour={timeFormat.leadingZeroHour}
									separator={timeFormat.separator}
									periodLabels={{
										am: timeFormat.amString,
										pm: timeFormat.pmString,
									}}
								/>
							</div>
							<div className={"classicyDateAndTimeManagerButtons"}>
								<ClassicyButton onClickFunc={() => setDialog("time")}>
									Time Formats…
								</ClassicyButton>
							</div>
						</ClassicyControlGroup>
					</div>
					<ClassicyControlGroup label={"Time Zone"}>
						<div className={"classicyDateAndTimeManagerZone"}>
							<ClassicyCheckbox
								id={"DateAndTimeManager_dst_auto"}
								label={"Set Daylight-Saving Time Automatically"}
								checked={autoDst}
								onClickFunc={(checked) =>
									desktopEventDispatch({
										type: "ClassicyManagerDateTimeSetDaylightSaving",
										automatic: checked,
									})
								}
							/>
							<ClassicyCheckbox
								id={"DateAndTimeManager_dst_on"}
								label={"Daylight-Saving Time is in effect"}
								checked={dateAndTimeState.daylightSavingInEffect === true}
								disabled={autoDst}
								onClickFunc={(checked) =>
									desktopEventDispatch({
										type: "ClassicyManagerDateTimeSetDaylightSaving",
										inEffect: checked,
									})
								}
							/>
							<div className={"classicyDateAndTimeManagerLine"}>
								<span className={"classicyDateAndTimeManagerNote"}>
									{city
										? `${city.city} is a city in the current time zone.`
										: "The time zone has not been specified."}
								</span>
								<ClassicyButton onClickFunc={() => setDialog("zone")}>
									Set Time Zone…
								</ClassicyButton>
							</div>
						</div>
					</ClassicyControlGroup>
					<ClassicyControlGroup
						checkboxTitle={{
							id: "DateAndTimeManager_ntp",
							label: "Use a Network Time Server",
							checked: networkTime?.enabled === true,
							onClickFunc: (checked: boolean) =>
								desktopEventDispatch({
									type: "ClassicyManagerDateTimeSetNetworkTime",
									enabled: checked,
								}),
						}}
					>
						<div className={"classicyDateAndTimeManagerZone"}>
							<span className={"classicyDateAndTimeManagerServer"}>
								{`Time server: ${classicyNetworkTimeServerLabel(networkTime?.server ?? "time.apple.com")}`}
							</span>
							<div className={"classicyDateAndTimeManagerLine"}>
								<span className={"classicyDateAndTimeManagerNote"}>
									{lastSyncText}
								</span>
								<ClassicyButton
									disabled={networkTime?.enabled !== true}
									onClickFunc={() => setDialog("server")}
								>
									Server Options…
								</ClassicyButton>
							</div>
						</div>
					</ClassicyControlGroup>
					<div className={"classicyDateAndTimeManagerClock"}>
						<span
							className={"classicyDateAndTimeManagerHeading"}
							id={"DateAndTimeManager_clock_heading"}
						>
							Menu Bar Clock
						</span>
						<div className={"classicyDateAndTimeManagerLine"}>
							<ClassicyRadioInput
								name={"DateAndTimeManager_clock"}
								// The panel's own ids: a radio's id is its <input>'s DOM
								// id, which Easy Open's On / Off shared (round 3's
								// finding 2).
								inputs={[
									{
										id: "DateAndTimeManager_clock_on",
										label: "On",
										checked: dateAndTimeState.show,
									},
									{
										id: "DateAndTimeManager_clock_off",
										label: "Off",
										checked: !dateAndTimeState.show,
									},
								]}
								onClickFunc={(id) =>
									desktopEventDispatch({
										type: "ClassicyManagerDateTimeShowClock",
										show: id === "DateAndTimeManager_clock_on",
									})
								}
							/>
							<ClassicyButton onClickFunc={() => setDialog("clock")}>
								Clock Options…
							</ClassicyButton>
						</div>
					</div>
					<div className={"classicyDateAndTimeManagerHelp"}>
						<ClassicyHelpButton
							label={"Date & Time Help"}
							onClickFunc={() =>
								desktopEventDispatch({
									type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
									topicId: DATE_AND_TIME_HELP_TOPIC_ID,
								})
							}
						/>
					</div>
				</div>
			</ClassicyWindow>
			{dialog === "date" && (
				<ClassicyDateFormatsDialog
					appId={APP_ID}
					format={dateFormat}
					onCancel={closeDialog}
					onOk={(next) => {
						desktopEventDispatch({
							type: "ClassicyManagerDateTimeSetDateFormat",
							dateFormat: next,
						});
						closeDialog();
					}}
				/>
			)}
			{dialog === "time" && (
				<ClassicyTimeFormatsDialog
					appId={APP_ID}
					format={timeFormat}
					militaryTime={dateAndTimeState.militaryTime}
					onCancel={closeDialog}
					onOk={(next, clock24) => {
						desktopEventDispatch({
							type: "ClassicyManagerDateTimeSetTimeFormat",
							timeFormat: next,
							militaryTime: clock24,
						});
						closeDialog();
					}}
				/>
			)}
			{dialog === "zone" && (
				<ClassicySetTimeZoneDialog
					appId={APP_ID}
					city={dateAndTimeState.timeZoneCity ?? null}
					onCancel={closeDialog}
					onOk={(next) => {
						desktopEventDispatch({
							type: "ClassicyManagerDateTimeSetCity",
							city: next,
						});
						closeDialog();
					}}
				/>
			)}
			{dialog === "server" && networkTime && (
				<ClassicyServerOptionsDialog
					appId={APP_ID}
					networkTime={networkTime}
					setTimeNowDisabled={dateAndTimeState.dateTimeLocked}
					onSetTimeNow={syncClock}
					onCancel={closeDialog}
					onOk={(patch) => {
						desktopEventDispatch({
							type: "ClassicyManagerDateTimeSetNetworkTime",
							...patch,
						});
						closeDialog();
					}}
				/>
			)}
			{dialog === "clock" && (
				<ClassicyClockOptionsDialog
					appId={APP_ID}
					options={{
						displaySeconds: dateAndTimeState.displaySeconds,
						displayPeriod: dateAndTimeState.displayPeriod,
						displayDay: dateAndTimeState.displayDay,
						flashSeparators: dateAndTimeState.flashSeparators,
					}}
					sample={clockSample}
					fontName={firstFamily(typography?.ui)}
					fontSize={typography?.uiSize ?? 0}
					onCancel={closeDialog}
					onOk={(options) => {
						desktopEventDispatch({
							type: "ClassicyManagerDateTimeSetClockOptions",
							...options,
						});
						closeDialog();
					}}
				/>
			)}
			{aboutWindow}
		</ClassicyApp>
	);
};
