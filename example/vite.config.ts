import path from "node:path";
import react from "@vitejs/plugin-react";
import { NodePackageImporter } from "sass";
import { defineConfig } from "vite";
import VitePluginImageTools from "vite-plugin-image-tools";
import richSvg from "vite-plugin-react-rich-svg";
import { classicyCssLayerPlugin } from "../bin/classicyCssLayerPlugin";
import { classicyDeflateAssetPlugin } from "../bin/classicyDeflateAsset";
import { mockStateServer } from "./mockStateServer";

// Repo root (this config lives in example/).
const root = path.resolve(__dirname, "..");

// Dev-server only: resolve the `@classicy/classicy` library from its live source
// (src/*.tsx + co-located *.scss) instead of the built dist bundle. This gives
// the example instant Vite HMR on library edits — no `pnpm build` (tsc -b +
// vite build, ~50s) between a change and seeing it. `vite build` is unaffected
// and still bundles the packaged `@classicy/classicy` from node_modules, so production
// builds keep exercising the real published artifact.
const liveSourceAliases = [
	// Every component does `import "./X.scss"`, so the full stylesheet arrives
	// through the source module graph as the barrel loads. A dist-CSS import
	// (the published bundle injects its stylesheet itself, so the app no
	// longer has one) is redirected to an empty stub to avoid a stale copy.
	{
		find: /^@classicy\/classicy\/dist\/classicy\.css$/,
		replacement: path.resolve(__dirname, "live-source.css"),
	},
	// The core's source registers no Appearance Package; the app imports
	// Platinum by name, so point it at Platinum's source, the workspace
	// package packages/appearance/platinum (a production build uses the
	// package's own dist).
	{
		find: /^@classicy\/appearance-platinum$/,
		replacement: path.resolve(
			root,
			"packages/appearance/platinum/src/index.ts",
		),
	},
	// System 7, the workspace package packages/appearance/system7, the same
	// way, for when the app imports it.
	{
		find: /^@classicy\/appearance-system7$/,
		replacement: path.resolve(root, "packages/appearance/system7/src/index.ts"),
	},
	// Windows 98, the workspace package packages/appearance/windows98, the
	// same way.
	{
		find: /^@classicy\/appearance-windows98$/,
		replacement: path.resolve(
			root,
			"packages/appearance/windows98/src/index.ts",
		),
	},
	// Exact match only — `@classicy/classicy/scss/*` must keep resolving via the package
	// `exports` map (which already points at source).
	{
		find: /^@classicy\/classicy$/,
		replacement: path.resolve(root, "src/index.ts"),
	},
	// Internal path aliases the library source relies on (mirror ../vite.config.ts).
	{ find: "@img", replacement: path.resolve(root, "assets/img") },
	{ find: "@vid", replacement: path.resolve(root, "assets/vid") },
	{ find: "@", replacement: path.resolve(root, "src") },
];

// https://vite.dev/config/
export default defineConfig(({ command }) => {
	const useLiveSource = command === "serve";
	// A production build is one whatever the shell exports, as the library's
	// own build has it (../vite.config.ts): Vite only defaults NODE_ENV when
	// it is unset, so a shell with NODE_ENV=development bundled React's
	// development build into the example's production build, and every
	// element it drew captured an owner stack (finder round 7: half the
	// main thread of a 30,000-item Find).
	if (command === "build") process.env.NODE_ENV = "production";

	return {
		plugins: [
			react(),
			// The mock backend the `?stateSync=<account>` desktop state adapter
			// talks to (src/stateSync/mockStateAdapter.ts).
			mockStateServer(),
			// Mirror the library's asset handling so live source imports (rich SVG
			// components, ?inline/?no-inline images, webp) resolve identically.
			...(useLiveSource
				? [
						// Layer the library's component stylesheets as dist does
						// (@layer classicy.base); the app's own stylesheets stay unlayered.
						classicyCssLayerPlugin(),
						// `?classicy-deflate` imports (the pdf.js worker), as dist
						// embeds them (bin/classicyDeflateAsset.ts).
						classicyDeflateAssetPlugin(),
						richSvg(),
						VitePluginImageTools({
							quality: 100,
							enableWebp: true,
							enableDev: true,
							enableDevWebp: true,
						}),
					]
				: []),
		],
		// Audio sprite formats the library source imports (mirror ../vite.config.ts).
		assetsInclude: useLiveSource
			? ["**/*.ogg", "**/*.m4a", "**/*.wav", "**/*.caf"]
			: [],
		server: {
			headers: {
				"Cross-Origin-Opener-Policy": "same-origin",
				"Cross-Origin-Embedder-Policy": "credentialless",
			},
		},
		build: {
			sourcemap: true,
		},
		// What every Vite host sets (README, "Vite consumers"): the packages
		// load their fonts, art, wallpapers and sound sprites as
		// `new URL("assets/…", import.meta.url)` files, which the dependency
		// pre-bundle (node_modules/.vite/deps/) would break. The dev server here
		// aliases them to source, but the example is the reference host.
		optimizeDeps: {
			exclude: [
				"@classicy/classicy",
				"@classicy/appearance-platinum",
				"@classicy/appearance-system7",
				"@classicy/appearance-windows98",
			],
		},
		// Platinum's SCSS (live source, and the mixins Browser.scss uses) reaches
		// the core's vocabulary as `pkg:@classicy/classicy/scss/*`.
		css: {
			preprocessorOptions: {
				scss: { importers: [new NodePackageImporter()] },
			},
		},
		resolve: {
			dedupe: ["react", "react-dom"],
			alias: [
				...(useLiveSource ? liveSourceAliases : []),
				// String finds also cover subpaths (react/jsx-runtime, react-dom/client).
				{
					find: "react-dom",
					replacement: path.resolve(__dirname, "node_modules/react-dom"),
				},
				{
					find: "react",
					replacement: path.resolve(__dirname, "node_modules/react"),
				},
			],
		},
		test: {
			environment: "jsdom",
			alias: {
				react: path.resolve("../node_modules/react"),
				"react-dom": path.resolve("../node_modules/react-dom"),
				"react-dom/client": path.resolve("../node_modules/react-dom/client"),
			},
		},
	};
});
