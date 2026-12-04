import type {
	ClassicyAssetSource,
	ClassicySystemArtKey,
} from "@classicy/classicy";
// The one deliberate `?inline` (ruling E17): the halftone is the only art
// Platinum uses as a mask, and `mask-image` URLs are fetched in CORS mode, so
// a file served from another origin without CORS headers would leave open
// icons without their dither. As a `data:` URI (0.36 kB, a `currentColor`
// shape, not color-encoded: G16) it needs no fetch. The file itself is still
// emitted to dist/assets/ by the glob below.
import halftoneInline from "./halftone.svg?inline";

// Plain (query-less) imports, so the build emits each file to dist/assets/
// instead of inlining it (`noInlineAppearanceAssetsPlugin`, vite.config.ts).
// The raster art is WebP (plan 0019-fb7 §6.4); the glob takes PNG too for
// the one original kept in its own format, alias.png, which Chromium draws
// differently from its WebP (verify-dist.mjs lists it, and refuses any other
// PNG here).
const files = import.meta.glob("./*.{svg,webp,png}", {
	eager: true,
	import: "default",
}) as Record<string, string>;

/**
 * The emitted URL of a file in this folder, by file name (`"sad-mac.webp"`), or
 * `""` when there is no such file (which `registerClassicySystemArt` reports as
 * an invalid source). Every lookup of Platinum's art folder goes through this.
 */
export const platinumArt = (name: string): ClassicyAssetSource =>
	files[`./${name}`] ?? "";

const art = platinumArt;

/**
 * Platinum's window, menu, slider and tab art, by system-art key. Data only:
 * `platinumAssets.ts` registers it, so importing this module has no effect.
 *
 * Images in their own colors: the title-bar stripes (gray and red) and the
 * windoid texture, which each band draws as its background image (owner
 * ruling E20: masks blend the anti-aliased row boundaries of a band drawn at
 * a fractional scale or position differently from the one image), the grip,
 * the control boxes' faces (`windowDither` and the three `…ControlBox…`
 * keys: Mac OS 8.1's stepped diagonal face inside a box's #222222 frame, a
 * pixel a cell, pressed as HIGOS8 Figure 5-7 draws it; their grays are the
 * art, and the glyphs over them are the package sheet's lines in the
 * theme's #222222) and the slider strikes, and the QuickTime controller's
 * seek and volume thumbs.
 *
 * Single-color shapes (`fill`/`stroke` is `currentColor`, no intrinsic size,
 * the original `viewBox`): the menu and pop-up arrows, the
 * thumb outlines, the tab outline and the halftone. Platinum draws all of
 * them as images, where `currentColor` resolves to black, except the halftone,
 * which `platinum-halftone` uses as a mask; a package could use any of them as
 * masks over its own colors.
 */
export const PLATINUM_SYSTEM_ART: Readonly<
	Partial<Record<ClassicySystemArtKey, ClassicyAssetSource>>
> = {
	windowStripes: art("title-bar-center.svg"),
	windowStripesRed: art("title-bar-center-red.svg"),
	windowUtilityTexture: art("title-bar-utility.svg"),
	windowGrip: art("resizer.svg"),
	windowDither: art("control-box.svg"),
	windowControlBoxPressed: art("control-box-pressed.svg"),
	windowUtilityControlBox: art("control-box-utility.svg"),
	windowUtilityControlBoxPressed: art("control-box-utility-pressed.svg"),
	submenuArrow: art("triangle.svg"),
	popupArrows: art("down-arrow.svg"),
	sliderThumb: art("slider-thumb.svg"),
	sliderThumbRect: art("slider-thumb-rect.svg"),
	sliderStrikes: art("slider-strikes.svg"),
	tabOutline: art("tab-outline.svg"),
	halftone: halftoneInline,
	quickTimeThumbSlider: art("quicktime-thumb-slider.svg"),
	quickTimeVolumeSlider: art("quicktime-volume-slider.svg"),
	// Mac OS 8.5's Navigation Services buttons (Infinite Mac, Sherlock's
	// Save: Find, `resources/screenshots/mac-os-8.5/`), each cropped from the
	// capture with its button's face made transparent: the Shortcuts hand,
	// the Favorites books, the Recent clock (in color while Recent holds an
	// item, Appearance's Choose a File at 512 × 384; dimmed while it is
	// empty) and the New button's folder.
	navShortcuts: art("nav-shortcuts.webp"),
	navFavorites: art("nav-favorites.webp"),
	navRecent: art("nav-recent.webp"),
	navRecentDimmed: art("nav-recent-dimmed.webp"),
	// The Shortcuts menu's Network and Connect to Server… icons
	// (`platinum-85-nav-shortcuts.png`), the menu's face transparent.
	navNetwork: art("nav-network.webp"),
	navConnectServer: art("nav-connect-server.webp"),
	navNewFolder: art("nav-new-folder.webp"),
	// The size box's grip, three diagonal lines in the face (`15-o1-open`).
	navGrip: art("nav-grip.webp"),
};
