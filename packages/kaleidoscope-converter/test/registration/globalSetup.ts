import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";
import { convertSource } from "../../src/convert.ts";
import { readScheme } from "../../src/read.ts";
import { setup as compileInheritedCss } from "../globalSetup.ts";

declare module "vitest" {
	export interface ProvidedContext {
		/** Every state that a model of the Reference scheme draws, by its part. */
		modelStates: Record<string, string[]>;
	}
}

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
 * converter runs everywhere; the tests run in jsdom. It also gives the tests
 * the states of the scheme's models, which no written package holds.
 */
export async function setup(project: TestProject): Promise<void> {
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

	const scheme = new URL(`../../${SCHEME}`, import.meta.url);
	const source = await readScheme(new Uint8Array(readFileSync(scheme)));
	try {
		const { models } = await convertSource(source, { fileName: "scheme.rsrc" });
		project.provide(
			"modelStates",
			Object.fromEntries(models.map(({ part, states }) => [part, [...states]])),
		);
	} finally {
		source.dispose();
	}
}
