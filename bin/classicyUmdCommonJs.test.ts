// @vitest-environment node
// (the fixtures run in child Node processes and read files.)
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseAst } from "vite";
import { afterAll, describe, expect, it } from "vitest";
import { classicyBundleSpecifiers } from "./classicyBundleSpecifiers";
import {
	CLASSICY_UMD_NODE_FLOOR,
	classicySourceStringLiteral,
	classicyUmdCommonJsFile,
	classicyUmdCommonJsPlugin,
	classicyUmdNodeGuard,
	findClassicyPackedUmdProblems,
	findClassicyUmdCommonJsProblems,
	findClassicyUmdManifestProblems,
} from "./classicyUmdCommonJs";
import { findClassicyUmdTopLevelDeclarations } from "./classicyUmdNodeUrl";

// The UMD bundle under both names (4.0.0), run for real: a "type": "module"
// package holding a UMD bundle as Rollup writes one (a dependency required in
// its CommonJS branch, a global in the other), its Node guard first, under
// `.umd.js` and, byte for byte, `.umd.cjs`, which the exports map's `require`
// names under `node`, required from a CommonJS file the way a Node host's
// `require()` reaches it.

const root = mkdtempSync(join(tmpdir(), "classicy-umd-commonjs-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

// Line 3 (after the guard's line) builds the error a stack trace must name.
const WRAPPER = [
	'(function(g,f){typeof exports=="object"&&typeof module<"u"?f(exports,require("dep")):(g=typeof globalThis<"u"?globalThis:g||self,f(g.fixture={},g.dep))})(this,function(e,d){',
	'"use strict";e.value=d.value;e.file=typeof __filename<"u"?__filename:null;',
	'e.fail=function(){throw new Error("from inside the bundle")};',
	"});",
	"",
].join("\n");
const UMD = `${classicyUmdNodeGuard("fixture")}\n${WRAPPER}`;

const pkg = join(root, "node_modules/fixture");
mkdirSync(join(pkg, "dist"), { recursive: true });
writeFileSync(
	join(pkg, "package.json"),
	JSON.stringify({
		name: "fixture",
		type: "module",
		main: "./dist/fixture.umd.cjs",
		exports: {
			".": {
				require: { node: "./dist/fixture.umd.cjs", default: null },
			},
		},
	}),
);
writeFileSync(join(pkg, "dist/fixture.umd.js"), UMD);
writeFileSync(join(pkg, "dist/fixture.umd.cjs"), UMD);
mkdirSync(join(root, "node_modules/dep"), { recursive: true });
writeFileSync(join(root, "node_modules/dep/index.js"), "exports.value = 42;\n");

const host = (source: string, flags: string[] = []) => {
	const file = join(root, `host-${Math.random().toString(36).slice(2)}.cjs`);
	writeFileSync(file, source);
	const result = spawnSync(process.execPath, [...flags, file], {
		cwd: root,
		encoding: "utf8",
	});
	return { stdout: result.stdout.trim(), stderr: result.stderr };
};

// The floor: Node 20.19, 22.12 (require() of an ES module on by default,
// nodejs/node#55085; the core requires react-player, ES modules only), whose
// every release also has process.getBuiltinModule.
const FLOOR = (detail = "") =>
	`fixture: require() needs Node 20.19, 22.12 or later, whose require() can load an ES module (react-player, which @classicy/classicy requires, ships ES modules only); this is Node ${process.version}${detail}. Upgrade Node, or import fixture (the ES build).`;

describe("classicyUmdCommonJsFile", () =>
	it("names the bundle's CommonJS copy with .cjs", () => {
		expect(classicyUmdCommonJsFile("classicy.umd.js")).toBe("classicy.umd.cjs");
		expect(classicyUmdCommonJsFile("appearance-platinum.umd.js")).toBe(
			"appearance-platinum.umd.cjs",
		);
	}));

describe("the UMD bundle by its .cjs name", () => {
	// Why there are two names: in a "type": "module" package Node reads the
	// .js bundle as an ES module, so require() of it takes the global branch.
	it("is needed: require() of the .js name fails in Node", () =>
		expect(
			host(
				`try { require(${JSON.stringify(join(pkg, "dist/fixture.umd.js"))}); console.log("loaded"); } catch (e) { console.log(e.name); }`,
			).stdout,
		).toBe("TypeError"));

	it("loads as CommonJS through require() of the package", () =>
		expect(
			host(
				'const m = require("fixture"); console.log(JSON.stringify([m.value, m.file]));',
			).stdout,
		).toBe(JSON.stringify([42, join(pkg, "dist/fixture.umd.cjs")])));

	it("returns the same exports on every require()", () =>
		expect(
			host('console.log(require("fixture") === require("fixture"));').stdout,
		).toBe("true"));

	// No loader and no eval: Node runs the file, so a stack trace names it,
	// its own lines and columns.
	it("keeps a stack trace on the file's own lines and columns", () => {
		const column = WRAPPER.split("\n")[2].indexOf("new Error") + 1;
		expect(
			host(
				'try { require("fixture").fail(); } catch (e) { console.log(e.stack.split("\\n")[1].trim()); }',
			).stdout,
		).toBe(`at e.fail (${join(pkg, "dist/fixture.umd.cjs")}:4:${column})`);
	});
});

describe("classicyUmdNodeGuard", () => {
	it("names the floor the error names", () =>
		expect(CLASSICY_UMD_NODE_FLOOR).toBe("Node 20.19, 22.12 or later"));

	it("names the Node it needs when process.getBuiltinModule is missing", () =>
		expect(
			host(
				'delete process.getBuiltinModule; try { require("fixture"); } catch (e) { console.log(e.message); }',
			).stdout,
		).toBe(FLOOR()));

	// As on Node 22.10 and 22.11, where require() of an ES module is off by
	// default, or under --no-require-module.
	it("names the Node it needs when Node's require() cannot load an ES module", () =>
		expect(
			host(
				'try { require("fixture"); } catch (e) { console.log(e.message); }',
				["--no-experimental-require-module"],
			).stdout,
		).toBe(FLOOR(" with require() of ES modules off")));

	// Before 20.19 and 22.10 process.features has no require_module at all.
	it("names the Node it needs when process.features.require_module is missing", () =>
		expect(
			host(
				'delete process.features.require_module; try { require("fixture"); } catch (e) { console.log(e.message); }',
			).stdout,
		).toBe(FLOOR()));

	// It throws before the UMD wrapper require()s anything.
	it("requires nothing before it throws", () =>
		expect(
			host(
				'delete process.features.require_module; try { require("fixture"); } catch (e) {} console.log(Object.keys(require.cache).some((f) => f.includes("dep")));',
			).stdout,
		).toBe("false"));

	// A test runner's require (Jest's) loads react-player its own way (a
	// transform), so its sandbox is never refused for Node's own require().
	it("does not refuse a test runner's sandbox for Node's own require()", () =>
		expect(
			host(`
const vm = require("node:vm");
const { createRequire } = require("node:module");
const file = require.resolve("fixture");
const sandboxProcess = Object.create(process, { features: { value: { require_module: false } } });
const sandbox = vm.createContext({ process: sandboxProcess });
const compiled = vm.runInContext(
	"(function (exports, require, module, __filename, __dirname) {" + require("node:fs").readFileSync(file, "utf8") + "\\n})",
	sandbox,
	{ filename: file },
);
const mod = { exports: {} };
compiled(mod.exports, createRequire(file), mod, file, require("node:path").dirname(file));
console.log(mod.exports.value);`).stdout,
		).toBe("42"));

	// A <script> page: no `module`, no `process`; the bundle sets its global.
	it("does nothing on a <script> page", () =>
		expect(
			host(`
const vm = require("node:vm");
const page = vm.createContext({ dep: { value: 7 } });
vm.runInContext(require("node:fs").readFileSync(${JSON.stringify(join(pkg, "dist/fixture.umd.js"))}, "utf8"), page);
console.log(vm.runInContext("fixture.value", page));`).stdout,
		).toBe("7"));

	// A browser bundler's CommonJS wrapper (webpack's, esbuild's) gives the
	// bundle `module` and `exports` but no Node `process`.
	it("does nothing in a browser bundler's CommonJS wrapper", () =>
		expect(
			host(`
const vm = require("node:vm");
const page = vm.createContext({});
const run = vm.runInContext(
	"(function (exports, require, module) {" + require("node:fs").readFileSync(${JSON.stringify(join(pkg, "dist/fixture.umd.js"))}, "utf8") + "\\n})",
	page,
);
const mod = { exports: {} };
run(mod.exports, () => ({ value: 9 }), mod);
console.log(mod.exports.value);`).stdout,
		).toBe("9"));

	it("is an expression statement: it declares nothing at the top level", () =>
		expect(
			findClassicyUmdTopLevelDeclarations("dist/fixture.umd.js", UMD, parseAst),
		).toEqual([]));

	it("reaches node:module without a require() a browser bundler would resolve", () =>
		expect(classicyBundleSpecifiers(classicyUmdNodeGuard("x"))).toEqual([]));
});

describe("classicyUmdCommonJsPlugin", () => {
	const plugin = classicyUmdCommonJsPlugin(
		"classicy.umd.js",
		"@classicy/classicy",
	);

	it("puts the guard first in the UMD bundle alone", () => {
		const banner = plugin.banner as (chunk: { fileName: string }) => string;
		expect(banner({ fileName: "classicy.umd.js" })).toBe(
			classicyUmdNodeGuard("@classicy/classicy"),
		);
		expect(banner({ fileName: "classicy.es.js" })).toBe("");
		expect(banner({ fileName: "pdf-abc123.js" })).toBe("");
	});

	it("copies the written bundle to its .cjs name, byte for byte", () => {
		const dir = join(root, "write");
		mkdirSync(dir, { recursive: true });
		const bytes = Buffer.from(`${UMD}é\n`);
		writeFileSync(join(dir, "classicy.umd.js"), bytes);
		type WriteBundle = (
			options: { dir?: string },
			bundle: Record<string, unknown>,
		) => void;
		const writeBundle = plugin.writeBundle as unknown as WriteBundle;
		writeBundle({ dir }, { "classicy.umd.js": {} });
		expect(readFileSync(join(dir, "classicy.umd.cjs")).equals(bytes)).toBe(
			true,
		);
		// The ES output carries no UMD bundle, so nothing is copied.
		writeFileSync(join(dir, "classicy.umd.js"), "changed");
		writeBundle({ dir }, { "classicy.es.js": {} });
		expect(readFileSync(join(dir, "classicy.umd.cjs")).equals(bytes)).toBe(
			true,
		);
	});
});

describe("findClassicyUmdCommonJsProblems", () => {
	const NAME = "@classicy/classicy";
	const BUNDLE = `${classicyUmdNodeGuard(NAME)}${WRAPPER}`;
	const check = (files: Record<string, string>) =>
		findClassicyUmdCommonJsProblems(
			"dist/classicy.umd.js",
			NAME,
			(file) => (file in files ? Buffer.from(files[file]) : null),
			parseAst,
		);

	it("passes one file under both names, its guard first", () =>
		expect(
			check({
				"dist/classicy.umd.js": BUNDLE,
				"dist/classicy.umd.cjs": BUNDLE,
			}),
		).toEqual([]));

	it("fails a missing name", () => {
		expect(check({ "dist/classicy.umd.js": BUNDLE })).toEqual([
			"dist/classicy.umd.cjs: missing -> the exports map's `require` (under `node`) and `main` name it; classicyUmdCommonJsPlugin copies the UMD bundle to it (bin/classicyUmdCommonJs.ts).",
		]);
		expect(check({ "dist/classicy.umd.cjs": BUNDLE })).toEqual([
			"dist/classicy.umd.js: missing -> the UMD bundle is what <script> tags, unpkg and jsDelivr load; check the build's lib formats.",
		]);
	});

	// Story 0223-a0y's loader read the .js bundle and ran it with eval.
	it("fails a .cjs name that is not the same file, a CommonJS loader", () =>
		expect(
			check({
				"dist/classicy.umd.js": BUNDLE,
				"dist/classicy.umd.cjs":
					'eval(require("node:fs").readFileSync(__dirname + "/classicy.umd.js", "utf8"));\n',
			}),
		).toEqual([
			"dist/classicy.umd.cjs: differs from dist/classicy.umd.js -> the two names ship one file, byte for byte (no CommonJS loader): classicyUmdCommonJsPlugin copies it after the build writes it (bin/classicyUmdCommonJs.ts).",
		]));

	it("fails a bundle whose first statement is not its own package's guard", () => {
		const problem =
			"dist/classicy.umd.js: its first statement is not @classicy/classicy's Node guard -> an older Node's require() would fail deep in a dependency instead of naming Node 20.19, 22.12 or later; check classicyUmdCommonJsPlugin in the package's vite.config.ts (bin/classicyUmdCommonJs.ts).";
		for (const bundle of [
			WRAPPER,
			`void 0;${BUNDLE}`,
			`${classicyUmdNodeGuard("@classicy/other")}${WRAPPER}`,
		])
			expect(
				check({
					"dist/classicy.umd.js": bundle,
					"dist/classicy.umd.cjs": bundle,
				}),
			).toEqual([problem]);
	});
});

describe("findClassicyUmdManifestProblems", () => {
	const MANIFEST = {
		main: "./dist/classicy.umd.cjs",
		unpkg: "./dist/classicy.umd.js",
		jsdelivr: "./dist/classicy.umd.js",
		exports: {
			".": {
				import: "./dist/classicy.es.js",
				require: {
					types: "./dist/types/src/index.d.cts",
					node: "./dist/classicy.umd.cjs",
					default: null,
				},
			},
		},
	};
	const check = (changes: Record<string, unknown> = {}) =>
		findClassicyUmdManifestProblems(
			"package.json",
			{ ...MANIFEST, ...changes },
			"classicy.umd.js",
		);

	it("passes main and require on the .cjs name, the CDN fields on the .js name", () =>
		expect(check()).toEqual([]));

	it("fails 3.11's main (the .js name) and a manifest with no CDN fields", () =>
		expect(
			check({
				main: "./dist/classicy.umd.js",
				unpkg: undefined,
				jsdelivr: undefined,
			}),
		).toEqual([
			'package.json: main is "./dist/classicy.umd.js", not "./dist/classicy.umd.cjs" -> Node\'s require() loads the UMD bundle by its .cjs name (bin/classicyUmdCommonJs.ts).',
			'package.json: unpkg is undefined, not "./dist/classicy.umd.js" -> a <script> tag and a bare CDN URL load the UMD bundle by its .js name (bin/classicyUmdCommonJs.ts).',
			'package.json: jsdelivr is undefined, not "./dist/classicy.umd.js" -> a <script> tag and a bare CDN URL load the UMD bundle by its .js name (bin/classicyUmdCommonJs.ts).',
		]));

	it("fails a require entry that is not Node's alone", () =>
		expect(
			check({
				exports: {
					".": { require: { node: "./dist/classicy.umd.js" } },
				},
			}),
		).toEqual([
			'package.json: exports["."].require.node is "./dist/classicy.umd.js", not "./dist/classicy.umd.cjs" -> Node\'s require() loads the UMD bundle by its .cjs name (bin/classicyUmdCommonJs.ts).',
			'package.json: exports["."].require.default is "missing", not null -> every require() resolver but Node\'s gets null, so a browser bundle fails at its build (bin/classicyUmdCommonJs.ts).',
		]));
});

describe("findClassicyPackedUmdProblems", () => {
	it("passes a tarball with both names", () =>
		expect(
			findClassicyPackedUmdProblems(
				"npm",
				"@classicy/classicy",
				["package.json", "dist/classicy.umd.js", "dist/classicy.umd.cjs"],
				"classicy.umd.js",
			),
		).toEqual([]));

	it("names each name a tarball lacks", () =>
		expect(
			findClassicyPackedUmdProblems(
				"pnpm",
				"@classicy/classicy",
				["package.json"],
				"classicy.umd.js",
			),
		).toEqual([
			"@classicy/classicy (pnpm pack): carries no dist/classicy.umd.js -> the tarball ships the UMD bundle under both names; check `files` in its package.json and the build (bin/classicyUmdCommonJs.ts).",
			"@classicy/classicy (pnpm pack): carries no dist/classicy.umd.cjs -> the tarball ships the UMD bundle under both names; check `files` in its package.json and the build (bin/classicyUmdCommonJs.ts).",
		]));
});

describe("classicySourceStringLiteral", () => {
	it("escapes what could end a script element or an inline script's line", () => {
		const literal = classicySourceStringLiteral(
			'</script><!-- a/b \u2028 \u2029 \\ "q"',
		);
		expect(literal).not.toMatch(/[<>/\u2028\u2029]/);
		// Still the same string once evaluated.
		expect(JSON.parse(literal.replace(/\\u002F/g, "/"))).toBe(
			'</script><!-- a/b \u2028 \u2029 \\ "q"',
		);
		// biome-ignore lint/security/noGlobalEval: evaluating the literal is the test
		expect(eval(literal)).toBe('</script><!-- a/b \u2028 \u2029 \\ "q"');
	});

	it("leaves the guard free of a raw '<', '>' or '/' in its strings", () => {
		const guard = classicyUmdNodeGuard("@classicy/classicy");
		const strings = guard.match(/"(?:[^"\\]|\\.)*"/g) ?? [];
		expect(strings.some((s) => s.includes("@classicy"))).toBe(true);
		for (const s of strings) expect(s).not.toMatch(/[<>/]/);
	});
});
