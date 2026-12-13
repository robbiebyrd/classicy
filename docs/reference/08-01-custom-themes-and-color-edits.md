[Reference index](../AGENT-REFERENCE.md) · §8, "Custom themes and color edits"

### Custom themes and color edits

Built-in themes (`Appearance.availableThemes` and every package's `presets`)
are never mutated. Every theme edit — `ClassicyDesktopChangeColor`,
`ChangeMetric` (both forms), `ChangeAppearanceOption`, `ChangeFont`,
`ChangeFontSize`, `ChangeBackground`, `ChangeBackgroundPosition`/`Repeat`/`Size`
— goes through
`editActiveClassicyTheme` (`ClassicyCustomTheme.ts`):

- **First edit while a built-in is active** deep-copies it into its
  package's "Custom" slot, `classicyCustomThemeSlotId(theme.package)`:
  `"custom"` for the default package (`CLASSICY_CUSTOM_THEME_ID`, so state
  saved before packages existed keeps its Custom theme) and
  `custom-<packageId>` for any other. Every slot is named "Custom"
  (`CLASSICY_CUSTOM_THEME_NAME`). The fork lands in `Appearance.customThemes`,
  overwriting only that package's previous Custom, becomes active, and takes
  the edit.
- **A slot held by another package's theme is moved aside, not
  overwritten.** A fork whose package's slot id is held by a theme of another
  package (an import made before that package was registered, or a legacy
  non-Platinum `"custom"` theme, which moves to `custom-2` on a Platinum fork)
  first renames that theme to `<slotId>-<n>`. The moved theme keeps its name
  and data, and the new id avoids every theme id, that theme's package's
  presets and every registered package's Custom slot.
- **Edits while a custom theme is active** modify it in place (the active copy
  and its `customThemes` entry stay in sync).
- An edit that changes nothing (same value, unknown font slot) does not fork.
- **Font sizes are bounded once**, in `ClassicyThemeFontSizes.ts`:
  `CLASSICY_THEME_FONT_SIZE_MIN`–`MAX` (8–72 px, inclusive; fractions
  allowed). `ClassicyDesktopChangeFontSize` takes a `fontType` from
  `CLASSICY_THEME_FONT_SIZE_KEYS` (`uiSize`, `bodySize`, `headerSize`,
  `monoSize`, `digitalSize`) and a `fontSize` within the bounds; anything else
  (negative, zero, NaN, an infinity, a string, a size past 72) is refused with
  a `classicyLog` warning and changes nothing. `ClassicyThemeSchema` holds the
  five typography sizes and `desktop.iconFontSize` to the same bounds, so
  theme files, `ClassicyDesktopImportTheme` and `ChangeAppearanceOption`
  (`typography.uiSize`, `desktop.iconFontSize`, …) agree, and the Fonts tab's
  size fields use them and dispatch a typed size clamped to them. A package's
  knob-family font sizes are held to the same bounds **by key name**: any
  measurement key, in any family of any package, that is `fontSize` or ends
  in `FontSize` (`isClassicyFontSizeMeasurementKey`; Platinum's
  `pager.fontSize`, `hyperCard.fontSize`, `appleGuide.headerFontSize` and
  `bodyFontSize`). The schema refuses one outside 8–72 (a theme file reports
  `measurements.hyperCard.fontSize: must be at least 8`),
  `ClassicyDesktopChangeMetric` and the Options tab bound it to the knob's
  range intersected with 8–72 (`getThemeMetricFamilyBounds(knob, key)`), and
  Platinum's defaults and its one Options-tab range (`pager.fontSize`, 8–32)
  sit inside it (pinned in `ClassicyThemeFontSizes.test.ts`). Persisted
  sizes outside 8–72, core and knob, are clamped into it on load
  (`migrateClassicyState`, through `withClassicyThemeFontSizesClamped`; by
  key name over whatever families the stored theme carries, H-R17).
- `ClassicyDesktopChangeTheme` looks the id up in the active package's
  `availableThemes` entries (the registered package for `packageId`, else
  the default), then that package's own themes (its `defaults`, unless a
  preset has their id, and its `presets`), then `customThemes`, and last the
  other packages' `availableThemes` entries. So a preset whose id another
  package's built-in also uses (`default`, say) activates the active
  package's own theme, and the next edit forks into that package's Custom
  slot. It activates a copy, so switching to a built-in and back to the
  Custom theme restores the edits; a package's own theme is completed the
  way a package switch completes its defaults (missing metric groups filled
  in, a registered wallpaper held by its filename). It never
  changes `packageId`: it can activate another package's `availableThemes`
  entry, which the Appearance Manager never offers. `ClassicyDesktopLoadThemes`
  leaves `customThemes` alone.

**Built-in themes are never persisted; they come from the code on every
load** (`ClassicyBuiltInThemes.internal.ts`), so a preset fixed, added or
removed by a later release reaches existing users. Only `customThemes` and the
user's choice (`packageId`, the active theme) are saved:

- `sanitizeStateForPersistence` drops `availableThemes`, and the load path
  drops one saved by an older build, so the registered packages' current
  list (`getAllThemes()`, which `ClassicyDesktop` loads when it mounts, or
  when the first package registers) applies. A host's `ClassicyDesktopLoadThemes` list is
  session state: dispatch it on every boot, as packages are registered.
- A built-in active theme (its id names one of its package's `defaults` or
  `presets`, that package registered) is saved as a reference,
  `{ id, package }`, with `defaults: true` when the id is its package's
  `defaults.id`. The flag belongs to the saved reference only: the load path
  removes it before the merge, and theme files and imports strip it like any
  unknown key. Every other active theme is saved whole: a custom theme,
  a host-loaded theme, or a theme of a package not registered at save time.
- Every saved theme holds a registered wallpaper by its filename, never the
  URL a build resolved it to (that URL breaks when the host rebuilds). On
  load, a `migrateClassicyState` step stores `portableClassicyWallpaper`:
  a registered source, a 2.x save's inlined `data:` URI (by legacy digest)
  and an older build's path or hashed asset URL (by basename, hash
  stripped) become the filename (`<package>|<file>` for a wallpaper of
  neither the theme's package nor Platinum, or Platinum's where the theme's
  package has its own file of that name; a bare filename is never rewritten,
  so a Platinum-only host's saved bytes are unchanged). A value that matches nothing is kept: a
  `data:` or http(s) URL still renders; any other value (a relative path, an
  unknown filename) renders no image.
- On load, an active theme whose id names a built-in of its own package is
  replaced by the current preset, completed as `ClassicyDesktopChangeTheme`
  completes it, whether it was saved as a reference or whole and whatever
  data it held. Built-ins are never edited (edits fork a Custom theme), so
  data that differs is a stale preset, or an edit made in place by a build
  before custom themes (v0.83), and both give way. A reference to a preset
  the package no longer has falls back to the package's `defaults`, as a
  package switch does, with one `classicyLog` warning; a whole theme whose id
  names no built-in (a host-loaded theme) is kept. For a package not
  registered yet this happens when it registers, Platinum included (the
  store loads before Platinum registers): a reference holds the default
  theme's data under its id until then, and is saved as the reference
  meanwhile. The same registration stores by its filename the wallpaper of
  every theme of that package (active, host-loaded or custom) that a `data:`
  URI or an older build's URL saved before the wallpaper index had it; a
  theme of another package is left until its own package registers.
- Custom themes are never replaced by a preset (only their wallpaper is
  stored by filename, above). State saved before custom themes existed
  loads with `customThemes: []`.

Read helpers:
`listClassicyThemes(appearance)` (built-ins then customs),
`listClassicyPackageBuiltInThemes(pkg)` (a package's own themes: its
`defaults` first unless a preset has their id, then its `presets`),
`listClassicyPackageThemes(appearance, pkg)` (the theme menu's list for one
package: its own themes and its host-loaded `availableThemes`, once per id
with a loaded theme replacing the built-in it shares an id with, then its
custom themes), `findClassicyTheme(appearance, id, pkg?)` (ChangeTheme's
order above, `pkg` being the active package; without it, `availableThemes`
then `customThemes`), `isCustomThemeActive(appearance)`
and `classicyCustomThemeSlotId(packageId)`.

`ClassicyDesktopChangeColor` addresses one of the 28 color variables:

```ts
// Scalars: no index.
dispatch({ type: 'ClassicyDesktopChangeColor', colorKey: 'select', color: 0x3366cc })
// Palettes: index 0–6 maps to --color-system-01 … -07 / --color-theme-01 … -07.
dispatch({ type: 'ClassicyDesktopChangeColor', colorKey: 'theme', index: 2, color: 0x9999ff })
// A package color (3.5): one the active package declares in `colorFamilies`.
dispatch({ type: 'ClassicyDesktopChangeColor', family: 'grayRamp', key: 'step2', color: 0x222222 })
```

| `colorKey` | CSS variable |
|---|---|
| `black`, `white`, `alert`, `error`, `outline`, `select`, `highlight` | `--color-<key>` |
| `system` / `theme` + `index` 0–6 | `--color-system-0N` / `--color-theme-0N` |
| `windowBorder`, `windowBorderOutset`, `windowBorderInset`, `windowFrame`, `windowTitle`, `windowDocument` | `--color-window-border`, `-border-outset`, `-border-inset`, `-frame`, `-title`, `-document` |
| `desktopBackground` | `--desktop-background-color` |

`color` must be an integer 0x000000–0xFFFFFF; `index` is required for the
palettes and must be absent otherwise. Invalid payloads are ignored
(`hasThemeColorChange`). `CLASSICY_THEME_COLOR_TARGETS` lists all 28 targets
with their CSS variable, label and group; `getThemeColor(theme, target)` /
`setThemeColor(theme, target, color)` read and write one. The Appearance
Manager's Colors tab (`useColorsTab`) is built from that table. Like every
`ClassicyDesktop*` action, these are unreachable to untrusted (HyperCard)
dispatches.

`ClassicyDesktopChangeMetric` does the same for the 20 layout metrics, with
identical fork-on-first-edit semantics:

```ts
dispatch({ type: 'ClassicyDesktopChangeMetric', metricKey: 'buttonGap', value: 16 })
```

`metricKey` is one of `CLASSICY_THEME_METRIC_KEYS` — `windowBorderSize`,
`windowControlSize`, `windowPaddingSize`, `windowScrollbarSize`,
`windowTitleBarHeight`, `windowUtilityTitleBarHeight`, `controlHeight`,
`controlLabelGap`, `controlStaticTextHeight`, `buttonMinWidth`,
`buttonTextPadding`, `buttonGap`, `groupBoxMarginSide`, `groupBoxMarginTop`,
`groupBoxMarginBottom`, `groupBoxTitlePad`, `groupBoxGap`, `layoutItemGap`,
`layoutGroupGap`, `layoutDialogEdge` — the camelCase spelling of
`measurements.<family>.<key>`. `value` is whole pixels within the target's
`min`–`max` (0 or 1 to 512; the sizes a zero would collapse have `min` 1).
Invalid payloads are ignored (`hasThemeMetricChange`).
`CLASSICY_THEME_METRIC_TARGETS` (`ClassicyThemeMetricTargets.ts`) lists every
target with its CSS variable, label, group and bounds; `getThemeMetric` /
`setThemeMetric` read and write one. Derived variables (frames, bevels, the
edit-field height, …) have no target — change the input they derive from.

`ClassicyDesktopChangeMetric` also takes a **family form** for an Appearance
Package's knobs (`ClassicyAppearancePackage.knobs`):

```ts
dispatch({ type: 'ClassicyDesktopChangeMetric', family: 'controlStrip', key: 'cellHeight', value: 30 })
```

`family` and `key` are lowercase-first camelCase names (`CLASSICY_MEASUREMENT_NAME`;
never `constructor`/`prototype`, never one of the five core groups — those use
`metricKey`), and the variable they make must not be one `getThemeVars` sets
itself (`isReservedClassicyThemeVar`; see "Reserved names" under "CSS custom
properties"): `menu.minWidth` would make the derivation `--menu-min-width`,
which the walker skips, so the edit could never take effect, and a family
`classicy` would make a reserved `--classicy-*` name. The knob must be declared by the **active** package, resolved
as `resolveClassicyAppearancePackage` resolves it (the registered package for
`Appearance.packageId`, else the registered default package; see "The active
package" below). `value` must be within the knob's bounds,
`getThemeMetricFamilyBounds(knob, key)`: its declared `min`–`max` intersected
with 0–512 (8–72 when `key` names a font size,
`isClassicyFontSizeMeasurementKey`), or `undefined` when the two do not
meet — such a knob is not editable
at all (the reducer refuses every value; the Options tab leaves it out). The
Options tab also leaves out a knob whose family or key fails
`isThemeMetricFamilyTarget`, which the reducer refuses too, and logs one
`ClassicyAppearance` warning per package naming every knob it left out. A
declared knob the theme does not carry yet is created; a family the theme
carries as something other than an object is left alone. Undeclared knobs,
out-of-range values and unwritable families are refused with a
`ClassicyDesktopManager` warning; none forks. Helpers:
`isThemeMetricFamilyTarget`, `isValidThemeMetricFamily`,
`getThemeMetricFamily` (NaN when absent), `setThemeMetricFamily`,
`getThemeMetricFamilyKnob`, `getThemeMetricFamilyBounds`
(`ClassicyThemeMetricTargets.ts`); predicate `hasThemeMetricFamilyChange`.

`ClassicyDesktopChangeAppearanceOption { path, value }` sets one theme value by
dotted path, with the same fork-on-first-edit semantics:

```ts
dispatch({ type: 'ClassicyDesktopChangeAppearanceOption', path: 'sound.pack', value: 'platinum' })
```

`path` is 2–4 segments matching `CLASSICY_APPEARANCE_OPTION_SEGMENT`
(`/^[A-Za-z][A-Za-z0-9]*$/`), never `__proto__`/`constructor`/`prototype`, and
never rooted at `id`, `name`, `package` or `measurements` (metrics go through
`ClassicyDesktopChangeMetric`). It must name an existing field the theme
schema declares — no key is ever created — and `value` is validated against
that field's own `ClassicyThemeSchema` sub-schema only (an unrelated invalid
field never blocks the write). The field may be a scalar (`desktop.iconSize`)
or an object or tuple (`color.window`, `sound.disabled`), which is replaced
whole by the re-validated value (zod strips unknown keys). Refusals (`path` |
`missing` | `schema`) log a `ClassicyDesktopManager` warning and do not fork.
`sound.pack` is also refused, with the same warning, when the pack belongs to
a package other than the active one (a pack's `packageId`; shared packs have
none), the packs the Sound tab offers. Helpers in
`ClassicyAppearanceOptions.ts`: `parseClassicyAppearanceOptionPath`,
`getClassicyAppearanceOption`, `applyClassicyAppearanceOption`. Like every
`ClassicyDesktop*` action, both are unreachable to untrusted (HyperCard)
dispatches.

`getAllThemes()` lists the registered packages' built-in themes (each
package's `defaults` and `presets`, in registration order), and
`getTheme(id, overrides?)` returns the one with that id (the first one for
an unknown id), a deep-merged clone when given `overrides`; with no package
registered both serve the core's own `CLASSICY_CORE_DEFAULT_THEME` (no
wallpaper, the core floor's measurements). `getThemeVars(theme,
drawnPackageId?)` returns the CSS custom-property map (`drawnPackageId`, the
package drawing the theme, completes its knobs from that package's defaults;
§8, "A theme drawn under another package"). Platinum's SCSS is importable via
`@classicy/appearance-platinum/scss/*` (`mixins`, `scrollbars`, `assets`; the
`platinum-*` mixins), the state vocabulary via `@classicy/classicy/scss/vocabulary`
(§4.0.1), and the layout helpers and package wrapper via
`@classicy/classicy/scss/layout` and `@classicy/classicy/scss/package`.

Theme-authoring helpers: `hexToInt` / `intToHex` convert between hex strings
and the integer colors themes use. Wallpapers go through the asset registry
(§5): `resolveClassicyWallpaper(value)` maps a `desktop.backgroundImage` (a
wallpaper's filename, as themes hold it) to its URL and
`classicyWallpaperFilename(value)` is its inverse; Platinum's 47 wallpapers are
registered by `packages/appearance/platinum/src/assets/platinumWallpapers.ts`.
