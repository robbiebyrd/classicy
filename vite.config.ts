import path, { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import dts from "vite-plugin-dts";
import VitePluginImageTools from "vite-plugin-image-tools";
import richSvg from "vite-plugin-react-rich-svg";
import { classicyCommonJsDeclarationsWriter } from "./bin/classicyCommonJsDeclarations";
import { classicyCssLayerPlugin } from "./bin/classicyCssLayerPlugin";
import { classicyDeclarationExtensionsWriter } from "./bin/classicyDeclarationSpecifiers";
import { classicyDeferredModulePlugin } from "./bin/classicyDeferredModule";
import { classicyDeflateAssetPlugin } from "./bin/classicyDeflateAsset";
import { CLASSICY_DTS_EXCLUDE } from "./bin/classicyDistTypes";
import { CLASSICY_IMAGE_TOOLS_EXCLUDES } from "./bin/classicyImageTools";
import { classicyNodeEntryPlugin } from "./bin/classicyNodeEntry";
import {
	isClassicyAppearanceSourcePath,
	noInlineAppearanceAssetsPlugin,
} from "./bin/classicyNoInlineAssets";
import { classicySourceMapTextPlugin } from "./bin/classicySourceMapText";
import {
	classicyStyleInjector,
	prependLayerOrder,
} from "./bin/classicyStyleInjector";
import { classicyUmdCommonJsPlugin } from "./bin/classicyUmdCommonJs";
import { classicyUmdNodeUrlPlugin } from "./bin/classicyUmdNodeUrl";
import { classicyUseClientPlugin } from "./bin/classicyUseClient";

// `import "@classicy/classicy"` should be enough to get a styled desktop (#303): no CSS
// loader to configure, no second import to remember. This plugin embeds the
// primary stylesheet into each entry bundle (ES and UMD) as a string and
// appends a few lines that, when the module first runs in a browser, insert
// it as `<style id="classicy-styles">` at the *top* of <head>, ahead of the
// host's stylesheets, as when hosts imported classicy.css themselves. (Since
// the rules are layered, an unlayered host rule wins whatever its order or
// specificity.) It is guarded so it runs once
// (a second copy of the library, or HMR, finds the element and stops) and
// never in a non-browser environment (SSR, tests without a DOM).
//
// dist/classicy.css is still emitted, for hosts whose Content-Security-Policy
// forbids inline <style> and who link the file instead; importing it as well as
// the package is harmless (identical rules). Both start with
// CLASSICY_LAYER_ORDER, the cascade layer order, ahead of the
// `@layer classicy.base { … }` blocks classicyCssLayerPlugin compiles every
// component stylesheet into. The code is inserted before the sourceMappingURL
// comment, after all existing code, so the bundles' source maps stay aligned.
//
// The core registers no Appearance Package (plan 0015-kxa §3.4): a package's
// look, fonts and their strict-CSP stylesheets ship in the package's own build
// (Platinum's dist/classicy-platinum.css and classicy-platinum.fonts.css, in
// @classicy/appearance-platinum, from bin/classicyPackageStylesheets.ts).
// Strict-CSP hosts link this build's dist/classicy.css first, then those.
//
// dist/fonts.js is a deprecated no-op: the Platinum fonts are files registered
// at runtime (registerClassicyFonts) by the Platinum package, but
// `import "@classicy/classicy/fonts"` must keep resolving for existing
// consumers. UMD allows only one entry, so fonts.js is not a Rollup input but
// an emitted asset: a self-contained script with no imports or exports, valid
// as an ES module, as CommonJS and as a classic <script>. dist/fonts.d.ts lets
// TypeScript resolve the import.
function injectCssPlugin(): Plugin {
	return {
		name: "classicy-inject-css",
		enforce: "post",
		generateBundle(_options, bundle) {
			const cssAsset = Object.values(bundle).find(
				(output) =>
					output.type === "asset" && output.fileName === "classicy.css",
			);
			if (cssAsset?.type !== "asset") return;
			const css =
				typeof cssAsset.source === "string"
					? cssAsset.source
					: new TextDecoder().decode(cssAsset.source);
			const injector = classicyStyleInjector(css);
			// The linked file (strict-CSP hosts) declares the layer order before
			// any rule too, as the injected <style> does.
			cssAsset.source = prependLayerOrder(css);

			this.emitFile({
				type: "asset",
				fileName: "fonts.js",
				source:
					'// Deprecated no-op: Classicy\'s fonts are registered by the Platinum appearance package (registerClassicyFonts). Kept so `import "@classicy/classicy/fonts"` keeps resolving.\n',
			});
			this.emitFile({
				type: "asset",
				fileName: "fonts.d.ts",
				source:
					"// Deprecated no-op side-effect module, kept for compatibility: classicy's fonts are registered by the Platinum appearance package.\nexport {};\n",
			});
			for (const output of Object.values(bundle)) {
				if (output.type !== "chunk" || !output.isEntry) continue;
				const marker = output.code.lastIndexOf("\n//# sourceMappingURL=");
				output.code =
					marker === -1
						? `${output.code}\n${injector}`
						: `${output.code.slice(0, marker)}\n${injector}${output.code.slice(marker + 1)}`;
			}
		},
	};
}

// Packages that must resolve to one shared instance (zustand, most notably --
// bundling it would create a second store realm) or that are large enough to not belong inlined in a UI library.
// Matched by exact specifier or "<pkg>/<subpath>" so subpath imports (e.g.
// zustand/middleware, react-player/lazy providers) are externalized too. The
// last four are the core's own dependencies (not peers): the package manager
// installs them and dedupes them against a host's copies when in range.
//
// DO NOT add "@mdxeditor/editor" here. It pulls in @lexical/code -> prismjs,
// and prismjs's language files (prism-clike.js et al) are plain scripts that
// mutate a *global* `Prism` which only prism.js's CommonJS tail installs.
// Rollup (this build, Vite 7) injects a `global` shim, so that tail runs and
// the global exists: `typeof jt < "u" && (jt.Prism = q)`. Rolldown (Vite 8,
// what rt911 builds with) leaves the bare identifier -- `typeof global < "u"
// && (global.Prism = n)` -- which is false in a browser, so the global is
// never set and the first language file throws "Prism is not defined" at
// module-evaluation time, white-screening the whole consumer app.
// Externalizing this package hands that chain to the consumer's bundler and
// took 911realtime.org down (classicy 0.70.0/0.70.1). Keeping it bundled
// keeps prismjs inside a Rollup build that handles it correctly.
//
// DO NOT add "pdfjs-dist" here either, for an unrelated reason: the PDF
// viewer embeds *this repo's* pdf.worker in dist, raw-deflated as base64 text
// (`?classicy-deflate`, bin/classicyDeflateAsset.ts, plan 0019-fb7 Part 2),
// and rebuilds its data: URI when the first PDF opens. pdf.js refuses to run
// when the worker and the API disagree on version, so externalizing the
// library while still embedding the worker means the consumer supplies the
// API from their own node_modules and the two drift apart on the next
// release. That shipped (then as a `?url` data: URI): classicy inlined the
// 6.1.200 worker while rt911 resolved the 6.2.108 API, and every PDF failed
// with "Couldn't load this PDF." The two halves have to come from one place,
// and the worker is already pinned here, so the library belongs here too.
// fflate, which inflates the worker, is bundled the same way: it is a
// devDependency, so a host installs no copy of it (verify:dist invariants 2
// and 17).
const externalPackages = [
	"react",
	"react-dom",
	"react/jsx-runtime",
	"zustand",
	"immer",
	"react-player",
	"@tanstack/react-table",
];

// Asset imports carrying a Vite query (`?url`, `?raw`, `?worker`, ...) are
// NOT module imports and must never be externalized, even when they live
// under an external package: the query is a Vite *source* convention with no
// meaning to a consumer's resolver. Externalizing one emits it verbatim into
// dist, where it breaks every consumer path that doesn't run vite:asset --
// `vite dev` (rolldown pre-bundles deps, "No such file or directory") and
// vitest (externalizes node_modules to Node ESM, "does not provide an export
// named 'default'"). `vite build` still works, so the breakage is invisible
// here. Let vite:asset claim these and inline them instead. Our own
// `?classicy-deflate` query (classicyDeflateAssetPlugin) is one of them: the
// plugin embeds the file, and nothing else could resolve it.
const isAssetQuery = (id: string) =>
	/\?(?:.*&)?(?:url|raw|worker|inline|classicy-deflate)\b/.test(id);

const isExternal = (id: string) =>
	!isAssetQuery(id) &&
	externalPackages.some((pkg) => id === pkg || id.startsWith(`${pkg}/`));

export default defineConfig(({ command }) => {
	// A shipped bundle is a production build whatever the shell exports.
	// Vite derives `isProduction` (what @vitejs/plugin-react reads to pick the
	// dev JSX transform) from process.env.NODE_ENV *after* it loads this file,
	// and only defaults it when unset -- so a shell with NODE_ENV=development
	// made `vite build` emit react/jsx-dev-runtime and 1,100+ jsxDEV() calls,
	// each with the builder's absolute source path (verify:dist invariant 13).
	// `serve` (and Storybook / vitest, which have their own configs) keep the
	// dev transform.
	if (command === "build") process.env.NODE_ENV = "production";
	return config;
});

const config = defineConfig({
	// Shipped bundles are for browser/consumer-app consumption, never Node --
	// hardcode NODE_ENV so `process.env.NODE_ENV` doesn't survive into the
	// UMD build, where `process` is undefined and dispatch throws a
	// ReferenceError. (vitest uses its own vitest.config.ts, so this doesn't
	// touch the test run.)
	define: {
		"process.env.NODE_ENV": JSON.stringify("production"),
	},
	// Escape non-ASCII characters in everything esbuild minifies: every
	// stylesheet, injected or linked, and the strings of both bundles (regex
	// literals, and the comments the ES bundle keeps, stay as written). Vite's
	// default (`"utf8"`) writes
	// the package's `content: "\2713"` glyphs raw, and strict-CSP hosts link
	// dist/classicy-<id>.css themselves: a file with no `@charset`, served
	// without an HTTP charset, takes a non-UTF-8 page's encoding and draws
	// "âœ“". The injected and the linked package CSS come from the same
	// minified string, so they stay byte-identical (verify:dist invariants 7
	// and 9).
	esbuild: { charset: "ascii" },
	base: "./",
	assetsInclude: ["**/*.ogg", "**/*.m4a", "**/*.wav", "**/*.caf"],
	resolve: {
		alias: [
			{ find: "@", replacement: path.resolve(__dirname, "./src/") },
			{ find: "@img", replacement: path.resolve(__dirname, "./assets/img") },
			{ find: "@vid", replacement: path.resolve(__dirname, "./assets/vid") },
		],
	},
	plugins: [
		// The bundles import in Node, so a server-rendering host can import them
		// (story 0223-a0y): micromark's decode-named-character-reference resolves
		// to its default entry, not the `browser` one that touches `document` at
		// load (bin/classicyNodeEntry.ts; verify:dist invariant 19).
		classicyNodeEntryPlugin(),
		// pdf.js's body runs when the PDF viewer first loads a document, not
		// when the UMD bundle that inlines it loads (bin/classicyDeferredModule.ts).
		classicyDeferredModulePlugin(),
		// An Appearance Package's assets ship as files (bin/classicyNoInlineAssets.ts);
		// the core's bundle reaches none since it stopped bundling Platinum, and
		// verify:dist (invariant 5) fails if it ever does.
		noInlineAppearanceAssetsPlugin(),
		// Compiles every component stylesheet into @layer classicy.base; the
		// injected stylesheet declares the layer order first (CLASSICY_LAYER_ORDER).
		classicyCssLayerPlugin(),
		react(),
		dts({
			outDir: "dist/types",
			// The root tsconfig keeps declarationMap for the editor; the
			// published declarations ship none (verify:dist, invariant 8).
			compilerOptions: { declarationMap: false },
			// No declarations for tests, test helpers or stories (verify:dist,
			// invariant 8, fails the build if one ships).
			exclude: CLASSICY_DTS_EXCLUDE,
			// Each relative specifier gets the `.js` its module ships as, dotted
			// barrel names included (`./ClassicyAppearanceManager.Colors.js`): a
			// node16/nodenext host resolves `"./…"` to nothing in a
			// `"type": "module"` package (verify:dist invariant 8,
			// bin/check-host-types.ts).
			beforeWriteFile: classicyDeclarationExtensionsWriter({ root: __dirname }),
			// And again as `.d.cts` twins, the exports map's `require` types: a
			// CommonJS TypeScript host reads the `.d.ts` ones as ES modules
			// (bin/classicyCommonJsDeclarations.ts, story 0223-a0y).
			afterBuild: classicyCommonJsDeclarationsWriter(),
		}),
		richSvg(),
		VitePluginImageTools({
			// Package assets ship exactly as authored (Part E uses the art as CSS
			// masks): no WebP conversion, no svgo. This one option gates the build
			// WebP pass, the svgo pass and the dev middleware alike.
			excludes: CLASSICY_IMAGE_TOOLS_EXCLUDES,
			quality: 100,
			enableWebp: true,
			enableDev: true,
			enableDevWebp: true,
		}),
		injectCssPlugin(),
		// `?classicy-deflate` imports embed a file raw-deflated as base64 text
		// (the pdf.js worker, plan 0019-fb7 Part 2; bin/classicyDeflateAsset.ts).
		classicyDeflateAssetPlugin(),
		// The UMD bundle under both names, byte for byte: classicy.umd.cjs for
		// Node's `require()` (`main`, the exports map's `require` under `node`),
		// which this "type": "module" package reads as CommonJS only under
		// .cjs, and classicy.umd.js for <script> tags and CDNs; its first
		// statement names the Node `require()` needs (bin/classicyUmdCommonJs.ts,
		// invariant 19).
		classicyUmdCommonJsPlugin("classicy.umd.js", "@classicy/classicy"),
		// The UMD bundle reaches Node's url module with process.getBuiltinModule,
		// not a static require("url") a browser bundler cannot resolve
		// (bin/classicyUmdNodeUrl.ts, invariant 19).
		classicyUmdNodeUrlPlugin(),
		// `"use client";` heads the ES entry, so a Next.js server component
		// imports Classicy with no client wrapper of its own; the UMD bundle and
		// the lazy chunks carry none (bin/classicyUseClient.ts, invariant 20).
		classicyUseClientPlugin("classicy.es.js"),
		// Last: the published maps keep Classicy's own text and drop third-party
		// and asset text (verify:dist invariant 16), after injectCssPlugin has
		// changed the entry bundles.
		classicySourceMapTextPlugin(),
	],
	build: {
		sourcemap: true,
		// Lib mode ignores `assetsInlineLimit` (assets always inline), so it is
		// deliberately not set. noInlineAppearanceAssetsPlugin uses the per-import
		// `?no-inline` opt-out to emit package assets (src/Appearance,
		// packages/appearance) as files.
		lib: {
			// The barrel: the core registers no Appearance Package (plan 0015-kxa
			// §3.4), so a host imports one itself.
			entry: resolve(__dirname, "src/index.ts"),
			formats: ["umd", "es"],
			name: "classicy",
			fileName: (format) => `classicy.${format}.js`,
		},
		rollupOptions: {
			external: isExternal,
			output: {
				// Package assets (src/Appearance/**, packages/appearance/**) go under dist/assets; every
				// other emitted file, the stylesheet included, keeps its root-level
				// name (injectCssPlugin and `@classicy/classicy/dist/classicy.css` depend on it).
				assetFileNames: (asset) =>
					asset.originalFileNames.some((name) =>
						isClassicyAppearanceSourcePath(name),
					)
						? "assets/[name][extname]"
						: "[name][extname]",
				// Lazy chunks keep their default name, except the one holding only
				// fflate (shared by the PDF viewer's worker source and the theme
				// link codec), which would be named after fflate's file,
				// `browser`: it is `fflate-[hash].js`, so a host listing the
				// chunks can tell what it is. The UMD bundle has no chunks.
				chunkFileNames: (chunk) =>
					chunk.moduleIds.length > 0 &&
					chunk.moduleIds.every((id) =>
						/[\\/]node_modules[\\/]fflate[\\/]/.test(id),
					)
						? "fflate-[hash].js"
						: "[name]-[hash].js",
				globals: {
					react: "React",
					"react-dom": "ReactDOM",
					"react/jsx-runtime": "react/jsx-runtime",
					zustand: "zustand",
					immer: "immer",
					"react-player": "ReactPlayer",
					"@tanstack/react-table": "ReactTable",
				},
			},
		},
	},
});
