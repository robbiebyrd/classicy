import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { Page } from "playwright";
import { CHECK_SIZES } from "../src/check.ts";
import type { Conversion } from "../src/convert.ts";
import { drawFill, layOver } from "../src/models/fills.ts";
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
	WORK,
	windowQuery,
	windowRow,
	windowSamples,
} from "./lib/hostPage.ts";

// Shoots a converted package in a browser and compares each window with
// Scriptoscope's drawing, and each fill and control with its model's:
//   node scripts/checkPixels.ts [--scheme <file>] [--part <name>]...
//     [--browser chromium|firefox] [--keep]
// Exits with 1 when a part reported as exact shows a different pixel, a fill
// differs or a gesture does not hold.

const OUT = join(WORK, "out");
const TARGET = ".hostTarget";
/** The window the gestures are made on. */
const GESTURE_PART = "window.document";
const GESTURE_SIZE = [405, 300] as const;
/** The color under a control, `[data-check-ground]` of the host. */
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
		result = { compared, different };
		if (keep || different > 0) difference = differenceOf(page, wanted);
	} else {
		say(
			`  ${name}: ${shown.width} by ${shown.height} pixels in the page, not ${reference.width} by ${reference.height}`,
		);
		const different = differingPixels(shown, reference);
		result = { compared: different, different };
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

/** Shoots a window in one state at every check size. The count that differ. */
async function checkWindow(
	host: Host,
	source: SchemeSource,
	part: string,
	state: (typeof WINDOW_STATES)[number],
	status: string,
	keep: boolean,
): Promise<number | null> {
	const row = windowRow(part);
	const samples = row && windowSamples(source, row, state);
	if (!row || !samples) return null;
	const results: Compared[] = [];
	const sizes: string[] = [];
	for (const [width, height] of CHECK_SIZES) {
		const size = `${width}x${height}`;
		// The core's own grow box is over the frame's corner until the package
		// places it (section 5.3 of the plan).
		const page = await host.page(
			windowQuery(row, state, [width, height], samples, { grow: "off" }),
		);
		try {
			const text = page.locator(
				`${TARGET} > .classicyWindowTitleBar .classicyWindowTitleText > p`,
			);
			const titleWidth = (await text.count())
				? await text.evaluate((p) => p.getBoundingClientRect().width)
				: 0;
			const { image, insets, titleRect } = samples.compose(width, height, {
				titleWidthPx: Math.round(titleWidth),
			});
			const content = {
				x: insets.left,
				y: insets.top,
				w: width,
				h: state === "collapsed" ? 0 : height,
			};
			const shown = await shoot(page, await boxOf(page, TARGET));
			results.push(
				compare(
					{
						name: `${part}-${state}-${size}`,
						shown,
						reference: image,
						masks: [content, titleRect],
					},
					keep,
				),
			);
			sizes.push(size);
		} finally {
			await page.context().close();
		}
	}
	return sayState(`${part} ${state}`, status, sizes, results);
}

/** The states of the converted controls of one page, each against its model. */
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
		// Those under a press last: a press can move the page on.
		const states = models.flatMap((model) =>
			model.states.map((state) => ({ model, state })),
		);
		const found = [];
		for (const each of states) {
			const element = page
				.locator(checkOf(`${each.model.part}|${each.state}`))
				.first();
			if ((await element.count()) === 0) {
				say(`${each.model.part} ${each.state}: not on the page, not compared`);
				continue;
			}
			const press = await element.getAttribute("data-check-press");
			found.push({ ...each, element, press });
		}
		found.sort((a, b) => Number(a.press !== null) - Number(b.press !== null));
		for (const { model, state, element, press } of found) {
			const { part } = model;
			const name = `${part}|${state}`;
			const box = await boxOf(page, checkOf(name));
			const drawn = model.draw(state, box.w, box.h);
			if (!drawn) {
				say(
					`${part} ${state}: no drawing at ${box.w} by ${box.h}, not compared`,
				);
				continue;
			}
			let reference = drawn;
			if ((await element.getAttribute("data-check-ground")) !== null) {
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
			let shown: Image;
			try {
				shown = await shoot(page, box);
			} finally {
				if (press !== null) {
					// Let go beside the page's windows, so that nothing is clicked.
					await page.mouse.move(2, 1090);
					await page.mouse.up();
				}
			}
			const size = `${box.w}x${box.h}`;
			const result = compare(
				{ name: `${part}-${state}-${size}`, shown, reference },
				keep,
			);
			const different = sayState(
				`${part} ${state}`,
				statusOf(part),
				[size],
				[result],
			);
			if (statusOf(part) === "exact") wrong += different;
		}
	} finally {
		await page.context().close();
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

/** The five gestures on the document window. The count that do not hold. */
async function checkGestures(
	host: Host,
	source: SchemeSource,
): Promise<number> {
	const row = windowRow(GESTURE_PART);
	const samples = row && windowSamples(source, row, "active");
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

		await press("collapse");
		const shut = await windowAtRest(page);
		const frame = windowSamples(source, row, "collapsed") ?? samples;
		const { insets } = frame.a;
		const height = insets.top + insets.bottom;
		hold(
			"the collapse box",
			shut.h === height && shut.w === restored.w,
			`${text(shut)}; the frame is ${height} high`,
		);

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
		},
	});
	const { scheme, part: named, browser, keep } = values;
	if (browser !== "chromium" && browser !== "firefox")
		throw new Error(`--browser is chromium or firefox, not ${browser}`);
	requireBuiltCore();

	const { source, conversion } = await convertFile(scheme);
	let host: Host | null = null;
	try {
		const chosen = chosenParts(conversion, named);
		const { parts } = conversion.report;
		const statusOf = (part: string) =>
			parts.find((each) => each.part === part)?.status ?? "not reported";
		const models = conversion.models.filter(({ part }) => chosen(part));
		host = await openHost(conversion, { browser: browser as BrowserName });

		let wrong = await checkFills(host, keep);
		for (const { part, reason } of parts)
			if (chosen(part) && !models.some((model) => model.part === part))
				say(
					`${part}: ${statusOf(part)}${reason ? `, ${reason}` : ""}; nothing to compare`,
				);
		for (const { part } of models) {
			if (!windowRow(part)) continue;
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
		}
		const controls = models.filter(({ part }) => !windowRow(part));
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
