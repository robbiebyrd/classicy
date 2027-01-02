import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
	type ClassicyAssetTree,
	type ClassicyCursorRole,
	type ClassicySystemArtKey,
	resolveClassicyAsset,
	resolveClassicyCursorHotspot,
	resolveClassicyIcon,
} from "@/Appearance/ClassicyAssetRegistry";
import { decodeClassicyPixelArtRows } from "@/Appearance/ClassicyPixelArtSource";
import { ClassicyIcons } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import { decodeClassicyWebp } from "../../../../../bin/classicyWebp";
import "../index";
import system7Json from "../system7.json";
import {
	SYSTEM7_BW_VARIANT,
	SYSTEM7_SELECTED_ICON_IMAGES,
} from "./system7Assets";
import { SYSTEM7_ICON_FILES, SYSTEM7_ICON_REUSE } from "./system7Icons";

// System 7's icons, system art and cursors (plan 0018-dbd §4.1), registered
// alone (the test setup registers no other package): a host that loads only
// System 7 finds every system-art key and cursor role, every icon the
// inventory exports or reuses draws System 7's file in both themes, and
// every other icon is the core's.

const SYSTEM7 = "system7";
const BW = SYSTEM7_BW_VARIANT;
// A lookup with no variant reads the active theme's, so the base tree is read
// with a variant System 7 never registers ("color" is the base tree's).
const BASE = "color";
const repoRoot = path.resolve(import.meta.dirname, "../../../../..");
const assets = import.meta.dirname;
const registrySource = readFileSync(
	path.join(repoRoot, "src/Appearance/ClassicyAssetRegistry.ts"),
	"utf8",
);

const unionMembers = (typeName: string): string[] => {
	const match = new RegExp(`export type ${typeName} =([^;]+);`).exec(
		registrySource,
	);
	return [...(match?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1] ?? "");
};

// The system art the bundles inline, beside the dither checker: masks,
// which a `mask-image` URL would fetch in CORS mode.
const MASK_FILES: Readonly<Record<string, string>> = {
	windowStripes: "window-stripes",
	windowStripesRed: "window-stripes",
	windowUtilityTexture: "window-utility-texture",
};
// And the 1-bit Apple and Help titles' art, the mask of an open title's
// inversion layer (_MenuBar.scss), inline in 1-bit only: the color titles'
// layer draws nothing.
const BW_MASK_FILES: Readonly<Record<string, string>> = {
	appleMenu: "apple-menu",
	helpMenuTitle: "help-button",
};

const iconLeaves = (tree: ClassicyAssetTree, trail = ""): string[] =>
	Object.entries(tree).flatMap(([key, value]) => {
		const keyPath = trail ? `${trail}.${key}` : key;
		return typeof value === "string" ? [keyPath] : iconLeaves(value, keyPath);
	});

const coreIcon = (key: string): string =>
	key
		.split(".")
		.reduce<unknown>(
			(node, segment) => (node as Record<string, unknown>)[segment],
			ClassicyIcons,
		) as string;

const ART_KEYS = unionMembers("ClassicySystemArtKey") as ClassicySystemArtKey[];

/** The Control Strip's pixel art: each key's color rows, then its 1-bit rows. */
const STRIP_ART: Partial<Record<ClassicySystemArtKey, [string, string]>> = {
	controlStripTab: ["control-strip-tab", "control-strip-tab-bw"],
	controlStripTabRight: [
		"control-strip-tab-right",
		"control-strip-tab-right-bw",
	],
	controlStripCollapse: ["control-strip-collapse", "control-strip-collapse-bw"],
	controlStripScrollLeft: [
		"control-strip-scroll-left",
		"control-strip-scroll-left-bw",
	],
	controlStripScrollLeftDisabled: [
		"control-strip-scroll-left-disabled",
		"control-strip-scroll-left-bw",
	],
	controlStripScrollRight: [
		"control-strip-scroll-right",
		"control-strip-scroll-right-bw",
	],
	controlStripScrollRightDisabled: [
		"control-strip-scroll-right-disabled",
		"control-strip-scroll-right-bw",
	],
	popUpSliderTrack: ["popup-slider-track", "popup-slider-track-bw"],
	popUpSliderThumb: ["popup-slider-thumb", "popup-slider-thumb-bw"],
};
const CURSOR_ROLES = unionMembers("ClassicyCursorRole") as ClassicyCursorRole[];
const ICON_KEYS = iconLeaves(ClassicyIcons);

/** A cursor PNG's chunk types, and its RGBA pixels when it is 8-bit RGBA, unfiltered (the export's own writer). */
const png = (file: string) => {
	const bytes = readFileSync(file);
	const types: string[] = [];
	const idat: Buffer[] = [];
	let width = 0;
	let height = 0;
	let rgba = false;
	for (let at = 8; at < bytes.length; ) {
		const length = bytes.readUInt32BE(at);
		const type = bytes.toString("latin1", at + 4, at + 8);
		const data = bytes.subarray(at + 8, at + 8 + length);
		types.push(type);
		if (type === "IHDR") {
			width = data.readUInt32BE(0);
			height = data.readUInt32BE(4);
			rgba = data[8] === 8 && data[9] === 6;
		}
		if (type === "IDAT") idat.push(data);
		at += 12 + length;
	}
	const pixels: number[][] = [];
	if (rgba) {
		const raw = inflateSync(Buffer.concat(idat));
		for (let y = 0; y < height; y++) {
			if (raw[y * (width * 4 + 1)] !== 0) return { types, pixels: undefined };
			for (let x = 0; x < width; x++) {
				const at = y * (width * 4 + 1) + 1 + x * 4;
				pixels.push([...raw.subarray(at, at + 4)]);
			}
		}
	}
	return { types, pixels: rgba ? pixels : undefined };
};

const filesUnder = (dir: string, extension: string): string[] =>
	(readdirSync(path.join(assets, dir), { recursive: true }) as string[])
		.filter((file) => file.endsWith(extension))
		.map((file) => path.join(assets, dir, file));
const pngsUnder = (dir: string): string[] => filesUnder(dir, ".png");
const webpsUnder = (dir: string): string[] => filesUnder(dir, ".webp");

/** A WebP's RIFF chunk types (after the `WEBP` form type). */
const webpChunks = (file: string): string[] => {
	const bytes = readFileSync(file);
	expect(bytes.toString("latin1", 0, 4), file).toBe("RIFF");
	expect(bytes.toString("latin1", 8, 12), file).toBe("WEBP");
	const types: string[] = [];
	for (let at = 12; at + 8 <= bytes.length; ) {
		const length = bytes.readUInt32LE(at + 4);
		types.push(bytes.toString("latin1", at, at + 4));
		at += 8 + length + (length & 1);
	}
	return types;
};

/** A WebP's pixels, as RGBA quadruples. */
const webpPixels = async (file: string): Promise<number[][]> => {
	const { data } = await decodeClassicyWebp(new Uint8Array(readFileSync(file)));
	const pixels: number[][] = [];
	for (let at = 0; at < data.length; at += 4)
		pixels.push([...data.subarray(at, at + 4)]);
	return pixels;
};

describe("System 7's assets", () => {
	it("draws the bw variant in the 1-bit theme and the base tree in color", () => {
		const variants = system7Json.presets.map((theme) => [
			theme.id,
			"assetVariant" in theme ? theme.assetVariant : undefined,
		]);
		expect(variants).toEqual([
			["system7", BW],
			["system7-color", undefined],
		]);
	});

	// docs/system7-asset-inventory.md, "Image rules": the icons, art and
	// wallpapers are lossless WebP (plan 0019-fb7 §6.5), the cursors PNG.
	describe("files", () => {
		const webps = [
			...webpsUnder("icons"),
			...webpsUnder("art"),
			...webpsUnder("wallpapers"),
		];
		const cursors = pngsUnder("cursors");

		it("are WebP, but for the cursors, which are PNG", () => {
			expect(webps.length).toBe(381);
			for (const dir of ["icons", "art", "wallpapers"])
				expect(pngsUnder(dir), dir).toEqual([]);
			expect(cursors.length).toBe(12);
			expect(webpsUnder("cursors")).toEqual([]);
		});

		it("carry no color profile or metadata: a WebP is one lossless VP8L chunk", () => {
			for (const file of webps)
				expect(webpChunks(file), file).toEqual(["VP8L"]);
		});

		it("carry no color profile or metadata: a cursor holds only the chunks that hold pixels", () => {
			for (const file of cursors)
				expect(
					png(file).types.filter(
						(type) => !["IHDR", "PLTE", "tRNS", "IDAT", "IEND"].includes(type),
					),
					file,
				).toEqual([]);
		});

		/** Each file with its pixels: the WebPs decoded, the cursors read. */
		const drawn = async (files: readonly string[]) =>
			Promise.all(
				files.map(
					async (file) =>
						[
							file,
							file.endsWith(".webp")
								? await webpPixels(file)
								: // Every cursor is the export's own RGBA, so none goes
									// unchecked.
									png(file).pixels,
						] as const,
				),
			);

		it("keep 1-bit files and cursors to opaque black, opaque white and clear", async () => {
			const oneBit = [
				...webpsUnder("icons/bw"),
				...webpsUnder("art/bw"),
				...cursors,
			];
			let checked = 0;
			for (const [file, pixels] of await drawn(oneBit)) {
				checked++;
				expect(pixels, `${file} is 8-bit RGBA, unfiltered`).toBeDefined();
				for (const [r, g, b, a] of pixels ?? []) {
					const ok =
						(a === 0 && r === 0 && g === 0 && b === 0) ||
						(a === 255 && r === g && g === b && (r === 0 || r === 255));
					if (!ok) expect([r, g, b, a], file).toBe("black, white or clear");
				}
			}
			expect(checked).toBe(oneBit.length);
			expect(checked).toBeGreaterThan(100);
		});

		it("never hold partial alpha", async () => {
			for (const [file, pixels] of await drawn([...webps, ...cursors]))
				for (const [, , , a] of pixels ?? [])
					if (a !== 0 && a !== 255) expect(a, file).toBe("0 or 255");
		});
	});

	describe("system art", () => {
		// Every key but the Windows shell's Start menu banner, Taskbar
		// Properties' preview and Find: All Files' animation, which only a
		// package with the Windows shell draws, Platinum's pressed help
		// glyph (Mac OS 8.5's darkened icon), which only Platinum's sheet
		// reads, the full-screen boot screen, which replaces System 7's own
		// panel, and the shared, mounted, locked and script badges: no package
		// draws them yet and the default package registers none, so nothing of
		// another package can show through.
		it("registers every ClassicySystemArtKey", () => {
			expect(ART_KEYS.length).toBeGreaterThan(40);
			for (const variant of [BASE, BW])
				expect(
					ART_KEYS.filter(
						(key) =>
							key !== "startMenuBanner" &&
							key !== "bootScreen" &&
							key !== "taskbarPreview" &&
							key !== "taskbarPreviewShadow" &&
							key !== "findAnimation" &&
							key !== "helpButtonPressed" &&
							key !== "sharedBadge" &&
							key !== "mountedBadge" &&
							key !== "lockedBadge" &&
							key !== "scriptBadge" &&
							!resolveClassicyAsset("systemArt", key, SYSTEM7, variant),
					),
					String(variant),
				).toEqual([]);
		});

		it("gives the 1-bit theme its own file where the look differs", () => {
			const differs = ART_KEYS.filter(
				(key) =>
					!(key in STRIP_ART) &&
					resolveClassicyAsset("systemArt", key, SYSTEM7, BW) !==
						resolveClassicyAsset("systemArt", key, SYSTEM7, BASE),
			);
			expect(differs.sort()).toEqual(
				[
					"appleMenu",
					"fileDialogFolderIcon",
					"helpButton",
					"helpMenuTitle",
					"startupLogo",
					"trashEmpty",
					"trashFull",
					"windowGrip",
					"windowStripes",
					"windowStripesRed",
					"windowUtilityTexture",
					"zoomGlyph",
				].sort(),
			);
			for (const key of differs) {
				if (key in MASK_FILES) continue;
				if (!(key in BW_MASK_FILES))
					expect(resolveClassicyAsset("systemArt", key, SYSTEM7, BW)).toMatch(
						/\/art\/bw\//,
					);
				expect(resolveClassicyAsset("systemArt", key, SYSTEM7, BASE)).toMatch(
					/\/art\/color\//,
				);
			}
		});

		// The title bar's stripes and the windoid's dots are masks too
		// (_Window.scss), fetched in CORS mode as URLs, so each is registered
		// as its file's own bytes, inline, per theme, and so are the 1-bit
		// Apple and Help titles' art (_MenuBar.scss), in 1-bit (verify-dist
		// holds the build to it).
		it("registers the stripe, dot and 1-bit title masks inline, each its theme's file", () => {
			for (const [key, file] of Object.entries(MASK_FILES))
				for (const variant of [BW, BASE]) {
					const bytes = readFileSync(
						path.join(assets, "art", variant, `${file}.webp`),
					);
					expect(
						resolveClassicyAsset("systemArt", key, SYSTEM7, variant),
						`${key} ${variant}`,
					).toBe(`data:image/webp;base64,${bytes.toString("base64")}`);
				}
			for (const [key, file] of Object.entries(BW_MASK_FILES)) {
				const bytes = readFileSync(
					path.join(assets, "art", BW, `${file}.webp`),
				);
				expect(resolveClassicyAsset("systemArt", key, SYSTEM7, BW), key).toBe(
					`data:image/webp;base64,${bytes.toString("base64")}`,
				);
				expect(
					resolveClassicyAsset("systemArt", key, SYSTEM7, BASE),
					key,
				).toMatch(/\/art\/color\//);
			}
		});

		// Plan 0018-dbd §3.7: the Control Strip's art is the 7.5 Control Strip
		// panel's own bitmaps (docs/system7-asset-inventory.md, "Desktop
		// pattern and Control Strip"), one set of rows per theme, written by
		// bin/export-pixel-art.mjs.
		it("draws the Control Strip from the 7.5 panel's bitmaps, its own rows per theme", () => {
			const rows = (file: string) =>
				readFileSync(
					path.join(assets, "pixelart", `${file}.txt`),
					"utf8",
				).split("\n");
			const drawn = (key: ClassicySystemArtKey, variant: string) =>
				decodeClassicyPixelArtRows(
					resolveClassicyAsset("systemArt", key, SYSTEM7, variant),
				);
			for (const [key, [color, bw]] of Object.entries(STRIP_ART) as [
				ClassicySystemArtKey,
				[string, string],
			][]) {
				expect(drawn(key, BASE), key).toEqual(rows(color));
				expect(drawn(key, BW), key).toEqual(rows(bw));
				// Black and white only in 1-bit; System 7 Color's tokens in color.
				expect(rows(bw).join(""), key).toMatch(/^[KW.]+$/);
				expect(rows(color).join(""), key).toMatch(/^[KW12457bmn.]+$/);
				// Each theme's glyph is the same shape.
				const shape = (r: string[]) =>
					r.map((row) => row.replace(/[^.]/g, "#"));
				if (key !== "popUpSliderTrack")
					expect(shape(rows(bw)), key).toEqual(shape(rows(color)));
			}
			// The tab's lowest row is the panel's #444444 (token m, drawn in
			// System 7's controlStrip.darkEdge), the dots above it #555555.
			expect(rows("control-strip-tab")[22]).toBe("K5mmmmmmKK.......");
			expect(rows("control-strip-tab").slice(0, 22).join("")).not.toContain(
				"m",
			);
			// The collapse box's inner square is shaded in the dark edge too,
			// as the running strip draws it (`color-controlstrip.png`), its
			// outer square the panel's #555555 (token 7).
			expect(rows("control-strip-collapse")).toEqual([
				"77777777",
				"7bbbbbbb",
				"7b5555mW",
				"7b5555mW",
				"7b5555mW",
				"7b5555mW",
				"7bmmmmmW",
				"7bWWWWWW",
			]);
			// The 1-bit slider's channel is the 50% checker.
			expect(rows("popup-slider-track-bw")[10]).toBe("KWKWKWKWK.");
			expect(rows("popup-slider-track-bw")[11]).toBe("KWKKWKKWK.");
		});

		// verify-dist holds the build to it: the dither checker is the one
		// SVG the bundles inline (a mask, fetched in CORS mode as a URL).
		it("registers the dither checker inline, a currentColor checker", () => {
			const checker = resolveClassicyAsset(
				"systemArt",
				"ditherChecker",
				SYSTEM7,
			);
			expect(checker).toMatch(/^data:image\/svg\+xml,/);
			expect(decodeURIComponent(checker ?? "")).toContain("currentColor");
		});

		it("takes the About logo, pre-boot halftone and QuickTime thumbs from the core", () => {
			expect(resolveClassicyAsset("systemArt", "aboutLogo", SYSTEM7)).toBe(
				ClassicyIcons.classicy.logo,
			);
			expect(resolveClassicyAsset("systemArt", "halftoneLarge", SYSTEM7)).toBe(
				ClassicyIcons.ui.halftoneLarge,
			);
			expect(
				resolveClassicyAsset("systemArt", "quickTimeThumbSlider", SYSTEM7),
			).toBe(ClassicyIcons.system.quicktime.thumbSlider);
		});
	});

	describe("cursors", () => {
		// Every role but `help`, the contextual Help pointer of Windows' What's
		// This? (WIG Ch.12 "Context-Sensitive Help", p.273): System 7 had no
		// such mode, so it registers none; nor `notAllowed` and `appStarting`,
		// Windows' Unavailable and Working in Background pointers (WIG Ch.4
		// Table 4.1), which only the Windows 98 package's stylesheet reads.
		it("registers every ClassicyCursorRole but help, notAllowed and appStarting", () => {
			expect(CURSOR_ROLES.length).toBeGreaterThan(10);
			expect(
				CURSOR_ROLES.filter(
					(role) => !resolveClassicyAsset("cursors", role, SYSTEM7),
				),
			).toEqual(["help", "notAllowed", "appStarting"]);
		});

		it("points each cursor at its CURS hotspot, the arrow at its tip", () => {
			const hotspots = Object.fromEntries(
				CURSOR_ROLES.map((role) => [
					role,
					resolveClassicyCursorHotspot(role, SYSTEM7),
				]),
			);
			expect(hotspots).toEqual({
				arrow: [1, 1],
				watch: [8, 8],
				// The core's hand, which the stylesheets point at 8 8.
				hand: undefined,
				ibeam: [7, 4],
				crosshair: [5, 5],
				resizeLr: [8, 8],
				resizeUd: [8, 8],
				resizeNwse: [8, 8],
				resizeNesw: [8, 8],
				resizeU: [8, 8],
				resizeD: [8, 8],
				resizeL: [8, 8],
				resizeR: [8, 8],
				help: undefined,
			});
		});
	});

	describe("icons", () => {
		const exported = Object.keys(SYSTEM7_ICON_FILES);
		const reused = Object.keys(SYSTEM7_ICON_REUSE);

		// Story 0197-s0z: every color icon image has its pre-rendered selected
		// rendering, icons/selected/<size>/<stem>.webp, registered for it; the
		// 1-bit images (which invert) have none.
		it("registers every color icon image's selected rendering, and no 1-bit one's", () => {
			const pairs = Object.entries(SYSTEM7_SELECTED_ICON_IMAGES);
			const colorFiles = ["16", "32"].flatMap(
				(size) => readdirSync(path.join(assets, "icons", "color", size)).length,
			);
			expect(pairs).toHaveLength(colorFiles.reduce((a, b) => a + b, 0));
			for (const [image, selected] of pairs) {
				expect(image).toMatch(/icons\/color\/\d+\//);
				expect(selected).toBe(
					image.replace("/icons/color/", "/icons/selected/"),
				);
			}
			for (const key of Object.keys(SYSTEM7_ICON_FILES)) {
				const leaf = resolveClassicyIcon(key, SYSTEM7);
				if (!leaf) continue;
				for (const src of [leaf.src, leaf.small])
					if (src?.includes("/icons/color/"))
						expect(SYSTEM7_SELECTED_ICON_IMAGES[src], key).toBeDefined();
			}
		});

		it("names only keys of the core icon tree, each once", () => {
			expect(
				[...exported, ...reused].filter((k) => !ICON_KEYS.includes(k)),
			).toEqual([]);
			expect(exported.filter((key) => reused.includes(key))).toEqual([]);
			for (const [key, target] of Object.entries(SYSTEM7_ICON_REUSE))
				expect(exported, key).toContain(target);
		});

		it("draws each exported key's own files: color in the base tree, 1-bit in bw", () => {
			for (const [key, stem] of Object.entries(SYSTEM7_ICON_FILES)) {
				const color = resolveClassicyIcon(key, SYSTEM7, BASE);
				const bw = resolveClassicyIcon(key, SYSTEM7, BW);
				expect(color?.src, key).toMatch(
					new RegExp(`/icons/color/(32|16)/${stem}\\.webp$`),
				);
				expect(bw?.src, key).toMatch(
					new RegExp(`/icons/bw/(32|16)/${stem}\\.webp$`),
				);
				// A family with a 16 px image draws it at the small size.
				const has16 = existsSync(
					path.join(assets, `icons/color/16/${stem}.webp`),
				);
				expect(color?.small !== undefined, key).toBe(has16);
				if (has16) {
					expect(color?.small, key).toMatch(/\/icons\/color\/16\//);
					expect(bw?.small, key).toMatch(/\/icons\/bw\/16\//);
				}
			}
		});

		// System ICN# 3 is the generic compact Mac the System's BNDL gives
		// several types (the same image as -16482); the Finder's own icon is
		// Finder 3967.
		it("draws the Finder's own icon for system.macos, not the compact Mac", () => {
			for (const variant of [BASE, BW])
				for (const size of ["32", "16"]) {
					const dir = path.join(
						assets,
						"icons",
						variant === BW ? "bw" : "color",
						size,
					);
					expect(
						readFileSync(path.join(dir, "system-macos.webp")).equals(
							readFileSync(path.join(dir, "system-mac.webp")),
						),
						`${variant} ${size}`,
					).toBe(false);
				}
			expect(
				resolveClassicyAsset("icons", "system.macos", SYSTEM7, BASE),
			).not.toBe(resolveClassicyAsset("icons", "system.mac", SYSTEM7, BASE));
		});

		it("draws a reused key as the key it reuses, in both themes", () => {
			for (const [key, target] of Object.entries(SYSTEM7_ICON_REUSE))
				for (const variant of [BASE, BW])
					expect(resolveClassicyIcon(key, SYSTEM7, variant), key).toEqual(
						resolveClassicyIcon(target, SYSTEM7, variant),
					);
		});

		it("leaves every other key to the core's image", () => {
			const core = ICON_KEYS.filter(
				(key) => !exported.includes(key) && !reused.includes(key),
			);
			expect(core.length).toBeGreaterThan(100);
			for (const key of core)
				for (const variant of [BASE, BW])
					expect(
						resolveClassicyAsset("icons", key, SYSTEM7, variant),
						key,
					).toBe(coreIcon(key));
		});

		// docs/system7-asset-inventory.md is the map: each row's decision is
		// what System 7 registers for its key.
		it("registers each key as the inventory decides: export, reuse or core", () => {
			const doc = readFileSync(
				path.join(repoRoot, "docs/system7-asset-inventory.md"),
				"utf8",
			);
			const icons = doc.slice(
				doc.indexOf("\n## Icons\n"),
				doc.indexOf("\n## System art\n"),
			);
			const rows = icons
				.split("\n")
				.filter((line) => /^\| (\[[ x]\]|—) \| `/.test(line))
				.map((line) =>
					line
						.replace(/^\||\|$/g, "")
						.split("|")
						.map((cell) => cell.trim()),
				);
			const code = (cell = "") => /`([^`]+)`/.exec(cell)?.[1] ?? "";
			expect(rows.length).toBe(ICON_KEYS.length);
			for (const [done, keyCell, , decision, source, , file] of rows) {
				const key = code(keyCell);
				if (decision === "export") {
					expect(done, key).toBe("[x]");
					expect(`${SYSTEM7_ICON_FILES[key]}.webp`, key).toBe(code(file));
				} else if (decision === "reuse") {
					expect(SYSTEM7_ICON_REUSE[key], key).toBe(code(source));
				} else {
					expect(decision, key).toBe("core");
					expect(SYSTEM7_ICON_FILES[key] ?? SYSTEM7_ICON_REUSE[key], key).toBe(
						undefined,
					);
				}
			}
		});

		it("ships every icon file a key names, and no other", () => {
			const onDisk = ["color", "bw"].flatMap((variant) =>
				["32", "16"].flatMap((size) =>
					readdirSync(path.join(assets, "icons", variant, size)).map(
						(file) => `${variant}/${size}/${file}`,
					),
				),
			);
			const stems = new Set(Object.values(SYSTEM7_ICON_FILES));
			expect(
				onDisk.filter((file) => !stems.has(path.basename(file, ".webp"))),
			).toEqual([]);
			// Every family has the same files in both variants.
			for (const size of ["32", "16"])
				expect(
					readdirSync(path.join(assets, "icons", "bw", size)).sort(),
					size,
				).toEqual(
					readdirSync(path.join(assets, "icons", "color", size)).sort(),
				);
			for (const stem of stems)
				expect(
					onDisk.some((file) => file.endsWith(`/${stem}.webp`)),
					stem,
				).toBe(true);
		});
	});
});
