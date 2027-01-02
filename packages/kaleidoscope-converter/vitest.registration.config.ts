import path from "node:path";
import { defineConfig } from "vitest/config";
import {
	CLASSICY_DEFLATE_ID_RE,
	classicyDeflateAssetPlugin,
} from "../../bin/classicyDeflateAsset";

// The tests that register a converted package in the core (test/registration/)
// run in jsdom against the workspace's sources: `@classicy/classicy` resolves
// to the core's barrel and `@classicy/appearance-platinum` to Platinum's, so
// they share one set of registries, and the core's test setup and aliases
// apply. The root's `vitest run` runs this project too (vitest.config.ts
// `projects`).

const repoRoot = path.resolve(import.meta.dirname, "../..");
const HOST_PACKAGE = path.join(
	import.meta.dirname,
	"test/registration/hostPackage.ts",
);

export default defineConfig({
	// `?classicy-deflate` imports (the pdf.js worker) load as in the core's
	// library build (bin/classicyDeflateAsset.ts).
	plugins: [classicyDeflateAssetPlugin()],
	test: {
		name: "kaleidoscope-converter-registration",
		// On CI, print a test's console output only when it fails (see the root
		// vitest.config.ts). The root reporter still applies to the whole run.
		silent: process.env.CI ? "passed-only" : false,
		environment: "jsdom",
		// Converts the scheme that the tests import as a package, before any runs.
		globalSetup: ["./test/registration/globalSetup.ts"],
		setupFiles: [path.join(repoRoot, "src/__tests__/setup.ts")],
		// A deflated file under node_modules goes through the plugin, not Node.
		server: { deps: { inline: [CLASSICY_DEFLATE_ID_RE] } },
		include: ["test/registration/**/*.test.ts"],
		exclude: ["**/node_modules/**", "**/dist/**"],
	},
	resolve: {
		dedupe: ["react", "react-dom"],
		alias: {
			"@classicy/classicy": path.join(repoRoot, "src/index.ts"),
			"@classicy/appearance-platinum": path.join(
				repoRoot,
				"packages/appearance/platinum/src/index.ts",
			),
			// The two names the check host (scripts/host) imports a package by.
			"converted-package": HOST_PACKAGE,
			"converted-package-bare": HOST_PACKAGE,
			"@": path.join(repoRoot, "src"),
			"@img": path.join(repoRoot, "assets/img"),
			"@vid": path.join(repoRoot, "assets/vid"),
		},
	},
});
