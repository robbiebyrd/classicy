// Types for capture-references.mjs, for the TypeScript test that imports it.

/** Windows 98's standard arrow: `#` black, `.` white, space unchecked. */
export declare const ARROW: readonly string[];

/** The arrow's hot spot in a decoded RGBA frame, or null. */
export declare function findArrow(png: {
	width: number;
	height: number;
	data: Uint8Array;
}): [number, number] | null;

/** A QMP connection. */
export declare class Qmp {
	static connect(
		path: string,
		timeoutMs?: number,
		gone?: { reason: Error | null } | null,
		greetingMs?: number,
	): Promise<Qmp>;
	/** Why the connection ended, or null while it is open. */
	closed: Error | null;
	execute(command: string, args?: object): Promise<unknown>;
	human(commandLine: string): Promise<unknown>;
	snapshot(commandLine: string): Promise<void>;
	close(): void;
}
