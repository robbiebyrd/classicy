import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { convertKaleidoscopeScheme } from "../src/convert.ts";
import { THREW } from "../src/parts.ts";
import type { PartStatus, Report } from "../src/report.ts";
import { compileInherited } from "./buildInherited.ts";

// Converts the example schemes of Scriptoscope's repository, which it
// downloads: they are their authors' work, and none is committed here.
//   node scripts/checkSchemes.ts [--only <name>]
// Exits with 1 when a download is not what the lock says, or when a conversion
// or one of its parts throws. A scheme is data: nothing in the work directory is run or imported.

const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
const WORK = join(PACKAGE, ".work/schemes");
const COMMIT = "7154905b7d2f9f0f87ed58ccec81a371139d591e";
const SOURCE = `https://raw.githubusercontent.com/khawkins98/scriptoscope/${COMMIT}`;
const TIMEOUT = 120_000;

const STATUSES: readonly PartStatus[] = [
	"exact",
	"approximate",
	"unchecked",
	"not-converted",
	"unused",
];
/** An icon under its own key in this many schemes may need a declaration. */
const OFTEN = 5;

/** One scheme of `schemes.lock.json`. */
interface LockedScheme {
	name: string;
	/** Its file in Scriptoscope's repository. */
	path: string;
	bytes: number;
	sha256: string;
}

const say = (line: string) => process.stdout.write(`${line}\n`);

const isLocked = (bytes: Uint8Array, { bytes: length, sha256 }: LockedScheme) =>
	bytes.length === length &&
	createHash("sha256").update(bytes).digest("hex") === sha256;

/** The scheme's bytes, downloaded unless the locked file is there already. */
async function fetchScheme(scheme: LockedScheme): Promise<Uint8Array> {
	const file = join(WORK, scheme.name, basename(scheme.path));
	try {
		const kept = new Uint8Array(readFileSync(file));
		if (isLocked(kept, scheme)) return kept;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
	}
	const response = await fetch(`${SOURCE}/${scheme.path}`, {
		redirect: "error",
		signal: AbortSignal.timeout(TIMEOUT),
	});
	if (!response.ok)
		throw new Error(`the download gave status ${response.status}`);
	const bytes = new Uint8Array(await response.arrayBuffer());
	if (!isLocked(bytes, scheme))
		throw new Error(
			`the download of ${bytes.length} bytes does not match the lock`,
		);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, bytes);
	return bytes;
}

const usesBuiltInFrame = ({ parts }: Report): boolean =>
	parts.some(
		({ part, reason }) =>
			part.startsWith("window.") &&
			reason?.startsWith("Kaleidoscope's built-in frame"),
	);

const countOf = ({ parts }: Report, status: PartStatus): number =>
	parts.filter((each) => each.status === status).length;

const approximatePixels = ({ parts }: Report): number =>
	parts
		.filter(({ status }) => status === "approximate")
		.reduce((sum, { differingPixels = 0 }) => sum + differingPixels, 0);

/** The counts of one scheme, or of several added up. */
function countsOf(reports: Report[]): string {
	const sum = (count: (report: Report) => number) =>
		reports.reduce((total, report) => total + count(report), 0);
	return [
		`parts ${STATUSES.map((each) => `${sum((report) => countOf(report, each))} ${each}`).join(", ")}`,
		`icons ${sum(({ icons }) => icons.declared.length)} declared, ${sum(({ icons }) => icons.own.length)} own, ${sum(({ icons }) => icons.controlArt.length)} control art`,
		`${sum(approximatePixels)} pixels differ in approximate parts`,
	].join("; ");
}

/** Each value with the number of schemes that have it, the most first. */
function tally<T>(
	reports: Report[],
	valuesOf: (report: Report) => T[],
): [T, number][] {
	const counts = new Map<T, number>();
	for (const report of reports)
		for (const value of new Set(valuesOf(report)))
			counts.set(value, (counts.get(value) ?? 0) + 1);
	return [...counts].sort((a, b) => b[1] - a[1]);
}

function sayTotals(reports: Report[]): void {
	say(
		`\n${reports.length} converted, ${reports.filter(usesBuiltInFrame).length} with the built-in frame; ${countsOf(reports)}`,
	);
	for (const status of ["approximate", "not-converted"] as const) {
		say(`\n${status}, by reason and number of schemes:`);
		const reasons = tally(reports, ({ parts }) =>
			parts
				.filter((each) => each.status === status)
				.map(({ reason }) => reason ?? "no reason but the pixels that differ"),
		);
		for (const [reason, count] of reasons) say(`  ${count}  ${reason}`);
	}
	say(`\nicons under their own keys in ${OFTEN} or more schemes:`);
	const own = tally(reports, ({ icons }) => icons.own.map(({ id }) => id));
	for (const [id, count] of own) if (count >= OFTEN) say(`  ${count}  ${id}`);
}

const { only } = parseArgs({ options: { only: { type: "string" } } }).values;
const lock = JSON.parse(
	readFileSync(new URL("schemes.lock.json", import.meta.url), "utf8"),
) as LockedScheme[];
const schemes = lock.filter(({ name }) => only === undefined || name === only);
if (schemes.length === 0)
	throw new Error(
		`No scheme "${only}". There are: ${lock.map(({ name }) => name).join(", ")}.`,
	);

writeFileSync(join(PACKAGE, "src/inherited.css"), compileInherited());
const reports: Report[] = [];
for (const scheme of schemes) {
	try {
		const bytes = await fetchScheme(scheme);
		const start = performance.now();
		const { report } = await convertKaleidoscopeScheme(bytes, {
			fileName: basename(scheme.path),
		});
		const seconds = ((performance.now() - start) / 1000).toFixed(1);
		reports.push(report);
		const frame = usesBuiltInFrame(report) ? "built-in" : "own";
		say(`${scheme.name}: ${frame} frame; ${countsOf([report])}; ${seconds} s`);
		for (const { part, reason } of report.parts) {
			if (!reason?.startsWith(THREW)) continue;
			process.exitCode = 1;
			say(`${scheme.name}: ${part} FAILED, ${reason}`);
		}
	} catch (error) {
		process.exitCode = 1;
		say(`${scheme.name}: FAILED`);
		process.stderr.write(
			`${error instanceof Error ? error.stack : String(error)}\n`,
		);
	}
}
sayTotals(reports);
