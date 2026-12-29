import { readFileSync } from "node:fs";

/** What `inherited.css` has where a converted package's id goes. */
export const INHERITED_PLACEHOLDER = "kaleidoscope-placeholder";

/**
 * Platinum's rules under the placeholder: one `@layer classicy.package` block
 * that holds the `inherited` sub-layer. The file is compiled beside this module
 * by `scripts/buildInherited.ts`: into `dist/` by the package's build, and into
 * `src/` (ignored by git) before the tests run.
 */
export function loadInheritedCss(): string {
	return readFileSync(new URL("./inherited.css", import.meta.url), "utf8");
}
