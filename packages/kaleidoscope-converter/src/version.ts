import { createRequire } from "node:module";

const manifest = createRequire(import.meta.url)("../package.json") as {
	version: string;
};

/** The converter's own version, which a converted package's report names. */
export const TOOL_VERSION: string = manifest.version;

/** The exact version of Scriptoscope the converter reads and draws schemes with. */
export const SCRIPTOSCOPE_VERSION = "0.11.0";
