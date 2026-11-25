import "./ClassicyDateAndTimeManager.scss";
import {
	type ChangeEvent,
	type FocusEvent,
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
import { DATE_AND_TIME_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerManifest";
import {
	classicyClockOffsetHours,
	toLocalDate,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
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
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import { ClassicyDatePicker } from "@/SystemFolder/SystemResources/DatePicker/ClassicyDatePicker";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyRadioInput } from "@/SystemFolder/SystemResources/RadioInput/ClassicyRadioInput";
import { ClassicyTimePicker } from "@/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP_ID = DATE_AND_TIME_MANAGER_APP_ID;
const APP_NAME = "Date and Time Manager";
const WINDOW_ID = "DateAndTimeManager_1";

// The zones the pop-up offers, by hours east of UTC. Each value is the exact
// string a Sync stores (`String(-getTimezoneOffset() / 60)`), so a synced
// zone shows its entry; fractional offsets are labeled with a place on that
// offset all year where one exists, and the two summer-only offsets (St.
// John's, Chatham) have entries of their own (Mac OS 8.1's city list held
// Tehran, Kabul, New Delhi, Rangoon and Adelaide; re-review 1, N4). The
// whole-hour labels predate it and mix summer and standard offsets (story
// 0237-k6w).
const TIMEZONES = [
	{ label: "Pacific/Midway", value: "-11" },
	{ label: "Pacific/Honolulu", value: "-10" },
	{ label: "Pacific/Marquesas", value: "-9.5" },
	{ label: "America/Anchorage", value: "-8" },
	{ label: "America/Los_Angeles", value: "-7" },
	{ label: "America/Denver", value: "-6" },
	{ label: "America/Chicago", value: "-5" },
	{ label: "America/New_York", value: "-4" },
	{ label: "America/St_Johns", value: "-3.5" },
	{ label: "America/Halifax", value: "-3" },
	{ label: "America/St_Johns summer", value: "-2.5" },
	{ label: "America/Noronha", value: "-2" },
	{ label: "Atlantic/Cape_Verde", value: "-1" },
	{ label: "Africa/Monrovia", value: "0" },
	{ label: "Europe/London", value: "1" },
	{ label: "Europe/Amsterdam", value: "2" },
	{ label: "Europe/Athens", value: "3" },
	{ label: "Asia/Tehran", value: "3.5" },
	{ label: "Europe/Samara", value: "4" },
	{ label: "Asia/Kabul", value: "4.5" },
	{ label: "Asia/Tashkent", value: "5" },
	{ label: "Asia/Kolkata", value: "5.5" },
	{ label: "Asia/Kathmandu", value: "5.75" },
	{ label: "Asia/Dhaka", value: "6" },
	{ label: "Asia/Yangon", value: "6.5" },
	{ label: "Asia/Bangkok", value: "7" },
	{ label: "Asia/Chongqing", value: "8" },
	{ label: "Australia/Eucla", value: "8.75" },
	{ label: "Asia/Tokyo", value: "9" },
	{ label: "Australia/Darwin", value: "9.5" },
	{ label: "Australia/Brisbane", value: "10" },
	{ label: "Australia/Lord_Howe", value: "10.5" },
	{ label: "Australia/Canberra", value: "11" },
	{ label: "Pacific/Fiji", value: "12" },
	{ label: "Pacific/Chatham", value: "12.75" },
	{ label: "Pacific/Auckland", value: "13" },
	{ label: "Pacific/Chatham summer", value: "13.75" },
	{ label: "Pacific/Apia", value: "14" },
];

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
	// Narrowed to the literal union (rather than `string`) so any future
	// assignment of a non-am/pm value — e.g. reintroducing the timezone-offset
	// bug this file was fixed for — is a compile error, not a silent 12-hour
	// shift in updateSystemTime below.
	const [period] = useState<"am" | "pm">("am");
	// While a field of the pickers holds the keyboard, the time they showed
	// when it took it: the fields stop ticking while the user edits them, as
	// Mac OS 8.1's Date & Time stops (finding 1). Undefined: they follow the
	// running clock.
	const [editingFrom, setEditingFrom] = useState<Date | undefined>(undefined);

	const dateAndTimeState = useAppManager(
			(state) => state.System.Manager.DateAndTime,
		),
		desktopEventDispatch = useAppManagerDispatch();
	const windowOpen = useAppManager((state) => {
		const app = state.System.Manager.Applications.apps[APP_ID];
		const record = getAppWindow(app, WINDOW_ID);
		return app?.open === true && record !== undefined && !record.closed;
	});

	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		APP_ID,
		APP_NAME,
		appIcon,
	);
	const windowClose = useClassicyWindowClose(APP_ID);
	const editMenu = useClassicyEditMenu(APP_ID);

	const quitApp = () => {
		desktopEventDispatch(quitAppHelper(APP_ID, APP_NAME, appIcon));
	};

	const syncClock = useCallback(() => {
		desktopEventDispatch({ type: "ClassicyManagerDateTimeSync" });
	}, [desktopEventDispatch]);

	const updateSystemTime = useCallback(
		(updatedDate: Date) => {
			const state = useAppManager.getState().System.Manager.DateAndTime;

			// The pickers hold the clock's wall time in their UTC fields (`utc`).
			let hoursToSet =
				period === "am"
					? updatedDate.getUTCHours()
					: updatedDate.getUTCHours() + 12;
			if (period === "pm" && updatedDate.getUTCHours() === 12) {
				hoursToSet = 0;
			}
			// The user's input is the clock's wall time: set it on the clock's
			// own wall time (its UTC fields), in milliseconds, so a fractional
			// zone keeps its minutes and the clock's date stays, whatever day
			// UTC is on, then go back to the instant the store keeps.
			const offsetMs =
				classicyClockOffsetHours(state.timeZoneOffset) * 3_600_000;
			const wall = new Date(new Date(state.dateTime).getTime() + offsetMs);
			wall.setUTCHours(
				hoursToSet,
				updatedDate.getUTCMinutes(),
				updatedDate.getUTCSeconds(),
				0,
			);
			const date = new Date(wall.getTime() - offsetMs);
			desktopEventDispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: date,
			});
		},
		[period, desktopEventDispatch],
	);

	const updateSystemDate = (updatedDate: Date) => {
		const state = useAppManager.getState().System.Manager.DateAndTime;
		// The picker shows the clock's date in its UTC fields (`utc`): set it
		// on the clock's own wall time, in milliseconds (no whole-hour round
		// trip through setUTCHours, which drops a fractional zone's minutes),
		// in one call (no month-then-day overflow), then go back to the
		// stored instant.
		const offsetMs = classicyClockOffsetHours(state.timeZoneOffset) * 3_600_000;
		const wall = new Date(new Date(state.dateTime).getTime() + offsetMs);
		wall.setUTCFullYear(
			updatedDate.getUTCFullYear(),
			updatedDate.getUTCMonth(),
			updatedDate.getUTCDate(),
		);
		const date = new Date(wall.getTime() - offsetMs);

		desktopEventDispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: date,
		});
	};

	const updateSystemTimeZone = (e: ChangeEvent<HTMLSelectElement>) => {
		// Changing the timezone must never touch `period` — it holds the AM/PM
		// state consumed by updateSystemTime above, not a timezone offset. A
		// stray setPeriod(e.target.value) here used to write offset strings like
		// "-7" into it, which made `period === "am"` false and silently added
		// 12 hours to every subsequent time edit.
		desktopEventDispatch({
			type: "ClassicyManagerDateTimeTZSet",
			tzOffset: e.target.value,
		});
	};

	// "24" selects Military Time; "12" reverts to the AM/PM display. The internal
	// clock display functions (the menu-bar Time widget and useClassicyDateTime)
	// read System.Manager.DateAndTime.militaryTime, so toggling this flips them all.
	const updateTimeFormat = (id: string) => {
		desktopEventDispatch({
			type: "ClassicyManagerDateTimeFormatSet",
			militaryTime: id === "24",
		});
	};

	// Built from state so the selection reflects the current format and stays in
	// sync if it is changed elsewhere. ClassicyRadioInput re-seeds its checked
	// item from `inputs` whenever this array changes.
	const timeFormatInputs = [
		{ id: "12", label: "12-Hour", checked: !dateAndTimeState.militaryTime },
		{
			id: "24",
			label: "Military Time",
			checked: dateAndTimeState.militaryTime,
		},
	];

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
	const editing = windowOpen && editingFrom !== undefined;
	const runningMs = useRunningClockSecond(windowOpen && !editing);
	const pickerDate =
		editing && editingFrom
			? editingFrom
			: toLocalDate(new Date(runningMs).toISOString(), tzOffset);
	// A window closed with a field focused takes its fields with it.
	useEffect(() => {
		if (!windowOpen) setEditingFrom(undefined);
	}, [windowOpen]);
	const isInsidePickers = (
		e: FocusEvent<HTMLDivElement>,
		node: EventTarget | null,
	) => node instanceof Node && e.currentTarget.contains(node);
	const onPickersFocus = (e: FocusEvent<HTMLDivElement>) => {
		if (isInsidePickers(e, e.relatedTarget)) return;
		setEditingFrom(pickerDate);
	};
	const onPickersBlur = (e: FocusEvent<HTMLDivElement>) => {
		if (isInsidePickers(e, e.relatedTarget)) return;
		setEditingFrom(undefined);
	};

	const adjustToDisplay = (isoString: string): Date =>
		toLocalDate(isoString, tzOffset);

	const minValue = dateAndTimeState.minDateTime
		? adjustToDisplay(dateAndTimeState.minDateTime)
		: undefined;
	const maxValue = dateAndTimeState.maxDateTime
		? adjustToDisplay(dateAndTimeState.maxDateTime)
		: undefined;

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
				collapsable={false}
				initialSize={[350, 265]}
				initialPosition={[300, 50]}
				modal={false}
				appMenu={appMenu}
			>
				<div className={"classicyDateAndTimeManagerContent"}>
					{/* biome-ignore lint/a11y/noStaticElementInteractions: focus only, to know when a field of the pickers holds the keyboard; the fields are the controls */}
					<div
						className={"classicyDateAndTimeManagerRow"}
						onFocus={onPickersFocus}
						onBlur={onPickersBlur}
					>
						<div className={"classicyDateAndTimeManagerDateColumn"}>
							<ClassicyControlGroup label={"Current Date"}>
								<ClassicyDatePicker
									utc
									id={"date"}
									labelTitle={""}
									prefillValue={pickerDate}
									onChangeFunc={updateSystemDate}
									minValue={minValue}
									maxValue={maxValue}
									disabled={dateAndTimeState.dateTimeLocked}
								></ClassicyDatePicker>
							</ClassicyControlGroup>
						</div>
						<div className={"classicyDateAndTimeManagerTimeColumn"}>
							<ClassicyControlGroup label={"Current Time"}>
								<ClassicyTimePicker
									utc
									id={"time"}
									labelTitle={""}
									labelPosition="left"
									onChangeFunc={updateSystemTime}
									prefillValue={pickerDate}
									minValue={minValue}
									maxValue={maxValue}
									disabled={dateAndTimeState.dateTimeLocked}
								></ClassicyTimePicker>
							</ClassicyControlGroup>
						</div>
					</div>
					<div className={"classicyDateAndTimeManagerColumn"}>
						<ClassicyControlGroup label={"Timezone"}>
							<ClassicyPopUpMenu
								id={"timezone"}
								options={TIMEZONES}
								onChangeFunc={updateSystemTimeZone}
								selected={dateAndTimeState.timeZoneOffset?.toString()}
							/>
						</ClassicyControlGroup>
					</div>
					<div className={"classicyDateAndTimeManagerColumn"}>
						<ClassicyControlGroup label={"Time Format"}>
							<ClassicyRadioInput
								inputs={timeFormatInputs}
								name={"period_selector"}
								onClickFunc={updateTimeFormat}
							/>
						</ClassicyControlGroup>
					</div>
					<div className={"classicyDateAndTimeManagerButtonRow"}>
						<ClassicyButton
							isDefault={false}
							onClickFunc={syncClock}
							disabled={dateAndTimeState.dateTimeLocked}
						>
							Sync
						</ClassicyButton>
						<ClassicyButton isDefault={false} onClickFunc={quitApp}>
							Quit
						</ClassicyButton>
					</div>
				</div>
			</ClassicyWindow>
			{aboutWindow}
		</ClassicyApp>
	);
};
