import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
	type Conversion,
	ConversionError,
	convertKaleidoscopeScheme,
	convertSource,
} from "./convert.ts";
import * as emitting from "./emit/packageFiles.ts";
import { ArtStore, scopeOf } from "./emit/sheet.ts";
import * as converter from "./index.ts";
import { fitWindow, type WindowModel } from "./models/frame.ts";
import { PARTS } from "./parts/index.ts";
import { checkPopupFrame } from "./parts/popupWindow.ts";
import { convertWindows } from "./parts/windows.ts";
import { ZOOM_BOX_ROWS } from "./parts/zoomBoxes.ts";
import { WINDOW_ROWS } from "./parts.ts";
import {
	createImage,
	crop,
	dataUri,
	differingPixels,
	equalImages,
	type Image,
} from "./pixels.ts";
import * as reading from "./read.ts";
import { readScheme, type SchemeSource } from "./read.ts";
import { sampleWindow, type WindowStateName } from "./sample.ts";
import {
	flatIcon,
	withAddedWindowType,
	withBoxPieces,
	withIcons,
	withoutElements,
	withRolledUpPicture,
	withWindowType,
} from "./testing/sources.ts";
import { SCRIPTOSCOPE_VERSION, TOOL_VERSION } from "./version.ts";

const SHA256 =
	"7a56bf429f21f26dc63ce19c7bf1ac19787dcd317a2f1398e7b58b033fc89eb7";
const OPTIONS = { fileName: "scheme.rsrc", name: "Scriptoscope Reference" };
const NO_ART = "the scheme has no art for it";

const bytes = new Uint8Array(
	readFileSync(
		new URL(
			"../test/fixtures/scriptoscope-reference/scheme.rsrc",
			import.meta.url,
		),
	),
);

let source: SchemeSource;
let reference: Conversion;
beforeAll(async () => {
	source = await readScheme(bytes);
	reference = await convertKaleidoscopeScheme(bytes, OPTIONS);
});
afterAll(() => source.dispose());

const partOf = ({ report }: Pick<Conversion, "report">, part: string) =>
	report.parts.find((each) => each.part === part);

/** Scriptoscope's drawing of a window with 405 by 300 pixels of content. */
function composed(type: string, state: WindowStateName, collapsed: boolean) {
	const samples = sampleWindow(source, type, state, collapsed);
	if (!samples || "builtIn" in samples) throw new Error(`no art for ${type}`);
	return samples.compose(405, 300);
}

/** What `run` rejects with. */
async function errorOf(run: Promise<unknown>): Promise<ConversionError> {
	const error = await run.then(
		() => new Error("it resolved"),
		(reason: unknown) => reason,
	);
	if (!(error instanceof ConversionError)) throw error;
	return error;
}

/** The default export of the package's `styles.js`. */
async function sheetOf({ files }: Conversion): Promise<string> {
	const module = Buffer.from(files.get("styles.js") as string);
	const url = `data:text/javascript;base64,${module.toString("base64")}`;
	return ((await import(/* @vite-ignore */ url)) as { default: string })
		.default;
}

/** What the report says of a frame whose boxes are no pieces of their own. */
const FIXED_BOXES =
	"a window that lacks its close, zoom or collapse box shows it all the same: the scheme draws it as part of the title bar";

describe("convertKaleidoscopeScheme", () => {
	it("converts the document window exactly", () => {
		const { id, name, slug, report } = reference;
		expect({ id, name, slug }).toEqual({
			id: "kaleidoscope-scriptoscope-reference",
			name: "Scriptoscope Reference",
			slug: "scriptoscope-reference",
		});
		expect(partOf(reference, "window.document")).toEqual({
			part: "window.document",
			status: "exact",
			reason: FIXED_BOXES,
			differingPixels: 0,
			checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
		});
		expect(report.scheme).toEqual({
			name: "scheme",
			file: "scheme.rsrc",
			sha256: SHA256,
		});
		expect(report.package).toEqual({ id, name });
		expect(report.versions).toEqual({
			tool: TOOL_VERSION,
			scriptoscope: SCRIPTOSCOPE_VERSION,
		});
	});

	it("converts the four modal kinds of the fixture exactly", () => {
		for (const part of [
			"window.movable-modal",
			"window.dialog",
			"window.alert",
			"window.movable-alert",
		])
			expect(partOf(reference, part)).toEqual({
				part,
				status: "exact",
				differingPixels: 0,
				checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
			});
	});

	it("converts the titled utility window exactly", () => {
		expect(partOf(reference, "window.utility-titled")).toEqual({
			part: "window.utility-titled",
			status: "exact",
			reason: FIXED_BOXES,
			differingPixels: 0,
			checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
		});
		const model = reference.models.find(
			({ part }) => part === "window.utility-titled",
		);
		expect(model?.states).toEqual(["active", "inactive", "collapsed"]);
	});

	it("takes the name from the file when none is given", async () => {
		const { id, name, report } = await convertKaleidoscopeScheme(bytes, {
			fileName: "/a/directory/scheme.rsrc",
		});
		expect({ id, name }).toEqual({ id: "kaleidoscope-scheme", name: "scheme" });
		// The report is written into the package: it names no directory.
		expect(report.scheme.file).toBe("scheme.rsrc");
	});

	it.each([
		[
			"The Extremely Long Name of a Kaleidoscope Scheme by Someone",
			"kaleidoscope-the-extremely-long-name-of-a-kaleidoscope-7a56bf42",
		],
		["Placeholder", "kaleidoscope-placeholder-7a56bf42"],
	])("gives %s an id the core takes when none is given", async (name, id) => {
		const conversion = await convertSource(source, { name });
		expect(conversion.id).toBe(id);
		expect(conversion.report.package).toEqual({ id, name });
	});

	it("trims the name", async () => {
		const { id, name, report } = await convertKaleidoscopeScheme(bytes, {
			name: " Reference ",
		});
		expect({ id, name }).toEqual({
			id: "kaleidoscope-reference",
			name: "Reference",
		});
		expect(report.package).toEqual({ id, name });
	});

	it("writes the package under its slug, with the scheme's art", () => {
		const { files } = reference;
		expect(JSON.parse(files.get("package.json") as string).name).toBe(
			"classicy-appearance-scriptoscope-reference",
		);
		const art = [...files.keys()].filter((path) => /^art\/.+\.png$/.test(path));
		expect(art).not.toEqual([]);
	});

	it("writes the theme the parts ask for", () => {
		const { files, report } = reference;
		const index = files.get("index.js");
		expect(index).toContain('"scrollbarSize": 16');
		expect(index).toContain("desktop-pattern.png");
		expect(report.parts.slice(-3, -1)).toEqual([
			{ part: "theme.colors", status: "exact" },
			{ part: "desktop.pattern", status: "exact" },
		]);
	});

	it("registers the scheme's own icon", () => {
		const { files, report } = reference;
		expect(report.icons).toEqual({
			declared: [],
			own: [{ id: -16455, key: "kaleidoscope.icons.n16455" }],
			controlArt: [],
		});
		expect(files.get("index.js")).toContain('"n16455": {');
		expect(files.get("README.md")).toContain(
			"- -16455: `kaleidoscope.icons.n16455`",
		);
	});

	it("gives the same files twice", async () => {
		const again = await convertKaleidoscopeScheme(bytes, OPTIONS);
		expect([...again.files.keys()]).toEqual([...reference.files.keys()]);
		for (const [key, file] of reference.files)
			expect(
				Buffer.from(again.files.get(key) ?? "").equals(Buffer.from(file)),
				key,
			).toBe(true);
	});

	it("refuses an id before any work", async () => {
		// Bytes that are no scheme: reading them would be another error.
		const garbage = new Uint8Array(16);
		const codeFor = async (options: converter.ConvertOptions) =>
			(await errorOf(convertKaleidoscopeScheme(garbage, options))).code;
		expect(await codeFor({ id: "platinum" })).toBe("reserved-id");
		expect(await codeFor({ id: "Bad Id" })).toBe("invalid-id");
		expect(await codeFor({ name: " " })).toBe("invalid-name");
	});

	it("reads the entry it is given", async () => {
		const read = vi.spyOn(reading, "readScheme");
		read.mockRejectedValue(new Error("not read"));
		try {
			const options = { entry: "Folder/Scheme", fileName: "schemes.sit" };
			await expect(convertKaleidoscopeScheme(bytes, options)).rejects.toThrow(
				"not read",
			);
			expect(read).toHaveBeenCalledExactlyOnceWith(bytes, options);
		} finally {
			read.mockRestore();
		}
	});

	it("disposes of the source, also when the conversion fails", async () => {
		const read = vi.spyOn(reading, "readScheme");
		const dispose = vi.fn();
		read.mockImplementation(async () => ({ ...source, name: "", dispose }));
		try {
			const { code } = await errorOf(convertKaleidoscopeScheme(bytes));
			expect(code).toBe("invalid-name");
			expect(dispose).toHaveBeenCalledTimes(1);
		} finally {
			read.mockRestore();
		}
	});
});

describe("convertSource", () => {
	it("reports every window row", () => {
		const parts = reference.report.parts.map(({ part }) => part);
		expect(
			parts.filter((part) => WINDOW_ROWS.some((row) => row.part === part)),
		).toEqual([
			"window.document",
			"window.movable-modal",
			"window.dialog",
			"window.alert",
			"window.movable-alert",
			"window.utility-titled",
			"window.utility-untitled",
			"window.utility-side",
			"window.popup",
		]);
		for (const part of [
			"window.utility-untitled",
			"window.utility-side",
			"window.popup",
		])
			expect(partOf(reference, part)).toEqual({
				part,
				status: "not-converted",
				reason: NO_ART,
			});
	});

	it("reports each part the scheme does not draw", () => {
		const parts = reference.report.parts.filter(
			({ status }) => status === "not-converted",
		);
		expect(parts.map(({ part }) => part)).toEqual([
			"window.utility-titled.grow-box",
			"window.utility-untitled",
			"window.utility-side",
			"window.popup",
			"window.popup.grow-box",
			"window.zoom-alternate",
			"checkbox.alternate",
			"dialog.colors",
			"alert.colors",
		]);
		expect(partOf(reference, "window.zoom-alternate")?.reason).toBe(NO_ART);
	});

	it("reports the scroll bars it draws and the ghost forms it does not", () => {
		const unchecked = "Scriptoscope has no drawing to check it against";
		expect(
			reference.report.parts
				.filter(({ part }) => part.startsWith("scroll-bar."))
				.map(({ part, status, reason }) => [part, status, reason]),
		).toEqual([
			["scroll-bar.horizontal", "exact", undefined],
			["scroll-bar.horizontal#ghost", "unused", undefined],
			["scroll-bar.vertical", "exact", undefined],
			["scroll-bar.vertical#ghost", "unused", undefined],
			["scroll-bar.small", "unchecked", unchecked],
			["scroll-bar.small#vertical-ghost", "unused", undefined],
			["scroll-bar.small#horizontal-ghost", "unused", undefined],
			["scroll-bar.double", "unchecked", unchecked],
		]);
	});

	it("carries the parts' layout to the package", async () => {
		const files = vi.spyOn(emitting, "packageFiles");
		try {
			await convertSource(source, OPTIONS);
			expect(files).toHaveBeenCalledTimes(1);
			expect(files.mock.calls[0][0].layout).toEqual({
				scrollBar: { small: true, arrows: ["single", "double"] },
			});
		} finally {
			files.mockRestore();
		}
	});

	it("reports each grow box the scheme has", () => {
		const boxes = reference.report.parts.filter(({ part }) =>
			part.endsWith(".grow-box"),
		);
		// A window that is not converted, as the untitled utility window here, has
		// none; but a pop-up window's two are always reported.
		expect(boxes).toEqual([
			{ part: "window.document.grow-box", status: "exact" },
			{ part: "window.movable-modal.grow-box", status: "exact" },
			{
				part: "window.utility-titled.grow-box",
				status: "not-converted",
				reason: NO_ART,
			},
			{
				part: "window.popup.grow-box",
				status: "not-converted",
				reason: NO_ART,
			},
		]);
	});

	it.each([
		["window.document", -14334, -14333],
		["window.movable-modal", -14310, -14309],
	])("draws the grow box of %s from its art", async (part, dimmed, lit) => {
		const { rules } = reference;
		const kind = WINDOW_ROWS.find((row) => row.part === part)?.kind;
		const box = `${scopeOf(reference.id)} ${kind?.selector} > .classicyWindowResizer`;
		const drawn = (id: number) => {
			const image = source.element(id)?.image;
			if (!image) throw new Error(`no art ${id}`);
			return `right: 8px; bottom: 14px; width: 16px; height: 16px; background: url("${dataUri(image)}") 0 0 no-repeat; image-rendering: pixelated;`;
		};
		const boxRules = (css: string) =>
			css.split("\n").filter((line) => line.startsWith(box));
		expect(boxRules(rules.reset)).toEqual([
			`${box}::before { content: none; }`,
		]);
		expect(boxRules(rules.scheme)).toEqual([
			`${box} { ${drawn(lit)} }`,
			`${box}.classicyWindowResizerDimmed { ${drawn(dimmed)} }`,
		]);

		const sheet = await sheetOf(reference);
		for (const layer of ["reset", "scheme"] as const)
			expect(sheet).toContain(`@layer ${layer} {\n${rules[layer]}\n`);
	});

	it("uses the active grow box where the inactive one is missing", async () => {
		const reportWithout = async (id: number) =>
			partOf(
				await convertSource(withoutElements(source, [id]), OPTIONS),
				"window.document.grow-box",
			);
		expect(await reportWithout(-14334)).toEqual({
			part: "window.document.grow-box",
			status: "approximate",
			reason: "no inactive art; the active art is used",
		});
		expect(await reportWithout(-14333)).toEqual({
			part: "window.document.grow-box",
			status: "approximate",
			reason: "no active art; the inactive art is used",
		});
	});

	it("converts the pop-up window", async () => {
		const POPUP = ".classicyWindow.classicyWindowPopup";
		// The dialog's art has no title: the frame has no tab.
		const added = withAddedWindowType(source, "popup-window", "dialog");
		const conversion = await convertSource(added, OPTIONS);
		expect(partOf(conversion, "window.popup")).toEqual({
			part: "window.popup",
			status: "approximate",
			reason: "its tab could not be read, and is Platinum's",
			differingPixels: 0,
			checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
		});
		for (const place of ["", "::before", "::after", ".collapsed"])
			expect(conversion.rules.scheme).toContain(`"] ${POPUP}${place} {`);
		expect(partOf(conversion, "window.popup.grow-box")).toEqual({
			part: "window.popup.grow-box",
			status: "not-converted",
			reason: NO_ART,
		});

		for (const part of ["window.popup", "window.popup.grow-box"])
			expect(partOf(reference, part)).toEqual({
				part,
				status: "not-converted",
				reason: NO_ART,
			});
		const { reset, scheme } = reference.rules;
		expect(reset + scheme).not.toContain(`"] ${POPUP}`);
	});

	it("draws the pop-up window's tab from its frame's art", async () => {
		const added = withAddedWindowType(
			source,
			"popup-window",
			"document-window",
		);
		const conversion = await convertSource(added, OPTIONS);
		expect(partOf(conversion, "window.popup")).toEqual({
			part: "window.popup",
			status: "unchecked",
			reason: "Scriptoscope has no drawing to check it against",
		});
		const model = conversion.models.find(({ part }) => part === "window.popup");
		expect(model?.states).toEqual(["active", "inactive", "collapsed"]);
		const sizeOf = (state: string) => {
			const drawn = model?.draw(state, 405, 300);
			return [drawn?.width, drawn?.height];
		};
		// Closed, the window is its tab, as high as the top side.
		expect(sizeOf("active")).toEqual([421, 350]);
		expect(sizeOf("collapsed")).toEqual([421, 36]);

		// Each state has its own art: the cap before the title, and the frame
		// under the top side.
		const drawingOf = (state: WindowStateName) => {
			const samples = sampleWindow(added, "popup-window", state, false);
			if (!samples || "builtIn" in samples) throw new Error("no art");
			return samples.compose(405, 300);
		};
		const capOf = (image: Image) => crop(image, { x: 13, y: 0, w: 5, h: 36 });
		const underTop = { x: 0, y: 36, w: 421, h: 314 };
		const content = [{ x: 8, y: 0, w: 405, h: 300 }];
		const caps = (["active", "inactive"] as const).map((state) => {
			const { image } = drawingOf(state);
			const drawn = model?.draw(state, 405, 300);
			if (!drawn) throw new Error("not drawn");
			expect(equalImages(capOf(drawn), capOf(image))).toBe(true);
			expect(
				differingPixels(crop(drawn, underTop), crop(image, underTop), content),
			).toBe(0);
			return capOf(image);
		});
		expect(equalImages(caps[0], caps[1])).toBe(false);
		expect(
			differingPixels(
				crop(drawingOf("active").image, underTop),
				crop(drawingOf("inactive").image, underTop),
				content,
			),
		).toBeGreaterThan(0);

		const TEXT =
			".classicyWindowPopup:not(.active) > .classicyWindowTitleBar .classicyWindowTitleText";
		const inactiveText = conversion.rules.scheme
			.split("}")
			.find((rule) => rule.includes(`${TEXT},`));
		expect(inactiveText).toContain(`url("${dataUri(caps[1])}")`);
		expect(inactiveText).not.toContain(dataUri(caps[0]));
	});

	it("checks a pop-up window as the page draws it, not as its frame alone", async () => {
		// No tiles after the tab: the top side does not fit, and the frame with
		// the tab on it is off by another count than the frame alone.
		const late = withAddedWindowType(
			source,
			"popup-window",
			"document-window",
			(type) => ({
				...type,
				edges: type.edges && {
					...type.edges,
					top: [
						{ at: 0, part: "part-0" },
						{ at: 46, part: "part-1" },
						{ at: 54, part: "part-8" },
						{ at: 60, part: "part-1" },
						{ at: 80, part: "part-8" },
						{ at: 91, part: "part-6" },
						{ at: 92, part: "part-5" },
						{ at: 97, part: "part-6" },
						{ at: 171, part: "part-1" },
					],
				},
			}),
		);
		const countOf = ({ checks }: WindowModel) =>
			checks.reduce((sum, { differingPixels }) => sum + differingPixels, 0);
		const drawn = countOf(
			fitWindow(late, "popup-window", null, checkPopupFrame),
		);
		expect(drawn).not.toBe(countOf(fitWindow(late, "popup-window", null)));
		expect(
			partOf(await convertSource(late, OPTIONS), "window.popup"),
		).toMatchObject({ status: "approximate", differingPixels: drawn });
	});

	it("converts the side-titled utility window", async () => {
		const SIDE =
			".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide";
		const added = withAddedWindowType(
			withAddedWindowType(source, "side-floating-utility-window", "dialog"),
			"collapsed-side-utility",
			"dialog",
		);
		const conversion = await convertSource(added, OPTIONS);
		expect(partOf(conversion, "window.utility-side")).toEqual({
			part: "window.utility-side",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
		});
		for (const state of ["", ".collapsed"])
			expect(conversion.rules.scheme).toContain(`"] ${SIDE}${state} {`);

		const model = conversion.models.find(
			({ part }) => part === "window.utility-side",
		);
		expect(model?.states).toEqual(["active", "inactive", "collapsed"]);
		// The dialog's insets are 8, 8, 14 and 8. Collapsed, the window keeps
		// its height and gives up its width.
		const sizeOf = (state: string) => {
			const drawn = model?.draw(state, 405, 300);
			return [drawn?.width, drawn?.height];
		};
		expect(sizeOf("active")).toEqual([421, 322]);
		expect(sizeOf("collapsed")).toEqual([16, 322]);

		expect(partOf(reference, "window.utility-side")).toEqual({
			part: "window.utility-side",
			status: "not-converted",
			reason: NO_ART,
		});
		const { reset, scheme } = reference.rules;
		expect(reset + scheme).not.toContain(`"] ${SIDE}`);
	});

	it("draws a side-titled window's grow box from its own art", async () => {
		const added = withAddedWindowType(
			source,
			"side-floating-utility-window",
			"dialog",
		);
		const boxOf = (conversion: Conversion) =>
			partOf(conversion, "window.utility-side.grow-box");
		expect(boxOf(await convertSource(added, OPTIONS))).toEqual({
			part: "window.utility-side.grow-box",
			status: "not-converted",
			reason: NO_ART,
		});

		// The document window's art, under the side-titled window's ids.
		const ids = new Map([
			[-14294, -14334],
			[-14293, -14333],
		]);
		const given = await convertSource(
			{ ...added, element: (id) => source.element(ids.get(id) ?? id) },
			OPTIONS,
		);
		expect(boxOf(given)).toEqual({
			part: "window.utility-side.grow-box",
			status: "exact",
		});
		for (const [state, id] of [
			["", -14333],
			[".classicyWindowResizerDimmed", -14334],
		] as const) {
			const image = source.element(id)?.image;
			if (!image) throw new Error(`no art ${id}`);
			const box = given.rules.scheme
				.split("\n")
				.find((line) =>
					line.includes(
						`.classicyWindowUtilitySide > .classicyWindowResizer${state} {`,
					),
				);
			expect(box).toContain(`url("${dataUri(image)}") 0 0 no-repeat`);
		}
	});

	it("names the boxes in the title bar's fixed pieces for each form of the window", async () => {
		const reasonOf = async (scheme: SchemeSource) => {
			const { reports } = await convertWindows(scheme, "", new ArtStore());
			return reports.find(({ part }) => part === "window.document")?.reason;
		};
		const reasonWith = (typeNames?: string[]) =>
			reasonOf(withBoxPieces(source, typeNames));
		const shown = (when: string) =>
			`a window that lacks its close, zoom or collapse box shows it all the same while it is ${when}: the scheme draws it as part of the title bar`;
		expect(await reasonWith()).toBeUndefined();
		expect(await reasonWith(["collapsed-document-window"])).toBe(shown("open"));
		expect(await reasonWith(["document-window"])).toBe(shown("rolled up"));

		// The zoom box is in a fixed piece of the open form, the collapse box of both.
		const fixed = (from: SchemeSource, typeName: string, pieces: string[]) =>
			withWindowType(from, typeName, (type) => ({
				...type,
				edges: type.edges && {
					...type.edges,
					top: type.edges.top.map(({ at, part }) => ({
						at,
						part: pieces.includes(part) ? "part-1" : part,
					})),
				},
			}));
		const mixed = fixed(
			fixed(withBoxPieces(source), "document-window", ["part-3", "part-4"]),
			"collapsed-document-window",
			["part-4"],
		);
		expect(await reasonOf(mixed)).toBe(
			[
				"a window that lacks its collapse box shows it all the same: the scheme draws it as part of the title bar",
				"a window that lacks its zoom box shows it all the same while it is open: the scheme draws it as part of the title bar",
			].join("; "),
		);
	});

	it("draws a picture that a window rolls up to whole, whichever boxes it lacks", async () => {
		const scheme = withBoxPieces(withRolledUpPicture(source), [
			"document-window",
		]);
		const { reports } = await convertWindows(scheme, "", new ArtStore());
		// Nothing but the boxes that are on the picture, and a window without a
		// collapse box is never rolled up.
		expect(reports.find(({ part }) => part === "window.document")).toEqual({
			part: "window.document",
			status: "exact",
			reason:
				"a window that lacks its close or zoom box shows it all the same while it is rolled up: the scheme draws it as part of the title bar",
			differingPixels: 0,
			checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
		});
	});

	it("calls a window approximate that hides the title its frame has", async () => {
		const titled = withAddedWindowType(source, "dialog", "document-window");
		const conversion = await convertSource(titled, OPTIONS);
		expect(partOf(conversion, "window.dialog")).toMatchObject({
			status: "approximate",
			reason: "it has a title, and its window shows none",
		});
		expect(partOf(conversion, "window.alert")).toEqual(
			partOf(reference, "window.alert"),
		);
	});

	it("keeps Platinum's look where a window type has no art", async () => {
		const bare = withWindowType(source, "dialog", (type) => ({
			...type,
			chrome: {},
		}));
		const conversion = await convertSource(bare, OPTIONS);
		expect(partOf(conversion, "window.dialog")).toEqual({
			part: "window.dialog",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(conversion.models.map(({ part }) => part)).not.toContain(
			"window.dialog",
		);
	});

	it("goes on when one window cannot be converted", async () => {
		const broken = withWindowType(source, "document-window", (type) => ({
			...type,
			parts: {},
		}));
		const conversion = await convertSource(broken, OPTIONS);
		expect(partOf(conversion, "window.document")).toMatchObject({
			status: "not-converted",
			reason: expect.stringMatching(/^could not be converted: ./),
		});
		expect(partOf(conversion, "window.dialog")).toEqual(
			partOf(reference, "window.dialog"),
		);
	});

	it("writes a sheet with three sub-layers under the quoted scope", async () => {
		const sheet = await sheetOf(reference);
		expect(sheet.split("@layer classicy.package {")).toHaveLength(2);
		const layers = ["inherited", "reset", "scheme"].map((layer) =>
			sheet.indexOf(`@layer ${layer} {`),
		);
		expect(layers).not.toContain(-1);
		expect(layers).toEqual(layers.toSorted((a, b) => a - b));
		expect(sheet).toContain(
			'[data-classicy-appearance="kaleidoscope-scriptoscope-reference"]',
		);
		expect(sheet).not.toContain("kaleidoscope-placeholder");
		expect(sheet).not.toMatch(/!\s*important/i);
		expect(sheet).not.toMatch(/\P{ASCII}/u);
	});

	it("lists the elements that no part reads", async () => {
		const others = async (from: SchemeSource) =>
			(await convertSource(from, OPTIONS)).report.parts.filter(({ part }) =>
				part.startsWith("other-elements#"),
			);
		const about = {
			part: "other-elements#128",
			status: "unused",
			reason: 'an element that no part reads, "About Box Icon"',
		};
		expect(await others(source)).toEqual([about]);

		const { manifest } = source.loaded;
		const frames = { ...manifest.windowTypes };
		const [element] = Object.values(manifest.chromeElements);
		const added = {
			...source,
			loaded: {
				...source.loaded,
				manifest: {
					...manifest,
					windowTypes: frames,
					chromeElements: {
						...manifest.chromeElements,
						...Object.fromEntries(
							[-9792, -9791].map((id) => [
								`placard${id}`,
								{
									...element,
									sourceCicnId: id,
									authorLabel: "Placard",
									asset: `placard${id}.png`,
								},
							]),
						),
					},
				},
			},
		};
		expect(await others(added)).toEqual([
			{
				part: "other-elements#-9792..-9791",
				status: "unused",
				reason: '2 elements that no part reads, among them "Placard"',
			},
			about,
		]);

		// Frames that belong to no window: the document window's four.
		delete frames["document-window"];
		delete frames["collapsed-document-window"];
		expect((await others(added)).map(({ part }) => part)).toEqual([
			"other-elements#-14336..-14331",
			"other-elements#-9792..-9791",
			"other-elements#128",
		]);
	});

	it("lists no element that one of the parts drawn on request reads", async () => {
		const { manifest } = source.loaded;
		const [element] = Object.values(manifest.chromeElements);
		const art = source.element(-14334);
		if (!element || !art) throw new Error("no art");
		// Small bars and their thumbs, double-headed arrows, the grow boxes and
		// the pressed boxes of the side-titled window, the alternate zoom boxes.
		const read = [
			...PARTS.flatMap(({ rows }) => rows)
				.filter(({ part }) => /^scroll-bar\.(small|double)$/.test(part))
				.flatMap(({ forms }) => Object.values(forms)),
			...ZOOM_BOX_ROWS.flatMap(({ forms }) => Object.values(forms)),
			...[-14294, -14293, -14290],
		];
		expect(new Set(read).size).toBeGreaterThan(20);
		const ids = [...read, -9792];
		const added = withAddedWindowType(
			withAddedWindowType(source, "side-floating-utility-window", "dialog"),
			"popup-window",
			"dialog",
		);
		const given: SchemeSource = {
			...added,
			element: (id) => source.element(id) ?? (ids.includes(id) ? art : null),
			loaded: {
				...added.loaded,
				manifest: {
					...added.loaded.manifest,
					chromeElements: {
						...manifest.chromeElements,
						...Object.fromEntries(
							ids.map((id) => [
								`given${id}`,
								{ ...element, sourceCicnId: id, asset: `given${id}.png` },
							]),
						),
					},
				},
			},
		};
		const { parts } = (await convertSource(given, OPTIONS)).report;
		expect(
			parts
				.map(({ part }) => part)
				.filter((part) => part.startsWith("other-elements#")),
		).toEqual(["other-elements#-9792", "other-elements#128"]);
	});

	it("gives the badge element the box's size and place", async () => {
		const RULE = /^.*\.classicyDesktopIconAliasBadge \{.*$/gm;
		const box = { x: 0, y: 23, w: 9, h: 9 };
		const image = flatIcon(32, [20, 20, 20], box);
		const badged = await convertSource(
			withIcons(source, [{ id: -20789, type: "icl8", image }]),
			OPTIONS,
		);
		const size = (pixels: number) =>
			`var(--desktop-icon-size) * ${pixels} / 32`;
		const expected = [
			`.classicyDesktop[data-classicy-appearance="${badged.id}"] .classicyDesktopIconAliasBadge {`,
			`width: calc(${size(9)});`,
			`height: calc(${size(9)});`,
			// The icon's place in the box that holds it, read in the check host.
			`left: calc(${size(0)} + var(--window-border-size) * 1.5);`,
			`bottom: calc(${size(0)} + var(--window-border-size)) }`,
		].join(" ");
		expect(badged.rules.scheme.match(RULE)).toEqual([expected]);
		expect((await sheetOf(badged)).match(RULE)).toEqual([expected]);
		expect(badged.files.get("index.js")).toContain('"aliasBadge": ');
		expect(badged.report.icons.declared).toEqual([
			{ id: -20789, paths: [], systemArt: "aliasBadge" },
		]);

		// The other badges have no element, and no rule.
		const others = withIcons(source, [{ id: -20786, type: "icl8", image }]);
		for (const bare of [reference, await convertSource(others, OPTIONS)])
			expect((await sheetOf(bare)).match(RULE)).toBeNull();
	});

	it("refuses a strict conversion with an approximate part", async () => {
		const builtIn = withWindowType(source, "document-window", (type) => ({
			...type,
			model: "corner-sprite",
		}));
		const expected = {
			part: "window.document",
			status: "approximate",
			reason: "Kaleidoscope's built-in frame",
		};
		const { code, report } = await errorOf(
			convertSource(builtIn, { strict: true }),
		);
		expect(code).toBe("strict");
		expect(report && partOf({ report }, "window.document")).toEqual(expected);

		const conversion = await convertSource(builtIn);
		expect(partOf(conversion, "window.document")).toEqual(expected);
		// Its grow box stays Platinum's, though the scheme has art for one.
		expect(partOf(conversion, "window.document.grow-box")).toEqual({
			...expected,
			part: "window.document.grow-box",
		});
		// Platinum draws the window: there is no model to compare it with.
		expect(conversion.models.map(({ part }) => part)).not.toContain(
			"window.document",
		);
	});

	it("keeps one model for each converted window", () => {
		const windows = (parts: { part: string }[]) =>
			parts
				.map(({ part }) => part)
				.filter((part) => WINDOW_ROWS.some((row) => row.part === part));
		const converted = reference.report.parts.filter(
			({ status }) => status !== "not-converted",
		);
		expect(windows(reference.models)).toEqual(windows(converted));

		const model = reference.models.find(
			({ part }) => part === "window.document",
		);
		expect(model?.states).toEqual(["active", "inactive", "collapsed"]);
		expect(model?.draw("pressed", 405, 300)).toBeNull();
	});

	it.each([
		["active", () => composed("document-window", "active", false)],
		["inactive", () => composed("document-window", "inactive", false)],
		["collapsed", () => composed("collapsed-document-window", "active", true)],
	])("draws the document window's %s model as Scriptoscope does", (state, expected) => {
		const { image, insets, fullHeight, titleRect } = expected();
		const drawn = reference.models
			.find(({ part }) => part === "window.document")
			?.draw(state, 405, 300);
		if (!drawn) throw new Error("no image");
		const content = {
			x: insets.left,
			y: insets.top,
			w: 405,
			h: fullHeight - insets.top - insets.bottom,
		};
		expect(differingPixels(drawn, image, [content, titleRect])).toBe(0);
		// The gap for the title's text is as wide as Scriptoscope's.
		const title = crop(drawn, titleRect);
		expect([title.width, title.height]).toEqual([titleRect.w, titleRect.h]);
		expect(titleRect.w).toBe(60);
		expect(equalImages(title, createImage(title.width, title.height))).toBe(
			true,
		);
	});

	it("draws an inactive window from the active art where it has no other", async () => {
		const activeOnly = withWindowType(source, "dialog", (type) => ({
			...type,
			chrome: { active: type.chrome.active },
		}));
		const { models } = await convertSource(activeOnly);
		const dialog = models.find(({ part }) => part === "window.dialog");
		const active = dialog?.draw("active", 405, 300);
		expect(active).toBeTruthy();
		expect(dialog?.draw("inactive", 405, 300)).toEqual(active);
	});
});

it("exports the conversion, its errors and the version, and nothing else", () => {
	expect(Object.keys(converter).sort()).toEqual([
		"ConversionError",
		"SchemeReadError",
		"TOOL_VERSION",
		"convertKaleidoscopeScheme",
		"convertSource",
	]);
});

describe("the converter's README", () => {
	// Whitespace folded, so a re-wrapped paragraph still matches.
	const readme = readFileSync(
		new URL("../README.md", import.meta.url),
		"utf8",
	).replace(/\s+/g, " ");
	const limits = readme.split(" ## Limits ")[1].split(" ## ")[0];

	it("names all that Firefox before 121 does not draw", async () => {
		// What the README calls each rule that needs `:has()`.
		const names: [selector: RegExp, name: string][] = [
			[/classicyRadioInput\.mixed/, "a mixed radio button"],
			[/classicyLittleArrowsButton/, "a pressed little arrow"],
			[
				/> \.classicySliderHighlighted/,
				"a highlighted slider that has a ghost",
			],
			[/classicyTabButton:disabled/, "a tab row's scroll arrow"],
			[/> \.classicyFileBrowserFill/, "icons in a Finder window run past"],
		];
		// After Platinum's own rules, which are the first sub-layer.
		const sheet = await sheetOf(reference);
		const own = sheet.slice(sheet.indexOf("\n  @layer reset {"));
		const rules = own.split("\n").filter((line) => line.includes(":has("));
		const [bullet] = limits
			.split("**Firefox before version 121**")[1]
			.split(" - ");
		for (const [selector, name] of names) {
			expect(
				rules.some((line) => selector.test(line)),
				name,
			).toBe(true);
			expect(bullet).toContain(name);
		}
		expect(
			rules.filter((line) => !names.some(([selector]) => selector.test(line))),
		).toEqual([]);
		// Only a scheme with a track of its own for a held bar has this rule, and
		// the Reference scheme has none.
		expect(bullet).toContain("a scroll bar while it is held");
	});

	it("says that a real scheme has many approximate parts, and no count", () => {
		expect(limits).toContain(
			"A real scheme often has many approximate parts, sometimes more than exact ones.",
		);
		expect(readme).not.toMatch(/\d+ example schemes|has a few/);
	});
});
