import { readFileSync } from "node:fs";
import { composeWindowChrome } from "@khawkins98/scriptoscope";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createImage, crop, differingPixels, equalImages } from "./pixels.ts";
import { readScheme, type SchemeSource } from "./read.ts";
import {
	type BoxRole,
	type FrameSamples,
	fixedBoxes,
	sampleWindow,
} from "./sample.ts";
import {
	withAddedWindowType,
	withBoxPieces,
	withoutElements,
} from "./testing/sources.ts";

// The real compositor, wrapped so that a test can change what it returns.
vi.mock("@khawkins98/scriptoscope", async (importOriginal) => {
	const original =
		await importOriginal<typeof import("@khawkins98/scriptoscope")>();
	return {
		...original,
		composeWindowChrome: vi.fn(original.composeWindowChrome),
	};
});

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});

/** The samples of a window the scheme has art for. */
function samplesOf(...args: Parameters<typeof sampleWindow>): FrameSamples {
	const samples = sampleWindow(...args);
	if (!samples || "builtIn" in samples) throw new Error("no samples");
	return samples;
}

/** The scheme with its document window's record changed. */
function withDocumentWindow(
	change: Partial<SchemeSource["loaded"]["manifest"]["windowTypes"][string]>,
): SchemeSource {
	const { manifest } = source.loaded;
	return {
		...source,
		loaded: {
			...source.loaded,
			manifest: {
				...manifest,
				windowTypes: {
					...manifest.windowTypes,
					"document-window": {
						...manifest.windowTypes["document-window"],
						...change,
					},
				},
			},
		},
	};
}

describe("sampleWindow", () => {
	it("composes the document window at the four sample sizes", () => {
		const samples = samplesOf(source, "document-window", "active", false);
		const { a, b, wide, odd, template } = samples;
		const contentSize = (each: typeof a) => [
			each.fullWidth - each.insets.left - each.insets.right,
			each.fullHeight - each.insets.top - each.insets.bottom,
		];
		expect(contentSize(a)).toEqual([300, 200]);
		expect(contentSize(b)).toEqual([520, 340]);
		expect(contentSize(odd)).toEqual([301, 200]);
		expect(contentSize(wide)).toEqual([300, 200]);
		expect(wide.titleRect.w - a.titleRect.w).toBe(30);

		expect(a.insets).toEqual({ top: 36, right: 8, bottom: 14, left: 8 });
		expect(a.titleRect).toEqual({ x: 128, y: 8, w: 60, h: 21 });
		expect(a.widgets).toEqual([
			{ role: "close", rect: { x: 49, y: 8, w: 20, h: 20 } },
			{ role: "zoom", rect: { x: 258, y: 8, w: 20, h: 20 } },
			{ role: "collapse", rect: { x: 284, y: 8, w: 20, h: 20 } },
		]);
		expect([template.width, template.height]).toEqual([171, 51]);
		for (const each of [a, b, wide, odd])
			expect([each.image.width, each.image.height]).toEqual([
				each.fullWidth,
				each.fullHeight,
			]);
		// The frame's top left piece, drawn as it is in the template.
		const corner = { x: 0, y: 0, w: 46, h: 36 };
		expect(equalImages(crop(a.image, corner), crop(template, corner))).toBe(
			true,
		);
	});

	it("pairs every placed cell across the four compositions", () => {
		const { cells } = samplesOf(source, "document-window", "active", false);
		expect(cells.map((cell) => cell.edge)).toEqual([
			...Array(8).fill("top"),
			...Array(4).fill("bottom"),
			"left",
			"right",
		]);
		// The title's plate, and the fill after the title group.
		expect(cells[4]).toEqual({
			edge: "top",
			code: 5,
			src: { x: 91, y: 0, w: 1, h: 36 },
			a: { x: 128, y: 0, w: 60, h: 36 },
			b: { x: 238, y: 0, w: 60, h: 36 },
			wide: { x: 113, y: 0, w: 90, h: 36 },
			odd: { x: 128, y: 0, w: 60, h: 36 },
		});
		expect(cells[6]).toEqual({
			edge: "top",
			code: 8,
			src: { x: 97, y: 0, w: 8, h: 36 },
			a: { x: 193, y: 0, w: 57, h: 36 },
			b: { x: 303, y: 0, w: 167, h: 36 },
			wide: { x: 208, y: 0, w: 42, h: 36 },
			odd: { x: 193, y: 0, w: 58, h: 36 },
		});
	});

	it("leaves out a placement that is on none of the four sides", () => {
		const compose = vi.mocked(composeWindowChrome);
		const original = compose.getMockImplementation();
		if (!original) throw new Error("no compositor");
		compose.mockImplementation((...args) => {
			const chrome = original(...args);
			const stamp = { ...chrome.placement[0], edge: "popup" as const };
			return { ...chrome, placement: [stamp, ...chrome.placement] };
		});
		try {
			const { cells } = samplesOf(source, "document-window", "active", false);
			expect(cells).toHaveLength(14);
			expect(cells[0].src).toEqual({ x: 0, y: 0, w: 46, h: 36 });
		} finally {
			compose.mockImplementation(original);
		}
	});

	it("composes a collapsed window with no content height", () => {
		const { a, b, cells } = samplesOf(
			source,
			"collapsed-document-window",
			"active",
			true,
		);
		expect(a.fullHeight).toBe(a.insets.top + a.insets.bottom);
		expect(a.fullHeight).toBe(36);
		expect(b.fullWidth - a.fullWidth).toBe(220);
		expect(cells.map((cell) => cell.edge)).toEqual(Array(8).fill("top"));
	});

	it("samples a side type with its bar down the side", () => {
		// The fixture has neither side type, and no strip of their own.
		const strip = createImage(24, 8);
		const added = withAddedWindowType(
			withAddedWindowType(source, "side-floating-utility-window", "dialog"),
			"collapsed-side-utility",
			"dialog",
		);
		const own = source.element(-14298);
		const withStrip: SchemeSource = {
			...added,
			element: (id) =>
				id === -14290 && own ? { ...own, image: strip } : added.element(id),
		};
		const compose = vi.mocked(composeWindowChrome);
		const optionsFor = (from: SchemeSource, typeName: string) => {
			compose.mockClear();
			const samples = samplesOf(
				from,
				typeName,
				"active",
				typeName === "collapsed-side-utility",
			);
			samples.compose(405, 300);
			return { samples, calls: compose.mock.calls };
		};

		for (const [typeName, collapses, sizes] of [
			[
				"side-floating-utility-window",
				"height",
				[
					[300, 200],
					[520, 340],
					[300, 200],
					[301, 200],
					[405, 300],
				],
			],
			[
				"collapsed-side-utility",
				"width",
				[
					[0, 200],
					[0, 340],
					[0, 200],
					[0, 200],
					[0, 300],
				],
			],
		] as const) {
			const { samples, calls } = optionsFor(withStrip, typeName);
			expect(samples.collapses).toBe(collapses);
			expect(calls.map(([, , width, height]) => [width, height])).toEqual(
				sizes,
			);
			for (const [, , , , options] of calls) {
				expect(options).toMatchObject({ sideTitle: true, altWidgets: true });
				expect(options?.widgetCicn).toBe(strip);
			}
			for (const [, , , , options] of optionsFor(added, typeName).calls)
				expect(options?.widgetCicn).toEqual(own?.image);
			const none = withoutElements(added, [-14298]);
			for (const [, , , , options] of optionsFor(none, typeName).calls)
				expect(options?.widgetCicn).toBeNull();
		}

		const { samples } = optionsFor(added, "collapsed-side-utility");
		const { insets, fullWidth, fullHeight } = samples.a;
		expect(fullWidth).toBe(insets.left + insets.right);
		expect(fullHeight).toBe(insets.top + 200 + insets.bottom);
	});

	it("gives a side type no title, whatever its top side has a place for", () => {
		const typeName = "side-floating-utility-window";
		const titled = withAddedWindowType(source, typeName, "document-window");
		for (const collapsed of [false, true]) {
			const samples = samplesOf(titled, typeName, "active", collapsed);
			const none = { x: 0, y: 0, w: 0, h: 0 };
			expect(samples.a.titleRect).toEqual(none);
			expect(samples.compose(405, 300, { titleWidthPx: 47 }).titleRect).toEqual(
				none,
			);
		}
		expect(
			samplesOf(source, "document-window", "active", false).a.titleRect.w,
		).toBeGreaterThan(0);
	});

	it("samples every other type with its bar on top", () => {
		for (const typeName of [
			"titled-utility-window",
			"collapsed-titled-utility",
			"collapsed-document-window",
		]) {
			const compose = vi.mocked(composeWindowChrome);
			compose.mockClear();
			const collapsed = typeName.startsWith("collapsed");
			const { collapses } = samplesOf(source, typeName, "active", collapsed);
			expect(collapses).toBe("height");
			for (const [, , , , options] of compose.mock.calls)
				expect(options?.sideTitle).toBe(false);
		}
	});

	it("samples a pop-up window as its family", () => {
		const compose = vi.mocked(composeWindowChrome);
		const familyOf = (from: SchemeSource, typeName: string) => {
			compose.mockClear();
			samplesOf(from, typeName, "active", false);
			return compose.mock.calls.map(([, , , , options]) => options);
		};
		const added = withAddedWindowType(source, "popup-window", "dialog");
		const popup = familyOf(added, "popup-window");
		expect(popup).toHaveLength(4);
		for (const options of popup)
			expect(options).toMatchObject({ popupFamily: true });
		for (const options of familyOf(added, "dialog"))
			expect(options).toMatchObject({ popupFamily: false });
	});

	it("samples the inactive state from its own art", () => {
		const active = samplesOf(source, "document-window", "active", false);
		const inactive = samplesOf(source, "document-window", "inactive", false);
		expect(inactive.state).toBe("inactive");
		expect(
			equalImages(
				inactive.template,
				source.asset(
					"cicns/cicn-n14336-inactive-document-window.png",
				) as FrameSamples["template"],
			),
		).toBe(true);
		expect(equalImages(inactive.a.image, active.a.image)).toBe(false);
		// An inactive window shows no control box.
		expect(inactive.a.widgets).toEqual([]);
	});

	it.each([
		["document-window", -14330],
		["titled-utility-window", -14298],
	])("draws a pressed box of %s from the strip %i", (typeName, strip) => {
		const element = vi.spyOn(source, "element");
		const samples = samplesOf(source, typeName, "active", false);
		expect(element.mock.calls).toEqual([[strip]]);
		element.mockRestore();

		const pressed = samples.compose(300, 200, { pressedWidget: "close" });
		const close = samples.a.widgets[0];
		expect(close.role).toBe("close");
		expect(differingPixels(pressed.image, samples.a.image)).toBeGreaterThan(0);
		expect(differingPixels(pressed.image, samples.a.image, [close.rect])).toBe(
			0,
		);
	});

	it("composes other sizes and titles", () => {
		const { compose, a } = samplesOf(
			source,
			"document-window",
			"active",
			false,
		);
		expect(equalImages(compose(300, 200).image, a.image)).toBe(true);
		const other = compose(411, 123, { titleWidthPx: 75 });
		expect([other.fullWidth, other.fullHeight]).toEqual([427, 173]);
		expect(other.titleRect.w).toBe(75);
	});

	it("closes up the piece of a box that the window lacks, and shows the one in its place", () => {
		const boxed = withBoxPieces(source);
		/** The pieces before the first fill and after the last, by their lengths. */
		const endsOf = (...lacks: BoxRole[]) => {
			const { cells, a } = samplesOf(
				boxed,
				"document-window",
				"active",
				false,
				lacks,
			);
			const lengths = cells
				.filter(({ edge }) => edge === "top")
				.map((cell) => cell.a.w);
			return {
				lead: lengths.slice(0, 4),
				trail: lengths.slice(-4),
				boxes: a.widgets.map(({ role, rect }) => [role, rect.x]),
			};
		};
		expect(endsOf()).toEqual({
			lead: [40, 0, 21, 8],
			trail: [7, 24, 26, 9],
			boxes: [
				["close", 40],
				["zoom", 258],
				["collapse", 284],
			],
		});
		expect(endsOf("close")).toEqual({
			lead: [40, 9, 0, 8],
			trail: [7, 24, 26, 9],
			boxes: [
				["zoom", 258],
				["collapse", 284],
			],
		});
		expect(endsOf("zoom", "collapse")).toEqual({
			lead: [40, 0, 21, 8],
			trail: [7, 0, 0, 9],
			boxes: [["close", 40]],
		});
	});

	it("closes up the piece of a box in the bottom side too", () => {
		const { edges } = source.loaded.manifest.windowTypes["document-window"];
		const boxed = withDocumentWindow({
			edges: edges && {
				...edges,
				bottom: [
					{ at: 0, part: "part-0" },
					{ at: 40, part: "part-1" },
					{ at: 61, part: "part-2" },
					{ at: 162, part: "part-11" },
					{ at: 171, part: "part-1" },
				],
			},
		});
		const lengths = (...lacks: BoxRole[]) =>
			samplesOf(boxed, "document-window", "active", false, lacks)
				.cells.filter(({ edge }) => edge === "bottom")
				.map((cell) => cell.a.w);
		const whole = lengths();
		expect(whole[1]).toBe(21);
		expect(lengths("close")).toEqual([whole[0], 0, whole[2] + 21, whole[3]]);
	});

	it("draws a box in a fixed piece whether the window has it or not", () => {
		const [whole, without] = [[], ["close"] as const].map(
			(lacks) => samplesOf(source, "document-window", "active", false, lacks).a,
		);
		expect(equalImages(without.image, whole.image)).toBe(true);
		expect(without.widgets.map(({ role }) => role)).toEqual([
			"zoom",
			"collapse",
		]);
	});

	it("counts a box as fixed that an upright side draws over its piece", () => {
		const { parts, edges } =
			source.loaded.manifest.windowTypes["document-window"];
		const withLeft = (left: NonNullable<typeof edges>["left"]) =>
			withDocumentWindow({
				parts: { ...parts, "part-1": { rect: [1, 8, 7, 14] } },
				edges: edges && {
					...edges,
					top: [
						{ at: 0, part: "part-0" },
						{ at: 8, part: "part-2" },
					].concat(edges.top.slice(2)),
					left,
				},
			});
		const fixed = (scheme: SchemeSource) =>
			fixedBoxes(scheme, "document-window", false);
		expect(fixed(withLeft(edges?.left ?? []))).toEqual(["zoom", "collapse"]);
		// This side reaches up to the top of the window.
		expect(
			fixed(
				withLeft([
					{ at: 0, part: "part-0" },
					{ at: 36, part: "part-1" },
					{ at: 37, part: "part-8" },
				]),
			),
		).toEqual(["close", "zoom", "collapse"]);
		expect(fixedBoxes(source, "popup-window", false)).toEqual([]);
	});

	it("returns null for a type the scheme lacks", () => {
		expect(sampleWindow(source, "popup-window", "active", false)).toBeNull();
	});

	it("returns null for a state the scheme has no art for", () => {
		const { chrome } = source.loaded.manifest.windowTypes["document-window"];
		const without = withDocumentWindow({ chrome: { active: chrome.active } });
		expect(
			sampleWindow(without, "document-window", "inactive", false),
		).toBeNull();
		expect(
			sampleWindow(without, "document-window", "active", false),
		).not.toBeNull();
	});

	it("reports a built-in frame", () => {
		expect(
			sampleWindow(
				withDocumentWindow({ model: "corner-sprite" }),
				"document-window",
				"active",
				false,
			),
		).toEqual({ builtIn: true });
	});

	it.each<
		[string, (...args: Parameters<typeof composeWindowChrome>) => boolean]
	>([
		["the large size", (_buffer, _type, width) => width === 520],
		["the wide title", (...args) => args[4]?.titleWidthPx === 90],
		["the odd size", (_buffer, _type, width) => width === 301],
	])("refuses a cell list that is another at %s", (_, isChanged) => {
		const compose = vi.mocked(composeWindowChrome);
		const original = compose.getMockImplementation();
		if (!original) throw new Error("no compositor");
		compose.mockImplementation((...args) => {
			const chrome = original(...args);
			return isChanged(...args)
				? { ...chrome, placement: chrome.placement.slice(1) }
				: chrome;
		});
		try {
			expect(() =>
				sampleWindow(source, "document-window", "active", false),
			).toThrow(new Error("the cell list changes with the window size"));
		} finally {
			compose.mockImplementation(original);
		}
	});

	it.each([
		["document-window", "active", false, 200],
		["document-window", "inactive", false, 200],
		["titled-utility-window", "active", false, 200],
		["collapsed-document-window", "active", true, 0],
	] as const)("tells the compositor what window it draws: %s, %s", (typeName, state, collapsed, height) => {
		const compose = vi.mocked(composeWindowChrome);
		compose.mockClear();
		samplesOf(source, typeName, state, collapsed);
		const type = source.loaded.manifest.windowTypes[typeName];
		expect(compose).toHaveBeenCalledTimes(4);
		const [, drawn, width, contentHeight, options] = compose.mock.calls[0];
		expect(drawn).toBe(type);
		expect([width, contentHeight]).toEqual([300, height]);
		expect(options).toMatchObject({
			active: state === "active",
			collapsed,
			altWidgets: typeName === "titled-utility-window",
			cinf: type.cinf ?? null,
		});
	});
});
