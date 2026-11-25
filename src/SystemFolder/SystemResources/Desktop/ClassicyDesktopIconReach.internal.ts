/**
 * Desktop icons out of reach are brought back into it. A desktop gets
 * smaller (a browser window shrunk, a host's container resized, a session
 * saved on a larger desktop and restored on a smaller one), or is larger
 * than the part of it the user can bring into view (`classicyWindowRoom`:
 * the desktop's box cut where the page cannot scroll, the room windows
 * open in), and an icon
 * whose stored location lies past that room's right or bottom edge can no
 * longer be seen, clicked or dragged back. Each such icon is moved to the
 * free cell of the room's icon grid nearest the place it would show at, so
 * no two land on each other (the Mac keeps its desktop icons on screen when
 * the screen gets smaller), and its stored location moves with it; with no
 * cell free it stays where it is, never on another icon's place. An icon
 * is in reach while its middle shows (its image is centered across its
 * cell and takes the cell's middle rows, so at least half of the image's
 * width shows): one a drag left partly past an edge stays, and one whose
 * cell shows a few empty pixels at the edge is brought in.
 * `holdClassicyDesktopIconLocation` (`ClassicyDesktopBox.internal.ts`)
 * holds an icon none of which shows at draw time, for the moment before
 * this runs.
 */

type Box = { left: number; top: number; right: number; bottom: number };

const boxAt = (
	[x, y]: readonly [number, number],
	[width, height]: readonly [number, number],
): Box => ({ left: x, top: y, right: x + width, bottom: y + height });

const overlaps = (a: Box, b: Box) =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Whether an icon of `footprint` at `location` is in reach in `room` (a
 * width and height from the desktop's corner): whether its middle shows.
 */
export const classicyDesktopIconInReach = (
	location: readonly [number, number],
	footprint: readonly [number, number],
	room: readonly [number, number],
): boolean => {
	const x = location[0] + footprint[0] / 2;
	const y = location[1] + footprint[1] / 2;
	return x >= 0 && x < room[0] && y >= 0 && y < room[1];
};

/**
 * Where each out-of-reach icon goes, by its index in `locations`: the
 * locations (`[x, y]`, `undefined` for an icon not drawn: a hidden one, or
 * one not placed yet) of the desktop's icons, each `footprint` wide and
 * high, in a `desktop` room wide and high, whose icon grid has its cells at
 * `cells` (the grid's own order). An out-of-reach icon takes the free cell
 * (one no other icon's footprint overlaps, where it is or where it has just
 * been moved) nearest its stored location held inside the room; with no
 * cell free, that held location itself. Icons are moved in their order, so
 * the result does not depend on anything but the input.
 */
export function classicyDesktopIconsBroughtIntoView(
	locations: readonly (readonly [number, number] | undefined)[],
	footprint: readonly [number, number],
	desktop: readonly [number, number],
	cells: readonly (readonly [number, number])[],
): Map<number, [number, number]> {
	const moved = new Map<number, [number, number]>();
	const out = locations.flatMap((location, index) =>
		location && !classicyDesktopIconInReach(location, footprint, desktop)
			? [index]
			: [],
	);
	if (out.length === 0) return moved;
	const taken: Box[] = locations.flatMap((location, index) =>
		location && !out.includes(index) ? [boxAt(location, footprint)] : [],
	);
	const inside = (cell: readonly [number, number]) => {
		const box = boxAt(cell, footprint);
		return (
			box.left >= 0 &&
			box.top >= 0 &&
			box.right <= desktop[0] &&
			box.bottom <= desktop[1]
		);
	};
	const room = cells.filter(inside);
	const hold = (value: number, size: number, extent: number) =>
		Math.min(Math.max(value, 0), Math.max(0, extent - size));
	for (const index of out) {
		const [x, y] = locations[index] as readonly [number, number];
		const near: [number, number] = [
			hold(x, footprint[0], desktop[0]),
			hold(y, footprint[1], desktop[1]),
		];
		let best: readonly [number, number] | undefined;
		let bestDistance = Number.POSITIVE_INFINITY;
		for (const cell of room) {
			const box = boxAt(cell, footprint);
			if (taken.some((other) => overlaps(box, other))) continue;
			const distance = Math.hypot(cell[0] - near[0], cell[1] - near[1]);
			if (distance < bestDistance) {
				best = cell;
				bestDistance = distance;
			}
		}
		if (!best) {
			// No free cell: it stays where it is, and its place stays taken.
			taken.push(boxAt([x, y], footprint));
			continue;
		}
		const to: [number, number] = [best[0], best[1]];
		moved.set(index, to);
		taken.push(boxAt(to, footprint));
	}
	return moved;
}
