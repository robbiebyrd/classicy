// Copies the repository's templates/ into this package before it is packed,
// so the published tarball carries them (`files`), and removes the copy after
// (`--clean`). In the repository the CLI reads ../../templates directly.
import { cpSync, existsSync, rmSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(packageDir, "..", "..", "templates");
const target = join(packageDir, "templates");

rmSync(target, { recursive: true, force: true });
if (!process.argv.includes("--clean")) {
	if (!existsSync(source)) {
		console.error(`create-classicy: no templates at ${source}`);
		process.exit(1);
	}
	cpSync(source, target, {
		recursive: true,
		filter: (path) =>
			!/(^|[\\/])(node_modules|dist)([\\/]|$)/.test(relative(source, path)),
	});
}
