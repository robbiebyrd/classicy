import { defineConfig } from "vitest/config";

// create-classicy's tests run in Node (it is a CLI). The root's `vitest run`
// runs this project too (vitest.config.ts `projects`).
export default defineConfig({
	test: {
		name: "create-classicy",
		// On CI, print a test's console output only when it fails (see the root
		// vitest.config.ts). The root reporter still applies to the whole run.
		silent: process.env.CI ? "passed-only" : false,
		environment: "node",
		exclude: ["**/node_modules/**", "**/templates/**"],
	},
});
