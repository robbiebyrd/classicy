// The check of what the package publishes, run at the end of its `build`:
// dist/ is whole and holds no test, the tarball holds what the command needs
// and nothing else, and the built command converts the Reference scheme.
//
//   node scripts/verifyDist.ts      exit 1, with the reasons, if anything is wrong
//
// Build script, not library code: it reports through stderr and exit codes.
// Erasable TypeScript syntax only, so Node runs it directly.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOL_VERSION } from "../src/version.ts";
import { compileInherited } from "./buildInherited.ts";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const COMMAND = "bin/classicy-kaleidoscope-converter.js";
const SCHEME = "test/fixtures/scriptoscope-reference/scheme.rsrc";

const BUILT = [
	"dist/cli.js",
	"dist/index.js",
	"dist/index.d.ts",
	"dist/inherited.css",
];
const PUBLISHED = [
	...BUILT,
	COMMAND,
	"vendor/stuffit-wasm/index.mjs",
	"vendor/stuffit-wasm/dist/munbox.wasm",
	"THIRD_PARTY_NOTICES",
	"LICENSE",
	"README.md",
];
const PRIVATE = /^(?:test|scripts|src|\.work)\//;

/** Runs a program in the package. Throws with its stderr unless it exits with 0. */
function run(program: string, args: string[]): string {
	const result = spawnSync(program, args, {
		cwd: PACKAGE,
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
		// npm is a `.cmd` file on Windows, which only a shell runs.
		shell: program === "npm" && process.platform === "win32",
	});
	if (result.status !== 0)
		throw new Error(
			`\`${[program, ...args].join(" ")}\` ended with ${result.status ?? result.signal ?? result.error?.message}: ${result.stderr?.trim()}`,
		);
	return result.stdout;
}

const runCommand = (...args: string[]): string =>
	run(process.execPath, [COMMAND, ...args]);

function* distProblems(): Generator<string> {
	const css = readFileSync(join(PACKAGE, "dist/inherited.css"), "utf8");
	if (css !== compileInherited())
		yield "dist/inherited.css is not what src/inherited.scss compiles to.";
	for (const entry of readdirSync(join(PACKAGE, "dist"), {
		recursive: true,
		withFileTypes: true,
	})) {
		const file = join(entry.parentPath, entry.name);
		if (entry.isDirectory() && entry.name === "testing")
			yield `${file} is a directory of test helpers.`;
		if (entry.isFile() && entry.name.includes(".test."))
			yield `${file} is a test.`;
	}
}

function* tarballProblems(): Generator<string> {
	// Without lifecycle scripts: `prepack` is the build that runs this check.
	const listing = run("npm", [
		"pack",
		"--dry-run",
		"--json",
		"--ignore-scripts",
	]);
	const [{ files }] = JSON.parse(listing) as [{ files: { path: string }[] }];
	const packed = files.map(({ path }) => path);
	for (const file of PUBLISHED)
		if (!packed.includes(file)) yield `The tarball lacks ${file}.`;
	for (const file of packed)
		if (PRIVATE.test(file)) yield `The tarball holds ${file}.`;
}

function* commandProblems(): Generator<string> {
	const version = runCommand("--version").trim();
	if (version !== TOOL_VERSION)
		yield `The built command says it is version "${version}", not ${TOOL_VERSION}.`;
	// Throws when it does not exit with 0.
	runCommand(SCHEME, "--strict", "--report");
}

function findProblems(): string[] {
	const missing = BUILT.filter((file) => !existsSync(join(PACKAGE, file)));
	// The other checks read these files.
	if (missing.length > 0) return missing.map((file) => `${file} is missing.`);
	return [distProblems, tarballProblems, commandProblems].flatMap((check) => {
		try {
			return [...check()];
		} catch (error) {
			return [error instanceof Error ? error.message : String(error)];
		}
	});
}

const problems = findProblems();
if (problems.length > 0) {
	process.stderr.write(
		`verifyDist: the build of @classicy/kaleidoscope-converter is wrong.\n${problems.map((problem) => `  ${problem}\n`).join("")}`,
	);
	process.exitCode = 1;
}
