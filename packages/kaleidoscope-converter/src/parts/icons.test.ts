import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
	NOT_IN_MAC_OS_85,
	SYSTEM_ICONS_85,
} from "../../../appearance/platinum/bin/systemIcons85.ts";
import { crop, type Image } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { UNDRAWN_SYSTEM_ART } from "../report.ts";
import { flatIcon, type TestIcon, withIcons } from "../testing/sources.ts";
import {
	aliasBadgeRule,
	CONTROL_ART_RANGES,
	convertIcons,
	ICON_TABLE,
	ownIconKey,
} from "./icons.ts";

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

// Each picture is of another color, so that none passes for another.
let shade = 0;
const large = (): Image => flatIcon(32, [++shade, 100, 200]);
const small = (): Image => flatIcon(16, [++shade, 200, 100]);

const icon = (id: number, type: TestIcon["type"]): TestIcon => ({
	id,
	type,
	image: type.startsWith("icl") ? large() : small(),
});

const convert = (...icons: TestIcon[]) =>
	convertIcons(withIcons(source, icons));
type Icons = ReturnType<typeof convertIcons>;

const pathsOf = ({ icons }: Icons) => icons.map(({ path }) => path);
const entryAt = ({ icons }: Icons, path: string) =>
	icons.find((each) => each.path === path);

const NO_ICONS: Icons = {
	icons: [],
	systemArt: {},
	aliasBadgeBox: null,
	report: { declared: [], own: [], controlArt: [] },
};

describe("convertIcons", () => {
	it("puts a system icon on its declaration", () => {
		const folder = icon(-3999, "icl8");
		expect(convert(folder)).toEqual({
			...NO_ICONS,
			icons: [
				{ path: "system.folders.directory", image: folder.image, small: null },
			],
			report: {
				declared: [
					{ id: -3999, paths: ["system.folders.directory"], systemArt: null },
				],
				own: [],
				controlArt: [],
			},
		});
	});

	it("gives an icon its 16-pixel form as the small image", () => {
		const folder = icon(-3999, "icl8");
		const system = icon(-3983, "icl8");
		const folderSmall = icon(-3999, "ics8");
		const systemSmall = icon(-3983, "ics8");
		const both = convert(folder, system, folderSmall, systemSmall);
		expect(entryAt(both, "system.folders.directory")).toEqual({
			path: "system.folders.directory",
			image: folder.image,
			small: folderSmall.image,
		});
		expect(entryAt(both, "system.folders.system")).toEqual({
			path: "system.folders.system",
			image: system.image,
			small: systemSmall.image,
		});
		const alone = convert(folder, system);
		expect(entryAt(alone, "system.folders.directory")?.small).toBeNull();
		expect(entryAt(alone, "system.folders.system")?.small).toBeNull();
	});

	it("prefers the 8-bit form and falls back to the 4-bit one", () => {
		const [large8, large4, small8, small4] = (
			["icl8", "icl4", "ics8", "ics4"] as const
		).map((type) => icon(-3999, type));
		const folder = (...icons: TestIcon[]) =>
			entryAt(convert(...icons), "system.folders.directory");
		// The 4-bit form first, so that the order does not decide.
		expect(folder(large4, large8)?.image).toEqual(large8.image);
		expect(folder(large4)?.image).toEqual(large4.image);
		expect(folder(large8, small4, small8)?.small).toEqual(small8.image);
		expect(folder(large8, small4)?.small).toEqual(small4.image);
	});

	it("takes an icon without a mask as it is", () => {
		const folder = icon(-3999, "icl8");
		const { image } = convert({ ...folder, masked: false }).icons[0];
		expect(image).toEqual(folder.image);
		const alphas = image.data.filter((_, i) => i % 4 === 3);
		expect(alphas).toHaveLength(32 * 32);
		expect(alphas.every((alpha) => alpha === 255)).toBe(true);
	});

	it("never puts a small picture on a 32-pixel declaration", () => {
		const folder = icon(-3999, "ics8");
		expect(convert(folder)).toEqual({
			...NO_ICONS,
			icons: [
				{ path: "kaleidoscope.icons.n3999", image: folder.image, small: null },
			],
			report: {
				declared: [],
				own: [{ id: -3999, key: "kaleidoscope.icons.n3999" }],
				controlArt: [],
			},
		});
	});

	it("cuts the alias badge to the box of its opaque pixels", () => {
		const box = { x: 0, y: 23, w: 9, h: 9 };
		const image = flatIcon(32, [10, 20, 30], box);
		expect(convert({ id: -20789, type: "icl8", image })).toEqual({
			icons: [],
			systemArt: { aliasBadge: crop(image, box) },
			aliasBadgeBox: { x: 0, y: 23, width: 9, height: 9 },
			report: {
				declared: [{ id: -20789, paths: [], systemArt: "aliasBadge" }],
				own: [],
				controlArt: [],
			},
		});
	});

	it("finds the box of a badge that is no filled square", () => {
		// Two pixels at opposite corners of the box.
		const image = flatIcon(32, [10, 20, 30], { x: 3, y: 28, w: 1, h: 1 });
		image.data[(20 * 32 + 11) * 4 + 3] = 255;
		const { systemArt, aliasBadgeBox } = convert({
			id: -20789,
			type: "icl8",
			image,
		});
		expect(aliasBadgeBox).toEqual({ x: 3, y: 20, width: 9, height: 9 });
		expect(systemArt.aliasBadge).toEqual(
			crop(image, { x: 3, y: 20, w: 9, h: 9 }),
		);
	});

	it.each([
		["alias", -20789],
		["locked", -20786],
	])("registers no %s badge from a clear picture", (_, id) => {
		const image = flatIcon(32, [0, 0, 0], { x: 0, y: 0, w: 0, h: 0 });
		const key = ownIconKey(id);
		expect(convert({ id, type: "icl8", image })).toEqual({
			...NO_ICONS,
			icons: [{ path: key, image, small: null }],
			report: { declared: [], own: [{ id, key }], controlArt: [] },
		});
	});

	it.each([
		["alias", -20789],
		["shared", -20788],
	])("registers no %s badge that has no mask", (_, id) => {
		// BeOS's is a white square with a small arrow: it would hide the icon.
		const image = flatIcon(32, [255, 255, 255]);
		const key = ownIconKey(id);
		expect(convert({ id, type: "icl8", image, masked: false })).toEqual({
			...NO_ICONS,
			icons: [{ path: key, image, small: null }],
			report: {
				declared: [],
				own: [{ id, key }],
				controlArt: [],
				badgesWithoutMask: [id],
			},
		});
	});

	it("registers the four other badges as system art, cut the same way", () => {
		const badges = [
			[-20788, "sharedBadge"],
			[-20787, "mountedBadge"],
			[-20786, "lockedBadge"],
			[-20740, "scriptBadge"],
		] as const;
		const box = { x: 0, y: 25, w: 7, h: 7 };
		const images = badges.map(([id]) =>
			flatIcon(32, [-id % 251, 60, 120], box),
		);
		expect(
			convert(
				...badges.map(([id], i) => ({
					id,
					type: "icl8" as const,
					image: images[i],
				})),
			),
		).toEqual({
			icons: [],
			systemArt: Object.fromEntries(
				badges.map(([, key], i) => [key, crop(images[i], box)]),
			),
			aliasBadgeBox: null,
			report: {
				declared: badges.map(([id, key]) => ({
					id,
					paths: [],
					systemArt: key,
				})),
				own: [],
				controlArt: [],
			},
		});
	});

	it("takes the first of a row's ids the scheme holds", () => {
		const old = icon(14000, "icl8");
		const alone = convert(old);
		expect(pathsOf(alone)).toEqual(["system.files.sound"]);
		expect(alone.icons[0].image).toEqual(old.image);

		const sound = icon(-3810, "icl8");
		const both = convert(old, sound);
		expect(entryAt(both, "system.files.sound")?.image).toEqual(sound.image);
		expect(entryAt(both, "kaleidoscope.icons.p14000")?.image).toEqual(
			old.image,
		);
		expect(both.report).toEqual({
			declared: [{ id: -3810, paths: ["system.files.sound"], systemArt: null }],
			own: [{ id: 14000, key: "kaleidoscope.icons.p14000" }],
			controlArt: [],
		});
		// One with no 32-pixel form is not one the row can use.
		const smallSound = convert(old, icon(-3810, "ics8"));
		expect(entryAt(smallSound, "system.files.sound")?.image).toEqual(old.image);
		expect(smallSound.report.own.map(({ id }) => id)).toEqual([-3810]);
	});

	it("registers every path of a row", () => {
		const file = icon(-4000, "icl8");
		const fonts = icon(-3968, "icl8");
		const { icons, report } = convert(file, fonts);
		expect(icons).toEqual([
			{ path: "system.files.file", image: file.image, small: null },
			{ path: "system.files.document", image: file.image, small: null },
			{ path: "system.folders.fonts", image: fonts.image, small: null },
			{ path: "system.folders.folderFonts", image: fonts.image, small: null },
		]);
		expect(report.declared).toEqual([
			{
				id: -4000,
				paths: ["system.files.file", "system.files.document"],
				systemArt: null,
			},
			{
				id: -3968,
				paths: ["system.folders.fonts", "system.folders.folderFonts"],
				systemArt: null,
			},
		]);
	});

	it("registers the Trash as system art and under Platinum's paths", () => {
		const empty = icon(-3993, "icl8");
		const emptySmall = icon(-3993, "ics8");
		const full = icon(-3984, "icl8");
		const { icons, systemArt, report } = convert(empty, emptySmall, full);
		expect(systemArt).toEqual({
			trashEmpty: empty.image,
			trashFull: full.image,
		});
		expect(icons).toEqual([
			{
				path: "system.trash.empty",
				image: empty.image,
				small: emptySmall.image,
			},
			{ path: "system.trash.full", image: full.image, small: null },
		]);
		expect(report.declared).toEqual([
			{ id: -3993, paths: ["system.trash.empty"], systemArt: "trashEmpty" },
			{ id: -3984, paths: ["system.trash.full"], systemArt: "trashFull" },
		]);
	});

	it("takes the Apple menu's picture from the 16-pixel form", () => {
		const large8 = icon(-16386, "icl8");
		const small8 = icon(-16386, "ics8");
		for (const [icons, image] of [
			[[large8, small8], small8.image],
			[[small8], small8.image],
			[[large8], large8.image],
		] as const)
			expect(convert(...icons)).toEqual({
				...NO_ICONS,
				systemArt: { appleMenu: image },
				report: {
					declared: [{ id: -16386, paths: [], systemArt: "appleMenu" }],
					own: [],
					controlArt: [],
				},
			});
	});

	it("registers an id no row names under the package's own key", () => {
		const own = icon(-12345, "icl8");
		const ownSmall = icon(-12345, "ics8");
		const positive = icon(128, "ics8");
		const { icons, report } = convert(positive, own, ownSmall);
		expect(icons).toEqual([
			{
				path: "kaleidoscope.icons.n12345",
				image: own.image,
				small: ownSmall.image,
			},
			{ path: "kaleidoscope.icons.p128", image: positive.image, small: null },
		]);
		expect(report).toEqual({
			declared: [],
			own: [
				{ id: -12345, key: "kaleidoscope.icons.n12345" },
				{ id: 128, key: "kaleidoscope.icons.p128" },
			],
			controlArt: [],
		});
		expect(ownIconKey(0)).toBe("kaleidoscope.icons.p0");
	});

	it("counts control art kept in icon resources and registers none of it", () => {
		expect(convert(icon(-10230, "ics8"), icon(-14330, "ics8"))).toEqual({
			...NO_ICONS,
			report: { declared: [], own: [], controlArt: [-14330, -10230] },
		});
		const drawn = convert(icon(-14330, "icl8"), icon(-14330, "ics8"));
		expect(pathsOf(drawn)).toEqual(["kaleidoscope.icons.n14330"]);
		expect(drawn.report.controlArt).toEqual([]);
	});

	it("holds the first and the last id of each range of control art", () => {
		expect(CONTROL_ART_RANGES).toEqual([
			[-14336, -14315],
			[-10240, -10197],
		]);
		const ids = [
			-14337, -14336, -14315, -14314, -10241, -10240, -10197, -10196,
		];
		const { report } = convert(...ids.map((id) => icon(id, "ics4")));
		expect(report.controlArt).toEqual([-14336, -14315, -10240, -10197]);
		expect(report.own.map(({ id }) => id)).toEqual([
			-14337, -14314, -10241, -10196,
		]);
	});

	it("places every icon id once", () => {
		const { report } = convert(
			icon(-3999, "icl8"),
			icon(-3823, "icl8"),
			icon(14000, "icl8"),
			icon(-12345, "icl8"),
			icon(-12345, "ics8"),
			icon(-14330, "ics8"),
		);
		expect(report.declared.map(({ id }) => id)).toEqual([-3999, 14000]);
		expect(report.own.map(({ id }) => id)).toEqual([-12345, -3823]);
		expect(report.controlArt).toEqual([-14330]);
	});

	it("sorts the report's lists by id, whatever the order of the scheme and the table", () => {
		const { report } = convert(
			...[14000, 1000, -3999, 128, 2, -20803, -12345, -3993].map((id) =>
				icon(id, "icl8"),
			),
			...[-10230, -14330, -10240].map((id) => icon(id, "ics8")),
		);
		expect(report.declared.map(({ id }) => id)).toEqual([
			-20803, -3999, -3993, 2, 14000,
		]);
		expect(report.own.map(({ id }) => id)).toEqual([-12345, 128, 1000]);
		expect(report.controlArt).toEqual([-14330, -10240, -10230]);
	});

	it("takes no declaration from the scheme", () => {
		const known = new Set(ICON_TABLE.flatMap(({ paths }) => paths));
		const ids = [...ICON_TABLE.flatMap((row) => row.ids), -12345, 128, 9000];
		const paths = pathsOf(convert(...ids.map((id) => icon(id, "icl8"))));
		expect(new Set(paths).size).toBe(paths.length);
		expect(paths.length).toBeGreaterThan(known.size);
		expect(
			paths.filter(
				(path) => !known.has(path) && !path.startsWith("kaleidoscope.icons."),
			),
		).toEqual([]);
	});

	it("places the Reference scheme's one icon under the package's own key", () => {
		const converted = convertIcons(source);
		expect(converted).toEqual({
			...NO_ICONS,
			icons: [
				{
					path: "kaleidoscope.icons.n16455",
					image: source.asset("icons/icl8-n16455.png"),
					small: source.asset("icons/ics8-n16455.png"),
				},
			],
			report: {
				declared: [],
				own: [{ id: -16455, key: "kaleidoscope.icons.n16455" }],
				controlArt: [],
			},
		});
		expect(converted.icons[0].image).toMatchObject({ width: 32, height: 32 });
		expect(converted.icons[0].small).toMatchObject({ width: 16, height: 16 });
	});
});

/** The rows on the declarations the core had, as the plan lists them. */
const FIRST_ROWS: [ids: number[], paths: string[]][] = [
	[[-4000], ["system.files.file", "system.files.document"]],
	[[-3999], ["system.folders.directory"]],
	[[-3998], ["system.drives.floppy"]],
	[[-3996], ["system.files.application"]],
	[[-3995], ["system.drives.disk"]],
	[[-3992], ["system.desktop.desktop"]],
	[[-3989], ["system.files.edition"]],
	[[-3988], ["system.drives.rom"]],
	[[-3987], ["system.drives.cdrom"]],
	[[-3985], ["system.files.stationaryBlack"]],
	[[-3983], ["system.folders.system", "system.folders.folderSystem"]],
	[[-3982], ["system.folders.appleMenuItem", "system.folders.folderApple"]],
	[[-3981], ["system.folders.startupItems"]],
	[[-3977], ["system.folders.folderLdap"]],
	[[-3976], ["system.folders.controlPanels"]],
	[[-3974], ["system.folders.preferences", "system.folders.folderPreferences"]],
	[[-3973], ["system.folders.extensions", "system.folders.folderExtensions"]],
	[[-3972], ["system.network.fileServer"]],
	[[-3971], ["system.files.preferences"]],
	[[-3970], ["system.folders.suitcase"]],
	[[-3968], ["system.folders.fonts", "system.folders.folderFonts"]],
	[[-3966], ["system.folders.recentDocuments"]],
	[[-3965], ["system.folders.recentApplications"]],
	[[-3962], ["system.folders.controlStrip"]],
	[[-3960], ["system.folders.help"]],
	[[-3955], ["system.folders.textEncodings"]],
	[[-3946], ["system.folders.assistant"]],
	[[-3945], ["system.folders.utilities"]],
	[[-3944], ["system.folders.applicationSupport"]],
	[[-3943], ["system.folders.extras"]],
	[[-3942], ["system.folders.contextualMenuItems"]],
	[[-3851], ["system.controlStrip.moduleFile"]],
	[[-3832], ["system.drives.floppyPc"]],
	[[-16482, -3828], ["system.macos"]],
	[[-3822, 0], ["system.error"]],
	[[-3821, 2], ["system.warn"]],
	[[-3820, 1], ["system.info"]],
	[[-3810, 14000], ["system.files.sound"]],
	[[-3809, 12500], ["system.files.internationalization"]],
	[[-3774], ["system.folders.folderSystemProtected"]],
	[[-20803], ["system.folders.languageAndRegion"]],
	[[-20801], ["system.folders.internetSearchSites"]],
	[[-20797], ["system.folders.scripts"]],
	[[-20792], ["system.folders.colorsyncProfiles"]],
	[[-20744], ["system.folders.internet"]],
	[[-20729], ["system.folders.favorites"]],
	[[-16509], ["system.clipboard"]],
	[[-16506], ["system.files.settingsSync"]],
	[
		[-16494],
		["system.folders.suitcaseSystem", "system.folders.suitecaseSystem"],
	],
	[[-16415], ["system.extension"]],
];

describe("ICON_TABLE", () => {
	it("starts with the plan's 50 rows, their ids in order of preference", () => {
		expect(FIRST_ROWS).toHaveLength(50);
		expect(ICON_TABLE.slice(0, 50)).toEqual(
			FIRST_ROWS.map(([ids, paths]) => ({ ids, paths, size: 32 })),
		);
	});

	it("names each id once and each path once", () => {
		const ids = ICON_TABLE.flatMap((row) => row.ids);
		const paths = ICON_TABLE.flatMap((row) => row.paths);
		expect(new Set(ids).size).toBe(ids.length);
		expect(new Set(paths).size).toBe(paths.length);
	});

	it("has the rows of its three kinds", () => {
		const art = ICON_TABLE.filter(({ systemArt }) => systemArt !== undefined);
		expect(art.map(({ ids, systemArt }) => [ids, systemArt])).toEqual([
			[[-3993], "trashEmpty"],
			[[-3984], "trashFull"],
			[[-3997], "openFolderIcon"],
			[[-20789], "aliasBadge"],
			[[-20788], "sharedBadge"],
			[[-20787], "mountedBadge"],
			[[-20786], "lockedBadge"],
			[[-20740], "scriptBadge"],
			[[-16386], "appleMenu"],
		]);
		expect(SYSTEM_ICONS_85).toHaveLength(55);
		expect(ICON_TABLE).toHaveLength(50 + 9 + 55);
		expect(ICON_TABLE.filter(({ size }) => size === 16)).toEqual([
			{ ids: [-16386], paths: [], systemArt: "appleMenu", size: 16 },
		]);
	});

	it("has a row for every badge the core does not draw yet", () => {
		expect(ICON_TABLE.map(({ systemArt }) => systemArt)).toEqual(
			expect.arrayContaining([...UNDRAWN_SYSTEM_ART]),
		);
	});

	it("has a row for every icon read from Mac OS 8.5", () => {
		for (const { key, ids } of SYSTEM_ICONS_85)
			if (!NOT_IN_MAC_OS_85.includes(key))
				expect(
					ICON_TABLE.find(({ paths }) => paths.includes(key)),
					key,
				).toEqual({ ids, paths: [key], size: 32 });
		const paths = ICON_TABLE.flatMap((row) => row.paths);
		expect(paths.filter((path) => NOT_IN_MAC_OS_85.includes(path))).toEqual([]);
	});
});

it("places a badge that is not in its picture's corner", () => {
	const box = { x: 3, y: 20, width: 9, height: 7 };
	expect(aliasBadgeRule(".scope", box)).toBe(
		".scope .classicyDesktopIconAliasBadge { width: calc(var(--desktop-icon-size) * 9 / 32); height: calc(var(--desktop-icon-size) * 7 / 32); left: calc(var(--desktop-icon-size) * 3 / 32 + var(--window-border-size) * 1.5); bottom: calc(var(--desktop-icon-size) * 5 / 32 + var(--window-border-size)) }\n",
	);
});
