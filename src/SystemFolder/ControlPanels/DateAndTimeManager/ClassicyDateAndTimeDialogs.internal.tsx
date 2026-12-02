import "./ClassicyDateAndTimeDialogs.scss";
import classNames from "classnames";
import { type ReactNode, type RefObject, useRef, useState } from "react";
import type { ClassicyNetworkTime } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	CLASSICY_DEFAULT_DATE_FORMAT,
	CLASSICY_DEFAULT_TIME_FORMAT,
	type ClassicyDateFormat,
	type ClassicyLongDatePart,
	type ClassicyShortDateOrder,
	type ClassicyTimeFormat,
	formatClassicyLongDate,
	formatClassicyShortDate,
	formatClassicyTime,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateTimeFormats";
import {
	CLASSICY_TIME_ZONE_CITIES,
	type ClassicyTimeZoneCity,
	classicyTimeZoneCityId,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyTimeZones";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import { ClassicyInput } from "@/SystemFolder/SystemResources/Input/ClassicyInput";
import {
	useFocusTrap,
	useKeyboardEquivalents,
} from "@/SystemFolder/SystemResources/Keyboard/useKeyboardEquivalents";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyRadioInput } from "@/SystemFolder/SystemResources/RadioInput/ClassicyRadioInput";
import { ClassicyTable } from "@/SystemFolder/SystemResources/Table/ClassicyTable";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyWindowSelfPadding } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSelfPadding";

/** What a self-padded window's frame adds to its width (its border, 1 + 1). */
const DIALOG_FRAME_WIDTH = 2;

/**
 * The movable modal dialog box each of Date & Time's buttons opens on Mac OS
 * 8.5 (the audit's D18, D19, D22, D23: titled, where 8.1's were fixed boxes
 * without a title bar): its controls, then Cancel and OK at the right, OK the
 * default (Return), Cancel on Escape and Command-period, and any buttons of
 * its own at the left (Server Options' Set Time Now).
 */
function DateAndTimeDialog({
	id,
	appId,
	title,
	className,
	onOk,
	onCancel,
	leftButtons,
	initialFocusRef,
	width,
	children,
}: {
	id: string;
	appId: string;
	title: string;
	className: string;
	/**
	 * Mac OS 8.5's width of the box, its frame included, for a box whose
	 * contents would otherwise stretch it (Set Time Zone's list); the others
	 * take their contents' width, Classicy's type being wider than 8.5's.
	 */
	width?: number;
	onOk: () => void;
	onCancel: () => void;
	leftButtons?: ReactNode;
	initialFocusRef?: RefObject<HTMLElement | null>;
	children: ReactNode;
}) {
	const contentRef = useRef<HTMLDivElement | null>(null);
	const okRef = useRef<HTMLButtonElement | null>(null);
	useKeyboardEquivalents({ onDefault: onOk, onCancel, targetRef: contentRef });
	useFocusTrap({
		ref: contentRef,
		autoFocus: true,
		initialFocusRef: initialFocusRef ?? okRef,
	});
	return (
		<ClassicyWindow
			id={id}
			appId={appId}
			className={classNames("classicyDateAndTimeDialogWindow", className)}
			title={title}
			hideIcon={true}
			closable={false}
			resizable={false}
			zoomable={false}
			collapsable={false}
			scrollable={false}
			modal={true}
			// 8.5's width, the window's border included.
			initialSize={[width === undefined ? 0 : width - DIALOG_FRAME_WIDTH, 0]}
			initialPosition={["center", "center"]}
			analyticsExclude
		>
			{/* Pads its own root, so its window is marked self-padded. */}
			<ClassicyWindowSelfPadding rootRef={contentRef}>
				<div
					ref={contentRef}
					className={"classicyDateAndTimeDialog"}
					role="dialog"
					aria-modal="true"
					aria-label={title}
				>
					{children}
					<div className={"classicyDateAndTimeDialogButtons"}>
						{leftButtons && (
							<div className={"classicyDateAndTimeDialogButtonsLeft"}>
								{leftButtons}
							</div>
						)}
						<ClassicyButton onClickFunc={onCancel}>Cancel</ClassicyButton>
						<ClassicyButton ref={okRef} isDefault={true} onClickFunc={onOk}>
							OK
						</ClassicyButton>
					</div>
				</div>
			</ClassicyWindowSelfPadding>
		</ClassicyWindow>
	);
}

/**
 * The region pop-up both formats dialogs open with. Classicy ships the U.S.
 * region's formats only; choosing it sets them again.
 */
function RegionPopUp({ id, onReset }: { id: string; onReset: () => void }) {
	return (
		<div className={"classicyDateAndTimeDialogRegion"}>
			<ClassicyPopUpMenu
				id={id}
				label={"Region:"}
				labelPosition={"left"}
				options={[{ label: "U.S.", value: "us" }]}
				selected={"us"}
				// Its one region: choosing it again puts its formats back.
				reportRepick={true}
				onChangeFunc={onReset}
			/>
		</div>
	);
}

/** Date Formats' and Time Formats' Samples: the formats on 8.5's dates. */
const SAMPLE_DATE = new Date(Date.UTC(1992, 0, 2));
const SAMPLE_MORNING = new Date(Date.UTC(1992, 0, 2, 0, 34));
const SAMPLE_AFTERNOON = new Date(Date.UTC(1992, 0, 2, 16, 56));

/** The Long Date's four places, each a part pop-up and the text after it. */
const LONG_SLOTS = ["first", "second", "third", "fourth"] as const;

const LONG_PART_LABELS: Record<ClassicyLongDatePart, string> = {
	weekday: "Weekday",
	month: "Month",
	day: "Day",
	year: "Year",
};

const SHORT_ORDER_LABELS: Record<ClassicyShortDateOrder, string> = {
	mdy: "Month/Day/Year",
	dmy: "Day/Month/Year",
	ymd: "Year/Month/Day",
	myd: "Month/Year/Day",
	dym: "Day/Year/Month",
	ydm: "Year/Day/Month",
};

export const DATE_FORMATS_DIALOG_ID = "DateAndTimeManager_date_formats";
export const TIME_FORMATS_DIALOG_ID = "DateAndTimeManager_time_formats";
export const SET_TIME_ZONE_DIALOG_ID = "DateAndTimeManager_set_time_zone";
export const SERVER_OPTIONS_DIALOG_ID = "DateAndTimeManager_server_options";
export const CLOCK_OPTIONS_DIALOG_ID = "DateAndTimeManager_clock_options";

/**
 * Date Formats (Mac OS 8.5, `resources/screenshots/mac-os-8.5/date-time/85-date-formats.png`, 438 x 307):
 * Region; Long Date's Prefix, its four parts, each with the text after it,
 * and Leading zero for day; Short Date's order, Separator and its three
 * checkboxes; the Samples. OK sets them all.
 */
export function ClassicyDateFormatsDialog({
	appId,
	format,
	onOk,
	onCancel,
}: {
	appId: string;
	format: ClassicyDateFormat;
	onOk: (format: ClassicyDateFormat) => void;
	onCancel: () => void;
}) {
	const [draft, setDraft] = useState<ClassicyDateFormat>(format);
	const set = (patch: Partial<ClassicyDateFormat>) =>
		setDraft((d) => ({ ...d, ...patch }));
	const separatorRef = useRef<HTMLInputElement | null>(null);
	// A part chosen in one pop-up trades places with the pop-up that had it,
	// so each part shows once.
	const setLongPart = (index: number, part: ClassicyLongDatePart) =>
		setDraft((d) => {
			const order = [...d.longOrder];
			const from = order.indexOf(part);
			if (from >= 0) order[from] = order[index];
			order[index] = part;
			return { ...d, longOrder: order };
		});
	const setLongSeparator = (index: number, value: string) =>
		setDraft((d) => {
			const seps = [...d.longSeparators];
			seps[index] = value.slice(0, 4);
			return { ...d, longSeparators: seps };
		});
	return (
		<DateAndTimeDialog
			id={DATE_FORMATS_DIALOG_ID}
			appId={appId}
			title={"Date Formats"}
			className={"classicyDateFormatsWindow"}
			onOk={() => onOk(draft)}
			onCancel={onCancel}
			initialFocusRef={separatorRef}
		>
			<RegionPopUp
				id={`${DATE_FORMATS_DIALOG_ID}_region`}
				onReset={() =>
					setDraft({
						...CLASSICY_DEFAULT_DATE_FORMAT,
						longOrder: [...CLASSICY_DEFAULT_DATE_FORMAT.longOrder],
						longSeparators: [...CLASSICY_DEFAULT_DATE_FORMAT.longSeparators],
					})
				}
			/>
			<div className={"classicyDateAndTimeDialogColumns"}>
				<ClassicyControlGroup label={"Long Date"} columns={true}>
					<div className={"classicyDateFormatsLong"}>
						<ClassicyInput
							id={`${DATE_FORMATS_DIALOG_ID}_prefix`}
							labelTitle={"Prefix:"}
							labelPosition={"left"}
							prefillValue={draft.longPrefix}
							onChangeFunc={(e) => set({ longPrefix: e.target.value })}
						/>
						{LONG_SLOTS.map((slot, index) => (
							<div key={slot} className={"classicyDateFormatsLongPart"}>
								<ClassicyPopUpMenu
									id={`${DATE_FORMATS_DIALOG_ID}_long_${index}`}
									options={(
										Object.keys(LONG_PART_LABELS) as ClassicyLongDatePart[]
									).map((p) => ({ value: p, label: LONG_PART_LABELS[p] }))}
									selected={draft.longOrder[index]}
									onChangeFunc={(e) =>
										setLongPart(index, e.target.value as ClassicyLongDatePart)
									}
								/>
								<ClassicyInput
									id={`${DATE_FORMATS_DIALOG_ID}_long_sep_${index}`}
									prefillValue={draft.longSeparators[index] ?? ""}
									onChangeFunc={(e) => setLongSeparator(index, e.target.value)}
								/>
							</div>
						))}
						<ClassicyCheckbox
							id={`${DATE_FORMATS_DIALOG_ID}_long_zero_day`}
							label={"Leading zero for day"}
							checked={draft.longLeadingZeroDay}
							onClickFunc={(checked) => set({ longLeadingZeroDay: checked })}
						/>
					</div>
				</ClassicyControlGroup>
				<ClassicyControlGroup label={"Short Date"} columns={true}>
					<div className={"classicyDateFormatsShort"}>
						<ClassicyPopUpMenu
							id={`${DATE_FORMATS_DIALOG_ID}_order`}
							options={(
								Object.keys(SHORT_ORDER_LABELS) as ClassicyShortDateOrder[]
							).map((o) => ({ value: o, label: SHORT_ORDER_LABELS[o] }))}
							selected={draft.order}
							onChangeFunc={(e) =>
								set({ order: e.target.value as ClassicyShortDateOrder })
							}
						/>
						<ClassicyInput
							ref={separatorRef}
							id={`${DATE_FORMATS_DIALOG_ID}_separator`}
							labelTitle={"Separator:"}
							labelPosition={"left"}
							prefillValue={draft.separator}
							onChangeFunc={(e) => {
								if (e.target.value.length > 0)
									set({ separator: e.target.value });
							}}
						/>
						<ClassicyCheckbox
							id={`${DATE_FORMATS_DIALOG_ID}_zero_day`}
							label={"Leading zero for day"}
							checked={draft.leadingZeroDay}
							onClickFunc={(checked) => set({ leadingZeroDay: checked })}
						/>
						<ClassicyCheckbox
							id={`${DATE_FORMATS_DIALOG_ID}_zero_month`}
							label={"Leading zero for month"}
							checked={draft.leadingZeroMonth}
							onClickFunc={(checked) => set({ leadingZeroMonth: checked })}
						/>
						<ClassicyCheckbox
							id={`${DATE_FORMATS_DIALOG_ID}_century`}
							label={"Show century"}
							checked={draft.showCentury}
							onClickFunc={(checked) => set({ showCentury: checked })}
						/>
					</div>
				</ClassicyControlGroup>
			</div>
			<ClassicyControlGroup label={"Samples"}>
				<div className={"classicyDateAndTimeDialogSamples"} aria-live="polite">
					<span>{formatClassicyLongDate(SAMPLE_DATE, draft)}</span>
					<span>{formatClassicyLongDate(SAMPLE_DATE, draft, true)}</span>
					<span>{formatClassicyShortDate(SAMPLE_DATE, draft)}</span>
				</div>
			</ClassicyControlGroup>
		</DateAndTimeDialog>
	);
}

/**
 * Time Formats (Mac OS 8.5, `resources/screenshots/mac-os-8.5/date-time/85-time-formats.png`, 346 x 256):
 * Region; Clock, 24 hour or 12 hour, and for the 12-hour clock noon and
 * midnight at 0:00 or 12:00; Format's Before noon, After noon and
 * Separator; Use leading zero for hour; the Samples. OK sets them all.
 */
export function ClassicyTimeFormatsDialog({
	appId,
	format,
	militaryTime,
	onOk,
	onCancel,
}: {
	appId: string;
	format: ClassicyTimeFormat;
	militaryTime: boolean;
	onOk: (format: ClassicyTimeFormat, militaryTime: boolean) => void;
	onCancel: () => void;
}) {
	const [draft, setDraft] = useState<ClassicyTimeFormat>(format);
	const [clock24, setClock24] = useState(militaryTime);
	const set = (patch: Partial<ClassicyTimeFormat>) =>
		setDraft((d) => ({ ...d, ...patch }));
	const separatorRef = useRef<HTMLInputElement | null>(null);
	return (
		<DateAndTimeDialog
			id={TIME_FORMATS_DIALOG_ID}
			appId={appId}
			title={"Time Formats"}
			className={"classicyTimeFormatsWindow"}
			onOk={() => onOk(draft, clock24)}
			onCancel={onCancel}
			initialFocusRef={separatorRef}
		>
			<RegionPopUp
				id={`${TIME_FORMATS_DIALOG_ID}_region`}
				onReset={() => {
					setDraft({ ...CLASSICY_DEFAULT_TIME_FORMAT });
					setClock24(false);
				}}
			/>
			<div className={"classicyDateAndTimeDialogColumns"}>
				<ClassicyControlGroup label={"Clock"} columns={true}>
					<ClassicyRadioInput
						name={`${TIME_FORMATS_DIALOG_ID}_clock`}
						align={"columns"}
						inputs={[
							{ id: "24", label: "24 hour", checked: clock24 },
							{ id: "12", label: "12 hour", checked: !clock24 },
						]}
						onClickFunc={(id) => setClock24(id === "24")}
					/>
					<div className={"classicyTimeFormatsNoon"}>
						<span>Noon & midnight:</span>
						<ClassicyRadioInput
							name={`${TIME_FORMATS_DIALOG_ID}_noon`}
							align={"columns"}
							disabled={clock24}
							inputs={[
								{
									id: "0:00",
									label: "0:00",
									checked: draft.noonMidnight === "0:00",
								},
								{
									id: "12:00",
									label: "12:00",
									checked: draft.noonMidnight === "12:00",
								},
							]}
							onClickFunc={(id) =>
								set({ noonMidnight: id === "0:00" ? "0:00" : "12:00" })
							}
						/>
					</div>
				</ClassicyControlGroup>
				<ClassicyControlGroup label={"Format"} columns={true}>
					<div className={"classicyTimeFormatsFormat"}>
						<ClassicyInput
							id={`${TIME_FORMATS_DIALOG_ID}_am`}
							labelTitle={"Before noon:"}
							labelPosition={"left"}
							prefillValue={draft.amString}
							onChangeFunc={(e) => set({ amString: e.target.value })}
						/>
						<ClassicyInput
							id={`${TIME_FORMATS_DIALOG_ID}_pm`}
							labelTitle={"After noon:"}
							labelPosition={"left"}
							prefillValue={draft.pmString}
							onChangeFunc={(e) => set({ pmString: e.target.value })}
						/>
						<ClassicyInput
							ref={separatorRef}
							id={`${TIME_FORMATS_DIALOG_ID}_separator`}
							labelTitle={"Separator:"}
							labelPosition={"left"}
							prefillValue={draft.separator}
							onChangeFunc={(e) => {
								if (e.target.value.length > 0)
									set({ separator: e.target.value });
							}}
						/>
					</div>
				</ClassicyControlGroup>
			</div>
			<ClassicyCheckbox
				id={`${TIME_FORMATS_DIALOG_ID}_zero_hour`}
				label={"Use leading zero for hour"}
				checked={draft.leadingZeroHour}
				onClickFunc={(checked) => set({ leadingZeroHour: checked })}
			/>
			<ClassicyControlGroup label={"Samples"}>
				<div
					className={classNames(
						"classicyDateAndTimeDialogSamples",
						"classicyTimeFormatsSamples",
					)}
					aria-live="polite"
				>
					<span>
						{formatClassicyTime(SAMPLE_MORNING, {
							militaryTime: clock24,
							format: draft,
						})}
					</span>
					<span>
						{formatClassicyTime(SAMPLE_AFTERNOON, {
							militaryTime: clock24,
							format: draft,
						})}
					</span>
				</div>
			</ClassicyControlGroup>
		</DateAndTimeDialog>
	);
}

type CityColumn = "city" | "country";

/**
 * Set Time Zone (Mac OS 8.5, `resources/screenshots/mac-os-8.5/date-time/85-set-time-zone.png`, 381 x 250):
 * "Select the closest city in your current time zone:", the cities in two
 * columns, City and Country, sorted by City and sortable by either, the
 * current city selected; a double-click or OK chooses.
 */
export function ClassicySetTimeZoneDialog({
	appId,
	city,
	onOk,
	onCancel,
}: {
	appId: string;
	city: string | null;
	onOk: (city: string) => void;
	onCancel: () => void;
}) {
	const [selected, setSelected] = useState<string | undefined>(
		city ?? undefined,
	);
	const columns = [
		{
			id: "city" as CityColumn,
			title: "City",
			accessor: (row: ClassicyTimeZoneCity) => row.city,
			sortable: true,
		},
		{
			id: "country" as CityColumn,
			title: "Country",
			accessor: (row: ClassicyTimeZoneCity) => row.country,
			sortable: true,
		},
	];
	const choose = () => {
		if (selected !== undefined) onOk(selected);
	};
	return (
		<DateAndTimeDialog
			id={SET_TIME_ZONE_DIALOG_ID}
			appId={appId}
			title={"Set Time Zone"}
			className={"classicySetTimeZoneWindow"}
			width={381}
			onOk={choose}
			onCancel={onCancel}
		>
			<p className={"classicySetTimeZonePrompt"}>
				Select the closest city in your current time zone:
			</p>
			<ClassicyTable<ClassicyTimeZoneCity>
				className={"classicySetTimeZoneList"}
				columns={columns}
				rows={[...CLASSICY_TIME_ZONE_CITIES]}
				getRowId={classicyTimeZoneCityId}
				selectionMode={"single"}
				selected={selected === undefined ? [] : [selected]}
				onSelectionChange={(ids) => setSelected(ids[0])}
				onActivateRow={(id) => onOk(id)}
				defaultSort={{ columnId: "city" }}
				stickyHeader={true}
			/>
		</DateAndTimeDialog>
	);
}

/** The Network Time Server pop-up's servers. */
export const CLASSICY_NETWORK_TIME_SERVERS = [
	{ value: "time.apple.com", label: "Apple Americas/U.S. (time.apple.com)" },
	{ value: "time.asia.apple.com", label: "Apple Asia (time.asia.apple.com)" },
	{ value: "time.euro.apple.com", label: "Apple Europe (time.euro.apple.com)" },
];

/** The server's name as the panel and the pop-up show it. */
export const classicyNetworkTimeServerLabel = (server: string) =>
	CLASSICY_NETWORK_TIME_SERVERS.find((s) => s.value === server)?.label ??
	server;

/**
 * Server Options (Mac OS 8.5, `resources/screenshots/mac-os-8.5/date-time/85-server-options.png`): the Network
 * Time Server pop-up; Update the time: automatically, when the system clock
 * is different from the time server, every N hours, or manually; Set Time
 * Now (Classicy's Sync: the clock set to the computer's time), Cancel and
 * OK.
 */
export function ClassicyServerOptionsDialog({
	appId,
	networkTime,
	setTimeNowDisabled,
	onSetTimeNow,
	onOk,
	onCancel,
}: {
	appId: string;
	networkTime: ClassicyNetworkTime;
	setTimeNowDisabled: boolean;
	onSetTimeNow: () => void;
	onOk: (patch: Partial<ClassicyNetworkTime>) => void;
	onCancel: () => void;
}) {
	const [server, setServer] = useState(networkTime.server);
	const [update, setUpdate] = useState(networkTime.update);
	const [hours, setHours] = useState(String(networkTime.everyHours));
	const everyHours = Number.parseInt(hours, 10);
	return (
		<DateAndTimeDialog
			id={SERVER_OPTIONS_DIALOG_ID}
			appId={appId}
			title={"Server Options"}
			className={"classicyServerOptionsWindow"}
			// 8.5's box, 325 px with its frame (85-server-options.png, x
			// 157-481): the automatic rule wraps onto two lines and the
			// server's name is cut, as 8.5's are (round 3's finding 7).
			width={325}
			onOk={() =>
				onOk({
					server,
					update,
					...(Number.isInteger(everyHours) && everyHours >= 1
						? { everyHours: Math.min(everyHours, 999) }
						: {}),
				})
			}
			onCancel={onCancel}
			leftButtons={
				<ClassicyButton
					onClickFunc={onSetTimeNow}
					disabled={setTimeNowDisabled}
				>
					Set Time Now
				</ClassicyButton>
			}
		>
			<ClassicyPopUpMenu
				id={`${SERVER_OPTIONS_DIALOG_ID}_server`}
				label={"Network Time Server:"}
				labelPosition={"left"}
				options={CLASSICY_NETWORK_TIME_SERVERS}
				selected={server}
				onChangeFunc={(e) => setServer(e.target.value)}
			/>
			<ClassicyControlGroup label={"Update the time:"}>
				{/* One group, so its three radios are one choice; the hours sit
				    on the "every" line, as 8.5 sets "every [24] [hours]"
				    (85-server-options.png; round 3's finding 6). */}
				<ClassicyRadioInput
					name={`${SERVER_OPTIONS_DIALOG_ID}_update`}
					align={"columns"}
					className={"classicyServerOptionsUpdate"}
					inputs={[
						{
							id: "automatic",
							label:
								"automatically, when the system clock is different from the time server",
							checked: update === "automatic",
						},
						{
							id: "every",
							label: "every",
							checked: update === "every",
							trailing: (
								<span className={"classicyServerOptionsEvery"}>
									<ClassicyInput
										id={`${SERVER_OPTIONS_DIALOG_ID}_hours`}
										prefillValue={hours}
										disabled={update !== "every"}
										onChangeFunc={(e) =>
											setHours(e.target.value.replace(/\D/g, ""))
										}
									/>
									<ClassicyPopUpMenu
										id={`${SERVER_OPTIONS_DIALOG_ID}_unit`}
										options={[{ value: "hours", label: "hours" }]}
										selected={"hours"}
										disabled={update !== "every"}
									/>
								</span>
							),
						},
						{ id: "manual", label: "manually", checked: update === "manual" },
					]}
					onClickFunc={(id) => setUpdate(id as ClassicyNetworkTime["update"])}
				/>
			</ClassicyControlGroup>
		</DateAndTimeDialog>
	);
}

/** The menu bar's display format Clock Options sets. */
export interface ClassicyClockDisplayOptions {
	displaySeconds: boolean;
	displayPeriod: boolean;
	displayDay: boolean;
	flashSeparators: boolean;
}

/**
 * Clock Options (Mac OS 8.5, `resources/screenshots/mac-os-8.5/date-time/85-clock-options.png`, 506 x 312):
 * Menu Bar Display Format's checkboxes (seconds, AM/PM, the day of the week,
 * flashing separators) set the menu bar's clock; its Sample shows it. The
 * rest is drawn as 8.5 draws it and dimmed, since Classicy has nothing for
 * it: the battery level (no battery), a custom clock color, the hourly
 * chimes (no chime sounds) and the clock's own font.
 */
export function ClassicyClockOptionsDialog({
	appId,
	options,
	sample,
	fontName,
	fontSize,
	onOk,
	onCancel,
}: {
	appId: string;
	options: ClassicyClockDisplayOptions;
	/** The menu bar clock's font, as Font Settings shows it (the theme's). */
	fontName: string;
	/** Its size in points. */
	fontSize: number;
	sample: (options: ClassicyClockDisplayOptions) => string;
	onOk: (options: ClassicyClockDisplayOptions) => void;
	onCancel: () => void;
}) {
	const [draft, setDraft] = useState(options);
	const box = (key: keyof ClassicyClockDisplayOptions, label: string) => (
		<ClassicyCheckbox
			id={`${CLOCK_OPTIONS_DIALOG_ID}_${key}`}
			label={label}
			checked={draft[key]}
			onClickFunc={(checked) => setDraft((d) => ({ ...d, [key]: checked }))}
		/>
	);
	return (
		<DateAndTimeDialog
			id={CLOCK_OPTIONS_DIALOG_ID}
			appId={appId}
			title={"Clock Options"}
			className={"classicyClockOptionsWindow"}
			onOk={() => onOk(draft)}
			onCancel={onCancel}
		>
			<div className={"classicyDateAndTimeDialogColumns"}>
				<div className={"classicyClockOptionsColumn"}>
					<ClassicyControlGroup label={"Menu Bar Display Format"}>
						<div className={"classicyClockOptionsBoxes"}>
							{box("displaySeconds", "Display the time with seconds")}
							{box("displayPeriod", "Append AM/PM to the time")}
							{box("displayDay", "Show the day of the week")}
							{box("flashSeparators", "Flash the time separators")}
							<ClassicyCheckbox
								id={`${CLOCK_OPTIONS_DIALOG_ID}_battery`}
								label={"Show the battery level"}
								checked={false}
								disabled={true}
							/>
							<ClassicyCheckbox
								id={`${CLOCK_OPTIONS_DIALOG_ID}_color`}
								label={"Use custom clock color:"}
								checked={false}
								disabled={true}
							/>
							<div className={"classicyClockOptionsSelectColor"}>
								<ClassicyButton disabled={true}>Select Color…</ClassicyButton>
							</div>
						</div>
					</ClassicyControlGroup>
					<ClassicyControlGroup label={"Sample"}>
						<div className={"classicyClockOptionsSample"} aria-live="polite">
							{sample(draft)}
						</div>
					</ClassicyControlGroup>
				</div>
				<div className={"classicyClockOptionsColumn"}>
					<ClassicyControlGroup
						checkboxTitle={{
							id: `${CLOCK_OPTIONS_DIALOG_ID}_chime`,
							label: "Chime on the hour",
							checked: false,
							disabled: true,
						}}
					>
						<div className={"classicyClockOptionsBoxes"}>
							<ClassicyCheckbox
								id={`${CLOCK_OPTIONS_DIALOG_ID}_chime_count`}
								label={"…number of times as current hour"}
								checked={false}
								disabled={true}
							/>
							<ClassicyCheckbox
								id={`${CLOCK_OPTIONS_DIALOG_ID}_chime_saver`}
								label={"…unless a screen saver is running"}
								checked={false}
								disabled={true}
							/>
							<span className={"classicyClockOptionsChimesLabel"}>
								Select Chimes
							</span>
							{[0, 1, 2, 3].map((n) => (
								<ClassicyPopUpMenu
									key={n}
									id={`${CLOCK_OPTIONS_DIALOG_ID}_chime_${n}`}
									options={[{ value: "none", label: "no chime" }]}
									selected={"none"}
									disabled={true}
								/>
							))}
						</div>
					</ClassicyControlGroup>
					<ClassicyControlGroup label={"Font Settings"}>
						<div className={"classicyClockOptionsBoxes"}>
							<ClassicyPopUpMenu
								id={`${CLOCK_OPTIONS_DIALOG_ID}_font`}
								label={"Font:"}
								labelPosition={"left"}
								options={[{ value: "system", label: fontName }]}
								selected={"system"}
								disabled={true}
							/>
							<ClassicyPopUpMenu
								id={`${CLOCK_OPTIONS_DIALOG_ID}_size`}
								label={"Size:"}
								labelPosition={"left"}
								options={[{ value: "size", label: String(fontSize) }]}
								selected={"size"}
								disabled={true}
							/>
						</div>
					</ClassicyControlGroup>
				</div>
			</div>
		</DateAndTimeDialog>
	);
}
