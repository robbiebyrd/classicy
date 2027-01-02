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
import { decodeBinHex } from "./binHex.ts";
import { plainFork } from "./fork.ts";
import { type Image, MAX_IMAGE_PIXELS } from "./pixels.ts";
import { notAScheme, SchemeReadError } from "./schemeReadError.ts";
import { fromDrawing, schemeColors } from "./screenColors.ts";

export {
	SchemeReadError,
	type SchemeReadErrorCode,
} from "./schemeReadError.ts";

/** The largest file the converter reads, 32 MiB: a scheme file is untrusted. */
export const MAX_INPUT_BYTES = 33_554_432;

/**
 * What Scriptoscope returns with `encodeAssets: false`: the decoded pictures
 * and the lists of the scheme's icons come beside the manifest, a part its
 * declarations leave out. An icon's picture is the asset `icons/<file>`.
 */
export type LoadedScheme = LoadedTheme & {
	assets: { path: string; rgba: Uint8Array; width: number; height: number }[];
	iconIndex: NonNullable<LoadedTheme["inspector"]>["iconIndex"];
	/** By icon id, the bits of each `ics#`: its picture, then its mask. */
	iconMaskPlanes?: NonNullable<LoadedTheme["inspector"]>["iconMaskPlanes"];
};

/** A scheme as the later stages take it. */
export interface SchemeSource {
	name: string;
	/** The SHA-256 of the file as it was given, in hexadecimal. */
	sha256: string;
	/** The scheme's resource fork, in the plain form `plainFork` gives. */
	fork: Uint8Array;
	/** The manifest, in the scheme's own colors, and the art as it was decoded. */
	loaded: LoadedScheme;
	/** What Scriptoscope's compositors take: `fromDrawing` reads a drawing. */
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

/** Whether the bytes were no archive: the decoder passes them through. */
const isPassedThrough = (entries: ArchiveEntry[]): boolean =>
	entries.length === 1 && entries[0].forkType === 0 && entries[0].name === "";

/**
 * The scheme among an archive's forks, or `null` for bytes that were no
 * archive, which the decoder passes through as one data fork with no name.
 * `entry` is an entry's whole name, the last segment of its path, or its
 * number among the schemes, from 1: the decoder gives a name's characters
 * outside ASCII as U+FFFD, so two names can be the same.
 */
export function chooseSchemeEntry(
	entries: ArchiveEntry[],
	entry?: string,
): ArchiveEntry | null {
	if (isPassedThrough(entries)) return null;
	// A scheme is all in its resource fork.
	const forks = entries.filter((each) => each.forkType === 1);
	let schemes = forks.filter((each) => each.type === SCHEME_TYPE);
	if (schemes.length === 0)
		// `Icon\r` is the file that holds a folder's own icon.
		schemes = forks.filter((each) => lastSegment(each.name) !== "Icon\r");
	if (schemes.length === 0) throw notAScheme();

	const listed = (list: ArchiveEntry[]) => ({
		entries: list.map((each) => each.name),
		numbers: list.map((each) => schemes.indexOf(each) + 1),
	});
	let matches = schemes;
	if (entry !== undefined) {
		matches = schemes.filter((each) => each.name === entry);
		if (matches.length === 0)
			matches = schemes.filter((each) => lastSegment(each.name) === entry);
		if (matches.length === 0)
			matches = schemes.filter((_, i) => String(i + 1) === entry);
		if (matches.length === 0)
			throw new SchemeReadError(
				"no-such-entry",
				`The archive has no scheme named "${entry}".`,
				listed(schemes),
			);
	}
	if (matches.length > 1)
		throw new SchemeReadError(
			"several-schemes",
			"The archive holds several schemes.",
			listed(matches),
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

/** An archive's forks. The decoder's own reason is part of the refusal. */
async function decode(bytes: Uint8Array): Promise<ArchiveEntry[]> {
	try {
		return await decodeArchive(bytes);
	} catch (error) {
		const reason = (error instanceof Error ? error.message : String(error))
			.replace(/^decodeArchive: /, "")
			.replace(/\.$/, "");
		if (/exceeds the \d+ MiB limit/.test(reason))
			throw new SchemeReadError(
				"too-large",
				`The file holds more than the limit of ${MAX_INPUT_BYTES} bytes.`,
				{ cause: error },
			);
		throw new SchemeReadError(
			"unreadable-archive",
			`The archive cannot be read: ${reason}.`,
			{ cause: error },
		);
	}
}

/** The forks in a file: an archive's, or those of the file in a BinHex file. */
async function forksOf(bytes: Uint8Array): Promise<ArchiveEntry[]> {
	const file = decodeBinHex(bytes);
	if (!file) return decode(bytes);
	const { name, type, creator, dataFork, resourceFork } = file;
	if (type !== SCHEME_TYPE && dataFork.length > 0) {
		const entries = await decode(dataFork);
		if (!isPassedThrough(entries)) return entries;
	}
	return [
		{ name, type, creator, forkType: 0, bytes: dataFork },
		{ name, type, creator, forkType: 1, bytes: resourceFork },
	];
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
	const entries = await forksOf(bytes);
	const chosen = chooseSchemeEntry(entries, options.entry);
	const fork = plainFork(chosen?.bytes ?? bytes);

	const loaded = (await load(() =>
		loadKaleidoscopeScheme(fork, { encodeAssets: false }),
	)) as LoadedScheme;
	loaded.manifest = schemeColors(loaded.manifest);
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
			? fromDrawing({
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
