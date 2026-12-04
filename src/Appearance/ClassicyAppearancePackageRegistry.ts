import {
	setClassicyDrawnPackageLookup,
	setClassicyForeignPackageMeasurementsLookup,
	setClassicyPackageColorFamiliesLookup,
	setClassicyPackageMeasurementsLookup,
	setClassicyPackageTypographyLookup,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMeasurementSource.internal";
import {
	classicyScreenSaverOfferedUnder,
	getClassicyScreenSaver,
} from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaverRegistry";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import {
	CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
	CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
} from "./ClassicyAppearanceDefaults";
import type {
	ClassicyAppearancePackage,
	ClassicyAppIdentityOverride,
	ClassicyDesktopIconOverride,
} from "./ClassicyAppearancePackage";
import { ClassicyAppearancePackageSchema } from "./ClassicyAppearancePackageSchema";
import {
	CLASSICY_APPEARANCE_STYLE_ELEMENT_PREFIX,
	injectClassicyAppearanceStyles,
} from "./ClassicyAppearanceStyles";
import {
	setClassicyPackageRegisteredLookup,
	setClassicyPackageVariantThemeLookup,
} from "./ClassicyAssetPackageSource.internal";
import { CLASSICY_CORE_DEFAULT_THEME } from "./ClassicyCoreTheme";

// The registry itself, apart from the store-reading hooks in
// ClassicyAppearancePackage.ts (which re-exports the contract's names from it;
// the barrel exports the rest). It never imports the app manager: the desktop reducer looks packages
// up here, and a path from the reducer to the store module would evaluate the
// store before its default state whenever the app manager loads first.

const SUBSYSTEM = "ClassicyAppearance";

// Kept here (not beside the store-reading hooks) so reducers can fall back
// to it. Its theme is the core's own data (ClassicyCoreTheme.ts), so it reads
// no package and no module that reads this registry.
/**
 * The core's structure without a look: the id of the default package
 * (`"platinum"`), the core default theme (`CLASSICY_CORE_DEFAULT_THEME`: no
 * wallpaper, the core floor's measurements) as its defaults and only preset,
 * the default layout, and no CSS, hooks or icon. Returned only while no
 * package is registered at all, for lone components rendered outside a
 * desktop (`ClassicyDesktop` itself draws `ClassicyNoAppearancePackage`
 * then). Frozen shallowly: `defaults` is the shared, frozen core theme.
 */
export const CLASSICY_FALLBACK_APPEARANCE_PACKAGE: ClassicyAppearancePackage =
	Object.freeze({
		id: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
		name: "Platinum",
		css: "",
		defaults: CLASSICY_CORE_DEFAULT_THEME,
		presets: [CLASSICY_CORE_DEFAULT_THEME],
		layout: CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
	});

const registry = new Map<string, ClassicyAppearancePackage>();
// Package ids whose unusable `defaultScreenSaver` has been warned about (once
// per id per page).
const warnedDefaultSaver = new Set<string>();
const listeners = new Set<() => void>();
let snapshot: ClassicyAppearancePackage[] = [];

const publish = () => {
	snapshot = Array.from(registry.values());
	for (const listener of listeners) listener();
};

/**
 * A frozen copy of a package's validated `apps`, each override frozen too, so
 * a later change to the caller's object never reaches the registry unchecked
 * (K-R13).
 */
const frozenAppsCopy = (
	apps: NonNullable<ClassicyAppearancePackage["apps"]>,
): NonNullable<ClassicyAppearancePackage["apps"]> => {
	const copy: Record<string, ClassicyAppIdentityOverride> = {};
	for (const [appId, override] of Object.entries(apps)) {
		copy[appId] = Object.freeze({ ...override });
	}
	return Object.freeze(copy);
};

/**
 * A frozen copy of a package's validated `fileTypeNames`, as `apps` is
 * kept: a later change to the caller's object never reaches the registry.
 */
const frozenFileTypeNamesCopy = (
	names: NonNullable<ClassicyAppearancePackage["fileTypeNames"]>,
): NonNullable<ClassicyAppearancePackage["fileTypeNames"]> =>
	Object.freeze({ ...names });

/**
 * A frozen copy of a package's validated `desktopIcons`, each override frozen
 * too, for the same reason as `apps`.
 */
const frozenDesktopIconsCopy = (
	desktopIcons: NonNullable<ClassicyAppearancePackage["desktopIcons"]>,
): NonNullable<ClassicyAppearancePackage["desktopIcons"]> => {
	const copy: Record<string, Readonly<ClassicyDesktopIconOverride>> = {};
	for (const [icon, override] of Object.entries(desktopIcons)) {
		if (override !== undefined) copy[icon] = Object.freeze({ ...override });
	}
	return Object.freeze(copy);
};

// Savers register before their package (as Platinum's assets do), so the
// check can run here; the package registers either way.
const warnOnUnusableDefaultScreenSaver = (pkg: ClassicyAppearancePackage) => {
	const saverId = pkg.defaultScreenSaver;
	if (saverId === undefined || warnedDefaultSaver.has(pkg.id)) return;
	const saver = getClassicyScreenSaver(saverId);
	if (saver && classicyScreenSaverOfferedUnder(saver, pkg.id)) return;
	warnedDefaultSaver.add(pkg.id);
	classicyLog(
		"warn",
		SUBSYSTEM,
		`Package "${pkg.id}" names defaultScreenSaver "${saverId}", which is not a registered screen saver offered under it; it is ignored.`,
	);
};

/**
 * Add an Appearance Package. Call it at module scope; consumers update live.
 * The package is validated against `ClassicyAppearancePackageSchema` (all but
 * `css`, `options` and `hooks`); an invalid one is logged as an error and not
 * registered. On success its CSS is injected (`injectClassicyAppearanceStyles`)
 * and the package object itself is stored, except that a package with `apps`,
 * `fileTypeNames` or `desktopIcons` is stored as a shallow copy whose `apps`,
 * `fileTypeNames` and `desktopIcons` are frozen copies of the validated
 * values: mutating the caller's objects afterward changes nothing.
 * Re-registering an id replaces the package and keeps its position.
 */
export function registerClassicyAppearancePackage(
	pkg: ClassicyAppearancePackage,
): void {
	const parsed = ClassicyAppearancePackageSchema.safeParse(pkg);
	const issues = parsed.success
		? []
		: parsed.error.issues.map(
				(issue) => `${issue.path.join(".") || "(package)"}: ${issue.message}`,
			);
	if (typeof pkg?.css !== "string") issues.push("css: must be a string");
	if (issues.length) {
		classicyLog(
			"error",
			SUBSYSTEM,
			`Package "${pkg?.id}" was not registered: ${issues.join("; ")}`,
		);
		return;
	}
	injectClassicyAppearanceStyles(pkg.id, pkg.css);
	warnOnUnusableDefaultScreenSaver(pkg);
	const apps = parsed.data?.apps;
	const fileTypeNames = parsed.data?.fileTypeNames;
	const desktopIcons = parsed.data?.desktopIcons;
	registry.set(
		pkg.id,
		apps === undefined &&
			fileTypeNames === undefined &&
			desktopIcons === undefined
			? pkg
			: {
					...pkg,
					...(apps === undefined ? {} : { apps: frozenAppsCopy(apps) }),
					...(fileTypeNames === undefined
						? {}
						: { fileTypeNames: frozenFileTypeNamesCopy(fileTypeNames) }),
					...(desktopIcons === undefined
						? {}
						: { desktopIcons: frozenDesktopIconsCopy(desktopIcons) }),
				},
	);
	publish();
}

/**
 * Remove a registered package and its stylesheet. Returns whether one was
 * removed. A store whose `packageId` still names it resolves as for any
 * unregistered id (`getRegisteredClassicyAppearancePackageOrDefault`) until
 * it switches. Registering the package again appends it at the end. The
 * default package (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`) is refused with
 * a warning, since every unregistered id resolves to it; replace it by
 * re-registering its id instead.
 */
export function unregisterClassicyAppearancePackage(id: string): boolean {
	if (id === CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID) {
		classicyLog(
			"warn",
			SUBSYSTEM,
			`The default package "${id}" cannot be unregistered; register a package with its id to replace it.`,
		);
		return false;
	}
	if (!registry.delete(id)) return false;
	injectClassicyAppearanceStyles(id, "");
	publish();
	return true;
}

export const getClassicyAppearancePackage = (
	id: string,
): ClassicyAppearancePackage | undefined => registry.get(id);

/**
 * The registered package for `id`, else the registered default package
 * (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`), else the first registered
 * package, else `undefined` (no package is registered). Store-free, so
 * reducers resolve the active package by the same rule the hooks and the
 * root attribute use: `resolveClassicyAppearancePackage` is this, then
 * `CLASSICY_FALLBACK_APPEARANCE_PACKAGE`.
 */
export const getRegisteredClassicyAppearancePackageOrDefault = (
	id: string | undefined,
): ClassicyAppearancePackage | undefined =>
	(id === undefined ? undefined : registry.get(id)) ??
	registry.get(CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID) ??
	snapshot[0];

// `classicyThemeMeasurementDefaults` fills a theme's missing measurements
// from its package's defaults; the registry hands it the lookup (see
// ClassicyThemeMeasurementSource.internal.ts for why it is not imported).
// The theme's package, else the registered default, but never the first
// registered package: that one only decides what draws, while these values
// are theme data, which persistence strips against them, so a theme of a
// package that has not registered yet must not take another package's.
setClassicyPackageMeasurementsLookup(
	(id) =>
		(
			(id === undefined ? undefined : registry.get(id)) ??
			registry.get(CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)
		)?.defaults.measurements,
);

// The package a stored id draws as (`classicyDrawnThemeMeasurements`): a
// theme drawn by another package is completed from that package's knobs.
setClassicyDrawnPackageLookup(
	(id) => getRegisteredClassicyAppearancePackageOrDefault(id)?.id,
);

// A package's built-in theme naming `variant` (`assetVariant`): its
// defaults, else its first preset that does; none for no variant.
const builtInThemeWithVariant = (
	pkg: ClassicyAppearancePackage,
	variant: string | undefined,
) =>
	variant === undefined
		? undefined
		: [pkg.defaults, ...(pkg.presets ?? [])].find(
				(theme) => theme.assetVariant === variant,
			);

// The theme a package completes another package's theme from while it
// draws it: its built-in naming the theme's `assetVariant` (System 7's 1-bit
// defaults for `bw`), else its `foreignThemeDefaults` built-in, else its
// defaults.
setClassicyForeignPackageMeasurementsLookup((id, assetVariant) => {
	const pkg = registry.get(id);
	if (!pkg) return undefined;
	const byVariant = builtInThemeWithVariant(pkg, assetVariant);
	if (byVariant) return byVariant.measurements;
	const ref = pkg.foreignThemeDefaults;
	const theme =
		ref === undefined || ref === pkg.defaults.id
			? pkg.defaults
			: (pkg.presets?.find((t) => t.id === ref) ?? pkg.defaults);
	return theme.measurements;
});

// The same built-in decides the art: another package's theme naming a
// variant draws the drawing package's trees of that variant only when one
// of its built-ins names it (`ClassicyAssetRegistry`, `themeVariantFor`).
setClassicyPackageVariantThemeLookup((id, variant) => {
	const pkg = registry.get(id);
	return (
		pkg !== undefined && builtInThemeWithVariant(pkg, variant) !== undefined
	);
});

// Which packages are registered: the variant warning names only a loaded
// package as lacking a variant (`ClassicyAssetRegistry`,
// `undrawnThemeVariantWarnings`).
setClassicyPackageRegisteredLookup((id) => registry.has(id));

// Package color families (`classicyThemeColorFamilyDefaults`): the theme's
// own package only, never another's. A missing id is the default package's,
// as everywhere a theme names none.
setClassicyPackageColorFamiliesLookup(
	(id) =>
		registry.get(id ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)?.defaults.color
			.families,
);

// Package typography (`classicyThemeAppleGuideBody`): the theme's own package
// only, as for its colors; a missing id is the default package's.
setClassicyPackageTypographyLookup(
	(id) =>
		registry.get(id ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)?.defaults
			.typography,
);

/** Registered packages, in registration order. */
export const listClassicyAppearancePackages = (): ClassicyAppearancePackage[] =>
	snapshot;

export function subscribeClassicyAppearancePackages(
	listener: () => void,
): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** Test helper: forget every registered package and remove its stylesheet. */
export const resetClassicyAppearancePackagesForTests = (): void => {
	registry.clear();
	warnedDefaultSaver.clear();
	if (typeof document !== "undefined") {
		for (const style of document.querySelectorAll(
			`style[id^="${CLASSICY_APPEARANCE_STYLE_ELEMENT_PREFIX}"]`,
		))
			style.remove();
	}
	publish();
};
