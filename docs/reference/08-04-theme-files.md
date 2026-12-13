[Reference index](../AGENT-REFERENCE.md) · §8, "Theme files (save / load)"

### Theme files (save / load)

The Appearance Manager's Themes tab has **Save Theme…** (downloads the
*active* theme, built-in or custom) and **Load Theme…** (picks a `.json`
file, imports it, selects it; and, while the active package has a theme
file importer, a file of another system's format, below). A load error shows a stop alert with the
reason; a theme for a package that is not installed is refused this way
before anything is dispatched. A theme for another *installed* package
switches to that package first (`ClassicyDesktopChangeAppearancePackage`),
then imports, so the active theme and the active look agree. That switch is
the panel's: a programmatic `ClassicyDesktopImportTheme` leaves `packageId`
alone. Helpers live in `ClassicyThemeFile.ts`; the schema in
`ClassicyThemeSchema.ts`.

**Another system's theme files.** A package may read another system's theme
files (`ClassicyAppearancePackage.themeFileImporter`,
`ClassicyAppearanceThemeFileImporter`: `{ extensions, read(text, fileName)
}`, `extensions` lower case with the dot). While it is the active package,
Load Theme…'s picker accepts those extensions beside JSON
(`classicyThemeFileAccept(importer)`, `"application/json,.json,.theme"`), a
file whose name ends in one (case aside, `isClassicyForeignThemeFile`) is
read as text and handed to `read`, and the theme it returns is validated as
a Classicy theme file's theme (`parseClassicyForeignThemeFile`, through
`readClassicyTheme`: unknown keys stripped, every string held to its CSS
role, its package installed) before `ClassicyDesktopImportTheme` adds it as
a custom theme; a refusal (`{ ok: false, error }`), a throw or a file over
the size limit shows in the panel's alert. A package without an importer
(Platinum, System 7) leaves the picker at JSON and reads every file as one.
Windows 98's reads Windows `.theme` files (the Windows 98 section).

File format — a versioned envelope, saved as `<theme-name>.classicy-theme.json`:

```json
{ "format": "classicy-theme", "version": 4, "theme": { "id": "azul", "name": "Azul", "color": {…}, … } }
```

- The version is the **theme format** (`CLASSICY_THEME_FILE_VERSION`, 4:
  every package draws the Highlight Color (2), Platinum's default UI
  size is 12 (3), and Platinum's desktop icons are 32 px with 10 px names
  (4)). A version 1 file still loads, its theme read in
  format 2: a Platinum theme whose Highlight is exactly 0xAAAAAA, the value
  every Platinum preset held while Platinum drew no Highlight, takes its
  accent's highlight, `color.theme[1]` (the value the presets now hold), so
  its selection keeps the look it had. A version 2 or later file keeps its
  Highlight, 0xAAAAAA (the Aluminum crayon) included. A version 1 or 2
  file's Platinum theme at the old default UI size, 14, reads as the new
  default, 12 (the owner's ruling of 2026-11-25: the chrome text is the UI
  size itself, Charcoal 12 by default; every release through 3.10.0 drew it
  at the UI size too, but defaulted to 14, which every preset held, so a
  Custom theme forked from one holds 14 unchosen), and keeps any other UI
  size, the user's choice in the Fonts tab, which every release drew whole
  (`withClassicyFormat3UiSize`); a desktop state saved in format 1 or 2 is
  read the same way once, its `themeFormat` then current. A version 3 or
  later file keeps its UI size, 14 included. A version 1 to 3 file's
  Platinum theme at the old default desktop icon size, 48, reads as the new
  default, 32, and at the old default icon font size, 12, as 10 (Mac OS
  8.5's desktop: 32 x 32 icons named in Geneva 10, each read on its own, any
  other size kept; `withClassicyFormat4DesktopIcons`), as does a desktop
  state saved in format 1 to 3. A version 4 file keeps both. A build before
  version 4 refuses a version 4 file as made by a newer Classicy.
- Loading also accepts a **bare theme object** (no envelope), e.g. an entry
  copied from the `presets` of `packages/appearance/platinum/src/platinum.json`;
  it carries no version and is read as the current format. A `format` other than `"classicy-theme"`, a
  missing version, or a version other than `1`, `2` or `3` is rejected (a higher version
  reports "saved by a newer version of Classicy").
- `theme.package` names the theme's Appearance Package (`"platinum"` when
  absent, so older files load as Platinum). Loading refuses a theme whose
  package is not registered with `This theme needs the "<id>" appearance
  package, which is not installed.` The default package
  (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, `"platinum"`) gets no exception:
  it counts as installed only once it registers.
- `desktop.backgroundImage` is written as the registered wallpaper's
  **filename** (`"azul_dark.png"`) — the URL a build resolves it to (dev path,
  inlined `data:` URI) is build-specific — or, for another package's than the
  theme's, as **`<package>|<file>`** (`"platinum|azul_dark.png"` in a theme of
  another package; `classicyWallpaperReferenceFor`), and kept so on load, as
  every theme holds it (`getThemeVars` resolves it). On import a bare
  filename the theme's package does not register is pinned to the first of
  Platinum, the importing host's active package, then every other package in
  registration order that registers it (so with two other packages sharing
  the filename, the pick depends on the importing host), and renders; one no
  package registers is refused (`This theme has invalid
  settings: desktop.backgroundImage: must be a registered wallpaper …`). A plain http(s) URL is
  kept; anything else (custom `data:`/`blob:` URL, relative path) is written
  as `""` (no image).

`ClassicyThemeSchema` (zod) mirrors `ClassicyTheme` (checked both ways at
compile time). Unknown keys are **stripped**, not rejected (a newer file with
an extra optional field still loads; nothing undeclared reaches the store),
except in `measurements`, where an unknown family is an Appearance Package's
and is kept. Types are strict:

| Field | Rule |
|---|---|
| colors (incl. `desktop.backgroundColor`) | integer `0x000000`–`0xFFFFFF` |
| `color.system` / `color.theme` | exactly 7 colors |
| `name` | 1–64 chars after trimming |
| typography sizes, `desktop.iconFontSize` | 8–72 (`CLASSICY_THEME_FONT_SIZE_MIN`–`MAX`) |
| `desktop.iconSize` | positive, ≤ 512 |
| `package` | ≤ 64 chars; defaults to `"platinum"` |
| `measurements.<family>.*` (core and package families) | ≥ 0, ≤ 512 |
| a package measurement whose key is `fontSize` or ends in `FontSize` (`hyperCard.fontSize`, `appleGuide.bodyFontSize`) | 8–72, like the typography sizes |
| package family and key names (`measurements.controlStrip.cellHeight`) | lowercase-first camelCase (`CLASSICY_MEASUREMENT_NAME`, `/^[a-z][A-Za-z0-9]*$/`) |
| font stacks | letters, digits, spaces, `"` `'` `,` `.` `_` `-` only |
| `backgroundRepeat`, string `backgroundPosition`/`backgroundSize` | CSS keyword chars (`A-Za-z0-9 % . -`) |
| `desktop.backgroundImage` | `""`, a registered wallpaper (filename, `<package>\|<file>` or its registered source), or an absolute http(s) URL with no whitespace, quotes, `()`, `\`, `;`, `<>`, `{}` — it lands in the double-quoted `url("…")` that `getThemeVars` writes, and none of those characters may break out of it (`isSafeClassicyThemeBackgroundImage`) |
| `sound.pack` | a registered sound pack id (e.g. `"platinum"`); see §10 |

```ts
import {
    exportClassicyTheme,      // (theme) => JSON string (envelope, portable wallpaper)
    compactClassicyThemeFile, // (theme) => the same file as compact JSON (what a theme link carries)
    downloadClassicyTheme,    // (theme) => { ok: true } | { ok: false, error } — round-trip checked first
    parseClassicyThemeFile,   // (text, source = "file" | "link") => { ok: true, theme } | { ok: false, error }; source names it in errors
    CLASSICY_THEME_FILE_MAX_LENGTH, // 256 * 1024: longer text is refused unread
    readClassicyTheme,        // (unknown) => same result; validate + make loadable (no envelope)
    readClassicyLoadedThemes, // (unknown[]) => { themes, dropped: { index, id, issue }[] }; ClassicyDesktopLoadThemes' check
    classicyThemeFileName,    // ({ name }) => "french-blue.classicy-theme.json"
    assignImportedClassicyThemeIdentity, // (theme, existingThemes, reservedIds?) => theme with unique id/name
} from '@classicy/classicy'

const result = parseClassicyThemeFile(await file.text())
if (result.ok) dispatch({ type: 'ClassicyDesktopImportTheme', theme: result.theme })
else showError(result.error)  // e.g. "This theme has invalid settings: color.system: …"
```

`ClassicyDesktopImportTheme { theme }` — the payload is untrusted:
`hasImportableTheme` validates it against the schema (invalid → ignored),
then the reducer refuses a theme for an uninstalled package (above) with a
`ClassicyAppearance` warning and `Desktop.errorDialog`
`{ title: "Appearance", message }`, else strips undeclared keys, holds a registered wallpaper by its filename or as `<package>|<file>` (pinned as above), assigns a
fresh identity, **appends** it to `customThemes` and activates a copy (the
same copy-on-activate as `ChangeTheme`; the sound manager reloads itself when
the active theme's `sound.pack` changes).
Identity rules (`assignImportedClassicyThemeIdentity`):

- The file's `id` is ignored. The id is `custom-<slug of the name>`
  (`custom-theme` if the slug is empty), with `-2`, `-3`, … on collision with
  any built-in, custom or active-package theme id (its defaults and presets) — and never a Custom fork
  slot the next edit on a built-in would overwrite: `"custom"`, the theme's
  own package's slot, or any id in `reservedIds` (ImportTheme passes every
  registered package's `classicyCustomThemeSlotId`). So an import can never
  overwrite an existing theme or hide behind a preset ChangeTheme finds
  first, and re-importing the same file adds a second entry.
- The name is kept unless a theme already has it (case-insensitive, the
  active package's presets included); then it is named as the Mac OS 8.1
  Finder names a duplicate (Mac OS 9 Help, "Duplicating items in the
  Finder": "with the word 'copy' at the end"; the numbering observed in
  8.1 on Infinite Mac in the story's re-review): `" copy"` on the name,
  then `" copy 1"`, `" copy 2"`, … while that is taken too (`"Azul"` →
  `"Azul copy"` → `"Azul copy 1"`). A copy of a copy continues the
  numbering: a name ending in `" copy"` or `" copy <n>"` (any case) loses
  that suffix first, so with `"zed"` and `"zed copy"` to `"zed copy 3"`
  taken, `"zed copy 1"` imports as `"zed copy 4"` and `"zed copy"` then as
  `"zed copy 5"` (the Finder's own results), never `"… copy copy"`. Any
  other number the name ends with is part of the name and never counted up
  (`"System 7"` → `"System 7 copy"`). The name, never the suffix, is
  shortened to keep within 64 characters.

An imported theme is a custom theme, so edits modify it in place (no fork).
Like every `ClassicyDesktop*` action it is unreachable to untrusted
(HyperCard) dispatches.

Themes a host hands to `ClassicyDesktopLoadThemes` pass the same schema,
one entry at a time (`readClassicyLoadedThemes`): each is completed from its
package's metric defaults, parsed, and a registered wallpaper held by its filename. An
entry that fails is dropped with a `ClassicyDesktopManager` warning naming
its id (or index) and first issue, and the rest load; a list with no valid
entry leaves `availableThemes` unchanged (an empty list still empties it).
Unlike an import, a theme for an unregistered package is kept, since a host
may load its themes before registering the package. A dropped theme is not
in the list, so `ClassicyDesktopChangeTheme` can never activate it.
