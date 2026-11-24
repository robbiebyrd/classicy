/**
 * Whether `bytes` start with gzip's magic number (RFC 1952 §2.3.1: ID1 0x1f,
 * ID2 0x8b). Data without it is never fed to a `DecompressionStream`: Firefox
 * reports a stream that fails as a Response consumes it to the console, caught
 * or not, and most short words are valid base64 (`fs.size` and Find File's
 * contents read try a text file's `_data` as gzip first).
 */
export const isClassicyGzip = (bytes: Uint8Array): boolean =>
	bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
