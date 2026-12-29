import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { type Converted, WINDOW_ROWS } from "../parts.ts";
import {
	createImage,
	crop,
	dataUri,
	equalImages,
	type Image,
	paste,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { flatIcon } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertWindows } from "./windows.ts";
import { convertZoomBoxes, ZOOM_BOX_ROWS } from "./zoomBoxes.ts";

const scope = scopeOf("kaleidoscope-test");
const DOCUMENT = -14329;
const UTILITY = -14297;
const SIDE = -14289;

let source: SchemeSource;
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
});
afterAll(() => source.dispose());

type Color = readonly [red: number, green: number, blue: number];

/** The side of the fixture's title bar boxes. */
const BOX = 20;
const cellOf = (color: Color) =>
	crop(flatIcon(32, color), { x: 0, y: 0, w: BOX, h: BOX });

/** The four cells of one picture, each of a color of its own. */
const cellsOf = (blue: number) => ({
	vertical: cellOf([200, 0, blue]),
	horizontal: cellOf([0, 200, blue]),
	verticalPressed: cellOf([100, 0, blue]),
	horizontalPressed: cellOf([0, 100, blue]),
});
type Cells = ReturnType<typeof cellsOf>;
const CELLS: Record<number, Cells> = {
	[DOCUMENT]: cellsOf(10),
	[UTILITY]: cellsOf(20),
	[SIDE]: cellsOf(30),
};

/** The picture of four cells, the pressed ones below. */
function pictureOf(cells: Cells): Image {
	const picture = createImage(2 * BOX, 2 * BOX);
	paste(picture, cells.vertical, 0, 0);
	paste(picture, cells.horizontal, BOX, 0);
	paste(picture, cells.verticalPressed, 0, BOX);
	paste(picture, cells.horizontalPressed, BOX, BOX);
	return picture;
}

/** The fixture with these of the three pictures, which it has none of. */
const withPictures = (...ids: number[]): SchemeSource => ({
	...source,
	element(id) {
		if (!ids.includes(id)) return source.element(id);
		// Any record will do: only the picture is read.
		const found = source.element(-14330);
		return found && { ...found, image: pictureOf(CELLS[id]) };
	},
});

const convert = async (...ids: number[]) =>
	convertZoomBoxes(withPictures(...ids), scope, new ArtStore());

const rulesOf = (css: string) =>
	[...css.matchAll(/^(.+?) \{ (.*) \}$/gm)].map(([, selectors, body]) => ({
		selectors: selectors
			.split(`, ${scope} `)
			.map((each, i) => (i === 0 ? each : `${scope} ${each}`)),
		declarations: body.split("; "),
	}));

/** What the last rule with this selector declares; `null` without one. */
const declared = ({ rules }: Converted, selector: string) =>
	rulesOf(rules.scheme).findLast(({ selectors }) =>
		selectors.includes(selector),
	)?.declarations ?? null;

/** The selector of a window of the part table. */
function windowOf(part: string): string {
	const kind = WINDOW_ROWS.find((row) => row.part === part)?.kind;
	if (!kind) throw new Error(`Classicy has no ${part}`);
	return kind.selector;
}
const SIDE_WINDOW =
	".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide";
const wrapperOf = (window: string, mode: string) =>
	`${scope} ${window}.active > .classicyWindowTitleBar [data-classicy-control="zoom"][data-classicy-zoom-mode="${mode}"]`;

const drawn = (image: Image) => [
	`background: url("${dataUri(image)}") no-repeat`,
	"background-origin: border-box",
];

/** The window's boxes have the cells, at rest and held down, both ways. */
function expectCells(converted: Converted, window: string, cells: Cells) {
	for (const mode of ["vertical", "horizontal"] as const) {
		const wrapper = wrapperOf(window, mode);
		expect(declared(converted, `${wrapper} .classicyWindowZoomBox`)).toEqual([
			...drawn(cells[mode]),
			`width: ${BOX}px`,
			`height: ${BOX}px`,
			"image-rendering: pixelated",
		]);
		expect(declared(converted, `${wrapper}:active`)).toEqual([
			...drawn(cells[`${mode}Pressed`]),
			"image-rendering: pixelated",
		]);
		// The box at rest lies over its wrapper, which has the pressed cell.
		expect(
			declared(converted, `${wrapper}:active .classicyWindowZoomBox`),
		).toEqual(["background: none"]);
	}
}

describe("convertZoomBoxes", () => {
	it("is the one row after the windows", () => {
		expect(ZOOM_BOX_ROWS).toEqual([
			{
				part: "window.zoom-alternate",
				forms: { document: DOCUMENT, utility: UTILITY, side: SIDE },
				unused: {},
			},
		]);
		expect(PARTS.slice(0, 2)).toEqual([
			{ rows: [], convert: convertWindows },
			{ rows: ZOOM_BOX_ROWS, convert: convertZoomBoxes },
		]);
	});

	it("draws the left column for a vertical zoom and the right for a horizontal one", async () => {
		const converted = await convert(DOCUMENT);
		expectCells(converted, windowOf("window.document"), CELLS[DOCUMENT]);
		expect(converted.rules.scheme).not.toContain("classicyWindowUtility");
	});

	it("draws it only in an active window", async () => {
		const { reset, scheme } = (await convert(DOCUMENT, UTILITY, SIDE)).rules;
		const selectors = rulesOf(`${reset}\n${scheme}`).flatMap(
			(each) => each.selectors,
		);
		expect(selectors).not.toEqual([]);
		for (const selector of selectors)
			expect(selector).toContain(".active > .classicyWindowTitleBar ");
	});

	it("draws a utility window's from its own picture", async () => {
		const utility = await convert(UTILITY);
		for (const part of ["window.utility-titled", "window.utility-untitled"])
			expectCells(utility, windowOf(part), CELLS[UTILITY]);
		expect(utility.rules.scheme).not.toContain("classicyWindowDocument");

		const side = await convert(SIDE);
		expectCells(side, SIDE_WINDOW, CELLS[SIDE]);
		for (const { selectors } of rulesOf(side.rules.scheme))
			for (const selector of selectors) expect(selector).toContain(SIDE_WINDOW);
	});

	it("falls back to the utility picture on a side-titled window", async () => {
		expectCells(await convert(UTILITY), SIDE_WINDOW, CELLS[UTILITY]);
	});

	it("draws a side-titled window's own picture over the utility windows'", async () => {
		const converted = await convert(UTILITY, SIDE);
		expectCells(converted, SIDE_WINDOW, CELLS[SIDE]);
		// The untitled kind's selector can match a side-titled window too.
		const windows = rulesOf(converted.rules.scheme).map(({ selectors }) =>
			selectors.some((each) => each.includes(SIDE_WINDOW)),
		);
		expect(windows.indexOf(true)).toBeGreaterThan(windows.lastIndexOf(false));
	});

	it("leaves a box with a direction to the plain zoom box without the picture", async () => {
		const converted = await convert();
		expect(converted).toEqual({
			rules: { reset: "", scheme: "" },
			reports: [
				{
					part: "window.zoom-alternate",
					status: "not-converted",
					reason: "the scheme has no art for it",
				},
			],
			models: [],
			measurements: {},
		});
	});

	it("is exact when the scheme has the picture", async () => {
		for (const id of [DOCUMENT, UTILITY, SIDE])
			expect((await convert(id)).reports).toEqual([
				{ part: "window.zoom-alternate", status: "exact" },
			]);
	});

	it("takes Platinum's box away in a window that keeps Platinum's frame", async () => {
		const { rules } = await convert(DOCUMENT);
		const window = windowOf("window.document");
		const reset = rulesOf(rules.reset);
		for (const mode of ["vertical", "horizontal"]) {
			const wrapper = wrapperOf(window, mode);
			const of = (selector: string) =>
				reset.find(({ selectors }) => selectors.includes(selector))
					?.declarations;
			expect(of(wrapper)).toEqual(["padding: 0", "box-shadow: none"]);
			expect(of(`${wrapper} .classicyWindowZoomBox`)).toEqual(["border: 0"]);
		}
	});

	it("models each cell for the browser check", async () => {
		const [model, ...others] = (await convert(DOCUMENT, UTILITY)).models;
		expect(others).toEqual([]);
		expect(model.part).toBe("window.zoom-alternate");
		expect(model.states).toEqual(
			["document", "utility", "side"].flatMap((form) =>
				["vertical", "verticalPressed", "horizontal", "horizontalPressed"].map(
					(cell) => `${form}-${cell}`,
				),
			),
		);
		const shows = (state: string, cell: Image) => {
			const image = model.draw(state, BOX, BOX);
			return image !== null && equalImages(image, cell);
		};
		expect(shows("document-vertical", CELLS[DOCUMENT].vertical)).toBe(true);
		expect(
			shows("side-horizontalPressed", CELLS[UTILITY].horizontalPressed),
		).toBe(true);
		expect(model.draw("document-full", BOX, BOX)).toBeNull();
	});
});
