import { isClassicyGzip } from "@/SystemFolder/SystemResources/Utils/ClassicyGzip.internal";

async function gzipCompress(bytes: Uint8Array): Promise<Uint8Array> {
	const stream = new Blob([new Uint8Array(bytes)])
		.stream()
		.pipeThrough(new CompressionStream("gzip"));
	return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Only gzip data reaches a stream (see `isClassicyGzip`), read through a
// reader, not `new Response(stream).arrayBuffer()`: Firefox reports to the
// console a stream error a Response consumes, caught or not (a corrupt body
// after a gzip header), and a reader passes the stream's own error on.
async function gzipDecompress(bytes: Uint8Array): Promise<Uint8Array> {
	if (!isClassicyGzip(bytes)) throw new TypeError("Not gzip data");
	const reader = new Blob([new Uint8Array(bytes)])
		.stream()
		.pipeThrough(new DecompressionStream("gzip"))
		.getReader();
	const chunks: Uint8Array[] = [];
	let length = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		length += value.byteLength;
	}
	const out = new Uint8Array(length);
	let offset = 0;
	for (const chunk of chunks) {
		out.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
	let binary = "";
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

function base64UrlToBytes(base64url: string): Uint8Array {
	const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
	const padding = (4 - (base64.length % 4)) % 4;
	const binary = atob(base64 + "=".repeat(padding));
	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/**
 * Gzip-compresses `data` and encodes it as a URL-safe base64 string
 * (RFC 4648 §5 — `-`/`_` alphabet, no padding).
 */
export async function compressToBase64(
	data: Uint8Array | ArrayBuffer,
): Promise<string> {
	const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
	const compressed = await gzipCompress(bytes);
	return bytesToBase64Url(compressed);
}

/**
 * Reverses `compressToBase64`: decodes a URL-safe base64 string and
 * gzip-decompresses it back to the original bytes. Rejects with a
 * `TypeError` for a string that is not base64 of gzip data (one without
 * gzip's header is never fed to a decompression stream).
 */
export async function decompressFromBase64(
	base64url: string,
): Promise<Uint8Array> {
	const compressed = base64UrlToBytes(base64url);
	return gzipDecompress(compressed);
}
