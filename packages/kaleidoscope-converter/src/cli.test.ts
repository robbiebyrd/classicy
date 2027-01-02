import { existsSync } from "node:fs";
import {
	copyFile,
	mkdir,
	mkdtemp,
	open,
	readdir,
	readFile,
	rm,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type CliIo, main } from "./cli.ts";
import { ConversionError } from "./convert.ts";
import { MAX_INPUT_BYTES, SchemeReadError } from "./read.ts";
import { isConverterReport, REPORT_GENERATOR, type Report } from "./report.ts";
import { stuffIt } from "./testing/stuffIt.ts";
import { TOOL_VERSION } from "./version.ts";

const FIXTURE = fileURLToPath(
	new URL(
		"../test/fixtures/scriptoscope-reference/scheme.rsrc",
		import.meta.url,
	),
);
const SCHEME = "Reference.rsrc";

let cwd: string;
beforeEach(async () => {
	cwd = await mkdtemp(path.join(tmpdir(), "converter-cli-"));
	await copyFile(FIXTURE, path.join(cwd, SCHEME));
});
afterEach(() => rm(cwd, { recursive: true, force: true }));

async function run(argv: string[], convert?: CliIo["convert"]) {
	let stdout = "";
	let stderr = "";
	const code = await main(argv, {
		cwd,
		stdout: (text) => {
			stdout += text;
		},
		stderr: (text) => {
			stderr += text;
		},
		convert,
	});
	return { code, stdout, stderr };
}

const inCwd = (name: string) => path.join(cwd, name);
const text = (name: string) => readFile(inCwd(name), "utf8");
const listing = async () =>
	(await readdir(cwd, { recursive: true })).toSorted();

const STRICT_REPORT: Report = {
	generator: REPORT_GENERATOR,
	versions: { tool: "1.2.3", scriptoscope: "0.11.0" },
	scheme: { name: "Reference", file: SCHEME, sha256: "00" },
	package: { id: "kaleidoscope-reference", name: "Reference" },
	parts: [
		{ part: "window.dialog", status: "approximate", reason: "it differs" },
	],
	icons: { declared: [], own: [], controlArt: [] },
};
const refuseStrict = async () => {
	throw new ConversionError(
		"strict",
		"These parts are approximate: window.dialog.",
		{ report: STRICT_REPORT },
	);
};

describe("main", () => {
	it("converts into ./classicy-appearance-<slug> by default", async () => {
		const { code, stdout, stderr } = await run([SCHEME]);
		expect({ code, stderr }).toEqual({ code: 0, stderr: "" });
		expect(await text("classicy-appearance-reference/index.js")).toContain(
			"kaleidoscope-reference",
		);
		expect((await readdir(cwd)).toSorted()).toEqual([
			SCHEME,
			"classicy-appearance-reference",
		]);
		const lines = stdout.split("\n");
		expect(lines[0]).toBe("Reference (kaleidoscope-reference)");
		expect(lines.slice(-3)).toEqual([
			`Written to ${inCwd("classicy-appearance-reference")}`,
			'import "classicy-appearance-reference";',
			"",
		]);
	});

	it("takes --out, --id and --name", async () => {
		const { code } = await run([
			SCHEME,
			"--out=made/here",
			"--id",
			"my-id",
			"--name",
			"My Name",
		]);
		expect(code).toBe(0);
		expect((await readdir(cwd)).toSorted()).toEqual([SCHEME, "made"]);
		const report = JSON.parse(await text("made/here/report.json")) as Report;
		expect(report.package).toEqual({ id: "my-id", name: "My Name" });
		expect(report.scheme.file).toBe(SCHEME);
		expect(JSON.parse(await text("made/here/package.json")).name).toBe(
			"classicy-appearance-my-name",
		);
	});

	it("replaces a converted package under --force", async () => {
		await run([SCHEME, "--out", "old", "--name", "Old"]);
		const { code } = await run([SCHEME, "--out", "old", "--force"]);
		expect(code).toBe(0);
		expect(await text("old/index.js")).toContain('"Reference"');
	});

	it("keeps under --force a folder that a saved report was put in", async () => {
		const { stdout } = await run([SCHEME, "--report"]);
		await writeFile(inCwd("report.json"), stdout);
		await writeFile(inCwd("package.json"), '{"name":"my-host"}');
		const before = await listing();
		const { code, stderr } = await run([SCHEME, "--out", ".", "--force"]);
		expect(code).toBe(1);
		expect(stderr).toContain("is not a converted package");
		expect(await listing()).toEqual(before);
	});

	it("keeps under --force a converted package that the scheme was put in", async () => {
		await run([SCHEME, "--out", "old"]);
		await copyFile(FIXTURE, inCwd("old/scheme.rsrc"));
		const { code, stderr } = await run([
			"old/scheme.rsrc",
			"--out",
			"old",
			"--force",
		]);
		expect(code).toBe(1);
		expect(stderr).toBe(
			`"${inCwd("old")}" is not replaced: it holds "scheme.rsrc", which this tool did not write or which has changed since.\n`,
		);
		expect(await readFile(inCwd("old/scheme.rsrc"))).toEqual(
			await readFile(FIXTURE),
		);
	});

	it("passes --entry, --strict and the file's base name to the conversion", async () => {
		const calls: unknown[] = [];
		await mkdir(inCwd("sub"));
		await copyFile(FIXTURE, inCwd("sub/a.sit"));
		await run(
			["sub/a.sit", "--entry", "One", "--strict"],
			async (_bytes, options) => {
				calls.push(options);
				return refuseStrict();
			},
		);
		expect(calls).toEqual([
			{
				id: undefined,
				name: undefined,
				entry: "One",
				strict: true,
				fileName: "a.sit",
			},
		]);
	});

	it("prints the report and writes nothing under --report", async () => {
		const { code, stdout, stderr } = await run([SCHEME, "--report"]);
		expect({ code, stderr }).toEqual({ code: 0, stderr: "" });
		const report: unknown = JSON.parse(stdout);
		expect(isConverterReport(report)).toBe(true);
		expect((report as Report).package.id).toBe("kaleidoscope-reference");
		expect(await listing()).toEqual([SCHEME]);
	});

	describe("exits with 1 and writes nothing for", () => {
		beforeEach(async () => {
			await writeFile(inCwd("garbage.rsrc"), new Uint8Array(4096).fill(7));
			await mkdir(inCwd("taken"));
			await mkdir(inCwd("taken. too"));
			await writeFile(inCwd("taken/notes.txt"), "my notes");
		});

		it.each<[string, string[], string]>([
			[
				"a file that does not exist",
				["none.rsrc"],
				'There is no file "none.rsrc".',
			],
			["a directory", ["taken. too"], 'The file "taken. too" cannot be read: '],
			[
				"a file that is not a scheme",
				["garbage.rsrc"],
				"The file is not a Kaleidoscope scheme.",
			],
			["no file argument", [], "No scheme file was given"],
			["two file arguments", [SCHEME, SCHEME], "Only one scheme file"],
			[
				"an option it does not know",
				[SCHEME, "--bogus"],
				"Unknown option '--bogus'",
			],
			[
				"an option with no value",
				[SCHEME, "--out"],
				"Option '--out <value>' argument missing",
			],
			[
				"an option whose value is another option",
				[SCHEME, "--out", "--force"],
				"Option '--out' argument is ambiguous",
			],
			[
				"an id that is not one",
				[SCHEME, "--id", "Bad Id"],
				'The id "Bad Id" is not',
			],
			[
				"a reserved id",
				[SCHEME, "--id", "platinum"],
				'The id "platinum" is reserved.',
			],
			[
				"an --out that exists, without --force",
				[SCHEME, "--out", "taken"],
				"already exists",
			],
			[
				"--force on a directory that is not a converted package",
				[SCHEME, "--out", "taken", "--force"],
				"is not a converted package",
			],
		])("%s", async (_, argv, message) => {
			const before = await listing();
			const { code, stdout, stderr } = await run(argv);
			expect({ code, stdout }).toEqual({ code: 1, stdout: "" });
			expect(stderr).toContain(message);
			// One sentence on one line: no stack.
			expect(stderr).toMatch(/^[^\n]+\.\n$/);
			expect(await listing()).toEqual(before);
			expect(await text("taken/notes.txt")).toBe("my notes");
		});
	});

	it("lists the schemes of an archive that holds several", async () => {
		const { code, stdout, stderr } = await run([SCHEME], async () => {
			throw new SchemeReadError(
				"several-schemes",
				"The archive holds several schemes.",
				{ entries: ["Folder/One", "Folder/Two\x1b[2J"], numbers: [1, 3] },
			);
		});
		expect({ code, stdout }).toEqual({ code: 1, stdout: "" });
		// A name comes from the archive: its control characters are not sent on.
		expect(stderr).toBe(
			"The archive holds several schemes: choose one with --entry, by its name or its number.\n  1: Folder/One\n  3: Folder/Two\\u001b[2J\n",
		);
		expect(await listing()).toEqual([SCHEME]);
	});

	it("says so when the scheme's name could not be read in full", async () => {
		const archive = stuffIt([
			{ name: "Caf\x8e 2.0", resourceFork: await readFile(FIXTURE) },
		]);
		await writeFile(inCwd("cafe.sit"), archive);
		const { code, stdout, stderr } = await run(["cafe.sit", "--report"]);
		expect(code).toBe(0);
		expect(JSON.parse(stdout).package.name).toBe("Caf\uFFFD 2.0");
		expect(stderr).toBe(
			'The scheme\'s name "Caf\uFFFD 2.0" has characters that could not be read: give the look a name with --name.\n',
		);
		const named = await run(["cafe.sit", "--report", "--name", "Café 2.0"]);
		expect({ code: named.code, stderr: named.stderr }).toEqual({
			code: 0,
			stderr: "",
		});
	});

	it("reads no more of a file than the limit and one byte", async () => {
		const file = await open(inCwd("large.rsrc"), "w");
		await file.truncate(MAX_INPUT_BYTES + 5_000_000);
		await file.close();
		const lengths: number[] = [];
		for (const name of ["large.rsrc", SCHEME])
			await run([name], async (bytes) => {
				lengths.push(bytes.length);
				return refuseStrict();
			});
		expect(lengths).toEqual([
			MAX_INPUT_BYTES + 1,
			(await readFile(FIXTURE)).length,
		]);
		expect((await run(["large.rsrc"])).stderr).toBe(
			`The file is over the limit of ${MAX_INPUT_BYTES} bytes.\n`,
		);
	});

	it.skipIf(!existsSync("/dev/zero"))(
		"refuses a device that never ends",
		async () => {
			const { code, stderr } = await run(["/dev/zero"]);
			expect(code).toBe(1);
			expect(stderr).toBe(
				`The file is over the limit of ${MAX_INPUT_BYTES} bytes.\n`,
			);
		},
	);

	it("exits with 2 and writes nothing for --strict with an approximate part", async () => {
		const { code, stdout, stderr } = await run(
			[SCHEME, "--strict"],
			refuseStrict,
		);
		expect(code).toBe(2);
		expect(stdout).toBe(
			"Reference (kaleidoscope-reference)\n0 exact, 1 approximate, 0 unchecked, 0 not-converted, 0 unused\napproximate: window.dialog: it differs\n",
		);
		expect(stderr).toBe("These parts are approximate: window.dialog.\n");
		expect(await listing()).toEqual([SCHEME]);
	});

	it("prints the report itself for --strict with --report", async () => {
		const { code, stdout } = await run(
			[SCHEME, "--strict", "--report"],
			refuseStrict,
		);
		expect(code).toBe(2);
		expect(JSON.parse(stdout)).toEqual(STRICT_REPORT);
	});

	it("prints no stack for an error it does not expect", async () => {
		const { code, stdout, stderr } = await run([SCHEME], async () => {
			throw new TypeError("x is undefined\n    at somewhere");
		});
		expect({ code, stdout }).toEqual({ code: 1, stdout: "" });
		expect(stderr).toBe("The conversion failed: x is undefined.\n");
	});

	it("keeps a period and a space in a system error's path", async () => {
		await writeFile(inCwd("v1. old"), "a file, not a directory");
		expect(await run(["v1. old/a.rsrc"])).toEqual({
			code: 1,
			stdout: "",
			stderr: `The file "v1. old/a.rsrc" cannot be read: ENOTDIR: not a directory, open '${inCwd("v1. old/a.rsrc")}'.\n`,
		});
		const { stderr } = await run([SCHEME], async () => {
			throw new Error("EACCES: permission denied, mkdir '/v1. old/a'");
		});
		expect(stderr).toBe(
			"The conversion failed: EACCES: permission denied, mkdir '/v1. old/a'.\n",
		);
	});

	it.each([
		[["--bogus"], "Unknown option '--bogus'.\n"],
		[["--out", "--force"], "Option '--out' argument is ambiguous.\n"],
	])("prints the first sentence only of what is wrong with %j", async (argv, message) => {
		expect((await run([SCHEME, ...argv])).stderr).toBe(message);
	});

	it("prints usage for --help and the version for --version", async () => {
		const help = await run(["--help"]);
		expect({ code: help.code, stderr: help.stderr }).toEqual({
			code: 0,
			stderr: "",
		});
		for (const option of [
			"--out <dir>",
			"--id <id>",
			"--name <name>",
			"--entry <name>",
			"--strict",
			"--force",
			"--report",
			"--help",
			"--version",
		])
			expect(help.stdout).toContain(`  ${option} `);
		expect(await run(["--version"])).toEqual({
			code: 0,
			stdout: `${TOOL_VERSION}\n`,
			stderr: "",
		});
	});
});
