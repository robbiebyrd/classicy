#!/usr/bin/env node
// The dist check for @classicy/appearance-platinum (plan 0015-kxa §3.4), run
// by its `build` script after `vite build`, from the package folder. Until
// 3.0 the core's bundle carried Platinum and the core's check-dist-imports.mjs
// checked it (its invariants 5, 7, 9 and 12); the core now checks that it
// carries none of it, and this checks that Platinum ships whole on its own.
// The helpers are the core's bin/ modules, shared by both checks.
//
// 1. THE CORE IS AN IMPORT, NOT A COPY. Both bundles import
//    `@classicy/classicy` (the ES bundle with `import`, the UMD bundle with
//    `require`), externalize nothing but the core and React, and carry none
//    of the core's registry code: a bundle that carried its own copy would
//    register Platinum into registries nothing reads (design 0014-ahm,
//    anti-goal "Two copies of the registries"). No external specifier
//    carries a Vite query (the core's invariant 1). zod is carried on purpose,
//    as the core carries it: the core's schema forms read zod's internals on
//    the screen savers' config schemas, so both packages ship the zod their
//    release was built with (plan 0016-vbq §2.1).
//
// 2. DIST/ASSETS HOLDS EVERY PACKAGE FILE, AS AUTHORED. Exactly the fonts
//    (src/assets/fonts), the art (src/assets/art, SVG and WebP), the cursors
//    (src/assets/cursors), the wallpapers (src/assets/wallpapers, WebP, not
//    its photos/ folder), the two sound sprites
//    (src/assets/sounds/platinum/platinum.{ogg,m4a}) and the screen savers'
//    art (src/screenSavers/**/*.webp, plan 0016-vbq §2.1),
//    each under its source name and byte-identical to its source, so an
//    image optimizer or a WebP pass added to vite.config.ts fails here
//    (0131-ku3's review). The art and wallpapers are WebP since plan 0019-fb7
//    §6.4: a PNG or JPG there fails, unless PLATINUM_ORIGINAL_FORMAT_EXCEPTIONS
//    names it (an image the browser check, bin/check-webp-in-browsers.ts,
//    found drawn differently from its WebP, kept in its own format). dist/
//    itself holds only the two bundles and their maps, the two strict-CSP
//    stylesheets, assets/ and types/.
//
// 3. NOTHING BUT THE HALFTONE MASK IS INLINED. Every `data:` URI in either
//    bundle is an image/svg+xml (ruling E17: Platinum's only mask, which needs
//    no CORS fetch). The ES bundle's `new URL("assets/…", import.meta.url)`
//    references each name a file in dist/assets, and every file there is
//    referenced.
//
// 4. THE LOOK SHIPS IN BOTH BUNDLES AND AS dist/classicy-platinum.css. Each
//    bundle carries the package stylesheet (`platinum.scss?inline`) as exactly
//    one non-empty `@layer classicy.package` block scoped under
//    `[data-classicy-appearance=…]`, never nested in `classicy.base`; and
//    dist/classicy-platinum.css, which strict-CSP hosts link after the core's
//    classicy.css, opens with the layer order and is that block, byte for byte.
//
// 5. EVERY STYLESHEET IN DIST/ IS ASCII ONLY, OR OPENS WITH `@charset "UTF-8";`
//    (the core's invariant 9): a linked file served without an HTTP charset
//    takes a non-UTF-8 page's encoding.
//
// 6. THE FONTS SHIP AS A STYLESHEET TOO. dist/classicy-platinum.fonts.css holds
//    only unlayered `@font-face` rules, exactly one per face the runtime
//    registers (PLATINUM_FONT_FACES), each the rule the runtime writes, and
//    every url() names the face's own file in dist/assets.
//
// 7. DIST/TYPES DECLARES THE PACKAGE. dist/types/index.d.ts (the `types`
//    export) exists, and no declaration is for a test, a test helper, a story,
//    a build script or an imported JSON file (platinumJson is typed
//    PlatinumJson, on the core's types; nothing imports platinum.json.d.ts).
//    Every relative specifier in a declaration carries its extension
//    (`./hooks.js`): the package is `"type": "module"`, so a host on
//    `moduleResolution: node16` or `nodenext` resolves no other. And no
//    declaration map (.d.ts.map): the dts() call passes
//    `compilerOptions: { declarationMap: false }` (plan 0019-fb7 §2.1). And
//    each .d.ts has its .d.cts twin, its relative specifiers ending in .cjs
//    (bin/classicyCommonJsDeclarations.ts): the exports map's `require`
//    types for a CommonJS TypeScript host (story 0223-a0y).
//
// 8. BOTH BUNDLES USE THE PRODUCTION JSX RUNTIME (the core's invariant 13).
//    No import of react/jsx-dev-runtime, no jsxDEV() call, no absolute
//    build-machine path in a fileName option: the package's vite.config.ts
//    forces the production transform, because a shell with
//    NODE_ENV=development otherwise ships the dev one (plan 0016-vbq §2.1).
//
// 9. EVERY STYLESHEET KEEPS TO THE BROWSER FLOOR'S CSS MATH (the core's
//    invariant 15): a declaration calling `round()` or another function
//    Chrome 120, Safari 16.2 or Firefox 113 lacks carries a fallback, an
//    earlier declaration of its property that calls none, or an enclosing
//    `@supports` testing it (bin/classicyCssFloor.ts).
//
// 10. SOURCE MAPS CARRY CLASSICY'S OWN TEXT ONLY (the core's invariant 16,
//    plan 0019-fb7 Part 1). Every dist/*.js.map has null text for each
//    node_modules/ (zod) and embedded asset source, lists every vendor source
//    in x_google_ignoreList, and keeps the text of each src/ source
//    (classicySourceMapTextPlugin, bin/classicySourceMapText.ts).
//
// 11. BOTH BUNDLES LOAD IN NODE, SILENTLY (the core's invariant 19, story
//    0223-a0y). A server-rendering host imports the package in Node:
//    appearance-platinum.es.js is imported, and appearance-platinum.umd.cjs,
//    what `require()` resolves to there, required, each in a child Node
//    process (bin/classicyNodeImport.ts), once with the browser's globals
//    deleted and once with Node's own globals but `localStorage` and
//    `sessionStorage` failing on any read; each must load, registering the
//    package into the core it imports, without throwing, without a
//    load-time task throwing, without a process warning and without writing
//    to the console. The UMD bundle ships under two names, byte for byte
//    (4.0.0, bin/classicyUmdCommonJs.ts): appearance-platinum.umd.cjs, which
//    Node runs as CommonJS (in this "type": "module" package Node reads a .js
//    file as an ES module), for `require()`, and appearance-platinum.umd.js for
//    `<script>` tags and CDNs; no CommonJS loader is left, `main`, `unpkg`,
//    `jsdelivr` and the exports map's `require` name them, and the bundle's
//    first statement is its Node guard, which names the Node `require()`
//    needs. The UMD bundle requires no Node built-in (its asset URLs reach
//    Node's url module through process.getBuiltinModule,
//    bin/classicyUmdNodeUrl.ts; invariant 1 allows only the core and React)
//    and declares nothing at its top level (no global on a `<script>` page).
//    The core must be built first: the bundles import it.
//
// 12. THE ES BUNDLE IS NO CLIENT MODULE (story 0224-siu): it does not start
//    with a "use client" directive, which the core's ES entry does (its
//    invariant 20). The package registers Platinum when it runs, which must
//    happen in the browser, so a host imports it from a client module. Marked
//    as a client module, a server component's import of it (`import
//    "@classicy/appearance-platinum"` in the root layout) builds, but the browser
//    never runs it and the desktop draws no package; unmarked, that import
//    fails the host's build (Next.js 16.4.6, webpack and Turbopack:
//    `Attempted to call encodeClassicyPixelArtRows() from the server`), which
//    says where it went wrong (findClassicyNoUseClientProblems,
//    bin/classicyUseClient.ts).

import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";
import { exit } from "node:process";
import { parseAst } from "vite";
import { classicyBundleSpecifiers } from "../../../../bin/classicyBundleSpecifiers.ts";
import { findClassicyCommonJsDeclarationProblems } from "../../../../bin/classicyCommonJsDeclarations.ts";
import { findClassicyCssFloorProblems } from "../../../../bin/classicyCssFloor.ts";
import { findClassicyExtensionlessSpecifiers } from "../../../../bin/classicyDeclarationSpecifiers.ts";
import {
	compareClassicyAssetNames,
	findClassicyStrayAssetUrls,
} from "../../../../bin/classicyDistAssets.ts";
import { findClassicyCssCharsetProblem } from "../../../../bin/classicyDistCharset.ts";
import { findClassicyDevJsxProblems } from "../../../../bin/classicyDistJsx.ts";
import {
	findClassicyBuildScriptDeclarations,
	findClassicyJsonDeclarations,
	findClassicyTestDeclarations,
} from "../../../../bin/classicyDistTypes.ts";
import {
	classicyFontStylesheetFile,
	findClassicyFontStylesheetProblems,
} from "../../../../bin/classicyFontStylesheet.ts";
import { findClassicyNodeImportProblems } from "../../../../bin/classicyNodeImport.ts";
import { findClassicyPackageCssProblems } from "../../../../bin/classicyPackageCss.ts";
import { findClassicySourceMapTextProblems } from "../../../../bin/classicySourceMapText.ts";
import { CLASSICY_LAYER_ORDER } from "../../../../bin/classicyStyleInjector.ts";
import {
	classicyUmdCommonJsFile,
	findClassicyUmdCommonJsProblems,
	findClassicyUmdManifestProblems,
} from "../../../../bin/classicyUmdCommonJs.ts";
import { findClassicyUmdTopLevelDeclarations } from "../../../../bin/classicyUmdNodeUrl.ts";
import { findClassicyNoUseClientProblems } from "../../../../bin/classicyUseClient.ts";
import { PLATINUM_FONT_FACES } from "../src/assets/platinumFonts.internal.ts";

const DIST = "dist";
const ES = join(DIST, "appearance-platinum.es.js");
const UMD = join(DIST, "appearance-platinum.umd.js");
const UMD_CJS = join(
	DIST,
	classicyUmdCommonJsFile("appearance-platinum.umd.js"),
);
const BUNDLES = [ES, UMD];
const STYLESHEET = join(DIST, "classicy-platinum.css");
const FONT_STYLESHEET = join(DIST, classicyFontStylesheetFile("platinum"));
const TYPES = join(DIST, "types");

let failed = false;
const report = (problems, ok) => {
	for (const problem of problems) console.error(problem);
	if (problems.length) failed = true;
	else console.log(ok);
};
const read = (file) => readFile(file, "utf8").catch(() => null);
const bundles = await Promise.all(
	BUNDLES.map(async (file) => ({ file, source: (await read(file)) ?? "" })),
);

// Invariant 1: the core is an import, not a copy.
const EXTERNAL = [
	"@classicy/classicy",
	"react",
	"react-dom",
	"react/jsx-runtime",
];
// Strings only the core's registries hold (their log messages): a bundle that
// carried its own copy of a registry would carry its messages too
// (verify-dist.test.ts checks each is still in the core).
const CORE_REGISTRY_MARKERS = [
	"was not registered: ",
	"cannot be unregistered; register a package with its id to replace it.",
	"Ignored forbidden key",
	"Rejected sound pack",
];
{
	const problems = [];
	for (const { file, source } of bundles) {
		const specifiers = classicyBundleSpecifiers(source);
		for (const specifier of new Set(specifiers)) {
			if (specifier.includes("?"))
				problems.push(
					`${file}: externalizes "${specifier}", which carries a Vite query -> an asset import must stay bundled.`,
				);
			else if (!EXTERNAL.includes(specifier))
				problems.push(
					`${file}: externalizes "${specifier}", which is not the core or React -> check \`external\` in vite.config.ts.`,
				);
		}
		if (!specifiers.includes("@classicy/classicy"))
			problems.push(
				`${file}: does not import @classicy/classicy -> the core must stay external (a peer dependency), or Platinum registers into a copy of the registries nothing reads.`,
			);
		for (const marker of CORE_REGISTRY_MARKERS)
			if (source.includes(marker))
				problems.push(
					`${file}: carries the core's registry code (${JSON.stringify(marker)}) -> @classicy/classicy must stay external.`,
				);
	}
	report(
		problems,
		`${BUNDLES.join(", ")}: import @classicy/classicy, externalize only it and React, carry none of it`,
	);
}

// Invariant 2: dist/assets holds every package file, byte for byte.
const listFiles = async (dir, accept = () => true) =>
	(await readdir(dir, { withFileTypes: true }).catch(() => []))
		.filter((entry) => entry.isFile() && accept(entry.name))
		.map((entry) => join(dir, entry.name));
// The originals kept in their own format, by path under src/assets: the
// sources CLASSICY_WEBP_KEEP_ORIGINAL (bin/convert-images-to-webp.ts) keeps.
// alias.png: Chromium draws seven of its nine translucent pixels one level
// darker from its WebP.
const PLATINUM_ORIGINAL_FORMAT_EXCEPTIONS = ["art/alias.png"];
const ORIGINAL_FORMAT = /\.(?:png|jpe?g)$/i;
const SRC_ASSETS = join("src", "assets");
const isOriginalFormatException = (file) =>
	PLATINUM_ORIGINAL_FORMAT_EXCEPTIONS.includes(
		relative(SRC_ASSETS, file).split(sep).join("/"),
	);
// The art and the wallpapers, each folder's images in any format.
const images = [
	...(await listFiles(join(SRC_ASSETS, "art"), (n) =>
		/\.(?:svg|webp|png|jpe?g)$/i.test(n),
	)),
	...(await listFiles(join(SRC_ASSETS, "wallpapers"), (n) =>
		/\.(?:webp|png|jpe?g)$/i.test(n),
	)),
];
const originals = images.filter(
	(file) => ORIGINAL_FORMAT.test(file) && !isOriginalFormatException(file),
);
// The screen savers' folders, one per saver, each holding its art.
const saverDirs = (
	await readdir(join("src", "screenSavers"), { withFileTypes: true }).catch(
		() => [],
	)
)
	.filter((entry) => entry.isDirectory())
	.map((entry) => join("src", "screenSavers", entry.name));
const sources = [
	...(await listFiles("src/assets/fonts", (n) => n.endsWith(".woff2"))),
	...images.filter((file) => !originals.includes(file)),
	...(await listFiles("src/assets/cursors")),
	...["ogg", "m4a"].map((ext) =>
		join("src", "assets", "sounds", "platinum", `platinum.${ext}`),
	),
	...(
		await Promise.all(
			saverDirs.map((dir) => listFiles(dir, (n) => n.endsWith(".webp"))),
		)
	).flat(),
];
const shipped = await readdir(join(DIST, "assets")).catch(() => []);
{
	const problems = originals.map(
		(file) =>
			`${file}: ships in its original format -> the package's art and wallpapers ship as WebP: convert it (node bin/convert-images-to-webp.ts packages/appearance/platinum) and git rm the original, or list it in PLATINUM_ORIGINAL_FORMAT_EXCEPTIONS if the browser check keeps it.`,
	);
	const sourceOf = new Map();
	for (const source of sources) {
		const name = basename(source);
		if (sourceOf.has(name))
			problems.push(
				`${source}: shares its name with ${sourceOf.get(name)} -> both would ship as dist/assets/${name}; rename one.`,
			);
		sourceOf.set(name, source);
	}
	const { missing, extra } = compareClassicyAssetNames(
		[...sourceOf.keys()],
		shipped,
	);
	if (missing.length || extra.length)
		problems.push(
			`${join(DIST, "assets")}: missing ${missing.join(", ") || "none"}; extra ${extra.join(", ") || "none"} -> check noInlineAppearanceAssetsPlugin and assetFileNames in vite.config.ts.`,
		);
	for (const name of shipped) {
		const source = sourceOf.get(name);
		if (!source) continue;
		const [authored, emitted] = await Promise.all([
			readFile(source).catch(() => null),
			readFile(join(DIST, "assets", name)),
		]);
		if (authored === null || !authored.equals(emitted))
			problems.push(
				`${join(DIST, "assets", name)}: differs from ${source} -> package files ship byte for byte; check the build's plugins (an image optimizer?).`,
			);
	}
	const top = new Set([
		"appearance-platinum.es.js",
		"appearance-platinum.es.js.map",
		"appearance-platinum.umd.js",
		"appearance-platinum.umd.js.map",
		basename(UMD_CJS),
		basename(STYLESHEET),
		basename(FONT_STYLESHEET),
		"assets",
		"types",
	]);
	for (const name of (await readdir(DIST).catch(() => [])).sort())
		if (!top.has(name))
			problems.push(
				`${join(DIST, name)}: not a file the package ships -> the package's dist holds its two bundles and their maps, the UMD bundle's .cjs name, ${basename(STYLESHEET)}, ${basename(FONT_STYLESHEET)}, assets/ and types/.`,
			);
	report(
		problems,
		`${join(DIST, "assets")}: ${shipped.length} file(s), exactly the package's, each byte-identical to its source`,
	);
}

// Invariant 3: nothing but the halftone mask is inlined; the files are
// referenced from the ES bundle.
{
	const problems = [];
	for (const { file, source } of bundles) {
		const types = new Set(
			[...source.matchAll(/data:([a-z]+\/[a-z0-9.+-]+)[;,]/g)].map((m) => m[1]),
		);
		for (const type of [...types].filter((t) => t !== "image/svg+xml"))
			problems.push(
				`${file}: inlines ${type} -> only the halftone mask (image/svg+xml, ruling E17) may be inlined; check noInlineAppearanceAssetsPlugin.`,
			);
	}
	const es = bundles.find(({ file }) => file === ES)?.source ?? "";
	const { refs, stray } = findClassicyStrayAssetUrls(es, shipped);
	if (stray.length)
		problems.push(
			`${ES}: new URL() names no file in dist/assets: ${stray.join(", ")}`,
		);
	const referenced = new Set(refs.map((ref) => ref.slice("assets/".length)));
	for (const name of shipped.filter((n) => !referenced.has(n)).sort())
		problems.push(
			`${ES}: references no new URL() for ${name} in dist/assets -> nothing loads it.`,
		);
	report(
		problems,
		`${BUNDLES.join(", ")}: inline only the halftone mask; ${refs.length} file reference(s), one per file in dist/assets`,
	);
}

// Invariant 4: the package stylesheet, in both bundles and as a file.
{
	const css = await read(STYLESHEET);
	report(
		findClassicyPackageCssProblems({
			layerOrder: CLASSICY_LAYER_ORDER,
			bundles,
			baseStylesheets: [],
			packageStylesheets: css === null ? [] : [{ file: STYLESHEET, css }],
			requiredBundles: BUNDLES,
			requiredPackageStylesheets: [STYLESHEET],
		}),
		`${STYLESHEET}: the package stylesheet both bundles inject, after the layer order`,
	);
}

// Invariant 5: every stylesheet decodes the same under any page encoding.
{
	const problems = [];
	const cssFiles = (await readdir(DIST).catch(() => []))
		.filter((f) => f.endsWith(".css"))
		.sort()
		.map((f) => join(DIST, f));
	for (const file of cssFiles) {
		const problem = findClassicyCssCharsetProblem(file, await readFile(file));
		if (problem) problems.push(problem);
	}
	report(
		problems,
		`stylesheet charset: ${cssFiles.length} .css file(s), each ASCII only or opening with @charset "UTF-8"`,
	);
}

// Invariant 6: the font stylesheet.
{
	const css = await read(FONT_STYLESHEET);
	const assets = new Set(shipped);
	report(
		findClassicyFontStylesheetProblems(
			FONT_STYLESHEET,
			css,
			PLATINUM_FONT_FACES,
			(url) => url.startsWith("assets/") && assets.has(url.slice(7)),
		),
		`${FONT_STYLESHEET}: the ${PLATINUM_FONT_FACES.length} @font-face rules the runtime writes, unlayered, each url() its own file in assets/`,
	);
}

// Invariant 7: the type declarations.
{
	const problems = [];
	const declarations = (
		await readdir(TYPES, { recursive: true }).catch(() => [])
	).map(String);
	if (!declarations.includes("index.d.ts"))
		problems.push(
			`${join(TYPES, "index.d.ts")}: missing -> the package's \`types\` export points at it; check dts in vite.config.ts.`,
		);
	const maps = declarations.filter((file) => file.endsWith(".d.ts.map")).sort();
	if (maps.length)
		problems.push(
			`${TYPES}: ${maps.length} declaration map(s) (${maps.slice(0, 5).join(", ")}) -> each dts() call must pass compilerOptions: { declarationMap: false }.`,
		);
	const tests = findClassicyTestDeclarations(declarations);
	if (tests.length)
		problems.push(
			`${TYPES}: ${tests.length} declaration(s) of tests, test helpers or stories (${tests.slice(0, 5).join(", ")}) -> check the dts exclude in vite.config.ts.`,
		);
	for (const declaration of declarations
		.filter((file) => file.endsWith(".d.ts"))
		.sort()) {
		const file = join(TYPES, declaration);
		const bare = findClassicyExtensionlessSpecifiers((await read(file)) ?? "");
		if (bare.length)
			problems.push(
				`${file}: relative specifier(s) without an extension (${bare.map((s) => JSON.stringify(s)).join(", ")}) -> a node16 or nodenext host resolves none of them; check beforeWriteFile on dts in vite.config.ts.`,
			);
	}
	const json = findClassicyJsonDeclarations(declarations);
	if (json.length)
		problems.push(
			`${TYPES}: ${json.length} declaration(s) of imported JSON (${json.slice(0, 5).join(", ")}) -> check the dts exclude in vite.config.ts.`,
		);
	const scripts = findClassicyBuildScriptDeclarations(declarations);
	if (scripts.length)
		problems.push(
			`${TYPES}: ${scripts.length} declaration(s) of build scripts or configs (${scripts.slice(0, 5).join(", ")}) -> check the dts include in vite.config.ts.`,
		);
	problems.push(
		...findClassicyCommonJsDeclarationProblems(TYPES, declarations, (file) =>
			readFileSync(join(TYPES, file), "utf8"),
		),
	);
	report(
		problems,
		`${TYPES}: ${declarations.length} file(s), index.d.ts among them, each .d.ts with its .d.cts twin for require(), none for a test, build script or JSON file`,
	);
}

// Invariant 8: the production JSX runtime, with no build-machine paths.
report(
	bundles.flatMap(({ file, source }) =>
		findClassicyDevJsxProblems(file, source, process.cwd()),
	),
	`${BUNDLES.join(", ")}: production JSX runtime, no build-machine paths`,
);

// Invariant 9: the browser floor's CSS math, in every stylesheet.
{
	const problems = [];
	const cssFiles = (await readdir(DIST).catch(() => []))
		.filter((f) => f.endsWith(".css"))
		.sort()
		.map((f) => join(DIST, f));
	for (const file of cssFiles)
		problems.push(
			...findClassicyCssFloorProblems(file, await readFile(file, "utf8")),
		);
	report(
		problems,
		`browser floor: ${cssFiles.length} .css file(s), every newer CSS math function with a fallback`,
	);
}

// Invariant 10: the source maps carry Classicy's own text only.
{
	const problems = [];
	const maps = (await readdir(DIST).catch(() => []))
		.filter((f) => f.endsWith(".js.map"))
		.sort()
		.map((f) => join(DIST, f));
	for (const file of maps)
		problems.push(
			...findClassicySourceMapTextProblems(await readFile(file, "utf8"), file),
		);
	report(
		problems,
		`source maps: ${maps.length} dist/*.js.map file(s), each with Classicy's own text and no third-party or asset text`,
	);
}

// Invariant 11: both bundles load in Node with no browser globals, the UMD
// bundle by its .cjs name, the same file as its .js name.
{
	const problems = [
		...findClassicyUmdCommonJsProblems(
			UMD,
			"@classicy/appearance-platinum",
			(file) => (existsSync(file) ? readFileSync(file) : null),
			parseAst,
		),
		...findClassicyUmdManifestProblems(
			"package.json",
			JSON.parse(readFileSync("package.json", "utf8")),
			basename(UMD),
		),
		...findClassicyUmdTopLevelDeclarations(
			UMD,
			existsSync(UMD) ? readFileSync(UMD, "utf8") : "",
			parseAst,
		),
	];
	if (!problems.length)
		problems.push(
			...(await findClassicyNodeImportProblems([
				{ file: ES, kind: "import" },
				{ file: UMD_CJS, kind: "require" },
			])),
		);
	report(
		problems,
		`server import: ${ES} (import) and ${UMD_CJS} (require) load in Node with no browser globals and with Node's own, silently; ${UMD_CJS} is ${UMD} byte for byte, its first statement the Node guard, and it declares nothing at its top level`,
	);
}

// Invariant 12: the ES bundle is no client module.
report(
	findClassicyNoUseClientProblems(
		ES,
		existsSync(ES) ? readFileSync(ES, "utf8") : null,
	),
	`${ES}: no "use client" directive, so a host imports it from a client module`,
);

if (failed) exit(1);
