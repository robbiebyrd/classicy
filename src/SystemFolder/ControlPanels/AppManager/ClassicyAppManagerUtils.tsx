import { castDraft, produce } from "immer";
import { create, type StoreApi, type UseBoundStore } from "zustand";
import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import { resolveClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import {
	getRegisteredClassicyAppearancePackageOrDefault,
	listClassicyAppearancePackages,
	subscribeClassicyAppearancePackages,
} from "@/Appearance/ClassicyAppearancePackageRegistry";
import { connectClassicyAssetPackageSource } from "@/Appearance/ClassicyAssetPackageSource.internal";
import { withPortableClassicyWallpaper } from "@/Appearance/ClassicyWallpaperIndex";
import type { ClassicyClockPersistence } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence";
import {
	classicyClockPersistence,
	classicyPersistedClock,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence.internal";
import {
	createClassicyRunningClock,
	setClassicyStoreRunningClock,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal";
import { isClassicyFinderShellFolderWindowId } from "@/SystemFolder/Finder/FinderShellFolderIds";
import {
	classicyDesktopIconGridChanged,
	classicyDesktopIconGridToSave,
	followClassicyDesktopIconGrid,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconGridFollow.internal";
import { setClassicyUiScaleReader } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { isClassicyPropertiesWindowId } from "@/SystemFolder/SystemResources/File/ClassicyFileProperties";
import { setClassicyFileSystemClock } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { classicyScrollArrowsChoice } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows";
import {
	isClassicySessionWritable,
	onClassicySessionOwned,
	onClassicySessionReleasing,
} from "@/SystemFolder/SystemResources/Session/ClassicySessionLock";
import type {
	ClassicyStoreSystemAppearanceManager,
	ClassicyTheme,
} from "../AppearanceManager/ClassicyAppearance";
import {
	activatableClassicyPackageTheme,
	type ClassicyThemeReference,
	classicyBuiltInThemeReference,
	drawnClassicyPackageDefaults,
	isClassicyThemeReference,
	knownClassicyThemePackage,
	refreshedClassicyActiveTheme,
} from "../AppearanceManager/ClassicyBuiltInThemes.internal";
import {
	cloneClassicyTheme,
	editActiveClassicyTheme,
} from "../AppearanceManager/ClassicyCustomTheme";
import {
	classicyThemeColorFamilyDefaults,
	withoutDefaultThemeColorFamilies,
} from "../AppearanceManager/ClassicyThemeColorFamilies";
import { withClassicyCurrentFormatAppearance } from "../AppearanceManager/ClassicyThemeFormat.internal";
import {
	classicyThemeMeasurementDefaults,
	withoutDefaultThemeMeasurements,
} from "../AppearanceManager/ClassicyThemeMetrics";
import type { ClassicyActionTrust } from "./ClassicyActionTrust";
import {
	type ActionMessage,
	type ClassicyStore,
	classicyDesktopStateEventReducer,
	type DeepPartial,
	DefaultAppManagerState,
	mergeClassicyState,
} from "./ClassicyAppManager";
import { validateAppStateForAction } from "./ClassicyAppManifest";
import { listAppWindows, removeAppWindow } from "./ClassicyAppWindows";
import {
	markClassicyDefaultStateSeedApplied,
	wasClassicyDefaultStateSeedApplied,
} from "./ClassicyDefaultStateSeed.internal";
import { migrateClassicyState } from "./ClassicyStateMigrations";

let hydratedFromStorage = false;

/**
 * The persisted reference to a built-in active theme whose package was not
 * registered when the store loaded (H-R17): the active theme holds the
 * default theme's data under that id until the package registers and
 * `refreshThemesOnRegistration` resolves it, and is saved as the reference
 * meanwhile, never as that stand-in.
 */
let pendingActiveThemeReference: ClassicyThemeReference | null = null;

/** The pending reference, while the active theme is still the one it names. */
const pendingReferenceFor = (
	active: ClassicyTheme | undefined,
): ClassicyThemeReference | null =>
	pendingActiveThemeReference &&
	active?.id === pendingActiveThemeReference.id &&
	(active.package ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID) ===
		pendingActiveThemeReference.package
		? pendingActiveThemeReference
		: null;

/**
 * `state` with its active theme refreshed from the code
 * (`refreshedClassicyActiveTheme`); `reference` is the persisted reference it
 * was loaded from, if any. A reference whose package is not registered yet is
 * kept pending; a whole theme of such a package waits for its registration
 * too (`refreshThemesOnRegistration`).
 */
function withRefreshedActiveTheme(
	state: ClassicyStore,
	reference: ClassicyThemeReference | undefined,
): ClassicyStore {
	if (reference && !knownClassicyThemePackage(reference.package)) {
		pendingActiveThemeReference = reference;
		return state;
	}
	const appearance = state.System.Manager.Appearance;
	const activeTheme = refreshedClassicyActiveTheme(appearance, {
		reference: !!reference,
	});
	if (!activeTheme) return state;
	return {
		...state,
		System: {
			...state.System,
			Manager: {
				...state.System.Manager,
				Appearance: { ...appearance, activeTheme },
			},
		},
	};
}

/**
 * `state` as the store starts: an active theme that is another package's
 * defaults replaced by the drawn package's (`drawnClassicyPackageDefaults`),
 * for a package registered before the store; a later registration or
 * `packageId` change does it then (`refreshThemesOnRegistration`,
 * `followDrawnPackage`). `packageId` is not written.
 */
function withDrawnPackageDefaults(state: ClassicyStore): ClassicyStore {
	const appearance = state.System.Manager.Appearance;
	const activeTheme = drawnClassicyPackageDefaults(
		appearance,
		pendingReferenceFor(appearance.activeTheme),
	);
	if (!activeTheme) return withFollowedDesktopIconGrid(state);
	return withFollowedDesktopIconGrid({
		...state,
		System: {
			...state.System,
			Manager: {
				...state.System.Manager,
				Appearance: { ...appearance, activeTheme },
			},
		},
	});
}

/**
 * `state` with its desktop icons carried to the grid it draws, when that
 * is not the grid they were laid out in (`followClassicyDesktopIconGrid`):
 * a desktop saved under one package and loaded under another.
 */
function withFollowedDesktopIconGrid(state: ClassicyStore): ClassicyStore {
	if (
		!classicyDesktopIconGridChanged(
			state.System.Manager.Desktop,
			state.System.Manager.Appearance,
		)
	)
		return state;
	return produce(state, (draft) => {
		followClassicyDesktopIconGrid(castDraft(draft) as ClassicyStore);
	});
}

/** True when `theme`'s own package defaults can be read now: its package
 * (the default package when it names none) is registered. The default
 * package gets no special case: the store loads before Platinum registers. */
const hasKnownClassicyThemePackage = (theme: ClassicyTheme): boolean =>
	knownClassicyThemePackage(
		theme.package ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
	) !== undefined;

/**
 * `theme` as it is persisted: a registered wallpaper by its filename
 * (`withPortableClassicyWallpaper`; a URL that only works in this build never
 * reaches storage), and without the package-family leaves (measurements
 * and package colors) equal to its package's defaults (H-R17). A theme whose package is not registered yet,
 * Platinum's included, keeps every knob: its defaults cannot be read yet
 * (they would resolve to another package's, or to the core floor), and an
 * edit that happens to equal those values would be lost.
 */
const persistableClassicyTheme = (theme: ClassicyTheme): ClassicyTheme => {
	if (!theme || typeof theme !== "object") return theme;
	const portable = withPortableClassicyWallpaper(theme);
	return hasKnownClassicyThemePackage(portable)
		? withoutDefaultThemeColorFamilies(
				withoutDefaultThemeMeasurements(
					portable,
					classicyThemeMeasurementDefaults(portable.package),
				),
				classicyThemeColorFamilyDefaults(portable.package),
			)
		: portable;
};

/**
 * `state` with its active theme's default knob families dropped: the base
 * for a deep merge of saved state (the load path) or of a host's
 * `defaultState` (the provider). Otherwise a family the merged-in active
 * theme leaves to its package would come back from the default theme as a
 * present value, and the theme's own package could never supply it.
 *
 * Dropped whether or not the theme's package is registered, unlike
 * persistence: the base is a default state (`DefaultAppManagerState`, or a
 * first session's live state, the only one the provider seeds), which holds
 * no edit to lose. Its theme is the core default theme, whose measurements
 * are the core floor that an unregistered package's defaults resolve to, or
 * a registered package's own default theme.
 * @internal
 */
export const withoutDefaultActiveThemeMeasurements = (
	state: ClassicyStore,
): ClassicyStore => {
	const appearance = state.System.Manager.Appearance;
	const theme = appearance.activeTheme;
	if (!theme || typeof theme !== "object") return state;
	return {
		...state,
		System: {
			...state.System,
			Manager: {
				...state.System.Manager,
				Appearance: {
					...appearance,
					activeTheme: withoutDefaultThemeColorFamilies(
						withoutDefaultThemeMeasurements(
							theme,
							classicyThemeMeasurementDefaults(theme.package),
						),
						classicyThemeColorFamilyDefaults(theme.package),
					),
				},
			},
		},
	};
};

/**
 * `state` as the base for a host's `defaultState` seed that names a
 * `packageId`: its active theme swapped for the defaults of the package that
 * id draws (`drawnClassicyPackageDefaults`), when that is not the theme's
 * own package, so the seed's theme tweaks land on those defaults. Merged as
 * is, the tweaks would land on the default package's theme, which then
 * gives way, whole, to the drawn package's defaults (`followDrawnPackage`).
 * An unregistered `packageId` draws the registered default, so nothing is
 * swapped. `state` itself without a `packageId`.
 * @internal
 */
export const withSeededPackageDefaults = (
	state: ClassicyStore,
	seed: DeepPartial<ClassicyStore>,
): ClassicyStore => {
	const packageId = seed.System?.Manager?.Appearance?.packageId;
	if (typeof packageId !== "string") return state;
	const appearance = state.System.Manager.Appearance;
	const activeTheme = drawnClassicyPackageDefaults(
		{ ...appearance, packageId },
		pendingReferenceFor(appearance.activeTheme),
	);
	if (!activeTheme) return state;
	return {
		...state,
		System: {
			...state.System,
			Manager: {
				...state.System.Manager,
				Appearance: { ...appearance, activeTheme },
			},
		},
	};
};

/**
 * The custom theme a host's `defaultState` seed forked its theme tweaks into
 * (`withClassicyDefaultStateSeed`), while it is the active theme as the seed
 * left it (by identity: an edit, ChangeTheme or package switch makes a new
 * object, which is the user's), with the seed's `activeTheme` overrides, so
 * the fork can follow the drawn package (`seededThemeOnDrawnPackage`).
 * Session-only: a reload loads the fork whole, as any custom theme.
 */
let seededThemeFork: {
	theme: ClassicyTheme;
	overrides: DeepPartial<ClassicyTheme>;
} | null = null;

/** The package a theme belongs to; a theme naming none is the default's. */
const themePackageOf = (theme: Pick<ClassicyTheme, "package">): string =>
	theme.package ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;

/**
 * `seed` with the `smartScrolling` its `scrollArrows` goes with, when it
 * names the arrows alone: merged as is, `"single"` would stand beside the
 * default `smartScrolling: true`, which decides where the two disagree
 * (`classicyScrollArrowsChoice`). A seed that sets both keeps both.
 */
const withSeededSmartScrolling = (
	seed: DeepPartial<ClassicyStore>,
): DeepPartial<ClassicyStore> => {
	const appearance = seed.System?.Manager?.Appearance;
	if (
		appearance?.scrollArrows === undefined ||
		appearance.smartScrolling !== undefined
	) {
		return seed;
	}
	const { scrollArrows } = appearance;
	return {
		...seed,
		System: {
			...seed.System,
			Manager: {
				...seed.System?.Manager,
				Appearance: {
					...appearance,
					smartScrolling:
						classicyScrollArrowsChoice({ scrollArrows }) !== "single",
				},
			},
		},
	};
};

/**
 * `seed` merged over `base` (`mergeClassicyState`), with the active theme
 * forked into its package's Custom slot (`editActiveClassicyTheme`, as the
 * first edit of a built-in forks it) when the seed changed the theme's data
 * but not its id: merged as is, the tweaks would sit on a built-in, which is
 * saved as its reference (story 0148-wf3). A seed that leaves the theme as it
 * is, or gives it an id of its own (a host theme, saved whole), is merged as
 * is. A fork is noted in `seededThemeFork`; a seed that names its theme's
 * `package` pins the fork there, so it never follows the drawn package. A
 * seed's `scrollArrows` brings its `smartScrolling` (`withSeededSmartScrolling`).
 */
const withForkedSeedTheme = (
	base: ClassicyStore,
	seed: DeepPartial<ClassicyStore>,
): ClassicyStore => {
	const merged = mergeClassicyState(base, withSeededSmartScrolling(seed));
	const overrides = seed.System?.Manager?.Appearance?.activeTheme;
	const plain = mergeClassicyState(base, {}).System.Manager.Appearance
		.activeTheme;
	const tweaked = merged.System.Manager.Appearance.activeTheme;
	if (
		!overrides ||
		!plain ||
		!tweaked ||
		tweaked.id !== plain.id ||
		JSON.stringify(tweaked) === JSON.stringify(plain)
	) {
		return merged;
	}
	const forked = produce(merged, (draft) => {
		const appearance = draft.System.Manager.Appearance;
		appearance.activeTheme = castDraft(cloneClassicyTheme(plain));
		editActiveClassicyTheme(
			appearance as ClassicyStoreSystemAppearanceManager,
			(theme) => {
				const target = theme as unknown as Record<string, unknown>;
				for (const key of Object.keys(target)) delete target[key];
				Object.assign(target, cloneClassicyTheme(tweaked));
			},
		);
	});
	seededThemeFork =
		"package" in overrides
			? null
			: {
					theme: forked.System.Manager.Appearance.activeTheme,
					overrides: JSON.parse(JSON.stringify(overrides)),
				};
	return forked;
};

/**
 * `state` with a host's `defaultState` seed applied, as the provider applies
 * it on a first session: over the live state with its default knob families
 * dropped (`withoutDefaultActiveThemeMeasurements`, as the load path merges
 * saved state: the merge is deep, H-R17), whose active theme is the named
 * package's defaults when the seed names a `packageId`
 * (`withSeededPackageDefaults`), with theme tweaks forked into a custom theme
 * (`withForkedSeedTheme`), so they persist whole and survive a reload.
 * Noted as applied (`wasDefaultStateSeedApplied`): the provider seeds at
 * most once per page session.
 * @internal
 */
export const withClassicyDefaultStateSeed = (
	state: ClassicyStore,
	seed: DeepPartial<ClassicyStore>,
): ClassicyStore => {
	markClassicyDefaultStateSeedApplied();
	seededThemeFork = null;
	return withFollowedDesktopIconGrid(
		withForkedSeedTheme(
			withoutDefaultActiveThemeMeasurements(
				withSeededPackageDefaults(state, seed),
			),
			seed,
		),
	);
};

/**
 * The seed's fork moved onto the package the desktop now draws, or
 * `undefined` when it stays: while the active theme is the fork as the seed
 * left it (`seededThemeFork`) and its package is not the drawn one (a seeded
 * `packageId`, or the only package, registered after mount: 0127-qvl J14),
 * the seed's overrides are merged over the drawn package's defaults
 * (completed as a switch completes them) and forked into its Custom slot,
 * replacing the old fork, which was never the user's. The same rule as
 * `drawnClassicyPackageDefaults`, which never matches a custom theme, for
 * the seed's custom theme.
 */
const seededThemeOnDrawnPackage = (
	state: ClassicyStore,
):
	| Pick<ClassicyStoreSystemAppearanceManager, "activeTheme" | "customThemes">
	| undefined => {
	const fork = seededThemeFork;
	const appearance = state.System.Manager.Appearance;
	if (!fork || appearance.activeTheme !== fork.theme) return undefined;
	const drawn = getRegisteredClassicyAppearancePackageOrDefault(
		appearance.packageId,
	);
	if (!drawn || drawn.id === themePackageOf(fork.theme)) return undefined;
	const base = withoutDefaultActiveThemeMeasurements({
		...state,
		System: {
			...state.System,
			Manager: {
				...state.System.Manager,
				Appearance: {
					...appearance,
					activeTheme: activatableClassicyPackageTheme(drawn, drawn.defaults),
					customThemes: appearance.customThemes?.filter(
						(t) =>
							t.id !== fork.theme.id ||
							themePackageOf(t) !== themePackageOf(fork.theme),
					),
				},
			},
		},
	});
	const next = withForkedSeedTheme(base, {
		System: { Manager: { Appearance: { activeTheme: fork.overrides } } },
	}).System.Manager.Appearance;
	return { activeTheme: next.activeTheme, customThemes: next.customThemes };
};

/** True iff the module store initialized from valid persisted localStorage state. */
export const wasHydratedFromStorage = (): boolean => hydratedFromStorage;

/** True once a host's `defaultState` seed has been applied in this page
 * session (`withClassicyDefaultStateSeed`), so a provider remount never
 * seeds again over the user's state. */
export const wasDefaultStateSeedApplied = (): boolean =>
	wasClassicyDefaultStateSeedApplied();

/**
 * The default state as a first session starts: its active theme, the core
 * default theme (a built-in of the default package), is refreshed from the
 * code like a loaded one. A default package registered before the store
 * (a deep import, Storybook's preview) gives its own `default` here; one
 * registered later replaces it then (`refreshThemesOnRegistration`).
 */
const defaultInitialState = (): ClassicyStore =>
	withRefreshedActiveTheme(DefaultAppManagerState, undefined);

/** The store's first state: loaded (or the defaults), with the drawn
 * package's defaults in place of another package's
 * (`withDrawnPackageDefaults`). */
const getInitialState = (): ClassicyStore =>
	withDrawnPackageDefaults(loadInitialState());

/**
 * The state a first session starts from now, with nothing saved: the store's
 * first state after Reset PRAM, with a provider's `defaultState` `seed`
 * applied as the provider applies it (`withClassicyDefaultStateSeed`), but
 * without noting it applied or keeping its fork: nothing of the live session
 * changes. Its clock reads the host's time now, as a page loaded now would
 * (the defaults' `dateTime` was read when this module loaded, which may be
 * hours ago), unless the seed sets one.
 * @internal
 */
export const classicyFirstSessionState = (
	seed?: DeepPartial<ClassicyStore>,
): ClassicyStore => {
	const state = withDrawnPackageDefaults(
		produce(defaultInitialState(), (draft) => {
			draft.System.Manager.DateAndTime.dateTime = new Date().toISOString();
		}),
	);
	if (!seed) return state;
	const fork = seededThemeFork;
	try {
		return withForkedSeedTheme(
			withoutDefaultActiveThemeMeasurements(
				withSeededPackageDefaults(state, seed),
			),
			seed,
		);
	} finally {
		seededThemeFork = fork;
	}
};

/** The `localStorage` key the desktop state is saved under. */
export const CLASSICY_DESKTOP_STATE_STORAGE_KEY = "classicyDesktopState";

/**
 * `text`, saved desktop state, parsed with every `__proto__` key dropped: the
 * merge over the defaults assigns each key it reads, and an own `__proto__`
 * would set the prototype of the object it lands on.
 */
const parsePersistedClassicyJson = (text: string): unknown =>
	JSON.parse(text, (key, value) => (key === "__proto__" ? undefined : value));

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * True when every container the default state holds (an object or an array)
 * is a container of the same kind in `value`, where `value` has that key:
 * the kernel indexes them without checking, so a saved state with, say,
 * `Desktop: 1` or `apps: "x"` would break it after the merge.
 */
const matchesDefaultContainers = (
	value: unknown,
	defaults: unknown,
): boolean => {
	if (Array.isArray(defaults)) return Array.isArray(value);
	if (!isPlainRecord(defaults)) return true;
	if (!isPlainRecord(value)) return false;
	return Object.keys(defaults).every(
		(key) =>
			!Object.hasOwn(value, key) ||
			matchesDefaultContainers(value[key], defaults[key]),
	);
};

/** True when `list` is absent or an array of objects. */
const isRecordList = (list: unknown): boolean =>
	list === undefined || (Array.isArray(list) && list.every(isPlainRecord));

/**
 * True when `state`, merged and migrated, can be handed to the kernel: the
 * default state's containers are containers of the same kind (review M4),
 * and the records the kernel walks are objects: every app record and each of
 * its windows, every desktop icon and every custom theme (review N6). A
 * window that is no record never gets here: the migration drops it, as it
 * drops a `windows` value that is no record (`normalizeClassicyAppWindows`).
 */
const hasClassicyStateShape = (state: ClassicyStore): boolean => {
	if (!matchesDefaultContainers(state, DefaultAppManagerState)) return false;
	const { Applications, Desktop, Appearance } = state.System.Manager;
	return (
		Object.values(Applications.apps).every(
			(app) =>
				isPlainRecord(app) &&
				(app.windows === undefined ||
					(isPlainRecord(app.windows) &&
						Object.values(app.windows).every(isPlainRecord))),
		) &&
		isRecordList(Desktop.icons) &&
		isRecordList(Appearance.customThemes)
	);
};

/**
 * Saved desktop state (`parsed`, as `localStorage["classicyDesktopState"]`
 * holds it) as the store's state: merged over the defaults and migrated, with
 * the reference a built-in active theme was saved as, which
 * `withRefreshedActiveTheme` resolves. `undefined` when `parsed` does not have
 * the saved shape, before or after the merge (`hasClassicyStateShape`). The one load path: a load from `localStorage` and a state
 * a storage adapter's `reconcile` hands back (`adoptPersistedClassicyState`)
 * both go through it. Edits `parsed` (the saved theme list and a reference's
 * flag are dropped); touches no module state.
 */
function readPersistedClassicyState(
	parsed: unknown,
): { state: ClassicyStore; reference?: ClassicyThemeReference } | undefined {
	const saved = parsed as DeepPartial<ClassicyStore> | null;
	// Schema validation — fall back on shape mismatch
	if (
		!saved ||
		typeof saved !== "object" ||
		!("System" in saved) ||
		!saved.System?.Manager?.Applications?.apps ||
		!saved.System?.Manager?.Desktop ||
		!saved.System?.Manager?.Appearance?.activeTheme
	) {
		return undefined;
	}
	// Built-ins come from the code, never from saved state: drop the list a
	// build before this rule stored (the defaults' current list applies), and
	// note a built-in active theme saved as a reference, so it is resolved
	// against the code (withRefreshedActiveTheme).
	const savedAppearance = saved.System.Manager.Appearance as Record<
		string,
		unknown
	>;
	delete savedAppearance.availableThemes;
	const savedTheme = savedAppearance.activeTheme as Record<string, unknown>;
	const reference: ClassicyThemeReference | undefined =
		isClassicyThemeReference(savedTheme)
			? {
					id: savedTheme.id as string,
					package:
						typeof savedTheme.package === "string"
							? savedTheme.package
							: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
					...(savedTheme.defaults === true ? { defaults: true } : {}),
				}
			: undefined;
	// The flag is the reference's, never theme data (0147-qyy).
	if (reference) delete savedTheme.defaults;
	// Read before the merge, which fills in the defaults' current format:
	// a save made before formats holds none.
	const savedThemeFormat = savedAppearance.themeFormat;
	// Merge persisted state on top of current defaults so any new fields
	// added since the state was saved get their default values instead of
	// being undefined (e.g. new typography.monoSize / digitalSize keys).
	// Migrate AFTER the merge: arrays replace defaults wholesale, so a
	// 0.x `windows` array survives the merge and is converted here.
	// (mergeClassicyState already migrates its result; the explicit,
	// idempotent pass keeps this load path correct on its own.)
	// (The migration also stores a registered wallpaper by its
	// filename; getThemeVars resolves it at render.)
	const merged = migrateClassicyState(
		mergeClassicyState(
			withoutDefaultActiveThemeMeasurements(DefaultAppManagerState),
			saved,
		),
	);
	if (!hasClassicyStateShape(merged)) return undefined;
	// The saved themes read in the current format: a Platinum theme saved
	// before Platinum drew the Highlight Color, or before its UI size was
	// the chrome's, keeps its look (ClassicyThemeFormat.internal.ts).
	const appearance = withClassicyCurrentFormatAppearance(
		merged.System.Manager.Appearance,
		savedThemeFormat,
	);
	const state =
		appearance === merged.System.Manager.Appearance
			? merged
			: {
					...merged,
					System: {
						...merged.System,
						Manager: { ...merged.System.Manager, Appearance: appearance },
					},
				};
	return { state, reference };
}

function loadInitialState(): ClassicyStore {
	if (typeof window !== "undefined") {
		try {
			const storedState = localStorage.getItem(
				CLASSICY_DESKTOP_STATE_STORAGE_KEY,
			);
			if (storedState) {
				const loaded = readPersistedClassicyState(
					parsePersistedClassicyJson(storedState),
				);
				if (!loaded) {
					classicyLog(
						"warn",
						"ClassicyAppManager",
						"Persisted state schema mismatch; falling back to defaults.",
					);
					return defaultInitialState();
				}
				hydratedFromStorage = true;
				return withRefreshedActiveTheme(loaded.state, loaded.reference);
			}
		} catch (error) {
			classicyLog(
				"error",
				"ClassicyAppManager",
				"Failed to parse persisted desktop state; falling back to defaults.",
				error,
			);
		}
	}
	return defaultInitialState();
}

export const useAppManager: UseBoundStore<StoreApi<ClassicyStore>> =
	create<ClassicyStore>()(() => ({
		...getInitialState(),
	}));

// A file created or saved while Classicy's clock runs is dated on it (Date
// Created by `writeFile`, Date Modified by SimpleText's save): the running
// clock, the stored time plus the real time since it was written, as the menu
// bar's clock runs it, so a host with file dialogs and no desktop (no clock
// writing the minute) dates files on it too.
const runningClassicyClock = createClassicyRunningClock();
runningClassicyClock.note(useAppManager.getState().System.Manager.DateAndTime);
useAppManager.subscribe((state) =>
	runningClassicyClock.note(state.System.Manager.DateAndTime),
);
setClassicyFileSystemClock(() => runningClassicyClock.nowMs());
// The clocks that mount later (the menu bar's, useClassicyDateTime) anchor
// on it, so they count the pauses they never saw.
setClassicyStoreRunningClock(runningClassicyClock);
// The UI-scale leaf reads the stored `uiScale` through this getter, so it
// never imports the store: a menu or window reads the scale by importing that
// leaf, and importing it must not drag this store module into eager
// evaluation (its boot migration would then run before an Appearance Package
// registered its wallpapers, breaking wallpaper healing at boot — #365).
setClassicyUiScaleReader(
	() => useAppManager.getState().System.Manager.Desktop?.uiScale,
);

/**
 * Each registered package as the store last saw it, so a registry change
 * tells which packages it registered or re-registered (a new object under an
 * id). Packages registered before the store were there for its load.
 */
let seenPackages = new Map(
	listClassicyAppearancePackages().map((pkg) => [pkg.id, pkg]),
);

/** The ids of the packages registered or re-registered since the last call. */
const takeNewlyRegisteredPackageIds = (): ReadonlySet<string> => {
	const packages = listClassicyAppearancePackages();
	const ids = new Set(
		packages
			.filter((pkg) => seenPackages.get(pkg.id) !== pkg)
			.map((pkg) => pkg.id),
	);
	seenPackages = new Map(packages.map((pkg) => [pkg.id, pkg]));
	return ids;
};

/** `theme` with its wallpaper by filename when it is a theme of one of
 * `packageIds` (`withPortableClassicyWallpaper`), else `theme` itself. */
const withHealedWallpaper = (
	theme: ClassicyTheme,
	packageIds: ReadonlySet<string>,
): ClassicyTheme =>
	theme &&
	typeof theme === "object" &&
	packageIds.has(theme.package ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)
		? withPortableClassicyWallpaper(theme)
		: theme;

/** `themes` with `withHealedWallpaper` applied; the same array when no
 * entry changes. */
const withHealedWallpapers = (
	themes: ClassicyTheme[] | undefined,
	packageIds: ReadonlySet<string>,
): ClassicyTheme[] | undefined => {
	if (!Array.isArray(themes) || packageIds.size === 0) return themes;
	const healed = themes.map((theme) => withHealedWallpaper(theme, packageIds));
	return healed.some((theme, i) => theme !== themes[i]) ? healed : themes;
};

/**
 * The active theme refreshed from the code (`refreshedClassicyActiveTheme`),
 * or `undefined` when it stays: a built-in of a package registered after the
 * store loaded is replaced by its preset, and a pending reference
 * (`pendingActiveThemeReference`) is resolved, falling back to that
 * package's defaults if its preset is gone. A pending reference is dropped
 * once the user has chosen another theme.
 */
const refreshedActiveBuiltInTheme = (
	appearance: ClassicyStore["System"]["Manager"]["Appearance"],
): ClassicyTheme | undefined => {
	const reference = pendingReferenceFor(appearance.activeTheme);
	if (reference && !knownClassicyThemePackage(reference.package)) return;
	pendingActiveThemeReference = null;
	return refreshedClassicyActiveTheme(appearance, { reference: !!reference });
};

/** The id of the package the desktop draws for `appearance.packageId`. */
function drawnPackageIdOf(
	appearance: ClassicyStore["System"]["Manager"]["Appearance"],
): string | undefined {
	return getRegisteredClassicyAppearancePackageOrDefault(appearance.packageId)
		?.id;
}

/** The drawn package as the store last acted on it. */
let drawnPackageId = drawnPackageIdOf(
	useAppManager.getState().System.Manager.Appearance,
);

/**
 * Refresh the themes from the code whenever a package registers (or
 * re-registers, or leaves), in one store write and only when something
 * changes: the active built-in (`refreshedActiveBuiltInTheme`), another
 * package's defaults by the drawn package's (`drawnClassicyPackageDefaults`),
 * a seed's fork moved onto the drawn package (`seededThemeOnDrawnPackage`),
 * and the wallpapers of every theme (active, host-loaded or custom) of a package
 * that just registered. A wallpaper saved before its package registered (a
 * `data:` URI from an inlining build, an older build's URL) could not be
 * matched at load, and is stored by its filename now. A theme of any other
 * package, registered or not, is left as it is.
 */
const refreshThemesOnRegistration = (): void => {
	const registered = takeNewlyRegisteredPackageIds();
	const state = useAppManager.getState();
	const appearance = state.System.Manager.Appearance;
	drawnPackageId = drawnPackageIdOf(appearance);
	const seeded = seededThemeOnDrawnPackage(state);
	const refreshed =
		seeded?.activeTheme ??
		refreshedActiveBuiltInTheme(appearance) ??
		appearance.activeTheme;
	const activeTheme = withHealedWallpaper(
		drawnClassicyPackageDefaults(
			{
				...appearance,
				activeTheme: refreshed,
				customThemes: seeded?.customThemes ?? appearance.customThemes,
			},
			pendingReferenceFor(refreshed),
		) ?? refreshed,
		registered,
	);
	if (seededThemeFork?.theme === refreshed) seededThemeFork.theme = activeTheme;
	const availableThemes = withHealedWallpapers(
		appearance.availableThemes,
		registered,
	);
	const customThemes = withHealedWallpapers(
		seeded ? seeded.customThemes : appearance.customThemes,
		registered,
	);
	// The registration may draw another icon grid (the package the icons
	// were laid out under registering, or another one drawn in its place).
	const iconGridChanged = classicyDesktopIconGridChanged(
		state.System.Manager.Desktop,
		{ packageId: appearance.packageId, activeTheme },
	);
	if (
		activeTheme === appearance.activeTheme &&
		availableThemes === appearance.availableThemes &&
		customThemes === appearance.customThemes &&
		!iconGridChanged
	) {
		return;
	}
	useAppManager.setState((currentState) =>
		produce(currentState, (draft) => {
			const draftAppearance = draft.System.Manager.Appearance;
			if (activeTheme !== appearance.activeTheme) {
				draftAppearance.activeTheme = castDraft(activeTheme);
			}
			if (availableThemes !== appearance.availableThemes) {
				draftAppearance.availableThemes = castDraft(availableThemes);
			}
			if (customThemes !== appearance.customThemes) {
				draftAppearance.customThemes = castDraft(customThemes);
			}
			followClassicyDesktopIconGrid(castDraft(draft) as ClassicyStore);
		}),
	);
};
subscribeClassicyAppearancePackages(refreshThemesOnRegistration);

/**
 * When the package the desktop draws changes through the store (a
 * `packageId` written by a provider's `defaultState` seed, a reset, a
 * switch), an active theme that is another package's defaults gives way to
 * the drawn package's, and a seed's fork moves onto the drawn package
 * (`seededThemeOnDrawnPackage`), in one store write. Registry changes are
 * `refreshThemesOnRegistration`'s. Nothing is written while the drawn
 * package stays the same.
 */
const followDrawnPackage = (state: ClassicyStore): void => {
	const appearance = state.System.Manager.Appearance;
	const id = drawnPackageIdOf(appearance);
	if (id === drawnPackageId) return;
	drawnPackageId = id;
	const seeded = seededThemeOnDrawnPackage(state);
	if (seeded) {
		useAppManager.setState((currentState) =>
			produce(currentState, (draft) => {
				const draftAppearance = draft.System.Manager.Appearance;
				draftAppearance.activeTheme = castDraft(seeded.activeTheme);
				draftAppearance.customThemes = castDraft(seeded.customThemes);
				followClassicyDesktopIconGrid(castDraft(draft) as ClassicyStore);
			}),
		);
		return;
	}
	const activeTheme = drawnClassicyPackageDefaults(
		appearance,
		pendingReferenceFor(appearance.activeTheme),
	);
	// The icons follow the grid the package now drawn draws, in the same
	// write as its theme (`followClassicyDesktopIconGrid`).
	if (
		!activeTheme &&
		!classicyDesktopIconGridChanged(state.System.Manager.Desktop, appearance)
	)
		return;
	useAppManager.setState((currentState) =>
		produce(currentState, (draft) => {
			if (activeTheme)
				draft.System.Manager.Appearance.activeTheme = castDraft(activeTheme);
			followClassicyDesktopIconGrid(castDraft(draft) as ClassicyStore);
		}),
	);
};
useAppManager.subscribe(followDrawnPackage);

// The asset registry follows the active Appearance Package: the store's
// packageId resolved against the package registry, so assets and the desktop
// root's data-classicy-appearance always agree, and the active theme, whose
// assetVariant selects a variant of that package's assets. Connected here,
// once the store exists; the registry reads it lazily, never during module
// evaluation.
connectClassicyAssetPackageSource({
	getId: () => resolveClassicyAppearancePackage().id,
	getActiveTheme: () =>
		useAppManager.getState().System.Manager.Appearance.activeTheme,
	subscribe: (onChange) => {
		const unsubscribeStore = useAppManager.subscribe(onChange);
		const unsubscribePackages = subscribeClassicyAppearancePackages(onChange);
		return () => {
			unsubscribeStore();
			unsubscribePackages();
		};
	},
});

/**
 * Dispatch an action to the store. `trust` defaults to `"trusted"` — the
 * existing, unrestricted behavior every current call site relies on.
 * Passing `"untrusted"` is strictly opt-in and causes the reducer to reject
 * the action before any handler runs if its type falls under a guarded
 * route (see ClassicyActionTrust.ts).
 */
export const dispatch = (
	action: ActionMessage,
	trust: ClassicyActionTrust = "trusted",
): void => {
	useAppManager.setState((currentState) =>
		produce(currentState, (draft) => {
			classicyDesktopStateEventReducer(
				castDraft(draft) as ClassicyStore,
				action,
				trust,
			);
		}),
	);
	// Kernel-enforced manifest validation (dev-only, warn-only): every real
	// dispatch crosses this boundary, so enforcement here does not depend on
	// call-site discipline. Lives outside the reducer to keep the module
	// graph acyclic (ClassicyAppManifest imports ClassicyAppManager).
	if (process.env.NODE_ENV !== "production") {
		validateAppStateForAction(useAppManager.getState(), action);
	}
};

export const useAppManagerDispatch = (): ((
	action: ActionMessage,
	trust?: ClassicyActionTrust,
) => void) => dispatch;

// Persist to localStorage with a 500ms debounce on every state change
let unsubscribeFn: (() => void) | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
// A change not yet written: set by every change, cleared only by a write
// that succeeds, so a flush (the page left or hidden) writes a save that is
// due or failed, never one already written (over what replaced it since).
let savePending = false;

/** Writes the live state now; false when the write failed (or may not
 * happen). Only a write that succeeds clears the pending save. */
function writeDesktopState(): boolean {
	const written = writePersistedClassicyState(useAppManager.getState());
	if (written) savePending = false;
	return written;
}

/**
 * Produce a sanitized copy of state safe for persistence.
 * Strips fields that contain PII or are intentionally session-only.
 */
export function sanitizeStateForPersistence(
	state: ClassicyStore,
	clockPersistence: ClassicyClockPersistence = classicyClockPersistence(),
): ClassicyStore {
	// Built-in themes are not persisted: they come from the code on load
	// (ClassicyBuiltInThemes.internal.ts), so `availableThemes` is dropped and
	// a built-in active theme is saved as its reference, `{ id, package }`
	// (`defaults: true` for its package's defaults theme).
	// Every other theme is saved whole, keeping only the package-family values
	// a user changed (H-R17): the rest equal the package defaults, which
	// getThemeVars fills when it reads the theme. That keeps saved state near
	// its pre-knob size, and lets a later change to a package's defaults reach
	// existing users.
	const appearance = state.System?.Manager?.Appearance;
	const list = (themes: ClassicyTheme[] | undefined) =>
		Array.isArray(themes) ? themes.map(persistableClassicyTheme) : themes;
	const activeTheme = appearance
		? ((classicyBuiltInThemeReference(appearance) ??
				pendingReferenceFor(appearance.activeTheme) ??
				persistableClassicyTheme(appearance.activeTheme)) as ClassicyTheme)
		: undefined;
	const customThemes = list(appearance?.customThemes);
	const changed = (
		next: ClassicyTheme[] | undefined,
		prev: ClassicyTheme[] | undefined,
	) => next?.some((t, i) => t !== prev?.[i]) ?? false;
	// The clock as the host's `clockPersistence` saves it (story 0237-k6w):
	// under "offset" a running clock is its lead over the host's clock, so
	// the minute tick changes nothing saved.
	const dateAndTime = state.System?.Manager?.DateAndTime;
	const clock = dateAndTime
		? classicyPersistedClock(
				dateAndTime,
				clockPersistence,
				runningClassicyClock,
			)
		: undefined;
	const iconGrid = classicyDesktopIconGridToSave(state);
	return produce(state, (draft) => {
		// The grid the icons were laid out in, so a save loaded under another
		// package carries them over (ClassicyDesktopIconGridFollow.internal.ts).
		if (iconGrid) draft.System.Manager.Desktop.iconGrid = iconGrid;
		const draftDateAndTime = draft.System?.Manager?.DateAndTime as
			| (Omit<ClassicyStore["System"]["Manager"]["DateAndTime"], "dateTime"> & {
					dateTime?: string;
			  })
			| undefined;
		if (draftDateAndTime && clock) {
			if (clock.clockOffsetMs !== undefined) {
				delete draftDateAndTime.dateTime;
				draftDateAndTime.clockOffsetMs = clock.clockOffsetMs;
			} else {
				draftDateAndTime.dateTime = clock.dateTime;
				delete draftDateAndTime.clockOffsetMs;
			}
		}
		const draftAppearance = draft.System?.Manager?.Appearance;
		if (draftAppearance && appearance) {
			if (activeTheme && activeTheme !== appearance.activeTheme) {
				draftAppearance.activeTheme = castDraft(activeTheme);
			}
			delete draftAppearance.availableThemes;
			if (changed(customThemes, appearance.customThemes)) {
				draftAppearance.customThemes = castDraft(customThemes);
			}
		}
		const browserApp = draft.System.Manager.Applications.apps["Browser.app"];
		if (browserApp?.data && "history" in browserApp.data) {
			delete (browserApp.data as Record<string, unknown>).history;
		}
		// HyperCard: drop the ephemeral interpreter runtime (frames, pending
		// dialog/wait/transition, effects) so a reload never restores a
		// half-finished continuation. Only stack deltas are persisted.
		const hyperCardApp =
			draft.System.Manager.Applications.apps["HyperCard.app"];
		const openStacks = (hyperCardApp?.data as Record<string, unknown>)
			?.openStacks;
		if (openStacks && typeof openStacks === "object") {
			for (const openStack of Object.values(
				openStacks as Record<string, Record<string, unknown>>,
			)) {
				if (openStack && typeof openStack === "object") {
					delete openStack.runtime;
				}
			}
		}
		// HyperCard editor: strip the undo/redo history from each persisted edit
		// session. Immer's structural sharing collapses to plain arrays under
		// JSON.stringify, so up to MAX_UNDO full HCStack snapshots get flattened
		// and re-serialized every 500ms — a quota risk that silently disables
		// ALL desktop persistence on QuotaExceededError. The draft, dirty flag,
		// and pristine snapshot are session-scoped and still worth keeping;
		// only the replay history is dropped. SET to empty arrays rather than
		// deleting the keys — the editor reducers read `.length` unconditionally.
		const editSessions = (hyperCardApp?.data as Record<string, unknown>)?.edits;
		if (editSessions && typeof editSessions === "object") {
			for (const editSession of Object.values(
				editSessions as Record<string, Record<string, unknown>>,
			)) {
				if (editSession && typeof editSession === "object") {
					editSession.undo = [];
					editSession.redo = [];
				}
			}
		}
		// The screensaver's `active` flag is session-only: persisting it would
		// boot a reloaded desktop straight into a running screensaver.
		const screenSaverApp =
			draft.System.Manager.Applications.apps["ScreenSaver.app"];
		if (screenSaverApp?.data && "active" in screenSaverApp.data) {
			delete (screenSaverApp.data as Record<string, unknown>).active;
		}
		// The item the Finder last revealed (Find File's Open Enclosing
		// Folder) is selected once, in this session: a reload must not select
		// it again, and the path is the user's.
		const finderApp = draft.System.Manager.Applications.apps["Finder.app"];
		if (finderApp?.data && "reveal" in finderApp.data) {
			delete (finderApp.data as Record<string, unknown>).reveal;
		}
		// The Finder's Easy Open dialog (a document no application opens) is
		// just as transient: a reload must not greet the user with it.
		if (finderApp?.data && "openWith" in finderApp.data) {
			delete (finderApp.data as Record<string, unknown>).openWith;
		}
		// A Delete waiting for its confirmation (Explorer's commands) belongs to
		// the session that asked: a reload must not greet the user with it.
		if (finderApp?.data && "confirmDelete" in finderApp.data) {
			delete (finderApp.data as Record<string, unknown>).confirmDelete;
		}
		// So does a Create Shortcut waiting for its desktop offer's answer.
		if (finderApp?.data && "desktopShortcutOffer" in finderApp.data) {
			delete (finderApp.data as Record<string, unknown>).desktopShortcutOffer;
		}
		// And the property sheets (Explorer's Properties; Open With is the
		// openWith above): Windows reopens none after a restart, and a
		// sheet's window keeps no place.
		if (finderApp?.data && "properties" in finderApp.data) {
			delete (finderApp.data as Record<string, unknown>).properties;
		}
		// And My Computer's and Control Panel's windows (Windows 98 SE's
		// shell folders): Windows reopens no folder window after a restart.
		if (finderApp?.data && "shellFolders" in finderApp.data) {
			delete (finderApp.data as Record<string, unknown>).shellFolders;
		}
		if (finderApp?.windows) {
			for (const record of listAppWindows(finderApp)) {
				if (
					isClassicyPropertiesWindowId(record.id) ||
					isClassicyFinderShellFolderWindowId(record.id)
				)
					removeAppWindow(finderApp, record.id);
			}
		}
		// The Special menu's confirmation alert belongs to the session that
		// opened it; a reload must not greet the user with Empty Trash. An
		// error alert is just as transient, and its message may name an item
		// by its display name (a refused move in the derived Applications
		// folder), which persisted state never holds (K-R13).
		if (draft.System.Manager.Desktop) {
			draft.System.Manager.Desktop.systemDialog = null;
			draft.System.Manager.Desktop.errorDialog = null;
			// A pending Restart/Shut Down request is this session's and is
			// consumed by the shutdown controller; persisting it would have the
			// next boot re-trigger the session end from a stale snapshot.
			delete draft.System.Manager.Desktop.sessionEndRequest;
			delete draft.System.Manager.Desktop.sessionEndRequestId;
			// Whose menus the bar holds is this session's: the next session's
			// first focus writes it again.
			delete draft.System.Manager.Desktop.appMenuAppId;
			// The selection's anchor and the focus icon (Windows' layout keys
			// `selection.modifiers` and `selection.iconNavigation`) belong to
			// the session that set them, as a list's anchor and focus item do.
			delete draft.System.Manager.Desktop.selectionAnchor;
			delete draft.System.Manager.Desktop.focusIcon;
		}
		// Boot parade icons are session-only: owners re-register them on every
		// mount, so persisting them would resurrect icons whose owner removed
		// its bootIcon prop.
		draft.System.Manager.Boot.paradeIcons = [];
		// The keyboard-shortcut registry is runtime state: apps and extensions
		// re-register on every mount. Persisting it would resurrect claims whose
		// owner is gone (and can hold non-serializable intent). Reset to empty.
		draft.System.Manager.Keyboard = { app: {}, system: [], global: {} };
		// "Closed this session" is what makes a re-registering window a reopen
		// that takes focus; after a reload no window has been closed yet.
		// `resizing`, `dragging` and `moving` belong to a gesture in progress;
		// a reload ends it, and a stale flag would keep the window acting as
		// if dragged (preventDefault on mousemove, the resizing class) until
		// its first click.
		for (const app of Object.values(draft.System.Manager.Applications.apps)) {
			// Hidden by the Application menu's Hide commands: session state, as
			// Mac OS restores no hidden app (story 0214-c61, ruling R2).
			delete app.hidden;
			// Launched for a document: the launch's rule for windows that
			// mount with it ends with the session (story 0226-a6f).
			delete app.launching;
			delete app.launchedFor;
			// A reopen request (TN1102) is answered at once, by the mounted app.
			delete app.reopened;
			// The file dialog's last folder and the tab strips' last tabs are
			// the session's (WIG Ch.8 p.146: shown as last accessed); a reload
			// opens them afresh.
			delete app.session;
			for (const [id, w] of Object.entries(app.windows ?? {})) {
				// A modal window's record lives only while it is mounted (it is
				// destroyed on unmount, which a reload never runs): an alert open
				// at a reload, a notification's among them, must not come back
				// as a known window that reopens unfocused.
				if (w.modal === true) {
					delete app.windows[id];
					if (app.lastAccessedWindowId === id)
						app.lastAccessedWindowId = undefined;
					continue;
				}
				delete w.closedThisSession;
				// A taskbar button's call for attention (the Windows shell's
				// `ClassicyAppRequestAttention`) belongs to the session that
				// raised it.
				delete w.attention;
				delete w.resizing;
				delete w.dragging;
				delete w.moving;
			}
		}
	});
}

/** Write `state`, sanitized, to localStorage now; false when it was not
 * written. No window, no write: never `typeof localStorage` (see
 * `startAppManagerPersistence`). Nor while another tab holds the desktop, or
 * its answer is pending (ClassicySessionLock): the change stays pending,
 * written when this tab gains the session, else never. */
function writePersistedClassicyState(state: ClassicyStore): boolean {
	if (typeof window === "undefined") return false;
	if (!isClassicySessionWritable()) return false;
	try {
		localStorage.setItem(
			CLASSICY_DESKTOP_STATE_STORAGE_KEY,
			JSON.stringify(sanitizeStateForPersistence(state)),
		);
		return true;
	} catch (error) {
		classicyLog(
			"error",
			"ClassicyAppManager",
			"Failed to persist desktop state to localStorage. Storage quota may be exceeded.",
			error,
		);
		return false;
	}
}

// A page leaving (reload, close, navigation: `pagehide`) or going to the
// background (`visibilitychange` to hidden, after which a mobile browser may
// discard the tab with no `pagehide`) writes a pending debounced save at
// once, so a change made in the half second before it is kept. (A storage
// adapter's snapshot is sent then too, ClassicyStateSync.internal.ts.)
const flushWhenHidden = () => {
	if (document.visibilityState === "hidden") flushAppManagerPersistence();
};

function watchPageLeaving(): () => void {
	if (typeof window === "undefined" || typeof document === "undefined")
		return () => {};
	window.addEventListener("pagehide", flushAppManagerPersistence);
	document.addEventListener("visibilitychange", flushWhenHidden);
	return () => {
		window.removeEventListener("pagehide", flushAppManagerPersistence);
		document.removeEventListener("visibilitychange", flushWhenHidden);
	};
}

/**
 * Start persisting state to localStorage: a write 500 ms after the last
 * change, and at once when the page is left or hidden. Returns a function
 * that stops both.
 */
export function startAppManagerPersistence(): () => void {
	if (unsubscribeFn) return unsubscribeFn;
	const unwatchPage = watchPageLeaving();
	const unsubscribeStore = useAppManager.subscribe(() => {
		// No window, nothing to write: a server, where an Appearance Package
		// registering at import changes the store (story 0223-a0y). Never
		// `typeof localStorage`: from Node 25 that is a read of Node's own
		// accessor, which throws (25.2), hands back an object without
		// setItem (25.5) or warns (26) when no --localstorage-file is given.
		if (typeof window === "undefined") return;
		savePending = true;
		if (debounceTimer !== null) clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			debounceTimer = null;
			writeDesktopState();
		}, 500);
	});
	unsubscribeFn = () => {
		unsubscribeStore();
		unwatchPage();
	};
	return unsubscribeFn;
}

/**
 * Write the desktop state to localStorage now, canceling the pending
 * debounced write (`flushClassicyState`, ClassicyStateAdapter.ts). Nothing
 * while persistence is stopped, or without a window. False when the write
 * was not made.
 * @internal
 */
export function persistAppManagerStateNow(): boolean {
	if (!unsubscribeFn) return true;
	if (debounceTimer !== null) {
		clearTimeout(debounceTimer);
		debounceTimer = null;
	}
	return writeDesktopState();
}

/**
 * Writes the state now when a change is not yet saved (its debounced write
 * due, or failed), so a reload that follows at once (the Windows shell's
 * Restart, Shut down and Log Off, plan 0020-w98 E2; any page leaving or going
 * hidden, `startAppManagerPersistence`) loses nothing, and the state a storage
 * adapter's snapshot sends then is the one this browser keeps
 * (`persistPendingAppManagerState`, review M8). With persistence stopped, or
 * nothing pending, it writes nothing, so a host that cleared the saved state
 * before reloading keeps it cleared. Returns false only when a write was due
 * and failed (a hand-off to another tab is then refused,
 * `ClassicySessionLock`).
 */
export function flushAppManagerPersistence(): boolean {
	if (!unsubscribeFn || !savePending) return true;
	if (debounceTimer !== null) {
		clearTimeout(debounceTimer);
		debounceTimer = null;
	}
	return writeDesktopState();
}

/**
 * Write the pending save now, if there is one: the page is going away
 * (`pagehide`, ClassicyStateSync.internal.ts), and the state a snapshot sends
 * then must be the one this browser keeps (review M8). The same as
 * `flushAppManagerPersistence`.
 * @internal
 */
export function persistPendingAppManagerState(): boolean {
	return flushAppManagerPersistence();
}

/** `state` read as `adoptPersistedClassicyState` reads it, or undefined
 * when it is not saved desktop state. Touches no module state. */
const readAdoptableState = (
	state: unknown,
): ReturnType<typeof readPersistedClassicyState> => {
	try {
		const json = JSON.stringify(state);
		if (typeof json !== "string") return undefined;
		return readPersistedClassicyState(parsePersistedClassicyJson(json));
	} catch (error) {
		classicyLog(
			"warn",
			"ClassicyAppManager",
			"Could not read the desktop state to adopt; keeping the local state.",
			error,
		);
		return undefined;
	}
};

/**
 * True when `adoptPersistedClassicyState(state)` would adopt `state`: it is
 * saved desktop state as the load path reads it. Changes nothing.
 * @internal
 */
export const isAdoptablePersistedClassicyState = (state: unknown): boolean =>
	readAdoptableState(state) !== undefined;

/**
 * Adopt `state`, desktop state a storage adapter's `reconcile` handed back
 * (ClassicyStateAdapter.ts), exactly as the store loads saved state: as JSON
 * (so it holds plain data and nothing of the adapter's objects), through
 * `readPersistedClassicyState` (merged over the defaults, migrated), with its
 * active theme refreshed from the code and the drawn package's defaults in
 * place of another package's, as the store starts. Then it is saved and
 * applied, replacing the live state; a provider's `defaultState` seed no
 * longer applies (`wasHydratedFromStorage`).
 *
 * Two things are kept from the live state: `availableThemes`, the session's
 * built-in and host-loaded themes, which come from the code and the host,
 * never from saved state; and `Desktop.fsVersion`, this browser's file-system
 * reload epoch, which another browser's value would only make re-read
 * localStorage. Returns false, changing nothing, when `state` is not saved
 * desktop state.
 * @internal
 */
export function adoptPersistedClassicyState(state: unknown): boolean {
	const loaded = readAdoptableState(state);
	if (!loaded) return false;
	const live = useAppManager.getState().System.Manager;
	const availableThemes = live.Appearance.availableThemes;
	const fsVersion = live.Desktop.fsVersion;
	pendingActiveThemeReference = null;
	seededThemeFork = null;
	const next = produce(
		withDrawnPackageDefaults(
			withRefreshedActiveTheme(loaded.state, loaded.reference),
		),
		(draft) => {
			draft.System.Manager.Appearance.availableThemes =
				castDraft(availableThemes);
			if (fsVersion === undefined)
				delete draft.System.Manager.Desktop.fsVersion;
			else draft.System.Manager.Desktop.fsVersion = fsVersion;
		},
	);
	hydratedFromStorage = true;
	drawnPackageId = drawnPackageIdOf(next.System.Manager.Appearance);
	if (unsubscribeFn) writePersistedClassicyState(next);
	useAppManager.setState(next, true);
	return true;
}

/** Call this during app cleanup or test teardown to stop localStorage sync. */
export function stopAppManagerPersistence(): void {
	savePending = false;
	if (debounceTimer !== null) {
		clearTimeout(debounceTimer);
		debounceTimer = null;
	}
	if (unsubscribeFn) {
		unsubscribeFn();
		unsubscribeFn = null;
	}
}

// Auto-start persistence (consumers can call stopAppManagerPersistence to clean up)
startAppManagerPersistence();

// One tab saves the desktop at a time (ClassicySessionLock): a change held
// back while the lock's answer was pending is written once this tab has
// it, and what is pending is written before this tab hands it over.
onClassicySessionOwned(flushAppManagerPersistence);
onClassicySessionReleasing(flushAppManagerPersistence);
