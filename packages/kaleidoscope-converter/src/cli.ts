import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { ConversionError, convertKaleidoscopeScheme } from "./convert.ts";
import { SchemeReadError } from "./read.ts";
import { type Report, summarize } from "./report.ts";
import { TOOL_VERSION } from "./version.ts";
import { WriteError, writePackage } from "./write.ts";

/** What the command reads and writes besides its arguments. */
export interface CliIo {
	/** The directory that paths are relative to. */
	cwd: string;
	stdout(text: string): void;
	stderr(text: string): void;
	/** The conversion, for a test that needs its own. */
	convert?: typeof convertKaleidoscopeScheme;
}

const USAGE = `Usage: classicy-kaleidoscope-converter <file> [options]

Converts a Kaleidoscope scheme into a Classicy Appearance Package. The file is
a raw resource fork, or a StuffIt, BinHex, MacBinary or Compact Pro file that
holds one.

Options:
  --out <dir>     Where the package is written (./classicy-appearance-<slug>)
  --id <id>       The package's id (kaleidoscope-<slug>)
  --name <name>   The name shown for the package (the scheme's)
  --entry <name>  Which scheme of an archive to convert, when it holds several
  --strict        Fail if any part is approximate
  --force         Replace an existing package that this tool wrote
  --report        Print the report as JSON and write no package
  --help          Print this text
  --version       Print the version

Exit codes: 0 when the package is written or the report printed, 1 when the
input is refused, 2 when --strict finds an approximate part.
`;

/** Input that the command itself refuses, with the sentence to print. */
class UsageError extends Error {}

const messageOf = (error: unknown): string =>
	error instanceof Error ? error.message : String(error);

/** A message's first line, ending with a period. */
const firstLine = (message: string): string =>
	`${message.split(/\.?(?:\n|$)/)[0]}.`;

/**
 * The first sentence of what `parseArgs` says: advice follows it. No other
 * message is cut so, since a path in one can hold a period and a space.
 */
const firstSentence = (message: string): string =>
	firstLine(message.split(/\.\s/)[0]);

/**
 * Text for the terminal: an archive's names and a file's can hold any control
 * character, which is shown as its code.
 */
const printable = (text: string): string =>
	text.replace(
		/\p{Cc}/gu,
		(each) => `\\u${each.charCodeAt(0).toString(16).padStart(4, "0")}`,
	);

function parse(argv: string[]) {
	try {
		return parseArgs({
			args: argv,
			allowPositionals: true,
			strict: true,
			options: {
				out: { type: "string" },
				id: { type: "string" },
				name: { type: "string" },
				entry: { type: "string" },
				strict: { type: "boolean", default: false },
				force: { type: "boolean", default: false },
				report: { type: "boolean", default: false },
				help: { type: "boolean", default: false },
				version: { type: "boolean", default: false },
			},
		});
	} catch (error) {
		throw new UsageError(firstSentence(messageOf(error)));
	}
}

function onlyFile(positionals: string[]): string {
	if (positionals.length === 0)
		throw new UsageError("No scheme file was given: --help shows the usage.");
	if (positionals.length > 1)
		throw new UsageError("Only one scheme file can be converted at a time.");
	return positionals[0];
}

async function readInput(cwd: string, file: string): Promise<Uint8Array> {
	try {
		return await readFile(path.resolve(cwd, file));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT")
			throw new UsageError(`There is no file "${file}".`);
		throw new UsageError(
			`The file "${file}" cannot be read: ${firstLine(messageOf(error))}`,
		);
	}
}

const reportText = (report: Report, asJson: boolean): string =>
	`${asJson ? JSON.stringify(report, null, 2) : summarize(report)}\n`;

/** Prints why the run ended, and gives its exit code. */
function refuse(error: unknown, io: CliIo, asJson: boolean): number {
	const print = (line: string) => io.stderr(`${printable(line)}\n`);
	if (error instanceof SchemeReadError) {
		print(
			error.code === "several-schemes"
				? "The archive holds several schemes: choose one with --entry."
				: error.message,
		);
		for (const entry of error.entries) print(`  ${entry}`);
		return 1;
	}
	if (error instanceof ConversionError && error.code === "strict") {
		if (error.report) io.stdout(reportText(error.report, asJson));
		print(error.message);
		return 2;
	}
	print(
		error instanceof ConversionError ||
			error instanceof WriteError ||
			error instanceof UsageError
			? error.message
			: firstLine(`The conversion failed: ${messageOf(error)}`),
	);
	return 1;
}

/**
 * Runs the command and gives its exit code: 0 for a package that was written or
 * a report that was printed, 1 for input it refuses, and 2 for `--strict` with
 * an approximate part.
 */
export async function main(argv: string[], io: CliIo): Promise<number> {
	const convert = io.convert ?? convertKaleidoscopeScheme;
	let asJson = false;
	try {
		const { values, positionals } = parse(argv);
		if (values.help) {
			io.stdout(USAGE);
			return 0;
		}
		if (values.version) {
			io.stdout(`${TOOL_VERSION}\n`);
			return 0;
		}
		asJson = values.report;
		const file = onlyFile(positionals);
		const { slug, files, report } = await convert(
			await readInput(io.cwd, file),
			{
				id: values.id,
				name: values.name,
				entry: values.entry,
				strict: values.strict,
				fileName: path.basename(file),
			},
		);
		if (asJson) {
			io.stdout(reportText(report, true));
			return 0;
		}
		const name = `classicy-appearance-${slug}`;
		const target = path.resolve(io.cwd, values.out ?? name);
		await writePackage(files, target, { force: values.force });
		io.stdout(
			`${reportText(report, false)}Written to ${printable(target)}\nimport "${name}";\n`,
		);
		return 0;
	} catch (error) {
		return refuse(error, io, asJson);
	}
}
