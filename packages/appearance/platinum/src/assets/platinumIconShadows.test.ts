import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { decodeClassicyWebp } from "../../../../../bin/classicyWebp";

// Mac OS 8.5 draws its system icons with 8-bit masks (Icon Services,
// TN1142: "Deep (8 bit) masks allow for the specification of transparent
// drawing effects"), where 8.1's 1-bit masks drew the Trash's drop shadow
// as opaque #222222, #444444 and #555555 pixels (the 8.5 audit's F10). The
// Trash art (empty and full) and the generic folder, 32 px and 16 px, carry
// 8.5's graded shadows: each composited over the background of an 8.5
// capture draws that capture's pixels.
//
// Every other icon of the core tree that Platinum draws and Mac OS 8.5 also
// draws (integration review G round 5, findings 4 and 5) was captured in
// 8.5 (Infinite Mac's Power Macintosh 9500) over two flat backgrounds, a
// Finder window's white and the button view's #CCCCCC face (the desktop's
// #9999CC and the list's #DDDDDD for the Trash, a copy of the preferences
// file and the 16 px folder), so each pixel's alpha and color are solved,
// not inferred: composited over both, the art draws both captures. Some
// 8.5 draws with an 8-bit mask (a graded shadow), some still with a 1-bit
// mask, their dark pixels its own opaque shadow or body; each is graded by
// its capture.

const ROOT = path.resolve(import.meta.dirname, "../../../../..");
const CAPTURES = path.resolve(
	import.meta.dirname,
	"../../resources/screenshots",
);

type Image = { width: number; height: number; data: ArrayLike<number> };

const webp = async (file: string): Promise<Image> =>
	decodeClassicyWebp(
		new Uint8Array(readFileSync(path.join(import.meta.dirname, file))),
	);
const png = (file: string): Image => PNG.sync.read(readFileSync(file));

/** The icon composited over `bg` and the capture at (`ox`, `oy`), each
 * pixel's largest channel difference. */
const worstDifference = (
	icon: Image,
	capture: Image,
	ox: number,
	oy: number,
	bg: [number, number, number],
): number => {
	let worst = 0;
	for (let y = 0; y < icon.height; y++)
		for (let x = 0; x < icon.width; x++) {
			const i = (y * icon.width + x) * 4;
			const j = ((oy + y) * capture.width + ox + x) * 4;
			const a = icon.data[i + 3];
			for (let k = 0; k < 3; k++) {
				const drawn = Math.round(
					(icon.data[i + k] * a + bg[k] * (255 - a)) / 255,
				);
				worst = Math.max(worst, Math.abs(drawn - capture.data[j + k]));
			}
		}
	return worst;
};

const alphaLevels = (icon: Image) => {
	const levels = new Set<number>();
	for (let i = 3; i < icon.data.length; i += 4) levels.add(icon.data[i]);
	return levels.size;
};

const DESKTOP: [number, number, number] = [0x99, 0x99, 0xcc];

describe("Platinum's system icons' shadows (Mac OS 8.5)", () => {
	it.each([
		["art/trash-empty.webp", "mac-os-8.5/platinum-85-trash-empty.png"],
		["art/trash-full.webp", "mac-os-8.5/platinum-85-trash-full.png"],
	])("%s draws 8.5's translucent shadow over the desktop", async (art, capture) => {
		const icon = await webp(art);
		expect(icon.width).toBe(32);
		// Graded, not a 1-bit mask.
		expect(alphaLevels(icon)).toBeGreaterThan(2);
		// The Trash at x 576-607, y 412-443 over the desktop's #9999CC:
		// within one level (the mask's 8 bits round the blend).
		expect(
			worstDifference(
				icon,
				png(path.join(CAPTURES, capture)),
				576,
				412,
				DESKTOP,
			),
		).toBeLessThanOrEqual(1);
	});

	it("8.1's Trash drew its shadow opaque, which 8.5's does not", () => {
		const at = (file: string, x: number, y: number) => {
			const image = png(path.join(CAPTURES, file));
			const i = (y * image.width + x) * 4;
			return [image.data[i], image.data[i + 1], image.data[i + 2]];
		};
		// The shadow's darkest pixel, below and right of the can.
		expect(at("mac-os-8.1/platinum-81-9500-trash-empty.png", 596, 435)).toEqual(
			[0x22, 0x22, 0x22],
		);
		expect(at("mac-os-8.5/platinum-85-trash-empty.png", 596, 435)).toEqual([
			0x3f, 0x3f, 0x4c,
		]);
	});

	it("the generic folder draws 8.5's, its shadow graded, over a Finder window's white", () => {
		const icon = png(
			path.join(ROOT, "assets/img/icons/system/folders/directory.png"),
		);
		expect(alphaLevels(icon)).toBeGreaterThan(2);
		// "Web Pages" in 8.5's icon view, x 179-210, y 200-231.
		expect(
			worstDifference(
				icon,
				png(path.join(CAPTURES, "mac-os-8.5/platinum-85-folder-icon-view.png")),
				179,
				200,
				[0xff, 0xff, 0xff],
			),
		).toBe(0);
	});

	it("the small generic folder draws 8.5's, its shadow graded, over a list's sorted column", async () => {
		const icon = await webp("art/folder-small.webp");
		expect(icon.width).toBe(16);
		expect(alphaLevels(icon)).toBeGreaterThan(2);
		// "Web Pages" in 8.5's list view, x 35-50, y 223-238, over the sorted
		// column's #DDDDDD.
		expect(
			worstDifference(
				icon,
				png(path.join(CAPTURES, "mac-os-8.5/platinum-85-folder-list-view.png")),
				35,
				223,
				[0xdd, 0xdd, 0xdd],
			),
		).toBe(0);
	});

	// [art, 8.5's item, first capture, its background, place, second
	// capture, its background, place, graded (8-bit mask) or 1-bit].
	type Row = [
		string,
		string,
		string,
		string,
		[number, number],
		string,
		string,
		[number, number],
		"graded" | "1-bit",
	];
	const S = "mac-os-8.5/platinum-85-icons-";
	const CORE = "assets/img/icons/system/";
	const ROWS: Row[] = [
		// System Folder: icon view over white, button view over #CCCCCC.
		[
			`${CORE}clipboard.png`,
			"Clipboard",
			"system-folder",
			"FFFFFF",
			[478, 72],
			"system-folder-buttons",
			"CCCCCC",
			[478, 80],
			"graded",
		],
		[
			`${CORE}folders/suitcase-system.png`,
			"System",
			"system-folder-2",
			"FFFFFF",
			[478, 340],
			"system-folder-buttons-2",
			"CCCCCC",
			[478, 362],
			"graded",
		],
		[
			`${CORE}folders/suitecase-system.png`,
			"System",
			"system-folder-2",
			"FFFFFF",
			[478, 340],
			"system-folder-buttons-2",
			"CCCCCC",
			[478, 362],
			"graded",
		],
		[
			`${CORE}system-resources.png`,
			"System Resources (and the Finder, the same icon)",
			"system-folder-2",
			"FFFFFF",
			[350, 404],
			"system-folder-buttons-3",
			"CCCCCC",
			[350, 394],
			"graded",
		],
		[
			`${CORE}folders/folder-apple.png`,
			"Apple Menu Items",
			"system-folder",
			"FFFFFF",
			[222, 72],
			"system-folder-buttons",
			"CCCCCC",
			[222, 80],
			"graded",
		],
		[
			`${CORE}folders/folder-extensions.png`,
			"Extensions",
			"system-folder",
			"FFFFFF",
			[478, 200],
			"system-folder-buttons",
			"CCCCCC",
			[478, 251],
			"graded",
		],
		[
			`${CORE}folders/folder-fonts.png`,
			"Fonts",
			"system-folder",
			"FFFFFF",
			[478, 264],
			"system-folder-buttons",
			"CCCCCC",
			[478, 336],
			"graded",
		],
		[
			`${CORE}folders/folder-preferences.png`,
			"Preferences",
			"system-folder",
			"FFFFFF",
			[350, 392],
			"system-folder-buttons-2",
			"CCCCCC",
			[350, 193],
			"graded",
		],
		[
			`${CORE}folders/folder-printers.png`,
			"PrintMonitor Documents",
			"system-folder",
			"FFFFFF",
			[478, 392],
			"system-folder-buttons-2",
			"CCCCCC",
			[478, 193],
			"graded",
		],
		// Macintosh HD.
		[
			`${CORE}folders/folder-system.png`,
			"System Folder",
			"hd",
			"FFFFFF",
			[179, 136],
			"hd-buttons",
			"CCCCCC",
			[286, 104],
			"graded",
		],
		[
			`${CORE}folders/directory.png`,
			"Web Pages (a plain folder)",
			"hd",
			"FFFFFF",
			[179, 200],
			"hd-buttons",
			"CCCCCC",
			[158, 190],
			"graded",
		],
		// A preferences file, over white and, copied, over the desktop.
		[
			`${CORE}files/preferences.png`,
			"Apple Menu Options Prefs",
			"preferences",
			"FFFFFF",
			[62, 72],
			"preferences-desktop",
			"9999CC",
			[585, 248],
			"graded",
		],
		// Extensions, Apple Menu Items, Applications, Control Panels.
		[
			`${CORE}extensions/apple-share.png`,
			"AppleShare",
			"extensions",
			"FFFFFF",
			[73, 264],
			"extensions-buttons",
			"CCCCCC",
			[73, 336],
			"1-bit",
		],
		[
			`${CORE}extensions/apple-guide.png`,
			"Apple Guide",
			"extensions",
			"FFFFFF",
			[457, 136],
			"extensions-buttons",
			"CCCCCC",
			[457, 165],
			"1-bit",
		],
		[
			`${CORE}extensions/ethernet.png`,
			"Apple Built-In Ethernet",
			"extensions",
			"FFFFFF",
			[329, 72],
			"extensions-buttons",
			"CCCCCC",
			[329, 80],
			"1-bit",
		],
		[
			`${CORE}extensions/context-menus.png`,
			"Contextual Menu Extension",
			"extensions",
			"FFFFFF",
			[329, 328],
			"extensions-buttons",
			"CCCCCC",
			[329, 421],
			"1-bit",
		],
		[
			`${CORE}extensions/fm-radio.png`,
			"FM Radio Extension",
			"extensions-2",
			"FFFFFF",
			[457, 214],
			"extensions-buttons-2",
			"CCCCCC",
			[457, 305],
			"1-bit",
		],
		[
			`${CORE}extensions/apple-vision.png`,
			"SystemAV",
			"extensions-3",
			"FFFFFF",
			[73, 212],
			"extensions-buttons-3",
			"CCCCCC",
			[73, 138],
			"1-bit",
		],
		[
			`${CORE}extensions/date-and-time.png`,
			"Time Synchronizer",
			"extensions-3",
			"FFFFFF",
			[457, 212],
			"extensions-buttons-3",
			"CCCCCC",
			[457, 138],
			"1-bit",
		],
		[
			`${CORE}sherlock/search.png`,
			"Sherlock",
			"apple-menu-items",
			"FFFFFF",
			[427, 328],
			"apple-menu-items-buttons",
			"CCCCCC",
			[427, 281],
			"1-bit",
		],
		[
			`${CORE}network/network-local.png`,
			"Network Browser",
			"applications",
			"FFFFFF",
			[194, 200],
			"applications-buttons",
			"CCCCCC",
			[194, 251],
			"1-bit",
		],
		[
			`${CORE}quicktime/control-panel.png`,
			"QuickTime Settings",
			"control-panels",
			"FFFFFF",
			[434, 392],
			"control-panels-buttons",
			"CCCCCC",
			[434, 363],
			"1-bit",
		],
		[
			`${CORE}network/controlpanel-internet.png`,
			"Internet",
			"control-panels",
			"FFFFFF",
			[306, 264],
			"control-panels-buttons",
			"CCCCCC",
			[306, 192],
			"1-bit",
		],
		// Round 6: the rest of the Extensions folder, the Fonts folder, the
		// System suitcase's sounds and the Finder's generic document and
		// stationery. The extensions are 1-bit in 8.5; the core drew other art
		// for them (Mac OS 9's QuickTime, a 3D speaker), now 8.5's.
		[
			`${CORE}extension.png`,
			"generic extension (Apple CMM 2)",
			"extensions-generic",
			"FFFFFF",
			[56, 264],
			"extensions-generic-buttons",
			"CCCCCC",
			[312, 80],
			"1-bit",
		],
		[
			`${CORE}extensions/quickdraw.png`,
			"QuickDraw 3D",
			"extensions-quicktime",
			"FFFFFF",
			[56, 92],
			"extensions-quicktime-buttons",
			"CCCCCC",
			[56, 241],
			"1-bit",
		],
		[
			`${CORE}extensions/quicktime.png`,
			"QuickTime",
			"extensions-quicktime",
			"FFFFFF",
			[184, 156],
			"extensions-quicktime-buttons",
			"CCCCCC",
			[184, 326],
			"1-bit",
		],
		[
			`${CORE}extensions/quicktime-mpeg.png`,
			"QuickTime MPEG Extension",
			"extensions-quicktime",
			"FFFFFF",
			[312, 156],
			"extensions-quicktime-buttons",
			"CCCCCC",
			[312, 326],
			"1-bit",
		],
		[
			`${CORE}extensions/sound-manager.png`,
			"Sound Manager",
			"extensions-sound-manager",
			"FFFFFF",
			[312, 106],
			"extensions-sound-manager-buttons",
			"CCCCCC",
			[312, 125],
			"1-bit",
		],
		[
			`${CORE}folders/suitcase.png`,
			"font suitcase (Chicago)",
			"fonts",
			"FFFFFF",
			[159, 136],
			"fonts-buttons",
			"CCCCCC",
			[159, 164],
			"graded",
		],
		[
			`${CORE}files/sound.png`,
			"sound file (Droplet, in the System suitcase)",
			"system-suitcase",
			"FFFFFF",
			[174, 200],
			"system-suitcase-buttons",
			"CCCCCC",
			[174, 251],
			"graded",
		],
		[
			`${CORE}files/file.png`,
			"generic document",
			"documents",
			"FFFFFF",
			[309, 212],
			"documents-desktop",
			"9999CC",
			[468, 290],
			"graded",
		],
		[
			`${CORE}files/stationary-black.png`,
			"generic stationery",
			"documents",
			"FFFFFF",
			[367, 129],
			"documents-desktop",
			"9999CC",
			[472, 387],
			"graded",
		],
		// Platinum's own art: the Trash over the desktop and its button view,
		// the 16 px folder over white (small icons) and the list's sorted column.
		[
			"art/trash-empty.webp",
			"Trash",
			"desktop",
			"9999CC",
			[576, 412],
			"desktop-buttons",
			"CCCCCC",
			[578, 420],
			"graded",
		],
		[
			"art/trash-full.webp",
			"Trash (full)",
			"desktop-trash-full",
			"9999CC",
			[576, 412],
			"desktop-trash-full-buttons",
			"CCCCCC",
			[576, 420],
			"graded",
		],
		[
			"art/folder-small.webp",
			"Web Pages, 16 px",
			"hd-small",
			"FFFFFF",
			[213, 69],
			"hd-list",
			"DDDDDD",
			[35, 223],
			"graded",
		],
	];
	const rgb = (hex: string): [number, number, number] => [
		Number.parseInt(hex.slice(0, 2), 16),
		Number.parseInt(hex.slice(2, 4), 16),
		Number.parseInt(hex.slice(4, 6), 16),
	];
	const load = async (art: string): Promise<Image> =>
		art.endsWith(".webp") ? webp(art) : png(path.join(ROOT, art));

	it.each(
		ROWS,
	)("%s draws 8.5's %s over both of its captures' backgrounds", async (art, _item, a, bgA, [
		ax,
		ay,
	], b, bgB, [bx, by], mask) => {
		const icon = await load(art);
		const first = png(path.join(CAPTURES, `${S}${a}.png`));
		const second = png(path.join(CAPTURES, `${S}${b}.png`));
		// Within one level (a faint pixel's two composites round apart).
		expect(worstDifference(icon, first, ax, ay, rgb(bgA))).toBeLessThanOrEqual(
			1,
		);
		expect(worstDifference(icon, second, bx, by, rgb(bgB))).toBeLessThanOrEqual(
			1,
		);
		if (mask === "graded") expect(alphaLevels(icon)).toBeGreaterThan(2);
		else expect(alphaLevels(icon)).toBeLessThanOrEqual(2);
	});

	const ONE_BACKGROUND = [
		[`${CORE}warn.png`, "empty-trash-alert", "DDDDDD", [156, 100]],
		[`${CORE}colors/picker-crayon.png`, "color-picker", "FFFFFF", [100, 151]],
		[`${CORE}colors/picker-hex.png`, "color-picker-2", "FFFFFF", [100, 210]],
	] as const;

	// Icons 8.5 draws over one background only, where a graded shadow would
	// show as pixels the art leaves transparent: the caution alert's icon
	// over the alert's #DDDDDD and the Color Picker's pickers over its white
	// list. Each draws its capture exactly, 1-bit as 8.5 has it.
	it.each(
		ONE_BACKGROUND,
	)("%s draws 8.5's capture over its one background", (art, capture, bg, [
		x,
		y,
	]) => {
		const icon = png(path.join(ROOT, art));
		expect(
			worstDifference(
				icon,
				png(path.join(CAPTURES, `${S}${capture}.png`)),
				x,
				y,
				rgb(bg),
			),
		).toBe(0);
		expect(alphaLevels(icon)).toBeLessThanOrEqual(2);
	});

	// PrintingLib (the Extensions folder) is the core's `printer.png` with a
	// LIB label: every other pixel is 8.5's, 1-bit, over both backgrounds.
	it("printer.png is 8.5's PrintingLib but for its LIB label", () => {
		const icon = png(path.join(ROOT, `${CORE}printer.png`));
		const label = { x0: 5, x1: 12, y0: 15, y1: 19 };
		for (const [capture, [ox, oy], bg] of [
			["extensions-printinglib", [56, 398], "FFFFFF"],
			["extensions-quicktime-buttons", [56, 155], "CCCCCC"],
		] as const) {
			const image = png(path.join(CAPTURES, `${S}${capture}.png`));
			const [r, g, b] = rgb(bg);
			for (let y = 0; y < 32; y++)
				for (let x = 0; x < 32; x++) {
					if (x >= label.x0 && x <= label.x1 && y >= label.y0 && y <= label.y1)
						continue;
					const i = (y * 32 + x) * 4;
					const j = ((oy + y) * image.width + ox + x) * 4;
					const a = icon.data[i + 3];
					const drawn = [r, g, b].map((c, k) =>
						Math.round((icon.data[i + k] * a + c * (255 - a)) / 255),
					);
					expect(drawn).toEqual([
						image.data[j],
						image.data[j + 1],
						image.data[j + 2],
					]);
				}
		}
		expect(alphaLevels(icon)).toBeLessThanOrEqual(2);
	});

	// The core icons read from Mac OS 8.5's own resources (integration review
	// G round 7, findings 1 and 3): Infinite Mac's "Mac OS 8.5 HD" disk,
	// read whole (every file's resource fork) rather than through the
	// emulator, which presents no CD, floppy or file server. Each reference
	// in `resources/mac-os-8.5-icons/` is a resource decoded as 8.5's Icon
	// Services draws it: an `icns` family's 32-bit `il32` image with its
	// 8-bit `l8mk` mask where it has one (Icon Services' generic icons in
	// System Resources, by the System file's ID), else the `icl8` image in
	// the 8-bit system palette with its `ICN#` mask. For the drive and server
	// icons (CD-ROM, floppy, RAM disk, file server) the ID is the identity:
	// the core's old art was pixel for pixel the System file's 8.1-era
	// `ICN#`/`icl8` of that ID, and 8.5 draws the `icns` of the same ID. The
	// special folders' old art was not their 8.1 resource but other art in
	// 8.5's colors (graded, so no 1-bit `ICN#` made it). The 1-bit rows come
	// from the files their references name (UDF Volume Access, File
	// Exchange, the Finder, Sherlock, Internet, Apple Photo Access, Browse
	// the Internet, System Resources and the System file), not from the
	// System file alone.
	const RESOURCES = "packages/appearance/platinum/resources/mac-os-8.5-icons/";
	const FROM_RESOURCES = [
		// Graded in 8.5 (an 8-bit mask): the art is 8.5's.
		["drives/cdrom.png", "system-resources-icns-3987.png", "graded"],
		["drives/floppy.png", "system-resources-icns-3998.png", "graded"],
		// The RAM disk icon (a floppy with a chip), the core's `rom` key.
		["drives/rom.png", "system-resources-icns-3988.png", "graded"],
		// The generic file server, which 8.5 draws as a networked drive.
		["network/file-server.png", "system-resources-icns-3972.png", "graded"],
		["folders/folder-system-protected.png", "system-icns-3774.png", "graded"],
		// The special folders under the keys the file system and the Finder
		// draw (`system.folders.extensions`, `controlPanels`, `system`…):
		// 8.5's colors, but a shadow of other art, cut short beside the tab
		// and below the folder (their `folder-*` twins were solved in round 5).
		["folders/apple_menu_item.png", "system-resources-icns-3982.png", "graded"],
		[
			"folders/application_support.png",
			"system-resources-icns-3944.png",
			"graded",
		],
		["folders/assistant.png", "system-resources-icns-3946.png", "graded"],
		[
			"folders/colorsync_profiles.png",
			"system-resources-icns-20792.png",
			"graded",
		],
		[
			"folders/contextual_menu_items.png",
			"system-resources-icns-3942.png",
			"graded",
		],
		["folders/control_panels.png", "system-resources-icns-3976.png", "graded"],
		["folders/control_strip.png", "system-resources-icns-3962.png", "graded"],
		["folders/extensions.png", "system-resources-icns-3973.png", "graded"],
		["folders/extras.png", "system-resources-icns-3943.png", "graded"],
		["folders/favorites.png", "system-resources-icns-20729.png", "graded"],
		["folders/fonts.png", "system-resources-icns-3968.png", "graded"],
		["folders/help.png", "system-resources-icns-3960.png", "graded"],
		["folders/internet.png", "system-resources-icns-20744.png", "graded"],
		[
			"folders/internet_search_sites.png",
			"system-resources-icns-20801.png",
			"graded",
		],
		["folders/preferences.png", "system-resources-icns-3974.png", "graded"],
		["folders/scripts.png", "system-resources-icns-20797.png", "graded"],
		["folders/startup_items.png", "system-resources-icns-3981.png", "graded"],
		["folders/system.png", "system-resources-icns-3983.png", "graded"],
		["folders/text_encodings.png", "system-resources-icns-3955.png", "graded"],
		["folders/utilities.png", "system-resources-icns-3945.png", "graded"],
		// Still 1-bit in 8.5: the core's art is 8.5's resource.
		["drives/dvd.png", "udf-volume-access-icl8-1006.png", "1-bit"],
		["drives/dvd-video.png", "udf-volume-access-icl8-1007.png", "1-bit"],
		["drives/dvd-audio.png", "udf-volume-access-icl8-1008.png", "1-bit"],
		["drives/drive-external.png", "file-exchange-icl8-4052.png", "1-bit"],
		["drives/floppy-mac.png", "file-exchange-icl8-4066.png", "1-bit"],
		["drives/floppy-pc.png", "file-exchange-icl8-4048.png", "1-bit"],
		["drives/network-drive.png", "system-icl8-20725.png", "1-bit"],
		["drives/raid.png", "finder-icl8-500.png", "1-bit"],
		["big-switch-on.png", "finder-icl8-29021.png", "1-bit"],
		["comport1.png", "system-icl8-20192.png", "1-bit"],
		["comport2.png", "system-icl8-20194.png", "1-bit"],
		["files/file-invisible.png", "file-exchange-icl8-4036.png", "1-bit"],
		["files/file-pc.png", "file-exchange-icl8-4041.png", "1-bit"],
		["files/photo.png", "apple-photo-access-icl8-129.png", "1-bit"],
		["files/slideshow.png", "apple-photo-access-icl8-128.png", "1-bit"],
		["files/settings-sync.png", "system-icl8-16506.png", "1-bit"],
		["folders/folder-ldap.png", "system-resources-icns-3977.png", "1-bit"],
		["info.png", "system-resources-icns-3820.png", "1-bit"],
		["internet.png", "browse-the-internet-icl8-16455.png", "1-bit"],
		["network/network-public.png", "internet-icl8-233.png", "1-bit"],
		["network/usenet.png", "internet-icl8-232.png", "1-bit"],
		["sherlock/search-files.png", "sherlock-icl8-130.png", "1-bit"],
		["sherlock/sherlock.png", "sherlock-icl8-131.png", "1-bit"],
		// The rows of bin/systemIcons85.ts, as bin/export-85-icons.mjs prints them.
		["folders/private.png", "system-resources-icns-3994.png", "graded"],
		["folders/owned.png", "system-resources-icns-3980.png", "graded"],
		["folders/drop-box.png", "system-resources-icns-3979.png", "graded"],
		["folders/shared.png", "system-resources-icns-3978.png", "1-bit"],
		["folders/print-monitor.png", "system-resources-icns-3975.png", "graded"],
		["folders/recent-servers.png", "system-resources-icns-3964.png", "graded"],
		["folders/read-me.png", "system-resources-icns-3963.png", "graded"],
		["folders/sounds.png", "system-resources-icns-3961.png", "1-bit"],
		[
			"folders/scripting-additions.png",
			"system-resources-icns-3959.png",
			"graded",
		],
		[
			"folders/internet-plug-ins.png",
			"system-resources-icns-3958.png",
			"1-bit",
		],
		["folders/language-support.png", "system-resources-icns-3957.png", "1-bit"],
		[
			"folders/shared-libraries.png",
			"system-resources-icns-3956.png",
			"graded",
		],
		["folders/printer-drivers.png", "system-resources-icns-3954.png", "1-bit"],
		[
			"folders/printer-descriptions.png",
			"system-resources-icns-3953.png",
			"1-bit",
		],
		["folders/voices.png", "system-resources-icns-3952.png", "graded"],
		[
			"folders/control-panels-disabled.png",
			"system-resources-icns-3951.png",
			"graded",
		],
		[
			"folders/extensions-disabled.png",
			"system-resources-icns-3950.png",
			"graded",
		],
		[
			"folders/startup-items-disabled.png",
			"system-resources-icns-3949.png",
			"graded",
		],
		[
			"folders/shutdown-items-disabled.png",
			"system-resources-icns-3948.png",
			"graded",
		],
		[
			"folders/system-extensions-disabled.png",
			"system-resources-icns-3947.png",
			"1-bit",
		],
		["folders/workgroup.png", "system-resources-icns-3812.png", "1-bit"],
		["folders/user.png", "system-resources-icns-3811.png", "1-bit"],
		["folders/applications-protected.png", "system-icns-3773.png", "graded"],
		[
			"folders/speakable-items.png",
			"system-resources-icns-20724.png",
			"graded",
		],
		["folders/appearance.png", "system-resources-icns-20723.png", "graded"],
		[
			"folders/suitcase-desk-accessory.png",
			"system-resources-icns-3805.png",
			"graded",
		],
		["folders/suitcase-font.png", "system-resources-icns-3804.png", "graded"],
		["files/desk-accessory.png", "system-resources-icns-3991.png", "graded"],
		["files/mover-object.png", "system-resources-icns-3969.png", "1-bit"],
		["files/shared-library.png", "system-resources-icns-3967.png", "1-bit"],
		["files/component.png", "system-resources-icns-3850.png", "1-bit"],
		["files/control-panel.png", "system-resources-icns-3824.png", "1-bit"],
		["files/font-true-type.png", "system-resources-icns-3808.png", "graded"],
		["files/font-bitmap.png", "system-resources-icns-3807.png", "graded"],
		["files/keyboard-layout.png", "system-resources-icns-3806.png", "graded"],
		["files/clipping-sound.png", "system-resources-icns-3803.png", "graded"],
		["files/clipping-text.png", "system-resources-icns-3802.png", "graded"],
		["files/clipping-picture.png", "system-resources-icns-3801.png", "graded"],
		["files/clipping.png", "system-resources-icns-3800.png", "graded"],
		["drives/floppy-apple-ii.png", "system-resources-icns-3831.png", "graded"],
		["drives/removable.png", "system-resources-icns-3817.png", "graded"],
		["drives/disk-image.png", "system-resources-icns-20800.png", "1-bit"],
		["drives/pc-card.png", "system-resources-icns-20799.png", "1-bit"],
		["network/apple-talk-zone.png", "system-resources-icns-20727.png", "1-bit"],
		["network/ftp-server.png", "system-resources-icns-20795.png", "1-bit"],
		["network/afp-server.png", "system-resources-icns-20793.png", "1-bit"],
		["network/ip-file-server.png", "system-resources-icns-20731.png", "graded"],
		["network/apple-talk.png", "system-resources-icns-20726.png", "1-bit"],
		[
			"network/location-generic.png",
			"system-resources-icns-20739.png",
			"1-bit",
		],
		["network/location-news.png", "system-resources-icns-20738.png", "1-bit"],
		["network/location-mail.png", "system-resources-icns-20737.png", "1-bit"],
		["network/location-file.png", "system-resources-icns-20736.png", "1-bit"],
		[
			"network/location-apple-share.png",
			"system-resources-icns-20735.png",
			"1-bit",
		],
		["network/location-ftp.png", "system-resources-icns-20734.png", "1-bit"],
		["network/location-http.png", "system-resources-icns-20733.png", "1-bit"],
	] as const;

	it.each(
		FROM_RESOURCES,
	)("%s is 8.5's resource %s, pixel for pixel", (art, reference, mask) => {
		const icon = png(path.join(ROOT, `${CORE}${art}`));
		const resource = png(path.join(ROOT, RESOURCES, reference));
		expect([icon.width, icon.height]).toEqual([
			resource.width,
			resource.height,
		]);
		let differing = 0;
		for (let i = 0; i < resource.data.length; i += 4) {
			const a = resource.data[i + 3];
			if (icon.data[i + 3] !== a) differing++;
			else if (
				a > 0 &&
				[0, 1, 2].some((k) => icon.data[i + k] !== resource.data[i + k])
			)
				differing++;
		}
		expect(differing).toBe(0);
		if (mask === "graded") expect(alphaLevels(icon)).toBeGreaterThan(2);
		else expect(alphaLevels(icon)).toBeLessThanOrEqual(2);
	});

	// The core icons that keep a 1-bit mask and 8.1's opaque dark pixels
	// with no Mac OS 8.5 counterpart: no resource on 8.5's disk (every
	// file's `ICN#`/`icl8` and `icns`, read whole) matches them within 120
	// pixels, and the disk holds no 48-pixel icon at all.
	const NO_85_CAPTURE: Record<string, string> = {
		// Items 8.5's disk does not hold, most of them later art (Mac OS 9's
		// LDAP, SSL and Sherlock 2 icons).
		"big-switch-off.png": "not on the disk",
		// The big switch again, the core's key for the Windows shell's Shut
		// Down dialog (3.8.0), which Platinum never draws.
		"shut-down.png": "not on the disk",
		"files/internationalization.png": "not on the disk",
		"folders/folder-flip.png": "not on the disk",
		"mac.png": "not on the disk",
		"mac-wink.png": "not on the disk",
		"network/globe.png": "not on the disk (48 pixels)",
		"network/globe-animated.png": "not on the disk (48 pixels)",
		"network/ldap-directory.png": "not on the disk",
		"network/ssl.png": "not on the disk",
		"network/ssl-invalid.png": "not on the disk",
		"network/user-directory.png": "not on the disk",
		"sherlock/search-data.png": "not on the disk",
		"shockwave.png": "not on the disk",
		// Not icons: a 306 x 230 picture and a 26 x 22 toolbar button.
		"quicktime/cc.png": "not an icon",
		"rich-text-editor/menubar/bold-depressed.png": "not an icon",
	};

	it("every core icon still 1-bit with 8.1's dark pixels is 8.5's, or has no 8.5 capture", () => {
		const dir = path.join(ROOT, CORE);
		const covered = new Set<string>([
			...ROWS.filter(([art]) => art.startsWith(CORE)).map(([art]) =>
				art.slice(CORE.length),
			),
			...ONE_BACKGROUND.map(([art]) => art.slice(CORE.length)),
			"printer.png",
			...FROM_RESOURCES.map(([art]) => art),
			...Object.keys(NO_85_CAPTURE),
		]);
		const flagged = (
			readdirSync(dir, { recursive: true, encoding: "utf8" }) as string[]
		)
			.filter((file) => file.endsWith(".png"))
			.map((file) => file.split(path.sep).join("/"))
			.filter((file) => {
				const icon = png(path.join(dir, file));
				if (alphaLevels(icon) > 2) return false;
				for (let i = 0; i < icon.data.length; i += 4) {
					const [r, g, b, a] = [0, 1, 2, 3].map((k) => icon.data[i + k]);
					if (a === 255 && r === g && g === b && [0x22, 0x44, 0x55].includes(r))
						return true;
				}
				return false;
			});
		expect(flagged.filter((file) => !covered.has(file))).toEqual([]);
		// The list names only files that are there.
		for (const file of Object.keys(NO_85_CAPTURE))
			expect(flagged).toContain(file);
	});
});
