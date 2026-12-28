// The Platinum Appearance Package (Mac OS 8), `@classicy/appearance-platinum`.
// Importing this module registers it. The core neither imports, exports nor
// bundles it (plan 0015 §1.6, §3.4): a host, a test (`@/__tests__/withPlatinum`)
// or Storybook's preview imports it, and it ships in its own build. It
// reaches the core only through `@classicy/classicy`, a peer dependency its
// build leaves external, so it registers into the host's one copy of the
// registries.
//
// Hand-written. Its exports are the package's public API.

import {
	type ClassicyAppearanceColorFamilies,
	type ClassicyAppearanceKnobs,
	type ClassicyAppearanceLayout,
	type ClassicyTheme,
	classicyKnobsToSchema,
	registerClassicyAppearancePackage,
	withDefaultThemeColorFamilies,
	withDefaultThemeMetrics,
} from "@classicy/classicy";
import { PLATINUM_ICON_DIMMING } from "./platinumIconDimming";
// Both register at module load: the Platinum assets (system art, cursors,
// wallpapers, fonts) and the Platinum sound pack. The sound pack must be
// registered before the registration below, since the package is validated
// and a theme's `sound.pack` must name a registered pack. The package lists
// them; it never registers them a second time.
import "./assets/platinumAssets";
import { platinumArt } from "./assets/art/platinumArt";
import { platinumSoundPack } from "./assets/sounds/platinum";
// The twelve screen savers register at module load too, before the package
// below names one of them its `defaultScreenSaver` (plan 0016-vbq §2.1).
import "./screenSavers/platinumScreenSavers";
import { platinumAppearanceHooks } from "./hooks";
import platinumJsonSource from "./platinum.json";
import platinumCss from "./styles/platinum.scss?inline";

export * from "./assets/platinumAssets";
export * from "./assets/sounds/platinum";
export * from "./hooks";
// The savers' components, config schemas and options UIs, and the Logo
// saver's logo registry, under the names the core exported them by in 3.0.
export * from "./screenSavers/BouncingBall/ClassicyScreenSaverBouncingBall";
export * from "./screenSavers/FadeOut/ClassicyScreenSaverFadeOut";
export * from "./screenSavers/Fish/ClassicyScreenSaverFish";
export * from "./screenSavers/FlyingToasters/ClassicyScreenSaverFlyingToasters";
export * from "./screenSavers/Globe/ClassicyScreenSaverGlobe";
export * from "./screenSavers/HardRain/ClassicyScreenSaverHardRain";
export * from "./screenSavers/Logo/ClassicyScreenSaverLogo";
export * from "./screenSavers/Logo/ClassicyScreenSaverLogoRegistry";
export * from "./screenSavers/Messages/ClassicyScreenSaverMessages";
export * from "./screenSavers/Messages2/ClassicyScreenSaverMessages2";
export * from "./screenSavers/Rainstorm/ClassicyScreenSaverRainstorm";
export * from "./screenSavers/Spotlight/ClassicyScreenSaverSpotlight";
export * from "./screenSavers/Warp/ClassicyScreenSaverWarp";

const deepFreeze = <T extends object>(value: T): T => {
	for (const child of Object.values(value))
		if (typeof child === "object" && child !== null) deepFreeze(child);
	return Object.freeze(value);
};

/**
 * Platinum's theme data (`platinum.json`), typed with the core's own types,
 * so a host can hand a preset, the defaults, the layout or the knobs straight
 * back to the core. (The JSON's inferred type, with `growBoxCorner: string`
 * and `sound.disabled: never[]`, is none of them.) The top level and each
 * member's first level are readonly; the object is deep-frozen at runtime.
 */
export type PlatinumJson = {
	readonly id: string;
	readonly name: string;
	readonly defaults: Readonly<ClassicyTheme>;
	readonly presets: ReadonlyArray<Readonly<ClassicyTheme>>;
	readonly layout: Readonly<ClassicyAppearanceLayout>;
	readonly knobs: Readonly<ClassicyAppearanceKnobs>;
	/** Labels for Platinum's own colors: HIGOS8's gray ramp (`grayRamp`) and
	 * the Control Strip's grays (`controlStrip`). */
	readonly colorFamilies: Readonly<ClassicyAppearanceColorFamilies>;
};

/**
 * Platinum's theme data (`platinum.json`), deep-frozen. It is a copy: the
 * registered package shares its objects with the source (knobs, the presets'
 * colors, typography and desktop), so a host that could mutate this export
 * would edit a registered built-in theme. Its presets and defaults are the
 * JSON's, before Platinum completes them for registration
 * (ClassicyThemeSchema.test.ts parses them; ClassicyPlatinum.test.ts pins the
 * layout).
 */
export const platinumJson: PlatinumJson = deepFreeze(
	structuredClone(platinumJsonSource),
) as unknown as PlatinumJson;

/** The Platinum package's id. */
export const PLATINUM_APPEARANCE_PACKAGE_ID = "platinum";

// The presets carry only the core five; Platinum's knob families are in
// `defaults.measurements` alone and filled here (H-R8), key by key, as
// `classicyThemeMeasurementDefaults("platinum")` will once the package is
// registered (the core floor under these values, which hold every floor key).
const platinumMeasurements = platinumJsonSource.defaults.measurements;

// Platinum's own colors (`grayRamp`, HIGOS8's 16-step gray ramp, and
// `controlStrip`, the grays of Mac OS 8.5's Control Strip that the ramp
// does not hold) are in `defaults.color.families` alone too, filled the
// same way.
const platinumColorFamilies = platinumJsonSource.defaults.color.families;

/**
 * A platinum.json theme as Platinum registers it: its wallpaper named by
 * filename, as the JSON names it and every theme holds it (`getThemeVars`
 * resolves it through the asset registry at render), its measurements
 * and package colors completed from Platinum's defaults, and its package
 * named.
 */
const platinumTheme = (theme: ClassicyTheme): ClassicyTheme => ({
	...withDefaultThemeColorFamilies(
		withDefaultThemeMetrics(theme, platinumMeasurements),
		platinumColorFamilies,
	),
	package: theme.package ?? PLATINUM_APPEARANCE_PACKAGE_ID,
});

const platinumPresets = (
	platinumJsonSource.presets as unknown as ClassicyTheme[]
).map(platinumTheme);

// The defaults are the preset with their id, the same object, so a switch to
// Platinum and ChangeTheme activate one and the same theme.
const platinumDefaults =
	platinumPresets.find(
		(theme) => theme.id === platinumJsonSource.defaults.id,
	) ?? platinumTheme(platinumJsonSource.defaults as unknown as ClassicyTheme);

registerClassicyAppearancePackage({
	id: PLATINUM_APPEARANCE_PACKAGE_ID,
	name: platinumJsonSource.name,
	icon: platinumArt("platinum.webp"),
	defaults: platinumDefaults,
	presets: platinumPresets,
	css: platinumCss,
	knobs: platinumJsonSource.knobs,
	colorFamilies: platinumJsonSource.colorFamilies,
	options: classicyKnobsToSchema(platinumJsonSource.knobs),
	layout: platinumJsonSource.layout as ClassicyAppearanceLayout,
	sounds: [platinumSoundPack],
	hooks: platinumAppearanceHooks,
	defaultScreenSaver: "bouncing-ball",
	// The Help menu's first item, as HIGOS8 Figure 4-2 (p. 92) words it.
	helpMenu: { aboutTitle: "About Help" },
	iconDimming: PLATINUM_ICON_DIMMING,
	// The startup disk's name while the user has given it none.
	startupDiskName: { default: "Macintosh HD" },
	// Its titles, menus, dialog text and palette titles read the chrome
	// faces, so the Fonts tab's "Smooth all fonts on screen" reaches them.
	fontSmoothing: true,
});
