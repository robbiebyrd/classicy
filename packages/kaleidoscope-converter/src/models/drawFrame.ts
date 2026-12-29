import { createImage, crop, type Image, paste, type Rect } from "../pixels.ts";
import {
	type Fill,
	type FillMode,
	type FrameState,
	fillLengths,
	type Run,
	type Side,
	type TopSide,
} from "./frame.ts";

/** A run or a fill, and its place along its side. */
interface Piece {
	art: Run | Fill;
	start: number;
	length: number;
}

const lengthOf = (run: Run | null) => run?.length ?? 0;
const atLeastZero = (length: number) => Math.max(0, length);

/**
 * Which step of a fill's picture shows at `at`, as CSS draws it. A stretched
 * picture is sampled at the centers of the page's pixels, which is where a
 * browser samples a pixelated image and Scriptoscope does not.
 */
const SOURCE: Record<
	FillMode,
	(at: number, period: number, length: number) => number
> = {
	solid: () => 0,
	tile: (at, period) => at % period,
	"tile-end": (at, period, length) => period - 1 - ((length - 1 - at) % period),
	stretch: (at, period, length) => Math.floor(((at + 0.5) * period) / length),
};

/** The fills that share a stretch of a side, and the fixed pieces between. */
function layOutFills(side: Side, start: number, length: number): Piece[] {
	const fixed = side.between.reduce((total, run) => total + run.length, 0);
	const shares = fillLengths(atLeastZero(length - fixed), side.fills.length);
	let at = start;
	return side.fills.flatMap((fill, i) =>
		[
			{ art: fill, length: shares[i] },
			...side.between.slice(i, i + 1).map((run) => ({
				art: run,
				length: run.length,
			})),
		].map((piece) => {
			const placed = { ...piece, start: at };
			at += piece.length;
			return placed;
		}),
	);
}

/** The runs at a side's two ends. The lead is over the trail. */
const layOutEnds = (
	{ lead, trail }: Pick<Side, "lead" | "trail">,
	length: number,
): Piece[] => [
	...(trail
		? [{ art: trail, start: length - trail.length, length: trail.length }]
		: []),
	...(lead ? [{ art: lead, start: 0, length: lead.length }] : []),
];

const layOutSide = (side: Side, length: number): Piece[] => [
	...layOutFills(
		side,
		lengthOf(side.lead),
		length - lengthOf(side.lead) - lengthOf(side.trail),
	),
	...layOutEnds(side, length),
];

/** The pieces of the top side, and where the title's text is on it. */
function layOutTop(
	top: TopSide,
	length: number,
	titleWidth: number,
): { pieces: Piece[]; text: { start: number; length: number } | null } {
	const { before, after, title } = top;
	const start = lengthOf(top.lead);
	const middle = atLeastZero(length - start - lengthOf(top.trail));
	const ends = layOutEnds(top, length);
	if (!title) {
		const fills = before ? layOutFills(before, start, middle) : [];
		return { pieces: [...fills, ...ends], text: null };
	}

	const { anchor, lean, capBefore, capAfter, plate } = title;
	const caps = lengthOf(capBefore) + lengthOf(capAfter);
	// A title that does not fit is cut short.
	const width = Math.min(titleWidth, atLeastZero(middle - caps));
	const free = atLeastZero(middle - caps - width);
	// The stretch before the title is never shorter than nothing, nor longer
	// than all the free space, however far the title leans.
	const freeBefore =
		anchor === "start"
			? 0
			: Math.min(free, atLeastZero(Math.floor((free + lean) / 2)));
	const groupStart = start + freeBefore;
	const textStart = groupStart + lengthOf(capBefore);
	const textEnd = textStart + width;
	const groupEnd = textEnd + lengthOf(capAfter);

	const pieces: Piece[] = [
		...(before ? layOutFills(before, start, freeBefore) : []),
		...(after ? layOutFills(after, groupEnd, free - freeBefore) : []),
		{ art: plate, start: textStart, length: width },
	];
	if (capBefore)
		pieces.push({
			art: capBefore,
			start: groupStart,
			length: capBefore.length,
		});
	if (capAfter)
		pieces.push({ art: capAfter, start: textEnd, length: capAfter.length });
	return {
		pieces: [...pieces, ...ends],
		text: { start: textStart, length: width },
	};
}

/** Draws the pieces of a side whose strip starts at `x`, `y`. */
function drawPieces(
	frame: Image,
	pieces: Piece[],
	vertical: boolean,
	x: number,
	y: number,
): void {
	const pasteAt = (image: Image, at: number) =>
		paste(frame, image, vertical ? x : x + at, vertical ? y + at : y);
	for (const { art, start, length } of pieces) {
		if (!("mode" in art)) {
			pasteAt(art.image, start);
			continue;
		}
		const { image, mode, period } = art;
		for (let at = 0; at < length; at++) {
			const step = SOURCE[mode](at, period, length);
			const line: Rect = vertical
				? { x: 0, y: step, w: image.width, h: 1 }
				: { x: step, y: 0, w: 1, h: image.height };
			pasteAt(crop(image, line), start + at);
		}
	}
}

/**
 * Draws a frame's model in memory by the rules its CSS follows, at any size.
 * The content area and the title's text are left clear, and no control box is
 * pressed. A collapsed window's content height is 0.
 */
export function drawFrameState(
	state: FrameState,
	contentWidth: number,
	contentHeight: number,
	titleWidth: number,
): Image {
	const { insets, titleRect } = state;
	const fullWidth = insets.left + contentWidth + insets.right;
	const belowContent = insets.top + contentHeight;
	const frame = createImage(fullWidth, belowContent + insets.bottom);

	const top = layOutTop(state.top, fullWidth, titleWidth);
	drawPieces(frame, top.pieces, false, 0, 0);
	if (top.text)
		paste(
			frame,
			createImage(top.text.length, titleRect.h),
			top.text.start,
			titleRect.y,
		);

	if (state.left)
		drawPieces(
			frame,
			layOutSide(state.left, contentHeight),
			true,
			0,
			insets.top,
		);
	if (state.right)
		drawPieces(
			frame,
			layOutSide(state.right, contentHeight),
			true,
			insets.left + contentWidth,
			insets.top,
		);
	if (state.bottom)
		drawPieces(
			frame,
			layOutSide(state.bottom, fullWidth),
			false,
			0,
			belowContent,
		);
	return frame;
}
