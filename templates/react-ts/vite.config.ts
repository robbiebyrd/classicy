import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
	plugins: [react()],
	build: {
		// Classicy is one large library (its look, apps and the PDF viewer);
		// raise Vite's 500 kB warning so a build reports only what is yours.
		chunkSizeWarningLimit: 6000,
	},
	optimizeDeps: {
		// Classicy's packages load their fonts, art and sounds as files next to
		// their bundles (`new URL("assets/…", import.meta.url)`). Vite's
		// dependency pre-bundling would move the bundles away from those files,
		// so the dev server must serve the packages as they are.
		exclude: ["@classicy/classicy", "@classicy/appearance-platinum"],
	},
});
