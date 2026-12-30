import { readFileSync } from "node:fs";
import * as scriptoscope from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { drawStrip, stripFromArt } from "../models/strip.ts";
import type { Converted } from "../parts.ts";
import {
	createImage,
	crop,
	dataUri,
	differingPixels,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertScrollBars, SCROLL_BAR_ROWS } from "./scrollBars.ts";

// Scriptoscope as it is, with its calls on record.
vi.mock("@khawkins98/scriptoscope", { spy: true });

const scope = scopeOf("kaleidoscope-test");
/** What every selector holds: the bars of a utility window stay Platinum's. */
const OUTSIDE = ":not(.classicyWindowUtility *)";
const HORIZONTAL = `.classicyScrollBarHorizontal${OUTSIDE}`;
const VERTICAL = `.classicyScrollBarVertical${OUTSIDE}`;
const START = '[data-classicy-part="scroll-arrow-start"]';
const TRACK = '[data-classicy-part="scroll-track"]';
const END = '[data-classicy-part="scroll-arrow-end"]';
const THUMB = '[data-classicy-part="scroll-thumb"]';

let source: SchemeSource;
let converted: Converted;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
	converted = await convertScrollBars(source, scope, new ArtStore());
});
afterAll(() => source.dispose());

const artOf = (id: number): Image => {
	const found = source.element(id);
	if (!found) throw new Error(`the scheme has no element ${id}`);
	return found.image;
};
const urlOf = (image: Image) => `url("${dataUri(image)}")`;
const pieceOf = (id: number, rect: Rect) => urlOf(crop(artOf(id), rect));

/** The first and the last 16 by 16 pixels of a strip, and the pixel between. */
const FIRST = { x: 0, y: 0, w: 16, h: 16 };
const LAST_ACROSS = { x: 17, y: 0, w: 16, h: 16 };
const LAST_DOWN = { x: 0, y: 17, w: 16, h: 16 };
const MIDDLE_ACROSS = { x: 16, y: 0, w: 1, h: 16 };
const MIDDLE_DOWN = { x: 0, y: 16, w: 16, h: 1 };

const rulesOf = (css: string) =>
	[...css.matchAll(/^(.+?) \{ (.*) \}$/gm)].map(([, selector, body]) => ({
		selector,
		body,
	}));

/** The declarations of the one rule with this selector. */
const bodyOf = (selector: string, { rules }: Converted = converted) => {
	const found = rulesOf(rules.scheme).filter(
		(each) => each.selector === `${scope} ${selector}`,
	);
	expect(found, selector).toHaveLength(1);
	return found[0].body;
};

const sprite = (url: string) =>
	`background: ${url} no-repeat; background-origin: border-box; image-rendering: pixelated`;

/** The source with another picture for one element; `owned` stays as it is. */
const withArt = (
	id: number,
	change: (image: Image) => Image,
): SchemeSource => ({
	...source,
	element(wanted) {
		const found = source.element(wanted);
		return found && wanted === id
			? { ...found, image: change(found.image) }
			: found;
	},
});

/** The types `cicn` and `ppat`: a color icon and a pattern. */
const CICN = 0x6369636e;
const PPAT = 0x70706174;
/** The types `ics8` and `ics#`: a 16-pixel icon in 8 bits, and its mask. */
const ICS8 = 0x69637338;
const ICS_MASK = 0x69637323;
const ICS4 = 0x69637334;

/** One resource of a fork, and where the fork has its record and its data. */
interface Resource {
	type: number;
	id: number;
	recordAt: number;
	dataAt: number;
}

type Change = (view: DataView, resource: Resource) => void;

/** A copy of the scheme's fork, changed at each of its resources. */
function changedFork(...changes: Change[]): Uint8Array {
	const fork = source.fork.slice();
	const view = new DataView(fork.buffer);
	const map = view.getUint32(4);
	const types = map + view.getUint16(map + 24);
	for (let i = 0; i <= view.getUint16(types); i++) {
		const typeAt = types + 2 + 8 * i;
		const type = view.getUint32(typeAt);
		const list = types + view.getUint16(typeAt + 6);
		for (let each = 0; each <= view.getUint16(typeAt + 4); each++) {
			const recordAt = list + 12 * each;
			const data = view.getUint32(recordAt + 4) & 0xffffff;
			const id = view.getInt16(recordAt);
			const dataAt = view.getUint32(0) + data + 4;
			for (const change of changes)
				change(view, { type, id, recordAt, dataAt });
		}
	}
	return fork;
}

/** Leaves only the first `length` columns of some pictures. */
const shortened =
	(ids: number[], length: number): Change =>
	(view, { type, id, dataAt }) => {
		if (type !== CICN || !ids.includes(id)) return;
		// The bounds of its pixels, its mask and its bitmap.
		for (const bounds of [6, 56, 70])
			view.setInt16(
				dataAt + bounds + 6,
				view.getInt16(dataAt + bounds + 2) + length,
			);
	};

/** Gives other elements the picture of one. */
function sharing(id: number, others: number[]): Change {
	let shared = 0;
	changedFork((view, resource) => {
		if (resource.type === CICN && resource.id === id)
			shared = view.getUint32(resource.recordAt + 4);
	});
	return (view, { type, id: each, recordAt }) => {
		if (type === CICN && others.includes(each))
			view.setUint32(recordAt + 4, shared);
	};
}

/** Gives the resources of a type another id each. */
const renumbered =
	(type: number, ids: Record<number, number>): Change =>
	(view, resource) => {
		if (resource.type === type && resource.id in ids)
			view.setInt16(resource.recordAt, ids[resource.id]);
	};

/** Makes lines of a picture clear, columns along `x` and rows along `y`. */
const cleared =
	(wanted: number, axis: "x" | "y", lines: number[]): Change =>
	(view, { type, id, dataAt }) => {
		if (type !== CICN || id !== wanted) return;
		// The mask follows the icon's record, a bit for each pixel.
		const rowBytes = view.getUint16(dataAt + 54);
		for (const line of lines)
			for (let across = 0; across < 16; across++) {
				const [x, y] = axis === "x" ? [line, across] : [across, line];
				const at = dataAt + 82 + y * rowBytes + (x >> 3);
				view.setUint8(at, view.getUint8(at) & ~(0x80 >> (x & 7)));
			}
	};

/** What a changed fork's bars are converted to. Scriptoscope reads it too. */
async function convertFork(
	...changes: Change[]
): Promise<{ bars: Converted; artOf: typeof artOf }> {
	const changed = await readScheme(changedFork(...changes));
	try {
		return {
			bars: await convertScrollBars(changed, scope, new ArtStore()),

			artOf: (id) => changed.element(id)?.image as Image,
		};
	} finally {
		changed.dispose();
	}
}

/** The scheme's pattern with this id. */
function patternOf(id: number): Image {
	const { manifest } = source.loaded;
	const found = Object.values(manifest.patterns ?? {}).find(
		({ sourcePpatId }) => sourcePpatId === id,
	);
	const image = found && source.asset(found.asset);
	if (!image) throw new Error(`the scheme has no pattern ${id}`);
	return image;
}

/** Some columns of a picture that is 16 pixels high, one after the other. */
function columnsOf(image: Image, ...from: number[]): Image {
	const columns = createImage(from.length, 16);
	for (const [at, x] of from.entries())
		paste(columns, crop(image, { x, y: 0, w: 1, h: 16 }), at, 0);
	return columns;
}
const run = (from: number, to: number) =>
	Array.from({ length: to - from }, (_, i) => from + i);

const exact = (part: string, checkedSizes: string[]) => ({
	part,
	status: "exact",
	differingPixels: 0,
	checkedSizes,
});
const ACROSS = exact("scroll-bar.horizontal", ["120x16", "201x16"]);
const DOWN = exact("scroll-bar.vertical", ["16x120", "16x201"]);

/** An element with one pixel changed. */
const withDot = (id: number) =>
	withArt(id, (image) => {
		const dot = createImage(1, 1);
		dot.data.set([1, 2, 3, 255]);
		paste(image, dot, 8, 8);
		return image;
	}).element(id);

const reportsOf = async (changed: SchemeSource) =>
	(await convertScrollBars(changed, scope, new ArtStore())).reports;

describe("convertScrollBars", () => {
	it("converts both bars exactly", () => {
		expect(
			converted.reports.filter(({ status }) => status !== "unused"),
		).toEqual([
			{
				part: "scroll-bar.horizontal",
				status: "exact",
				differingPixels: 0,
				checkedSizes: ["120x16", "201x16"],
			},
			{
				part: "scroll-bar.vertical",
				status: "exact",
				differingPixels: 0,
				checkedSizes: ["16x120", "16x201"],
			},
		]);
	});

	it("checks each state at both lengths, and the thumb at three places", async () => {
		const compose = vi.mocked(scriptoscope.composeScrollbar);
		compose.mockClear();
		await convertScrollBars(source, scope, new ArtStore());
		expect(compose.mock.calls.map(([, options]) => options)).toEqual(
			(["horizontal", "vertical"] as const).flatMap((orientation) =>
				[120, 201].flatMap((length) =>
					[
						{ state: "disabled" },
						{ state: "inactive" },
						{ state: "normal", value: 0 },
						{ state: "normal", value: 0.5 },
						{ state: "normal", value: 1 },
						{ state: "pressed", pressedPart: "up", value: 0.5 },
						{ state: "pressed", pressedPart: "down", value: 0.5 },
						{ state: "pressed", pressedPart: "thumb", value: 0.5 },
					].map((options) => ({ orientation, length, ...options })),
				),
			),
		);
	});

	// One pixel of one form is changed, and Scriptoscope still draws the
	// scheme's own: it differs once in each composition that shows it, at the
	// two lengths.
	it.each([
		["the left arrow", -8286, 8, "normal at three values, down, thumb", 10],
		["the right arrow", -8286, 25, "normal at three values, up, thumb", 10],
		["the pressed left arrow", -8285, 8, "up", 2],
		["the pressed right arrow", -8285, 25, "down", 2],
		["the thumb", -10206, 11, "normal at three values, up, down", 10],
		["the pressed thumb", -10205, 11, "thumb", 2],
		["the bar with nothing to scroll", -8287, 8, "disabled", 2],
		["the inactive bar", -8288, 8, "inactive", 2],
	])("checks %s", async (_, id, x, _compositions, count) => {
		const changed = withArt(id, (image) => {
			const dot = createImage(1, 1);
			dot.data.set([1, 2, 3, 255]);
			paste(image, dot, x, 8);
			return image;
		});
		const reports = await reportsOf(changed);
		expect(reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "approximate",
			differingPixels: count,
			checkedSizes: ["120x16", "201x16"],
		});
		expect(
			reports.find(({ part }) => part === "scroll-bar.vertical")?.status,
		).toBe("exact");
	});

	it("says when the track shows through a thumb with clear pixels", async () => {
		const reason =
			"the track shows through the clear pixels of the thumb, where Scriptoscope draws nothing";
		const { bars } = await convertFork(cleared(-10206, "x", [10, 11]));
		expect(bars.reports[0]).toEqual({
			...ACROSS,
			status: "approximate",
			// Two columns of 16 pixels, in the five states that show this thumb.
			differingPixels: 2 * 16 * 5 * 2,
			reason,
		});
		expect(bars.reports).toContainEqual(DOWN);

		// Not where something else differs as well.
		const holed = await readScheme(changedFork(cleared(-10206, "x", [10, 11])));
		try {
			const dotted = await reportsOf({
				...holed,
				element: (id) => (id === -8287 ? withDot(-8287) : holed.element(id)),
			});
			expect(dotted[0]).toMatchObject({
				status: "approximate",
				differingPixels: 2 * 16 * 5 * 2 + 2,
			});
			expect(dotted[0]).not.toHaveProperty("reason");
		} finally {
			holed.dispose();
		}
	});

	it("says when the track shows through its clear ends beside the thumb", async () => {
		// Column 40 is clear, in the track's end before the thumb.
		const { bars } = await convertFork(
			sharing(-8282, [-8286]),
			sharing(-8281, [-8285]),
			cleared(-8282, "x", [40]),
			renumbered(PPAT, { [-10080]: -8286 }),
		);
		expect(bars.reports[0]).toMatchObject({
			status: "approximate",
			reason:
				"the track shows through the clear pixels of its ends beside the thumb, where Scriptoscope draws no track",
		});
	});

	it("sets the bar's thickness through the theme", () => {
		expect(converted.measurements).toEqual({ window: { scrollbarSize: 16 } });
	});

	it("puts one arrow at each end", () => {
		expect(bodyOf(`${HORIZONTAL} ${START}`)).toBe(
			`order: 10; ${sprite(pieceOf(-8286, FIRST))}`,
		);
		expect(bodyOf(`${HORIZONTAL} ${END}`)).toBe(
			sprite(pieceOf(-8286, LAST_ACROSS)),
		);
		expect(bodyOf(`${HORIZONTAL} ${START}.pressed`)).toBe(
			sprite(pieceOf(-8285, FIRST)),
		);
		expect(bodyOf(`${HORIZONTAL} ${END}.pressed`)).toBe(
			sprite(pieceOf(-8285, LAST_ACROSS)),
		);
		expect(bodyOf(`${VERTICAL} ${START}`)).toBe(
			`order: 10; ${sprite(pieceOf(-8278, FIRST))}`,
		);
		expect(bodyOf(`${VERTICAL} ${END}`)).toBe(
			sprite(pieceOf(-8278, LAST_DOWN)),
		);
		expect(bodyOf(`${VERTICAL} ${START}.pressed`)).toBe(
			sprite(pieceOf(-8277, FIRST)),
		);
		expect(bodyOf(`${VERTICAL} ${END}.pressed`)).toBe(
			sprite(pieceOf(-8277, LAST_DOWN)),
		);
	});

	it("stretches the line at the middle of the track's art", async () => {
		const BOX = "background-origin: border-box; image-rendering: pixelated";
		// All that is between the fixture's arrows is one line.
		expect(bodyOf(`${HORIZONTAL} ${TRACK}`)).toBe(
			`background: ${pieceOf(-8286, MIDDLE_ACROSS)} 0 0 / 100% 16px no-repeat; ${BOX}`,
		);
		expect(bodyOf(`${VERTICAL} ${TRACK}`)).toBe(
			`background: ${pieceOf(-8278, MIDDLE_DOWN)} 0 0 / 16px 100% no-repeat; ${BOX}`,
		);

		// Every column is another color. An arrow's cell has 15 of them, and the
		// track's art is columns 15 to 20: three for each end of the track, the
		// first of the second half for all that is between them.
		const art = createImage(36, 16);
		for (let i = 0; i < 36 * 16; i++)
			art.data.set([(i % 36) * 7, 0, 0, 255], i * 4);
		const bars = await convertScrollBars(
			withArt(-8286, () => art),
			scope,
			new ArtStore(),
		);
		const urlOfColumns = (...from: number[]) => urlOf(columnsOf(art, ...from));
		expect(bodyOf(`${HORIZONTAL} ${START}`, bars)).toBe(
			`order: 10; ${sprite(urlOfColumns(...run(0, 16)))}`,
		);
		expect(bodyOf(`${HORIZONTAL} ${TRACK}`, bars)).toBe(
			`background: ${urlOfColumns(16, 17)} 0 0 no-repeat, ${urlOfColumns(19)} 100% 0 no-repeat, ${urlOfColumns(18)} 2px 0 / calc(100% - 3px) 16px no-repeat; ${BOX}`,
		);
		expect(bodyOf(`${HORIZONTAL} ${END}`, bars)).toBe(
			sprite(urlOfColumns(...run(20, 36))),
		);
	});

	// The double-headed bars' art is 63 pixels long. As a single bar's, its inner
	// arrows are at the ends of the track, whose middle is one line.
	it.each([
		["with nothing to scroll", -8283, -8287, -8275, -8279],
		["that is inactive", -8283, -8288, -8275, -8280],
	])("draws the ends of a long track of a bar %s", async (_, wide, asWide, tall, asTall) => {
		const horizontal = await convertFork(sharing(wide, [asWide]));
		expect(horizontal.bars.reports[0]).toEqual(ACROSS);
		const vertical = await convertFork(sharing(tall, [asTall]));
		expect(vertical.artOf(asTall).height).toBe(63);
		expect(
			vertical.bars.reports.find(({ part }) => part === DOWN.part),
		).toEqual(DOWN);
	});

	it("draws the pressed track while a part of the bar is held", async () => {
		const HELD = `${HORIZONTAL}:has(.pressed, .dragging)`;
		// The inactive bar's art as the pressed one's.
		const { bars, artOf: art } = await convertFork(sharing(-8288, [-8285]));
		expect(bars.reports[0]).toEqual(ACROSS);
		const heldLine = urlOf(columnsOf(art(-8285), 16));
		expect(heldLine).not.toBe(pieceOf(-8286, MIDDLE_ACROSS));
		expect(bodyOf(`${HELD} ${TRACK}`, bars)).toContain(
			`${heldLine} 0 0 / 100% 16px no-repeat`,
		);
		// An arrow's cell is 15 pixels long, and the last line of its box is the
		// track's: the arrow that is not held has it from the pressed art.
		const start = columnsOf(art(-8286), ...run(0, 16));
		paste(start, columnsOf(art(-8285), 15), 15, 0);
		expect(bodyOf(`${HELD} ${START}`, bars)).toBe(sprite(urlOf(start)));
		const end = columnsOf(art(-8286), ...run(17, 33));
		paste(end, columnsOf(art(-8285), 17), 0, 0);
		expect(bodyOf(`${HELD} ${END}`, bars)).toBe(sprite(urlOf(end)));
		// The held arrow's rule is as specific, and comes later.
		const selectors = rulesOf(bars.rules.scheme).map(
			({ selector }) => selector,
		);
		for (const arrow of [START, END])
			expect(
				selectors.indexOf(`${scope} ${HORIZONTAL} ${arrow}.pressed`),
			).toBeGreaterThan(selectors.indexOf(`${scope} ${HELD} ${arrow}`));

		// The fixture's own track does not change.
		expect(converted.rules.scheme).not.toContain(":has(");
	});

	/** The rule of the pattern under a part, `clip` the part of the bar it has. */
	const groundOf = (pattern: Image, clip: string) =>
		`content: ""; position: absolute; inset: 0; z-index: -1; clip-path: inset(${clip}); background: ${urlOf(pattern)}; image-rendering: pixelated`;
	const HELD_STATES = ":has(.pressed, .dragging)";
	/** Where each part of a bar is on it: an arrow has 15 pixels. */
	const CLIPS = {
		x: {
			start: "0 calc(100% - 15px) 0 0",
			track: "0 15px 0 15px",
			end: "0 0 0 calc(100% - 15px)",
		},
		y: {
			start: "0 0 calc(100% - 15px) 0",
			track: "15px 0 15px 0",
			end: "calc(100% - 15px) 0 0 0",
		},
	};
	const TWO_BARS = [
		["horizontal", "x", HORIZONTAL, [-8286, -8285], ACROSS],
		["vertical", "y", VERTICAL, [-8278, -8277], DOWN],
	] as const;

	// The bar's track is clear, in the art of the bar at rest and of the held one.
	it.each(
		TWO_BARS,
	)("shows the scheme's pattern through the clear pixels of a %s bar", async (_, axis, bar, [
		normal,
		pressed,
	], report) => {
		const { bars } = await convertFork(
			cleared(normal, axis, [15, 16, 17]),
			cleared(pressed, axis, [15, 16, 17]),
			renumbered(PPAT, { [-10080]: normal, [-10079]: pressed }),
		);
		expect(bars.reports).toContainEqual(report);
		const ground = (id: number) => groundOf(patternOf(id), CLIPS[axis].track);
		expect(ground(-10079)).not.toBe(ground(-10080));
		// It starts at the bar's own corner, not at the track's.
		expect(bodyOf(bar, bars)).toBe("isolation: isolate");
		expect(bodyOf(`${bar} ${TRACK}::before`, bars)).toBe(ground(-10080));
		expect(bodyOf(`${bar}${HELD_STATES} ${TRACK}::before`, bars)).toBe(
			ground(-10079),
		);
		for (const state of ["fits", "inactive"])
			expect(
				bodyOf(`.classicyScrollBar.${state}${bar} ${TRACK}::before`, bars),
			).toBe("content: none");
		const drawn = bars.models
			.find(({ part }) => part === report.part)
			?.draw(
				"normal",
				...((axis === "x" ? [120, 16] : [16, 120]) as [number, number]),
			);
		const box =
			axis === "x"
				? { x: 48, y: 0, w: 16, h: 16 }
				: { x: 0, y: 48, w: 16, h: 16 };
		expect(drawn && differingPixels(crop(drawn, box), patternOf(-10080))).toBe(
			0,
		);
	});

	// A line of each arrow is clear, at rest and held.
	it.each(
		TWO_BARS,
	)("keeps the pattern of an arrow of a %s bar while another part is held", async (_, axis, bar, [
		normal,
		pressed,
	], report) => {
		const lines = [8, 16, 25];
		const clear = [cleared(normal, axis, lines), cleared(pressed, axis, lines)];
		const convertWith = async (ids: Record<number, number>) => {
			const { bars } = await convertFork(...clear, renumbered(PPAT, ids));
			expect(bars.reports).toContainEqual(report);
			return (selector: string) => bodyOf(selector, bars);
		};
		const [rest, held] = [patternOf(-10080), patternOf(-10079)];
		const heldBar = `${bar}${HELD_STATES}`;
		const clips = CLIPS[axis];

		const both = await convertWith({ [-10080]: normal, [-10079]: pressed });
		for (const [part, clip] of [
			[START, clips.start],
			[END, clips.end],
		]) {
			expect(both(`${bar} ${part}::before`)).toBe(groundOf(rest, clip));
			expect(both(`${bar} ${part}.pressed::before`)).toBe(groundOf(held, clip));
		}
		expect(both(`${heldBar} ${TRACK}::before`)).toBe(
			groundOf(held, clips.track),
		);

		// The bar at rest alone has a pattern: the held parts have none.
		const atRest = await convertWith({ [-10080]: normal });
		expect(atRest(`${bar} ${END}::before`)).toBe(groundOf(rest, clips.end));
		expect(atRest(`${bar} ${END}.pressed::before`)).toBe("content: none");
		expect(atRest(`${heldBar} ${TRACK}::before`)).toBe("content: none");

		// The held bar alone: an arrow that is not held has the held one's then.
		const whileHeld = await convertWith({ [-10079]: pressed });
		expect(whileHeld(`${bar} ${END}::before`)).toBe("content: none");
		expect(whileHeld(`${heldBar} ${END}::before`)).toBe(
			groundOf(held, clips.end),
		);
	});

	it.each(
		TWO_BARS,
	)("draws the colors under the mask of a %s bar's arrow without a pattern", async (_, axis, bar, [
		normal,
	], report) => {
		const { bars } = await convertFork(cleared(normal, axis, [8, 25]));
		expect(bars.reports).toContainEqual(report);
		expect(bodyOf(`${bar} ${START}`, bars)).toBe(
			`order: 10; ${sprite(pieceOf(normal, FIRST))}`,
		);
		expect(bars.rules.scheme).not.toContain("::before");
	});

	it("draws no pattern under an art without clear pixels", async () => {
		const { bars } = await convertFork(renumbered(PPAT, { [-10080]: -8286 }));
		expect(bars.reports[0]).toEqual(ACROSS);
		expect(bars.rules).toEqual(converted.rules);
	});

	// The long art again, as the single bar's at rest and held. The track before
	// the thumb and the track after it each have two ends.
	it.each([
		["horizontal", "x", HORIZONTAL, [-8282, -8281], [-8286, -8285], ACROSS],
		["vertical", "y", VERTICAL, [-8274, -8273], [-8278, -8277], DOWN],
	] as const)("draws the track's ends beside the thumb of a %s bar", async (_, axis, bar, [
		wide,
		wideHeld,
	], [normal, pressed], report) => {
		const { bars, artOf: art } = await convertFork(
			sharing(wide, [normal]),
			sharing(wideHeld, [pressed]),
		);
		expect(bars.reports).toContainEqual(report);

		// Columns 15 to 47 are the track's, 31 the line that is stretched. The
		// thumb covers the last column of the track before it and the first one of
		// the track after it. Columns 30 and 32 look like the line.
		const cut = (id: number, from: number, to: number) =>
			crop(
				art(id),
				axis === "x"
					? { x: from, y: 0, w: to - from, h: 16 }
					: { x: 0, y: from, w: 16, h: to - from },
			);
		const side = (image: Image, away: string) =>
			`content: ""; position: absolute; ${
				axis === "x"
					? `width: min(${image.width}px, ${room[away]}); top: 0; height: 100%`
					: `height: min(${image.height}px, ${room[away]}); left: 0; width: 100%`
			}; ${sprite(urlOf(image))}; ${away}: 100%; background-position: ${place[away]}; pointer-events: none`;
		// An end is cut at the arrow it does not fit before: the thumb is 23
		// pixels long, the arrow after it 16.
		const lead = "var(--classicy-scroll-thumb-offset) - 16px";
		const trail = `${axis === "x" ? "100cqw" : "100cqh"} - var(--classicy-scroll-thumb-offset) - 39px`;
		const room: Record<string, string> = {
			right: lead,
			bottom: lead,
			left: trail,
			top: trail,
		};
		const place: Record<string, string> = {
			right: "100% 0",
			bottom: "0 100%",
			left: "0 0",
			top: "0 0",
		};
		const [before, after] =
			axis === "x" ? ["right", "left"] : ["bottom", "top"];
		expect(bodyOf(`${bar} ${THUMB}::before`, bars)).toBe(
			side(cut(normal, 33, 47), before),
		);
		expect(bodyOf(`${bar} ${THUMB}::after`, bars)).toBe(
			side(cut(normal, 16, 30), after),
		);
		expect(bodyOf(`${bar} ${THUMB}`, bars)).toContain("; border-width: 0");
		// The bar is the container whose length the end after the thumb is cut at.
		expect(bodyOf(bar, bars)).toBe(
			axis === "x"
				? "container-type: inline-size; contain-intrinsic-width: 32px"
				: "container-type: size; contain-intrinsic-height: 32px",
		);

		// The model has them where the page does, and none of them on an arrow.
		const size: [number, number] = axis === "x" ? [120, 16] : [16, 120];
		const drawn = bars.models
			.find(({ part }) => part === report.part)
			?.draw("normal", ...size) as Image;
		const at = (from: number, to: number) =>
			crop(
				drawn,
				axis === "x"
					? { x: from, y: 0, w: to - from, h: 16 }
					: { x: 0, y: from, w: 16, h: to - from },
			);
		expect(differingPixels(at(0, 16), cut(normal, 0, 16))).toBe(0);
		expect(differingPixels(at(39, 54), cut(normal, 16, 31))).toBe(0);
	});

	// An art of 16 by 16 pixels is the track alone. The arrows are icons, of
	// which the fixture has one to give another id: the others stay blank.
	it.each([
		["horizontal", "left", -10202, "", START, 0],
		["horizontal", "right", -10201, "", END, 0],
		["horizontal", "pressed left", -10198, ".pressed", START, 0],
		["horizontal", "pressed right", -10197, ".pressed", END, 0],
		["horizontal", "dimmed left", -10206, "fits", START, 0],
		["horizontal", "dimmed right", -10205, "fits", END, 0],
		["vertical", "up", -10204, "", START, 8],
		["vertical", "down", -10203, "", END, 8],
		["vertical", "pressed up", -10200, ".pressed", START, 8],
		["vertical", "pressed down", -10199, ".pressed", END, 8],
		["vertical", "dimmed up", -10208, "fits", START, 8],
		["vertical", "dimmed down", -10207, "fits", END, 8],
	] as const)("draws a %s bar's %s arrow from an icon", async (orientation, _, id, state, arrow, down) => {
		const [axis, bar, report] =
			orientation === "horizontal"
				? (["x", HORIZONTAL, ACROSS] as const)
				: (["y", VERTICAL, DOWN] as const);
		const [inactive, fits, normal, pressed] = [-8288, -8287, -8286, -8285].map(
			(each) => each + down,
		);
		const { bars, artOf: art } = await convertFork(
			// The grow boxes' art, which has this size.
			sharing(-14333, [inactive, fits, normal]),
			sharing(-14334, [pressed]),
			renumbered(ICS8, { [-16455]: id }),
			renumbered(ICS_MASK, { [-16455]: id }),
		);
		expect([art(normal).width, art(normal).height]).toEqual([16, 16]);
		expect(bars.reports).toContainEqual(report);

		// The line of the box that is the track's lies over the icon.
		const box = source.asset("icons/ics8-n16455.png") as Image;
		const track = art(
			state === "fits" ? fits : state === "" ? normal : pressed,
		);
		const line = arrow === START ? 0 : 15;
		const lineOf = (at: number) =>
			axis === "x"
				? { x: at, y: 0, w: 1, h: 16 }
				: { x: 0, y: at, w: 16, h: 1 };
		paste(
			box,
			crop(track, lineOf(line)),
			...((axis === "x" ? [15 - line, 0] : [0, 15 - line]) as [number, number]),
		);
		const selector =
			state === "fits"
				? `.classicyScrollBar.fits${bar} ${arrow}`
				: `${bar} ${arrow}${state}`;
		expect(bodyOf(selector, bars)).toBe(
			`${selector === `${bar} ${START}` ? "order: 10; " : ""}${sprite(urlOf(box))}`,
		);
	});

	it("draws an icon without 256 colors in black and white, and none without a mask", async () => {
		const convertWith = async (...types: number[]) => {
			const { bars } = await convertFork(
				sharing(-14333, [-8288, -8287, -8286]),
				sharing(-14334, [-8285]),
				...types.map((type) => renumbered(type, { [-16455]: -10202 })),
			);
			expect(bars.reports).toContainEqual(ACROSS);
			return bodyOf(`${HORIZONTAL} ${START}`, bars);
		};
		const plain = await convertWith(ICS_MASK);
		// The scheme's icon in 16 colors is not used.
		expect(await convertWith(ICS_MASK, ICS4)).toBe(plain);
		expect(plain).not.toBe(await convertWith(ICS_MASK, ICS8));
		expect(plain).not.toBe(await convertWith());
		expect(await convertWith(ICS8)).toBe(await convertWith());
	});

	it("draws no pattern under an icon", async () => {
		const { bars } = await convertFork(
			sharing(-14333, [-8288, -8287, -8286]),
			sharing(-14334, [-8285]),
			cleared(-14333, "x", [7, 8]),
			renumbered(ICS8, { [-16455]: -10202 }),
			renumbered(ICS_MASK, { [-16455]: -10202 }),
			renumbered(PPAT, { [-10080]: -8286 }),
		);
		expect(bars.reports[0]).toEqual(ACROSS);
		expect(bodyOf(`${HORIZONTAL} ${TRACK}::before`, bars)).toBe(
			groundOf(patternOf(-10080), CLIPS.x.track),
		);
	});

	// The ends of so short an art are 15 pixels long, and the core's arrows 16.
	it.each([
		30, 31, 32,
	])("fills the arrows' boxes from an art of %i pixels", async (length) => {
		const { bars, artOf: shortArt } = await convertFork(
			shortened([-8285, -8286, -8287, -8288], length),
		);
		const art = shortArt(-8286);
		expect([art.width, art.height]).toEqual([length, 16]);
		expect(bars.reports[0]).toEqual(ACROSS);
		const start = columnsOf(art, ...run(0, 16));
		const end = columnsOf(art, 15, ...run(length - 15, length));
		expect(bodyOf(`${HORIZONTAL} ${START}`, bars)).toBe(
			`order: 10; ${sprite(urlOf(start))}`,
		);
		expect(bodyOf(`${HORIZONTAL} ${END}`, bars)).toBe(sprite(urlOf(end)));
		// The thumb is where the core rests it, after the arrow's box.
		const whole = createImage(120, 16);
		for (const x of run(16, 104)) paste(whole, columnsOf(art, 15), x, 0);
		paste(whole, start, 0, 0);
		paste(whole, end, 104, 0);
		paste(whole, artOf(-10206), 16, 0);
		const drawn = bars.models[0].draw("normal", 120, 16);
		expect(drawn && differingPixels(drawn, whole)).toBe(0);
	});

	it("fixes the thumb's length", () => {
		expect(bodyOf(`${HORIZONTAL} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-10206)))}; min-width: 23px; max-width: 23px`,
		);
		expect(bodyOf(`${VERTICAL} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-10208)))}; min-height: 23px; max-height: 23px`,
		);
		expect(bodyOf(`${HORIZONTAL} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-10205))),
		);
		expect(bodyOf(`${VERTICAL} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-10207))),
		);
	});

	it("draws a bar with nothing to scroll and an inactive bar", () => {
		for (const [state, across, down] of [
			["fits", -8287, -8279],
			["inactive", -8288, -8280],
		] as const) {
			const horizontal = `.classicyScrollBar.${state}${HORIZONTAL}`;
			const vertical = `.classicyScrollBar.${state}${VERTICAL}`;
			expect(bodyOf(`${horizontal} ${START}`)).toBe(
				sprite(pieceOf(across, FIRST)),
			);
			expect(bodyOf(`${horizontal} ${TRACK}`)).toContain(
				`${pieceOf(across, MIDDLE_ACROSS)} 0 0 / 100% 16px no-repeat`,
			);
			expect(bodyOf(`${horizontal} ${END}`)).toBe(
				sprite(pieceOf(across, LAST_ACROSS)),
			);
			expect(bodyOf(`${vertical} ${START}`)).toBe(sprite(pieceOf(down, FIRST)));
			expect(bodyOf(`${vertical} ${TRACK}`)).toContain(
				`${pieceOf(down, MIDDLE_DOWN)} 0 0 / 16px 100% no-repeat`,
			);
			expect(bodyOf(`${vertical} ${END}`)).toBe(
				sprite(pieceOf(down, LAST_DOWN)),
			);
		}
		for (const bar of [HORIZONTAL, VERTICAL])
			expect(bodyOf(`.classicyScrollBar.inactive${bar} ${THUMB}`)).toBe(
				"visibility: hidden",
			);
		// Of two rules as specific as each other the later one counts: a bar can
		// be in both states, and its window's is the one to show.
		const selectors = rulesOf(converted.rules.scheme).map(
			({ selector }) => selector,
		);
		const at = (state: string, bar: string) =>
			selectors.indexOf(`${scope} .classicyScrollBar.${state}${bar} ${START}`);
		for (const bar of [HORIZONTAL, VERTICAL])
			expect(at("inactive", bar)).toBeGreaterThan(at("fits", bar));
	});

	it("clears what Platinum paints on the parts, and leaves their boxes", () => {
		const reset = rulesOf(converted.rules.reset);
		expect(reset.map(({ selector }) => selector)).toEqual(
			[HORIZONTAL, VERTICAL].map((bar) =>
				[START, TRACK, END, THUMB]
					.map((part) => `${scope} ${bar} ${part}`)
					.join(", "),
			),
		);
		for (const { body } of reset)
			expect(body).toBe(
				"border-color: transparent; border-radius: 0; box-shadow: none; background-color: transparent; background-image: none",
			);
	});

	it("lists the double-headed, the small and the ghost forms as unused", () => {
		const unused = converted.reports.filter(
			({ status }) => status === "unused",
		);
		// The scheme has no inactive art for a double-headed bar.
		const small = Array.from({ length: 22 }, (_, i) => 8270 - i).filter(
			(id) => id !== 8266 && id !== 8258,
		);
		expect(unused.map(({ part }) => part)).toEqual([
			"scroll-bar.horizontal#ghost",
			"scroll-bar.horizontal#doubleFits",
			"scroll-bar.horizontal#double",
			"scroll-bar.horizontal#doublePressed",
			"scroll-bar.vertical#ghost",
			"scroll-bar.vertical#doubleFits",
			"scroll-bar.vertical#double",
			"scroll-bar.vertical#doublePressed",
			...small.map((id) => `scroll-bar.small#small${id}`),
		]);
	});

	it("leaves a utility window's bars alone", () => {
		const { reset, scheme } = converted.rules;
		const selectors = [...rulesOf(reset), ...rulesOf(scheme)].flatMap(
			({ selector }) => selector.split(", "),
		);
		// Four parts to reset in each bar; seven rules, and seven for its states.
		expect(selectors).toHaveLength(36);
		for (const selector of selectors) expect(selector).toContain(OUTSIDE);
	});

	it("draws a pressed bar from the normal art where the scheme has no other", async () => {
		const [report] = await reportsOf(withoutElements(source, [-8285]));
		expect(report).toMatchObject({
			part: "scroll-bar.horizontal",
			status: "approximate",
			reason: "no pressed art; the normal art is used",
		});
		const bare = await convertScrollBars(
			withoutElements(source, [-8287, -8288]),
			scope,
			new ArtStore(),
		);
		expect(bare.reports[0].reason).toBe("no fits art; the normal art is used");
		expect(
			bodyOf(`.classicyScrollBar.inactive${HORIZONTAL} ${START}`, bare),
		).toBe(sprite(pieceOf(-8286, FIRST)));
	});

	it("keeps Platinum's bar where the scheme has no art for one", async () => {
		const NO_ART = "the scheme has no art for it";
		const one = await convertScrollBars(
			withoutElements(source, [-8286]),
			scope,
			new ArtStore(),
		);
		expect(one.reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(one.rules.reset + one.rules.scheme).not.toContain(HORIZONTAL);
		expect(one.models.map(({ part }) => part)).toEqual(["scroll-bar.vertical"]);
		expect(one.measurements).toEqual({ window: { scrollbarSize: 16 } });

		// A track with no thumb would be half a bar.
		const none = await convertScrollBars(
			withoutElements(source, [-8278, -10206]),
			scope,
			new ArtStore(),
		);
		expect(none.reports.filter(({ status }) => status !== "unused")).toEqual(
			["scroll-bar.horizontal", "scroll-bar.vertical"].map((part) => ({
				part,
				status: "not-converted",
				reason: NO_ART,
			})),
		);
		expect(none.rules).toEqual({ reset: "", scheme: "" });
		expect(none.measurements).toEqual({});
	});

	it("goes on with one bar when the other cannot be converted", async () => {
		const broken = withArt(-8286, () => {
			throw new Error("broken");
		});
		const reports = await reportsOf(broken);
		expect(reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(reports).toContainEqual(
			expect.objectContaining({ part: "scroll-bar.vertical", status: "exact" }),
		);
	});

	it("is unchecked where Scriptoscope draws nothing", async () => {
		const [report] = await reportsOf({
			...source,
			owned: null as unknown as SchemeSource["owned"],
		});
		expect(report).toEqual({
			part: "scroll-bar.horizontal",
			status: "unchecked",
			reason: "Scriptoscope has no drawing to check it against",
		});
	});
});

describe("the models of the bars", () => {
	it("draw each state as the page does, with the thumb where it rests", () => {
		expect(converted.models.map(({ part }) => part)).toEqual([
			"scroll-bar.horizontal",
			"scroll-bar.vertical",
		]);
		const [horizontal, vertical] = converted.models;
		expect(horizontal.states).toEqual([
			"normal",
			"pressedUp",
			"pressedDown",
			"thumbPressed",
			"fits",
			"inactive",
		]);
		const expected = drawStrip(stripFromArt(artOf(-8286), "x"), 120);
		paste(expected, artOf(-10206), 16, 0);
		const drawn = horizontal.draw("normal", 120, 16);
		expect(drawn && differingPixels(drawn, expected)).toBe(0);

		// The arrow at the end is held until the thumb is at the track's end.
		const held = drawStrip(stripFromArt(artOf(-8286), "x"), 120);
		paste(held, crop(artOf(-8285), LAST_ACROSS), 104, 0);
		paste(held, artOf(-10206), 81, 0);
		const down = horizontal.draw("pressedDown", 120, 16);
		expect(down && differingPixels(down, held)).toBe(0);

		const fits = vertical.draw("fits", 16, 120);
		expect(
			fits &&
				differingPixels(fits, drawStrip(stripFromArt(artOf(-8279), "y"), 120)),
		).toBe(0);
	});

	it("draw nothing for another state, another thickness or no room", () => {
		const [horizontal, vertical] = converted.models;
		expect(horizontal.draw("pressed", 120, 16)).toBeNull();
		expect(horizontal.draw("normal", 120, 17)).toBeNull();
		expect(vertical.draw("normal", 120, 16)).toBeNull();
		// Two arrows and the thumb take 55 pixels.
		expect(horizontal.draw("normal", 55, 16)).not.toBeNull();
		expect(horizontal.draw("normal", 54, 16)).toBeNull();
		expect(horizontal.draw("fits", 54, 16)).not.toBeNull();
	});
});

it("lists the three rows, and converts them with the other parts", () => {
	expect(SCROLL_BAR_ROWS.map(({ part }) => part)).toEqual([
		"scroll-bar.horizontal",
		"scroll-bar.vertical",
		"scroll-bar.small",
	]);
	const [horizontal, vertical, small] = SCROLL_BAR_ROWS;
	expect(horizontal.unused).toEqual({
		ghost: -8271,
		doubleInactive: -8284,
		doubleFits: -8283,
		double: -8282,
		doublePressed: -8281,
	});
	expect(vertical.unused).toEqual({
		ghost: -8272,
		doubleInactive: -8276,
		doubleFits: -8275,
		double: -8274,
		doublePressed: -8273,
	});
	expect(small.forms).toEqual({});
	expect(Object.keys(small.unused)).toHaveLength(22);
	expect(small.unused.small8270).toBe(-8270);
	expect(small.unused.small8249).toBe(-8249);
	expect(PARTS).toContainEqual({
		rows: SCROLL_BAR_ROWS,
		convert: convertScrollBars,
	});
});
