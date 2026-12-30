import { defineConfig } from "vitest/config";

// The converter's tests run in Node (it is a CLI). The root's `vitest run`
// runs this project too (vitest.config.ts `projects`). The tests that register
// a converted package in the core need a DOM, and have a project of their own
// (vitest.registration.config.ts).
export default defineConfig({
	test: {
		name: "kaleidoscope-converter",
		// On CI, print a test's console output only when it fails (see the root
		// vitest.config.ts). The root reporter still applies to the whole run.
		silent: process.env.CI ? "passed-only" : false,
		environment: "node",
		testTimeout: 30000,
		// Many files convert the whole Reference scheme before their tests: five
		// seconds on an idle machine, and over the default of ten on a busy one.
		hookTimeout: 60000,
		// Compiles src/inherited.css, which the tests read, before any test runs.
		globalSetup: ["./test/globalSetup.ts"],
		// Node loads the StuffIt decoder itself, so that it finds its `.wasm`
		// file as it does outside the tests.
		server: { deps: { external: [/\/vendor\/stuffit-wasm\//] } },
		exclude: [
			"**/node_modules/**",
			"dist/**",
			".work/**",
			"test/registration/**",
		],
	},
});
