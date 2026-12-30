import { rule } from "../emit/controlCss.ts";
import type { IconEntry } from "../emit/packageFiles.ts";
import { crop, type Image, type Rect } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import type { Report } from "../report.ts";

/** Where the icon that Mac OS knows by an id is registered. */
export interface IconRow {
	/** Mac OS's icon ids, in order of preference. */
	ids: readonly number[];
	/** Paths of the icon tree. */
	paths: readonly string[];
	/** The key of the system art it is as well. */
	systemArt?: string;
	/** The size of the declaration: 32 never takes a 16-pixel picture alone. */
	size: 32 | 16;
}

type Place = readonly [ids: readonly number[], paths: readonly string[]];

/** Two paths are two keys that the tree keeps for one kind. */
const FIRST_DECLARATIONS: readonly Place[] = [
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

/**
 * System art. Platinum registers the two paths of the Trash, which the core
 * does not declare. Nothing draws the open folder and the last four badges
 * under a converted package (`UNDRAWN_SYSTEM_ART`). The Apple menu's picture is
 * a small one, and a scheme often holds it at 16 pixels only.
 */
const SYSTEM_ART: readonly IconRow[] = [
	{
		ids: [-3993],
		paths: ["system.trash.empty"],
		systemArt: "trashEmpty",
		size: 32,
	},
	{
		ids: [-3984],
		paths: ["system.trash.full"],
		systemArt: "trashFull",
		size: 32,
	},
	{ ids: [-3997], paths: [], systemArt: "openFolderIcon", size: 32 },
	{ ids: [-20789], paths: [], systemArt: "aliasBadge", size: 32 },
	{ ids: [-20788], paths: [], systemArt: "sharedBadge", size: 32 },
	{ ids: [-20787], paths: [], systemArt: "mountedBadge", size: 32 },
	{ ids: [-20786], paths: [], systemArt: "lockedBadge", size: 32 },
	{ ids: [-20740], paths: [], systemArt: "scriptBadge", size: 32 },
	{ ids: [-16386], paths: [], systemArt: "appleMenu", size: 16 },
];

/**
 * The declarations whose default pictures are Mac OS 8.5's own, as
 * `SYSTEM_ICONS_85` in the Platinum package's bin/systemIcons85.ts has them:
 * the tests compare the two.
 */
const MAC_OS_85_DECLARATIONS: readonly Place[] = [
	[[-3994], ["system.folders.private"]],
	[[-3980], ["system.folders.owned"]],
	[[-3979], ["system.folders.dropBox"]],
	[[-3978], ["system.folders.shared"]],
	[[-3975], ["system.folders.printMonitor"]],
	[[-3964], ["system.folders.recentServers"]],
	[[-3963], ["system.folders.readMe"]],
	[[-3961], ["system.folders.sounds"]],
	[[-3959], ["system.folders.scriptingAdditions"]],
	[[-3958], ["system.folders.internetPlugIns"]],
	[[-3957], ["system.folders.languageSupport"]],
	[[-3956], ["system.folders.sharedLibraries"]],
	[[-3954], ["system.folders.printerDrivers"]],
	[[-3953], ["system.folders.printerDescriptions"]],
	[[-3952], ["system.folders.voices"]],
	[[-3951], ["system.folders.controlPanelsDisabled"]],
	[[-3950], ["system.folders.extensionsDisabled"]],
	[[-3949], ["system.folders.startupItemsDisabled"]],
	[[-3948], ["system.folders.shutdownItemsDisabled"]],
	[[-3947], ["system.folders.systemExtensionsDisabled"]],
	[[-3812], ["system.folders.workgroup"]],
	[[-3811], ["system.folders.user"]],
	[[-3773], ["system.folders.applicationsProtected"]],
	[[-20724], ["system.folders.speakableItems"]],
	[[-20723], ["system.folders.appearance"]],
	[[-3805, 15750], ["system.folders.suitcaseDeskAccessory"]],
	[[-3804, 15500], ["system.folders.suitcaseFont"]],
	[[-3991], ["system.files.deskAccessory"]],
	[[-3969], ["system.files.moverObject"]],
	[[-3967, 3967], ["system.files.sharedLibrary"]],
	[[-3850], ["system.files.component"]],
	[[-3824], ["system.files.controlPanel"]],
	[[-3808, 14501], ["system.files.fontTrueType"]],
	[[-3807, 14500], ["system.files.fontBitmap"]],
	[[-3806, 14750], ["system.files.keyboardLayout"]],
	[[-3803, 29013], ["system.files.clippingSound"]],
	[[-3802, 29012], ["system.files.clippingText"]],
	[[-3801, 29011], ["system.files.clippingPicture"]],
	[[-3800, 29010], ["system.files.clipping"]],
	[[-3831], ["system.drives.floppyAppleII"]],
	[[-3817], ["system.drives.removable"]],
	[[-20800], ["system.drives.diskImage"]],
	[[-20799], ["system.drives.pcCard"]],
	[[-20727], ["system.network.appleTalkZone"]],
	[[-20795], ["system.network.ftpServer"]],
	[[-20793], ["system.network.afpServer"]],
	[[-20731], ["system.network.ipFileServer"]],
	[[-20726], ["system.network.appleTalk"]],
	[[-20739], ["system.network.locationGeneric"]],
	[[-20738], ["system.network.locationNews"]],
	[[-20737], ["system.network.locationMail"]],
	[[-20736], ["system.network.locationFile"]],
	[[-20735], ["system.network.locationAppleShare"]],
	[[-20734], ["system.network.locationFtp"]],
	[[-20733], ["system.network.locationHttp"]],
];

const atFullSize = ([ids, paths]: Place): IconRow => ({ ids, paths, size: 32 });

/** Where each of Mac OS's icon ids goes. Any other id gets `ownIconKey`. */
export const ICON_TABLE: readonly IconRow[] = [
	...FIRST_DECLARATIONS.map(atFullSize),
	...SYSTEM_ART,
	...MAC_OS_85_DECLARATIONS.map(atFullSize),
];

/** The path of an icon that no row takes: no key of the core starts so. */
export function ownIconKey(id: number): string {
	return `kaleidoscope.icons.${id < 0 ? "n" : "p"}${Math.abs(id)}`;
}

/**
 * The first and last ids where Kaleidoscope 1 kept the art of controls as
 * 16-pixel icons.
 */
export const CONTROL_ART_RANGES: readonly (readonly [number, number])[] = [
	[-14336, -14315],
	[-10240, -10197],
];

const isControlArt = (id: number): boolean =>
	CONTROL_ART_RANGES.some(([first, last]) => id >= first && id <= last);

/** An icon's pictures of 32 and of 16 pixels. */
interface IconForms {
	large: Image | null;
	small: Image | null;
}

/** The scheme's icons by id, each size in 8 bits, else in 4. */
function formsById(source: SchemeSource): Map<number, IconForms> {
	const index = source.loaded.iconIndex;
	const pictureOf = (id: number, type: string): Image | null => {
		const found = index.find((each) => each.id === id && each.type === type);
		return found ? source.asset(`icons/${found.file}`) : null;
	};
	const ids = [...new Set(index.map(({ id }) => id))].sort((a, b) => a - b);
	return new Map(
		ids.map((id) => [
			id,
			{
				large: pictureOf(id, "icl8") ?? pictureOf(id, "icl4"),
				small: pictureOf(id, "ics8") ?? pictureOf(id, "ics4"),
			},
		]),
	);
}

/** The smallest box that holds every opaque pixel; `null` when none is. */
function opaqueBox({ width, height, data }: Image): Rect | null {
	let [left, top, right, bottom] = [width, height, 0, 0];
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			if (data[(y * width + x) * 4 + 3] === 0) continue;
			left = Math.min(left, x);
			top = Math.min(top, y);
			right = Math.max(right, x + 1);
			bottom = Math.max(bottom, y + 1);
		}
	return right === 0
		? null
		: { x: left, y: top, w: right - left, h: bottom - top };
}

const isOpaque = ({ data }: Image): boolean =>
	data.every((value, i) => i % 4 !== 3 || value === 255);

/** The icon at `path`: the small picture alone where there is no large one. */
function entryOf(path: string, { large, small }: IconForms): IconEntry | null {
	if (large) return { path, image: large, small };
	return small && { path, image: small, small: null };
}

/** A box in a badge's picture of 32 by 32 pixels. */
interface BadgeBox {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * Every icon of a scheme, placed: on declarations of the core's icon tree and
 * as system art (`ICON_TABLE`), or under the package's own key. The report has
 * each id once. `aliasBadgeBox` is where the alias badge was in its picture.
 */
export function convertIcons(source: SchemeSource): {
	icons: IconEntry[];
	systemArt: Record<string, Image>;
	aliasBadgeBox: BadgeBox | null;
	report: Report["icons"];
} {
	const icons: IconEntry[] = [];
	const systemArt: Record<string, Image> = {};
	let aliasBadgeBox: BadgeBox | null = null;
	const report: Report["icons"] = { declared: [], own: [], controlArt: [] };
	const rest = formsById(source);

	for (const { ids, paths, systemArt: key, size } of ICON_TABLE) {
		for (const id of ids) {
			const forms = rest.get(id);
			if (!forms) continue;
			let art = size === 32 ? forms.large : (forms.small ?? forms.large);
			// Mac OS keeps a badge as a whole icon, clear but for one corner; the
			// core draws the badge's picture whole.
			const badge = key?.endsWith("Badge");
			// Without a mask it is a square that would hide the icon it marks.
			if (art && badge && isOpaque(art)) {
				report.badgesWithoutMask = [...(report.badgesWithoutMask ?? []), id];
				continue;
			}
			const box = art && badge ? opaqueBox(art) : null;
			if (badge) art = art && box && crop(art, box);
			if (!art) continue;

			for (const path of paths) {
				const entry = entryOf(path, forms);
				if (entry) icons.push(entry);
			}
			if (key) systemArt[key] = art;
			if (key === "aliasBadge" && box)
				aliasBadgeBox = { x: box.x, y: box.y, width: box.w, height: box.h };
			report.declared.push({ id, paths: [...paths], systemArt: key ?? null });
			rest.delete(id);
			break;
		}
	}

	for (const [id, forms] of rest) {
		if (!forms.large && isControlArt(id)) {
			report.controlArt.push(id);
			continue;
		}
		const path = ownIconKey(id);
		const entry = entryOf(path, forms);
		if (!entry) continue;
		icons.push(entry);
		report.own.push({ id, key: path });
	}
	report.declared.sort((a, b) => a.id - b.id);
	return { icons, systemArt, aliasBadgeBox, report };
}

/**
 * The rule that gives the core's badge element the size and place that the
 * alias badge has in its picture of 32 by 32 pixels, over the icon's own. The
 * core draws the icon at the top of a box one `--window-border-size` wider and
 * taller, one and a half of them from its left side.
 */
export function aliasBadgeRule(
	scope: string,
	{ x, y, width, height }: BadgeBox,
): string {
	const share = (pixels: number) => `var(--desktop-icon-size) * ${pixels} / 32`;
	return rule(scope, ".classicyDesktopIconAliasBadge", [
		`width: calc(${share(width)})`,
		`height: calc(${share(height)})`,
		`left: calc(${share(x)} + var(--window-border-size) * 1.5)`,
		`bottom: calc(${share(32 - y - height)} + var(--window-border-size))`,
	]);
}
