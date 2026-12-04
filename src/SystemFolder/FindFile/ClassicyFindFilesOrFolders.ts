/**
 * Windows 98's Find: All Files, as data (finder round 5; the package's
 * `layout.find.window` "filesOrFolders"): the window's title, the criteria
 * its three pages ask for as Find File's rows, and the results list's
 * Size and Modified text. Store-free and pure: the window
 * (`FindFilesOrFolders.internal.tsx`) and its tests share it.
 *
 * Every text is Windows 98 SE's own, read from its shell32.dll (the English
 * CD's WIN98_41.CAB): the title's strings 9236 to 9246, the status bar's
 * 9232, the Date page's pop-up 4188, the Size pop-up's 4139 and 4140, the
 * Of type list's first entry 4142 and the Look in list's 9250.
 */
import {
	type ClassicyFindCriterion,
	classicyFindDayString,
} from "@/SystemFolder/FindFile/ClassicyFindCriteria";

/** The window's title before the criteria name anything: "Find: All Files". */
export const CLASSICY_FIND_FILES_TITLE_PREFIX = "Find: ";

/** Which date the Date page's "Find all files" asks of. */
export type ClassicyFindFilesDateField = "modified" | "created" | "accessed";

/** Which of the Date page's ranges is chosen. */
export type ClassicyFindFilesDateRange = "between" | "months" | "days";

/** The Advanced page's Size is pop-up: none, At least or At most. */
export type ClassicyFindFilesSizeOperator = "" | "atLeast" | "atMost";

/** What the three pages hold. */
export type ClassicyFindFilesForm = {
	/** Name & Location's Named: names, `;` or `,` apart, wildcards allowed. */
	named: string;
	/** Name & Location's Containing text. */
	containing: string;
	/** Options ▸ Case Sensitive: Containing text as typed. */
	caseSensitive: boolean;
	/** The Date page: "All files" (false) or "Find all files" (true). */
	byDate: boolean;
	dateField: ClassicyFindFilesDateField;
	dateRange: ClassicyFindFilesDateRange;
	/** "between" its days, `YYYY-MM-DD`. */
	from: string;
	to: string;
	/** "during the previous N month(s)" and "… N day(s)". */
	months: number;
	days: number;
	/** The Advanced page's Of type: a file type, or "" for All Files and Folders. */
	ofType: string;
	sizeOperator: ClassicyFindFilesSizeOperator;
	/** Size is …'s number, in KB. */
	sizeKb: number;
};

/** The Date page's pop-up, in Windows 98's order (shell32 string 4188). */
export const CLASSICY_FIND_FILES_DATE_FIELDS: readonly {
	value: ClassicyFindFilesDateField;
	label: string;
}[] = [
	{ value: "modified", label: "Modified" },
	{ value: "created", label: "Created" },
	{ value: "accessed", label: "Last accessed" },
];

/** The Advanced page's Size is pop-up: blank, then strings 4139 and 4140. */
export const CLASSICY_FIND_FILES_SIZE_OPERATORS: readonly {
	value: ClassicyFindFilesSizeOperator;
	label: string;
}[] = [
	{ value: "", label: "" },
	{ value: "atLeast", label: "At least" },
	{ value: "atMost", label: "At most" },
];

/** Of type's first entry (string 4142). */
export const CLASSICY_FIND_FILES_ALL_TYPES = "All Files and Folders";

/**
 * The window's title (Windows 98's "Find: " and strings 9236 to 9243): what
 * the Named, Containing text and Of type criteria ask for, else "All
 * Files". `typeName` is the Of type choice's name.
 */
export const classicyFindFilesTitle = (
	form: Pick<ClassicyFindFilesForm, "named" | "containing" | "ofType">,
	typeName: string,
): string => {
	const named = form.named.trim();
	const text = form.containing;
	const typed = form.ofType !== "";
	let body: string;
	if (!typed && named === "" && text === "") body = "All Files";
	else {
		body = typed ? `Files of type ${typeName}` : "Files";
		if (named !== "") body += ` named ${named}`;
		if (text !== "") body += ` containing text ${text}`;
	}
	return `${CLASSICY_FIND_FILES_TITLE_PREFIX}${body}`;
};

/** A day `months` calendar months before `today` (the day clamped to the month's end). */
const monthsBefore = (today: Date, months: number): Date => {
	const year = today.getUTCFullYear();
	const month = today.getUTCMonth() - months;
	const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return new Date(Date.UTC(year, month, Math.min(today.getUTCDate(), last)));
};

/**
 * The rows Find File's engine searches with for a form (`today` is the
 * clock's day, `YYYY-MM-DD`): Named as the name row's names
 * (`matchesSpec`), Containing text as a contents row (`containCase` under
 * Case Sensitive), the Date page's range as a `between` row of its dates,
 * Of type as a file-type row and Size is as an `atLeast`/`atMost` row.
 * "Last accessed" asks for a date Classicy does not keep: no row, and the
 * page offers it dimmed. An empty Named asks for every name.
 */
export const classicyFindFilesCriteria = (
	form: ClassicyFindFilesForm,
	today: string,
): ClassicyFindCriterion[] => {
	const rows: ClassicyFindCriterion[] = [
		{ key: "name", operator: "matchesSpec", value: form.named },
	];
	if (form.containing !== "")
		rows.push({
			key: "contents",
			operator: form.caseSensitive ? "containCase" : "contain",
			value: form.containing,
		});
	if (form.byDate && form.dateField !== "accessed") {
		const key = form.dateField === "created" ? "dateCreated" : "dateModified";
		const day = new Date(`${today}T00:00:00Z`);
		let from = form.from;
		let to = form.to;
		if (form.dateRange === "months") {
			from = classicyFindDayString(monthsBefore(day, Math.max(0, form.months)));
			to = today;
		} else if (form.dateRange === "days") {
			from = classicyFindDayString(
				new Date(day.getTime() - Math.max(0, form.days) * 86_400_000),
			);
			to = today;
		}
		if (from > to) [from, to] = [to, from];
		rows.push({ key, operator: "between", value: `${from}..${to}` });
	}
	if (form.ofType !== "")
		rows.push({ key: "fileType", operator: "is", value: form.ofType });
	if (form.sizeOperator !== "")
		rows.push({
			key: "size",
			operator: form.sizeOperator,
			value: String(Math.max(0, form.sizeKb)),
		});
	return rows;
};

/**
 * Explorer's Size column (Windows 98 SE's shell32 string 62, "%s KB"): the
 * size in kilobytes rounded up, with thousands separators; a folder shows
 * none, an unknown size none.
 */
export const classicyFindFilesSize = (bytes: number | undefined): string =>
	bytes === undefined || bytes < 0
		? ""
		: `${Math.ceil(bytes / 1024).toLocaleString("en-US")} KB`;

/**
 * Explorer's Modified column: Windows 98's short date and time (its
 * default "M/d/yy" and "h:mm tt"), in Classicy's clock (`date` already in
 * the clock's frame, read as UTC).
 */
export const classicyFindFilesDate = (date: Date | undefined): string => {
	if (!date) return "";
	const hours = date.getUTCHours();
	const minutes = String(date.getUTCMinutes()).padStart(2, "0");
	const year = String(date.getUTCFullYear() % 100).padStart(2, "0");
	return `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${year} ${
		hours % 12 === 0 ? 12 : hours % 12
	}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
};

/** The status bar's count (string 9232). */
export const classicyFindFilesFound = (count: number): string =>
	`${count} file(s) found`;

/** The status bar's second part once a search ends (string 4126). */
export const CLASSICY_FIND_FILES_MONITORING = "Monitoring New Items";

/**
 * Look in's "Local hard drives (…)" (string 9250), its disks `;` apart, each
 * by its shown name (`classicyDriveDisplayName`); a name ending in a drive
 * letter in parentheses (Windows 98's "(C:)", "Work (C:)") gives its letter
 * alone, as Windows lists them ("Local hard drives (C:)").
 */
export const classicyFindFilesLocalDrives = (
	disks: readonly string[],
): string =>
	`Local hard drives (${disks
		.map((disk) => /\(([A-Za-z]:)\)$/.exec(disk)?.[1] ?? disk)
		.join(";")})`;
