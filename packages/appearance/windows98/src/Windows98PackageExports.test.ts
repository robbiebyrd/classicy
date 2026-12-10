import { execFile, execFileSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as sass from "sass";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// What @classicy/appearance-windows98 publishes (as System 7's
// System7PackageExports.test.ts): its exports, which point at what
// its own build emits (bin/verify-dist.mjs checks that), and what the packers
// put in its tarball, its packed manifest included.

const packageDir = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(
	readFileSync(path.join(packageDir, "package.json"), "utf8"),
) as {
	version: string;
	types?: string;
	main?: string;
	unpkg?: string;
	jsdelivr?: string;
	module?: string;
	files: string[];
	exports: Record<string, unknown>;
	scripts: Record<string, string>;
};

describe("the exports", () => {
	it("are the bundles with their types, the SCSS and the two strict-CSP stylesheets", () =>
		expect(pkg.exports).toEqual({
			".": {
				import: {
					types: "./dist/types/index.d.ts",
					default: "./dist/appearance-windows98.es.js",
				},
				// Node's require() takes the UMD bundle by its .cjs name (the
				// same file as its .js name, 4.0.0), any other resolver null (a
				// browser bundle fails at its build, not when it runs); a
				// CommonJS TypeScript host the .d.cts twins (story 0223-a0y).
				require: {
					types: "./dist/types/index.d.cts",
					node: "./dist/appearance-windows98.umd.cjs",
					default: null,
				},
			},
			"./scss/*": "./src/styles/*",
			"./classicy-windows98.css": "./dist/classicy-windows98.css",
			"./classicy-windows98.fonts.css": "./dist/classicy-windows98.fonts.css",
		}));

	it("name the types and the bundles at the top level too", () => {
		expect(pkg.types).toBe("./dist/types/index.d.ts");
		expect(pkg.main).toBe("./dist/appearance-windows98.umd.cjs");
		// The same UMD bundle by its .js name, for <script> tags and CDNs
		// (4.0.0: jsDelivr serves a .cjs file as application/node, nosniff).
		expect(pkg.unpkg).toBe("./dist/appearance-windows98.umd.js");
		expect(pkg.jsdelivr).toBe("./dist/appearance-windows98.umd.js");
		expect(pkg.module).toBe("./dist/appearance-windows98.es.js");
	});

	it("builds, then verifies the build", () =>
		expect(pkg.scripts.build).toBe("vite build && pnpm verify:dist"));
});

// The SCSS export, resolved as a host's Sass resolves it: a scratch host
// whose node_modules/@classicy/appearance-windows98 links this package, so
// Node's resolution goes through this package.json's `exports`, and whose
// node_modules/@classicy/classicy links the core, for the vocabulary the
// sheet loads as `pkg:@classicy/classicy/scss/*`.
describe("the SCSS export", () => {
	let host = "";
	beforeAll(() => {
		host = mkdtempSync(path.join(tmpdir(), "windows98-scss-host-"));
		mkdirSync(path.join(host, "node_modules/@classicy"), { recursive: true });
		writeFileSync(path.join(host, "package.json"), '{"type":"module"}');
		symlinkSync(
			packageDir,
			path.join(host, "node_modules/@classicy/appearance-windows98"),
			"dir",
		);
		symlinkSync(
			path.resolve(packageDir, "../../.."),
			path.join(host, "node_modules/@classicy/classicy"),
			"dir",
		);
	});
	afterAll(() => rmSync(host, { recursive: true, force: true }));
	const compile = (scss: string) =>
		sass.compileString(scss, {
			importers: [new sass.NodePackageImporter(host)],
		}).css;

	// Unlike System 7's, the whole sheet compiles through the export: it
	// loads nothing of another package's (its screen savers' index ships
	// beside it), only the core's vocabulary.
	it("serves the package stylesheet at @classicy/appearance-windows98/scss/windows98, whole", () =>
		expect(
			compile('@use "pkg:@classicy/appearance-windows98/scss/windows98";'),
		).toMatch(
			/^@layer classicy\.package \{\s*\.classicyDesktop\[data-classicy-appearance=windows98\]/,
		));

	it("serves the partials at @classicy/appearance-windows98/scss/<partial>", () =>
		expect(
			compile(
				'@use "pkg:@classicy/appearance-windows98/scss/pixel";\n.a { width: pixel.px(3); }',
			),
		).toMatch(/^\.a \{\s*width: calc\(/));

	it("serves nothing outside src/styles", () =>
		expect(() =>
			compile('@use "pkg:@classicy/appearance-windows98/scss/../index";'),
		).toThrow(/Can't find stylesheet/));
});

// What the packers really put in the tarball. `files` ships src/styles, which
// holds tests too; src/styles/.npmignore keeps them out (npm and pnpm both
// honor a nested .npmignore inside a "files" directory).
type PackedFile = { path: string };
const PACKERS = [
	{
		name: "npm",
		command: "npm",
		args: ["pack", "--dry-run", "--json", "--ignore-scripts"],
		files: (json: unknown) => (json as Array<{ files: PackedFile[] }>)[0].files,
	},
	{
		name: "pnpm",
		command: "pnpm",
		args: ["--config.ignore-scripts=true", "pack", "--dry-run", "--json"],
		files: (json: unknown) => (json as { files: PackedFile[] }).files,
	},
];

const pack = ({ command, args, files }: (typeof PACKERS)[number]) =>
	new Promise<string[] | { unavailable: string }>((done, fail) =>
		execFile(
			command,
			args,
			{ cwd: packageDir, maxBuffer: 64 * 1024 * 1024 },
			(error, stdout, stderr) => {
				if ((error as NodeJS.ErrnoException | null)?.code === "ENOENT")
					return done({ unavailable: `${command} is not on the PATH` });
				if (error) return fail(new Error(`${command} pack failed: ${stderr}`));
				done(files(JSON.parse(stdout)).map((file) => file.path));
			},
		),
	);

// The fonts' readme and license files, which the fonts' license (CC BY-SA
// 3.0) and readmes require to travel with the faces.
const fontNotices = readdirSync(path.join(packageDir, "src/assets/fonts"))
	.filter((file) => file.endsWith(".txt"))
	.sort()
	.map((file) => `src/assets/fonts/${file}`);

// Every stylesheet ships: the package loads nothing a tarball lacks.
const styleSheets = readdirSync(path.join(packageDir, "src/styles"), {
	recursive: true,
})
	.map((file) => String(file).split(path.sep).join("/"))
	.filter((file) => file.endsWith(".scss"))
	.map((file) => `src/styles/${file}`);
// The screen savers' stylesheet index, which the whole sheet loads.
const saverSheets = readdirSync(path.join(packageDir, "src/screenSavers"))
	.filter((file) => file.endsWith(".scss"))
	.map((file) => `src/screenSavers/${file}`);

describe.each(PACKERS)("the tarball, as $name packs it", (packer) => {
	let packed: string[] | { unavailable: string };
	beforeAll(async () => {
		packed = await pack(packer);
	}, 120_000);
	const files = (skip: (note: string) => never) =>
		Array.isArray(packed) ? packed : skip(packed.unavailable);

	it("ships every stylesheet, the README, the license and the fonts' notices", ({
		skip,
	}) => {
		expect(styleSheets).toContain("src/styles/windows98.scss");
		expect(saverSheets).toEqual([
			"src/screenSavers/_windows98ScreenSavers.scss",
		]);
		expect(fontNotices).toEqual([
			"src/assets/fonts/font-bold-license.txt",
			"src/assets/fonts/font-bold-readme.txt",
			"src/assets/fonts/font-license.txt",
			"src/assets/fonts/font-readme.txt",
			"src/assets/fonts/r95-readme.txt",
		]);
		expect(files(skip)).toEqual(
			expect.arrayContaining([
				"package.json",
				"README.md",
				"LICENSE",
				...styleSheets,
				...saverSheets,
				...fontNotices,
			]),
		);
	});

	it("ships no test, no other source, no build script and nothing else from resources/ or assets/", ({
		skip,
	}) => {
		const shipped = files(skip);
		expect(shipped.filter((file) => /\.test\./.test(file))).toEqual([]);
		expect(
			shipped.filter(
				(file) =>
					!["package.json", "README.md", "LICENSE"].includes(file) &&
					!fontNotices.includes(file) &&
					!saverSheets.includes(file) &&
					!file.startsWith("dist/") &&
					!file.startsWith("src/styles/"),
			),
		).toEqual([]);
	});
});

// pnpm rewrites the workspace protocol when it packs (and publishes): the
// core's peer range becomes `^<version>`, the lockstep version (design
// 0014-ahm decision 5). A `workspace:` range left in the published manifest
// would not install.
describe("the packed package.json, as pnpm packs it", () => {
	let manifest: {
		peerDependencies?: Record<string, string>;
		devDependencies?: Record<string, string>;
	} | null = null;
	let out = "";
	beforeAll(() => {
		out = mkdtempSync(path.join(tmpdir(), "windows98-pack-"));
		try {
			execFileSync(
				"pnpm",
				["--config.ignore-scripts=true", "pack", "--pack-destination", out],
				{ cwd: packageDir, stdio: "pipe" },
			);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
			throw error;
		}
		const [tarball] = readdirSync(out).filter((f) => f.endsWith(".tgz"));
		manifest = JSON.parse(
			execFileSync(
				"tar",
				["-xOzf", path.join(out, tarball), "package/package.json"],
				{
					encoding: "utf8",
				},
			),
		);
	}, 120_000);
	afterAll(() => rmSync(out, { recursive: true, force: true }));

	it("peer-depends on the core at ^<version>", ({ skip }) => {
		if (!manifest) return skip("pnpm is not on the PATH");
		expect(manifest.peerDependencies?.["@classicy/classicy"]).toBe(
			`^${pkg.version}`,
		);
	});

	it("names no workspace: range", ({ skip }) => {
		if (!manifest) return skip("pnpm is not on the PATH");
		expect(JSON.stringify(manifest)).not.toContain("workspace:");
	});
});
