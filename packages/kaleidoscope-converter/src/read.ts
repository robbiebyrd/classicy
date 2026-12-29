import { createHash } from "node:crypto";
import {
	type ChromeElement,
	type LoadedTheme,
	loadKaleidoscopeScheme,
	loadOwnedKaleidoscopeScheme,
	type OwnedTheme,
} from "@khawkins98/scriptoscope";
import {
	type ArchiveEntry,
	decodeArchive,
} from "../vendor/stuffit-wasm/index.mjs";
import { fromPixels, type Image, MAX_IMAGE_PIXELS } from "./pixels.ts";

/** The largest file the converter reads, 32 MiB: a scheme file is untrusted. */
export const MAX_INPUT_BYTES = 33_554_432;

export type SchemeReadErrorCode =
	| "not-a-scheme"
	| "several-schemes"
	| "no-such-entry"
	| "too-large";

/** Why a file was not read as a scheme. */
export class SchemeReadError extends Error {
	code: SchemeReadErrorCode;
	/** The names of an archive's schemes, where the choice among them failed. */
	entries: string[];

	constructor(
		code: SchemeReadErrorCode,
		message: string,
		options: { entries?: string[]; cause?: unknown } = {},
	) {
		super(message, { cause: options.cause });
		this.name = "SchemeReadError";
		this.code = code;
		this.entries = options.entries ?? [];
	}
}

/**
 * What Scriptoscope returns with `encodeAssets: false`: the decoded pictures
 * come beside the manifest, a part its declarations leave out.
 */
export type LoadedScheme = LoadedTheme & {
	assets: { path: string; rgba: Uint8Array; width: number; height: number }[];
};

/** A scheme as the later stages take it. */
export interface SchemeSource {
	name: string;
	/** The SHA-256 of the file as it was given, in hexadecimal. */
	sha256: string;
	/** The scheme's resource fork; for a file that is no archive, the file. */
	fork: Uint8Array;
	/** The manifest and the art. */
	loaded: LoadedScheme;
	/** What Scriptoscope's compositors take. */
	owned: OwnedTheme;
	/** A copy of the picture at a path of the manifest. */
	asset(path: string): Image | null;
	/**
	 * The chrome element with this Kaleidoscope resource id, which is the same
	 * in every scheme (its label is not), and a copy of its art.
	 */
	element(
		cicnId: number,
	): { key: string; element: ChromeElement; image: Image } | null;
	dispose(): void;
}

/** The file type `Colr`, a Kaleidoscope scheme's, as the decoder gives it. */
const SCHEME_TYPE = 0x436f6c72;

const lastSegment = (name: string): string =>
	name.slice(name.lastIndexOf("/") + 1);

const notAScheme = (cause?: unknown): SchemeReadError =>
	new SchemeReadError(
		"not-a-scheme",
		"The file is not a Kaleidoscope scheme.",
		{ cause },
	);

/**
 * The scheme among an archive's forks, or `null` for bytes that were no
 * archive, which the decoder passes through as one data fork with no name.
 * `entry` is an entry's whole name or the last segment of its path.
 */
export function chooseSchemeEntry(
	entries: ArchiveEntry[],
	entry?: string,
): ArchiveEntry | null {
	if (
		entries.length === 1 &&
		entries[0].forkType === 0 &&
		entries[0].name === ""
	)
		return null;
	// A scheme is all in its resource fork.
	const forks = entries.filter((each) => each.forkType === 1);
	let schemes = forks.filter((each) => each.type === SCHEME_TYPE);
	if (schemes.length === 0)
		// `Icon\r` is the file that holds a folder's own icon.
		schemes = forks.filter((each) => lastSegment(each.name) !== "Icon\r");
	if (schemes.length === 0) throw notAScheme();

	const names = (list: ArchiveEntry[]) => list.map((each) => each.name);
	let matches = schemes;
	if (entry !== undefined) {
		matches = schemes.filter((each) => each.name === entry);
		if (matches.length === 0)
			matches = schemes.filter((each) => lastSegment(each.name) === entry);
		if (matches.length === 0)
			throw new SchemeReadError(
				"no-such-entry",
				`The archive has no scheme named "${entry}".`,
				{ entries: names(schemes) },
			);
	}
	if (matches.length > 1)
		throw new SchemeReadError(
			"several-schemes",
			"The archive holds several schemes.",
			{ entries: names(matches) },
		);
	return matches[0];
}

/** A file's name without its directory and its extension. */
const baseName = (fileName: string): string =>
	fileName.replace(/^.*[\\/]/s, "").replace(/\.[^.]*$/, "");

/** The fork through one of Scriptoscope's loaders, which throw plain errors. */
async function load<T>(run: () => Promise<T>): Promise<T> {
	try {
		return await run();
	} catch (error) {
		throw notAScheme(error);
	}
}

/**
 * Reads a scheme from a resource fork, or from an archive that holds one
 * (`options.entry` says which, when it holds several). Rejects with a
 * `SchemeReadError`.
 */
export async function readScheme(
	bytes: Uint8Array,
	options: { entry?: string; fileName?: string } = {},
): Promise<SchemeSource> {
	if (bytes.length > MAX_INPUT_BYTES)
		throw new SchemeReadError(
			"too-large",
			`The file is over the limit of ${MAX_INPUT_BYTES} bytes.`,
		);
	const entries = await load(() => decodeArchive(bytes));
	const chosen = chooseSchemeEntry(entries, options.entry);
	const fork = chosen?.bytes ?? bytes;

	const loaded = (await load(() =>
		loadKaleidoscopeScheme(fork, { encodeAssets: false }),
	)) as LoadedScheme;
	const { manifest } = loaded;
	// The loader reads any resource fork, and leaves an empty list out of the
	// manifest although its declarations always have it.
	if (!manifest.windowTypes && !manifest.chromeElements) throw notAScheme();
	manifest.windowTypes ??= {};
	manifest.chromeElements ??= {};
	const oversized = loaded.assets.find(
		({ width, height }) => width * height > MAX_IMAGE_PIXELS,
	);
	if (oversized)
		throw new SchemeReadError(
			"too-large",
			`The scheme holds a picture of ${oversized.width} by ${oversized.height} pixels, over the limit of ${MAX_IMAGE_PIXELS} pixels.`,
		);
	const owned = await load(() => loadOwnedKaleidoscopeScheme(fork));

	const assets = new Map(loaded.assets.map((each) => [each.path, each]));
	const asset = (path: string): Image | null => {
		const found = assets.get(path);
		return found
			? fromPixels({
					width: found.width,
					height: found.height,
					data: found.rgba,
				})
			: null;
	};
	return {
		name:
			(chosen && lastSegment(chosen.name)) ||
			baseName(options.fileName ?? "") ||
			"scheme",
		sha256: createHash("sha256").update(bytes).digest("hex"),
		fork,
		loaded,
		owned,
		asset,
		element(cicnId) {
			for (const [key, element] of Object.entries(manifest.chromeElements)) {
				if (element.sourceCicnId !== cicnId) continue;
				const image = asset(element.asset);
				if (image) return { key, element, image };
			}
			return null;
		},
		dispose: () => owned.dispose(),
	};
}
