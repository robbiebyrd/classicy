/**
 * The smallest and largest whole-interface scale factor the Appearance panel
 * offers and the store accepts (#365); 1 is life size. The maximum matches the
 * Themes tab's largest pop-up choice (150%), so every accepted value is one the
 * pop-up can show as selected.
 *
 * These live in this leaf — not in the store or the action predicates — so the
 * module is import-cost-free: a menu or window reads the scale by importing
 * this file, and that import must not pull the store (or the big predicates
 * module) into eager evaluation. The store is read through an injected getter
 * ({@link setClassicyUiScaleReader}) for the same reason: were this file to
 * `import { useAppManager }`, importing any menu or window would eagerly
 * evaluate the store module and run its boot-time migration before an
 * Appearance Package had registered its wallpapers, breaking wallpaper healing
 * at boot (ClassicyWallpaperPersistence.test.ts).
 */
export const CLASSICY_UI_SCALE_MIN = 1;
export const CLASSICY_UI_SCALE_MAX = 1.5;

/**
 * A stored `uiScale` clamped to the accepted range (#365). A persisted or
 * seeded value that is not a finite number, or is out of range (0 included),
 * falls back to life size (1) rather than letting `zoom` make the desktop
 * unusable or a scale of 0 divide pointer math by zero. Read on every use, so
 * a malformed saved value never reaches the CSS `zoom` or a coordinate
 * conversion.
 */
export const classicyNormalizeUiScale = (raw: unknown): number => {
	if (typeof raw !== "number" || !Number.isFinite(raw)) return 1;
	if (raw < CLASSICY_UI_SCALE_MIN) return CLASSICY_UI_SCALE_MIN;
	if (raw > CLASSICY_UI_SCALE_MAX) return CLASSICY_UI_SCALE_MAX;
	return raw;
};

/**
 * Reads the raw stored `uiScale`. Defaults to life size (1) until the store
 * installs its reader; see {@link setClassicyUiScaleReader}.
 */
let classicyUiScaleReader: () => unknown = () => 1;

/**
 * Installs the reader {@link classicyActiveUiScale} uses to read the stored
 * `uiScale`. The store module calls this once, after it is created, passing a
 * getter over its live state — so this leaf never imports the store. Passing no
 * reader (or one that throws) leaves the scale at life size.
 */
export const setClassicyUiScaleReader = (reader: () => unknown): void => {
	classicyUiScaleReader = reader;
};

/**
 * The active whole-interface scale factor (#365). The desktop root is drawn at
 * this CSS `zoom`, so everything grows together; 1 (the default, and the value
 * read when the preference is unset) is life size.
 *
 * Read store-free so event handlers can call it: a pointer coordinate from the
 * viewport (`event.clientX`/`clientY` and `getBoundingClientRect()`, both in
 * the scaled viewport's space) is this many layout pixels, so dividing a
 * viewport coordinate by the scale converts it to the layout coordinates a
 * window's stored position and size use, and multiplying does the reverse.
 *
 * The scale comes from a reader the store installs on creation
 * ({@link setClassicyUiScaleReader}); until it does — under SSR, before the
 * store has evaluated, or in a unit test that mocks the store module so its
 * installer never runs — the reader is the life-size default below. It is read
 * defensively (try/catch, falling back to 1) so a menu or window handler that
 * reads the scale never throws.
 */
export const classicyActiveUiScale = (): number => {
	try {
		return classicyNormalizeUiScale(classicyUiScaleReader());
	} catch {
		return 1;
	}
};

/**
 * A viewport length or coordinate (from a pointer event or
 * `getBoundingClientRect()`, both in the scaled viewport's space) in the layout
 * pixels that stored positions, sizes and CSS `left`/`top`/`width`/`height` on
 * elements inside the zoomed desktop use. Divides out the active scale; a no-op
 * at life size.
 */
export const classicyViewportToLayout = (px: number): number =>
	px / classicyActiveUiScale();

/**
 * The reverse of {@link classicyViewportToLayout}: a layout pixel length or
 * coordinate in the scaled viewport's space. Multiplies by the active scale; a
 * no-op at life size.
 */
export const classicyLayoutToViewport = (px: number): number =>
	px * classicyActiveUiScale();
