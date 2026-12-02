import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";

/**
 * Where the file system reads "now" for the dates it stamps: Date Created
 * (`writeFile`'s `_createdOn`) and SimpleText's Date Modified. The desktop's
 * store registers Classicy's running clock here as it loads (the stored
 * `DateAndTime.dateTime` plus the real time since it was written, as the menu
 * bar's clock runs it; `ClassicyRunningClock.internal.ts`), so a file created
 * or saved while a user-set clock runs is dated on it and the two dates
 * agree. Store-free: with no clock registered, or one that gives no date, the
 * real time.
 */
export type ClassicyFileSystemClockSource = () =>
	| Date
	| string
	| number
	| undefined;

let clockSource: ClassicyFileSystemClockSource | undefined;

/** Read "now" from `source` (undefined: the real time). */
export const setClassicyFileSystemClock = (
	source: ClassicyFileSystemClockSource | undefined,
): void => {
	clockSource = source;
};

/** The source registered (tests save and restore it). */
export const getClassicyFileSystemClock = ():
	| ClassicyFileSystemClockSource
	| undefined => clockSource;

/** The time the file system stamps now: Classicy's clock, else the real time. */
export const classicyFileSystemNow = (): Date => {
	let value: ReturnType<ClassicyFileSystemClockSource>;
	try {
		value = clockSource?.();
	} catch (error) {
		classicyLog(
			"warn",
			"ClassicyFileSystem",
			"The clock gave no time; dating with the real time.",
			error,
		);
		return new Date();
	}
	if (value === undefined) return new Date();
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? new Date() : date;
};
