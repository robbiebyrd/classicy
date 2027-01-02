import { rule, spriteDeclarations } from "../emit/controlCss.ts";
import {
	type ConvertPart,
	type ElementRow,
	formsOf,
	WINDOW_ROWS,
} from "../parts.ts";
import { crop, type Image } from "../pixels.ts";
import { partReport } from "../report.ts";

const ALTERNATE: ElementRow = {
	part: "window.zoom-alternate",
	forms: { document: -14329, utility: -14297, side: -14289 },
	unused: {},
};

/** The zoom box of a window that zooms one way, by the window it is in. */
export const ZOOM_BOX_ROWS: readonly ElementRow[] = [ALTERNATE];

/**
 * Where each cell is in a picture, in cells: a column for each direction, and
 * the pressed form under the one at rest. The right column is the vertical
 * zoom's: Scriptoscope's decode of Kaleidoscope's window code reads it so, and
 * the example scheme `apple-lisa` has the line across there, which Figure 2 of
 * the 1996 draft of Apple's guidelines gives a vertical zoom box. The scheme
 * `1138` has that line on the left. Kaleidoscope itself was not run to see.
 */
const CELLS = {
	vertical: [1, 0],
	verticalPressed: [1, 1],
	horizontal: [0, 0],
	horizontalPressed: [0, 1],
} as const;
type Cells = Record<keyof typeof CELLS, Image>;

function cellsOf(picture: Image): Cells {
	const w = Math.floor(picture.width / 2);
	const h = Math.floor(picture.height / 2);
	const cell = ([column, row]: readonly [number, number]) =>
		crop(picture, { x: column * w, y: row * h, w, h });
	return {
		vertical: cell(CELLS.vertical),
		verticalPressed: cell(CELLS.verticalPressed),
		horizontal: cell(CELLS.horizontal),
		horizontalPressed: cell(CELLS.horizontalPressed),
	};
}

const windowsOf = (...parts: string[]) =>
	WINDOW_ROWS.flatMap(({ part, kind }) =>
		kind && parts.includes(part) ? [kind.selector] : [],
	);

/**
 * The windows that each form is drawn in. The side-titled one is the last: the
 * selector of the untitled utility window can match it too.
 */
const WINDOWS: Readonly<Record<string, readonly string[]>> = {
	document: windowsOf("window.document"),
	utility: windowsOf("window.utility-titled", "window.utility-untitled"),
	side: [".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide"],
};

const BOX = ".classicyWindowZoomBox";
const PIXELATED = "image-rendering: pixelated";

/**
 * The scheme's zoom boxes for one direction. The frame's own picture holds the
 * plain zoom box, which these lie over. That is in an active window only, as
 * Kaleidoscope draws them: an inactive frame keeps the box of its own picture.
 */
export const convertZoomBoxes: ConvertPart = (source, scope, art) => {
	const { part } = ALTERNATE;
	const forms = formsOf(source, ALTERNATE);
	const reset: string[] = [];
	const scheme: string[] = [];
	const pictures = new Map<string, Image>();
	for (const [form, windows] of Object.entries(WINDOWS)) {
		const used = form === "side" && !forms.side ? "utility" : form;
		const picture = forms[used]?.image;
		if (!picture) continue;
		const cells = cellsOf(picture);
		for (const [name, cell] of Object.entries(cells))
			pictures.set(`${form}-${name}`, cell);

		const name = (cell: keyof Cells) => `zoom-alternate-${used}-${cell}`;
		for (const mode of ["vertical", "horizontal"] as const) {
			const pressed = `${mode}Pressed` as const;
			const on = (after: string) =>
				windows
					.map(
						(window) =>
							`${window}.active > .classicyWindowTitleBar [data-classicy-control="zoom"][data-classicy-zoom-mode="${mode}"]${after}`,
					)
					.join(", ");
			// For a window that keeps Platinum's frame, and so Platinum's box.
			reset.push(
				rule(scope, on(""), ["padding: 0", "box-shadow: none"]),
				rule(scope, on(` ${BOX}`), ["border: 0"]),
			);
			scheme.push(
				rule(scope, on(` ${BOX}`), [
					...spriteDeclarations(cells[mode], art, name(mode)),
					PIXELATED,
				]),
				// Where the frame's rules have the pressed form of the plain box.
				rule(scope, on(":active"), [
					...spriteDeclarations(cells[pressed], art, name(pressed), {
						size: false,
					}),
					PIXELATED,
				]),
				rule(scope, on(`:active ${BOX}`), ["background: none"]),
			);
		}
	}
	if (pictures.size === 0)
		return {
			rules: { reset: "", scheme: "" },
			reports: [
				{
					part,
					status: "not-converted",
					reason: "the scheme has no art for it",
				},
			],
			models: [],
			measurements: {},
		};
	return {
		rules: { reset: reset.join(""), scheme: scheme.join("") },
		// A sprite needs no check.
		reports: [partReport(part, [])],
		models: [
			{
				part,
				states: [...pictures.keys()],
				draw: (state) => pictures.get(state) ?? null,
			},
		],
		measurements: {},
	};
};
