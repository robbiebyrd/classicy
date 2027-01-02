export type SchemeReadErrorCode =
	| "not-a-scheme"
	| "unreadable-archive"
	| "several-schemes"
	| "no-such-entry"
	| "too-large";

/** Why a file was not read as a scheme. */
export class SchemeReadError extends Error {
	code: SchemeReadErrorCode;
	/** The names of an archive's schemes, where the choice among them failed. */
	entries: string[];
	/** The number of each entry, which `--entry` takes in place of its name. */
	numbers: number[];

	constructor(
		code: SchemeReadErrorCode,
		message: string,
		options: { entries?: string[]; numbers?: number[]; cause?: unknown } = {},
	) {
		super(message, { cause: options.cause });
		this.name = "SchemeReadError";
		this.code = code;
		this.entries = options.entries ?? [];
		this.numbers = options.numbers ?? this.entries.map((_, i) => i + 1);
	}
}

export const notAScheme = (cause?: unknown): SchemeReadError =>
	new SchemeReadError(
		"not-a-scheme",
		"The file is not a Kaleidoscope scheme.",
		{ cause },
	);
