import { z } from "zod";
import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import { CLASSICY_ASSET_VARIANT_NAME } from "@/Appearance/ClassicyAssetRegistry";
import { classicyWallpaperFilename } from "@/Appearance/ClassicyWallpaperIndex";
import {
	isPlainClassicyWallpaperFile,
	parseClassicyWallpaperReference,
} from "@/Appearance/ClassicyWallpaperSource.internal";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	CLASSICY_THEME_FONT_SIZE_MAX,
	CLASSICY_THEME_FONT_SIZE_MIN,
	isClassicyFontSizeMeasurementKey,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFontSizes";
import {
	CLASSICY_MEASUREMENT_NAME,
	CLASSICY_DEFAULT_THEME_METRICS as METRICS,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";
import { getClassicySoundPack } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";

/**
 * Runtime schema for `ClassicyTheme`, used wherever a theme arrives from
 * outside the build: an imported theme file, a `ClassicyDesktopImportTheme`
 * payload, or a theme a host hands to `ClassicyDesktopLoadThemes`.
 *
 * Unknown keys are tolerated and STRIPPED (zod's default object behavior),
 * so a file written by a newer build that adds an optional field still loads
 * here, but nothing undeclared ever reaches the store. Types are strict. The
 * one open map is `measurements`: a family the schema does not name is an
 * Appearance Package's (`controlStrip`, …) and is kept, but only as a record
 * of measurements.
 *
 * Every string a theme carries ends up in a CSS custom property on the
 * desktop root (`getThemeVars`), so strings are restricted to the characters
 * their CSS role needs — and `desktop.backgroundImage`, interpolated into
 * `url("…")`, must be a bundled wallpaper or a plain http(s) URL.
 */

/** A 24-bit RGB color, as themes store them (`0xRRGGBB`). */
const color = z
	.number()
	.int("must be a whole number")
	.min(0, "must be a color from 0x000000 to 0xFFFFFF")
	.max(0xffffff, "must be a color from 0x000000 to 0xFFFFFF");

const palette = z.tuple([color, color, color, color, color, color, color]);

const size = (max: number) =>
	z.number().positive().max(max, `must be at most ${max}`);

const FONT_SIZE_MIN_ERROR = `must be at least ${CLASSICY_THEME_FONT_SIZE_MIN}`;
const FONT_SIZE_MAX_ERROR = `must be at most ${CLASSICY_THEME_FONT_SIZE_MAX}`;

/** A font size in px, within the shared bounds (`ClassicyThemeFontSizes`). */
const fontSize = z
	.number()
	.min(CLASSICY_THEME_FONT_SIZE_MIN, FONT_SIZE_MIN_ERROR)
	.max(CLASSICY_THEME_FONT_SIZE_MAX, FONT_SIZE_MAX_ERROR);

const measurement = z.number().nonnegative().max(512, "must be at most 512");

const NAME_ERROR = "must be a camelCase name starting with a lowercase letter";

/** A package measurement family: camelCase keys, each a measurement. A key
 * that names a font size (`fontSize`, `bodyFontSize`, …;
 * `isClassicyFontSizeMeasurementKey`) is also held to the font-size bounds,
 * like the typography sizes, whichever package the family belongs to. */
const packageMeasurements = z
	.record(z.string().regex(CLASSICY_MEASUREMENT_NAME, NAME_ERROR), measurement)
	.check((ctx) => {
		for (const [key, value] of Object.entries(ctx.value)) {
			if (!isClassicyFontSizeMeasurementKey(key)) continue;
			const message =
				value < CLASSICY_THEME_FONT_SIZE_MIN
					? FONT_SIZE_MIN_ERROR
					: value > CLASSICY_THEME_FONT_SIZE_MAX
						? FONT_SIZE_MAX_ERROR
						: undefined;
			if (message) {
				ctx.issues.push({ code: "custom", input: value, path: [key], message });
			}
		}
	});

const CORE_MEASUREMENT_FAMILIES: readonly string[] = Object.keys(METRICS);

/** A package color family or key name: a measurement name, never
 * `constructor` or `prototype` (`__proto__` fails the pattern), as the
 * package schema's `colorFamilies` requires. */
const colorFamilyName = z
	.string()
	.regex(CLASSICY_MEASUREMENT_NAME, NAME_ERROR)
	.refine((name) => name !== "constructor" && name !== "prototype", {
		error: "must not be constructor or prototype",
	});

/** A CSS font stack: family names, quotes, commas — no syntax that could
 * close the declaration or pull in a resource. */
const fontStack = z
	.string()
	.trim()
	.min(1)
	.max(256)
	.regex(
		/^[\p{L}\p{N} "',._-]+$/u,
		"may only contain font names, quotes and commas",
	);

/** A short CSS keyword value (`repeat-x`, `top left`, `cover`, `50%`). */
const cssKeyword = z
	.string()
	.trim()
	.min(1)
	.max(64)
	.regex(/^[A-Za-z0-9%. -]+$/, "must be a CSS keyword value");

const UNSAFE_URL_CHARS = /[\s"'`()\\;<>{}]/;

/**
 * True for a `desktop.backgroundImage` value that is safe to interpolate into
 * the double-quoted `url("…")` that `getThemeVars` writes: empty (color-only),
 * a registered wallpaper (its filename, `<package>|<file>` or the source its
 * package registered, `classicyWallpaperFilename`; it is resolved, never
 * written into the `url()` as it is), or an absolute http(s) URL with no characters
 * that could break out of the quoted string or the `url()` — whitespace,
 * quotes, parentheses, backslashes, semicolons, angle brackets or braces.
 * `javascript:`, `data:` (other than a
 * registered wallpaper's own) and relative paths are rejected.
 */
export const isSafeClassicyThemeBackgroundImage = (value: string): boolean => {
	if (value === "") return true;
	if (classicyWallpaperFilename(value)) return true;
	if (value.length > 2048 || !/^https?:\/\//i.test(value)) return false;
	// biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting them is the point.
	if (UNSAFE_URL_CHARS.test(value) || /[\u0000-\u001f\u007f]/.test(value)) {
		return false;
	}
	try {
		const url = new URL(value);
		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
};

const backgroundImage = z.string().refine(isSafeClassicyThemeBackgroundImage, {
	error:
		"must be a registered wallpaper (a filename, or <package>|<filename> for another package's) or an http(s) URL",
});

// Evaluated per parse, so a pack registered after module load validates. The
// schema registers none itself: Platinum's comes with the Platinum package.
const soundPack = z
	.string()
	.max(64)
	.refine((id) => getClassicySoundPack(id) !== undefined, {
		error: "must be a registered sound pack",
	});

export const ClassicyThemeSchema = z.object({
	id: z.string().max(128),
	name: z.string().trim().min(1, "must not be empty").max(64),
	// The Appearance Package the theme belongs to; files saved before
	// packages existed load as the default package (Platinum).
	package: z.string().max(64).default(CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID),
	color: z.object({
		outline: color,
		select: color,
		highlight: color,
		black: color,
		white: color,
		alert: color,
		error: color,
		system: palette,
		theme: palette,
		window: z.object({
			border: color,
			borderOutset: color,
			borderInset: color,
			frame: color,
			title: color,
			document: color,
		}),
		// An Appearance Package's own colors (`--package-color-<family>-<key>`):
		// family and key names the walker emits, every leaf a color. Optional,
		// so a file without them loads; a build that predates them strips the
		// key, so a file with them still loads there, in the core colors.
		families: z
			.record(colorFamilyName, z.record(colorFamilyName, color))
			.optional(),
	}),
	typography: z.object({
		ui: fontStack,
		uiSize: fontSize,
		// The small UI text's family; optional, the UI family without it.
		uiSmall: fontStack.optional(),
		// Apple Guide's body text family; optional: without it, the theme's
		// own registered package's default (`classicyThemeAppleGuideBody`),
		// and the body family only when neither names one.
		appleGuideBody: fontStack.optional(),
		// "Smooth all fonts on screen" and its size; optional, off and 12.
		smoothFonts: z.boolean().optional(),
		smoothFontsSize: fontSize.optional(),
		header: fontStack,
		headerSize: fontSize,
		body: fontStack,
		bodySize: fontSize,
		mono: fontStack,
		monoSize: fontSize,
		digital: fontStack,
		digitalSize: fontSize,
		// An Appearance Package's own fonts (`--package-font-<name>`): names
		// the walker emits, each a font stack with an optional size and
		// weight. Optional, so a file without them loads; a build that
		// predates them strips the key, so a file with them still loads there,
		// in the core fonts.
		families: z
			.record(
				colorFamilyName,
				z.object({
					font: fontStack,
					size: fontSize.optional(),
					weight: z
						.number()
						.int()
						.min(100)
						.max(900)
						.multipleOf(100, "must be a weight from 100 to 900 in hundreds")
						.optional(),
				}),
			)
			.optional(),
	}),
	measurements: z
		.object({
			window: z.object({
				borderSize: measurement,
				controlSize: measurement,
				paddingSize: measurement,
				scrollbarSize: measurement,
				titleBarHeight: measurement.default(METRICS.window.titleBarHeight),
				utilityTitleBarHeight: measurement.default(
					METRICS.window.utilityTitleBarHeight,
				),
			}),
			// The groups below were added after version-1 theme files already
			// existed, so each key — and each whole group — defaults to its Platinum
			// value. Zod 4's `.default()` does not re-parse its value, so the group
			// default must be the full object, never `{}`.
			control: z
				.object({
					height: measurement.default(METRICS.control.height),
					labelGap: measurement.default(METRICS.control.labelGap),
					staticTextHeight: measurement.default(
						METRICS.control.staticTextHeight,
					),
				})
				.default(METRICS.control),
			button: z
				.object({
					minWidth: measurement.default(METRICS.button.minWidth),
					textPadding: measurement.default(METRICS.button.textPadding),
					gap: measurement.default(METRICS.button.gap),
				})
				.default(METRICS.button),
			groupBox: z
				.object({
					marginSide: measurement.default(METRICS.groupBox.marginSide),
					marginTop: measurement.default(METRICS.groupBox.marginTop),
					marginBottom: measurement.default(METRICS.groupBox.marginBottom),
					titlePad: measurement.default(METRICS.groupBox.titlePad),
					gap: measurement.default(METRICS.groupBox.gap),
				})
				.default(METRICS.groupBox),
			layout: z
				.object({
					itemGap: measurement.default(METRICS.layout.itemGap),
					groupGap: measurement.default(METRICS.layout.groupGap),
					dialogEdge: measurement.default(METRICS.layout.dialogEdge),
				})
				.default(METRICS.layout),
		})
		// Any other family belongs to an Appearance Package (`controlStrip`,
		// `menuFrame`, …): kept, and every key in it must be a measurement.
		// Family and key names must be ones classicyMeasurementVars emits.
		.catchall(packageMeasurements)
		.check((ctx) => {
			for (const family of Object.keys(ctx.value)) {
				if (
					!CORE_MEASUREMENT_FAMILIES.includes(family) &&
					!CLASSICY_MEASUREMENT_NAME.test(family)
				) {
					ctx.issues.push({
						code: "custom",
						input: family,
						path: [family],
						message: NAME_ERROR,
					});
				}
			}
		}),
	// The explicit-edit record (story 0235-xgi): family → measurement keys
	// whose value is the theme's own even though it equals its package's
	// default. Names as the measurements' own; each key at most once.
	measurementPins: z
		.record(
			z.string().regex(CLASSICY_MEASUREMENT_NAME, NAME_ERROR),
			z
				.array(z.string().regex(CLASSICY_MEASUREMENT_NAME, NAME_ERROR))
				.min(1)
				.max(256)
				.refine((keys) => new Set(keys).size === keys.length, {
					error: "must name each key once",
				}),
		)
		.optional(),
	desktop: z.object({
		iconSize: size(512),
		iconFontSize: fontSize,
		backgroundImage,
		backgroundColor: color,
		backgroundSize: z.union([z.number().nonnegative().max(10000), cssKeyword]),
		backgroundRepeat: cssKeyword,
		backgroundPosition: z.union([
			z.number().min(-10000).max(10000),
			cssKeyword,
		]),
	}),
	sound: z.object({
		pack: soundPack,
		disabled: z.array(z.string().max(128)).max(256),
	}),
	// The variant of its package's assets the theme draws with; only ever a
	// registry key, never written into CSS. A variant the package has not
	// registered (yet) is accepted: lookups draw the base tree meanwhile.
	assetVariant: z
		.string()
		.regex(
			CLASSICY_ASSET_VARIANT_NAME,
			"must be a variant name: a letter or digit, then letters, digits, _ or -, at most 64",
		)
		.optional(),
}) satisfies z.ZodType<ClassicyTheme>;

// Compile-time guard, in the other direction from `satisfies` above: every
// ClassicyTheme must be expressible by the schema, so adding a field to the
// type without the schema (or vice versa) fails the type check.
type AssertTrue<T extends true> = T;
export type ClassicyThemeSchemaMatchesType = AssertTrue<
	ClassicyTheme extends z.output<typeof ClassicyThemeSchema> ? true : false
>;

/**
 * `ClassicyThemeSchema` for an Appearance Package's own themes (its `defaults`
 * and `presets`, `ClassicyAppearancePackageSchema`): a `backgroundImage` may
 * also be a plain wallpaper filename, or a `<package>|<file>` reference, no
 * package has registered yet. A package's themes are code that names its
 * wallpapers by filename (another package's as `<package>|<file>`), and those
 * wallpapers may register after it; a filename is only ever resolved through
 * the registry (`resolveClassicyWallpaper`, unknown → no image), never written
 * into CSS as it is. Untrusted themes (files, imports, host-loaded themes)
 * keep the strict schema.
 */
export const ClassicyPackageThemeSchema = ClassicyThemeSchema.extend({
	desktop: ClassicyThemeSchema.shape.desktop.extend({
		backgroundImage: z
			.string()
			.refine(
				(value) =>
					isSafeClassicyThemeBackgroundImage(value) ||
					isPlainClassicyWallpaperFile(value) ||
					parseClassicyWallpaperReference(value) !== undefined,
				{
					error:
						"must be a wallpaper filename, a <package>|<filename> reference or an http(s) URL",
				},
			),
	}),
});

/** `format` tag of a theme file. */
export const CLASSICY_THEME_FILE_FORMAT = "classicy-theme";
/**
 * Current theme file version, the theme format its theme is in
 * (`CLASSICY_THEME_FORMAT`): 4, every package draws the Highlight Color (2),
 * Platinum's default UI size is 12, Mac OS 8's Charcoal 12, where it was 14
 * (3), and Platinum's desktop icons are 32 pixels with 10-pixel names, Mac
 * OS 8's, where they were 48 and 12 (4). Version 1 to 3 files still load,
 * their theme read in format 4 (`ClassicyThemeFormat.internal.ts`): a
 * Platinum theme at an old default (UI size 14, icon size 48, icon name
 * size 12, which every preset held) reads at the new one, and any other
 * size, the user's choice, is kept; a build before version 4 refuses a
 * version 4 file as made by a newer Classicy.
 */
export const CLASSICY_THEME_FILE_VERSION = 4;

/** The theme file versions a load reads: 1, 2, 3 and the current one. */
export const CLASSICY_THEME_FILE_VERSIONS = [
	1,
	2,
	3,
	CLASSICY_THEME_FILE_VERSION,
] as const;

/**
 * A saved theme file: `{ format: "classicy-theme", version: 4, theme }`
 * (versions 1 to 3 read too). The envelope lets the format change later without
 * guessing at old files.
 */
export const ClassicyThemeFileSchema = z.object({
	format: z.literal(CLASSICY_THEME_FILE_FORMAT),
	version: z.union([
		z.literal(1),
		z.literal(2),
		z.literal(3),
		z.literal(CLASSICY_THEME_FILE_VERSION),
	]),
	theme: ClassicyThemeSchema,
});

export type ClassicyThemeFile = z.output<typeof ClassicyThemeFileSchema>;
