import type { Check } from "./check.ts";

/** What marks a `report.json` as this tool's. */
export const REPORT_GENERATOR = "@classicy/kaleidoscope-converter";

const STATUSES = [
	"exact",
	"approximate",
	"unchecked",
	"not-converted",
	"unused",
] as const;

/**
 * What became of a part. `unchecked`: converted, with no drawing of
 * Scriptoscope's to compare it with. `not-converted`: it keeps Platinum's look.
 * `unused`: a form that the scheme has and Classicy does not draw, or elements
 * that no part reads.
 */
export type PartStatus = (typeof STATUSES)[number];

export interface PartReport {
	/**
	 * The part's name; an unused form is `<part>#<form>`, and elements of no part
	 * are `other-elements#<first id>..<last id>`.
	 */
	part: string;
	status: PartStatus;
	reason?: string;
	/** Over all the sizes checked. Left out where nothing was compared. */
	differingPixels?: number;
	checkedSizes?: string[];
}

/** What a converted package's `report.json` holds. */
export interface Report {
	generator: typeof REPORT_GENERATOR;
	versions: { tool: string; scriptoscope: string };
	scheme: { name: string; file: string; sha256: string };
	package: { id: string; name: string };
	parts: PartReport[];
	/** Every icon id of the scheme once, each list sorted by id. */
	icons: {
		/** On a declaration of the icon tree, or registered as system art. */
		declared: { id: number; paths: string[]; systemArt: string | null }[];
		/** Under the package's own key. */
		own: { id: number; key: string }[];
		/** Control art kept in icon resources, which is not registered. */
		controlArt: number[];
		/**
		 * Badges that are no system art, because their picture has no mask and
		 * would hide the icon under it: Platinum's stay. They are in `own` too.
		 */
		badgesWithoutMask?: number[];
	};
}

/**
 * System art that a converted package registers and nothing draws under it. The
 * core does not draw the four badges. It draws the open folder in the folder
 * pop-up of the Standard File dialog only, and a converted package inherits
 * Platinum's `fileDialog.kind: "navigation"`, which has no such pop-up.
 */
export const UNDRAWN_SYSTEM_ART: readonly string[] = [
	"sharedBadge",
	"mountedBadge",
	"lockedBadge",
	"scriptBadge",
	"openFolderIcon",
];

/**
 * A part's report from its checks: approximate when one of them is, with the
 * first reason given, and exact otherwise. The pixels are added up and each
 * size is named once; both are left out when no size was checked.
 */
export function partReport(part: string, checks: Check[]): PartReport {
	const approximate = checks.filter((check) => check.status === "approximate");
	const report: PartReport = {
		part,
		status: approximate.length > 0 ? "approximate" : "exact",
	};
	const reason = approximate.find((check) => check.reason)?.reason;
	if (reason) report.reason = reason;
	const sizes = new Set(checks.flatMap((check) => check.checkedSizes));
	if (sizes.size > 0) {
		report.differingPixels = checks.reduce(
			(sum, check) => sum + check.differingPixels,
			0,
		);
		report.checkedSizes = [...sizes];
	}
	return report;
}

/** The names that begin the report of elements that belong to no part. */
const OTHER_ELEMENTS = "other-elements";
/** Kaleidoscope keeps the elements of one kind in blocks of ids this long. */
const ID_BLOCK = 16;
const LABELS = 3;
const LABEL_LENGTH = 40;

/** A label of a scheme's author as text of one line, `null` when it is none. */
function readable(label: string | null | undefined): string | null {
	const text = (label ?? "").replace(/[\p{C}\ufffd]+/gu, " ").trim();
	if (!/\p{L}{2}/u.test(text)) return null;
	const letters = [...text];
	return letters.length > LABEL_LENGTH
		? `${letters.slice(0, LABEL_LENGTH - 1).join("")}…`
		: text;
}

/**
 * The elements of a scheme that no part reads, one report for each run of ids
 * near one another: an older scheme has over a hundred.
 */
export function unusedElements(
	elements: readonly { id: number; label?: string | null }[],
): PartReport[] {
	const runs: { id: number; label?: string | null }[][] = [];
	for (const element of elements.toSorted((a, b) => a.id - b.id)) {
		const run = runs.at(-1);
		const last = run?.at(-1);
		if (run && last && element.id - last.id <= ID_BLOCK) run.push(element);
		else runs.push([element]);
	}
	return runs.map((run) => {
		const [first, last] = [run[0].id, run[run.length - 1].id];
		const labels = new Set(
			run.map(({ label }) => readable(label)).filter((label) => label !== null),
		);
		const named = [...labels].slice(0, LABELS).map((label) => `"${label}"`);
		const count =
			run.length === 1
				? "an element that no part reads"
				: `${run.length} elements that no part reads`;
		return {
			part: `${OTHER_ELEMENTS}#${first === last ? first : `${first}..${last}`}`,
			status: "unused",
			reason: [
				count,
				...(named.length > 0
					? [`${run.length === 1 ? "" : "among them "}${named.join(", ")}`]
					: []),
			].join(", "),
		};
	});
}

/** The parts that `--strict` refuses. */
export function approximateParts(report: Report): PartReport[] {
	return report.parts.filter((each) => each.status === "approximate");
}

/** One line of plain text: a scheme's name may hold any control character. */
const plain = (text: string): string => text.replace(/\p{Cc}+/gu, " ").trim();

/**
 * The report in words, for the terminal: the scheme and the package's id, the
 * count of each status, then a line for each part that is approximate,
 * unchecked or not converted, and one for the badges that were not registered.
 */
export function summarize(report: Report): string {
	const withStatus = (status: PartStatus) =>
		report.parts.filter((each) => each.status === status);
	const listed = (["approximate", "unchecked", "not-converted"] as const)
		.flatMap(withStatus)
		.map(({ part, status, reason, differingPixels }) => {
			const why = reason ? `: ${plain(reason)}` : "";
			const count = differingPixels
				? ` (pixels that differ: ${differingPixels})`
				: "";
			return `${status}: ${part}${why}${count}`;
		});
	const badges = report.icons.badgesWithoutMask;
	return [
		`${plain(report.scheme.name)} (${report.package.id})`,
		STATUSES.map((each) => `${withStatus(each).length} ${each}`).join(", "),
		...listed,
		...(badges?.length
			? [
					`not registered: badges ${badges.join(", ")}: the picture has no mask and would hide the icon under it`,
				]
			: []),
	].join("\n");
}

/**
 * Whether a parsed `report.json` is this tool's, of any version: only its
 * generator is read.
 */
export function isConverterReport(value: unknown): value is Report {
	return (
		typeof value === "object" &&
		value !== null &&
		"generator" in value &&
		value.generator === REPORT_GENERATOR
	);
}
