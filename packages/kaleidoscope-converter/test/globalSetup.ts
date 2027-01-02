import { writeFileSync } from "node:fs";
import { compileInherited } from "../scripts/buildInherited.ts";

/** Writes the `src/inherited.css` that `loadInheritedCss` reads in the tests. */
export function setup(): void {
	writeFileSync(
		new URL("../src/inherited.css", import.meta.url),
		compileInherited(),
	);
}
