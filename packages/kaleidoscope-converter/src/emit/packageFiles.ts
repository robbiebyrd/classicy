import type { LayoutOverrides } from "../parts.ts";
import { dataUri, type Image } from "../pixels.ts";
import {
	type PartReport,
	type PartStatus,
	type Report,
	UNDRAWN_SYSTEM_ART,
} from "../report.ts";
import { TOOL_VERSION } from "../version.ts";
import type { ArtStore } from "./sheet.ts";

/** What a converted package's theme changes in Platinum's. */
export interface ThemeOverrides {
	/** Colors are 24-bit integers, as a theme holds them. */
	windowColors: Partial<
		Record<"frame" | "border" | "borderOutset" | "borderInset", number>
	>;
	/** Values by family and key, laid over Platinum's. */
	measurements: Record<string, Record<string, number>>;
	/** The desktop pattern, or `null` to keep Platinum's wallpaper. */
	wallpaper: Image | null;
}

/** Platinum's theme as it is. */
export const EMPTY_THEME: ThemeOverrides = {
	windowColors: {},
	measurements: {},
	wallpaper: null,
};

export interface IconEntry {
	/** A path in the icon tree, such as `system.folders.directory`. */
	path: string;
	image: Image;
	small: Image | null;
}

export interface PackageInput {
	/** The package's id, already checked against the core's rule. */
	id: string;
	/** The name shown for the package and its theme. */
	name: string;
	slug: string;
	sheet: string;
	art: ArtStore;
	theme: ThemeOverrides;
	/** Laid over Platinum's layout, group by group. */
	layout?: LayoutOverrides;
	icons: IconEntry[];
	/** Pictures by system art key. */
	systemArt: Record<string, Image>;
	report: Report;
}

const PLATINUM = "@classicy/appearance-platinum";
const CORE = "@classicy/classicy";
const WALLPAPER_FILE = "desktop-pattern.png";

const packageName = (slug: string) => `classicy-appearance-${slug}`;

const json = (value: unknown): string => JSON.stringify(value, null, 2);

/** The minor version that a package is converted for. */
function peerRange(): string {
	const [major, minor] = TOOL_VERSION.split(".");
	return `~${major}.${minor}.0`;
}

function manifest(slug: string): string {
	const peer = peerRange();
	return `${json({
		name: packageName(slug),
		version: "1.0.0",
		private: true,
		type: "module",
		sideEffects: true,
		exports: { ".": { types: "./index.d.ts", import: "./index.js" } },
		peerDependencies: { [CORE]: peer, [PLATINUM]: peer },
	})}\n`;
}

type IconTree = { [key: string]: string | IconTree };

/** The icons as the tree the core registers, each picture a `data:` URI. */
function iconTree(icons: IconEntry[]): IconTree {
	const tree: IconTree = {};
	for (const { path, image, small } of icons) {
		const keys = path.split(".");
		const last = keys.pop() as string;
		let node = tree;
		for (const key of keys) {
			node[key] ??= {};
			node = node[key] as IconTree;
		}
		const src = dataUri(image);
		node[last] = small ? { src, small: dataUri(small) } : src;
	}
	return tree;
}

/**
 * The module that registers the package. Nothing of the scheme's is written
 * into it but through `JSON.stringify`.
 */
function registration(input: PackageInput): string {
	const { id, name, slug, theme, layout, icons, systemArt } = input;
	const names = [
		"getClassicyAppearancePackage",
		"registerClassicyAppearancePackage",
	];
	const assets: string[] = [];
	if (theme.wallpaper) {
		names.push("registerClassicyWallpapers");
		const wallpaper = {
			name: "Desktop Pattern",
			file: WALLPAPER_FILE,
			src: dataUri(theme.wallpaper),
		};
		assets.push(
			`registerClassicyWallpapers(appearancePackageId, ${json([wallpaper])});\n`,
		);
	}
	if (icons.length > 0) {
		names.push("registerClassicyAssets");
		assets.push(
			`registerClassicyAssets("icons", appearancePackageId, ${json(iconTree(icons))});\n`,
		);
	}
	const art = Object.entries(systemArt).map(([key, image]) => [
		key,
		dataUri(image),
	]);
	if (art.length > 0) {
		names.push("registerClassicySystemArt");
		assets.push(
			`registerClassicySystemArt(appearancePackageId, ${json(Object.fromEntries(art))});\n`,
		);
	}
	const desktop = theme.wallpaper
		? `
  desktop: {
    ...base.defaults.desktop,
    backgroundImage: ${JSON.stringify(WALLPAPER_FILE)},
    backgroundRepeat: "repeat",
    backgroundPosition: "top left",
    backgroundSize: "auto",
  },`
		: "";
	const scrollBar = layout?.scrollBar
		? `
    scrollBar: { ...base.layout.scrollBar, ...${JSON.stringify(layout.scrollBar)} },`
		: "";
	const missing = `${packageName(slug)} needs ${PLATINUM}, which has not registered in this copy of ${CORE}`;
	const refused = `${CORE} refused the Appearance Package "${id}": its log says why`;

	return `import ${JSON.stringify(PLATINUM)};
import {
${names
	.sort()
	.map((each) => `  ${each},\n`)
	.join("")}} from ${JSON.stringify(CORE)};
import css from "./styles.js";

export const appearancePackageId = ${JSON.stringify(id)};
const name = ${JSON.stringify(name)};

const base = getClassicyAppearancePackage("platinum");
if (base === undefined) throw new Error(${JSON.stringify(missing)});

${assets.join("\n")}${assets.length > 0 ? "\n" : ""}const windowColors = ${json(theme.windowColors)};
const measurements = ${json(theme.measurements)};
const theme = {
  ...base.defaults,
  id: ${JSON.stringify(`${id}-default`)},
  name,
  package: appearancePackageId,
  color: {
    ...base.defaults.color,
    window: { ...base.defaults.color.window, ...windowColors },
  },
  measurements: {
    ...base.defaults.measurements,
    ...Object.fromEntries(
      Object.entries(measurements).map(([family, values]) => [
        family,
        { ...base.defaults.measurements?.[family], ...values },
      ]),
    ),
  },${desktop}
};

registerClassicyAppearancePackage({
  ...base,
  id: appearancePackageId,
  name,
  css,
  defaults: theme,
  presets: [theme],
  // Platinum's screen savers are not offered under this package.
  defaultScreenSaver: undefined,
  layout: {
    ...base.layout,
    window: { ...base.layout.window, resizeOffset: "grab" },${scrollBar}
  },
});

// The core logs a package that its schema refuses, and does not throw.
if (getClassicyAppearancePackage(appearancePackageId) === undefined)
  throw new Error(${JSON.stringify(refused)});
`;
}

/**
 * Text from a scheme as one line of Markdown that shows it as it is: no
 * markup, no HTML, no code and no link. It is for the middle of a line or a
 * heading: a list marker at the start of a line is not escaped.
 */
export function escapeMarkdown(text: string): string {
	return (
		text
			.replace(/[\s\p{Cc}]+/gu, " ")
			.trim()
			.replace(/[\\*_[\]#|~$@]|:(?=\/\/)|(?<=www)\./gi, "\\$&")
			// After the backslashes, since an entity holds a "#".
			.replaceAll("&", "&amp;")
			.replaceAll("<", "&lt;")
			.replaceAll(">", "&gt;")
			.replaceAll("`", "&#96;")
	);
}

/** Each status in the README's words, in its order. */
const STATUS_TEXT: Record<PartStatus, { title: string; meaning: string }> = {
	exact: {
		title: "Exact",
		meaning:
			"Drawn as Scriptoscope draws the scheme, at every size checked, or taken from the scheme as it is.",
	},
	approximate: {
		title: "Approximate",
		meaning: "Drawn from the scheme, with a difference.",
	},
	unchecked: {
		title: "Unchecked",
		meaning:
			"Drawn from the scheme's art, with no drawing of Scriptoscope's to compare it with.",
	},
	"not-converted": {
		title: "Not converted",
		// Platinum's rules draw them, and the only colors of Platinum's that the
		// package's theme replaces are the window's (`ThemeOverrides.windowColors`).
		meaning:
			"The scheme has no art for these parts, Classicy has no such part, or the part could not be converted. What Classicy draws of them keeps Platinum's look. The colors of a window's frame and borders, which some controls use too, are the scheme's where it gives them; every other color, the grays among them, is Platinum's.",
	},
	unused: {
		title: "Unused",
		meaning: "Forms that the scheme has and Classicy does not draw.",
	},
};

function partLine({ part, reason, differingPixels }: PartReport): string {
	const why = reason ? `: ${escapeMarkdown(reason)}` : "";
	const count = differingPixels
		? ` (pixels that differ: ${differingPixels})`
		: "";
	return `- \`${part}\`${why}${count}`;
}

function partsText(parts: PartReport[]): string {
	const statuses = Object.keys(STATUS_TEXT) as PartStatus[];
	return statuses
		.map((status) => {
			const lines = parts
				.filter((each) => each.status === status)
				.map(partLine);
			if (lines.length === 0) return "";
			const { title, meaning } = STATUS_TEXT[status];
			return `### ${title}\n\n${meaning}\n\n${lines.join("\n")}\n\n`;
		})
		.join("");
}

function iconsText({ declared, own, controlArt }: Report["icons"]): string {
	const parts: string[] = [];
	if (declared.length > 0) {
		const lines = declared.map(({ id, paths, systemArt }) => {
			const places = paths.map((path) => `\`${path}\``);
			if (systemArt) {
				const undrawn = UNDRAWN_SYSTEM_ART.includes(systemArt)
					? " (registered, not drawn)"
					: "";
				places.push(`system art \`${systemArt}\`${undrawn}`);
			}
			return `- ${id}: ${places.join(", ")}`;
		});
		parts.push(
			`These icons of the scheme, by resource id, are registered at these places:\n\n${lines.join("\n")}\n`,
		);
	}
	const [first] = own;
	if (first) {
		const lines = own.map(({ id, key }) => `- ${id}: \`${key}\``);
		parts.push(
			`These have no place in Classicy's icon tree and are registered under keys of this package's own:\n\n${lines.join("\n")}\n`,
			`A host reads one by its key, as any registered icon, while the package is active:\n\n\`\`\`js\nconst icon = useClassicyAsset("icons", ${JSON.stringify(first.key)});\n\`\`\`\n`,
		);
	}
	if (controlArt.length > 0)
		parts.push(
			`These icon resources hold art for controls and are not registered: ${controlArt.join(", ")}.\n`,
		);
	return parts.length > 0 ? parts.join("\n") : "The scheme holds no icons.\n";
}

function readme({ id, name, slug, report }: PackageInput): string {
	const { scheme, versions } = report;
	return `# ${escapeMarkdown(name)}

An Appearance Package for Classicy, converted from a Kaleidoscope scheme.

- Scheme: ${escapeMarkdown(scheme.name)}
- File: ${escapeMarkdown(scheme.file)}
- SHA-256: \`${scheme.sha256}\`
- Converted by ${report.generator} ${versions.tool}, with Scriptoscope ${versions.scriptoscope}

The art in this package belongs to the scheme's author. Do not publish the package: it is marked as private.

## Use it

Install this directory as a local dependency of a host that has \`${CORE}\` and \`${PLATINUM}\`, and import it once, at the host's entry:

\`\`\`js
import ${JSON.stringify(packageName(slug))};
\`\`\`

Importing the directory's \`index.js\` by its path does the same. The package registers under the id \`${id}\`.

Keep this directory inside the host's directory. npm installs a directory as a link, and from outside the host a bundler may not find \`${PLATINUM}\` through that link. To keep it elsewhere, install a copy of it with \`npm install --install-links <directory>\`.

It holds a copy of Platinum's rules from Classicy ${versions.tool}. After an upgrade of Classicy to a new minor version, convert the scheme again.

## What was converted

\`report.json\` holds the same report as data. The files under \`art/\` are for a person to look at: nothing loads them.

${partsText(report.parts)}## Icons

${iconsText(report.icons)}`;
}

const byName = ([a]: [string, unknown], [b]: [string, unknown]): number => {
	// Without the extension: "frame" comes before "frame-2".
	const [first, second] = [a, b].map((key) => key.slice(0, -".png".length));
	return first < second ? -1 : first > second ? 1 : 0;
};

/**
 * The files of a converted package by path, in a fixed order, the art last and
 * sorted by name. The same input gives the same bytes.
 */
export function packageFiles(
	input: PackageInput,
): Map<string, string | Uint8Array> {
	return new Map<string, string | Uint8Array>([
		["package.json", manifest(input.slug)],
		["index.js", registration(input)],
		[
			"index.d.ts",
			`export declare const appearancePackageId: ${JSON.stringify(input.id)};\n`,
		],
		["styles.js", `export default ${JSON.stringify(input.sheet)};\n`],
		["report.json", `${json(input.report)}\n`],
		["README.md", readme(input)],
		...[...input.art.files()].sort(byName),
	]);
}
