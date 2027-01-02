import { readFileSync } from "node:fs";
import * as scriptoscope from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { layOver } from "../models/fills.ts";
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
/** Takes away Platinum's paint, and the thumb's grip, which is a picture. */
const CLEARED =
	"border-color: transparent; border-radius: 0; box-shadow: none; background-color: transparent; background-image: none";
/** What every selector of a normal bar holds: the small ones have their own. */
const OUTSIDE = ":not(.classicyScrollAreaSmall *)";
/** The same for a scheme without small forms: those bars stay Platinum's. */
const OUTSIDE_UTILITY = ":not(.classicyWindowUtility *)";
const HORIZONTAL = `.classicyScrollBarHorizontal${OUTSIDE}`;
const VERTICAL = `.classicyScrollBarVertical${OUTSIDE}`;
const START = '[data-classicy-part="scroll-arrow-start"]';
const TRACK = '[data-classicy-part="scroll-track"]';
const END = '[data-classicy-part="scroll-arrow-end"]';
const THUMB = '[data-classicy-part="scroll-thumb"]';
const START_TWIN = '[data-classicy-part="scroll-arrow-start-twin"]';
const END_TWIN = '[data-classicy-part="scroll-arrow-end-twin"]';
const SMALL = ".classicyScrollAreaSmall";
/** On the desktop's root, which the scope names too. */
const DOUBLE = ".classicyDesktopDoubleArrows";

const range = (from: number, to: number) =>
	Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** The small forms, single and double-headed, but the ghosts. */
const SMALL_FORMS = [...range(-8270, -8255), ...range(-8252, -8249)];
const DOUBLE_FORMS = [
	...range(-8284, -8281),
	...range(-8276, -8273),
	...range(-8266, -8263),
	...range(-8258, -8255),
];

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

/**
 * The declarations of the one rule with this selector: one that starts with
 * `DOUBLE` is the root's own.
 */
const bodyOf = (selector: string, { rules }: Converted = converted) => {
	const scoped = `${scope}${selector.startsWith(DOUBLE) ? "" : " "}${selector}`;
	const found = rulesOf(rules.scheme).filter(
		(each) => each.selector === scoped,
	);
	expect(found, selector).toHaveLength(1);
	return found[0].body;
};

const sprite = (url: string) =>
	`background: ${url} no-repeat; background-origin: border-box; image-rendering: pixelated`;

/** The source with another picture for one element; `owned` stays as it is. */
const withArt = (
	id: number | readonly number[],
	change: (image: Image) => Image,
	from: SchemeSource = source,
): SchemeSource => ({
	...from,
	element(wanted) {
		const found = from.element(wanted);
		return found && [id].flat().includes(wanted)
			? { ...found, image: change(found.image) }
			: found;
	},
});

/** A strip two pixels shorter: each end loses the pixel before the middle. */
const shorter = (image: Image): Image => {
	const across = image.width > image.height;
	const length = across ? image.width : image.height;
	const middle = (length - 1) / 2;
	const drawn = across
		? createImage(length - 2, image.height)
		: createImage(image.width, length - 2);
	const copy = (from: number, count: number, to: number) =>
		paste(
			drawn,
			crop(
				image,
				across
					? { x: from, y: 0, w: count, h: image.height }
					: { x: 0, y: from, w: image.width, h: count },
			),
			across ? to : 0,
			across ? 0 : to,
		);
	copy(0, middle - 1, 0);
	copy(middle, 1, middle - 1);
	copy(middle + 2, middle - 1, middle);
	return drawn;
};

const convertWithout = (ids: number[]) =>
	convertScrollBars(withoutElements(source, ids), scope, new ArtStore());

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
		const [height, width] = [60, 62].map((at) => view.getUint16(dataAt + at));
		for (const line of lines)
			for (let across = 0; across < (axis === "x" ? height : width); across++) {
				const [x, y] = axis === "x" ? [line, across] : [across, line];
				const at = dataAt + 82 + y * rowBytes + (x >> 3);
				view.setUint8(at, view.getUint8(at) & ~(0x80 >> (x & 7)));
			}
	};

/** What a changed fork's bars are converted to. Scriptoscope reads it too. */
const convertFork = (...changes: Change[]) =>
	convertForkWithout([], ...changes);

/** The same for a scheme without some elements. */
async function convertForkWithout(
	ids: number[],
	...changes: Change[]
): Promise<{ bars: Converted; artOf: typeof artOf }> {
	const changed = await readScheme(changedFork(...changes));
	try {
		const less = withoutElements(changed, ids);
		return {
			bars: await convertScrollBars(less, scope, new ArtStore()),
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

/** Some columns of a picture, one after the other. */
function columnsOf(image: Image, ...from: number[]): Image {
	const columns = createImage(from.length, image.height);
	for (const [at, x] of from.entries())
		paste(columns, crop(image, { x, y: 0, w: 1, h: image.height }), at, 0);
	return columns;
}
/** An art whose every column is another color. */
function columned(length: number, thickness: number, blue = 0): Image {
	const art = createImage(length, thickness);
	for (let i = 0; i < length * thickness; i++)
		art.data.set([(i % length) * 3, 0, blue, 255], i * 4);
	return art;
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

/** The rule of the pattern under a part, `clip` the part of the bar it has. */
const groundOf = (pattern: Image, clip: string) =>
	`content: ""; position: absolute; inset: 0; z-index: -1; clip-path: inset(${clip}); background: ${urlOf(pattern)}; image-rendering: pixelated`;

/**
 * The rule of one of the track's ends beside the thumb of a bar that runs
 * across. It is cut at the arrows, `arrows` pixels at each end of the bar.
 */
function besideOf(
	side: "before" | "after",
	image: Image,
	thumb: number,
	arrows: number,
): string {
	const offset = "var(--classicy-scroll-thumb-offset)";
	const [room, place] =
		side === "before"
			? [`${offset} - ${arrows}px`, "right: 100%; background-position: 100% 0"]
			: [
					`100cqw - ${offset} - ${thumb + arrows}px`,
					"left: 100%; background-position: 0 0",
				];
	return `content: ""; position: absolute; width: min(${image.width}px, ${room}); top: 0; height: 100%; ${sprite(urlOf(image))}; ${place}; pointer-events: none`;
}

const reportsOf = async (changed: SchemeSource) =>
	(await convertScrollBars(changed, scope, new ArtStore())).reports;

/** Every selector of a conversion's rules, the lists taken apart. */
const selectorsOf = ({ rules }: Converted) =>
	[...rulesOf(rules.reset), ...rulesOf(rules.scheme)].flatMap(({ selector }) =>
		selector.split(", "),
	);
/** Whether one rule has this selector, which may hold a comma in a `:has()`. */
const hasRule = (selector: string, { rules }: Converted) =>
	rulesOf(rules.scheme).some((each) => each.selector === selector);
/** Those of the normal bars with one arrow at each end. */
const normalSelectors = (from: Converted) =>
	selectorsOf(from).filter(
		(selector) =>
			!selector.includes(` ${SMALL}`) &&
			!selector.includes(DOUBLE) &&
			selector.includes(".classicyScrollBar"),
	);

describe("convertScrollBars", () => {
	it("converts both bars exactly", () => {
		expect(
			converted.reports.filter(({ status }) => status === "exact"),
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
		const reset = rulesOf(converted.rules.reset).filter(
			({ selector }) =>
				selector.includes(OUTSIDE) && !selector.includes(DOUBLE),
		);
		expect(reset.map(({ selector }) => selector)).toEqual(
			[HORIZONTAL, VERTICAL].map((bar) =>
				[START, TRACK, END, THUMB]
					.map((part) => `${scope} ${bar} ${part}`)
					.join(", "),
			),
		);
		for (const { body } of reset) expect(body).toBe(CLEARED);
	});

	it("paints the corner between the bars in the window's color", async () => {
		const corner = `${scope} .classicyScrollAreaCorner, ${scope} .classicyScrollAreaCorner.inactive`;
		expect(converted.rules.scheme).toContain(
			`${corner} { background-color: var(--color-window-frame) }`,
		);
		expect(converted.rules.reset).toContain(`${corner} { border-color: transp`);
		const without = await convertWithout([-8286, -8278]);
		expect(without.rules.scheme).not.toContain("ScrollAreaCorner");
	});

	it("lists only the ghost forms as unused", () => {
		expect(
			converted.reports.filter(({ status }) => status === "unused"),
		).toEqual(
			[
				"scroll-bar.horizontal#ghost",
				"scroll-bar.vertical#ghost",
				"scroll-bar.small#vertical-ghost",
				"scroll-bar.small#horizontal-ghost",
			].map((part) => ({ part, status: "unused" })),
		);
	});

	it("reports both new parts as unchecked", () => {
		for (const part of ["scroll-bar.small", "scroll-bar.double"])
			expect(converted.reports).toContainEqual({
				part,
				status: "unchecked",
				reason: "Scriptoscope has no drawing to check it against",
			});
	});

	it("keeps the normal bars off a small scroll area", () => {
		const selectors = normalSelectors(converted);
		// Four parts to reset in each bar; seven rules, and seven for its states.
		expect(selectors).toHaveLength(36);
		for (const selector of selectors) {
			expect(selector).toContain(OUTSIDE);
			expect(selector).not.toContain(".classicyWindowUtility");
		}
	});

	it("leaves a utility window's bars alone without small art", async () => {
		const bare = await convertWithout(SMALL_FORMS);
		expect(bare.layout?.scrollBar?.small).toBe(false);
		const selectors = normalSelectors(bare);
		expect(selectors).toHaveLength(36);
		for (const selector of selectors)
			expect(selector).toContain(OUTSIDE_UTILITY);
		expect(selectorsOf(bare).join()).not.toContain(SMALL);
		expect(selectorsOf(bare).join()).not.toContain("SmallScrollBars");
		expect(bare.reports).toContainEqual({
			part: "scroll-bar.small",
			status: "not-converted",
			reason: "the scheme has no art for it",
		});
		expect(bare.models.map(({ part }) => part)).toEqual([
			"scroll-bar.horizontal",
			"scroll-bar.vertical",
			"scroll-bar.double",
		]);
		// Platinum draws no pair of arrows.
		const hidden = [END_TWIN, START_TWIN].map(
			(twin) => `${scope}${DOUBLE} .classicyWindowUtility ${twin}`,
		);
		expect(rulesOf(bare.rules.scheme)).toContainEqual({
			selector: hidden.join(", "),
			body: "display: none",
		});
	});

	it("needs the small art of both bars", async () => {
		const half = await convertWithout([-8260]);
		expect(half.layout?.scrollBar?.small).toBe(false);
		expect(selectorsOf(half).join()).not.toContain(SMALL);
	});

	it("goes on without the small bars when they cannot be converted", async () => {
		const broken = await convertScrollBars(
			withArt(-8268, () => {
				throw new Error("broken");
			}),
			scope,
			new ArtStore(),
		);
		expect(broken.layout?.scrollBar?.small).toBe(false);
		expect(broken.reports).toContainEqual({
			part: "scroll-bar.small",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(broken.reports[0].status).toBe("exact");
	});

	it("draws a pressed bar from the normal art where the scheme has no other", async () => {
		const [report] = await reportsOf(withoutElements(source, [-8285]));
		expect(report).toMatchObject({
			part: "scroll-bar.horizontal",
			status: "approximate",
			reason: "no pressed art; the normal art is used",
		});
		const bare = await convertWithout([-8287, -8288]);
		expect(bare.reports[0].reason).toBe("no fits art; the normal art is used");
		expect(
			bodyOf(`.classicyScrollBar.inactive${HORIZONTAL} ${START}`, bare),
		).toBe(sprite(pieceOf(-8286, FIRST)));
	});

	it("keeps Platinum's bar where the scheme has no art for one", async () => {
		const NO_ART = "the scheme has no art for it";
		const one = await convertWithout([-8286]);
		expect(one.reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "not-converted",
			reason: NO_ART,
		});
		// Platinum's bar has no twins, and no other rule names it.
		expect(
			rulesOf(one.rules.reset + one.rules.scheme).filter(({ selector }) =>
				selector.includes(HORIZONTAL),
			),
		).toEqual([
			{
				selector: [END_TWIN, START_TWIN]
					.map((twin) => `${scope}${DOUBLE} ${HORIZONTAL} ${twin}`)
					.join(", "),
				body: "display: none",
			},
		]);
		expect(one.layout?.scrollBar?.arrows).toEqual(["single", "double"]);
		expect(one.models.map(({ part }) => part)).toEqual([
			"scroll-bar.vertical",
			"scroll-bar.small",
			"scroll-bar.double",
		]);
		expect(one.measurements).toEqual({ window: { scrollbarSize: 16 } });

		// A track with no thumb would be half a bar.
		const none = await convertWithout([-8278, -10206]);
		expect(none.reports.filter(({ status }) => status !== "unused")).toEqual([
			...["scroll-bar.horizontal", "scroll-bar.vertical"].map((part) => ({
				part,
				status: "not-converted",
				reason: NO_ART,
			})),
			...["scroll-bar.small", "scroll-bar.double"].map((part) => ({
				part,
				status: "not-converted",
				reason: "the scheme's normal bars are not converted",
			})),
		]);
		expect(none.models).toEqual([]);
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

	it("offers one arrow or a pair at each end", async () => {
		for (const each of [converted, await convertWithout(SMALL_FORMS)])
			expect(each.layout?.scrollBar?.arrows).toEqual(["single", "double"]);
		expect(converted.layout).toEqual({
			scrollBar: { small: true, arrows: ["single", "double"] },
		});
	});

	it("gives no layout when the bars are not converted", async () => {
		expect(await convertWithout([-8286, -8278])).not.toHaveProperty("layout");
	});

	it("keeps no picture of the small bars when the normal ones are not converted", async () => {
		const art = new ArtStore();
		const none = await convertScrollBars(
			withoutElements(source, [-8286, -8278]),
			scope,
			art,
		);
		expect(none.rules).toEqual({ reset: "", scheme: "" });
		expect([...art.files().keys()]).toEqual([]);
		// With them, each picture of the rules is kept.
		await convertScrollBars(source, scope, art);
		expect([...art.files().keys()]).toContain(
			"art/scroll-bar-small-horizontal-end.png",
		);
	});

	it("guards the normal bars as without small art when a small picture is empty", async () => {
		const empty = await convertScrollBars(
			withArt(-8250, () => createImage(0, 0)),
			scope,
			new ArtStore(),
		);
		expect(empty.layout?.scrollBar?.small).toBe(false);
		for (const selector of normalSelectors(empty))
			expect(selector).toContain(OUTSIDE_UTILITY);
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

describe("the small bars", () => {
	const FIRST = { x: 0, y: 0, w: 11, h: 11 };
	const smallRules = (css: string) =>
		rulesOf(css).filter(
			({ selector }) =>
				selector.includes(` ${SMALL}`) && !selector.includes(DOUBLE),
		);

	it("draws the small bars under the small class", () => {
		// Seven rules for each bar and seven for its states, and the sizes'.
		const scheme = smallRules(converted.rules.scheme);
		expect(scheme).toHaveLength(29);
		for (const { selector } of scheme)
			for (const each of selector.split(", "))
				expect(each).toMatch(
					/ \.classicy(ScrollAreaSmall|WindowSmallScrollBars)( |$)/,
				);

		const across = `${SMALL} .classicyScrollBarHorizontal`;
		const down = `${SMALL} .classicyScrollBarVertical`;
		expect(bodyOf(`${across} ${START}`)).toBe(
			`order: 10; ${sprite(pieceOf(-8268, FIRST))}`,
		);
		expect(bodyOf(`${across} ${END}`)).toBe(
			sprite(pieceOf(-8268, { ...FIRST, x: 12 })),
		);
		expect(bodyOf(`${across} ${START}.pressed`)).toBe(
			sprite(pieceOf(-8267, FIRST)),
		);
		expect(bodyOf(`${down} ${END}`)).toBe(
			sprite(pieceOf(-8260, { ...FIRST, y: 12 })),
		);
		expect(bodyOf(`${down} ${END}.pressed`)).toBe(
			sprite(pieceOf(-8259, { ...FIRST, y: 12 })),
		);
		expect(bodyOf(`${across} ${TRACK}`)).toContain(
			`${pieceOf(-8268, { x: 11, y: 0, w: 1, h: 11 })} 0 0 / 100% 11px no-repeat`,
		);
		expect(bodyOf(`${across} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-8250)))}; min-width: 16px; max-width: 16px`,
		);
		expect(bodyOf(`${across} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-8249))),
		);
		expect(bodyOf(`${down} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-8252)))}; min-height: 16px; max-height: 16px`,
		);
		expect(bodyOf(`${down} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-8251))),
		);
		for (const [state, idAcross, idDown] of [
			["fits", -8269, -8261],
			["inactive", -8270, -8262],
		] as const) {
			const bar = `${SMALL} .classicyScrollBar.${state}`;
			expect(bodyOf(`${bar}.classicyScrollBarHorizontal ${START}`)).toBe(
				sprite(pieceOf(idAcross, FIRST)),
			);
			expect(bodyOf(`${bar}.classicyScrollBarVertical ${START}`)).toBe(
				sprite(pieceOf(idDown, FIRST)),
			);
		}
	});

	it("sets the small thickness where the core reads it", () => {
		expect(rulesOf(converted.rules.scheme)).toContainEqual({
			selector: `${scope} .classicyWindowSmallScrollBars, ${scope} ${SMALL}`,
			body: "--window-scrollbar-size: 11px; --window-scrollbar-arrow-size: calc(var(--window-scrollbar-size) / 4)",
		});
	});

	it("takes the small thickness from the scheme's art", async () => {
		// The last line of each strip and thumb twice: 12 pixels thick.
		const thicker = withArt(
			[...range(-8270, -8267), -8250, -8249],
			(image) => {
				const drawn = createImage(image.width, 12);
				paste(drawn, image, 0, 1);
				paste(drawn, image, 0, 0);
				return drawn;
			},
			withArt([...range(-8262, -8259), -8252, -8251], (image) => {
				const drawn = createImage(12, image.height);
				paste(drawn, image, 1, 0);
				paste(drawn, image, 0, 0);
				return drawn;
			}),
		);
		const result = await convertScrollBars(thicker, scope, new ArtStore());
		expect(
			bodyOf(`.classicyWindowSmallScrollBars, ${scope} ${SMALL}`, result),
		).toContain("--window-scrollbar-size: 12px;");
	});

	// The ends of so short an art are 10 pixels long, and the core's arrows 11.
	it("fills the arrows' boxes from a short art", async () => {
		const short = await convertScrollBars(
			withArt([...range(-8270, -8267), ...range(-8262, -8259)], shorter),
			scope,
			new ArtStore(),
		);
		for (const [bar, axis, name, strips, thumb] of [
			["Horizontal", "x", "horizontal", -8268, -8250],
			["Vertical", "y", "vertical", -8260, -8252],
		] as const) {
			const cut = (image: Image, at: number) =>
				crop(
					image,
					axis === "x"
						? { x: at, y: 0, w: 11, h: 11 }
						: { x: 0, y: at, w: 11, h: 11 },
				);
			const wholeOf = (id: number) =>
				drawStrip(stripFromArt(shorter(artOf(id)), axis), 90);
			const inBar = (state = "") => `${SMALL} ${state}.classicyScrollBar${bar}`;
			for (const [selector, id] of [
				[inBar(), strips],
				[inBar(".classicyScrollBar.fits"), strips - 1],
				[inBar(".classicyScrollBar.inactive"), strips - 2],
			] as const) {
				const order = id === strips ? "order: 10; " : "";
				expect(bodyOf(`${selector} ${START}`, short)).toBe(
					`${order}${sprite(urlOf(cut(wholeOf(id), 0)))}`,
				);
				expect(bodyOf(`${selector} ${END}`, short)).toBe(
					sprite(urlOf(cut(wholeOf(id), 79))),
				);
			}
			expect(bodyOf(`${inBar()} ${END}.pressed`, short)).toBe(
				sprite(urlOf(cut(wholeOf(strips + 1), 79))),
			);
			// The thumb is where the core rests it, after the arrow's box.
			const whole = wholeOf(strips);
			paste(whole, artOf(thumb), axis === "x" ? 11 : 0, axis === "x" ? 0 : 11);
			const model = short.models.find(
				({ part }) => part === "scroll-bar.small",
			);
			const drawn = model?.draw(`${name}-normal`, whole.width, whole.height);
			expect(drawn && differingPixels(drawn, whole)).toBe(0);
		}
	});

	const BOX = "background-origin: border-box; image-rendering: pixelated";
	const ACROSS_SMALL = `${SMALL} .classicyScrollBarHorizontal`;
	const DOWN_SMALL = `${SMALL} .classicyScrollBarVertical`;
	const HELD = ":has(.pressed, .dragging)";
	const smallModel = ({ models }: Converted) =>
		models.find(({ part }) => part === "scroll-bar.small");

	// Kaleidoscope draws both sizes of bar with the same code.
	it("stretches one line of the track, between its two ends", async () => {
		// A cell has 10 columns, and the track's art is columns 10 to 15.
		const art = columned(26, 11);
		const urlOfColumns = (...from: number[]) => urlOf(columnsOf(art, ...from));
		const bars = await convertScrollBars(
			withArt([-8268, -8270], () => art),
			scope,
			new ArtStore(),
		);
		expect(bodyOf(`${ACROSS_SMALL} ${START}`, bars)).toBe(
			`order: 10; ${sprite(urlOfColumns(...run(0, 11)))}`,
		);
		expect(bodyOf(`${ACROSS_SMALL} ${TRACK}`, bars)).toBe(
			`background: ${urlOfColumns(11, 12)} 0 0 no-repeat, ${urlOfColumns(14)} 100% 0 no-repeat, ${urlOfColumns(13)} 2px 0 / calc(100% - 3px) 11px no-repeat; ${BOX}`,
		);
		expect(bodyOf(`${ACROSS_SMALL} ${END}`, bars)).toBe(
			sprite(urlOfColumns(...run(15, 26))),
		);
		// An inactive bar is all track: a half of the art at each end.
		const inactive = `${SMALL} .classicyScrollBar.inactive.classicyScrollBarHorizontal`;
		expect(bodyOf(`${inactive} ${START}`, bars)).toBe(
			sprite(urlOfColumns(...run(0, 11))),
		);
		expect(bodyOf(`${inactive} ${TRACK}`, bars)).toBe(
			`background: ${urlOfColumns(11, 12)} 0 0 no-repeat, ${urlOfColumns(14)} 100% 0 no-repeat, ${urlOfColumns(13)} 2px 0 / calc(100% - 3px) 11px no-repeat; ${BOX}`,
		);
		const behind = smallModel(bars)?.draw("horizontal-inactive", 60, 11);
		const whole = columnsOf(
			art,
			...run(0, 13),
			...Array.from({ length: 34 }, () => 13),
			...run(13, 26),
		);
		expect(behind && differingPixels(behind, whole)).toBe(0);
	});

	it("draws the pressed track while a part of the bar is held", async () => {
		// The inactive bar's art as the pressed one's.
		const { bars, artOf: art } = await convertFork(sharing(-8270, [-8267]));
		const line = urlOf(columnsOf(art(-8267), 11));
		expect(line).not.toBe(urlOf(columnsOf(art(-8268), 11)));
		expect(bodyOf(`${ACROSS_SMALL}${HELD} ${TRACK}`, bars)).toBe(
			`background: ${line} 0 0 / 100% 11px no-repeat; ${BOX}`,
		);
		// The arrow that is not held has the pressed track's line in its box.
		const start = columnsOf(art(-8268), ...run(0, 11));
		paste(start, columnsOf(art(-8267), 10), 10, 0);
		expect(bodyOf(`${ACROSS_SMALL}${HELD} ${START}`, bars)).toBe(
			sprite(urlOf(start)),
		);
	});

	// Kaleidoscope looks for the pattern under the small art's id, and then under
	// the normal bar's.
	it.each([
		["its own", { [-10080]: -8268, [-10079]: -8286 }],
		["the normal bar's", { [-10080]: -8286 }],
	])("shows %s pattern through the clear pixels", async (_, ids) => {
		const { bars } = await convertFork(
			cleared(-8268, "x", [10, 11, 12]),
			renumbered(PPAT, ids),
		);
		expect(bodyOf(ACROSS_SMALL, bars)).toBe("isolation: isolate");
		expect(bodyOf(`${ACROSS_SMALL} ${TRACK}::before`, bars)).toBe(
			groundOf(patternOf(-10080), "0 10px 0 10px"),
		);
		for (const state of ["fits", "inactive"])
			expect(
				bodyOf(
					`${SMALL} .classicyScrollBar.${state}.classicyScrollBarHorizontal ${TRACK}::before`,
					bars,
				),
			).toBe("content: none");
	});

	// A column of each arrow is clear, at rest and held.
	const CLEAR_ARROWS = [-8268, -8267].map((id) => cleared(id, "x", [4, 18]));
	const START_CLIP = "0 calc(100% - 10px) 0 0";
	const END_CLIP = "0 0 0 calc(100% - 10px)";

	it("keeps the pattern of an arrow while another part is held", async () => {
		const { bars } = await convertFork(
			...CLEAR_ARROWS,
			renumbered(PPAT, { [-10080]: -8268, [-10079]: -8267 }),
		);
		for (const [arrow, clip] of [
			[START, START_CLIP],
			[END, END_CLIP],
		]) {
			const part = `${ACROSS_SMALL} ${arrow}`;
			expect(bodyOf(`${part}::before`, bars)).toBe(
				groundOf(patternOf(-10080), clip),
			);
			expect(bodyOf(`${part}.pressed::before`, bars)).toBe(
				groundOf(patternOf(-10079), clip),
			);
			const whileHeld = `${scope} ${ACROSS_SMALL}${HELD} ${arrow}::before`;
			expect(hasRule(whileHeld, bars)).toBe(false);
		}
	});

	// While a part is held, Kaleidoscope looks under the small art's id alone,
	// and not under the normal bar's.
	it("gives an arrow without a pattern of its own the held bar's", async () => {
		const { bars } = await convertFork(
			...CLEAR_ARROWS,
			renumbered(PPAT, { [-10080]: -8286, [-10079]: -8267 }),
		);
		const start = `${START}::before`;
		expect(bodyOf(`${ACROSS_SMALL} ${start}`, bars)).toBe(
			groundOf(patternOf(-10080), START_CLIP),
		);
		expect(bodyOf(`${ACROSS_SMALL}${HELD} ${start}`, bars)).toBe(
			groundOf(patternOf(-10079), START_CLIP),
		);
	});

	it("draws the colors under the mask of an arrow without a pattern", async () => {
		const { bars } = await convertFork(...CLEAR_ARROWS);
		expect(bodyOf(`${ACROSS_SMALL} ${START}`, bars)).toBe(
			`order: 10; ${sprite(pieceOf(-8268, FIRST))}`,
		);
		expect(bodyOf(`${ACROSS_SMALL} ${START}.pressed`, bars)).toBe(
			sprite(pieceOf(-8267, FIRST)),
		);
		expect(bars.rules.scheme).not.toContain("::before");
	});

	// Kaleidoscope stretches a thumb across its bar.
	it("draws a thumb thinner than the bar as thick as it", async () => {
		const thin = (id: number, axis: "x" | "y") =>
			withArt(
				id,
				(image) =>
					axis === "x"
						? crop(image, { x: 0, y: 0, w: image.width, h: 10 })
						: crop(image, { x: 0, y: 0, w: 10, h: image.height }),
				source,
			);
		// The lines from 0 to 10 of the bar have the thumb's from 0 to 9.
		const lines = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
		for (const [id, axis, bar] of [
			[-8250, "x", ACROSS_SMALL],
			[-8252, "y", DOWN_SMALL],
		] as const) {
			const bars = await convertScrollBars(
				thin(id, axis),
				scope,
				new ArtStore(),
			);
			const art = artOf(id);
			const wanted = createImage(art.width, art.height);
			for (const [at, from] of lines.entries())
				paste(
					wanted,
					crop(
						art,
						axis === "x"
							? { x: 0, y: from, w: art.width, h: 1 }
							: { x: from, y: 0, w: 1, h: art.height },
					),
					axis === "x" ? 0 : at,
					axis === "x" ? at : 0,
				);
			expect(bodyOf(`${bar} ${THUMB}`, bars)).toContain(
				`${sprite(urlOf(wanted))}; min-`,
			);
		}
	});

	it("draws the track's ends beside the thumb", async () => {
		// The double-headed art as the single bar's: columns 10 to 32 are the
		// track's, 21 the line that is stretched.
		const art = columned(43, 11);
		const bars = await convertScrollBars(
			withArt(-8268, () => art),
			scope,
			new ArtStore(),
		);
		// The thumb is 16 pixels long.
		expect(bodyOf(`${ACROSS_SMALL} ${THUMB}::before`, bars)).toBe(
			besideOf("before", columnsOf(art, ...run(22, 32)), 16, 11),
		);
		expect(bodyOf(`${ACROSS_SMALL} ${THUMB}::after`, bars)).toBe(
			besideOf("after", columnsOf(art, ...run(11, 21)), 16, 11),
		);
		expect(bodyOf(`${ACROSS_SMALL} ${THUMB}`, bars)).toContain(
			"; border-width: 0",
		);
		expect(bodyOf(ACROSS_SMALL, bars)).toBe(
			"container-type: inline-size; contain-intrinsic-width: 22px",
		);
		expect(selectorsOf(bars)).not.toContain(
			`${scope} ${DOWN_SMALL} ${THUMB}::before`,
		);
	});

	// An art of the track alone. Kaleidoscope scales the icon to the arrow's box.
	it("draws the arrows from the scheme's icons", async () => {
		const { bars, artOf: art } = await convertFork(
			shortened(range(-8270, -8267), 11),
			renumbered(ICS8, { [-16455]: -10202 }),
			renumbered(ICS_MASK, { [-16455]: -10202 }),
		);
		expect([art(-8268).width, art(-8268).height]).toEqual([11, 11]);
		const icon = source.asset("icons/ics8-n16455.png") as Image;
		const box = createImage(11, 11);
		for (let y = 0; y < 11; y++)
			for (let x = 0; x < 11; x++) {
				const at = {
					x: Math.floor((x * 16) / 11),
					y: Math.floor((y * 16) / 11),
				};
				paste(box, crop(icon, { ...at, w: 1, h: 1 }), x, y);
			}
		// The track's art starts after the cell of 10 columns.
		paste(box, columnsOf(art(-8268), 0), 10, 0);
		expect(bodyOf(`${ACROSS_SMALL} ${START}`, bars)).toBe(
			`order: 10; ${sprite(urlOf(box))}`,
		);
	});

	it("draws no pattern under an icon", async () => {
		const { bars } = await convertFork(
			shortened(range(-8270, -8267), 11),
			cleared(-8268, "x", [5]),
			renumbered(ICS8, { [-16455]: -10202 }),
			renumbered(ICS_MASK, { [-16455]: -10202 }),
			renumbered(PPAT, { [-10080]: -8268 }),
		);
		expect(bodyOf(`${ACROSS_SMALL} ${TRACK}::before`, bars)).toBe(
			groundOf(patternOf(-10080), "0 10px 0 10px"),
		);
		for (const arrow of [START, END])
			expect(selectorsOf(bars)).not.toContain(
				`${scope} ${ACROSS_SMALL} ${arrow}::before`,
			);
	});

	it("resets what Platinum paints on a small bar", () => {
		expect(smallRules(converted.rules.reset)).toEqual(
			["Horizontal", "Vertical"].map((orientation) => ({
				selector: [START, TRACK, END, THUMB]
					.map(
						(part) =>
							`${scope} ${SMALL} .classicyScrollBar${orientation} ${part}`,
					)
					.join(", "),
				body: CLEARED,
			})),
		);
	});
});

describe("a pair of arrows at each end", () => {
	/** A cell of a strip that runs across, or down. */
	const cell = (axis: "x" | "y", at: number, length: number, thick: number) =>
		axis === "x"
			? { x: at, y: 0, w: length, h: thick }
			: { x: 0, y: at, w: thick, h: length };

	it.each([
		["horizontal", HORIZONTAL, "x", "width", -8282, 16],
		["vertical", VERTICAL, "y", "height", -8274, 16],
		[
			"small horizontal",
			`${SMALL} .classicyScrollBarHorizontal`,
			"x",
			"width",
			-8264,
			11,
		],
		[
			"small vertical",
			`${SMALL} .classicyScrollBarVertical`,
			"y",
			"height",
			-8256,
			11,
		],
	] as const)("draws the pair from the double-headed forms, %s", (_, bar, axis, along, id, thick) => {
		const length = axis === "x" ? artOf(id).width : artOf(id).height;
		// The outer arrows are a pixel shorter than the bar is thick.
		const outer = thick - 1;
		for (const [arrow, at, size] of [
			[START, 0, outer],
			[END_TWIN, outer, thick],
			[START_TWIN, length - outer - thick, thick],
			[END, length - outer, outer],
		] as const) {
			const place = cell(axis, at, size, thick);
			const order = arrow === START ? "order: 10; " : "";
			expect(bodyOf(`${DOUBLE} ${bar} ${arrow}`)).toBe(
				`${order}${sprite(pieceOf(id, place))}; ${along}: ${size}px`,
			);
			// The id after the normal strip's is the pressed one's.
			expect(bodyOf(`${DOUBLE} ${bar} ${arrow}.pressed`)).toBe(
				sprite(pieceOf(id + 1, place)),
			);
			// The id before it is the one of a bar with nothing to scroll.
			const inState = (state: string) =>
				`${DOUBLE} ${bar.replace(".classicyScrollBar", `.classicyScrollBar.${state}.classicyScrollBar`)}`;
			expect(bodyOf(`${inState("fits")} ${arrow}`)).toBe(
				sprite(pieceOf(id - 1, place)),
			);
		}
		expect(bodyOf(`${DOUBLE} ${bar} ${TRACK}`)).toContain(
			pieceOf(id, cell(axis, outer + thick, 1, thick)),
		);
	});

	it("draws an inactive bar as the single strip without a form for it", () => {
		const bar = `${DOUBLE} .classicyScrollBar.inactive${HORIZONTAL}`;
		expect(bodyOf(`${bar} ${START}`)).toBe(
			`${sprite(pieceOf(-8288, FIRST))}; width: 16px`,
		);
		expect(bodyOf(`${bar} ${END}`)).toBe(
			`${sprite(pieceOf(-8288, LAST_ACROSS))}; width: 16px`,
		);
		expect(bodyOf(`${bar} ${TRACK}`)).toContain(pieceOf(-8288, MIDDLE_ACROSS));
		expect(bodyOf(`${bar} ${END_TWIN}, ${scope}${bar} ${START_TWIN}`)).toBe(
			"display: none",
		);
	});

	it("draws the arrows of an inactive form the scheme has", async () => {
		// The form of a bar with nothing to scroll, in the inactive one's place.
		const given: SchemeSource = {
			...source,
			element: (id) => source.element(id === -8284 ? -8283 : id),
		};
		const result = await convertScrollBars(given, scope, new ArtStore());
		const bar = `${DOUBLE} .classicyScrollBar.inactive${HORIZONTAL}`;
		expect(bodyOf(`${bar} ${START_TWIN}`, result)).toBe(
			sprite(pieceOf(-8283, cell("x", 32, 16, 16))),
		);
		expect(result.rules.scheme).not.toContain(
			`${bar} ${START_TWIN} { display: none`,
		);
	});

	it("draws the single arrows twice without them", async () => {
		const bare = await convertWithout(DOUBLE_FORMS);
		const bar = `${DOUBLE} ${HORIZONTAL}`;
		// A cell has 15 of the 33 columns. A twin's is one column further in,
		// without the bar's outer edge, and the track's column 16 is beside it.
		for (const [arrow, order, ...columns] of [
			[START, "order: 10; ", ...run(0, 15)],
			[END_TWIN, "", ...run(17, 32), 15],
			[START_TWIN, "", 17, ...run(1, 16)],
			[END, "", ...run(18, 33)],
		] as [string, string, ...number[]][]) {
			const imageOf = (id: number) => urlOf(columnsOf(artOf(id), ...columns));
			expect(bodyOf(`${bar} ${arrow}`, bare)).toBe(
				`${order}${sprite(imageOf(-8286))}; width: ${columns.length}px`,
			);
			expect(bodyOf(`${bar} ${arrow}.pressed`, bare)).toBe(
				sprite(imageOf(-8285)),
			);
		}
		const small = artOf(-8260);
		const twin = createImage(11, 11);
		paste(twin, crop(small, cell("y", 12, 10, 11)), 0, 0);
		paste(twin, crop(small, cell("y", 10, 1, 11)), 0, 10);
		expect(
			bodyOf(`${DOUBLE} ${SMALL} .classicyScrollBarVertical ${END_TWIN}`, bare),
		).toBe(`${sprite(urlOf(twin))}; height: 11px`);
		expect(bare.reports.at(-1)?.status).toBe("unchecked");
	});

	it("draws a short art's single arrows twice in boxes as long as the bar is thick", async () => {
		const short = await convertScrollBars(
			withoutElements(
				withArt(
					[
						...range(-8288, -8285),
						...range(-8280, -8277),
						...range(-8270, -8267),
						...range(-8262, -8259),
					],
					shorter,
				),
				DOUBLE_FORMS,
			),
			scope,
			new ArtStore(),
		);
		const double = short.models.find(
			({ part }) => part === "scroll-bar.double",
		);
		for (const [bar, name, axis, id, thumb, thick] of [
			[HORIZONTAL, "horizontal", "x", -8286, -10206, 16],
			[VERTICAL, "vertical", "y", -8278, -10208, 16],
			[
				`${SMALL} .classicyScrollBarHorizontal`,
				"small-horizontal",
				"x",
				-8268,
				-8250,
				11,
			],
			[
				`${SMALL} .classicyScrollBarVertical`,
				"small-vertical",
				"y",
				-8260,
				-8252,
				11,
			],
		] as const) {
			const art = shorter(artOf(id));
			const length = axis === "x" ? art.width : art.height;
			const outer = thick - 1;
			const whole =
				axis === "x" ? createImage(120, thick) : createImage(thick, 120);
			const put = (image: Image, at: number) =>
				paste(whole, image, axis === "x" ? at : 0, axis === "x" ? 0 : at);
			const cellAt = (at: number) => crop(art, cell(axis, at, outer, thick));
			for (const at of run(0, 120))
				put(crop(art, cell(axis, outer, 1, thick)), at);
			put(cellAt(0), 0);
			put(cellAt(length - outer - 1), outer);
			put(cellAt(1), 120 - 2 * outer);
			put(cellAt(length - outer), 120 - outer);
			// The core's inner boxes are as long as the bar is thick.
			const inner = (at: number) =>
				urlOf(crop(whole, cell(axis, at, thick, thick)));
			const along = axis === "x" ? "width" : "height";
			expect(bodyOf(`${DOUBLE} ${bar} ${END_TWIN}`, short)).toBe(
				`${sprite(inner(outer))}; ${along}: ${thick}px`,
			);
			expect(bodyOf(`${DOUBLE} ${bar} ${START_TWIN}`, short)).toBe(
				`${sprite(inner(120 - outer - thick))}; ${along}: ${thick}px`,
			);
			put(artOf(thumb), outer + thick);
			const drawn = double?.draw(`${name}-normal`, whole.width, whole.height);
			expect(drawn && differingPixels(drawn, whole)).toBe(0);
		}
	});

	// The cells do not follow the art's length: a longer art has more track, and
	// in one of 59 pixels, as a real scheme has, the inner cells share a column.
	it.each([
		[63, 16, [15, 16, 16, 15]],
		[70, 16, [15, 16, 16, 15]],
		[59, 16, [15, 16, 16, 15]],
		[43, 11, [10, 11, 11, 10]],
	])("keeps the arrows of an art of %i by %i pixels to their cells", async (length, thick, widths) => {
		const small = thick === 11;
		const art = columned(length, thick);
		const bars = await convertScrollBars(
			withArt(small ? -8264 : -8282, () => art),
			scope,
			new ArtStore(),
		);
		const bar = small ? `${SMALL} .classicyScrollBarHorizontal` : HORIZONTAL;
		const outer = thick - 1;
		const middle = Math.floor(length / 2);
		// The line of the track in the inner boxes: its first, and its last.
		const [first, last] =
			length > 4 * outer
				? [2 * outer, length - 2 * outer - 1]
				: [middle, middle];
		for (const [i, [arrow, columns]] of (
			[
				[START, run(0, outer)],
				[END_TWIN, [...run(outer, 2 * outer), first]],
				[START_TWIN, [last, ...run(length - 2 * outer, length - outer)]],
				[END, run(length - outer, length)],
			] as [string, number[]][]
		).entries())
			expect(bodyOf(`${DOUBLE} ${bar} ${arrow}`, bars), arrow).toBe(
				`${i === 0 ? "order: 10; " : ""}${sprite(urlOf(columnsOf(art, ...columns)))}; width: ${widths[i]}px`,
			);
	});

	it("draws an inactive double-headed form as track alone", async () => {
		const art = columned(63, 16);
		const given: SchemeSource = {
			...source,
			element(id) {
				const found = source.element(id === -8284 ? -8283 : id);
				return found && id === -8284 ? { ...found, image: art } : found;
			},
		};
		const bars = await convertScrollBars(given, scope, new ArtStore());
		const drawn = bars.models
			.find(({ part }) => part === "scroll-bar.double")
			?.draw("horizontal-inactive", 120, 16);
		const whole = columnsOf(
			art,
			...run(0, 31),
			...Array.from({ length: 57 }, () => 31),
			...run(31, 63),
		);
		expect(drawn && differingPixels(drawn, whole)).toBe(0);
	});

	it("draws the pressed track while a part of the bar is held", async () => {
		const [rest, pressed] = [columned(63, 16), columned(63, 16, 200)];
		const bars = await convertScrollBars(
			withArt(
				-8281,
				() => pressed,
				withArt(-8282, () => rest),
			),
			scope,
			new ArtStore(),
		);
		const held = `${DOUBLE} ${HORIZONTAL}:has(.pressed, .dragging)`;
		expect(bodyOf(`${held} ${TRACK}`, bars)).toContain(
			`${urlOf(columnsOf(pressed, 31))} 0 0 / 100% 16px no-repeat`,
		);
		// The twins have a line of the track in their boxes, the outer arrows none.
		const twin = columnsOf(rest, ...run(15, 31));
		paste(twin, columnsOf(pressed, 30), 15, 0);
		expect(bodyOf(`${held} ${END_TWIN}`, bars)).toBe(sprite(urlOf(twin)));
		expect(hasRule(`${scope}${held} ${START}`, bars)).toBe(false);
	});

	// Kaleidoscope looks for the pattern under the double-headed art's id, then
	// under that of the same bar with single arrows, then the normal bar's.
	it.each([
		["horizontal", "its own", -8282, { [-10080]: -8282, [-10079]: -8286 }],
		["horizontal", "the single bar's", -8282, { [-10080]: -8286 }],
		["small", "its own", -8264, { [-10080]: -8264, [-10079]: -8268 }],
		[
			"small",
			"the single small bar's",
			-8264,
			{ [-10080]: -8268, [-10079]: -8286 },
		],
		["small", "the normal bar's", -8264, { [-10080]: -8286 }],
	])("shows through the clear pixels of a %s bar %s pattern", async (size, _, id, ids) => {
		const { bars } = await convertFork(
			cleared(id, "x", size === "small" ? [20, 21, 22] : [30, 31, 32]),
			renumbered(PPAT, ids),
		);
		const bar =
			size === "small" ? `${SMALL} .classicyScrollBarHorizontal` : HORIZONTAL;
		const arrows = size === "small" ? 20 : 30;
		expect(bodyOf(`${DOUBLE} ${bar}`, bars)).toBe("isolation: isolate");
		expect(bodyOf(`${DOUBLE} ${bar} ${TRACK}::before`, bars)).toBe(
			groundOf(patternOf(-10080), `0 ${arrows}px 0 ${arrows}px`),
		);
	});

	// A column of each of the four arrows is clear, at rest and held.
	const CLEAR_ARROWS = [-8282, -8281].map((id) =>
		cleared(id, "x", [7, 22, 40, 55]),
	);
	/** Where the arrows are on a bar that runs across, each 15 pixels long. */
	const ARROW_CLIPS = [
		[START, "0 calc(100% - 15px) 0 0", 0],
		[END_TWIN, "0 calc(100% - 30px) 0 15px", 15],
		[START_TWIN, "0 15px 0 calc(100% - 30px)", 32],
		[END, "0 0 0 calc(100% - 15px)", 48],
	] as const;

	it("keeps the pattern of each arrow while another part is held", async () => {
		const { bars } = await convertFork(
			...CLEAR_ARROWS,
			renumbered(PPAT, { [-10080]: -8282, [-10079]: -8281 }),
		);
		for (const [arrow, clip] of ARROW_CLIPS) {
			const part = `${DOUBLE} ${HORIZONTAL} ${arrow}`;
			expect(bodyOf(`${part}::before`, bars)).toBe(
				groundOf(patternOf(-10080), clip),
			);
			expect(bodyOf(`${part}.pressed::before`, bars)).toBe(
				groundOf(patternOf(-10079), clip),
			);
			const whileHeld = `${scope}${DOUBLE} ${HORIZONTAL}:has(.pressed, .dragging) ${arrow}::before`;
			expect(hasRule(whileHeld, bars)).toBe(false);
		}
	});

	it("draws the colors under the mask of the arrows without a pattern", async () => {
		const { bars } = await convertFork(...CLEAR_ARROWS);
		for (const [arrow, , at] of ARROW_CLIPS) {
			const length = arrow === START || arrow === END ? 15 : 16;
			const own = pieceOf(-8282, cell("x", at, length, 16));
			expect(bodyOf(`${DOUBLE} ${HORIZONTAL} ${arrow}`, bars)).toContain(
				`${sprite(own)}; width: ${length}px`,
			);
		}
		expect(bars.rules.scheme).not.toContain("::before");
	});

	it("draws no pattern under the icons of a pair", async () => {
		const { bars } = await convertForkWithout(
			DOUBLE_FORMS,
			sharing(-14333, [-8288, -8287, -8286]),
			sharing(-14334, [-8285]),
			cleared(-14333, "x", [7, 8]),
			renumbered(ICS8, { [-16455]: -10202 }),
			renumbered(ICS_MASK, { [-16455]: -10202 }),
			renumbered(PPAT, { [-10080]: -8286 }),
		);
		const bar = `${DOUBLE} ${HORIZONTAL}`;
		expect(bodyOf(`${bar} ${TRACK}::before`, bars)).toBe(
			groundOf(patternOf(-10080), "0 30px 0 30px"),
		);
		for (const [arrow] of ARROW_CLIPS)
			expect(selectorsOf(bars)).not.toContain(
				`${scope}${bar} ${arrow}::before`,
			);
	});

	it("takes back the pattern of the bar with single arrows", async () => {
		const { bars } = await convertFork(
			cleared(-8286, "x", [15, 16, 17]),
			cleared(-8287, "x", [15, 16, 17]),
			renumbered(PPAT, { [-10080]: -8286, [-10079]: -8287 }),
		);
		expect(bodyOf(`${HORIZONTAL} ${TRACK}::before`, bars)).toContain("url(");
		// The double-headed art has no clear pixels.
		for (const bar of [HORIZONTAL, `.classicyScrollBar.fits${HORIZONTAL}`])
			expect(bodyOf(`${DOUBLE} ${bar} ${TRACK}::before`, bars)).toBe(
				"content: none",
			);
	});

	it("draws the track's ends beside the thumb", async () => {
		// 70 columns: the track's are 30 to 39, 35 the line that is stretched.
		const art = columned(70, 16);
		const bars = await convertScrollBars(
			withArt(-8282, () => art),
			scope,
			new ArtStore(),
		);
		const bar = `${DOUBLE} ${HORIZONTAL}`;
		// The thumb is 23 pixels long, and covers columns 39 and 30, next to it.
		expect(bodyOf(`${bar} ${THUMB}::before`, bars)).toBe(
			besideOf("before", columnsOf(art, 36, 37, 38), 23, 31),
		);
		expect(bodyOf(`${bar} ${THUMB}::after`, bars)).toBe(
			besideOf("after", columnsOf(art, 31, 32, 33, 34), 23, 31),
		);
		expect(bodyOf(`${bar} ${THUMB}`, bars)).toBe("border-width: 0");
		expect(bodyOf(bar, bars)).toBe(
			"container-type: inline-size; contain-intrinsic-width: 62px",
		);
	});

	it("takes back the ends of the bar with single arrows", async () => {
		// A long track in the single bar's art, one line in the double-headed.
		const { bars } = await convertFork(sharing(-8282, [-8286]));
		for (const side of ["before", "after"]) {
			expect(bodyOf(`${HORIZONTAL} ${THUMB}::${side}`, bars)).toContain("url(");
			expect(bodyOf(`${DOUBLE} ${HORIZONTAL} ${THUMB}::${side}`, bars)).toBe(
				"content: none",
			);
		}
		expect(bodyOf(`${DOUBLE} ${HORIZONTAL}`, bars)).toBe(
			"container-type: normal; contain-intrinsic-width: none",
		);
	});

	// Both arrows of an end are icons, in boxes that share a line. The track lies
	// over the inner one's last.
	it.each([
		["start", -10202],
		["end", -10201],
	])("draws the pair from the scheme's icon for the %s", async (side, id) => {
		const { bars, artOf: art } = await convertForkWithout(
			DOUBLE_FORMS,
			sharing(-14333, [-8288, -8287, -8286]),
			sharing(-14334, [-8285]),
			renumbered(ICS8, { [-16455]: id }),
			renumbered(ICS_MASK, { [-16455]: id }),
		);
		// The scheme has no icon for the other arrow, whose box stays blank.
		const icon = createImage(16, 16);
		layOver(icon, source.asset("icons/ics8-n16455.png") as Image, 0, 0);
		const [low, high] =
			side === "start"
				? [icon, createImage(16, 16)]
				: [createImage(16, 16), icon];
		const pair = createImage(31, 16);
		layOver(pair, low, 0, 0);
		layOver(pair, high, 15, 0);
		// The track lies over the last column of the pair at the start, and over
		// the first one of the pair at the end.
		const lead = columnsOf(pair, ...run(0, 31));
		paste(lead, columnsOf(art(-8286), 0), 30, 0);
		const trail = columnsOf(pair, ...run(0, 31));
		paste(trail, columnsOf(art(-8286), 15), 0, 0);
		for (const [arrow, order, image, from, to] of [
			[START, "order: 10; ", lead, 0, 15],
			[END_TWIN, "", lead, 15, 31],
			[START_TWIN, "", trail, 0, 16],
			[END, "", trail, 16, 31],
		] as const)
			expect(bodyOf(`${DOUBLE} ${HORIZONTAL} ${arrow}`, bars), arrow).toBe(
				`${order}${sprite(urlOf(columnsOf(image, ...run(from, to))))}; width: ${to - from}px`,
			);
	});

	it("borrows the normal double-headed form for a pressed or a fits one", async () => {
		const bare = await convertWithout([-8281, -8283]);
		for (const [arrow, at, length] of [
			[START, 0, 15],
			[END_TWIN, 15, 16],
			[START_TWIN, 32, 16],
			[END, 48, 15],
		] as const) {
			const own = sprite(pieceOf(-8282, cell("x", at, length, 16)));
			expect(bodyOf(`${DOUBLE} ${HORIZONTAL} ${arrow}.pressed`, bare)).toBe(
				own,
			);
			expect(
				bodyOf(`${DOUBLE} .classicyScrollBar.fits${HORIZONTAL} ${arrow}`, bare),
			).toBe(own);
		}
		expect(bare.reports.at(-1)).toMatchObject({
			part: "scroll-bar.double",
			status: "unchecked",
		});
	});

	it("lists the double-headed forms of a bar it does not draw as unused", async () => {
		const unusedOf = (from: Converted) =>
			from.reports
				.filter(({ part }) => part.startsWith("scroll-bar.double"))
				.map(({ part, status }) => [part, status]);
		const small = ["fits", "normal", "pressed"];
		// No small single forms: the small bars are not drawn.
		expect(
			unusedOf(
				await convertWithout([
					...range(-8270, -8267),
					...range(-8262, -8259),
					...range(-8252, -8249),
				]),
			),
		).toEqual([
			["scroll-bar.double", "unchecked"],
			...["horizontal", "vertical"].flatMap((bar) =>
				small.map((form) => [
					`scroll-bar.double#small-${bar}-${form}`,
					"unused",
				]),
			),
		]);
		// No horizontal strip: that bar stays Platinum's.
		expect(unusedOf(await convertWithout([-8286]))).toEqual([
			["scroll-bar.double", "unchecked"],
			...small.map((form) => [
				`scroll-bar.double#horizontal-${form}`,
				"unused",
			]),
		]);
	});

	it("clears what Platinum paints on the twins, and hides none it draws", () => {
		const reset = rulesOf(converted.rules.reset).filter(({ selector }) =>
			selector.includes(DOUBLE),
		);
		expect(reset).toEqual(
			[
				HORIZONTAL,
				VERTICAL,
				`${SMALL} .classicyScrollBarHorizontal`,
				`${SMALL} .classicyScrollBarVertical`,
			].map((bar) => ({
				selector: [END_TWIN, START_TWIN]
					.map((twin) => `${scope}${DOUBLE} ${bar} ${twin}`)
					.join(", "),
				body: CLEARED,
			})),
		);
		for (const { selector, body } of rulesOf(converted.rules.scheme))
			if (body.includes("display: none"))
				expect(selector).toContain(".classicyScrollBar.inactive");
	});

	it("offers no pair when it cannot be converted", async () => {
		const broken = await convertScrollBars(
			withArt(-8282, () => {
				throw new Error("broken");
			}),
			scope,
			new ArtStore(),
		);
		expect(broken.layout?.scrollBar).toEqual({
			small: true,
			arrows: ["single"],
		});
		expect(broken.reports.at(-1)).toEqual({
			part: "scroll-bar.double",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(broken.rules.scheme).not.toContain(DOUBLE);
	});
});

describe("the models of the bars", () => {
	it("draw each state as the page does, with the thumb where it rests", () => {
		expect(converted.models.map(({ part }) => part)).toEqual([
			"scroll-bar.horizontal",
			"scroll-bar.vertical",
			"scroll-bar.small",
			"scroll-bar.double",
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

	it("draw the small bars and the pairs by the bar's name and state", () => {
		const [, , small, double] = converted.models;
		expect(small.states).toHaveLength(12);
		expect(small.states.slice(0, 2)).toEqual([
			"horizontal-normal",
			"horizontal-pressedUp",
		]);
		expect(double.states).toHaveLength(24);
		expect(double.states[12]).toBe("small-horizontal-normal");

		const narrow = drawStrip(stripFromArt(artOf(-8260), "y"), 90);
		paste(narrow, artOf(-8252), 0, 11);
		const down = small.draw("vertical-normal", 11, 90);
		expect(down && differingPixels(down, narrow)).toBe(0);

		// Both arrows of a direction are pressed, and the others are not.
		const art = artOf(-8282);
		const held = createImage(120, 16);
		for (const x of run(31, 89)) paste(held, columnsOf(art, 31), x, 0);
		paste(held, columnsOf(art, ...run(0, 31)), 0, 0);
		paste(held, columnsOf(art, ...run(32, 63)), 89, 0);
		const pressed = artOf(-8281);
		paste(held, crop(pressed, { x: 0, y: 0, w: 15, h: 16 }), 0, 0);
		paste(held, crop(pressed, { x: 32, y: 0, w: 16, h: 16 }), 120 - 31, 0);
		paste(held, artOf(-10206), 31, 0);
		const up = double.draw("horizontal-pressedUp", 120, 16);
		expect(up && differingPixels(up, held)).toBe(0);

		// No inactive form: the single strip, with one arrow at each end.
		const behind = double.draw("horizontal-inactive", 120, 16);
		expect(
			behind &&
				differingPixels(
					behind,
					drawStrip(stripFromArt(artOf(-8288), "x"), 120),
				),
		).toBe(0);
		expect(double.draw("normal", 120, 16)).toBeNull();
		expect(small.draw("vertical-normal", 16, 90)).toBeNull();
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

it("lists the four rows, and converts them with the other parts", () => {
	expect(SCROLL_BAR_ROWS.map(({ part }) => part)).toEqual([
		"scroll-bar.horizontal",
		"scroll-bar.vertical",
		"scroll-bar.small",
		"scroll-bar.double",
	]);
	const [horizontal, vertical, small, double] = SCROLL_BAR_ROWS;
	expect(horizontal.unused).toEqual({ ghost: -8271 });
	expect(vertical.unused).toEqual({ ghost: -8272 });
	// Four strips and two thumbs for each bar.
	expect(small.forms).toEqual({
		"horizontal-inactive": -8270,
		"horizontal-fits": -8269,
		"horizontal-normal": -8268,
		"horizontal-pressed": -8267,
		"horizontal-thumb": -8250,
		"horizontal-thumbPressed": -8249,
		"vertical-inactive": -8262,
		"vertical-fits": -8261,
		"vertical-normal": -8260,
		"vertical-pressed": -8259,
		"vertical-thumb": -8252,
		"vertical-thumbPressed": -8251,
	});
	expect(small.unused).toEqual({
		"vertical-ghost": -8254,
		"horizontal-ghost": -8253,
	});
	expect(Object.values(double.forms).toSorted()).toEqual(
		DOUBLE_FORMS.toSorted(),
	);
	expect(double.unused).toEqual({});
	expect(PARTS).toContainEqual({
		rows: SCROLL_BAR_ROWS,
		convert: convertScrollBars,
	});
});
