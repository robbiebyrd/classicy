import { copyFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

// Each package ships its UMD bundle under two names, byte for byte the same
// file (owner ruling of 2026-12-04, 4.0.0):
//
// - `dist/<name>.umd.cjs` for Node's `require()`. Each package is
//   "type": "module", so Node reads every `.js` file in it as an ES module:
//   `require()` of the `.js` bundle ran its factory with no `exports`,
//   `module` or `require`, and it threw (story 0223-a0y). Under `.cjs` Node
//   runs it as CommonJS. The exports map's `require` condition names it
//   under `node` (`default` is `null`, so a browser bundle that `require()`s
//   a Classicy package fails at its build), and so does `main`, which only a
//   resolver that reads no exports map, a CommonJS one, reads.
// - `dist/<name>.umd.js` for `<script>` tags and CDNs (`unpkg` and
//   `jsdelivr` name it). jsDelivr serves a `.cjs` file as
//   `application/node` with `nosniff`, so a browser refuses to run it from a
//   `<script>` tag there.
//
// Story 0223-a0y first made the `.cjs` name a small CommonJS loader that read
// the `.js` bundle and ran it with `eval`; 4.0 drops it before any release
// carried it (owner ruling of 2026-12-04). What the loader checked
// before running the bundle, that Node's own `require()` can load an ES
// module, the bundle now checks itself, first thing (classicyUmdNodeGuard).

/** The UMD bundle's CommonJS name: `classicy.umd.js` → `classicy.umd.cjs`. */
export const classicyUmdCommonJsFile = (umdFile: string): string =>
	umdFile.replace(/\.js$/, ".cjs");

/**
 * The Node releases `require()` needs. The core's UMD bundle requires
 * `react-player`, which ships ES modules only, so Node's `require()` must
 * load an ES module: on by default from Node 20.19.0, 22.12.0 and 23.0.0
 * (nodejs/node#55085; earlier only behind --experimental-require-module),
 * and an Appearance Package requires the core. Every such Node also has
 * `process.getBuiltinModule` (20.16.0, 22.3.0), with which the UMD bundles
 * reach Node's url module (bin/classicyUmdNodeUrl.ts).
 */
export const CLASSICY_UMD_NODE_FLOOR = "Node 20.19, 22.12 or later";

/** The start of the error the guard throws, the same in every build. */
export const classicyUmdNodeGuardMessage = (packageName: string): string =>
	`${packageName}: require() needs ${CLASSICY_UMD_NODE_FLOOR}, whose require() can load an ES module (react-player, which @classicy/classicy requires, ships ES modules only); this is Node `;

const CLASSICY_UNSAFE_SOURCE_CHARS: Record<string, string> = {
	"<": "\\u003C",
	">": "\\u003E",
	"/": "\\u002F",
	"\\": "\\\\",
	"\b": "\\b",
	"\f": "\\f",
	"\n": "\\n",
	"\r": "\\r",
	"\t": "\\t",
	"\0": "\\0",
	"\u2028": "\\u2028",
	"\u2029": "\\u2029",
};

/**
 * `value` as a JavaScript string literal safe to place in generated source:
 * `JSON.stringify`, then `<`, `>`, `/` and the line separators U+2028 and
 * U+2029 escaped too, so the literal can never close a `<script>` element or
 * break a line in an inline script (CodeQL js/bad-code-sanitization).
 */
export const classicySourceStringLiteral = (value: string): string =>
	JSON.stringify(value).replace(
		/[<>\b\f\n\r\t\0\u2028\u2029]|\//g,
		(c) => CLASSICY_UNSAFE_SOURCE_CHARS[c] ?? c,
	);

/**
 * The UMD bundle's first statement, `packageName`'s Node guard: when the
 * bundle runs as CommonJS (`exports` and `module` are objects) under Node
 * (`process.versions.node`) that cannot `require()` an ES module, it throws
 * an error naming the Node releases that can, before the UMD wrapper
 * `require()`s anything. Node cannot when it has no
 * `process.getBuiltinModule` (before 20.16 and 22.3), or when `module` is
 * Node's own and `process.features.require_module` is not true (missing
 * before 20.19 and 22.10, false on 22.10 and 22.11 and under
 * --no-require-module). A test runner's sandbox (Jest's), whose `module` is
 * its own and whose `require` loads `react-player` its own way (a
 * transform), is never refused for Node's `require()`. In a browser, a
 * `<script>` tag or an AMD loader, `module` or `process` is missing and the
 * guard does nothing. An expression statement (an IIFE), so it declares
 * nothing at the bundle's top level (findClassicyUmdTopLevelDeclarations);
 * it reaches `node:module` through `process.getBuiltinModule`, never a
 * `require()` a browser bundler would try to resolve.
 */
export const classicyUmdNodeGuard = (packageName: string): string =>
	`(function(){if(typeof exports=="object"&&typeof module=="object"&&module!==null&&typeof process=="object"&&process!==null&&process.versions!=null&&typeof process.versions.node=="string"){var f=process.features;if(typeof process.getBuiltinModule!="function"||(module instanceof process.getBuiltinModule("node:module")&&!(f&&f.require_module)))throw new Error(${classicySourceStringLiteral(classicyUmdNodeGuardMessage(packageName))}+process.version+(f&&f.require_module===false?" with require() of ES modules off":"")+${classicySourceStringLiteral(`. Upgrade Node, or import ${packageName} (the ES build).`)})}})();`;

/**
 * `packageName`'s UMD bundle `umdFile` (a bare file name) under both names:
 * the guard is its banner (Rollup's banners keep the source map right), and
 * once the output is written the bundle is copied, byte for byte, to its
 * `.cjs` name beside it. The copy shares the bundle's source map: both end
 * with `//# sourceMappingURL=<umdFile>.map`, which sits beside both.
 */
export function classicyUmdCommonJsPlugin(
	umdFile: string,
	packageName: string,
): Plugin {
	return {
		name: "classicy-umd-commonjs",
		banner: (chunk) =>
			chunk.fileName === umdFile ? classicyUmdNodeGuard(packageName) : "",
		writeBundle(options, bundle) {
			if (!(umdFile in bundle) || !options.dir) return;
			copyFileSync(
				join(options.dir, umdFile),
				join(options.dir, classicyUmdCommonJsFile(umdFile)),
			);
		},
	};
}

/**
 * verify:dist's problems with `packageName`'s UMD bundle `umdPath` and its
 * `.cjs` name beside it: both must exist and be byte for byte the same file
 * (so no CommonJS loader is left), and the bundle's first statement must be its
 * Node guard. `read` returns a file's bytes, or null when it is missing;
 * `parse` is Rollup's (vite's `parseAst`).
 */
export function findClassicyUmdCommonJsProblems(
	umdPath: string,
	packageName: string,
	read: (path: string) => Buffer | null,
	// Rollup's ESTree program (vite's parseAst): each node has its range.
	parse: (code: string) => { body: ReadonlyArray<object> },
): string[] {
	const cjsPath = classicyUmdCommonJsFile(umdPath);
	const umd = read(umdPath);
	const cjs = read(cjsPath);
	const problems: string[] = [];
	if (umd === null)
		problems.push(
			`${umdPath}: missing -> the UMD bundle is what <script> tags, unpkg and jsDelivr load; check the build's lib formats.`,
		);
	if (cjs === null)
		problems.push(
			`${cjsPath}: missing -> the exports map's \`require\` (under \`node\`) and \`main\` name it; classicyUmdCommonJsPlugin copies the UMD bundle to it (bin/classicyUmdCommonJs.ts).`,
		);
	if (umd === null || cjs === null) return problems;
	if (!umd.equals(cjs))
		problems.push(
			`${cjsPath}: differs from ${umdPath} -> the two names ship one file, byte for byte (no CommonJS loader): classicyUmdCommonJsPlugin copies it after the build writes it (bin/classicyUmdCommonJs.ts).`,
		);
	const source = umd.toString("utf8");
	const first = parse(source).body[0];
	// By the strings' values, not their spelling: the guard escapes its
	// literals (classicySourceStringLiteral) and a minifier may print them
	// again either way.
	const message = classicyUmdNodeGuardMessage(packageName);
	if (!classicyStringValues(first).some((value) => value === message))
		problems.push(
			`${umdPath}: its first statement is not ${packageName}'s Node guard -> an older Node's require() would fail deep in a dependency instead of naming ${CLASSICY_UMD_NODE_FLOOR}; check classicyUmdCommonJsPlugin in the package's vite.config.ts (bin/classicyUmdCommonJs.ts).`,
		);
	return problems;
}

/** Every string literal's value in an ESTree subtree. */
const classicyStringValues = (node: unknown): string[] => {
	if (node === null || typeof node !== "object") return [];
	if (Array.isArray(node)) return node.flatMap(classicyStringValues);
	const record = node as Record<string, unknown>;
	const own =
		record.type === "Literal" && typeof record.value === "string"
			? [record.value]
			: [];
	return [
		...own,
		...Object.entries(record)
			.filter(([key]) => key !== "type")
			.flatMap(([, value]) => classicyStringValues(value)),
	];
};

/** The fields of a package.json that name its entry files. */
export type ClassicyUmdManifest = {
	name?: string;
	main?: unknown;
	unpkg?: unknown;
	jsdelivr?: unknown;
	exports?: unknown;
};

/**
 * Problems with how `manifest` names its UMD bundle `umdFile` (a bare file
 * name under `dist/`): `main` and the exports map's `require` under `node`
 * name the `.cjs` name, the `require` entry's `default` is `null`, and
 * `unpkg` and `jsdelivr` name the `.js` name.
 */
export function findClassicyUmdManifestProblems(
	manifestPath: string,
	manifest: ClassicyUmdManifest,
	umdFile: string,
): string[] {
	const umd = `./dist/${umdFile}`;
	const cjs = `./dist/${classicyUmdCommonJsFile(umdFile)}`;
	const problems: string[] = [];
	const expect = (field: string, actual: unknown, wanted: unknown) => {
		if (actual !== wanted)
			problems.push(
				`${manifestPath}: ${field} is ${JSON.stringify(actual)}, not ${JSON.stringify(wanted)} -> ${wanted === cjs ? "Node's require() loads the UMD bundle by its .cjs name" : wanted === null ? "every require() resolver but Node's gets null, so a browser bundle fails at its build" : "a <script> tag and a bare CDN URL load the UMD bundle by its .js name"} (bin/classicyUmdCommonJs.ts).`,
			);
	};
	expect("main", manifest.main, cjs);
	expect("unpkg", manifest.unpkg, umd);
	expect("jsdelivr", manifest.jsdelivr, umd);
	const dot = (manifest.exports as Record<string, unknown> | undefined)?.["."];
	const required = (dot as Record<string, unknown> | undefined)?.require as
		| Record<string, unknown>
		| undefined;
	expect('exports["."].require.node', required?.node, cjs);
	expect(
		'exports["."].require.default',
		required && "default" in required ? required.default : "missing",
		null,
	);
	return problems;
}

/**
 * Problems with a packed tarball's file list (`files`, paths relative to the
 * package root, as `npm pack --json` and `pnpm pack --json` list them): it
 * must carry the UMD bundle `umdFile` under both names.
 */
export function findClassicyPackedUmdProblems(
	packer: string,
	packageName: string,
	files: readonly string[],
	umdFile: string,
): string[] {
	return [`dist/${umdFile}`, `dist/${classicyUmdCommonJsFile(umdFile)}`]
		.filter((file) => !files.includes(file))
		.map(
			(file) =>
				`${packageName} (${packer} pack): carries no ${file} -> the tarball ships the UMD bundle under both names; check \`files\` in its package.json and the build (bin/classicyUmdCommonJs.ts).`,
		);
}
