import { createImage, type Image, paste } from "../pixels.ts";
import { drawFill } from "./fills.ts";
import {
	betweenOf,
	type Fill,
	type FrameState,
	fillLengths,
	type Run,
	roomBefore,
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

/** The fills that share a stretch of a side, and the fixed pieces between. */
function layOutFills(side: Side, start: number, length: number): Piece[] {
	const fixed = betweenOf(side);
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

/** A side's fills in a stretch of the bar, with what lies over their ends. */
const layOutStretch = (side: Side, start: number, length: number): Piece[] => [
	...layOutFills(side, start, length),
	...layOutEnds(side, length).map((end) => ({
		...end,
		start: start + end.start,
	})),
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
	contentWidth: number,
): { pieces: Piece[]; text: { start: number; length: number } | null } {
	const { before, after, title } = top;
	const start = lengthOf(top.lead);
	const middle = atLeastZero(length - start - lengthOf(top.trail));
	const ends = layOutEnds(top, length);
	if (!title) {
		const fills = before ? layOutStretch(before, start, middle) : [];
		return { pieces: [...fills, ...ends], text: null };
	}

	const { anchor, lean, capBefore, capAfter, plate } = title;
	const caps = lengthOf(capBefore) + lengthOf(capAfter);
	const [fixedBefore, fixedAfter] = [betweenOf(before), betweenOf(after)];
	// A title that does not fit is cut short, and leaves the fixed pieces that
	// are between the fills beside it.
	const width = Math.min(
		titleWidth,
		atLeastZero(middle - caps - fixedBefore - fixedAfter),
	);
	const free = atLeastZero(middle - caps - width);
	// However far the title leans, each stretch beside it has room for its
	// fixed pieces.
	const freeBefore =
		anchor === "start"
			? 0
			: Math.min(
					atLeastZero(free - fixedAfter),
					Math.max(fixedBefore, roomBefore(free, lean, contentWidth)),
				);
	const groupStart = start + freeBefore;
	const textStart = groupStart + lengthOf(capBefore);
	const textEnd = textStart + width;
	const groupEnd = textEnd + lengthOf(capAfter);

	const pieces: Piece[] = [
		...(before ? layOutStretch(before, start, freeBefore) : []),
		...(after ? layOutStretch(after, groupEnd, free - freeBefore) : []),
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
	for (const { art, start, length } of pieces) {
		const { image } = art;
		const drawn =
			"mode" in art
				? drawFill(
						art,
						length,
						vertical ? image.width : image.height,
						vertical ? "y" : "x",
					)
				: image;
		paste(frame, drawn, vertical ? x : x + start, vertical ? y + start : y);
	}
}

/**
 * Draws a frame's model in memory by the rules its CSS follows, at any size.
 * The content area and the title's text are left clear, and no control box is
 * pressed. A collapsed window's content height is 0, or its content width where
 * it is that which it gives up: its left and right sides alone are then drawn,
 * over the whole height.
 */
export function drawFrameState(
	state: FrameState,
	contentWidth: number,
	contentHeight: number,
	titleWidth: number,
): Image {
	const { insets, titleRect, fixed } = state;
	const fullWidth = insets.left + contentWidth + insets.right;
	const belowContent = insets.top + contentHeight;
	const frame = createImage(fullWidth, belowContent + insets.bottom);
	if (fixed) {
		paste(frame, fixed.image, fixed.at.x, fixed.at.y);
		const text = createImage(titleRect.w, titleRect.h);
		paste(frame, text, titleRect.x, titleRect.y);
		return frame;
	}
	const drawUpright = (y: number, length: number) => {
		if (state.left)
			drawPieces(frame, layOutSide(state.left, length), true, 0, y);
		if (state.right)
			drawPieces(
				frame,
				layOutSide(state.right, length),
				true,
				insets.left + contentWidth,
				y,
			);
	};
	if (contentWidth === 0) {
		drawUpright(0, frame.height);
		return frame;
	}

	const top = layOutTop(state.top, fullWidth, titleWidth, contentWidth);
	drawPieces(frame, top.pieces, false, 0, 0);
	if (top.text)
		paste(
			frame,
			createImage(top.text.length, titleRect.h),
			top.text.start,
			titleRect.y,
		);

	drawUpright(insets.top, contentHeight);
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
