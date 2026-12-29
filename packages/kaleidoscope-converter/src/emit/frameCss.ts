import type { Check } from "../check.ts";
import { type FillPlace, fillLayer } from "../models/fills.ts";
import {
	type Fill,
	type FrameState,
	type Run,
	type Side,
	tiledFill,
	type Widget,
	type WindowModel,
} from "../models/frame.ts";
import type { WindowRow } from "../parts.ts";
import { createImage, type Image, paste } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import type { ArtStore, Rules } from "./sheet.ts";

/** One kind of window, as the core marks it. */
export interface WindowKind {
	/** What the core's window element of the kind matches. */
	selector: string;
	/**
	 * Whether a title bar shows for the kind. The core renders one for every
	 * window, and Platinum hides that of a dialog or an alert that cannot be
	 * moved.
	 */
	titleBar: boolean;
	/**
	 * Where its title bar is: on top when it is not given, or down its left
	 * side. The bar is then a clear column over the frame's left side, and the
	 * window gives up its width when it is collapsed.
	 */
	titleSide?: "top" | "left";
}

/** Keeps a picture under its name; `null` for one with no pixels. */
export type Keep = (name: string, image: Image) => string | null;

type Axis = "x" | "y";

/** Where a side is in the box it is a background of. */
interface Place {
	axis: Axis;
	/** Where a piece of the side is across it, by the piece's thickness. */
	across: (thickness: number) => string;
	/** The pixels from the box's start to the side's. */
	offset: number;
	/** The box that the fills are placed in, and clipped to. */
	box: "border-box" | "content-box";
	/** The pixels from that box's start to the fills, and from them to its end. */
	start: number;
	end: number;
}

const BAR = " > .classicyWindowTitleBar";
const TITLE = `${BAR} .classicyWindowTitle`;
const LEFT = `${BAR} .classicyWindowTitleLeft`;
const RIGHT = `${BAR} .classicyWindowTitleRight`;
const CENTER = `${BAR} .classicyWindowTitleCenter`;
const TEXT = `${BAR} .classicyWindowTitleText`;
const ICON = `${BAR} .classicyWindowIcon`;
const CONTROL_BOX = `${BAR} .classicyWindowControlBox`;
const BOXES = ["Close", "Zoom", "Collapse"].map(
	(name) => `${BAR} .classicyWindow${name}Box`,
);
/** The control boxes that a frame can have, as the core marks them. */
const CONTROLS = ["close", "zoom", "collapse"] as const;
const CONTENTS = " > .classicyWindowContents";
const RESIZER = " > .classicyWindowResizer";
const MODAL_BAR = " > .classicyWindowTitleBarModal";
const MODAL_CONTENTS = " > .classicyWindowContentsModal";
const withPseudo = (parts: string[]) =>
	parts.flatMap((part) => [`${part}::before`, `${part}::after`]);

/** Whether a kind is a modal window, which the core gives parts of its own. */
const isModal = ({ selector }: WindowKind) =>
	selector.startsWith(".classicyWindow.classicyWindowModal");

/** Whether a kind is a utility window, whose bar and contents have sizes of their own. */
const isUtility = ({ selector }: WindowKind) =>
	selector.startsWith(".classicyWindow.classicyWindowUtility");

const isSideTitled = ({ titleSide }: WindowKind) => titleSide === "left";

/**
 * The padding above and below a modal window's contents, two border widths
 * each, which stays as the inner margin of the dialog.
 */
const MODAL_PADDING = 4;

/** The side of a proxy icon, and the pixels between it and the title's text. */
const ICON_SIZE = 16;
const ICON_GAP = 3;

/**
 * The height of a window's header strip, as Platinum lays it out: a control row
 * with a line of padding and a border line above it, and the same below.
 */
const HEADER_HEIGHT =
	"var(--control-row-height) + 4 * var(--window-border-size)";

/** One rule for the given parts of a window. */
export const rule = (
	window: string,
	parts: string[],
	...declarations: string[]
) =>
	`${parts.map((part) => window + part).join(",\n")} { ${declarations.map((each) => `${each};`).join(" ")} }`;

const lengthOf = (run: Run | null) => run?.length ?? 0;
const total = (runs: Run[]) => runs.reduce((sum, run) => sum + run.length, 0);
const atStart = () => "0";
const pixels = (length: number) => (length === 0 ? "0" : `${length}px`);
/** The whole length less some pixels. */
const allBut = (length: number) => {
	if (length === 0) return "100%";
	return `calc(100% ${length > 0 ? "-" : "+"} ${Math.abs(length)}px)`;
};

/**
 * The length of fill `i` of `count` that share the box less `taken` pixels:
 * equal shares, with the remainder on the last ones, as `fillLengths` has them.
 * The quarter pixel changes no share: Chromium divides by three a little short,
 * and would round a whole number of pixels down to the one before.
 */
const share = (taken: number, count: number, i: number) =>
	`round(down, calc((100% - ${taken}px + ${i}.25px) / ${count}), 1px)`;

/** The place after `count` of the `of` fills that share the box, and `extra`. */
function after(taken: number, of: number, count: number, extra: number) {
	const shares = Array.from({ length: count }, (_, i) => share(taken, of, i));
	if (count === 0) return pixels(extra);
	return `calc(${[...shares, ...(extra === 0 ? [] : [`${extra}px`])].join(" + ")})`;
}

/**
 * The `flex` of the longer of the two areas beside a centered title: the one
 * before it, unless `lean` is negative. The browser halves the room left, and
 * the core's rounding takes a half pixel off. A content of even width has one
 * pixel more before the title, as `roomBefore` has it, or one less after it, so
 * that the shorter area gets no room in a full bar.
 *
 * The percentage is of the bar between its ends, `narrower` pixels less than
 * the content. Half a pixel is added and taken away again: a width that a
 * browser has a little short would else wrap to nearly 2. The first declaration
 * is for a browser without `mod()`, where a title of odd width can be a pixel
 * off.
 */
function longerArea(lean: number, narrower: number): string[] {
	const [least, shift] = lean < 0 ? [-lean - 1, 0] : [lean, 1];
	const phase = 0.5 + Math.abs((narrower + shift) % 2);
	return [
		`flex: 1 1 ${Math.abs(lean)}px`,
		`flex: 1 1 calc(${least - 0.5}px + mod(100% + ${phase}px, 2px))`,
	];
}

/** A side's pieces as layers of a `background`, the ends over the fills. */
export function sideLayers(
	side: Side,
	{ axis, across, offset, box, start, end }: Place,
	name: string,
	keep: Keep,
): string[] {
	/** A piece's layer, unless its picture has no pixels. */
	const layer = (
		piece: string,
		{ image }: Run | Fill,
		layerOf: (url: string, across: string) => string,
	) => {
		const url = keep(`${name}-${piece}`, image);
		const thickness = axis === "x" ? image.height : image.width;
		return url ? [layerOf(url, across(thickness))] : [];
	};
	const runLayer = (piece: string, run: Run, along: string, clip: string) =>
		layer(piece, run, (url, across) => {
			const place = axis === "x" ? `${along} ${across}` : `${across} ${along}`;
			return `${url} ${place} no-repeat ${clip}`;
		});
	const placeFill = (
		piece: string,
		fill: Fill,
		place: Omit<FillPlace, "across">,
	) =>
		layer(
			piece,
			fill,
			(url, across) =>
				`${fillLayer(fill, url, axis, { ...place, across })} ${box}`,
		);

	const { lead, trail, between, fills } = side;
	const ends = [
		...(lead ? runLayer("lead", lead, pixels(offset), "border-box") : []),
		...(trail ? runLayer("trail", trail, "100%", "border-box") : []),
	];
	// A percentage of a place is of the box less the piece that it is for. So
	// each place is counted from the room that the other pieces share.
	const fixed = start + end + total(between);
	const count = fills.length;
	if (count === 1)
		return [
			...ends,
			...placeFill("fill", fills[0], {
				start: pixels(start),
				end: allBut(end),
				length: allBut(fixed),
			}),
		];

	const before = (i: number) => start + total(between.slice(0, i));
	return [
		...ends,
		...between.flatMap((run, i) =>
			runLayer(
				`between-${i + 1}`,
				run,
				after(fixed - run.length, count, i + 1, before(i)),
				box,
			),
		),
		// Tiles would run over the whole box. Beside other fills they are drawn
		// stretched, as `asPageDraws` has them.
		...fills.flatMap((fill, i) => {
			const place = after(fixed, count - 1, i, before(i));
			return placeFill(
				`fill-${i + 1}`,
				fill.mode === "solid" ? fill : { ...fill, mode: "stretch" },
				{ start: place, end: place, length: share(fixed, count, i) },
			);
		}),
	];
}

/**
 * A `background` of the layers. One that needs `round()` follows the same one
 * without it, for a browser that does not have the function.
 */
export function background(layers: string[]): string[] {
	if (layers.length === 0) return ["background: none"];
	const exact = layers.join(", ");
	const plain = exact.replace(/round\(down, (.+?), 1px\)/g, "$1");
	return [
		...(plain === exact ? [] : [`background: ${plain}`]),
		`background: ${exact}`,
		"image-rendering: pixelated",
	];
}

/**
 * A tiled side with its two ends lengthened by tiles of its own. A browser
 * clips every side of an element to the same box, which the longest ends give.
 */
function lengthened(side: Side, fill: Fill, atLead: number, atTrail: number) {
	const { period, image: tile } = fill;
	const longer = (run: Run | null, by: number, atEnd: boolean): Run | null => {
		if (by === 0) return run;
		const length = lengthOf(run) + by;
		const image = createImage(run?.image.width ?? tile.width, length);
		if (atEnd)
			for (let y = by - period; y > -period; y -= period)
				paste(image, tile, 0, y);
		else
			for (let y = lengthOf(run); y < length; y += period)
				paste(image, tile, 0, y);
		if (run) paste(image, run.image, 0, atEnd ? by : 0);
		return { image, length };
	};
	return {
		...side,
		lead: longer(side.lead, atLead, false),
		trail: longer(side.trail, atTrail, true),
	};
}

/** The top side as one plain side, for a window that draws it with no title. */
const plainTop = ({ top }: FrameState): Side => {
	const middle = top.before ?? top.after;
	return {
		lead: top.lead,
		trail: top.trail,
		fills: middle?.fills ?? [],
		between: middle?.between ?? [],
	};
};

/** What the window's `::after` draws of its frame. */
interface Upright {
	/** The top side, on the window itself and not on its title bar. */
	top: boolean;
	/**
	 * The left and right sides between the top one and the bottom one, or over
	 * the whole height of a window that is nothing else.
	 */
	sides: "none" | "between" | "whole";
}

/** The window's `::after`: its two sides, and a top side with no title. */
function uprightRule(
	window: string,
	state: FrameState,
	draws: Upright,
	keep: Keep,
): string {
	const { insets } = state;
	const whole = draws.sides === "whole";
	const above = draws.top ? insets.top : 0;
	const top = draws.top ? plainTop(state) : null;
	const sides = (["left", "right"] as const).flatMap((edge) => {
		const side = draws.sides === "none" ? null : state[edge];
		return side ? [{ edge, side, tiled: tiledFill(side) }] : [];
	});

	// The padding clips tiles. Those of the two sides need it above and below;
	// where neither has any, those of the top side get it left and right.
	const tiledSides = sides.filter(({ tiled }) => tiled);
	const topClips = tiledFill(top) !== null && tiledSides.length === 0;
	const longest = (end: "lead" | "trail") =>
		Math.max(
			0,
			...(tiledSides.length > 0 ? tiledSides : sides).map(({ side }) =>
				lengthOf(side[end]),
			),
		);
	const padding = topClips
		? {
				top: 0,
				right: lengthOf(top?.trail ?? null),
				bottom: 0,
				left: lengthOf(top?.lead ?? null),
			}
		: {
				top: above + longest("lead"),
				right: 0,
				bottom: longest("trail"),
				left: 0,
			};

	const topLayers = top
		? sideLayers(
				top,
				{
					axis: "x",
					across: atStart,
					offset: 0,
					...(topClips
						? { box: "content-box", start: 0, end: 0 }
						: {
								box: "border-box",
								start: lengthOf(top.lead),
								end: lengthOf(top.trail),
							}),
				},
				"top",
				keep,
			)
		: [];
	const sideLayersOf = ({ edge, side, tiled }: (typeof sides)[number]) => {
		const start = above + lengthOf(side.lead) - padding.top;
		const end = lengthOf(side.trail) - padding.bottom;
		const clipped = tiled !== null || (start === 0 && end === 0);
		return sideLayers(
			tiled ? lengthened(side, tiled, -start, -end) : side,
			{
				axis: "y",
				across: (thickness) =>
					edge === "left" ? "0" : allBut(insets.right - thickness),
				offset: above,
				...(clipped
					? { box: "content-box", start, end }
					: {
							box: "border-box",
							start: above + lengthOf(side.lead),
							end: lengthOf(side.trail),
						}),
			},
			edge,
			keep,
		);
	};
	return pseudoRule(
		window,
		"::after",
		[
			`top: ${draws.top || whole ? "0" : `${insets.top}px`}`,
			`bottom: ${whole ? "0" : `${insets.bottom}px`}`,
			`padding: ${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px`,
		],
		[...topLayers, ...sides.flatMap(sideLayersOf)],
	);
}

/** The window's `::before`: its bottom side. */
function bottomRule(window: string, state: FrameState, keep: Keep): string {
	const { bottom, insets } = state;
	return pseudoRule(
		window,
		"::before",
		[
			"bottom: 0",
			`height: ${insets.bottom}px`,
			`padding: 0 ${lengthOf(bottom?.trail ?? null)}px 0 ${lengthOf(bottom?.lead ?? null)}px`,
		],
		bottom
			? sideLayers(
					bottom,
					{
						axis: "x",
						across: atStart,
						offset: 0,
						box: "content-box",
						start: 0,
						end: 0,
					},
					"bottom",
					keep,
				)
			: [],
	);
}

const pseudoRule = (
	window: string,
	pseudo: string,
	place: string[],
	layers: string[],
) =>
	layers.length === 0
		? rule(window, [pseudo], "content: none")
		: rule(
				window,
				[pseudo],
				'content: ""',
				"position: absolute",
				"z-index: -1",
				"box-sizing: border-box",
				"pointer-events: none",
				"left: 0",
				"right: 0",
				...place,
				...background(layers),
			);

/**
 * The box of a window whose title bar is down its left side, and the frame,
 * which is all on the window itself. `sidesAlone` is a collapsed window with
 * art of its own, which is nothing but its left and right sides.
 */
function sideTitledRules(
	window: string,
	state: FrameState,
	collapsed: boolean,
	sidesAlone: boolean,
	keep: Keep,
): string[] {
	const { top, right, bottom, left } = state.insets;
	return [
		...(collapsed
			? [
					rule(
						window,
						[""],
						`width: ${left + right}px`,
						`padding: ${top}px 0 ${bottom}px 0`,
					),
				]
			: [
					rule(
						window,
						[""],
						`padding: ${top}px ${right}px ${bottom}px 0`,
						"background: none",
						"--window-contents-chrome-height: 0px",
						`--window-contents-header-chrome-height: calc(0px + ${HEADER_HEIGHT})`,
					),
					rule(window, [CONTENTS], "margin: 0", "border: 0", "height: auto"),
				]),
		bottomRule(window, state, keep),
		uprightRule(
			window,
			state,
			sidesAlone
				? { top: false, sides: "whole" }
				: { top: true, sides: "between" },
			keep,
		),
	];
}

/** The window's own box, and the sides that it draws itself. */
function windowRules(
	window: string,
	state: FrameState,
	collapsed: boolean,
	kind: WindowKind,
	keep: Keep,
): string[] {
	const { titleBar } = kind;
	const { top, right, bottom, left } = state.insets;
	const height = `${top + bottom}px`;
	return [
		collapsed
			? rule(
					window,
					[""],
					`height: ${height}`,
					`--window-collapsed-height: ${height}`,
					`padding: 0 ${right}px 0 ${left}px`,
				)
			: rule(
					window,
					[""],
					`padding: ${titleBar ? "0" : `${top}px`} ${right}px ${bottom}px ${left}px`,
					"background: none",
					`--window-contents-chrome-height: ${titleBar ? top : 0}px`,
					`--window-contents-header-chrome-height: calc(${titleBar ? top : 0}px + ${HEADER_HEIGHT})`,
				),
		// Platinum sizes these contents without the property above. Its height
		// for a window with no title bar fits as it is.
		...(isModal(kind) && titleBar && !collapsed
			? [
					rule(
						window,
						[MODAL_CONTENTS],
						`height: calc(100% - ${top}px - ${MODAL_PADDING}px)`,
					),
				]
			: []),
		...(isUtility(kind) && !collapsed
			? [
					rule(
						window,
						[CONTENTS],
						"margin: 0",
						"border: 0",
						`height: calc(100% - ${titleBar ? top : 0}px)`,
					),
					rule(
						window,
						[`${CONTENTS}WithHeader`],
						"height: calc(100% - var(--window-contents-header-chrome-height))",
					),
				]
			: []),
		bottomRule(window, state, keep),
		uprightRule(
			window,
			state,
			{
				top: !titleBar || state.top.title === null,
				sides: collapsed ? "none" : "between",
			},
			keep,
		),
	];
}

/**
 * The title's proxy icon, which the core renders between the area before the
 * title and its text. It takes no room of its own: the title's art is drawn
 * once, on the text's box, and the icon lies on it before the text.
 */
export function iconRules(
	window: string,
	{ insets, titleRect, top }: FrameState,
): string[] {
	// The text of a bar with no place for a title does not show either.
	if (!top.title) return [rule(window, [ICON], "display: none")];
	const size = Math.min(ICON_SIZE, insets.top);
	const centered = titleRect.y + Math.floor((titleRect.h - size) / 2);
	const above = Math.min(Math.max(0, centered), insets.top - size);
	const before = lengthOf(top.title.capBefore);
	return [
		rule(
			window,
			[ICON],
			"z-index: 1",
			"box-sizing: border-box",
			"flex: none",
			`width: ${size}px`,
			`height: ${size}px`,
			`margin: ${above}px -${before + size}px 0 ${before}px`,
			"padding: 0",
		),
		rule(
			window,
			[`${ICON} + .classicyWindowTitleText > p`],
			`margin-left: ${size + ICON_GAP}px`,
		),
	];
}

/**
 * The title bar and its parts. `pressed` is the window while it is active, or
 * `null` for the rules of an inactive one, whose boxes cannot be held down.
 */
function titleBarRules(
	window: string,
	pressed: string | null,
	state: FrameState,
	kind: WindowKind,
	keep: Keep,
): string[] {
	const { insets, titleRect, top, titleColor } = state;
	const utility = isUtility(kind);
	const { title } = top;
	const height = `height: ${insets.top}px`;
	const place: Place = {
		axis: "x",
		across: atStart,
		offset: 0,
		box: "border-box",
		start: 0,
		end: 0,
	};
	const sideOf = (rest: Partial<Side>): Side => ({
		lead: null,
		trail: null,
		fills: [],
		between: [],
		...rest,
	});
	const draw = (side: Side | null, name: string, at = place) =>
		background(side && title ? sideLayers(side, at, name, keep) : []);
	const lean = title?.lean ?? 0;
	const narrower =
		lengthOf(top.lead) + lengthOf(top.trail) - insets.left - insets.right;
	const shorter = ["flex: 1 1 0px"];
	const longer =
		title?.anchor === "center" ? longerArea(lean, narrower) : shorter;
	const leftFlex = title?.anchor === "start" ? ["flex: 0 0 0px"] : longer;

	return [
		rule(
			window,
			[BAR],
			"box-sizing: border-box",
			"position: relative",
			"display: flex",
			"column-gap: 0",
			height,
			`padding: 0 ${lengthOf(top.trail)}px 0 ${lengthOf(top.lead)}px`,
			`margin: 0 -${insets.right}px 0 -${insets.left}px`,
			// The least height of Platinum's own bar can be over the frame's.
			...(utility ? ["min-height: 0"] : []),
			...draw(sideOf({ lead: top.lead, trail: top.trail }), "top"),
		),
		...(utility ? [rule(window, [LEFT, RIGHT, CENTER], "min-width: 0")] : []),
		// The core moves the title to the nearest whole pixel, and half a pixel
		// up. Kaleidoscope takes it down: a quarter less rounds as it does.
		rule(window, [TITLE], height, "margin: 0", "left: -0.25px"),
		rule(window, [LEFT, RIGHT, CENTER], height, "margin: 0"),
		rule(
			window,
			[LEFT, RIGHT],
			"position: relative",
			"left: var(--classicy-title-snap, 0px)",
		),
		rule(window, [LEFT], ...(lean < 0 ? shorter : leftFlex)),
		rule(window, [RIGHT], ...(lean < 0 ? longer : shorter)),
		// An area can start or end half a pixel off, where an odd width is
		// halved. Its fill is in a box that is whole at both ends.
		rule(
			window,
			[`${LEFT}::before`, `${RIGHT}::before`],
			'content: ""',
			"position: absolute",
			"top: 0",
			"height: 100%",
			"margin: 0",
			"border: none",
			"box-shadow: none",
		),
		rule(
			window,
			[`${LEFT}::before`],
			"left: auto",
			"right: 0",
			"width: 100%",
			"width: round(down, 100%, 1px)",
			...draw(top.before, "top-before"),
		),
		rule(
			window,
			[`${RIGHT}::before`],
			"left: 0",
			"right: auto",
			"width: 100%",
			"width: round(up, 100%, 1px)",
			...draw(top.after, "top-after"),
		),
		rule(window, [`${LEFT}::after`, `${RIGHT}::after`], "content: none"),
		// The one band of a bar whose title is empty.
		rule(
			window,
			[CENTER],
			...(top.before
				? draw(top.before, "top-before")
				: draw(top.after, "top-after")),
		),
		rule(
			window,
			[TEXT],
			"box-sizing: border-box",
			// The areas beside it give up their room first, and only then is the
			// text cut: shrinking all three together would cut it too early.
			"flex: 0 0 auto",
			"max-width: 100%",
			height,
			`padding: 0 ${lengthOf(title?.capAfter ?? null)}px 0 ${lengthOf(title?.capBefore ?? null)}px`,
			// Each stack is led by a face drawn for the size of the kind's title.
			...(utility
				? [
						"align-items: flex-start",
						"font-family: var(--ui-font-chrome-small, var(--body-font)), sans-serif",
					]
				: ["font-family: var(--ui-font-chrome, var(--ui-font)), sans-serif"]),
			...(titleColor ? [`color: rgb(${titleColor.join(", ")})`] : []),
			...draw(
				title &&
					sideOf({
						lead: title.capBefore,
						trail: title.capAfter,
						fills: [title.plate],
					}),
				"title",
				{ ...place, box: "content-box" },
			),
		),
		rule(
			window,
			[`${TEXT} > p`],
			`margin-top: ${titleRect.y}px`,
			`height: ${titleRect.h}px`,
			`line-height: ${titleRect.h}px`,
		),
		...iconRules(window, state),
		...controlRules(window, pressed, state, kind, keep),
	];
}

/**
 * The title bar of a window that has it down its left side: a clear column
 * over the frame's left side. The core lays its parts out as one, with the
 * area the window is dragged by between the boxes, which are placed here.
 */
function sideBarRules(
	window: string,
	pressed: string | null,
	state: FrameState,
	kind: WindowKind,
	keep: Keep,
): string[] {
	const { insets, widgets } = state;
	/** How far the boxes that follow one end of the bar reach from it. */
	const reach = (end: Widget["pinnedY"]) =>
		Math.max(
			0,
			...widgets
				.filter(({ pinnedY }) => pinnedY === end)
				.map(({ rect, fromBottom }) =>
					end === "start" ? rect.y + rect.h : fromBottom + rect.h,
				),
		);
	return [
		rule(
			window,
			[BAR],
			"box-sizing: border-box",
			"position: relative",
			"display: flex",
			"row-gap: 0",
			"top: 0",
			"left: 0",
			`width: ${insets.left}px`,
			`min-width: ${insets.left}px`,
			"height: auto",
			"min-height: 0",
			"padding: 0",
			`margin: -${insets.top}px 0 -${insets.bottom}px 0`,
			"background: none",
		),
		rule(
			window,
			[TITLE],
			"align-self: stretch",
			"width: auto",
			"height: auto",
			// A box's height is left to drag a short window by.
			"min-height: var(--window-control-size)",
			`margin: ${pixels(reach("start"))} 0 ${pixels(reach("end"))}`,
		),
		rule(
			window,
			[CENTER],
			"width: auto",
			"min-width: 0",
			"height: auto",
			"margin: 0",
			"background: none",
		),
		...controlRules(window, pressed, state, kind, keep),
	];
}

/** The control boxes, each at its own place on the bar, and as it is pressed. */
function controlRules(
	window: string,
	pressed: string | null,
	{ widgets }: FrameState,
	kind: WindowKind,
	keep: Keep,
): string[] {
	const down = ({ rect, pinnedY, fromBottom }: Widget) => {
		if (!isSideTitled(kind)) return [`top: ${rect.y}px`];
		return pinnedY === "end"
			? ["top: auto", `bottom: ${fromBottom}px`]
			: [`top: ${rect.y}px`, "bottom: auto"];
	};
	return [
		rule(
			window,
			[CONTROL_BOX],
			"position: absolute",
			"box-sizing: border-box",
			"padding: 0",
			"margin: 0",
			"opacity: 1",
		),
		rule(window, BOXES, "width: 100%", "height: 100%"),
		rule(window, withPseudo(BOXES), "content: none"),
		...CONTROLS.flatMap((role) => {
			const control = `${BAR} [data-classicy-control="${role}"]`;
			const widget = widgets.find((each) => each.role === role);
			// The core renders each box that the window's props leave on. One that
			// the frame has no place for would be there to click, but not to see.
			// An inactive window, whose boxes seldom show, has those of an active
			// one, as in Platinum.
			if (!widget)
				return pressed ? [rule(window, [control], "display: none")] : [];
			const { rect, pinned, fromEnd, pressed: image } = widget;
			const url = pressed && keep(`${role}-pressed`, image);
			return [
				rule(
					window,
					[control],
					"display: block",
					...down(widget),
					...(pinned === "end"
						? ["left: auto", `right: ${fromEnd}px`]
						: [`left: ${rect.x}px`, "right: auto"]),
					`width: ${rect.w}px`,
					`height: ${rect.h}px`,
				),
				...(url
					? [
							rule(
								pressed,
								[`${control}:active`],
								`background: ${url} 0 0 no-repeat`,
								"image-rendering: pixelated",
							),
						]
					: []),
			];
		}),
	];
}

/** Takes away what Platinum paints on the parts of a window. */
const resetRules = (window: string, titleBar: boolean): string[] => [
	rule(window, [""], "border: 0", "box-shadow: none"),
	rule(window, withPseudo([""]), "inset: auto", "width: auto", "height: auto"),
	...(titleBar
		? [
				rule(window, [CONTROL_BOX], "box-shadow: none", "flex-shrink: 1"),
				rule(
					window,
					BOXES,
					"border: 0",
					"background: none",
					"box-sizing: content-box",
				),
				rule(window, [LEFT, RIGHT], "background: none"),
				rule(window, [TEXT], "will-change: auto"),
			]
		: [rule(window, [BAR], "display: none")]),
	rule(window, [CONTENTS], "border: 0", "box-shadow: none"),
];

/** Takes away what Platinum paints on the parts of a modal window only. */
const modalResetRules = (window: string): string[] => [
	rule(window, [""], "background: none"),
	rule(window, [MODAL_BAR], "background: none", "box-shadow: none"),
	rule(window, [MODAL_CONTENTS], "border-top: 0", "box-shadow: none"),
	rule(window, withPseudo([MODAL_BAR, MODAL_CONTENTS]), "content: none"),
];

/**
 * The model's checks for one kind of window. They compare the whole model with
 * Scriptoscope's drawing. A window that hides the title its frame has is drawn
 * without the title's art, so none of them holds for its page as exact.
 */
export function checksOf(model: WindowModel, kind: WindowKind): Check[] {
	const titled = [model.active, model.inactive].some(
		(state) => state?.top.title,
	);
	if (kind.titleBar || !titled) return model.checks;
	return model.checks.map((check) => ({
		reason: "it has a title, and its window shows none",
		...check,
		status: "approximate",
	}));
}

/**
 * The rules that draw one kind of window from its model, each under
 * `<scope> <kind.selector>`. `scope` is `scopeOf(id)`, and the pictures go into
 * `art`. A window with Kaleidoscope's built-in frame, or with no art, gives two
 * empty texts: it keeps Platinum's frame.
 */
export function frameRules(
	model: WindowModel,
	scope: string,
	kind: WindowKind,
	art: ArtStore,
): Rules {
	if (model.builtIn || !model.active) return { reset: "", scheme: "" };
	const window = `${scope} ${kind.selector}`;
	const { titleBar } = kind;
	const sideTitled = isSideTitled(kind);
	const barRules = sideTitled ? sideBarRules : titleBarRules;
	const keep =
		(form: string): Keep =>
		(name, image) =>
			image.width === 0 || image.height === 0
				? null
				: art.add(`${model.typeName}-${form}-${name}`, image);

	const rules: string[] = [];
	const add = (classes: string, form: string, state: FrameState | null) => {
		if (!state) return;
		const collapsed = classes.startsWith(".collapsed");
		rules.push(
			...(sideTitled
				? sideTitledRules(
						window + classes,
						state,
						collapsed,
						collapsed && model.collapsed !== null,
						keep(form),
					)
				: windowRules(window + classes, state, collapsed, kind, keep(form))),
		);
		// A window with no collapsed form keeps the bar it has open.
		if (titleBar && (!collapsed || model.collapsed))
			rules.push(
				...barRules(
					window + classes,
					classes.endsWith(".inactive") ? null : `${window}${classes}.active`,
					state,
					kind,
					keep(form),
				),
			);
	};
	add("", "active", model.active);
	add(".inactive", "inactive", model.inactive);
	if (model.collapsed) {
		add(".collapsed", "collapsed-active", model.collapsed.active);
		add(".collapsed.inactive", "collapsed-inactive", model.collapsed.inactive);
	} else if (titleBar) {
		add(".collapsed", "active", model.active);
		add(".collapsed.inactive", "inactive", model.inactive);
	}
	return {
		reset: [
			...resetRules(window, titleBar),
			...(isModal(kind) ? modalResetRules(window) : []),
			// The core's gray behind the title of a utility window.
			...(isUtility(kind) ? [rule(window, [TEXT], "background: none")] : []),
		].join("\n"),
		scheme: rules.join("\n"),
	};
}

/**
 * The rules of one kind's grow box, which lies on the corner of the content
 * area, in the bottom right as Platinum has it. A state the scheme has no art
 * for is drawn from the other state's. A kind with no art keeps Platinum's box,
 * moved to the same corner: where Platinum has it, it would cover the scheme's
 * frame. A window that keeps Platinum's frame gives two empty texts.
 */
export function growBoxRules(
	{ kind, growBox }: WindowRow,
	{ typeName, active, inactive }: WindowModel,
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Rules {
	if (!active) return { reset: "", scheme: "" };
	const window = `${scope} ${kind.selector}`;
	const [dimmed, lit] = (["inactive", "active"] as const).map((state, i) => {
		const image = growBox && source.element(growBox[i])?.image;
		return image ? { image, name: `${typeName}-${state}-grow-box` } : null;
	});
	const boxRule = (
		part: string,
		{ insets }: FrameState,
		box: { image: Image; name: string } | null,
	) =>
		rule(
			window,
			[part],
			`right: ${pixels(insets.right)}`,
			`bottom: ${pixels(insets.bottom)}`,
			...(box
				? [
						`width: ${box.image.width}px`,
						`height: ${box.image.height}px`,
						`background: ${art.add(box.name, box.image)} 0 0 no-repeat`,
						"image-rendering: pixelated",
					]
				: [
						"width: var(--window-scrollbar-size)",
						"height: var(--window-scrollbar-size)",
					]),
		);
	return {
		reset:
			lit || dimmed
				? rule(window, [`${RESIZER}::before`], "content: none")
				: "",
		scheme: [
			boxRule(RESIZER, active, lit ?? dimmed),
			boxRule(
				`${RESIZER}.classicyWindowResizerDimmed`,
				inactive ?? active,
				dimmed ?? lit,
			),
		].join("\n"),
	};
}
