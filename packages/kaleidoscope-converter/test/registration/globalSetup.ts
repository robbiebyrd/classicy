import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setup as compileInheritedCss } from "../globalSetup.ts";

/**
 * Converts the Reference scheme into `.work/registration`, which the tests here
 * import, by running the command from source. It runs in Node, as the converter
 * does everywhere; the tests run in jsdom.
 */
export function setup(): void {
	compileInheritedCss();
	// When the command fails, this throws with its stderr in the message.
	execFileSync(
		process.execPath,
		[
			"scripts/convert.ts",
			"test/fixtures/scriptoscope-reference/scheme.rsrc",
			"--name",
			"Scriptoscope Reference",
			"--id",
			"kaleidoscope-reference",
			"--out",
			".work/registration",
			"--force",
		],
		{
			cwd: fileURLToPath(new URL("../..", import.meta.url)),
			stdio: "pipe",
		},
	);
}
