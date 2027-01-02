import { packageFiles } from "./emit/packageFiles.ts";
import {
	ArtStore,
	assembleSheet,
	mergeRules,
	type Rules,
	scopeOf,
} from "./emit/sheet.ts";
import { loadInheritedCss } from "./inherited.ts";
import {
	ConversionError,
	defaultId,
	slugOf,
	validateId,
	validateName,
} from "./naming.ts";
import { aliasBadgeRule, convertIcons } from "./parts/icons.ts";
import { PARTS } from "./parts/index.ts";
import { convertTheme } from "./parts/theme.ts";
import {
	type Converted,
	guarded,
	mergeLayouts,
	type PartModel,
	WINDOW_ROWS,
} from "./parts.ts";
import { readScheme, type SchemeSource } from "./read.ts";
import {
	approximateParts,
	type PartReport,
	REPORT_GENERATOR,
	type Report,
	unusedElements,
} from "./report.ts";
import { SCRIPTOSCOPE_VERSION, TOOL_VERSION } from "./version.ts";

export { ConversionError } from "./naming.ts";

export interface ConvertOptions {
	/** The package's id: `kaleidoscope-<slug>` when not given. */
	id?: string;
	/** The name shown for the package: the scheme's when not given. */
	name?: string;
	/** Which scheme of an archive to convert, when it holds several. */
	entry?: string;
	/** Refuses the conversion when a part is approximate. */
	strict?: boolean;
	/** The name of the scheme's file, for the report. */
	fileName?: string;
}

export interface Conversion {
	/** The package's id. */
	id: string;
	/** The name shown for the package. */
	name: string;
	/** What the package's npm name ends in. */
	slug: string;
	/** The package's files by path. */
	files: Map<string, string | Uint8Array>;
	report: Report;
	/** The rules of the sheet's `reset` and `scheme` sub-layers. */
	rules: Rules;
	/** Each converted part as the page is to draw it. */
	models: PartModel[];
}

/** Refuses an id or a name that was given, before any work is done. */
function validateOptions({ id, name }: ConvertOptions): void {
	if (id !== undefined) validateId(id);
	if (name !== undefined) validateName(name);
}

/**
 * What the scheme has and no part names: neither a row of `PARTS` nor a grow box
 * or a frame of `WINDOW_ROWS`, and no part asked for it (`asked`). It follows
 * from the rows, so what a new row names leaves the list.
 */
function elementsOfNoPart(
	{ loaded: { manifest } }: SchemeSource,
	asked: ReadonlySet<number>,
): PartReport[] {
	const named = new Set([
		...asked,
		...PARTS.flatMap(({ rows }) => rows).flatMap(({ forms, unused }) => [
			...Object.values(forms),
			...Object.values(unused),
		]),
		...WINDOW_ROWS.flatMap(({ growBox }) => growBox ?? []),
	]);
	const frames = new Set(
		WINDOW_ROWS.flatMap(({ windowType, collapsedType }) =>
			[windowType, collapsedType ?? ""].flatMap((type) =>
				Object.values(manifest.windowTypes[type]?.chrome ?? {}),
			),
		),
	);
	return unusedElements(
		Object.values(manifest.chromeElements).flatMap(
			({ sourceCicnId: id, authorLabel: label, asset }) =>
				id === undefined || named.has(id) || frames.has(asset)
					? []
					: [{ id, label }],
		),
	);
}

/**
 * Converts a scheme that `readScheme` gave, and leaves it open. Rejects with a
 * `ConversionError`; a part that fails is in the report, and does not reject.
 * Art that would give the theme a measurement the core refuses rejects with a
 * plain `Error`.
 */
export async function convertSource(
	source: SchemeSource,
	options: ConvertOptions = {},
): Promise<Conversion> {
	validateOptions(options);
	const name = (options.name ?? source.name).trim();
	validateName(name);
	const slug = slugOf(name, source.sha256);
	const id = options.id ?? defaultId(slug, source.sha256);
	validateId(id);

	const art = new ArtStore();
	const scope = scopeOf(id);
	const converted: Converted[] = [];
	const asked = new Set<number>();
	const watched: SchemeSource = {
		...source,
		element: (elementId) => {
			asked.add(elementId);
			return source.element(elementId);
		},
	};
	for (const { rows, convert } of PARTS)
		converted.push(
			await guarded(
				rows.map(({ part }) => part),
				() => convert(watched, scope, art),
			),
		);
	const {
		icons,
		systemArt,
		aliasBadgeBox,
		report: placed,
	} = convertIcons(source);
	const rules = mergeRules([
		...converted.map((each) => each.rules),
		{
			reset: "",
			scheme: aliasBadgeBox ? aliasBadgeRule(scope, aliasBadgeBox) : "",
		},
	]);
	const { theme, reports } = convertTheme(
		watched,
		converted.map((each) => each.measurements),
	);
	const report: Report = {
		generator: REPORT_GENERATOR,
		versions: { tool: TOOL_VERSION, scriptoscope: SCRIPTOSCOPE_VERSION },
		scheme: {
			name: source.name,
			// The package is written for others to read: no directory of this machine.
			file: (options.fileName ?? "").replace(/^.*[\\/]/s, "") || source.name,
			sha256: source.sha256,
		},
		package: { id, name },
		parts: [
			...converted.flatMap((each) => each.reports),
			...reports,
			...elementsOfNoPart(source, asked),
		],
		icons: placed,
	};
	if (options.strict) {
		const parts = approximateParts(report).map(({ part }) => part);
		if (parts.length > 0)
			throw new ConversionError(
				"strict",
				`These parts are approximate: ${parts.join(", ")}.`,
				{ report },
			);
	}

	const files = packageFiles({
		id,
		name,
		slug,
		sheet: assembleSheet(loadInheritedCss(), id, rules),
		art,
		theme,
		layout: mergeLayouts(converted),
		icons,
		systemArt,
		report,
	});
	const models = converted.flatMap((each) => each.models);
	return { id, name, slug, files, report, rules, models };
}

/**
 * Converts a scheme's file, or an archive that holds one, into the files of an
 * Appearance Package. Rejects with a `SchemeReadError` for bytes it cannot
 * read as a scheme, and with a `ConversionError` as `convertSource` does.
 */
export async function convertKaleidoscopeScheme(
	bytes: Uint8Array,
	options: ConvertOptions = {},
): Promise<Conversion> {
	validateOptions(options);
	const { entry, fileName } = options;
	const source = await readScheme(bytes, { entry, fileName });
	try {
		return await convertSource(source, options);
	} finally {
		source.dispose();
	}
}
