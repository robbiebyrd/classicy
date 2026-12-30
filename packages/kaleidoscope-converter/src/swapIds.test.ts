import { expect, it } from "vitest";
import { plainFork } from "./fork.ts";
import { MAX_IMAGE_PIXELS } from "./pixels.ts";
import { withSwappedIds } from "./swapIds.ts";

/** Where the picture's data starts in the fork below, after its length. */
const PICTURE_AT = 260;

/**
 * A fork with a color icon and a slice record that lies inside the icon's data:
 * the id of the record's body is the icon's bottom edge.
 */
function overlappingFork(bottom: number, right: number): Uint8Array {
	const map = PICTURE_AT + 82;
	const mapLength = 70;
	const fork = new Uint8Array(map + mapLength);
	const view = new DataView(fork.buffer);
	view.setUint32(0, PICTURE_AT - 4);
	view.setUint32(4, map);
	view.setUint32(8, 86);
	view.setUint32(12, mapLength);
	view.setUint32(PICTURE_AT - 4, 82);
	view.setUint16(PICTURE_AT + 4, 16); // the row's bytes, and the record's length
	view.setInt16(PICTURE_AT + 8, 5); // the left edge, and a body that is art
	view.setInt16(PICTURE_AT + 10, bottom);
	view.setInt16(PICTURE_AT + 12, right);
	view.setUint16(map + 24, 28);
	view.setUint16(map + 26, mapLength);
	view.setUint16(map + 28, 1);
	for (const [i, [type, dataAt]] of [
		["cicn", 0],
		["cinf", 6],
	].entries()) {
		const typeAt = map + 30 + 8 * i;
		fork.set(new TextEncoder().encode(String(type)), typeAt);
		view.setUint16(typeAt + 6, 18 + 12 * i);
		view.setInt16(map + 46 + 12 * i, -14_336);
		view.setUint32(map + 50 + 12 * i, Number(dataAt));
	}
	return fork;
}

it("refuses a fork whose picture grows with the id of a record that lies in it", () => {
	const right = 5 + Math.floor(MAX_IMAGE_PIXELS / 10_166);
	const fork = plainFork(overlappingFork(10_166, right));
	expect(() => withSwappedIds(fork, [[-10_157, -10_166]])).toThrow(
		"The file holds a picture of",
	);
});
