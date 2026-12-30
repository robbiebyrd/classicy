/**
 * A copy of a plain resource fork (`plainFork`) in which two ids have changed
 * places, in every type of resource. Scriptoscope then draws the one's art where
 * it draws the other's.
 */
export function withSwappedIds(
	fork: Uint8Array,
	one: number,
	other: number,
): Uint8Array {
	const swapped = fork.slice();
	const view = new DataView(swapped.buffer);
	const map = view.getUint32(4);
	const types = map + view.getUint16(map + 24);
	const typeCount = (view.getUint16(types) + 1) & 0xffff;
	for (let type = 0; type < typeCount; type++) {
		const typeAt = types + 2 + 8 * type;
		const count = (view.getUint16(typeAt + 4) + 1) & 0xffff;
		const list = types + view.getUint16(typeAt + 6);
		for (let i = 0; i < count; i++) {
			const at = list + 12 * i;
			const id = view.getInt16(at);
			if (id === one) view.setInt16(at, other);
			if (id === other) view.setInt16(at, one);
		}
	}
	return swapped;
}
