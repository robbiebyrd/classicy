import { useEffect, useRef, useState } from "react";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { decompressFromBase64 } from "@/SystemFolder/SystemResources/Utils/base64Compression";

/**
 * Resolves a ClassicyFileSystemEntrySource into a src usable by <img>/<video>.
 * A plain `_url` passes through unchanged; `_data` (gzip+base64url-encoded
 * bytes, see base64Compression.ts) is decompressed and turned into a Blob
 * object URL, which is revoked on unmount or when the source changes.
 *
 * `_data` that is not such bytes (a document of another kind, handed to a
 * viewer by the Finder's Easy Open dialog) resolves to nothing and calls
 * `onError` once with the reason, never an unhandled rejection (the finder
 * fix round's findings 8 and 27, C6).
 */
export function useResolvedMediaSource(
	url: string | undefined,
	data: string | undefined,
	mimeType: string | undefined,
	onError?: (error: unknown) => void,
): string | undefined {
	const [resolved, setResolved] = useState<string | undefined>(url);
	// Read when the decode fails, so a new callback each render never runs
	// the decode again.
	const onErrorRef = useRef(onError);
	onErrorRef.current = onError;

	useEffect(() => {
		if (url) {
			setResolved(url);
			return;
		}
		if (!data) {
			setResolved(undefined);
			return;
		}
		let canceled = false;
		let objectUrl: string | undefined;
		decompressFromBase64(data).then(
			(bytes) => {
				if (canceled) return;
				const buffer = bytes.buffer.slice(
					bytes.byteOffset,
					bytes.byteOffset + bytes.byteLength,
				) as ArrayBuffer;
				const blob = new Blob([buffer], {
					type: mimeType || "application/octet-stream",
				});
				objectUrl = URL.createObjectURL(blob);
				setResolved(objectUrl);
			},
			(error: unknown) => {
				if (canceled) return;
				classicyLog(
					"warn",
					"ClassicyFileSystem",
					"A document's contents could not be read.",
					error,
				);
				onErrorRef.current?.(error);
			},
		);
		return () => {
			canceled = true;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [url, data, mimeType]);

	return resolved;
}
