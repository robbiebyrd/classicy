import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url));
// The directory `WORK` of `hostPage.ts` names.
const WORK = `../../.work/${process.env.CHECK_WORK ?? "pixels"}`;

/** Builds the check host around the two packages `openHost` writes. */
export default defineConfig({
	root: pathOf("."),
	base: "./",
	logLevel: "error",
	plugins: [react()],
	resolve: {
		alias: [
			{
				find: /^converted-package$/,
				replacement: pathOf(`${WORK}/package/index.js`),
			},
			{
				find: /^converted-package-bare$/,
				replacement: pathOf(`${WORK}/package-bare/index.js`),
			},
			// The build of pngjs for a page: the fills' module imports it.
			{ find: /^pngjs$/, replacement: "pngjs/browser.js" },
		],
		dedupe: ["react", "react-dom"],
	},
	build: {
		outDir: pathOf(`${WORK}/host`),
		emptyOutDir: true,
		target: "esnext",
		chunkSizeWarningLimit: 100_000,
	},
});
