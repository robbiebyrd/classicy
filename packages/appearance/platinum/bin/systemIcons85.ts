// The system icons whose default pictures are Mac OS 8.5's own, read from its
// disk by bin/dump-85-resources.py and written by bin/export-85-icons.mjs. A
// dev tool, not shipped.
//
// The names follow what each icon stands for in Mac OS's Icon Services. They
// are public API of the core's icon tree, so none changes without the owner.

/** One icon of the core's tree and where Mac OS keeps its picture. */
export interface SystemIcon85 {
	/** Its path in the icon tree. */
	key: string;
	/** Its file, under `assets/img/icons/`. */
	file: string;
	/** Mac OS's icon ids, in order of preference. */
	ids: readonly number[];
}

/**
 * Each group's names and ids. A second id is the same icon's id in an earlier
 * system.
 */
const GROUPS: Record<string, Record<string, readonly number[]>> = {
	folders: {
		private: [-3994],
		owned: [-3980],
		dropBox: [-3979],
		shared: [-3978],
		printMonitor: [-3975],
		recentServers: [-3964],
		readMe: [-3963],
		sounds: [-3961],
		scriptingAdditions: [-3959],
		internetPlugIns: [-3958],
		languageSupport: [-3957],
		sharedLibraries: [-3956],
		printerDrivers: [-3954],
		printerDescriptions: [-3953],
		voices: [-3952],
		controlPanelsDisabled: [-3951],
		extensionsDisabled: [-3950],
		startupItemsDisabled: [-3949],
		shutdownItemsDisabled: [-3948],
		systemExtensionsDisabled: [-3947],
		workgroup: [-3812],
		user: [-3811],
		applicationsProtected: [-3773],
		speakableItems: [-20724],
		appearance: [-20723],
		suitcaseDeskAccessory: [-3805, 15750],
		suitcaseFont: [-3804, 15500],
	},
	files: {
		deskAccessory: [-3991],
		moverObject: [-3969],
		sharedLibrary: [-3967, 3967],
		component: [-3850],
		controlPanel: [-3824],
		fontTrueType: [-3808, 14501],
		fontBitmap: [-3807, 14500],
		keyboardLayout: [-3806, 14750],
		clippingSound: [-3803, 29013],
		clippingText: [-3802, 29012],
		clippingPicture: [-3801, 29011],
		clipping: [-3800, 29010],
	},
	drives: {
		floppyAppleII: [-3831],
		removable: [-3817],
		diskImage: [-20800],
		pcCard: [-20799],
	},
	network: {
		// The System's own table of icon types and ids (`isrv` 128) gives the zone
		// -20727. -20796 is an internet location's page with the zone's picture.
		appleTalkZone: [-20727],
		ftpServer: [-20795],
		afpServer: [-20793],
		ipFileServer: [-20731],
		appleTalk: [-20726],
		locationGeneric: [-20739],
		locationNews: [-20738],
		locationMail: [-20737],
		locationFile: [-20736],
		locationAppleShare: [-20735],
		locationFtp: [-20734],
		locationHttp: [-20733],
	},
};

const kebabCase = (name: string): string =>
	name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Every icon read from Mac OS 8.5's disk, all at 32 pixels. */
export const SYSTEM_ICONS_85: readonly SystemIcon85[] = Object.entries(
	GROUPS,
).flatMap(([group, icons]) =>
	Object.entries(icons).map(([name, ids]) => ({
		key: `system.${group}.${name}`,
		file: `system/${group}/${kebabCase(name)}.png`,
		ids,
	})),
);

/**
 * The keys of the rows whose icon Mac OS 8.5's disk does not hold. The disk was
 * searched, and it holds all of them.
 */
export const NOT_IN_MAC_OS_85: readonly string[] = [];

/**
 * The name of a resource's reference copy under
 * `resources/mac-os-8.5-icons/`: the System Folder file it is in, its type and
 * its id's digits.
 */
export function referenceName(
	file: "System Resources" | "System" | "Finder",
	type: string,
	id: number,
): string {
	return `${file.toLowerCase().replace(" ", "-")}-${type}-${Math.abs(id)}.png`;
}
