import type { Stats } from "node:fs";
import {
	chmod,
	lstat,
	mkdir,
	mkdtemp,
	readFile,
	rename,
	rm,
	writeFile,
} from "node:fs/promises";
import path from "node:path";
import { isConverterReport } from "./report.ts";

/** Why a package was not written. */
export class WriteError extends Error {
	code: "exists" | "not-a-converted-package" | "failed";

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

/** Whether a directory holds this tool's `report.json`. */
async function isConvertedPackage(directory: string): Promise<boolean> {
	try {
		const report = await readFile(path.join(directory, "report.json"), "utf8");
		return isConverterReport(JSON.parse(report));
	} catch {
		return false;
	}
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
 * Writes a package's files to a directory that does not exist, or, under
 * `force`, in place of a package this tool wrote. The files go to a temporary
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
		if (old && !(old.isDirectory() && (await isConvertedPackage(directory))))
			throw new WriteError(
				"not-a-converted-package",
				`"${directory}" is not a converted package, so it is not replaced.`,
			);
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
