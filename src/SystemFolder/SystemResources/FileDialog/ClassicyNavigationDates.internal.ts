/**
 * The Date Modified column of a Navigation Services list (Mac OS 8.5): the
 * widest form that fits the column, as the Finder's list views pick theirs
 * (NavSvcs.5: "Wednesday, July 16, 1997, 9:05 AM", "Wed, Jul 16, 1997,
 * 9:05 AM"; observed on Infinite Mac, the Save dialog grown 80 px:
 * "3/15/23, 11:21 PM", and at its default width "3/15/23"). An item of
 * today or yesterday reads "Today" or "Yesterday" for its date, as 8.5's
 * list shows the desktop's volumes. Hand-rolled, not `Intl`, so the text is
 * the same in every locale, as `formatFinderDate`'s is.
 */

const DAYS = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
];
const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

const sameDay = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() &&
	a.getMonth() === b.getMonth() &&
	a.getDate() === b.getDate();

const time = (d: Date) => {
	const h = d.getHours() % 12 || 12;
	return `${h}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
};

/** The forms a date may take, widest first. */
export function classicyNavigationDateForms(value: Date, now: Date): string[] {
	const yesterday = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() - 1,
	);
	const relative = sameDay(value, now)
		? "Today"
		: sameDay(value, yesterday)
			? "Yesterday"
			: undefined;
	if (relative) return [`${relative}, ${time(value)}`, relative];
	const short = `${value.getMonth() + 1}/${value.getDate()}/${String(value.getFullYear()).slice(-2)}`;
	return [
		`${DAYS[value.getDay()]}, ${MONTHS[value.getMonth()]} ${value.getDate()}, ${value.getFullYear()}, ${time(value)}`,
		`${DAYS[value.getDay()].slice(0, 3)}, ${MONTHS[value.getMonth()].slice(0, 3)} ${value.getDate()}, ${value.getFullYear()}, ${time(value)}`,
		`${short}, ${time(value)}`,
		short,
	];
}

let canvas: HTMLCanvasElement | undefined;
const measure = (text: string, font: string): number | undefined => {
	if (typeof document === "undefined") return undefined;
	canvas ??= document.createElement("canvas");
	const context = canvas.getContext?.("2d");
	if (!context) return undefined;
	context.font = font;
	return context.measureText(text).width;
};

/**
 * The widest of `classicyNavigationDateForms` that fits `width` px in
 * `font`; the narrowest where nothing can be measured.
 */
export function classicyNavigationDateLabel(
	value: Date,
	now: Date,
	width: number,
	font: string,
): string {
	const forms = classicyNavigationDateForms(value, now);
	if (width > 0 && font)
		for (const form of forms) {
			const w = measure(form, font);
			if (w === undefined) break;
			if (w <= width) return form;
		}
	return forms[forms.length - 1];
}
