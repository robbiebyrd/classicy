import { plainFork } from "./fork.ts";

/** The types `cicn`, a piece of art, and `cinf`, its slice record. */
const CICN = 0x6369636e;
const CINF = 0x63696e66;
/** The body mode of a record whose body is a piece of art, and no pattern. */
const ART_BODY = 5;
/** An id that Scriptoscope draws nothing from: no other has its number. */
const SET_ASIDE = -32768;

/**
 * A copy of a plain resource fork (`plainFork`) in which the two pieces of art of
 * each pair have changed ids, each with its slice record. Scriptoscope then draws
 * the one where it draws the other. It tells no `-10166` from `10166` and draws
 * the first it finds, so art with an id of the pairs but for its sign is set
 * aside. A record's name for a body that is art changes with that art's id. The
 * patterns keep theirs: some schemes give one the id of the art it is behind.
 *
 * The copy is counted again (`plainFork`): in a hostile file a record can lie in
 * a picture's data, and its new id be the picture's size.
 */
export function withSwappedIds(
	fork: Uint8Array,
	pairs: readonly (readonly [one: number, other: number])[],
): Uint8Array {
	const moved = new Map<number, number>();
	for (const [one, other] of pairs)
		moved
			.set(one, other)
			.set(other, one)
			.set(-one, SET_ASIDE)
			.set(-other, SET_ASIDE);

	const swapped = fork.slice();
	const from = new DataView(fork.buffer, fork.byteOffset, fork.byteLength);
	const to = new DataView(swapped.buffer);
	/** From the one copy to the other: two records can share their data. */
	const move = (at: number) => {
		const id = from.getInt16(at);
		to.setInt16(at, moved.get(id) ?? id);
	};
	const data = from.getUint32(0);
	const map = from.getUint32(4);
	const types = map + from.getUint16(map + 24);
	const typeCount = (from.getUint16(types) + 1) & 0xffff;
	for (let type = 0; type < typeCount; type++) {
		const typeAt = types + 2 + 8 * type;
		const code = from.getUint32(typeAt);
		if (code !== CICN && code !== CINF) continue;
		const count = (from.getUint16(typeAt + 4) + 1) & 0xffff;
		const list = types + from.getUint16(typeAt + 6);
		for (let i = 0; i < count; i++) {
			const at = list + 12 * i;
			move(at);
			if (code !== CINF) continue;
			// A record is its length, two sizes, a flag, the mode and the body's id.
			const record = data + (from.getUint32(at + 4) & 0xffffff);
			if (from.getUint32(record) >= 6 && from.getUint8(record + 7) === ART_BODY)
				move(record + 8);
		}
	}
	return plainFork(swapped);
}
