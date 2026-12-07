import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import { withPortableClassicyWallpaper } from "@/Appearance/ClassicyWallpaperIndex";
import {
	type ClassicyTheme,
	withDefaultThemePackage,
	withDefaultThemePackageList,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	withClassicyThemeFontSizesClamped,
	withClassicyThemeFontSizesClampedList,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFontSizes";
import { withValidClassicyMeasurementPins } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMeasurementPins";
import {
	withDefaultThemeMetrics,
	withDefaultThemeMetricsList,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";
import type {
	ClassicyStore,
	ClassicyStoreSystemApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { normalizeClassicyAppWindows } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { noteClassicyClockReading } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
import { normalizeClassicyFileDialogs } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogMemory.internal";
import { validClassicyShortcutOverrides } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";
import { normalizeClassicyRecentItems } from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";

/**
 * Bring a desktop state of any earlier shape up to the current one.
 *
 * Runs on state loaded from localStorage and on every `mergeClassicyState`
 * result, so persisted 0.x state and hand-built consumer state are both
 * normalized. Migrations detect the old shape rather than reading a version
 * number, which makes the pass idempotent: running it on current state
 * changes nothing and returns the same object.
 *
 * Copy-on-write: `state` is never mutated (it may be frozen store state);
 * only the objects on a changed path are copied.
 *
 * Migrations:
 * - 1.0: `apps[id].windows` moved from an array to a record keyed by window
 *   id (`normalizeClassicyAppWindows`).
 * - 2.1: theme metric groups (`measurements.control/button/groupBox/layout`,
 *   `window.titleBarHeight/utilityTitleBarHeight`) filled from
 *   `CLASSICY_DEFAULT_THEME_METRICS` on the active, built-in and custom
 *   themes (`withDefaultThemeMetrics`). The core five only (H-R17): this
 *   runs at store creation, before a host can register its package, so
 *   package knob families (`controlStrip`, `pager`, …) are left to
 *   `getThemeVars`, which fills them from the package registered by the
 *   time it reads the theme. Built-ins matter: a host's `defaultState` may
 *   carry an `availableThemes` list, which replaces the defaults wholesale,
 *   so without this a theme switch could clone a metric-less theme. (Saved
 *   state no longer holds that list: the load path drops it, since built-ins
 *   come from the code; ClassicyBuiltInThemes.internal.ts.)
 * - 2.2: theme `sound.name` renamed to `sound.pack` on the active, built-in
 *   and custom themes (`migrateThemeSoundPack`).
 * - 2.3: Appearance.packageId and theme.package default to "platinum" on the
 *   Appearance slice and the active, built-in and custom themes
 *   (`migrateAppearancePackage`).
 * - 2.4: out-of-range font sizes clamped into 8–72 px
 *   (`CLASSICY_THEME_FONT_SIZE_MIN`–`MAX`) on the active, built-in and custom
 *   themes (`withClassicyThemeFontSizesClamped`): the typography sizes,
 *   `desktop.iconFontSize`, and every measurement whose key names a font size
 *   (`isClassicyFontSizeMeasurementKey`), in whatever families the stored
 *   theme carries — by key name, since no package is registered yet (H-R17).
 *   Saved before the bounds applied, such a size would break the derived
 *   sizes and fail the theme's own export.
 * - 3.0: a theme `desktop.backgroundImage` holding a registered wallpaper's
 *   source (an inlined `data:` URI, an older build's URL or path) becomes its
 *   filename on the active, built-in and custom themes
 *   (`withPortableClassicyWallpaper`), the form themes now keep and persist.
 *   A value no registered wallpaper matches is left alone and still renders
 *   (`resolveClassicyWallpaper` passes `data:` and remote URLs through); it is
 *   only matched once its package has registered.
 * - Recent Items (story 0226-a6f): a malformed stored `Desktop.recentItems`
 *   is normalized (`migrateRecentItems`).
 * - A theme's explicit-edit record (`measurementPins`, story 0235-xgi) is
 *   kept in the shape the theme schema accepts: camelCase families, each an
 *   array of camelCase keys named once; an empty or malformed record is
 *   dropped (`withValidClassicyMeasurementPins`), on the active, built-in
 *   and custom themes.
 * - Navigation Services: a malformed stored `Desktop.fileDialogs` (places,
 *   Favorites or Recent of the wrong shape) is normalized
 *   (`migrateFileDialogs`), dropping what is not a place or a location.
 * - `Desktop.shortcutOverrides` (the user's keyboard shortcuts, written
 *   under `layout.keyboard.editableShortcuts`) keeps only usable ids
 *   holding a usable chord, in canonical form, and is dropped when none
 *   is left (`migrateShortcutOverrides`).
 * - Every window's gesture flags (`resizing`, `dragging`, `moving`) are
 *   dropped (`stripWindowGestureFlags`). They belong to a gesture in
 *   progress, which a load ends; `sanitizeStateForPersistence` drops them on
 *   save, and this pass drops them from state saved before it did, so a
 *   stale `dragging` never makes a window follow the pointer.
 * - Apple Guide: a topic window's record saved at the size every topic took
 *   before Mac OS 8.1's (700 × 322, centered) is forgotten
 *   (`forgetOldAppleGuideWindows`), so the topic opens as 8.1 opens one,
 *   small in the lower-left corner (`appleGuideWindowPlacement`); a record
 *   of the new size, wherever the user left it, is kept, as 8.1 reopens a
 *   guide where it was left.
 * - The clock (story 0237-k6w): a `DateAndTime.clockOffsetMs`, saved under
 *   the `"offset"` clock persistence, becomes `dateTime`, the host's time
 *   now plus it (`migrateClockOffset`). A `dateTime` saved alone, by a build
 *   before the option or under `"absolute"`, is kept as it is.
 */
export function migrateClassicyState(state: ClassicyStore): ClassicyStore {
	return migrateClockOffset(migrateLayoutAndThemes(state));
}

/** Every step but the clock's, in their order. */
function migrateLayoutAndThemes(state: ClassicyStore): ClassicyStore {
	return migrateShortcutOverrides(
		migrateFileDialogs(
			migrateRecentItems(
				migrateThemeMeasurementPins(
					migrateThemeWallpapers(
						migrateThemeFontSizes(
							migrateAppearancePackage(
								migrateThemeSoundPack(
									migrateThemeMetrics(
										forgetOldAppleGuideWindows(
											stripWindowGestureFlags(
												clearFinderHidden(migrateAppWindows(state)),
											),
										),
									),
								),
							),
						),
					),
				),
			),
		),
	);
}

/**
 * The Finder is the desktop and can never be hidden (#366): `hideApp` and
 * `hideOtherApps` refuse it, and `hidden` is session state that
 * `sanitizeStateForPersistence` drops. This clears a `Finder.app.hidden`
 * that reaches load anyway — a host `defaultState` seed, or a save written
 * by a build before the guards existed — so the desktop is never hidden at
 * startup. Copy-on-write and idempotent: its result holds no truthy
 * `Finder.app.hidden`.
 */
function clearFinderHidden(state: ClassicyStore): ClassicyStore {
	const apps = state?.System?.Manager?.Applications?.apps;
	const finder = apps?.["Finder.app"];
	if (!finder || finder.hidden !== true) return state;
	const { hidden: _hidden, ...rest } = finder;
	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Applications: {
					...System.Manager.Applications,
					apps: { ...apps, "Finder.app": rest },
				},
			},
		},
	};
}

/**
 * The clock saved under the `"offset"` clock persistence (story 0237-k6w):
 * `DateAndTime.clockOffsetMs`, the clock's lead over the host's clock, in
 * place of `dateTime`. It becomes the live store's shape: `dateTime` the
 * host's time now plus the offset, kept within `[minDateTime, maxDateTime]`
 * as the reducer keeps a set time (at the upper bound the clock is held
 * there, `boundaryLocked`), and `clockOffsetMs` dropped. A save that holds
 * `dateTime` alone (every build before the option, and the `"absolute"`
 * persistence) is already that shape and is left as it is, so it shows the
 * moment it was saved at under either persistence. Copy-on-write and
 * idempotent: its result holds no `clockOffsetMs`. An offset that is not a
 * finite number is dropped and `dateTime` kept.
 */
function migrateClockOffset(state: ClassicyStore): ClassicyStore {
	const dt = state?.System?.Manager?.DateAndTime;
	if (!dt || typeof dt !== "object" || !Object.hasOwn(dt, "clockOffsetMs"))
		return state;
	const { clockOffsetMs, ...rest } = dt;
	let next: typeof rest = rest;
	if (typeof clockOffsetMs === "number" && Number.isFinite(clockOffsetMs)) {
		const realMs = Date.now();
		const ms = realMs + clockOffsetMs;
		const maxMs =
			typeof dt.maxDateTime === "string"
				? Date.parse(dt.maxDateTime)
				: Number.NaN;
		const minMs =
			typeof dt.minDateTime === "string"
				? Date.parse(dt.minDateTime)
				: Number.NaN;
		if (ms >= maxMs)
			next = {
				...rest,
				dateTime: new Date(maxMs).toISOString(),
				boundaryLocked: true,
			};
		else if (ms < minMs)
			next = {
				...rest,
				dateTime: new Date(minMs).toISOString(),
				boundaryLocked: false,
			};
		else
			next = {
				...rest,
				dateTime: new Date(ms).toISOString(),
				boundaryLocked: false,
			};
		// The clocks anchor this read at its real time, not when they first
		// see it, so a save and reload keeps the offset to the millisecond.
		noteClassicyClockReading(Date.parse(next.dateTime), realMs);
	}
	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: { ...System.Manager, DateAndTime: next },
		},
	};
}

/** Apple Guide's app id (`APPLE_GUIDE_APP_ID`, not imported: its module
 * registers the extension's reducer). */
const CLASSICY_MIGRATION_APPLE_GUIDE_APP_ID = "AppleGuide.app";

/** The size every Apple Guide topic window took before it opened as Mac OS
 * 8.1's (its `initialSize`). */
const OLD_APPLE_GUIDE_WINDOW_SIZE = [700, 322] as const;

/** Copy-on-write removal of Apple Guide's topic window records saved at the
 * old size; runs after `migrateAppWindows`, so `windows` is a record.
 * Idempotent: a record it keeps is never of the old size. */
function forgetOldAppleGuideWindows(state: ClassicyStore): ClassicyStore {
	const apps = state?.System?.Manager?.Applications?.apps;
	const app = apps?.[CLASSICY_MIGRATION_APPLE_GUIDE_APP_ID];
	const windows = app?.windows;
	if (!app || !windows || typeof windows !== "object") return state;
	const old = Object.entries(windows).filter(
		([, w]) =>
			Array.isArray(w?.size) &&
			w.size[0] === OLD_APPLE_GUIDE_WINDOW_SIZE[0] &&
			w.size[1] === OLD_APPLE_GUIDE_WINDOW_SIZE[1],
	);
	if (old.length === 0) return state;
	const forgotten = new Set(old.map(([id]) => id));
	const nextWindows = Object.fromEntries(
		Object.entries(windows).filter(([id]) => !forgotten.has(id)),
	);
	const nextApp = {
		...app,
		windows: nextWindows,
		...(app.lastAccessedWindowId !== undefined &&
		forgotten.has(app.lastAccessedWindowId)
			? { lastAccessedWindowId: undefined }
			: {}),
	};
	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Applications: {
					...System.Manager.Applications,
					apps: { ...apps, [CLASSICY_MIGRATION_APPLE_GUIDE_APP_ID]: nextApp },
				},
			},
		},
	};
}

/**
 * A stored `Desktop.recentItems` that is not a valid Recent Items state (a
 * count out of 0–99, an item that is not one, more items than the counts,
 * items kept while tracking is off) as `normalizeClassicyRecentItems` reads
 * it. Copy-on-write; a valid value, or none (the load merge supplies the
 * defaults), is left as it is, so the step is idempotent.
 */
function migrateRecentItems(state: ClassicyStore): ClassicyStore {
	const desktop = state?.System?.Manager?.Desktop;
	if (!desktop || typeof desktop !== "object" || !("recentItems" in desktop))
		return state;
	const normalized = normalizeClassicyRecentItems(desktop.recentItems);
	if (JSON.stringify(normalized) === JSON.stringify(desktop.recentItems))
		return state;
	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Desktop: { ...desktop, recentItems: normalized },
			},
		},
	};
}

/**
 * A stored `Desktop.fileDialogs` as `normalizeClassicyFileDialogs` reads it.
 * Copy-on-write; a valid value, or none, is left as it is (idempotent).
 */
function migrateFileDialogs(state: ClassicyStore): ClassicyStore {
	const desktop = state?.System?.Manager?.Desktop;
	if (!desktop || typeof desktop !== "object" || !("fileDialogs" in desktop))
		return state;
	const normalized = normalizeClassicyFileDialogs(desktop.fileDialogs);
	if (JSON.stringify(normalized) === JSON.stringify(desktop.fileDialogs))
		return state;
	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Desktop: { ...desktop, fileDialogs: normalized },
			},
		},
	};
}

/**
 * `Desktop.shortcutOverrides` (WIG Ch.4 "Shortcut Keys", p.27) made safe
 * to read: only usable shortcut ids holding a usable chord, each in its
 * canonical form (`validClassicyShortcutOverrides`); a map keeping none is
 * dropped. Copy-on-write and idempotent: a valid map is the same object.
 */
function migrateShortcutOverrides(state: ClassicyStore): ClassicyStore {
	const desktop = state?.System?.Manager?.Desktop;
	if (!desktop || !Object.hasOwn(desktop, "shortcutOverrides")) return state;
	const stored = desktop.shortcutOverrides;
	const valid = validClassicyShortcutOverrides(stored);
	if (valid === stored) return state;
	const { shortcutOverrides: _dropped, ...rest } = desktop;
	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Desktop: valid ? { ...rest, shortcutOverrides: { ...valid } } : rest,
			},
		},
	};
}

/** The window flags that only a gesture in progress sets. */
const WINDOW_GESTURE_FLAGS = ["resizing", "dragging", "moving"] as const;

/** Copy-on-write removal of every window's gesture flags; runs after
 * `migrateAppWindows`, so `windows` is a record. */
function stripWindowGestureFlags(state: ClassicyStore): ClassicyStore {
	const apps = state?.System?.Manager?.Applications?.apps;
	if (!apps || typeof apps !== "object") return state;

	let nextApps: Record<string, ClassicyStoreSystemApp> | undefined;
	for (const [appId, app] of Object.entries(apps)) {
		const windows = app?.windows;
		if (!windows || typeof windows !== "object") continue;
		let nextWindows: typeof windows | undefined;
		for (const [windowId, w] of Object.entries(windows)) {
			if (!w || !WINDOW_GESTURE_FLAGS.some((flag) => Object.hasOwn(w, flag)))
				continue;
			const { resizing: _r, dragging: _d, moving: _m, ...rest } = w;
			nextWindows ??= { ...windows };
			nextWindows[windowId] = rest;
		}
		if (!nextWindows) continue;
		nextApps ??= { ...apps };
		nextApps[appId] = { ...app, windows: nextWindows };
	}
	if (!nextApps) return state;

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Applications: { ...System.Manager.Applications, apps: nextApps },
			},
		},
	};
}

function migrateAppWindows(state: ClassicyStore): ClassicyStore {
	const apps = state?.System?.Manager?.Applications?.apps;
	if (!apps || typeof apps !== "object") return state;

	let nextApps: Record<string, ClassicyStoreSystemApp> | undefined;
	for (const [appId, app] of Object.entries(apps)) {
		if (!app || typeof app !== "object") continue;
		const windows = normalizeClassicyAppWindows(app.windows);
		if (windows === app.windows) continue;
		nextApps ??= { ...apps };
		nextApps[appId] = { ...app, windows };
	}
	if (!nextApps) return state;

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Applications: { ...System.Manager.Applications, apps: nextApps },
			},
		},
	};
}

/** Copy-on-write fill of a theme list; the same array back when untouched. */
function migrateThemeList(
	themes: ClassicyTheme[] | undefined,
	migrate: (
		themes: ClassicyTheme[],
	) => ClassicyTheme[] = withDefaultThemeMetricsList,
): ClassicyTheme[] | undefined {
	if (!Array.isArray(themes)) return themes;
	return migrate(themes);
}

function migrateThemeMetrics(state: ClassicyStore): ClassicyStore {
	const appearance = state?.System?.Manager?.Appearance;
	if (!appearance || typeof appearance !== "object") return state;

	const activeTheme =
		appearance.activeTheme && typeof appearance.activeTheme === "object"
			? withDefaultThemeMetrics(appearance.activeTheme)
			: appearance.activeTheme;
	const availableThemes = migrateThemeList(appearance.availableThemes);
	const customThemes = migrateThemeList(appearance.customThemes);
	if (
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes
	) {
		return state;
	}

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Appearance: {
					...appearance,
					activeTheme,
					availableThemes,
					customThemes,
				},
			},
		},
	};
}

/** A theme whose `sound` still carries `name` (and no `pack`) becomes
 * `{ pack: name, disabled }`; one carrying both (the persisted `name` deep-merged
 * over the defaults' `pack`) drops the stale `name`; the same theme back
 * otherwise. */
function renameThemeSoundName(theme: ClassicyTheme): ClassicyTheme {
	const sound = theme?.sound as
		| { name?: unknown; pack?: unknown; disabled?: string[] }
		| undefined;
	if (!sound || typeof sound !== "object") return theme;
	if (!Object.hasOwn(sound, "name")) return theme;
	if (Object.hasOwn(sound, "pack")) {
		const { name: _name, ...rest } = sound;
		return { ...theme, sound: rest as ClassicyTheme["sound"] };
	}
	if (typeof sound.name !== "string") return theme;
	return {
		...theme,
		sound: { pack: sound.name, disabled: sound.disabled ?? [] },
	};
}

function renameThemeListSoundName(themes: ClassicyTheme[]): ClassicyTheme[] {
	let next: ClassicyTheme[] | undefined;
	themes.forEach((theme, i) => {
		const renamed = renameThemeSoundName(theme);
		if (renamed === theme) return;
		next ??= [...themes];
		next[i] = renamed;
	});
	return next ?? themes;
}

function migrateThemeSoundPack(state: ClassicyStore): ClassicyStore {
	const appearance = state?.System?.Manager?.Appearance;
	if (!appearance || typeof appearance !== "object") return state;

	const activeTheme =
		appearance.activeTheme && typeof appearance.activeTheme === "object"
			? renameThemeSoundName(appearance.activeTheme)
			: appearance.activeTheme;
	const availableThemes = migrateThemeList(
		appearance.availableThemes,
		renameThemeListSoundName,
	);
	const customThemes = migrateThemeList(
		appearance.customThemes,
		renameThemeListSoundName,
	);
	if (
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes
	) {
		return state;
	}

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Appearance: {
					...appearance,
					activeTheme,
					availableThemes,
					customThemes,
				},
			},
		},
	};
}

function migrateAppearancePackage(state: ClassicyStore): ClassicyStore {
	const appearance = state?.System?.Manager?.Appearance;
	if (!appearance || typeof appearance !== "object") return state;

	const packageId =
		typeof appearance.packageId === "string"
			? appearance.packageId
			: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;
	const activeTheme =
		appearance.activeTheme && typeof appearance.activeTheme === "object"
			? withDefaultThemePackage(appearance.activeTheme)
			: appearance.activeTheme;
	const availableThemes = migrateThemeList(
		appearance.availableThemes,
		withDefaultThemePackageList,
	);
	const customThemes = migrateThemeList(
		appearance.customThemes,
		withDefaultThemePackageList,
	);
	if (
		packageId === appearance.packageId &&
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes
	) {
		return state;
	}

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Appearance: {
					...appearance,
					packageId,
					activeTheme,
					availableThemes,
					customThemes,
				},
			},
		},
	};
}

function migrateThemeFontSizes(state: ClassicyStore): ClassicyStore {
	const appearance = state?.System?.Manager?.Appearance;
	if (!appearance || typeof appearance !== "object") return state;

	const activeTheme =
		appearance.activeTheme && typeof appearance.activeTheme === "object"
			? withClassicyThemeFontSizesClamped(appearance.activeTheme)
			: appearance.activeTheme;
	const availableThemes = migrateThemeList(
		appearance.availableThemes,
		withClassicyThemeFontSizesClampedList,
	);
	const customThemes = migrateThemeList(
		appearance.customThemes,
		withClassicyThemeFontSizesClampedList,
	);
	if (
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes
	) {
		return state;
	}

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Appearance: {
					...appearance,
					activeTheme,
					availableThemes,
					customThemes,
				},
			},
		},
	};
}

function withPortableClassicyWallpaperList(
	themes: ClassicyTheme[],
): ClassicyTheme[] {
	let next: ClassicyTheme[] | undefined;
	themes.forEach((theme, i) => {
		const portable = withPortableClassicyWallpaper(theme);
		if (portable === theme) return;
		next ??= [...themes];
		next[i] = portable;
	});
	return next ?? themes;
}

function migrateThemeWallpapers(state: ClassicyStore): ClassicyStore {
	const appearance = state?.System?.Manager?.Appearance;
	if (!appearance || typeof appearance !== "object") return state;

	const activeTheme =
		appearance.activeTheme && typeof appearance.activeTheme === "object"
			? withPortableClassicyWallpaper(appearance.activeTheme)
			: appearance.activeTheme;
	const availableThemes = migrateThemeList(
		appearance.availableThemes,
		withPortableClassicyWallpaperList,
	);
	const customThemes = migrateThemeList(
		appearance.customThemes,
		withPortableClassicyWallpaperList,
	);
	if (
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes
	) {
		return state;
	}

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Appearance: {
					...appearance,
					activeTheme,
					availableThemes,
					customThemes,
				},
			},
		},
	};
}

function withValidClassicyMeasurementPinsList(
	themes: ClassicyTheme[],
): ClassicyTheme[] {
	let next: ClassicyTheme[] | undefined;
	themes.forEach((theme, i) => {
		const valid = withValidClassicyMeasurementPins(theme);
		if (valid === theme) return;
		next ??= [...themes];
		next[i] = valid;
	});
	return next ?? themes;
}

function migrateThemeMeasurementPins(state: ClassicyStore): ClassicyStore {
	const appearance = state?.System?.Manager?.Appearance;
	if (!appearance || typeof appearance !== "object") return state;

	const activeTheme =
		appearance.activeTheme && typeof appearance.activeTheme === "object"
			? withValidClassicyMeasurementPins(appearance.activeTheme)
			: appearance.activeTheme;
	const availableThemes = migrateThemeList(
		appearance.availableThemes,
		withValidClassicyMeasurementPinsList,
	);
	const customThemes = migrateThemeList(
		appearance.customThemes,
		withValidClassicyMeasurementPinsList,
	);
	if (
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes
	) {
		return state;
	}

	const { System } = state;
	return {
		...state,
		System: {
			...System,
			Manager: {
				...System.Manager,
				Appearance: {
					...appearance,
					activeTheme,
					availableThemes,
					customThemes,
				},
			},
		},
	};
}
