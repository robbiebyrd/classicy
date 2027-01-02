// Compiles src/inherited.scss, the `inherited` layer of a converted package.
//
//   node scripts/buildInherited.ts <out-file>
//
// Build script, not library code: it reports through stderr and exit codes.
// Erasable TypeScript syntax only, so Node runs it directly.
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as sass from "sass";

const SOURCE = fileURLToPath(new URL("../src/inherited.scss", import.meta.url));

/** Platinum's rules under the placeholder id, as `loadInheritedCss` reads them. */
export function compileInherited(): string {
	return sass.compile(SOURCE, {
		style: "expanded",
		importers: [new sass.NodePackageImporter()],
	}).css;
}

if (
	process.argv[1] !== undefined &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const outFile = process.argv[2];
	if (outFile === undefined) {
		process.stderr.write("Usage: node scripts/buildInherited.ts <out-file>\n");
		process.exitCode = 1;
	} else {
		writeFileSync(outFile, compileInherited());
	}
}
