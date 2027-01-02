import { createHash } from "node:crypto";
import type { Stats } from "node:fs";
import {
	chmod,
	lstat,
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rename,
	rm,
	writeFile,
} from "node:fs/promises";
import path from "node:path";
import { isConverterReport, REPORT_GENERATOR } from "./report.ts";

/**
 * The file that lists a package's other files, each with its SHA-256. It says
 * what `force` may delete, which `report.json` cannot: `--report` prints that
 * one, and a user can save it in any directory.
 */
export const FILE_LIST = "files.json";

/** Why a package was not written. */
export class WriteError extends Error {
	code: "exists" | "not-a-converted-package" | "holds-other-files" | "failed";

	constructor(code: WriteError["code"], message: string, cause?: unknown) {
		super(message, { cause });
		this.name = "WriteError";
		this.code = code;
	}
}

const reasonOf = (error: unknown): string =>
	error instanceof Error ? error.message : String(error);

/** What is at a path, a link as itself, or `null` when nothing is. */
async function statOf(file: string): Promise<Stats | null> {
	try {
		return await lstat(file);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
		throw error;
	}
}

const sha256 = (content: string | Uint8Array): string =>
	createHash("sha256").update(content).digest("hex");

function fileList(files: Map<string, string | Uint8Array>): string {
	const digests = [...files].map(([key, content]) => [key, sha256(content)]);
	return `${JSON.stringify(
		{ generator: REPORT_GENERATOR, files: Object.fromEntries(digests) },
		null,
		2,
	)}\n`;
}

/**
 * The digests by path of the files that this tool wrote to a directory, or
 * `null` for a directory that is no converted package.
 */
async function writtenFiles(
	directory: string,
): Promise<Map<string, string> | null> {
	const parsed = async (name: string): Promise<unknown> =>
		JSON.parse(await readFile(path.join(directory, name), "utf8"));
	try {
		if (!isConverterReport(await parsed("report.json"))) return null;
		const list = (await parsed(FILE_LIST)) as {
			generator?: unknown;
			files?: unknown;
		} | null;
		if (list?.generator !== REPORT_GENERATOR) return null;
		if (typeof list.files !== "object" || list.files === null) return null;
		const digests = Object.entries(list.files);
		return digests.every(([, digest]) => typeof digest === "string")
			? new Map(digests)
			: null;
	} catch {
		return null;
	}
}

/**
 * The path of something in a converted package that this tool did not write as
 * it is now, or `null`. A link is never this tool's, whatever it leads to.
 */
async function foreignEntry(
	directory: string,
	written: Map<string, string>,
	under = "",
): Promise<string | null> {
	const entries = await readdir(path.join(directory, under), {
		withFileTypes: true,
	});
	for (const entry of entries) {
		const key = `${under}${entry.name}`;
		if (entry.isDirectory()) {
			const inside = `${key}/`;
			if (![...written.keys()].some((each) => each.startsWith(inside)))
				return key;
			const found = await foreignEntry(directory, written, inside);
			if (found !== null) return found;
		} else if (!entry.isFile()) return key;
		else if (key !== FILE_LIST) {
			const digest = written.get(key);
			if (
				digest === undefined ||
				digest !== sha256(await readFile(path.join(directory, key)))
			)
				return key;
		}
	}
	return null;
}

/** Refuses what is at the target unless it is a package as this tool wrote it. */
async function assertReplaceable(directory: string, old: Stats): Promise<void> {
	const written = old.isDirectory() ? await writtenFiles(directory) : null;
	if (!written)
		throw new WriteError(
			"not-a-converted-package",
			`"${directory}" is not a converted package, so it is not replaced.`,
		);
	const foreign = await foreignEntry(directory, written);
	if (foreign !== null)
		throw new WriteError(
			"holds-other-files",
			`"${directory}" is not replaced: it holds ${JSON.stringify(foreign)}, which this tool did not write or which has changed since.`,
		);
}

/** Refuses a key that names a place outside the package, on any system. */
function assertInside(key: string): void {
	if (
		path.posix.isAbsolute(key) ||
		path.win32.isAbsolute(key) ||
		key.split(/[\\/]/).includes("..")
	)
		throw new Error(`the path ${JSON.stringify(key)} leaves the package`);
}

async function writeFiles(
	files: Map<string, string | Uint8Array>,
	directory: string,
): Promise<void> {
	for (const [key, content] of files) {
		assertInside(key);
		const file = path.join(directory, key);
		await mkdir(path.dirname(file), { recursive: true });
		await writeFile(file, content);
	}
	// Last, so that a part of a package has none.
	await writeFile(path.join(directory, FILE_LIST), fileList(files));
	// `mkdtemp` makes a directory that only its owner can read.
	await chmod(directory, 0o777 & ~process.umask());
}

/**
 * Renames the whole package into place, and the old one, if any, aside first.
 * Gives where the old one is now.
 */
async function swap(
	fresh: string,
	target: string,
	replaces: boolean,
): Promise<string | null> {
	if (!replaces) {
		await rename(fresh, target);
		return null;
	}
	const aside = `${fresh}-old`;
	await rename(target, aside);
	try {
		await rename(fresh, target);
	} catch (error) {
		try {
			await rename(aside, target);
		} catch {
			throw new Error(
				`${reasonOf(error)}, and the old package is now at "${aside}"`,
				{ cause: error },
			);
		}
		throw error;
	}
	return aside;
}

/**
 * Writes a package's files, and the list of them, to a directory that does not
 * exist, or, under `force`, in place of a package this tool wrote and that
 * holds nothing else. The files go to a temporary
 * directory beside the target, which is renamed into place when it is whole.
 * Rejects with a `WriteError`, and then the target is as it was; only an old
 * package that cannot be removed is reported after the new one is in place.
 */
export async function writePackage(
	files: Map<string, string | Uint8Array>,
	target: string,
	options: { force: boolean },
): Promise<void> {
	const directory = path.resolve(target);
	let fresh: string | null = null;
	let aside: string | null;
	try {
		const old = await statOf(directory);
		if (old && !options.force)
			throw new WriteError(
				"exists",
				`"${directory}" already exists, and only --force replaces a converted package.`,
			);
		if (old) await assertReplaceable(directory, old);
		const parent = path.dirname(directory);
		await mkdir(parent, { recursive: true });
		fresh = await mkdtemp(path.join(parent, `.${path.basename(directory)}-`));
		await writeFiles(files, fresh);
		aside = await swap(fresh, directory, old !== null);
	} catch (error) {
		// A failure to clean up must not hide why the write failed.
		if (fresh)
			await rm(fresh, { recursive: true, force: true }).catch(() => {});
		if (error instanceof WriteError) throw error;
		throw new WriteError(
			"failed",
			`The package was not written to "${directory}": ${reasonOf(error)}.`,
			error,
		);
	}
	if (!aside) return;
	try {
		await rm(aside, { recursive: true, force: true });
	} catch (error) {
		throw new WriteError(
			"failed",
			`The package was written to "${directory}", but the old one is left at "${aside}": ${reasonOf(error)}.`,
			error,
		);
	}
}
