import type { Report } from "./report.ts";

/** Why a scheme was not converted, although it was read. */
export class ConversionError extends Error {
	code: "invalid-id" | "reserved-id" | "invalid-name" | "strict";
	/** What became of each part, for a conversion that `strict` refused. */
	report?: Report;

	constructor(
		code: ConversionError["code"],
		message: string,
		options: { report?: Report } = {},
	) {
		super(message);
		this.name = "ConversionError";
		this.code = code;
		this.report = options.report;
	}
}

/**
 * The ids of Classicy's own packages, and what the inherited sheet has where a
 * converted package's id goes.
 */
export const RESERVED_IDS = [
	"platinum",
	"system7",
	"windows98",
	"kaleidoscope-placeholder",
] as const;

/** The core's limit on a theme's package id, and on a package's name. */
const MAX_LENGTH = 64;

/**
 * A name as ASCII letters and digits joined by hyphens, or the start of the
 * file's SHA-256 for a name that has none.
 */
export function slugOf(name: string, sha256: string): string {
	const slug = name
		.normalize("NFKD")
		.replace(/\p{M}+/gu, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
	return slug || sha256.slice(0, 8);
}

/**
 * The id of a package whose user gave none: `kaleidoscope-<slug>`. A slug too
 * long for one is cut, at a hyphen where it has one, and that id, like one that
 * is reserved, ends in the start of the file's SHA-256.
 */
export function defaultId(slug: string, sha256: string): string {
	const id = `kaleidoscope-${slug}`;
	if (
		id.length <= MAX_LENGTH &&
		!(RESERVED_IDS as readonly string[]).includes(id)
	)
		return id;
	const ending = `-${sha256.slice(0, 8)}`;
	const room = MAX_LENGTH - "kaleidoscope-".length - ending.length;
	if (slug.length <= room) return `${id}${ending}`;
	const hyphen = slug.lastIndexOf("-", room);
	return `kaleidoscope-${slug.slice(0, hyphen > 0 ? hyphen : room)}${ending}`;
}

/** Throws a `ConversionError` for an id that the core refuses, or has taken. */
export function validateId(id: string): void {
	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
		throw new ConversionError(
			"invalid-id",
			`The id ${JSON.stringify(id)} is not lowercase letters and digits joined by single hyphens.`,
		);
	if (id.length > MAX_LENGTH)
		throw new ConversionError(
			"invalid-id",
			`The id "${id}" is longer than ${MAX_LENGTH} characters.`,
		);
	if ((RESERVED_IDS as readonly string[]).includes(id))
		throw new ConversionError("reserved-id", `The id "${id}" is reserved.`);
}

/**
 * Throws a `ConversionError` for a name that the core refuses for a package.
 * Spaces around it do not count, as they do not for the core.
 */
export function validateName(name: string): void {
	const { length } = name.trim();
	if (length === 0)
		throw new ConversionError("invalid-name", "The name is empty.");
	if (length > MAX_LENGTH)
		throw new ConversionError(
			"invalid-name",
			`The name is longer than ${MAX_LENGTH} characters.`,
		);
}
