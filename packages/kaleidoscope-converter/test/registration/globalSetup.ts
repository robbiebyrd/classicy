import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setup as compileInheritedCss } from "../globalSetup.ts";

const PACKAGE = fileURLToPath(new URL("../..", import.meta.url));
const SCHEME = "test/fixtures/scriptoscope-reference/scheme.rsrc";

/** Runs a script from source. It throws with the script's stderr when it fails. */
function run(...args: string[]): void {
	execFileSync(process.execPath, args, {
		cwd: PACKAGE,
		stdio: "pipe",
	});
}

/**
 * Writes the two packages that the tests here import: the Reference scheme
 * converted by the command into `.work/registration`, and the same scheme with
 * test icons into `.work/registration-icons`. Both are written in Node, as the
 * converter runs everywhere; the tests run in jsdom.
 */
export function setup(): void {
	compileInheritedCss();
	for (const name of ["registration", "registration-icons"])
		rmSync(`${PACKAGE}.work/${name}`, { recursive: true, force: true });
	run(
		"scripts/convert.ts",
		SCHEME,
		"--name",
		"Scriptoscope Reference",
		"--id",
		"kaleidoscope-reference",
		"--out",
		".work/registration",
	);
	run(
		"scripts/convertTestIcons.ts",
		SCHEME,
		"kaleidoscope-test-icons",
		".work/registration-icons",
	);
}
