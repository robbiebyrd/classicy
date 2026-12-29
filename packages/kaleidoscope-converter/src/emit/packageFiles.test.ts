import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createImage, dataUri, encodePng, type Image } from "../pixels.ts";
import { REPORT_GENERATOR, type Report } from "../report.ts";
import { TOOL_VERSION } from "../version.ts";
import {
	EMPTY_THEME,
	escapeMarkdown,
	type PackageInput,
	packageFiles,
	type ThemeOverrides,
} from "./packageFiles.ts";
import { ArtStore } from "./sheet.ts";

/** A square of one color. */
function square(side: number, red: number): Image {
	const image = createImage(side, side);
	for (let i = 0; i < image.data.length; i += 4)
		image.data.set([red, 0, 0, 255], i);
	return image;
}

const SHEET = `@layer classicy.package {
  .a { color: #000; }
  .b { content: "\\2022"; }
}
`;

const SHA256 = "1a2b3c4d".repeat(8);

const reportOf = (name: string, more: Partial<Report> = {}): Report => ({
	generator: REPORT_GENERATOR,
	versions: { tool: TOOL_VERSION, scriptoscope: "0.11.0" },
	scheme: { name, file: "scheme.rsrc", sha256: SHA256 },
	package: { id: "kaleidoscope-test", name },
	parts: [],
	icons: { declared: [], own: [], controlArt: [] },
	...more,
});

function inputOf(more: Partial<PackageInput> = {}): PackageInput {
	const art = new ArtStore();
	art.add("frame", square(2, 10));
	const name = more.name ?? "Test Scheme";
	return {
		id: "kaleidoscope-test",
		name,
		slug: "test",
		sheet: SHEET,
		art,
		theme: EMPTY_THEME,
		icons: [],
		systemArt: {},
		report: reportOf(name),
		...more,
	};
}

const WALLPAPER = square(8, 30);
const THEME: ThemeOverrides = {
	windowColors: { frame: 0xf4f0e6, border: 0x27251e },
	measurements: { window: { scrollbarSize: 16 }, slider: { thumb: 9 } },
	wallpaper: WALLPAPER,
};

/** One of the package's text files. */
function text(files: Map<string, string | Uint8Array>, key: string): string {
	const file = files.get(key);
	if (typeof file !== "string") throw new Error(`${key} is not a text file`);
	return file;
}

const directories: string[] = [];
afterEach(() => {
	for (const directory of directories.splice(0))
		rmSync(directory, { recursive: true, force: true });
});

/** The package's files in a new temporary directory. */
function written(files: Map<string, string | Uint8Array>): string {
	const directory = mkdtempSync(path.join(tmpdir(), "classicy-package-"));
	directories.push(directory);
	for (const [key, content] of files) {
		const file = path.join(directory, key);
		mkdirSync(path.dirname(file), { recursive: true });
		writeFileSync(file, content);
	}
	return directory;
}

// A stand-in for the core, which writes down what is registered.
const CORE = `
export const calls = [];
const packages = new Map();
const log = (name) => (...args) => { calls.push([name, ...args]); };
export const registerClassicyWallpapers = log("wallpapers");
export const registerClassicyAssets = log("assets");
export const registerClassicySystemArt = log("systemArt");
export const getClassicyAppearancePackage = (id) => packages.get(id);
export function registerClassicyAppearancePackage(pkg) {
	calls.push(["package", pkg]);
	if (pkg.id === "platinum" || !process.env.REFUSE) packages.set(pkg.id, pkg);
}
`;

const BASE = {
	id: "platinum",
	name: "Platinum",
	css: "platinum",
	defaults: {
		id: "default",
		name: "Default",
		package: "platinum",
		color: { outline: 1, window: { frame: 2, border: 3, title: 4 } },
		measurements: {
			window: { scrollbarSize: 17, borderSize: 1 },
			control: { height: 20 },
		},
		desktop: { iconSize: 32, backgroundImage: "default.png" },
	},
	presets: [{ id: "default" }, { id: "other" }],
	layout: {
		menuBar: "top",
		window: {
			growBoxCorner: "bottom-right",
			dragFeedback: "outline",
			resizeOffset: "inset",
		},
	},
	helpMenu: { aboutTitle: "About Help" },
	defaultScreenSaver: "bouncing-ball",
};

/**
 * What importing the written package registers, Platinum's own call first.
 * `undefined` values are kept as the text "undefined".
 */
function registered(
	input: PackageInput,
	{ platinum = true, refuse = false, base = BASE } = {},
	// biome-ignore lint/suspicious/noExplicitAny: read back from JSON
): any[] {
	const directory = written(packageFiles(input));
	const module = (name: string, source: string) => {
		const at = path.join(directory, "node_modules/@classicy", name);
		mkdirSync(at, { recursive: true });
		writeFileSync(
			path.join(at, "package.json"),
			'{ "type": "module", "exports": "./index.js" }',
		);
		writeFileSync(path.join(at, "index.js"), source);
	};
	module("classicy", CORE);
	module(
		"appearance-platinum",
		platinum
			? `import { registerClassicyAppearancePackage } from "@classicy/classicy";
registerClassicyAppearancePackage(${JSON.stringify(base)});`
			: "",
	);
	writeFileSync(
		path.join(directory, "run.js"),
		`import { calls } from "@classicy/classicy";
import { appearancePackageId } from "./index.js";
console.log(JSON.stringify([...calls, ["id", appearancePackageId]], (_, value) => value === undefined ? "undefined" : value));`,
	);
	const output = execFileSync(process.execPath, ["run.js"], {
		cwd: directory,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
		env: { ...process.env, REFUSE: refuse ? "1" : "" },
	});
	return JSON.parse(output);
}

describe("packageFiles", () => {
	it("writes the files of a converted package in a fixed order", () => {
		const art = new ArtStore();
		art.add("frame", square(2, 10));
		art.add("button", square(2, 20));
		// A second picture under the name: "frame-2", which follows "frame"
		// though "frame-2.png" sorts before "frame.png".
		art.add("frame", square(2, 30));
		const files = packageFiles(inputOf({ art }));
		expect([...files.keys()]).toEqual([
			"package.json",
			"index.js",
			"index.d.ts",
			"styles.js",
			"report.json",
			"README.md",
			"art/button.png",
			"art/frame.png",
			"art/frame-2.png",
		]);
		expect(files.get("art/button.png")).toEqual(encodePng(square(2, 20)));
		expect(files.get("art/frame-2.png")).toEqual(encodePng(square(2, 30)));
	});

	it("names the package for its slug and keeps it private", () => {
		const manifest = text(packageFiles(inputOf()), "package.json");
		const [major, minor] = TOOL_VERSION.split(".");
		const range = `~${major}.${minor}.0`;
		expect(JSON.parse(manifest)).toEqual({
			name: "classicy-appearance-test",
			version: "1.0.0",
			private: true,
			type: "module",
			sideEffects: true,
			exports: { ".": { types: "./index.d.ts", import: "./index.js" } },
			peerDependencies: {
				"@classicy/classicy": range,
				"@classicy/appearance-platinum": range,
			},
		});
		expect(manifest).toBe(`${JSON.stringify(JSON.parse(manifest), null, 2)}\n`);
	});

	it("exports the id with its literal type", () => {
		expect(text(packageFiles(inputOf()), "index.d.ts")).toBe(
			'export declare const appearancePackageId: "kaleidoscope-test";\n',
		);
	});

	it("writes the sheet as a default export", () => {
		expect(text(packageFiles(inputOf()), "styles.js")).toBe(
			`export default ${JSON.stringify(SHEET)};\n`,
		);
	});

	it("writes the report as it is", () => {
		const report = reportOf("Test Scheme", {
			parts: [{ part: "checkbox", status: "exact" }],
		});
		expect(text(packageFiles(inputOf({ report })), "report.json")).toBe(
			`${JSON.stringify(report, null, 2)}\n`,
		);
	});

	it("lets no name become code or markup", () => {
		const name = `</script>"; alert(1) //\n\`\${x}`;
		const files = packageFiles(inputOf({ name }));
		const index = text(files, "index.js");
		expect(index.split(JSON.stringify(name))).toHaveLength(2);
		expect(index.replace(JSON.stringify(name), "")).not.toMatch(
			/script>|alert|\$\{x\}/,
		);

		const directory = written(files);
		for (const module of ["index.js", "styles.js"])
			execFileSync(process.execPath, ["--check", module], {
				cwd: directory,
				stdio: "pipe",
			});

		const readme = text(files, "README.md");
		const escaped = `&lt;/script&gt;"; alert(1) // &#96;\\\${x}`;
		expect(escapeMarkdown(name)).toBe(escaped);
		expect(readme.startsWith(`# ${escaped}\n`)).toBe(true);
		expect(readme.replaceAll(escaped, "")).not.toMatch(/script|alert|\{x\}/);
	});

	it("registers what a converted package registers", () => {
		const plain = text(packageFiles(inputOf()), "index.js");
		const imports = [...plain.matchAll(/^(?:import|\}) .*"(.+)";$/gm)];
		expect(imports.map((each) => each[1])).toEqual([
			"@classicy/appearance-platinum",
			"@classicy/classicy",
			"./styles.js",
		]);
		expect(plain.startsWith('import "@classicy/appearance-platinum";\n')).toBe(
			true,
		);
		expect(plain).toContain('resizeOffset: "grab"');
		expect(plain.split("registerClassicyAppearancePackage(")).toHaveLength(2);
		expect(plain).not.toContain("registerClassicyWallpapers");
		expect(plain).not.toContain("registerClassicyAssets");
		expect(plain).not.toContain("registerClassicySystemArt");

		const papered = text(packageFiles(inputOf({ theme: THEME })), "index.js");
		expect(papered.split("registerClassicyWallpapers(")).toHaveLength(2);
		expect(papered).toContain('"scrollbarSize": 16');
	});

	it("carries Platinum under the package's own id, name, sheet and theme", () => {
		const theme = {
			...BASE.defaults,
			id: "kaleidoscope-test-default",
			name: "Test Scheme",
			package: "kaleidoscope-test",
		};
		expect(registered(inputOf())).toEqual([
			["package", BASE],
			[
				"package",
				{
					...BASE,
					id: "kaleidoscope-test",
					name: "Test Scheme",
					css: SHEET,
					defaults: theme,
					presets: [theme],
					defaultScreenSaver: "undefined",
					layout: {
						menuBar: "top",
						window: {
							growBoxCorner: "bottom-right",
							dragFeedback: "outline",
							resizeOffset: "grab",
						},
					},
				},
			],
			["id", "kaleidoscope-test"],
		]);
	});

	it("registers the scheme's scroll bar layout over Platinum's", () => {
		const scrollBar = {
			small: true,
			arrows: ["together", "single"],
			thumbDrag: "live",
		};
		const base = { ...BASE, layout: { ...BASE.layout, scrollBar } };
		const layoutOf = (layout?: PackageInput["layout"]) =>
			registered(inputOf({ layout }), { base }).find(
				([name, pkg]) => name === "package" && pkg.id === "kaleidoscope-test",
			)[1].layout;
		const window = { ...BASE.layout.window, resizeOffset: "grab" };
		expect(
			layoutOf({ scrollBar: { small: false, arrows: ["single", "double"] } }),
		).toEqual({
			menuBar: "top",
			window,
			scrollBar: {
				small: false,
				arrows: ["single", "double"],
				thumbDrag: "live",
			},
		});
		for (const none of [undefined, {}])
			expect(layoutOf(none)).toEqual({ menuBar: "top", window, scrollBar });
	});

	it("registers the wallpaper, the icons and the system art before the package", () => {
		const [large, small, badge] = [square(4, 1), square(2, 2), square(3, 3)];
		const calls = registered(
			inputOf({
				theme: THEME,
				icons: [
					{ path: "system.folders.directory", image: large, small },
					{ path: "system.folders.fonts", image: large, small: null },
					{ path: "kaleidoscope.icons.p128", image: small, small: null },
				],
				systemArt: { lockedBadge: badge },
			}),
		);
		expect(calls.slice(1, 4)).toEqual([
			[
				"wallpapers",
				"kaleidoscope-test",
				[
					{
						name: "Desktop Pattern",
						file: "desktop-pattern.png",
						src: dataUri(WALLPAPER),
					},
				],
			],
			[
				"assets",
				"icons",
				"kaleidoscope-test",
				{
					system: {
						folders: {
							directory: { src: dataUri(large), small: dataUri(small) },
							fonts: dataUri(large),
						},
					},
					kaleidoscope: { icons: { p128: dataUri(small) } },
				},
			],
			["systemArt", "kaleidoscope-test", { lockedBadge: dataUri(badge) }],
		]);
		const { defaults, presets } = calls[4][1];
		expect(presets).toEqual([defaults]);
		expect(defaults).toEqual({
			id: "kaleidoscope-test-default",
			name: "Test Scheme",
			package: "kaleidoscope-test",
			color: {
				outline: 1,
				window: { frame: 0xf4f0e6, border: 0x27251e, title: 4 },
			},
			measurements: {
				window: { scrollbarSize: 16, borderSize: 1 },
				control: { height: 20 },
				slider: { thumb: 9 },
			},
			desktop: {
				iconSize: 32,
				backgroundImage: "desktop-pattern.png",
				backgroundRepeat: "repeat",
				backgroundPosition: "top left",
				backgroundSize: "auto",
			},
		});
	});

	it("fails loudly when Platinum is missing", () => {
		expect(() => registered(inputOf(), { platinum: false })).toThrow(
			/Error: classicy-appearance-test needs @classicy\/appearance-platinum/,
		);
	});

	it("fails loudly when the core refuses the package", () => {
		const index = text(packageFiles(inputOf()), "index.js");
		const check = index.indexOf(
			"if (getClassicyAppearancePackage(appearancePackageId) === undefined)",
		);
		expect(check).toBeGreaterThan(
			index.indexOf("registerClassicyAppearancePackage("),
		);
		expect(() => registered(inputOf(), { refuse: true })).toThrow(
			/Error: .*"kaleidoscope-test"/,
		);
	});

	it("gives the same bytes for the same input", () => {
		const input = () =>
			inputOf({ theme: THEME, systemArt: { trashEmpty: square(4, 5) } });
		expect([...packageFiles(input())]).toEqual([...packageFiles(input())]);
	});

	it("says whose the art is", () => {
		const report = reportOf("Test Scheme", {
			scheme: { name: "A *bold* name", file: "a_b.rsrc", sha256: SHA256 },
			parts: [
				{ part: "window.document", status: "exact", differingPixels: 0 },
				{
					part: "window.dialog",
					status: "approximate",
					reason: "the <bottom> side does not fit",
					differingPixels: 7,
				},
				{ part: "menu", status: "unchecked", reason: "no drawing" },
				{
					part: "window.utility-side",
					status: "not-converted",
					reason: "the scheme has no art for it",
				},
				{
					part: "window.popup",
					status: "not-converted",
					reason: "Classicy has no such window",
				},
				{ part: "scroll-bar.vertical#ghost", status: "unused" },
			],
			icons: {
				declared: [
					{
						id: -20786,
						paths: [],
						systemArt: "lockedBadge",
					},
					{
						id: -4000,
						paths: ["system.files.file", "system.files.document"],
						systemArt: null,
					},
					{
						id: -3993,
						paths: ["system.trash.empty"],
						systemArt: "trashEmpty",
					},
				],
				own: [{ id: -16455, key: "kaleidoscope.icons.n16455" }],
				controlArt: [-14330, -10230],
			},
		});
		const readme = text(packageFiles(inputOf({ report })), "README.md");
		const lines = readme.split("\n");

		expect(lines[0]).toBe("# Test Scheme");
		expect(readme).toContain("A \\*bold\\* name");
		expect(readme).toContain("a\\_b.rsrc");
		expect(readme).toContain(SHA256);
		expect(lines).toContain('import "classicy-appearance-test";');

		const part = (heading: string) =>
			readme.split(`\n### ${heading}\n`)[1]?.split("\n#")[0];
		expect(part("Exact")).toContain("\n- `window.document`\n");
		expect(part("Approximate")).toContain(
			"\n- `window.dialog`: the &lt;bottom&gt; side does not fit (pixels that differ: 7)\n",
		);
		expect(part("Unchecked")).toContain("\n- `menu`: no drawing\n");
		// True of a part Classicy does not have, and of a window, which Platinum's
		// rules draw in the window colors the package's theme overlays.
		expect(part("Not converted")).toBe(
			`
The scheme has no art for these parts, Classicy has no such part, or the part could not be converted. What Classicy draws of them keeps Platinum's look. The colors of a window's frame and borders, which some controls use too, are the scheme's where it gives them; every other color, the grays among them, is Platinum's.

- \`window.utility-side\`: the scheme has no art for it
- \`window.popup\`: Classicy has no such window
`,
		);
		expect(part("Unused")).toContain("\n- `scroll-bar.vertical#ghost`\n");

		expect(lines).toContain(
			"- -20786: system art `lockedBadge` (registered, not drawn)",
		);
		expect(lines).toContain(
			"- -4000: `system.files.file`, `system.files.document`",
		);
		expect(lines).toContain(
			"- -3993: `system.trash.empty`, system art `trashEmpty`",
		);
		expect(lines).toContain("- -16455: `kaleidoscope.icons.n16455`");
		expect(readme).toContain(
			'useClassicyAsset("icons", "kaleidoscope.icons.n16455")',
		);
		expect(readme).toContain("-14330, -10230");

		expect(readme).toContain("belongs to the scheme's author");
		expect(readme).toContain("Do not publish");
		expect(readme).toContain(
			"After an upgrade of Classicy to a new minor version, convert the scheme again",
		);
	});

	it("says where to keep the directory, which npm installs as a link", () => {
		const readme = text(packageFiles(inputOf()), "README.md");
		const use = readme.split("\n## Use it\n")[1].split("\n## ")[0];
		expect(use).toContain(
			"Keep this directory inside the host's directory. npm installs a directory as a link, and from outside the host a bundler may not find `@classicy/appearance-platinum` through that link. To keep it elsewhere, install a copy of it with `npm install --install-links <directory>`.",
		);
	});

	it("says so when a scheme has no icons, and leaves out an empty status", () => {
		const readme = text(packageFiles(inputOf()), "README.md");
		expect(readme).toContain("The scheme holds no icons.");
		expect(readme).not.toContain("###");
		expect(readme).not.toContain("useClassicyAsset");
	});
});

describe("escapeMarkdown", () => {
	it("leaves a plain name as it is", () => {
		expect(escapeMarkdown("Crayon OS! (v1.2), Björn's - 100%")).toBe(
			"Crayon OS! (v1.2), Björn's - 100%",
		);
	});

	it("keeps text on one line", () => {
		expect(escapeMarkdown(" a\r\n\n# b\u2028c\u0000d\t")).toBe("a \\# b c d");
	});

	it("writes markup as text", () => {
		expect(escapeMarkdown("&lt; [a](b) *c* _d_ ~e~ f|g \\ $h$")).toBe(
			"&amp;lt; \\[a\\](b) \\*c\\* \\_d\\_ \\~e\\~ f\\|g \\\\ \\$h\\$",
		);
	});

	it("makes no link of an address", () => {
		expect(escapeMarkdown("http://x.example www.x.example me@x.example")).toBe(
			"http\\://x.example www\\.x.example me\\@x.example",
		);
	});
});
