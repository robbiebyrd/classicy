import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { Page } from "playwright";
import { CHECK_SIZES } from "../src/check.ts";
import type { Conversion } from "../src/convert.ts";
import { drawFill, layOver } from "../src/models/fills.ts";
import { fitFrameState } from "../src/models/frame.ts";
import {
	drawPopupWindow,
	plateWidth,
	popupTabOf,
} from "../src/parts/popupWindow.ts";
import { POPUP_ROW, WINDOW_ROWS, type WindowRow } from "../src/parts.ts";
import {
	createImage,
	crop,
	differingPixels,
	encodePng,
	type Image,
	paste,
	type Rect,
} from "../src/pixels.ts";
import type { SchemeSource } from "../src/read.ts";
import {
	BOX_ROLES,
	type BoxRole,
	type FrameSamples,
	sampleAnyWindow,
} from "../src/sample.ts";
import { CHECK_FILLS, FILL_THICKNESS } from "./host/checkFills.ts";
import {
	type BrowserName,
	chosenParts,
	controlsQuery,
	convertFile,
	type Host,
	openHost,
	REFERENCE_SCHEME,
	requireBuiltCore,
	shoot,
	WINDOW_STATES,
	type WindowState,
	WORK,
	windowQuery,
	windowRow,
	windowSamples,
	ZOOM_PART,
	zoomPages,
} from "./lib/hostPage.ts";

// Shoots a converted package in a browser and compares each window with
// Scriptoscope's drawing, and each fill and control with its model's:
//   node scripts/checkPixels.ts [--scheme <file>] [--part <name>]...
//     [--browser chromium|firefox] [--keep] [--boxes] [--arrows]
// Exits with 1 when a part reported as exact shows a different pixel or has a
// state that is not compared, a control is missing from the page, a fill
// differs, a control box cannot be pressed, a grow box lies on a small scroll
// arrow or a gesture does not hold. --boxes checks the control boxes only, and
// the windows that lack one, and --arrows the small scroll arrows only.

const OUT = join(WORK, "out");
const TARGET = ".hostTarget";
const TITLE_TEXT = `${TARGET} > .classicyWindowTitleBar .classicyWindowTitleText`;
/** The window that is also shot with an icon, a header and a tight title. */
const FORMS_PART = "window.document";
/**
 * The titles of the windows. In each font, and beside an icon too, the width of
 * one of them is odd and that of the other even: a scheme rounds each its own
 * way.
 */
const TITLES = ["Untitled", "Untitled folder"];
/** A title that no bar has room for at the smallest of the check sizes. */
const LONG_TITLE = "A title that is too long for a window as small as this one";
/** The window the gestures are made on. */
const GESTURE_PART = "window.document";
const GESTURE_SIZE = [405, 300] as const;
/** The states that no page can show: the core has no disabled front tab. */
const NOT_SHOWN = ["tabs.large|frontDisabled", "tabs.small|frontDisabled"];
/** The color under the controls, `[data-check-ground]` of the host. */
const GROUND = [255, 0, 254, 255];

const say = (line: string) => process.stdout.write(`${line}\n`);

/** The page's drawing of one thing at one size, and what it should be. */
interface Shot {
	name: string;
	shown: Image;
	/** Clear where nothing is compared. */
	reference: Image;
	masks?: Rect[];
}

interface Compared {
	compared: number;
	/** The pixels that the reference leaves clear or a mask covers. */
	leftOut: number;
	different: number;
}

/** The pixels that are compared; the rest is made clear. */
function comparedOnly(shown: Image, reference: Image, masks: Rect[]): Image {
	const kept = createImage(shown.width, shown.height);
	kept.data.set(shown.data);
	for (let i = 0; i < reference.data.length; i += 4)
		if (reference.data[i + 3] === 0) kept.data.fill(0, i, i + 4);
	for (const { x, y, w, h } of masks) paste(kept, createImage(w, h), x, y);
	return kept;
}

/** The pixels that differ, in red on white. */
function differenceOf(a: Image, b: Image): Image {
	const drawn = createImage(a.width, a.height);
	for (let y = 0; y < a.height; y++)
		for (let x = 0; x < a.width; x++) {
			const at = { x, y, w: 1, h: 1 };
			const differs = differingPixels(crop(a, at), crop(b, at)) > 0;
			drawn.data.set(
				differs ? [255, 0, 0, 255] : [255, 255, 255, 255],
				(y * a.width + x) * 4,
			);
		}
	return drawn;
}

function compare(shot: Shot, keep: boolean): Compared {
	const { name, shown, reference, masks = [] } = shot;
	const sameSize =
		shown.width === reference.width && shown.height === reference.height;
	let result: Compared;
	let difference: Image | null = null;
	if (sameSize) {
		const page = comparedOnly(shown, reference, masks);
		const wanted = comparedOnly(reference, reference, masks);
		let compared = 0;
		for (let i = 3; i < wanted.data.length; i += 4)
			if (wanted.data[i] !== 0) compared++;
		const different = differingPixels(page, wanted);
		const leftOut = wanted.data.length / 4 - compared;
		result = { compared, leftOut, different };
		if (keep || different > 0) difference = differenceOf(page, wanted);
	} else {
		say(
			`  ${name}: ${shown.width} by ${shown.height} pixels in the page, not ${reference.width} by ${reference.height}`,
		);
		const different = differingPixels(shown, reference);
		result = { compared: different, leftOut: 0, different };
	}
	if (keep || result.different > 0) {
		mkdirSync(OUT, { recursive: true });
		const file = join(OUT, name.replaceAll("|", "-"));
		writeFileSync(`${file}.classicy.png`, encodePng(shown));
		writeFileSync(`${file}.reference.png`, encodePng(reference));
		if (difference) writeFileSync(`${file}.diff.png`, encodePng(difference));
	}
	return result;
}

/**
 * The box of an element, on whole pixels. One that lies between them is said:
 * a browser blends its edges, and the comparison shows that.
 */
async function boxOf(page: Page, selector: string): Promise<Rect> {
	const { x, y, w, h } = await page
		.locator(selector)
		.first()
		.evaluate((element) => {
			const box = element.getBoundingClientRect();
			return { x: box.x, y: box.y, w: box.width, h: box.height };
		});
	if (![x, y, w, h].every(Number.isInteger))
		say(`  ${selector} is not on whole pixels: ${w} by ${h} at ${x}, ${y}`);
	const [left, top] = [Math.round(x), Math.round(y)];
	return {
		x: left,
		y: top,
		w: Math.round(x + w) - left,
		h: Math.round(y + h) - top,
	};
}

const checkOf = (name: string) => `[data-check="${name}"]`;

/** Every fill the page draws, against `drawFill`. The count that differ. */
async function checkFills(host: Host, keep: boolean): Promise<number> {
	const page = await host.page("show=fills");
	let wrong = 0;
	try {
		for (const { name, fill, axis, length } of CHECK_FILLS) {
			const shown = await shoot(page, await boxOf(page, checkOf(name)));
			const reference = drawFill(fill, length, FILL_THICKNESS, axis);
			const { different } = compare({ name, shown, reference }, keep);
			if (different === 0) continue;
			wrong++;
			say(`${name}: ${different} pixels different`);
		}
	} finally {
		await page.context().close();
	}
	say(`fills: ${CHECK_FILLS.length} drawn, ${wrong} different`);
	return wrong;
}

/** One line for a part's state, over all its sizes. */
function sayState(
	name: string,
	status: string,
	sizes: string[],
	results: Compared[],
): number {
	const total = (key: keyof Compared) =>
		results.reduce((sum, result) => sum + result[key], 0);
	const different = total("different");
	say(
		`${name}: ${status}, ${total("compared")} pixels compared, ${different} different (${sizes.join(", ")})`,
	);
	return different;
}

/**
 * Scriptoscope's drawings of a window that lacks some boxes. One with no
 * collapsed form is drawn from its open one: Kaleidoscope draws it so.
 */
function samplesOf(
	source: SchemeSource,
	row: WindowRow,
	state: WindowState,
	lacks: readonly BoxRole[] = [],
): FrameSamples | null {
	const { windowType, collapsedType } = row;
	const types = source.loaded.manifest.windowTypes;
	const rollsUp =
		state === "collapsed" && collapsedType !== null && !types[collapsedType];
	const samples = rollsUp ? null : windowSamples(source, row, state);
	if (samples ? lacks.length === 0 : !rollsUp) return samples;
	const sampled = sampleAnyWindow(
		source,
		samples?.typeName ?? windowType,
		samples?.state ?? "active",
		state === "collapsed",
		lacks,
	);
	return sampled && "samples" in sampled ? sampled.samples : null;
}

/** The boxes that the page's window has no element for. */
async function missingBoxes(page: Page): Promise<BoxRole[]> {
	const shown = await page
		.locator(`${TARGET} > .classicyWindowTitleBar > [data-classicy-control]`)
		.evaluateAll((boxes) =>
			boxes.map((box) => box.getAttribute("data-classicy-control")),
		);
	return BOX_ROLES.filter((role) => !shown.includes(role));
}

/**
 * The boxes that a window's page asks for: those of its active frame, since
 * Scriptoscope names none in an inactive one, and the collapse box that the page
 * rolls it up with, which the sheet hides where the frame has no place for it.
 */
function boxesOf(
	source: SchemeSource,
	row: WindowRow,
	state: WindowState,
): BoxRole[] {
	const shown = state === "inactive" ? "active" : state;
	const widgets = samplesOf(source, row, shown)?.a.widgets ?? [];
	return BOX_ROLES.filter(
		(role) =>
			widgets.some((widget) => widget.role === role) ||
			(state === "collapsed" && role === "collapse"),
	);
}

interface ShownWindow extends Compared {
	/**
	 * Whether the contents end where the frame's bottom side starts, and the
	 * title is cut where the scheme cuts it.
	 */
	fits: boolean;
	/** As it is shown, in pixels, with its icon; 0 for a window without one. */
	titleWidth: number;
}

/**
 * The width of a window's title with its icon: as the page shows it, and as it
 * would be with room for the whole text. The scheme is asked for the second: at
 * the width the page cut the title to, it would follow a wrong cut.
 */
async function titleWidths(
	page: Page,
): Promise<[shown: number, whole: number]> {
	const text = page.locator(`${TITLE_TEXT} > p`);
	if ((await text.count()) === 0) return [0, 0];
	return text.evaluate((p) => {
		// A proxy icon is part of the title: the text starts after it.
		const icon = Number.parseFloat(getComputedStyle(p).marginLeft);
		const { width } = p.getBoundingClientRect();
		const isCut = p.scrollWidth > p.clientWidth;
		return [
			Math.round(width + icon),
			Math.round((isCut ? p.scrollWidth : width) + icon),
		];
	});
}

/**
 * Shoots a window in one state at one size, as `extra` has its page. It is
 * compared with the drawing of a window that has the same boxes: the core gives
 * some kinds fewer than the page asks for.
 */
async function checkWindowAt(
	host: Host,
	source: SchemeSource,
	row: WindowRow,
	state: WindowState,
	samples: FrameSamples,
	size: readonly [width: number, height: number],
	extra: Record<string, string>,
	name: string,
	keep: boolean,
): Promise<ShownWindow> {
	const [width, height] = size;
	const boxes = boxesOf(source, row, state).join(",");
	const page = await host.page(
		windowQuery(row, state, size, samples, { boxes, ...extra }),
	);
	try {
		const drawn = samplesOf(source, row, state, await missingBoxes(page));
		if (!drawn) throw new Error(`${name} has no drawing`);
		const [titleWidth, wholeWidth] = await titleWidths(page);
		const { image, insets, titleRect } = drawn.compose(width, height, {
			titleWidthPx: wholeWidth,
		});
		const cutsAlike = titleWidth === titleRect.w;
		if (!cutsAlike)
			say(
				`  ${name}: the title is ${titleWidth}px wide in the page, not ${titleRect.w}px`,
			);
		const box = await boxOf(page, TARGET);
		// The window in front can lie over one whose frame is very wide.
		if (state === "inactive")
			await page.addStyleTag({
				content: ".classicyWindow.active { visibility: hidden; }",
			});
		const masks = [
			{
				x: insets.left,
				y: insets.top,
				w: width,
				h: state === "collapsed" ? 0 : height,
			},
			titleRect,
		];
		const shown = await shoot(page, box);
		const result = compare({ name, shown, reference: image, masks }, keep);
		if (state === "collapsed")
			return { ...result, fits: cutsAlike, titleWidth };

		const end = await page.locator(TARGET).evaluate((target) => {
			const inside = target.querySelectorAll(
				":scope > :is(.classicyWindowContents, .classicyWindowContentsModal, .classicyWindowHeader)",
			);
			const bottoms = [...inside].map(
				(element) => element.getBoundingClientRect().bottom,
			);
			return target.getBoundingClientRect().bottom - Math.max(...bottoms);
		});
		const endsAlike = end === insets.bottom;
		if (!endsAlike)
			say(
				`  ${name}: the contents end ${end}px above the window's bottom, not ${insets.bottom}px`,
			);
		return { ...result, fits: endsAlike && cutsAlike, titleWidth };
	} finally {
		await page.context().close();
	}
}

/** The pixels that differ, and one for each window that does not fit. */
const wrongIn = (results: ShownWindow[]) =>
	results.reduce((sum, { different, fits }) => sum + different + +!fits, 0);

/** Shoots a window in one state at every check size. The count that is wrong. */
async function checkWindow(
	host: Host,
	source: SchemeSource,
	part: string,
	state: WindowState,
	status: string,
	keep: boolean,
): Promise<number | null> {
	const row = windowRow(part);
	const samples = row && samplesOf(source, row, state);
	if (!row || !samples) return null;
	const titled = row.kind?.titleBar && samples.a.titleRect.w > 0;
	const sizes = CHECK_SIZES.map(([width, height]) => `${width}x${height}`);
	const all: ShownWindow[] = [];
	for (const title of titled ? TITLES : TITLES.slice(0, 1)) {
		const results: ShownWindow[] = [];
		for (const [i, size] of CHECK_SIZES.entries()) {
			const name = `${part}-${state}-${title.replaceAll(" ", "-")}-${sizes[i]}`;
			results.push(
				await checkWindowAt(
					host,
					source,
					row,
					state,
					samples,
					size,
					{ title },
					name,
					keep,
				),
			);
		}
		const widths = [...new Set(results.map((each) => each.titleWidth))];
		const shown = titled ? `, title ${widths.join(" or ")} wide` : "";
		sayState(`${part} ${state}${shown}`, status, sizes, results);
		all.push(...results);
	}
	if (titled) {
		const size = CHECK_SIZES[2];
		const result = await checkWindowAt(
			host,
			source,
			row,
			state,
			samples,
			size,
			{ title: LONG_TITLE },
			`${part}-${state}-long-title-${sizes[2]}`,
			keep,
		);
		sayState(`${part} ${state}, long title`, status, [sizes[2]], [result]);
		all.push(result);
	}
	if (titled && new Set(all.map((each) => each.titleWidth % 2)).size < 2)
		throw new Error(`the titles of ${part} are all of odd width, or all even`);
	return wrongIn(all);
}

/** The titles that a pop-up window is shot with, each on a tab as wide. */
const TAB_TITLES = [...TITLES, "i"];

/**
 * A pop-up window at every check size. Scriptoscope draws its tab at one width,
 * and what is beside it starts at its end: the model's top side is compared with
 * that drawing at that width, without the page, and the page's with the model's
 * at the width of its own title. The other sides are compared with
 * Scriptoscope's drawing, the two grow boxes with the pictures it draws there,
 * and a closed window, which it never draws, with the model. The count that is
 * wrong.
 */
async function checkPopup(
	host: Host,
	source: SchemeSource,
	status: string,
	keep: boolean,
): Promise<number> {
	const { part } = POPUP_ROW;
	const samples = windowSamples(source, POPUP_ROW, "active");
	const tab = samples && popupTabOf(samples);
	if (!tab) return 0;
	const state = fitFrameState(samples);
	const { insets, titleRect } = state;
	const plate = plateWidth(tab);
	const caps = tab.end - tab.left - plate;
	const topOf = (image: Image) =>
		crop(image, { x: 0, y: 0, w: image.width, h: insets.top });
	const tabRect = (titleWidth: number): Rect => ({
		x: tab.left,
		y: 0,
		w: caps + titleWidth,
		h: tab.height,
	});

	const results: Record<string, Compared[]> = {};
	const shot = (kind: string, name: string, each: Omit<Shot, "name">) => {
		const drawn = compare({ name: `${part}-${kind}-${name}`, ...each }, keep);
		results[kind] = [...(results[kind] ?? []), drawn];
	};
	let wrong = 0;
	const textX = tab.left + (tab.capBefore?.length ?? 0);
	for (const [width, height] of CHECK_SIZES)
		shot("model top", `${width}x${height}`, {
			shown: topOf(drawPopupWindow(state, tab, width, height, plate)),
			reference: topOf(samples.compose(width, height).image),
			masks: [titleRect, { ...titleRect, x: textX, w: plate }],
		});
	for (const size of CHECK_SIZES)
		for (const title of TAB_TITLES)
			for (const icon of ["off", "on"])
				for (const closed of [false, true]) {
					const [width, height] = size;
					const name = `${width}x${height}-${TAB_TITLES.indexOf(title)}-${icon}`;
					const page = await host.page(
						windowQuery(
							POPUP_ROW,
							closed ? "collapsed" : "active",
							size,
							samples,
							{ title, icon },
						),
					);
					try {
						const titleWidth = Math.round(
							await page
								.locator(`${TITLE_TEXT} > p`)
								.evaluate(
									(p) =>
										p.getBoundingClientRect().width +
										Number.parseFloat(getComputedStyle(p).marginLeft),
								),
						);
						const box = await boxOf(page, TARGET);
						const shown = await shoot(page, box);
						const drawn = drawPopupWindow(
							state,
							tab,
							width,
							height,
							titleWidth,
							closed,
						);
						if (closed) {
							shot("closed", name, { shown, reference: drawn });
							continue;
						}
						const own = tabRect(titleWidth);
						shot("tab", name, {
							shown: crop(shown, own),
							reference: crop(drawn, own),
						});
						const { image } = samples.compose(width, height);
						const reference = crop(image, {
							x: 0,
							y: 0,
							w: image.width,
							h: image.height,
						});
						paste(reference, topOf(drawn), 0, 0);
						const content = {
							x: insets.left,
							y: insets.top,
							w: width,
							h: height,
						};
						shot("frame", name, {
							shown,
							reference,
							masks: [content, own],
						});
						for (const corner of ["left", "right"]) {
							const at = await boxOf(
								page,
								`${TARGET} > [data-classicy-corner="top-${corner}"]`,
							);
							const inWindow = { ...at, x: at.x - box.x, y: at.y - box.y };
							shot("grow-box", `${name}-${corner}`, {
								shown: crop(shown, inWindow),
								reference: crop(image, inWindow),
							});
						}
						const end = await page
							.locator(`${TARGET} > .classicyWindowContents`)
							.evaluate((contents) => {
								const { bottom = 0 } =
									contents.parentElement?.getBoundingClientRect() ?? {};
								return bottom - contents.getBoundingClientRect().bottom;
							});
						if (end === insets.bottom) continue;
						wrong++;
						say(
							`  ${part}-${name}: the contents end ${end}px above the window's bottom, not ${insets.bottom}px`,
						);
					} finally {
						await page.context().close();
					}
				}
	const sizes = CHECK_SIZES.map(([width, height]) => `${width}x${height}`);
	for (const [kind, each] of Object.entries(results))
		wrong += sayState(`${part} ${kind}`, status, sizes, each);
	return wrong;
}

/** The room that a tight title leaves beside it; less than none cuts it. */
const TIGHT = [20, 12, 6, 1, 0, -1, -30];

/** The document window with a title's icon, a header strip and a tight title. */
async function checkWindowForms(
	host: Host,
	source: SchemeSource,
	status: string,
	keep: boolean,
): Promise<number> {
	const row = windowRow(FORMS_PART);
	if (!row) return 0;
	let wrong = 0;
	const check = async (
		form: string,
		state: WindowState,
		sizes: readonly (readonly [number, number])[],
		extra: Record<string, string>,
	) => {
		const samples = samplesOf(source, row, state);
		if (!samples) return;
		const results: ShownWindow[] = [];
		const names = sizes.map(([width, height]) => `${width}x${height}`);
		for (const [i, size] of sizes.entries()) {
			const name = `${FORMS_PART}-${state}-${form.replaceAll('"', "")}-${names[i]}`;
			results.push(
				await checkWindowAt(
					host,
					source,
					row,
					state,
					samples,
					size,
					extra,
					name,
					keep,
				),
			);
		}
		sayState(`${FORMS_PART} ${state}, ${form}`, status, names, results);
		wrong += wrongIn(results);
	};
	for (const state of WINDOW_STATES)
		for (const title of TITLES)
			await check(`icon and "${title}"`, state, CHECK_SIZES, {
				icon: "on",
				title,
			});
	for (const header of ["standard", "list", "status"])
		await check(`${header} header`, "active", CHECK_SIZES.slice(0, 2), {
			header,
		});

	const samples = samplesOf(source, row, "active");
	if (!samples) return wrong;
	for (const icon of ["off", "on"]) {
		const extra = { title: "A title that only just fits", icon };
		const [width, height] = CHECK_SIZES[3];
		const page = await host.page(
			windowQuery(row, "active", [width, height], samples, extra),
		);
		let free: number;
		try {
			free = await page
				.locator(TITLE_TEXT)
				.evaluate(
					(text) =>
						(text.parentElement?.clientWidth ?? 0) -
						text.getBoundingClientRect().width,
				);
		} finally {
			await page.context().close();
		}
		await check(
			icon === "on" ? "tight title and icon" : "tight title",
			"active",
			TIGHT.map((room) => [width - Math.round(free) + room, 120]),
			extra,
		);
	}
	return wrong;
}

/** The windows whose boxes are pressed: a wide one, and one with little room. */
const BOX_WINDOWS = [
	[TITLES[0], CHECK_SIZES[0]],
	[TITLES[1], CHECK_SIZES[2]],
] as const;

/** What lies over the center of an element; `null` when nothing does. */
function coverOf(element: Element): string | null {
	const { x, y, width, height } = element.getBoundingClientRect();
	const hit = document.elementFromPoint(x + width / 2, y + height / 2);
	if (element.contains(hit)) return null;
	return hit ? `<${hit.localName} class="${hit.className}">` : "nothing";
}

/**
 * Whether each control box that a window's frame has is what the pointer meets
 * at the box's center: no picture shows a part that lies over it. The count of
 * the boxes that are not.
 */
async function checkBoxes(
	host: Host,
	source: SchemeSource,
	part: string,
): Promise<number> {
	const row = windowRow(part);
	const open = row && samplesOf(source, row, "active");
	if (!row?.kind?.titleBar || !open) return 0;
	let wrong = 0;
	for (const state of ["active", "collapsed"] as const) {
		if (state === "collapsed" && row.collapsedType === null) continue;
		const samples = samplesOf(source, row, state) ?? open;
		const met: string[] = [];
		for (const [title, size] of BOX_WINDOWS) {
			const boxes = boxesOf(source, row, state).join(",");
			const page = await host.page(
				windowQuery(row, state, size, samples, { title, boxes }),
			);
			try {
				for (const { role } of samples.a.widgets) {
					const box = page.locator(
						`${TARGET} > .classicyWindowTitleBar [data-classicy-control="${role}"]`,
					);
					// The core gives a modal window no zoom box, and an alert none.
					if ((await box.count()) === 0) continue;
					const cover = await box.evaluate(coverOf);
					if (cover === null) {
						met.push(role);
						continue;
					}
					wrong++;
					say(
						`  ${part} ${state}, ${size.join("x")}: a press on the ${role} box meets ${cover}`,
					);
				}
			} finally {
				await page.context().close();
			}
		}
		say(
			`${part} ${state}: ${met.length} boxes can be pressed in ${BOX_WINDOWS.length} windows (${[...new Set(met)].join(", ") || "none"})`,
		);
	}
	return wrong;
}

/** The windows that never scroll: dialogs and alerts. */
const NO_BARS = ["movable-modal", "dialog", "alert", "movable-alert"].map(
	(name) => `window.${name}`,
);
const ARROW_WINDOW = [205, 150] as const;

/** What the pointer meets on the scroll arrows of a window, pixel by pixel. */
interface ArrowHits {
	/** Whether the bars are small: the scheme's own, or the core's of 7 pixels. */
	small: boolean;
	arrows: number;
	pixels: number;
	/** The pixels where it meets a grow box. */
	onGrowBox: number;
	/** The pixels that a grow box's own box covers. */
	underGrowBox: number;
	/** The pixels where it meets anything else. */
	elsewhere: number;
	/** The grow boxes with a picture of the scheme's that is cut off. */
	cut: number;
}

function arrowHits(window: Element): ArrowHits {
	const boxes = [
		...window.querySelectorAll(":scope > .classicyWindowResizer"),
	].map((each) => each.getBoundingClientRect());
	const hits = {
		small: window.matches(
			".classicyWindowSmallScrollBars, .classicyWindowUtility",
		),
		arrows: 0,
		pixels: 0,
		onGrowBox: 0,
		underGrowBox: 0,
		elsewhere: 0,
		cut: 0,
	};
	for (const each of window.querySelectorAll(
		":scope > .classicyWindowResizer",
	)) {
		const { backgroundImage, clipPath } = getComputedStyle(each);
		if (backgroundImage.startsWith("url(") && clipPath !== "none") hits.cut++;
	}
	for (const arrow of window.querySelectorAll(".classicyScrollBarArrow")) {
		const { left, top, right, bottom } = arrow.getBoundingClientRect();
		if (right > left && bottom > top) hits.arrows++;
		for (let y = Math.round(top); y < Math.round(bottom); y++)
			for (let x = Math.round(left); x < Math.round(right); x++) {
				hits.pixels++;
				if (
					boxes.some(
						(box) =>
							x >= box.left && x < box.right && y >= box.top && y < box.bottom,
					)
				)
					hits.underGrowBox++;
				const hit = document.elementFromPoint(x, y);
				if (arrow.contains(hit)) continue;
				if (hit?.matches(".classicyWindowResizer")) hits.onGrowBox++;
				else hits.elsewhere++;
			}
	}
	return hits;
}

/**
 * Whether a window's grow box keeps off its scroll arrows where the bars are
 * small, with one arrow at each end and with two. An arrow's last pixels can
 * still be the frame's, which the core lets a person drag by a strip that is
 * wider than some schemes' sides: they are counted and not wrong. Nor is what a
 * grow box covers of the normal bars that a scheme without small ones gives a
 * window that asks for them. The count of the windows that are wrong.
 */
async function checkArrows(
	host: Host,
	source: SchemeSource,
	row: WindowRow,
): Promise<number> {
	let wrong = 0;
	const samples = windowSamples(source, row, "active");
	const states: WindowState[] =
		row.part === "window.document" ? ["active", "inactive"] : ["active"];
	const headers = ["none", "standard", "status"];
	for (const state of states)
		for (const arrows of ["single", "double"])
			for (const header of headers) {
				const page = await host.page(
					windowQuery(row, state, ARROW_WINDOW, samples, {
						bars: "small",
						arrows,
						...(header !== "none" && { header }),
					}),
				);
				try {
					const met = await page.locator(TARGET).evaluate(arrowHits);
					const holds =
						met.arrows >= 4 &&
						met.cut === 0 &&
						(!met.small || (met.onGrowBox === 0 && met.underGrowBox === 0));
					if (!holds) wrong++;
					const verdict = met.small
						? "the grow box is off the arrows"
						: "not small in this scheme";
					say(
						`${row.part} ${state}, small bars, ${arrows} arrows, ${header} header: ${holds ? verdict : "THE GROW BOX IS ON AN ARROW OR CUT OFF"} (${met.arrows} arrows, ${met.pixels} pixels; ${met.underGrowBox} under it, ${met.onGrowBox} pressed as it, ${met.elsewhere} as something else; ${met.cut} grow boxes cut off)`,
					);
				} finally {
					await page.context().close();
				}
			}
	return wrong;
}

/**
 * A window without each choice of the boxes that its frame has a place for. The
 * count that is wrong.
 */
async function checkLacking(
	host: Host,
	source: SchemeSource,
	part: string,
	status: string,
	keep: boolean,
): Promise<number> {
	const row = windowRow(part);
	const open = row && samplesOf(source, row, "active");
	if (!row?.kind?.titleBar || !open) return 0;
	const boxes = boxesOf(source, row, "active");
	let wrong = 0;
	for (let choice = 0; choice < 2 ** boxes.length - 1; choice++) {
		const kept = boxes.filter((_, i) => choice & (1 << i));
		for (const state of WINDOW_STATES) {
			const samples = samplesOf(source, row, state);
			// The page rolls a window up with its collapse box.
			if (!samples || (state === "collapsed" && !kept.includes("collapse")))
				continue;
			const form = `boxes ${kept.join("+") || "none"}`;
			const results: ShownWindow[] = [];
			for (const [title, size] of BOX_WINDOWS)
				results.push(
					await checkWindowAt(
						host,
						source,
						row,
						state,
						samples,
						size,
						{ title, boxes: kept.join(",") },
						`${part}-${state}-${form.replace(" ", "-")}-${size.join("x")}`,
						keep,
					),
				);
			const names = BOX_WINDOWS.map(([, size]) => size.join("x"));
			sayState(`${part} ${state}, ${form}`, status, names, results);
			wrong += wrongIn(results);
		}
	}
	return wrong;
}

/** Whether a control lies whole in the contents of its window, if it has one. */
function isWhole(control: Element): boolean {
	const contents = control.closest(".classicyWindowContents");
	if (!contents) return true;
	const [inner, outer] = [control, contents].map((each) =>
		each.getBoundingClientRect(),
	);
	return (
		inner.left >= outer.left &&
		inner.top >= outer.top &&
		inner.right <= outer.right &&
		inner.bottom <= outer.bottom
	);
}

/**
 * One state of a control against its model. The count that is wrong. With
 * `press`, the control is held down, or what `press` selects in it: the page
 * is of no more use then.
 */
async function checkControl(
	page: Page,
	model: Conversion["models"][number],
	state: string,
	press: string | null,
	status: string,
	keep: boolean,
): Promise<number> {
	const { part } = model;
	const name = `${part}|${state}`;
	const element = page.locator(checkOf(name)).first();
	const box = await boxOf(page, checkOf(name));
	// What is past the window's contents is under its frame, and the shot
	// would be of that.
	if (!(await element.evaluate(isWhole)))
		throw new Error(
			`${part} ${state} does not fit in the page's window: make it larger`,
		);
	const drawn = model.draw(state, box.w, box.h);
	if (!drawn) {
		say(
			`${part} ${state}: ${status}, no drawing at ${box.w} by ${box.h}, not compared`,
		);
		return status === "exact" ? 1 : 0;
	}
	let reference = drawn;
	const onGround = await element.evaluate(
		(shot) => shot.closest("[data-check-ground]") !== null,
	);
	if (onGround) {
		reference = createImage(drawn.width, drawn.height);
		for (let i = 0; i < reference.data.length; i += 4)
			reference.data.set(GROUND, i);
		layOver(reference, drawn, 0, 0);
	}
	if (press !== null) {
		const pressed = press === "" ? element : element.locator(press).first();
		await pressed.hover();
		await page.mouse.down();
	}
	const shown = await shoot(page, box);
	const size = `${box.w}x${box.h}`;
	const result = compare(
		{ name: `${part}-${state}-${size}`, shown, reference },
		keep,
	);
	const different = sayState(`${part} ${state}`, status, [size], [result]);
	// The desktop's parts and a window's have no ground.
	if (!onGround && result.leftOut > 0)
		say(
			`  ${name}: ${result.leftOut} pixels that the model leaves clear are not compared`,
		);
	if (status !== "exact") return 0;
	if (result.compared > 0) return different;
	say(`  ${name}: exact, and nothing of it was compared`);
	return different + 1;
}

/**
 * The states of the converted controls of one page, each against its model. A
 * state that the page should show and does not is wrong, whatever its part's
 * status: the page is the same for every scheme.
 */
async function checkControls(
	host: Host,
	query: string,
	models: Conversion["models"],
	statusOf: (part: string) => string,
	keep: boolean,
): Promise<number> {
	const page = await host.page(query);
	let wrong = 0;
	try {
		for (const model of models)
			for (const state of model.states) {
				const { part } = model;
				const element = page.locator(checkOf(`${part}|${state}`)).first();
				if ((await element.count()) === 0) {
					say(`${part} ${state}: not on the page, not compared`);
					if (!NOT_SHOWN.includes(`${part}|${state}`)) wrong++;
					continue;
				}
				const press = await element.getAttribute("data-check-press");
				const status = statusOf(part);
				if (press === null) {
					wrong += await checkControl(page, model, state, null, status, keep);
					continue;
				}
				// Each press has a page of its own: under Playwright, Firefox gives
				// `:active` to no element for some presses after a page's first.
				const own = await host.page(query);
				try {
					wrong += await checkControl(own, model, state, press, status, keep);
				} finally {
					await own.context().close();
				}
			}
	} finally {
		await page.context().close();
	}
	return wrong;
}

/** Each zoom box for one direction, in each window that can have it. */
async function checkZoomBoxes(
	host: Host,
	source: SchemeSource,
	model: Conversion["models"][number],
	status: string,
	keep: boolean,
): Promise<number> {
	let wrong = 0;
	for (const state of model.states)
		for (const { part, pressed, query } of zoomPages(
			source,
			state,
			GESTURE_SIZE,
		)) {
			if (query === null) {
				say(`${model.part} ${state}: no ${part} to show it, not compared`);
				continue;
			}
			const page = await host.page(query);
			try {
				const zoomBox = `${TARGET} .classicyWindowZoomBox`;
				if ((await page.locator(zoomBox).count()) === 0) {
					say(`${model.part} ${state}: ${part} has no zoom box, not compared`);
					continue;
				}
				const box = await boxOf(page, zoomBox);
				const reference = model.draw(state, box.w, box.h);
				if (!reference) throw new Error(`no drawing of ${state}`);
				if (pressed) {
					await page.locator(zoomBox).hover();
					await page.mouse.down();
				}
				const shown = await shoot(page, box);
				const name = `${model.part}-${state}-${part}`;
				wrong += sayState(
					`${model.part} ${state} in ${part}`,
					status,
					[`${box.w}x${box.h}`],
					[compare({ name, shown, reference }, keep)],
				);
			} finally {
				await page.context().close();
			}
		}
	return wrong;
}

/** Waits until the window has kept its place and size for half a second. */
async function windowAtRest(page: Page): Promise<Rect> {
	let before = "";
	for (let still = 0, tries = 0; still < 5; tries++) {
		if (tries > 100) throw new Error("the window does not come to rest");
		await page.waitForTimeout(100);
		const now = JSON.stringify(await boxOf(page, TARGET));
		still = now === before ? still + 1 : 0;
		before = now;
	}
	return JSON.parse(before) as Rect;
}

/**
 * The gestures on the document window: a drag by the title, one by the grow
 * box, and a click on each control box that its frame has. The count that do
 * not hold.
 */
async function checkGestures(
	host: Host,
	source: SchemeSource,
): Promise<number> {
	const row = windowRow(GESTURE_PART);
	const samples = row && samplesOf(source, row, "active");
	if (!row || !samples) return 0;
	const page = await host.page(
		windowQuery(row, "active", GESTURE_SIZE, samples),
	);
	let wrong = 0;
	const hold = (gesture: string, holds: boolean, seen: string) => {
		if (!holds) wrong++;
		say(`gesture, ${gesture}: ${holds ? "holds" : "DOES NOT HOLD"} (${seen})`);
	};
	const text = ({ x, y, w, h }: Rect) => `${w}x${h} at ${x}, ${y}`;
	const middleOf = async (selector: string) => {
		const box = await page
			.locator(`${TARGET} ${selector}`)
			.first()
			.boundingBox();
		if (!box) throw new Error(`the window shows no ${selector}`);
		return [
			Math.floor(box.x + box.width / 2),
			Math.floor(box.y + box.height / 2),
		];
	};
	const drag = async (selector: string, byX: number, byY: number) => {
		const [x, y] = await middleOf(selector);
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x + 3, y + 2);
		await page.mouse.move(x + byX, y + byY, { steps: 5 });
		await page.mouse.up();
		return windowAtRest(page);
	};
	const has = (role: string) =>
		samples.a.widgets.some((widget) => widget.role === role);
	const press = async (role: string) => {
		const [x, y] = await middleOf(`[data-classicy-control="${role}"]`);
		await page.mouse.click(x, y);
	};
	try {
		const start = await windowAtRest(page);
		const moved = await drag(".classicyWindowTitleText", 37, 23);
		hold(
			"a drag by the title of (37, 23)",
			moved.x === start.x + 37 &&
				moved.y === start.y + 23 &&
				moved.w === start.w &&
				moved.h === start.h,
			`${text(start)}, then ${text(moved)}`,
		);

		// The box is pressed at its center and not moved yet: no jump.
		const [x, y] = await middleOf(".classicyWindowResizer");
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x + 1, y + 1);
		const nudged = await boxOf(page, TARGET);
		await page.mouse.move(x + 45, y + 31, { steps: 5 });
		await page.mouse.up();
		const grown = await windowAtRest(page);
		hold(
			"a drag of the grow box by (45, 31)",
			Math.abs(nudged.w - moved.w) <= 1 &&
				Math.abs(nudged.h - moved.h) <= 1 &&
				grown.w === moved.w + 45 &&
				grown.h === moved.h + 31 &&
				grown.x === moved.x &&
				grown.y === moved.y,
			`${text(moved)}, then ${text(grown)}`,
		);

		if (has("zoom")) {
			await press("zoom");
			const zoomed = await windowAtRest(page);
			await press("zoom");
			const restored = await windowAtRest(page);
			hold(
				"the zoom box, twice",
				zoomed.w * zoomed.h > grown.w * grown.h &&
					zoomed.w >= grown.w &&
					zoomed.h >= grown.h &&
					text(restored) === text(grown),
				`${text(grown)}, then ${text(zoomed)}, then ${text(restored)}`,
			);
		}

		if (has("collapse")) {
			await press("collapse");
			const shut = await windowAtRest(page);
			const frame = samplesOf(source, row, "collapsed") ?? samples;
			const { insets } = frame.a;
			const height = insets.top + insets.bottom;
			// A scheme can give a window that is rolled up other sides.
			const sidesOf = ({ a }: FrameSamples) => a.insets.left + a.insets.right;
			const width = grown.w - sidesOf(samples) + sidesOf(frame);
			hold(
				"the collapse box",
				shut.h === height && shut.w === width,
				`${text(shut)}; the frame is ${width}x${height}`,
			);
		}

		if (!has("close")) return wrong;
		await press("close");
		const gone = await page
			.locator(TARGET)
			.waitFor({ state: "detached", timeout: 5000 })
			.then(
				() => true,
				() => false,
			);
		hold("the close box", gone, gone ? "the window is gone" : "still there");
	} finally {
		await page.context().close();
	}
	return wrong;
}

async function main(): Promise<number> {
	const { values } = parseArgs({
		options: {
			scheme: { type: "string", default: REFERENCE_SCHEME },
			part: { type: "string", multiple: true },
			browser: { type: "string", default: "chromium" },
			keep: { type: "boolean", default: false },
			boxes: { type: "boolean", default: false },
			arrows: { type: "boolean", default: false },
		},
	});
	const { scheme, part: named, browser, keep, boxes, arrows } = values;
	if (browser !== "chromium" && browser !== "firefox")
		throw new Error(`--browser is chromium or firefox, not ${browser}`);
	requireBuiltCore();
	// A picture there is of this run.
	rmSync(OUT, { recursive: true, force: true });

	const { source, conversion } = await convertFile(scheme);
	let host: Host | null = null;
	try {
		const chosen = chosenParts(conversion, named);
		const { parts } = conversion.report;
		const statusOf = (part: string) =>
			parts.find((each) => each.part === part)?.status ?? "not reported";
		const models = conversion.models.filter(({ part }) => chosen(part));
		host = await openHost(conversion, { browser: browser as BrowserName });

		let wrong = 0;
		// Those with Platinum's frame too, whose grow box is the page's as well.
		if (!boxes)
			for (const row of WINDOW_ROWS)
				if (chosen(row.part) && !NO_BARS.includes(row.part))
					wrong += await checkArrows(host, source, row);
		if (arrows) {
			say(wrong === 0 ? "the arrows are clear" : "an arrow is covered");
			return wrong === 0 ? 0 : 1;
		}
		for (const { part } of models) {
			const status = statusOf(part);
			wrong += await checkBoxes(host, source, part);
			const lacking = await checkLacking(host, source, part, status, keep);
			if (status === "exact") wrong += lacking;
		}
		if (boxes) {
			if (!models.some(({ part }) => windowRow(part)?.kind?.titleBar))
				say("nothing checked: no title bar is of the scheme's own");
			else say(wrong === 0 ? "the boxes hold" : "a box is covered or differs");
			return wrong === 0 ? 0 : 1;
		}

		wrong += await checkFills(host, keep);
		for (const { part, reason } of parts)
			if (chosen(part) && !models.some((model) => model.part === part))
				say(
					`${part}: ${statusOf(part)}${reason ? `, ${reason}` : ""}; nothing to compare`,
				);
		for (const { part } of models) {
			if (!windowRow(part)) continue;
			if (part === POPUP_ROW.part) {
				const status = statusOf(part);
				const different = await checkPopup(host, source, status, keep);
				if (status !== "approximate") wrong += different;
				continue;
			}
			for (const state of WINDOW_STATES) {
				const status = statusOf(part);
				const different = await checkWindow(
					host,
					source,
					part,
					state,
					status,
					keep,
				);
				if (status === "exact") wrong += different ?? 0;
			}
			if (part !== FORMS_PART) continue;
			const forms = await checkWindowForms(host, source, statusOf(part), keep);
			if (statusOf(part) === "exact") wrong += forms;
		}
		const zoomBoxes = models.find(({ part }) => part === ZOOM_PART);
		if (zoomBoxes) {
			const status = statusOf(ZOOM_PART);
			const different = await checkZoomBoxes(
				host,
				source,
				zoomBoxes,
				status,
				keep,
			);
			if (status === "exact") wrong += different;
		}
		const controls = models.filter(
			({ part }) => !windowRow(part) && part !== ZOOM_PART,
		);
		for (const query of new Set(
			controls.map((each) => controlsQuery(each.part)),
		))
			wrong += await checkControls(
				host,
				query,
				controls.filter(({ part }) => controlsQuery(part) === query),
				statusOf,
				keep,
			);
		if (models.some(({ part }) => part === GESTURE_PART))
			wrong += await checkGestures(host, source);
		say(wrong === 0 ? "the page draws the models" : "the page differs");
		return wrong === 0 ? 0 : 1;
	} finally {
		try {
			await host?.close();
		} finally {
			source.dispose();
		}
	}
}

process.exitCode = await main().catch((error) => {
	process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
	return 1;
});
