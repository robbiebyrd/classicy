[Reference index](../AGENT-REFERENCE.md) · §8, "Appearance Packages"

### Appearance Packages

An **Appearance Package** is a complete look the desktop switches to as a
unit: its CSS, its default theme and presets, its arrangement, and the assets,
sound packs and hooks that go with it. Classicy ships three, each its own npm
package, which the core neither imports nor exports: Platinum,
`@classicy/appearance-platinum` (`packages/appearance/platinum/` in the
repository), System 7, `@classicy/appearance-system7`
(`packages/appearance/system7/`; "System 7", below), and Windows 98,
`@classicy/appearance-windows98` (`packages/appearance/windows98/`; "Windows
98", below). A host imports any of them at its entry
(`import '@classicy/appearance-platinum'`), and the desktop
draws only the stop screen until some package registers. Themes are presets of a
package, and every theme names its package in `theme.package`.

```ts
import { registerClassicyAppearancePackage, classicyKnobsToSchema, getTheme } from '@classicy/classicy'
import irixCss from './irix.scss?inline'   // one @layer classicy.package block (below)

registerClassicyAppearancePackage({
    id: 'irix',                       // kebab-case
    name: 'IRIX',
    css: irixCss,
    defaults: { ...getTheme('default'), id: 'irix', name: 'IRIX', package: 'irix' },
    presets: [/* more ClassicyTheme objects, package: 'irix' */],
    knobs: { controlStrip: { cellHeight: { label: 'Cell height', min: 16, max: 40, default: 22 } } },
    options: classicyKnobsToSchema({ /* the same knobs */ }),
    layout: {
        window: { growBoxCorner: 'bottom-right' },
        menuBar: { placement: 'screen' },
        desktop: { iconGridOrigin: 'top-right' },
    },
    sounds: [/* ClassicySoundPack objects, registered with registerClassicySoundPack */],
})
```

`ClassicyAppearancePackage` fields:

| Field | Meaning |
|---|---|
| `id`, `name` | Kebab-case id (`"platinum"`); display name, 1–64 chars |
| `icon` | Optional asset source (§5) shown beside the package's name in the Appearance Manager's Themes tab; a package without one shows the generic package glyph (the icon tree's `system.extension`). Platinum's is `platinum.webp` in its art |
| `css` | The compiled stylesheet: exactly one `@layer classicy.package { … }` block, every rule scoped under `.classicyDesktop[data-classicy-appearance="<id>"]` |
| `defaults` | The theme a switch to the package activates; `defaults.package` must be the package's `id` |
| `presets` | Built-in themes offered with the package (Platinum's 21) |
| `foreignThemeDefaults` | Optional id of the built-in (`defaults` or a preset) whose measurements complete another package's theme while this package draws it; absent, `defaults`. System 7 names `system7-color` (§8, "A theme drawn under another package") |
| `knobs` / `options` | Tunable measurement families (`family → key → { label, min, max, default }`, values under `theme.measurements.<family>`, emitted as `--<family>-<key>`), and the zod schema `classicyKnobsToSchema(knobs)` builds from them |
| `colorLabels` | Optional: the Colors tab's labels for the core's colors in the package's own words, `Partial<Record<cssVar, string>>` keyed by each `CLASSICY_THEME_COLOR_TARGETS` entry's `cssVar` (another key, or an empty label, is refused); a color without one keeps the core's label (`useColorsTab`'s `colorLabels`, the active theme's package's). Platinum and System 7 declare none; Windows 98 names nine (the audit's 1.2) |
| `layout` | `{ window.growBoxCorner, window.centering?, window.dragFeedback?, window.resizeOffset?, window.finderAlerts?, window.alertPosition?, menuBar.placement, menuBar.idleTimeoutMs?, desktop.iconGridOrigin, menu?, keyboard?, finder?, files?, scrollBar?, patternOrigin?, slider?, fileDialog?, fileBrowser?, fileList?, tree?, balloonHelp?, selection?, contextMenu?, mouse?, input?, dialog?, icon? }`; read with `useClassicyAppearanceLayout()` / `getClassicyAppearanceLayout(packageId?)`, as CSS variables with `classicyLayoutVars(layout)`. See "Layout declarations" below |
| `assets`, `sounds` | Descriptive: register the package's art with the asset registries under its id (§5) and its sound packs with `registerClassicySoundPack` (§10) |
| `helpMenu` | `{ aboutTitle? }`: the standard Help menu's first item (Platinum "About Help", HIGOS8 Figure 4-2; System 7 "About Balloon Help…", HIGOS7 Figure 4-88; absent, "About Balloon Help…") |
| `apps` | `Record<appId, { name?, icon?, description? }>` (`ClassicyAppIdentityOverride`): display overrides per app; read with `useClassicyAppIdentity` / `resolveClassicyAppIdentity`. See "App display overrides" below |
| `fileTypeNames` | `Partial<Record<ClassicyFileSystemEntryFileType, string>>`: the package's names for the file types (WIG Ch.10 "The Application Identifier Key", pp.197-198: title case, at most 40 characters; every word must begin with a character that is no lower-case letter, a display name's character rules apply, a key must be a type and none may be `__proto__`, `constructor` or `prototype`), shown in a list view's Kind column (`ClassicyFileBrowser`) and a property sheet's Type (`ClassicyFilePropertiesWindow`) in place of the core's ("Text file", "Directory", "Pdf"); a type it names not keeps the core's. Display only. Stored as a frozen copy, as `apps` is. Read with `fileTypeDisplayName(type, packageId?)` (`File/ClassicyFileBrowserUtils.ts`; the active package's without an id), `getClassicyFileTypeNames(packageId?)` (store-free, `src/Appearance/ClassicyFileTypeNames.ts`) or, live in components, `useClassicyFileTypeDisplayName()` / `useClassicyFileTypeNames()`. Windows 98 names directory "File Folder", drive "Local Disk", text_file "Text Document", video "Video Clip", app_shortcut "Application", shortcut "Internet Shortcut", file_shortcut "Shortcut", stack "HyperCard Stack" and pdf "PDF Document" (`windows98FileTypeNames.ts`); Platinum and System 7 declare none. The core's "Pdf" stays under the Mac packages: changing a core default would change their Kind column and needs its own HIGOS8 check (the audit's 10.2) |
| `desktopIcons` | `{ trash?: { name?, description? }, startupDisk?: { name?, icon?, description? }, drive?: { description? } }` (`ClassicyDesktopIconOverrides`): display overrides for the desktop's own icons, the Trash (whose name every surface takes, 1.15), the startup disk and the other drives' balloon copy; read with `useClassicyDesktopIconIdentity` / `resolveClassicyDesktopIconIdentity`. See "Desktop icon overrides" below |
| `startupDiskName` | `{ default: string, labeled?: string }` (`ClassicyStartupDiskNameDeclaration`): the startup disk's name while the user has given it none (Platinum and System 7 "Macintosh HD", Windows 98 "(C:)"), and how a name the user gave it is shown, `{name}` standing for it once (Windows 98 `"{name} (C:)"`; absent, the name as typed). Display only; absent, the core's "Macintosh HD". See "The startup disk's name" below |
| `pathDisplay` | `{ separator?: string, root?: "name" \| "driveLetter" }` (`ClassicyPathDisplayDeclaration`, `ClassicyPathDisplaySchema`: a separator of 1-4 characters with no letter, digit or space): how a path is written where it is shown as text. Windows 98 `{ separator: "\\", root: "driveLetter" }` (`WINDOWS98_PATH_DISPLAY`): `C:\Documents\Report.txt`. Absent (Platinum, System 7), `:` and the drive's shown name. Display only. See "Shown paths" below |
| `hooks` | `{ decorate?, on? }`: what the package adds to each component's root, and its handlers per component and event; components call them through `useClassicyAppearance` ("Package hooks", below) |

**Registering.** `registerClassicyAppearancePackage(pkg)` runs at module
scope. It validates the package against `ClassicyAppearancePackageSchema`
(everything but `css`, `options` and `hooks`); an invalid package is logged
as a `ClassicyAppearance` error and not registered. A valid one has its CSS
written to `<style id="classicy-appearance-<id>">` (§1, "Cascade layers") and
is stored; re-registering an id replaces the package and its stylesheet in
place. `unregisterClassicyAppearancePackage(id)` removes a package and its
stylesheet (it returns whether one was removed); a store whose
`packageId` still names it resolves as for any unregistered id until it
switches. The default package, `"platinum"`, is refused (a `ClassicyAppearance`
warning, and `false`), since every unregistered id resolves to it while it is
registered; replace it by re-registering its id. Read the registry with `getClassicyAppearancePackage(id)`,
`listClassicyAppearancePackages()` (registration order),
`subscribeClassicyAppearancePackages(listener)`, or the hook
`useClassicyAppearancePackages()`.

**Writing the CSS.** Wrap the rules in the vocabulary's package mixin, which
adds the layer and the scope; Platinum's mixins are there to reuse:

```scss
@use "@classicy/classicy/scss/package";
@use "@classicy/appearance-platinum/scss/mixins";

@include package.classicy-package("irix") {
  .classicyButton { @include mixins.platinum-window-depressable; }
}
```

Compile it to a string (`?inline` in Vite) and pass it as `css`; Classicy
never wraps it.

**What the base sheets already carry.** Structure is in `classicy.base`, so a
package draws only the look and never re-declares a component's geometry. In
particular (Part B ruling R10, story 0088-sz9):

- the window control boxes (`.classicyWindowCloseBox`, `…ZoomBox`,
  `…CollapseBox`) are `--window-control-size` square
  (`--window-utility-control-box-size` for a windoid's close and collapse
  boxes), with two layers to paint in: `::before` fills the box, and
  `::after`, in flow after it, is pulled back up over it from the box's
  outer border edge. Platinum paints its dither on `::before` and its glyph
  art on `::after`; set `background-*` on them, not their size;
- a utility window whose title bar runs down its left side
  (`classicyWindowUtilitySide` on its root, written only under a layout with
  `window.sideTitleBar`, §4.1) has its bar laid out as a column, the
  contents beside it, and keeps its height when collapsed. A package that
  sets the key draws the bar on that class. A rule of its own that gives
  every utility window's bar, contents or collapsed window a height beats
  the base sheet there, so the package sets those heights back to `auto`
  on the class, as Platinum does;
- a menu divider (`.classicySeparatorHorizontal` in any menu) stretches
  across the menu and is pulled out over the menu's padding to its full
  inner width; a package sets only its border colors.

Platinum's `platinum-window-control-box`, `platinum-window-control-box-depressable`
and `platinum-menu-divider` mixins therefore carry no sizes: included on an
element of your own, they draw the look, and the element's size is yours to
set.

**Scroll arrow layouts.** A package lists the arrow layouts it draws in
`scrollBar.arrows` (§8, "Layout declarations"), and its stylesheet draws each
from two classes the core writes on the desktop's root:

| Class | On the root while | What the package draws |
|---|---|---|
| `classicyDesktopSplitArrows` | the person's choice (`classicyScrollArrowsChoice`) is `single`, which is `smartScrolling` `false` | one arrow at each end. The base sheet orders the arrows so; a package that groups them puts its start arrow back at the start (`order: 10`), with the divider an arrow has there |
| `classicyDesktopDoubleArrows` | the layout drawn is `double`, so only under a package that lists it | a pair at each end: the look of the two twins, `scroll-arrow-end-twin` (ordered 12) and `scroll-arrow-start-twin` (28), and, in a package that groups the arrows, its start arrow back at `order: 10` |

With neither class the package draws its own arrangement: both arrows at one
end under Platinum, one at each end under a package that leaves the base
sheet's order alone.

The two classes do not follow the same thing. `classicyDesktopDoubleArrows`
follows the layout drawn; `classicyDesktopSplitArrows` follows the person's
choice and is written under every package, whatever it lists. A
stored choice the package does not list gives the first layout of its list,
and for `double` neither class is there then. So a package that draws
`together` with no class lists `together` first, or the Themes tab would name
a layout that is not on the screen. In the same way, a package that does not
list `single` draws nothing different under `classicyDesktopSplitArrows`; one
that lists `double` first may have both classes at once, and its rules for
`double` must win.

**Glyphs and colors a package supplies.** Some text glyphs are look, so the
components render an empty span and the package draws the glyph as `::before`
content: the menu check and mixed dash (`.classicyMenuItemCheck.checked`,
`.mixed`; an option item's gutter, `mark: "bullet"`, carries
`classicyMenuItemBullet` beside it, where Windows 98 draws its round bullet
and Platinum and System 7 their check), the Notification Manager's ◆ (`.classicyMenuItemCheck.classicyMenuItemDiamond`, §4.11), the pop-up and combo-box check
(`.classicyPopUpMenuCheck.checked`),
the bevel button arrows (`.classicyBevelButtonArrowHorizontal`,
`.classicyBevelButtonArrowVertical`), the placard arrow
(`.classicyPlacardArrow`) and the file input's remove cross
(`.classicyFileInputRemoveGlyph`); the HyperCard tools palette's armed entry
(`role="button"`, `aria-pressed`, `.selected`; a toggle: pressing the armed
entry again disarms it; Windows 98 draws no ✓ but latches the entry, the
ButtonHilight / ButtonFace checker in the pressed rings) gets its " ✓" as `::after`
content on the aria-hidden `.classicyHyperCardPaletteEntryMark` after its
label. Platinum draws its checks and the ◆ as Charcoal 12's own bitmaps,
pixel art in `currentColor` (`_marks.scss`, the grid knob
`menu.markPixel`; from Mac OS 8.1 captures, story 0225-ci7: the bundled
Charcoal has neither glyph, so a font glyph fell back to whatever font the
browser found), on the title's baseline at the mark column's left edge
(a 9 × 8 check, a 7 × 7 diamond, the palette's check after a space). The
checkbox is HIGOS8 Figure 2-8 (p.28) pixel for pixel, as Mac OS 8.1
draws it at the default metrics (`_Checkbox.scss`, `_marks.scss`): the box
(a black frame; inside it a white top and left edge and a #888888 right and
bottom edge, the two corners where they meet in the #DDDDDD face; no shadow
outside; pressed, a #777777 face between #555555 and #999999 edges; dimmed,
a #888888 frame around the face alone), its bevel bands a
`window.borderSize` wide and running from the box's edges, so it follows
the editable `window.controlSize` and `window.borderSize` as the inset
shadows it replaced did, and its marks, fixed art on their own grid knob
`checkbox.pixel`, the Appearance Manager's own shaded bitmaps, not a font's:
the check (drawn from the box's inner corner over a 13 × 9 area that
reaches two pixels past the box's right side), the mixed dash and the X
(`mark="x"`), each at rest, pressed and dimmed as the figure draws them
(the figure prints its dimmed X only at another size; the dimmed X follows
its rule for the check and the dash, the black pixels alone in #888888).
The grays are the gray ramp, each with its core fallback. A click shows
no focus ring, as Mac OS 8 gives a checkbox no keyboard focus (HIGOS8
p.66); the browser's keyboard focus (`:focus-visible`) draws the theme's
outline two grid pixels out, clear of the check. The Mac OS 8.1 captures are
committed in `packages/appearance/platinum/resources/screenshots/mac-os-8.1/` (never
published): `platinum-81-appmenu-notification.png`,
`platinum-81-finder-view-menu.png`, `platinum-81-popup-font.png` and
`platinum-81-finder-preferences.png` (the checkbox). It
uses the font's – ▸ ▾ ✕ and
writes them as escapes with `string.unquote('"\\2013"')`, because Sass
decodes a quoted escape and prepends `@charset`; that keeps the Sass output
ASCII. The shipped files stay ASCII because the library build sets
`esbuild: { charset: "ascii" }` (Vite's CSS minifier would otherwise write
the glyphs raw), and verify:dist (invariant 9) fails the build if any
`dist/*.css` holds a non-ASCII byte without opening with
`@charset "UTF-8";`. A host that links `classicy-<id>.css` from a page that
is not UTF-8 therefore still draws the glyphs. A package also declares, on
its root, the Color Picker's crayon tints
(`--classicy-color-picker-crayon-{outline,facet-light,facet-dark,strip-dark,strip-light,gloss,band,line-1,line-2,end-outline}`)
and the color wheel's `--classicy-color-picker-crosshair` (white when unset);
a package that declares none leaves the crayons unshaded (each tint falls
back to `transparent`).

**Small scroll bars.** Under a layout with `scrollBar.small: true` (§8,
"Layout declarations") the core marks what has small bars, and the package
gives them their size. Without the key none of these classes is written:

| Class | On the root of |
|---|---|
| `classicyWindowSmallScrollBars` | a `ClassicyWindow` with small bars: `scrollBarSize="small"`, or a utility window that sets no `scrollBarSize` |
| `classicyWindowFullScrollBars` | a utility window with `scrollBarSize="normal"`; it keeps the theme's normal bars, so a package has nothing to set on it |
| `classicyScrollAreaSmall` | a `ClassicyScrollArea` with small bars: `smallBars`, or one inside a small window or a small area |

On the two small classes a package sets `--window-scrollbar-size`, the bar's
thickness, and `--window-scrollbar-arrow-size`, the unit an arrow glyph may
be drawn from (a theme emits a quarter of the thickness). Rules that read the
two variables then draw the small bar, and the core's grow box takes the
window's thickness. Write the rule for both classes: a small area may be in a
normal window. Platinum's rule, which also gives the small thumb a grip of
its own:

```scss
.classicyWindow.classicyWindowSmallScrollBars,
.classicyScrollArea.classicyScrollAreaSmall {
  --window-scrollbar-size: var(--scrollbar-small-size);
  --window-scrollbar-arrow-size: calc(var(--scrollbar-small-size) / 4);
  --scrollbar-thumb-grip-width: var(--scrollbar-small-thumb-grip-width);
  --scrollbar-thumb-grip-height: var(--scrollbar-small-thumb-grip-height);
}
```

**The active package.** `System.Manager.Appearance.packageId` (persisted,
default `CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, `"platinum"`; state saved
before packages existed loads as Platinum) names it. It resolves to that
package when registered, else the default package (Platinum) when
registered, else the first registered package, else
`CLASSICY_FALLBACK_APPEARANCE_PACKAGE` (the core default theme and the
default layout with no CSS or hooks, used only while no package is
registered at all, for lone components: `ClassicyDesktop` then draws
`ClassicyNoAppearancePackage` instead, below). When the stored id is not
registered, the desktop logs one `ClassicyAppearance` warning per id per
page naming the package it draws instead, except for the default package's
id: the default state seeds it, so a host that registers only its own
package is not warned. Components read it with `useActiveClassicyAppearancePackage()`;
reducers, effects and other non-hook code with
`resolveClassicyAppearancePackage(packageId?)` (the store's id at call time
when omitted). Code that must not import the store (the desktop reducer)
uses the store-free `getRegisteredClassicyAppearancePackageOrDefault(id)`
from `ClassicyAppearancePackageRegistry.ts`: the same chain without the
fallback, which `resolveClassicyAppearancePackage` adds
(`resolveClassicyAppearancePackage` is built on it). The desktop reducer reads
the active package through it for the family form's knobs, ChangeTheme's
search and ImportTheme's reserved ids, so the reducer and the Appearance
Manager agree on the active package; `theme.package` is provenance only (which
package's Custom slot a fork lands in, which themes a package lists). The desktop root carries the **resolved** id as
`data-classicy-appearance`, so CSS and JS agree while a persisted id's package
has not registered yet; the attribute follows when it does.

**No package, no desktop.** While no package is registered, `ClassicyDesktop`
renders `ClassicyNoAppearancePackage` in place of the desktop and stops: no
`#classicyDesktop`, menu bar, icons, windows or Control Strip, and none of its
children are mounted. The screen says "No Appearance Package is loaded",
that Classicy needs one to draw its desktop, and shows
`import "@classicy/appearance-platinum";` as the import to add at the app's
entry. It is not the Sad Mac, since nothing crashed. The first time it mounts
it logs one `classicyLog("error", "Appearance", …)` per page. Its base styles
read only the core default theme's variables, which it sets on its own root
(no package look applies); it takes `className` and `style` (passed through
from the desktop's own). The desktop replaces it as soon as a package
registers.

**Switching.** `dispatch({ type: 'ClassicyDesktopChangeAppearancePackage',
packageId: 'irix' })` sets `packageId` and activates a copy of the package's
`defaults`, unless the active theme already belongs to it (`theme.package`).
An unregistered id, the default `"platinum"` included, is a logged no-op, and
like every `ClassicyDesktop*` action it is unreachable to untrusted (HyperCard)
dispatches.

**Another package's defaults give way to the drawn package's.** When the
active theme is its own package's defaults theme (by id: the registered
package's `defaults.id`, or, while the default package is not registered,
`CLASSICY_CORE_DEFAULT_THEME`'s, or, for another package that is not
registered, a pending saved reference flagged `defaults: true`) and the
desktop draws another package, the
store activates the drawn package's `defaults`, completed as a switch
completes them, without writing `packageId`. It checks at store creation, on
every registry change and whenever the drawn package changes through the
store (a `packageId` written by a `defaultState` seed included), in one store
write, and writes nothing when nothing changes. So a first session (the
default state seeds `packageId: "platinum"` and the core stand-in) whose only
package is another draws that package's own defaults, a knob edit forks into
`custom-<id>`, a Platinum session's saved `{ id: "default", package:
"platinum" }` reloads under another package on that package's defaults, and a
save made with only another package reloads with Platinum, once Platinum is
drawn, on Platinum's. A host that dropped a package heals too: a saved
`{ id: "foo-default", package: "foo", defaults: true }` loads, with `foo`
never registering, on the drawn package's defaults; a reference to one of its
presets, or a defaults reference saved before the flag existed, stays
pending. Never replaced: a custom theme, a preset (any other
theme of a package), or a host-loaded theme of a package not registered. The
cost: another package's defaults theme chosen explicitly lasts until the
next load or drawn-package change.

**A `defaultState` seed's theme tweaks.** A provider `defaultState` whose
`activeTheme` changes the theme's data but not its id (`{ desktop: {
iconSize: 64 } }`) is merged over the defaults of the package its
`packageId` draws (`withSeededPackageDefaults`; the current theme without
one, or when that package is not registered) and forked into that package's
Custom theme, as a first edit forks a built-in, so it is saved whole and
survives a reload (`withClassicyDefaultStateSeed`). A seed that leaves the
theme as it is creates no custom theme, and one that gives the theme an id
of its own is the host's theme, merged and saved whole as before. While the
fork is the active theme as the seed left it, it follows the drawn package
for the session: when the drawn package changes (a package registering
after mount included), the seed's `activeTheme` is merged over the drawn
package's defaults, completed as a switch completes them, and forked into
its Custom slot, replacing the old fork. A seed that names its theme's
`package` stays on that package. Any edit, `ChangeTheme` or package switch
ends this; the user's choice wins. Being a custom theme, the fork no longer
follows later changes to the package's default colors, fonts or wallpaper;
its knob values equal to the defaults are stripped on save, so knob default
changes still reach it. A seed is applied at most once per page session
(`wasDefaultStateSeedApplied`): a provider remount never seeds again.

**`theme.package`.** Every theme names its package. A theme without one is
Platinum's: persisted state is migrated on load (`migrateClassicyState`),
`ClassicyDesktopLoadThemes` fills it in, and theme files default it (below).
A theme for a package that is not registered is refused (`This theme needs
the "<id>" appearance package, which is not installed.`): the Appearance
Manager's Load Theme… refuses it before any dispatch
(`parseClassicyThemeFile`) and shows the error in its own alert; a raw
`ClassicyDesktopImportTheme` for an uninstalled package sets
`Desktop.errorDialog`; a raw dispatch whose payload fails the schema is
ignored silently. The default package gets no exception, and counts only
once it registers.

#### App display overrides

A package's `apps` shows any app, bundled or a host's, under another name,
icon or balloon copy, keyed by the app's id. It is display only: the app keeps
its own identity everywhere else.

```ts
import { registerClassicyAppearancePackage } from '@classicy/classicy'
import mediaPlayerIcon from './media-player.svg'

registerClassicyAppearancePackage({
    id: 'media',
    // name, css, defaults, layout, … as above
    apps: {
        'MoviePlayer.app': {
            name: 'Media Player',
            icon: mediaPlayerIcon,           // an asset source: a URL or a data: URI, written into url("…")
            description: 'Plays movies and sound.',
        },
        'TV.app': { name: 'Television' },    // a host app, by its ClassicyApp id
    },
})
```

Each field falls back on its own (`{ name }` alone keeps the app's icon).
Platinum declares no `apps`, so under it every surface shows the app's own
identity. The Storybook-only `renamed` package
(`storybook/.storybook/RenamedPackage.ts`: Platinum's CSS rescoped, plus the
two overrides above with their own icons; parameters `renamedParameters` from
`renamed.ts`) is the proof and the template, in the `Desktop/App`
`RenamedByPackage` story. As with `mirrored`, the unit that registers it is the
story file: every story in `ClassicyApp.stories.tsx` lists the package, though
only `RenamedByPackage` switches to it.

**Where the override shows.** Every surface resolves at render and follows
`ClassicyDesktopChangeAppearancePackage` (or a re-registration) live:

| # | Surface | Shows |
|---|---|---|
| D1 | Desktop icon label, image, alt text and mask (`kind: "app_shortcut"` only) | name, icon |
| D2 | Desktop icon balloon title | name |
| D3 | Desktop icon balloon copy, when the app passes no `desktopIconBalloonHelp` | `description`, else the manifest's |
| D4 | Desktop type-select (typing a name selects an unlabeled app shortcut) | name |
| D5 | Special ▸ Clean Up / Arrange by Name order of app shortcuts | name |
| D6 | Applications folder entry (Finder's views, file dialogs) | name (as the entry's key), icon |
| D7 | Extensions folder entry | name (as the entry's key), icon |
| D8 | App Switcher title, icon and menu entries | name, icon |
| D9 | Apple menu "About <app>" (Finder's included, with no app focused) | name |
| D10 | Apple-menu app entries (`addSystemMenu`, the control panels) | name, icon |
| D11 | The app's own About item in a window's menu bar (`menuBar.placement: "window"`) | "About <name>", by the rule below |
| D12 | About box heading and icon (`ClassicyAboutWindow`, every `useClassicyAboutMenu` app and the desktop's Finder About) | name, icon |
| D13 | Window titles that are the app name: the six control panels (Appearance, Control Strip, Date & Time, Drive Setup, Screen Saver, Sound), HyperCard with no stack open, HyperCard's answer dialog | name |
| D14 | The six control panels' window proxy icons | icon |
| D15 | Startup parade title and icon | name; the icon for `bootIcon={true}` entries and extensions (an entry with an icon of its own keeps it) |
| D16 | The Control Strip's "Open Control Strip Control Panel" | name |
| D17 | The Screen Saver module's "Open Screen Saver Control Panel" | name |

A Control Strip module with an `appId` also shows that app's display name, but
only when the package renames the app (otherwise its own `label`), in the
button's `aria-label`, the Control Strip control panel and its file in Control
Strip Modules (`classicyControlStripModuleLabel`). A module with no `appId`
keeps its `label`.

**What never changes.**

- **Ids.** The app's id and its `ClassicyApp` `name`/`icon` props, which stay
  the internal identity.
- **Action types.** Finder's generic `` `ClassicyApp${record.name}OpenFile` ``
  (an app's own declared `<prefix>OpenFile` comes from its manifest, not a name),
  `ClassicyApp`'s `` `ClassicyApp${name}CloseFile` `` (from the prop) and the
  bundled apps' literal types (§4.10).
- **Routing.** Plugin prefixes, `ClassicyAppOpen`/icon-open payloads, the
  derived entries' `_creator` (the app id, which is what opens them) and
  `ClassicyDesktopIconRemove`'s `appName` match.
- **Records.** `apps[id].name`/`icon` (which `loadApp` refreshes from the
  props on every mount; but see the `defaultState` note under Upgrading),
  desktop icon `appName`/`icon`, `systemMenu` items'
  `title`/`image`/`eventData`, stored menus' `` `About ${name}` `` titles, and
  parade entries, which carry only a `followsAppIcon` flag, never the
  override.
- **Persisted state.** `classicyDesktopState` and the file-system tree hold
  no display name or icon; `ClassicyAppIdentityPersistence.test.tsx` renames
  apps and checks the sanitized state.
- **Analytics.** The pageview title's app segment
  (`classicyWindowPageTitle(currentApp?.name, …)`), the About box's and the
  desktop icon's `track` payloads, and every path (built from the app id).
- **Quit** items stay a plain "Quit", never "Quit <display name>" (under a
  taskbar the window menu bar draws the app's Quit item, an id ending
  `_quit` or a "Quit" title, as Windows' "Exit" at the File menu's end,
  `withClassicyWindowsFileMenu`, a title that names no app), and
  HyperCard's window keeps the default proxy icon.

Two consequences follow:

- Window titles go to GA verbatim (§9), so a window titled with the app's
  display name (D13) sends it as the pageview title's window segment, and a
  window's `track` payload carries its `icon` prop, the display icon for the
  control panels (D14). The app segment and the path stay internal.
- Positions are layout, not identity. Arrange by Name sorts app shortcuts by
  display name, and an arrangement made under one package stays after a
  switch: nothing re-sorts. "Never stored" covers names, icons and
  descriptions, not icon locations computed from them.

**Precedence.** For display, the package beats the `ClassicyApp` `name` and
`icon` props, which stay the internal identity and the default display. A
desktop icon's non-empty `label` beats both. For balloon copy, a stored
balloon (the app passed `desktopIconBalloonHelp`) beats the package's
`description`, which beats the manifest's, which beats the kind's stock copy.

**Validation.** `apps` is checked with the rest of the package by
`ClassicyAppearancePackageSchema` (an invalid package is logged and not
registered). Each override is `ClassicyAppIdentityOverrideSchema`, a strict
object (unknown keys refused). Nothing is trimmed or transformed: the
registry keeps the package as given, except that a package with `apps` is
stored as a shallow copy whose `apps` is a frozen copy of the validated value
(each override frozen too, K-R13). Mutating the object passed to
`registerClassicyAppearancePackage` afterward changes nothing, and
`getClassicyAppearancePackage(id)` returns that copy, not the object given.

- **App id keys:** 1–128 characters, never `__proto__`, `constructor` or
  `prototype` (checked on the raw object's own keys, since zod's record skips
  an own `__proto__`).
- **`name`:** 1–64 characters, with no leading or trailing whitespace, no
  leading `_` (file-system metadata keys) and no `:` (the path separator). It
  may hold no control character (C0, DEL, C1), U+2028 or U+2029, no bidi
  control (U+202A–U+202E, U+2066–U+2069, U+200E, U+200F, U+061C) and no
  invisible character: U+200B, U+2060, U+FEFF, U+00AD, the invisible operators
  U+2061–U+2064, the Hangul fillers U+115F, U+1160, U+3164 and U+FFA0, the tag
  characters U+E0000–U+E007F, and the variation selectors U+FE00–U+FE0F and
  U+E0100–U+E01EF, except VS16 (U+FE0F) right after an emoji (`\p{Emoji}`, so
  "❤️", ZWJ sequences such as "🏳️‍🌈" and keycaps pass). That refuses CJK
  ideographic variation sequences (`葛` + U+E0100) and standardized variants
  (`一` + U+FE00) too, though Japanese proper names may use them, so write the
  base ideograph alone. It is checked by code
  point (K-R13), so characters outside the BMP are seen, and it is not a
  prototype key either. The joiners U+200C and U+200D are allowed. The rules
  exist because the derived folders use the name as a file-system key.
- **`icon`:** an asset source (`isClassicyAssetSource`: a URL or a `data:`
  URI, never a script scheme).
- **`description`:** 1–512 characters, with no leading or trailing whitespace.

Lookups use `Object.hasOwn`, so an app id such as `"constructor"` never
reaches the prototype.

**Reading it.** `src/Appearance/ClassicyAppIdentity.ts` is store-free: it
never imports the app manager, so reducers may use it. The active package id
comes from `Appearance.packageId` (through the asset registry's package
source), never `activeTheme.package`.

```ts
type ClassicyAppIdentity = { name: string; icon: string; description?: string }
type ClassicyAppIdentityOverrides = Readonly<Record<string, ClassicyAppIdentityOverride>>

useClassicyAppIdentity(appId: string | undefined, fallback: ClassicyAppIdentity): ClassicyAppIdentity
useClassicyAppIdentityOverrides(): ClassicyAppIdentityOverrides
resolveClassicyAppIdentity(appId: string, fallback: ClassicyAppIdentity, packageId?: string): ClassicyAppIdentity
getClassicyAppIdentityOverrides(packageId?: string): ClassicyAppIdentityOverrides
classicyAppIdentityFrom(overrides: ClassicyAppIdentityOverrides, appId: string, fallback: ClassicyAppIdentity): ClassicyAppIdentity
CLASSICY_NO_APP_IDENTITY_OVERRIDES   // the frozen {} of a package with no `apps`
```

- **Components** call `useClassicyAppIdentity(id, { name, icon })`. It is
  live (it re-renders on a package switch or re-registration) and memoized on
  the fallback's fields, so an inline literal is fine. `appId === undefined`
  returns the fallback, for callers that gate on an icon's kind.
- **Reducers and effects** call `resolveClassicyAppIdentity`. `packageId`
  defaults to the active package, and an unregistered id resolves as
  Platinum.
- **Many apps at once** (the folders, the switcher, the parade):
  `useClassicyAppIdentityOverrides()` (reference-stable: the package's own
  `apps` object) with `classicyAppIdentityFrom`, which returns `fallback`
  itself when the override changes nothing.

The helpers built on it:

- `ClassicyAppSwitcherUtils.ts` (`src/SystemFolder/SystemResources/Desktop/MenuBar/`)
  holds the menu helpers, including the one the window menu bar uses:
  `appSwitcherAppsFrom(apps, overrides?, { frontAppId?, notifiedAppIds? }?)`
  (`ClassicyAppSwitcherOptions`; §4.11; in alphabetical order of the names
  shown, which the Application Switcher's palette and chord share, §4.12);
  `withClassicyAppIdentityMenuItems(items, overrides)`, which retitles and
  re-images the Apple-menu app entries (ids
  `` `${CLASSICY_SYSTEM_MENU_APP_PREFIX}${appId}` ``, `"system_menu_<appId>"`)
  and leaves their `eventData` alone; and
  `withClassicyAppIdentityAboutItem(items, appId, appName, overrides)`.
- `classicyControlStripModuleLabel(module, overrides)`, in
  `ClassicyControlStripRegistry.ts`.
- `classicyDerivedAppEntryNames(folderName, sources, reservedNames, separator)`,
  with `ClassicyDerivedAppEntrySource` (`{ appId, name, displayName }`), in
  `ClassicyFileSystemApplications.ts`, plus
  `resetClassicyDerivedAppEntryNameWarnings()` for tests.

**About titles (K-R8, K-R9).** Stored menus (a window's `menuBar`/`appMenu`
record and `Desktop.appMenu`) keep `` `About ${internal name}` ``. The title is
resolved where it is drawn:

- **The screen menu bar** always titles the hoisted Apple-menu item "About
  <display name>". It finds the item by `${appId}_about`, then any `_about`
  id, then a title of "About".
- **A window's own menu bar** (`ClassicyWindowMenuBar`, window placement)
  under a taskbar (`layout.taskbar`) moves the About item it finds (as the
  screen bar finds it) to the end of its Help menu, always titled "About
  <display name>". With no taskbar it runs
  `withClassicyAppIdentityAboutItem`. That finds the item only by its exact
  id, `${appId}_about`, at any depth, and retitles it only when its title is
  `` `About ${record name}` ``. A plain "About" (the `useClassicyAboutMenu`
  item, which SimpleText, Web Viewer, Movie Player, Picture Viewer, PDF Viewer
  and Finder store as is) or any other wording is drawn as stored. A host app
  whose About item uses another id keeps its stored title in its window's
  menu bar.

**Derived folders: keys and collisions.** The Applications, Extensions and
Control Strip Modules folders are the one place a display name becomes a
file-system key. Their entries are `_derived`: read-only, name-locked, opened
by `_creator`, never journaled or persisted (§7), and rebuilt on every
file-system change and on a package switch with no store change.
`classicyDerivedAppEntryNames` names the Applications entries (in desktop icon
order) and the Extensions entries (in app record order):

1. **Reserved first:** the folder's static entries, except untouched
   placeholders (`_placeholder`, §7), and the own names of the apps the
   package does not rename.
2. **An app that is not renamed** keeps its own name unless a static entry
   holds it. Two such apps that share a name stay last-wins, as before.
3. **A renamed app** takes its display name when that is free, holds no
   separator (`fs.separator`) and does not start with `_`. Otherwise it falls
   back to its own name or, when that is taken too, to "<own name> (<id>)".

When that name is taken too (by a static entry, an own name or a display
name already placed), it is numbered: "<own name> (<id>) 2", then "… 3". So
no app drops out and no static file is overwritten. Each fallback logs one
`ClassicyFileSystem` warning per folder, display name, app id and name used (`Name "TV" already taken in Applications;
using "TV (TV.app)"`, or `App display name unusable in …`).

In Control Strip Modules a module's file is named by
`classicyControlStripModuleLabel`. When a static entry holds that name, or a
display name holds the file system's separator (`fs.separator`, K-R13), a
renamed module falls back to its own label, then to "<label> (<id>)"; a module
shown under its own label goes straight to "<label> (<id>)". Either is
numbered when needed. Of two modules with one name, the later takes "<name>
(<id>)", numbered ("<name> (<id>) 2") when that is taken too. A module's own
label is used as given, separator or not, as an app's own name is in
Applications.

The builders are `buildControlStripModulesFolder(modules, reservedNames?,
separator? = ":")` and `withControlStripModulesFolder(tree, modules,
separator? = ":")`, in `ClassicyFileSystemControlStripModules.ts`. Each module
is a `ClassicyControlStripModuleFile`: `{ id, name, label?, icon, appId? }`.
`name` is the file name the overlay wants, `classicyControlStripModuleLabel`'s
result; `label` is the module's own label. When `label` is given and differs
from `name`, `name` is a display name: it never hides a static file, and the
first fallback is `label`. With `label` omitted, `name` is the own label.

**Upgrading.** What a host sees change with this feature, under any package:

- **File-system adapters see one snapshot-hash change** on the first save after
  upgrading, as the derived entries leave the persisted tree (§7).
- **A static entry in a derived folder is never overwritten.** A user's file
  named like an app is kept, and the app is listed beside it as "<own name>
  (<id>)". Only an untouched placeholder (`_placeholder`) gives way.
- **`apps[id].name`/`icon` follow the props.** `loadApp` refreshes them on
  every mount, where they were frozen at first load, so the App Switcher and
  the parade show a renamed or re-iconed app's current values. One exception
  (K-R13 m1): `ClassicyAppManagerProvider` merges a host `defaultState` in an
  effect that runs after its children's `ClassicyAppLoad`, so on a first
  session (no saved state) a seeded `apps[id].name`/`icon` wins over the
  props and is persisted until the next reload, when hydration skips the seed
  and `loadApp` refreshes the record. No package display data is involved.
  Seed only what the props do not set.
- **Desktop icon balloons are resolved at render.** `ClassicyApp` stores a
  balloon only when it is given `desktopIconBalloonHelp`, untitled unless the
  app gave a title; the manifest description is no longer copied into the
  record. An untitled balloon given to `ClassicyDesktopIconAdd` for any kind
  is now titled with the name the icon shows, and an empty-string `label`
  falls back to that name in the balloon title and the stock copy.
- **`fs.snapshot()` leaves out derived entries.** Not only the hash: the
  serialized tree itself (Drive Setup's pre-erase rollback copy, every
  adapter snapshot's `tree`) holds no `_derived` entry at any depth (§7).
- **`DefaultFSContent`'s two stand-ins carry `_placeholder: true`.**
  `Applications:SimpleText` and `Calculator` in the exported stock tree are
  marked, so a freshly seeded tree persists the marker (§7).
- **Control Strip Modules numbers duplicates.** A module whose "<name>
  (<id>)" is taken too is listed as "<name> (<id>) 2", then "… 3".
- **Error alerts are session-only.** `sanitizeStateForPersistence` clears
  `Desktop.errorDialog`, as it clears `systemDialog`, so a reload no longer
  shows an alert that was open (K-R13; a refusal message may name a derived
  entry by its display name).
- **Every asset `url()` is quoted.** Inline CSS variables and styles that
  carry an asset are written `url("…")`: `--classicy-icon-mask` (desktop
  icons, the alias badge, `ClassicyIcon`), `--desktop-background-image`,
  `--classicy-preboot-halftone`, the screen savers' sprite variables, About
  This Computer's banner and the body cursor (`useClassicyCursor`, which also
  escapes `"` and `\`). An unquoted `url()` cannot hold whitespace, `'`, `(`
  or `)`, so a `data:` SVG icon lost its mask. A host test or stylesheet that
  matched the unquoted string must expect the quotes; what is drawn is
  unchanged.
- **Packages with `apps` are stored as a copy.**
  `getClassicyAppearancePackage(id)` returns a shallow copy whose `apps` is
  frozen (above); a package with no `apps` is still stored as given.
- **PDF Viewer's close reaches its own reducer.** It dispatched
  `"ClassicyAppPDF ViewerCloseFile"` (with a space), which only the generic
  handler caught; it now dispatches `ClassicyAppPDFViewerCloseFile`. The two
  agree on every state the UI can reach. On a close with no record, the PDF
  reducer creates one; on a close with invalid `data`, it replaces `data` with
  `{ openFiles: [] }`.

#### Desktop icon overrides

A package's `desktopIcons` shows the desktop's own icons by other names, as
`apps` shows the apps: the Trash (Windows 98's Recycle Bin) and the startup
disk (its My Computer), and gives the other drives balloon copy. Display only, and absent by default: a package that
declares none (Platinum, System 7) draws today's labels, images and stock
balloons.

```ts
registerClassicyAppearancePackage({
    id: 'windows98',
    // name, css, defaults, layout, apps, … as above
    desktopIcons: {
        trash: { name: 'Recycle Bin', description: 'Contains deleted items you can permanently remove or restore.' },
        startupDisk: { name: 'My Computer', icon: myComputerIcon, description: 'Displays the contents of your computer.' },
        drive: { description: 'Shows the files and folders on this disk.' },
    },
})
```

- **`trash`** (`kind: "trash"`, the Trash Finder adds, `filePath:
  "Trash"`): `name` and `description`. Its image is the package's
  `trashEmpty`/`trashFull` art already, so there is no `icon`.
- **`startupDisk`**: `name`, `icon` and `description` for the drive icon
  standing for the startup disk, the first drive (`classicyStartupDisk(fs)`).
  `ClassicyDesktop` reads it through the file-system accessor only while the
  active package declares `startupDisk`, and passes `startupDisk` to that
  drive's `ClassicyDesktopIcon`; other drives keep theirs.
- **`drive`** (the audit's 12.5): `description` only, the balloon copy of
  every other drive icon (`kind: "drive"`; the startup disk too while the
  package declares no `startupDisk`), in place of the kind's stock "This is
  a disk icon…". Its label and image stay its own.

**Where it shows.** The icon's label, image, alt text and mask; its balloon
(title the shown name; the `description` in place of the kind's stock copy;
a stored balloon still wins); and desktop type-select, which matches the
shown name. A non-empty `label` beats the override, as for `apps`.

**My Computer** (Windows 98 SE's shell folders, shell32's `CLSID_MyComputer`
and `CLSID_ControlPanel`; `Finder/FinderShellFolders.ts`,
`FinderShellFolderIds.ts`, `FinderShellFolderWindow.tsx`). While the active
package declares `startupDisk` (`classicyFinderShowsMyComputer(packageId?)`,
store-free), opening the startup disk's icon (its double-click, Enter, the
desktop's File ▸ Open, `classicyOpenDesktopIcon`/`classicyIsMyComputerIcon`)
dispatches `ClassicyAppFinderOpenShellFolder { folder: "myComputer" }` in
place of its drive's `ClassicyAppFinderOpenFolder`, and its menu is My
Computer's (`classicyMyComputerContextMenu`: Open, the default under
Explorer's commands, and Properties, System Properties, which is About This
Computer; Alt+Enter and the desktop's Properties open it too). Finder draws
each open shell folder as a window that stands for no path (ids
`finder_my_computer`, `finder_control_panel`): My Computer, titled and drawn
with the override's `name` and `icon`, lists every drive at the tree's root
in its order, by its shown name (the startup disk's "(C:)", "The startup
disk's name" below) and its icon (the Trash is no drive), then a
Control Panel folder (`classicyMyComputerItems`); Control Panel lists Start
▸ Settings ▸ Control Panel's entries (`classicyControlPanelMenuItems`, the
mounted control panels by display name, sorted;
`classicyControlPanelFolderItems`), each opening its panel. Opening a drive
there opens its own window, as before. The icons lie on the icon view's
lattice (`cleanupIcon`) in that order and do not move; a click selects one
(modified clicks as the icon view's under `fileBrowser.keys`), the arrows,
Home and End (under "windows") and type-ahead move the selection, a
double-click or Enter opens; button 2 shows a drive's menu
(`buildDriveContextMenu`, as on the desktop) or Open. The window's menus are
File (Open, Close), Edit (Select All), View (Large Icons) and Help, and its
footer is Explorer's status bar under `finder.commands` "windows" (the
objects, or a lone selected control panel's description, as Control Panel's
status bar shows it, and the zone), else "n items". Windows 98 SE opened
these folders in Web View; Classicy has none, so they show the classic
style's Large Icons, and leave out Printers, Dial-Up Networking and
Scheduled Tasks, which Classicy has none of. `ClassicyAppFinderCloseShellFolder
{ folder }` closes one. Finder's `shellFolders` (the open ones, in open
order) is session state: `sanitizeStateForPersistence` drops it and the
windows' records, the reducer ignores the open action under a package
without the override, and Finder draws none while the active package has
none, so Platinum's and System 7's trees, menus and persisted state never
change.

**What never changes.** The icons' records (`appId`, `appName`, `icon`,
`filePath`), the Trash's path and the drive's, the open actions, analytics
payloads and persisted state.

**The Trash's name everywhere else** (the audit's 1.15; WIG Ch.1
"Consistency", p.2, Ch.10 "Recycle Bin Integration", p.212). `trash.name`
names the Trash on every surface that names it, display only
(`File/ClassicyTrashName.ts`: `CLASSICY_TRASH_NAME` "Trash",
`classicyTrashDisplayName(packageId?)` store-free, `useClassicyTrashName()`
live): the Trash window's title (Finder, `op === CLASSICY_TRASH_PATH`), its
property sheet's name and caption and its items' Location, the Empty item
(`Empty ${name}`, `confirms`, so "Empty Trash…" under the Mac packages and
"Empty Recycle Bin" under Windows 98, its access key B on the Trash icon's
menu under `menu.accessKeys`, shell32.dll's "Empty Recycle &Bin"; Restore's
E was there already) in the Trash icon's menu and every Special menu
(`classicySpecialMenuItems(dispatch, idPrefix, trashName?)`, which reads the
active package itself when no name is given, so the desktop's own call
needs no change), Delete's question (`classicyDeleteConfirmation(fs, paths,
trashName)`: "Are you sure you want to send 'x' to the Recycle Bin?"), the
refusal alerts of a move into or out of it, and the Empty alert
(`ClassicyEmptyTrashAlert`, below). `CLASSICY_TRASH_PATH`, the folder's
stored name and every saved byte keep "Trash".

**Validation.** `ClassicyDesktopIconOverridesSchema`, strict at every level
(only `trash`, `startupDisk` and `drive`; the Trash takes no `icon`, a drive
only a `description`), each `name` under
the `apps` display-name rules, each `icon` an asset source, each
`description` 1–512 characters with no surrounding whitespace. The registry
stores a frozen copy of the validated value, as for `apps`.

**Reading it.** In `ClassicyAppIdentity.ts`, store-free like the rest:

```ts
type ClassicyDesktopSystemIcon = "trash" | "startupDisk" | "drive"

useClassicyDesktopIconIdentity(icon: ClassicyDesktopSystemIcon | undefined, fallback: ClassicyAppIdentity): ClassicyAppIdentity
useClassicyDesktopIconOverrides(): Readonly<ClassicyDesktopIconOverrides>
resolveClassicyDesktopIconIdentity(icon: ClassicyDesktopSystemIcon, fallback: ClassicyAppIdentity, packageId?: string): ClassicyAppIdentity
getClassicyDesktopIconOverrides(packageId?: string): Readonly<ClassicyDesktopIconOverrides>
classicyDesktopIconIdentityFrom(overrides, icon, fallback): ClassicyAppIdentity
CLASSICY_NO_DESKTOP_ICON_OVERRIDES   // the frozen {} of a package with no `desktopIcons`
```

#### The startup disk's name

The startup disk (the first drive, `classicyStartupDisk(fs)`) is stored
under the key `CLASSICY_STARTUP_DISK_KEY`, `"Macintosh HD"`, in
`DefaultFSContent`, and every path keeps that key whatever the disk is
called (`"Macintosh HD:Documents"`): derived folders, the System Folder, the
Desktop Folder, saved states and hosts' paths all name it. What is shown is
resolved at render, store-free (`File/ClassicyStartupDiskName.ts`):

1. **The user's name** (`classicyStartupDiskOwnName(fs)`): the drive
   entry's `_volumeName` when set (`""` is a name cleared on a disk stored
   under another key), else its key when that is not `"Macintosh HD"`: a
   host's `defaultFileSystem` that names its disk otherwise, or a disk an
   older build renamed by moving the entry. The host's choice therefore
   wins over every package's default, and an older rename keeps working
   with no migration.
2. **Else the active package's default**, its `startupDiskName.default`
   (Platinum and System 7 "Macintosh HD", Windows 98 "(C:)", as its My
   Computer lists an unlabeled fixed disk), else the core's "Macintosh HD"
   (`CLASSICY_DEFAULT_STARTUP_DISK_NAME`). No name is the sentinel: an
   absent `_volumeName`, never a magic string.
3. A user's name is shown through the package's `startupDiskName.labeled`
   (Windows 98: `"Work (C:)"`), else as typed.

Other drives (a host's extra volumes) keep their keys as their names, with
their letter after them under a package whose `pathDisplay.root` is
`"driveLetter"` (Windows 98's My Computer: "Zip 100 (D:)"; "Shown paths").

```ts
classicyDriveDisplayName(fs, drive, packageId?): string       // a drive key → its shown name
classicyItemDisplayName(fs, path, packageId?): string         // the last component, a drive's by its shown name
classicyStartupDiskOwnName(fs, disk?): string | undefined
classicyStartupDiskEditName(fs, packageId?): string           // what a rename field starts from ("" unnamed under a labeled package)
setClassicyStartupDiskName(fs, name, packageId?): boolean     // `_volumeName` through fs.setMetadata; "" or the default clears
isClassicyStartupDiskPath(fs, path): boolean
getClassicyStartupDiskNameDeclaration(packageId?)
useClassicyVolumeNames(fs): { drive, item, startupDisk }       // live: package and tree
useClassicyDriveDisplayName(drive?): string | undefined        // live, for a component with no subscribed fs (a desktop icon)
```

**Renaming it.** `renameClassicyFileSystemItem(fs, startupDiskPath, name,
dispatch)` names the disk instead of moving it: `setClassicyStartupDiskName`
stores `_volumeName` (journaled as op `"meta"`), returns the disk's own
path, and dispatches nothing but a refusal (a name holding `:` or starting
with `_`, or one Windows' rules refuse under them). An empty name, or the
active package's default, clears it (the key is removed, journaled in
`unsetMetadata`; `fs.setMetadata` now removes any key given `undefined`).
The name lives in the file system's storage, so it survives theme and
package switches and reloads. Where a user renames it: a slow second click
on the startup disk's desktop icon name (while it is not shown as My
Computer; Mac OS 8's Finder, `CLASSICY_FILE_BROWSER_RENAME_DELAY_MS`), and
the name field of its property sheet (Windows 98's drive Properties, under
`finder.commands` "windows"), which starts from the label, empty while
unnamed.

**Where it shows.** The drive's desktop icon label (unless it is My
Computer) and desktop type-select; Finder window titles and the column-reset
alert; My Computer's items; Properties' name, caption and Location; the file
dialogs' volume lists, Location and Folder pop-ups, Favorites and Recent
(`ClassicyFileDialogEntry.label`, `ClassicyFileDialogVolume.displayName`;
`fileSystemVolume`'s `label` is read when shown); Find File's location
pop-up and Items Found's path pane; Windows 98's Find: All Files' Look in,
"Local hard drives (C:)" (a shown name ending in a drive letter gives the
letter), Browse for Folder and In Folder; and the move and copy refusal
alerts. Analytics, window ids, paths, icon records and saved state keep the
key.

#### Shown paths

A path drawn for a person is written as the active package's `pathDisplay`
says; every path in code keeps the file system's form,
`Macintosh HD:Documents:Report.txt` with `fs.separator` (storage, journals,
adapters, actions, window ids, analytics, Recent Items, Find's stored
location, the Run history as typed). Store-free
(`File/ClassicyDisplayPath.ts`):

```ts
formatClassicyDisplayPath(fs, path, packageId?): string
// Platinum, System 7: "Macintosh HD:Documents:Report.txt" ("Work:Documents:…" once renamed)
// Windows 98:         "C:\Documents\Report.txt"; a drive alone "C:\"; another drive "D:\Backups"
parseClassicyDisplayPath(fs, text, packageId?): string | undefined
// a typed path back to the stored one: "c:\documents" → "Macintosh HD:documents",
// "Work:Documents" → "Macintosh HD:Documents"; undefined when it names no root
useClassicyDisplayPath(fs): (path: string) => string   // live: package, drives' shown names
```

- **Roots.** `root: "name"` (the default) starts a path with the drive's
  shown name (`classicyDriveDisplayName`). `"driveLetter"` starts it with
  the drive's letter: the startup disk (the first drive) `C:`, each other
  drive the next letter in the order the tree lists them (`D:`, `E:`…;
  `classicyDriveLetter`, `classicyDriveForLetter`), a drive past `Z:` by
  its name, as MS-DOS and Windows give the first hard disk C: and the
  next volumes the next letters; each other drive's shown name then carries
  its letter, so My Computer tells which is which ("Zip 100 (D:)"), while
  the startup disk keeps `startupDiskName`'s ("(C:)", "Work (C:)"). The
  Trash's root is its shown name (`Recycle Bin\Old` under Windows 98).
- **Parsing.** A typed path is read in the active package's form: under
  `"driveLetter"` a letter and a colon in either case, then parts apart by
  the separator or `/`; otherwise the root's shown name or its key, in any
  case. Surrounding spaces and double quotes are dropped; a part holding
  `fs.separator` is refused. It does not check existence (`fs.resolve`
  finds any case).
- **Where.** Properties' Location (`ClassicyFilePropertiesWindow`), Find:
  All Files' In Folder (`FindFilesRows.internal.ts`'s `displayPath`) and a
  Browse or F3 folder in Look in, a missing shortcut's target ("Problem
  with Shortcut"), and the Run box's Browse… . Typed paths are read back in
  Run (`classicyResolveRunCommand`, which still takes the stored form and
  `\` splits) and Find: All Files' Look in. Surfaces that show a path's
  parts as a hierarchy (the file dialogs' pop-ups, Find File's path pane,
  Browse for Folder) name the drive with `classicyDriveDisplayName` and
  draw no separator; a file dialog's File name box takes a name, not a
  path.
- Windows 98's name rules (`layout.files.names: "windows"`) already refuse
  `:` and `\` in a name, so a shown Windows path splits back into the
  parts it was made of.

#### Icon dimming

A package's optional `iconDimming` declares how it dims an icon, per pixel;
the core draws the result on a canvas (`ClassicyIconDimming.ts`). Three
surfaces read it: `hiddenApp`, a hidden application's icon in the
Application menu (HIG7 p.127), `disabledItem`, the icon of a
`ClassicyTree` row that cannot be chosen (a `disabled` node: the files a
Save box dims), and `disabledControl`, a disabled bevel or toolbar button's
image (`ClassicyBevelButton`'s `icon` while `disabled`). Each is optional, in
`variants` too. A rule is data, validated at registration:

```ts
iconDimming: {
    hiddenApp: {
        blend: { color: '#FFFFFF', amount: 0.5 }, // each channel halfway to white, rounded down (depth: 16 blends c * 257 and keeps the high byte)
        bits: 4,                                  // keep 4 bits per channel, widened by repeating them (0x7 -> 0x77)
        palette: ['#FFFFFF', '#FFFFCC', /* … */], // then the nearest entry over all three channels (ties: the earlier)
    },
    variants: { bw: { hiddenApp: null } },        // under a theme's assetVariant; null: no rule
}
```

Only `blend` is required; its `depth` defaults to 8, `bits` to 8 and
`palette` to none. With `depth: 16` the blend is made on 16-bit components,
as QuickDraw's `RGBColor` holds them: each channel widened to `c * 257`,
moved, rounded down, and its high byte kept (halfway to white, the high byte
of `(c * 257 + 65535) / 2`: 0x44 to 0xA2 and 0xCC to 0xE6, where 8 bits give
0xA1 and 0xE5). A
pixel's alpha is never changed, so the icon keeps its mask.

`disabledControl` may instead be an **emboss** (`ClassicyIconEmbossRule`),
the way Windows draws a disabled control's image (DrawState's
`DSS_DISABLED`; comctl32's `TOOLBAR_DrawMasked`): every pixel that is opaque
(alpha 128 or more) and not pure white becomes the `shadow` color, over the
same pixels one down and right in the `highlight` color, everything else
clear (`embossClassicyIconPixels`). The two colors are theme colors,
addressed as the Colors tab addresses them (`ClassicyThemeColorTarget`),
read from the active theme when the image is drawn
(`classicyIconEmbossColors`, through the asset registry's link to the
store), so the emboss follows the scheme:

```ts
iconDimming: {
    disabledControl: {
        emboss: {
            highlight: { colorKey: 'system', index: 0 }, // ButtonHilight
            shadow: { colorKey: 'system', index: 4 },    // ButtonShadow
        },
    },
}
```

Windows 98 declares exactly that, and only that. A package that declares no
`disabledControl` rule (Platinum, System 7) draws a disabled button's image
as before, dimmed by its stylesheet; one that declares an emboss marks the
image `classicyIconDimmedImage`, and Windows 98's sheet draws it at full
opacity (the base halves a disabled bevel button's image). The dimmed image
is a `data:` URL, cached per source, rule and size for the page (except a failed load, which is drawn again on the next request: a cross-origin icon without CORS fails to load under `crossOrigin = "anonymous"`, and `onerror` carries no reason, so that cannot be told from a network error and is requested again on each dimmed mount; each source logs one `warn`), and the
`<img>` drawing it carries the part class `classicyIconDimmedImage`
(`CLASSICY_ICON_DIMMED_IMAGE_CLASS`), so the package's stylesheet dimming
stands down: write that dimming as the fallback,
`.classicyDesktopMenuAppHidden > p > img:not(.classicyIconDimmedImage)`.
The fallback draws when the package declares no rule (or `null` under the
variant), before the image is ready, and for an icon a canvas cannot read:
**a cross-origin icon served without CORS** fails to load for the canvas (one
that loads but taints it is refused alike), so its pixels
cannot be read (the core loads icons with `crossOrigin = "anonymous"`, so a
cross-origin host that sends CORS headers is read; one that does not fails
that load and is logged once per source at `warn`). This is a browser limit, not a
choice: serve icons from the page's origin, as `data:` URLs, or with CORS.

System 7 declares the same `hiddenApp` rule for 7.5.5 and again for
`disabledItem` (`system7IconDimming.ts`; `color-dialog-standardfile-save.png`:
SimpleText's dimmed icon, every pixel; null in 1-bit, where its stylesheet's
checker dims the icon, `:where(.classicyTreeNodeLabelHolder).disabled
.classicyTreeNodeIcon:not(.classicyIconDimmedImage)`): blend halfway to
white, 4 bits, the Macintosh 8-bit system palette (the 6x6x6 cube, then the
red, green, blue and gray ramps). It reproduces 7.5.5's dimmed Finder icon
pixel for pixel, and 8.1's dimmed Stickies icon on Infinite Mac's Quadra
650, which draws at that lower depth. Platinum declares Mac OS 8.5's rule at
true color (`platinumIconDimming.ts`, the 8.5 audit's M10): halfway to
white on 16-bit components (`depth: 16`), no bits step, no palette, which
draws every pixel of the Apple menu's title dimmed under an alert in 8.5
and in 8.1 on Infinite Mac's Power Macintosh 9500 (`platinumIconDimming.test.ts`,
`resources/screenshots/mac-os-8.5/platinum-85-apple-title{,-dimmed}.png`,
`mac-os-8.1/platinum-81-9500-apple-title{,-dimmed}.png`; the hidden
Stickies icon of `platinum-85-appmenu-hidden-app.png` draws the rule's
outputs too, #7F7F7F, #FFFF7F, #FFE6CC, #E6CCB3 and #D5D5D5, none of them
a palette color); its stylesheet's
fallback opacity, 0.42, puts black at the rule's #7F7F7F on the menu's
#DDDDDD in Chromium and Firefox. System 7's `bw` variant declares none:
1-bit dims through the 50% checker. Components draw an icon dimmed with
`ClassicyMenuItem.imageDimmed` (the App Switcher sets it on a hidden app's
row); `useClassicyDimmedIconImage(src, dimmed)` and
`resolveClassicyIconDimmingRule(purpose, packageId?, variant?)` are the
hook and the store-free reader.

#### Package hooks

A package's `hooks` are its behavior: what it adds to a component's root
element (`decorate`), and what it does when a component emits an event (`on`):
play a feedback sound, or decorate the root for a moment (Platinum's menu-item
flash). Every wired component calls `useClassicyAppearance` on its root;
feedback sounds and the menu flash live in the package, never in component
code.

```ts
import { playClassicyAppearanceSound, registerClassicyAppearancePackage } from '@classicy/classicy'

registerClassicyAppearancePackage({
    // … id, name, css, defaults, layout (above)
    hooks: {
        decorate: (component, state) =>
            component === 'Button' ? { attrs: { 'data-irix-bevel': state.pressed ? 'in' : 'out' } } : undefined,
        on: {
            Button: {
                press: () => { playClassicyAppearanceSound('ClassicyButtonClickDown') },
                release: (ctx) => {
                    if ((ctx.detail as { input?: string })?.input !== 'keyboard')
                        playClassicyAppearanceSound('ClassicyButtonClickUp')
                },
            },
            MenuItem: {
                press: () => ({ className: 'irixMenuItemBlink' }),  // decorate until…
                release: () => ({}),                                 // …the action runs
            },
        },
    },
})
```

`decorate` must be a pure function of `(component, state)`: its result is
memoized on the component's state classes and the package, so anything else
it reads (the active theme, the store, the time) goes stale until one of
those changes.

**The hook.** `useClassicyAppearance(component, state, ref?)` returns
`{ className, style?, attrs, emit }`:

- `component` is the PascalCase name, a `ClassicyComponentName` (a key of
  `CLASSICY_COMPONENT`); `state` is the object the component passes
  `classicyStateClasses`; `ref` is its root element.
- `className` is the state classes, then the class `decorate()` returned,
  then the class of the last decoration a handler returned. `style` and
  `attrs` are decorate's, then the emitted one's.
- `emit(event, detail?)` runs `hooks.on[component][event]` synchronously
  with `{ component, event, element, state, detail }` (the latest state and
  `ref.current`). Its type (`ClassicyAppearanceEmit`) requires a `dragEnd`
  detail carrying `lost`, and a `release` detail carrying `lost` and
  `canceled` (below); every other event's detail is optional.
- With no package hooks the result is a pure function of `state`
  (`classicyStateClasses(state)`, no `style`, `attrs` `{}`), so a component
  renders exactly as before.

The active package is read without the store (it follows the store's
`Appearance.packageId` through the asset registry's package source), so a
component rendered with a mocked or partial store, or none, resolves to
Platinum.

**The 16 events.** `mount`, `unmount`, `press`, `release`, `click`, `open`,
`close`, `focus`, `blur`, `collapse`, `expand`, `zoom`, `select`, `change`,
`dragStart`, `dragEnd` (`ClassicyAppearanceEvent`, derived from the frozen
`CLASSICY_APPEARANCE_EVENTS` list). Which component emits which, with what
`detail`, is in the table below.

**Decorations.** A handler that returns a decoration (even `{}`) replaces the
emitted one; returning nothing (`void`) keeps it. So `press` can return a
class and `release` can return `{}` to clear it, while a handler that only
plays a sound leaves the decoration alone. Further:

- The emitted decoration belongs to the package whose handler returned it:
  switching packages drops it (switching back does not bring it back).
  Re-registering the same id keeps it.
- `attrs` may only add `data-*` attributes outside `data-classicy-*`
  (compared case-insensitively). Anything else (`id`, `role`, `aria-*`, part
  attributes) is dropped and, in development, reported once per package and
  key.
- Package code never breaks a component. A handler or `decorate()` that
  throws is logged as a `ClassicyAppearance` error and counts as returning
  nothing.
- `mount` is emitted once after the first commit, and `unmount` on unmount,
  with `element: null` (React has detached refs by then). In development
  StrictMode a handler sees `mount`, `unmount`, `mount`.

**Precedence on the root.** Components merge a decoration with their own
attributes and the consumer's passthrough props (§4.0.1):

- **className:** the package's class directly follows the state classes
  (the hook returns them together), and the consumer's `className` comes
  last. The component's own modifier classes sit before or after that pair
  depending on the component (a window's type class and the Slider's
  `classicySliderHighlighted` come before it); class order has no effect on
  the cascade. `MenuItem` keeps its old slot, after the item's own
  `className`.
- **style:** the component's own, then the package's, then the consumer's
  `style`. For `ClassicyWindow`, `ClassicyIcon`, `ClassicyDesktopIcon` and
  `ClassicyControlStrip`, position, geometry and stacking stay the
  component's: the window protects exactly `width`, `height`, `left`,
  `top`, `minWidth` and `minHeight` and drops `zIndex`; a package's
  `transform`, `margin`, `right`, `bottom`, `maxWidth` and the like do apply.
  The control strip's three position custom properties
  (`--classicy-control-strip-bottom`, `--classicy-control-strip-top-inset`
  and `--classicy-control-strip-phase`, `1px` while the strip's origin, its
  left plus its top in viewport pixels, is odd, else the base sheet's `0px`,
  for a package aligning a screen-fixed pattern to the strip: System 7's
  1-bit checker) are its own: a package's style never sets them, in the default position
  included (a consumer `style` still may), but a package's inline
  `bottom`/`left` does apply and beats the SCSS.
- **attrs:** the package's `data-*` first, so the component's own attributes
  always win.

**Sounds.** A handler plays a sprite with
`playClassicyAppearanceSound(sound, { interrupt? })`. It goes through the
emitting component's own sound dispatch (`ClassicySoundPlay`, or
`ClassicySoundPlayInterrupt` with `{ interrupt: true }`), so mute, volume and
the active sound pack apply as for any other sound. It works only inside a
handler; called anywhere else it logs a `ClassicyAppearance` warning and does
nothing.

**`detail.input`.** `"pointer" | "keyboard"` (the `ClassicyAppearanceInput`
type): how the press behind the event was made. It is present only on events a component emits from both a pointer
path and a keyboard path, merged into the detail (or `{ input }` where the
event has no other detail), so a package can react to one path only. Every
user gesture with a keyboard path emits from it. Rules:

- Events from one path only carry no `input`.
- A `change` produced by text entry (Input) or by file selection or drop
  (FileInput) never carries `input`. A context-menu paste or a text drop is
  still text entry.
- It comes from the last press or release: pointer down or up, mouse down
  or up, or a key down other than a bare modifier (Shift, Control, Alt,
  Meta, CapsLock and the like), through five passive capture listeners on
  `document`, installed once per realm by the hook. So a key pressed while
  the mouse is held does not make the release read as keyboard input, and a
  Shift- or Control-click reads as pointer input. A `close` with no press
  behind it reports the latest press. Handlers that only a pointer can reach
  (Placard's mouse down and up, MenuItem's hover) pass `"pointer"` outright.

**`detail.lost`.** Every `dragEnd` and `release` carries `lost: boolean`
(`ClassicyAppearanceDragEnd`, an alias of `ClassicyGestureEnd`) beside its
own fields: `true` when the gesture ended because the pointer stream was
lost (a window `blur`, a `pointercancel`, the page turning hidden), `false`
for a release. A lost
window move or resize, Control Strip drag, icon drag or slider press still
ends where it is, as a release there would, and still emits its one
`dragEnd`; `lost` lets a package tell the two apart, say to skip a drop
sound or animation for a gesture the user never let go of. A file drag's
`lost` is `true` only for a lost stream, so `canceled: true, lost: false` is
Escape or the source unmounting. Every `release` also carries
`canceled: boolean` (`ClassicyAppearanceRelease`), and every mouse `press`
on Button, BevelButton, Placard or RadioInput ends in exactly one
`release`, reported at the next mouseup anywhere (in the capture phase, so
an element that stops it cannot swallow it): released over the control,
`lost: false, canceled: false`; let go elsewhere (dragged off, a held bevel
menu let go over an item or outside, another radio item), `{ input:
"pointer", lost: false, canceled: true }`; lost, `{ input: "pointer",
lost: true, canceled: true }`, since a lost press is canceled as a lost file
drag is (RadioInput adds `itemId` to each). A mouseup over a control
pressed elsewhere still reports a `release` there, `canceled: false`.
A Return or Space press on Button or Placard ends in exactly one `release`
too: at its keyup, `{ input: "keyboard", lost: false, canceled: false }`;
when the window loses focus or the page is hidden first, `{ input:
"keyboard", lost: true, canceled: true }`; when focus moves off the control
first (a script focuses something else, or blurs it), `{ input: "keyboard",
lost: false, canceled: true }`, since the keyup will come, to another
element. A canceled key press's late keyup, if it still reaches the
control, reports nothing and is prevented, so the browser does not click
the control for it (Return clicks on keydown, so its click has already
run). MenuItem releases say `lost: false, canceled: false`. A held
bevel menu's canceled or lost `release` comes first, at the mouseup or the
loss; then the menu's `close`, then (let go over an item, once its flash
ends) the item's action. Platinum's window `dragEnd` sound plays either
way, but a canceled `release`, lost or not, is silent (no button-up click
for a press not let go of over the control, as before it was emitted). A
handler reads them as `(ctx.detail as ClassicyAppearanceRelease).canceled`
and `(ctx.detail as ClassicyAppearanceDragEnd).lost`. Host callbacks fired at
a gesture's end take the same shape as a trailing argument:
`ClassicySplitView`'s `onResizeCommit(sizes, { lost })` and
`ClassicySlider`'s `onCommitFunc(value, { lost })` (`false` on a key
release); a one-argument handler still type-checks.

**Events per component.** The decoration lands on the root listed. "States"
are exactly the state classes the component already emitted; states shown on
inner elements (rows, tab buttons, items) stay there.

| Component | Decoration root | States | Events (detail) |
|---|---|---|---|
| Button | `button.classicyButton` | default, pressed | press `{ input }`, release `{ input, lost, canceled }` (mouse, Return/Space; one per press: let go off the button, or focus leaving it before the keyup, `canceled: true`; lost, `lost: true, canceled: true`), click `{ input }` |
| BevelButton | `button.classicyBevelButton` | disabled, mixed, pressed, checked, open | press, release `{ lost, canceled }` (mouse only, one per press; let go off the button, a held menu let go over an item included, `{ input: "pointer", lost: false, canceled: true }`; lost, `{ input: "pointer", lost: true, canceled: true }`; a hold-trigger press that ends any of these ways before its delay opens nothing), click `{ input }`, open `{ trigger: "click" \| "hold", input }`, close `{ input }` |
| Checkbox | `input.classicyCheckbox` | default, mixed, checked, disabled | change `{ checked, input }` |
| RadioInput | `div.classicyRadioInputGroup` | none (item states stay on `.classicyRadioInputWrapper`) | press `{ itemId }` and release `{ itemId, lost, canceled }` (mouse only, on the input or label, one per press; a press let go off its item, `canceled: true`, or lost, `lost: true, canceled: true`, adds `input: "pointer"`), change `{ itemId, input }` (click, arrow keys) |
| PopUpMenu | `div.classicyPopUpMenu` | disabled, open | open `{ input }`, change `{ value, input }`, close `{ input }` |
| ComboBox | `div.classicyComboBox` | disabled, open (while its list is shown) | open `{ input }` (typing, an arrow key, the arrow button), change `{ value, input }` (a pick from the list), close `{ input }` |
| Input | `input.classicyInput` | none | focus `{ input }`, blur `{ input }`, change `{ value }` (text entry: no `input`) |
| ListBox | `div.classicyListBox` | disabled | select `{ value, selected, input }` (click, Space, arrows, Home/End, type-select; `selected: false` for a Ctrl/⌘-click deselect), focus/blur `{ input }` when focus enters or leaves the list |
| Slider | `input.classicySlider` | disabled (`highlighted` keeps its modifier class) | change `{ value, input }` (drag, click, arrow keys); dragStart `{ value }` and dragEnd `{ value, lost }` bracket every pointer press, a plain track click included (pointer only; one dragEnd per dragStart, even when released outside the input or when the pointer stream is lost: a window `blur`, a `pointercancel`, the page hidden, which also commits the value through `onCommitFunc`, with `lost: true`) |
| Placard | `.classicyPlacard` (`button` when interactive, else `div`) | disabled, pressed (also while its menu is open) | press `{ input }` and release `{ input, lost, canceled }` (mouse, Return/Space; one per press: let go off the placard, or focus leaving it before the keyup, `canceled: true`; lost, `lost: true, canceled: true`), click `{ menu, input }`, open `{ input }`, close `{ input }` |
| Tabs | `div.classicyTabContainer` | none (`selected` stays on `.classicyTabButton`) | press `{ tabId, input }` (mousedown, or the tab an arrow/Home/End key lands on), select `{ tabId, input }` (mouseup, or that key); change `{ scroll: -1 \| 1 }` from the scroll arrows (pointer only: they are not focusable) |
| Disclosure | `div.classicyDisclosure` | none (`open` stays on `.classicyDisclosureInner`) | expand `{ input }`, collapse `{ input }` (click, Enter, Space, ⌘/Ctrl+→/←) |
| Tree | `ul.classicyTree` | none (row states stay on rows) | expand/collapse `{ nodeId, open, input }`, select `{ nodeId, input }` |
| Table | `div.classicyTableContainer` | none (`selected` stays on rows and headers) | select `{ rowId, selected, input }` (⌘A emits nothing); change `{ columnId, desc }` from a sortable header (pointer only: headers are not focusable); dragStart/dragEnd with the detail a cell reports through its context's `emitDrag` (the file browser's list view: a Finder outline drag, below, whose `dragEnd` carries `lost`), pointer only |
| Link | `a.classicyLink` | disabled | click `{ input }` (never while disabled) |
| FileInput | `div.classicyFileInputHolder` | none (`error` stays on `.classicyFileInputMessage`) | change `{ fileName }` for an accepted addition (the button or `addFiles`): the first file only of a batch, nothing on a refusal or removal, no `input` |
| Window | `div.classicyWindow` | collapsed, active, inactive, dragging, expanded (active: a modal or the front window; dragging: the store's `moving`; expanded: the store's `zoomed`) | focus `{ input }` (became focused); collapse/expand `{ input }`, or `{ all: true, input }` once for an Option-click collapse-all; zoom `{ zoomed, input, cause }`; close `{ input }`; dragStart/change `{ kind: "move" \| "resize" }` and dragEnd `{ kind, lost }` from a pointer drag; from a keyboard Move or Size mode (the window registry's `move`, `size`) the same with `input: "keyboard"`, and dragEnd's `canceled` (true for ESC) |
| Alert | `div.classicyAlert` (the body inside the alert's window) | none | open (once per mount); close `{ buttonId, input }` (the button that dismissed it: click, Return, Escape, ⌘.) |
| Menu | the menu's root `<ul>` (its classes come from `navClass`; a submenu is its own Menu) | none | open/close `{ itemId, input }` when its open submenu changes |
| MenuItem | `li.classicyMenuItem` | disabled, open, default (the item's `isDefault`) | press `{ itemId, input }` (a leaf chosen: click or Return), release `{ itemId, input, lost: false, canceled: false }` (that leaf's flash ends), open `{ itemId, input }` (a submenu opened by click or Return), focus `{ itemId, input }`, blur `{ itemId, input }` |
| DesktopIcon | `div.classicyDesktopIcon` | selected, open, dragging | select `{ input }` (a press or click on the icon; the desktop's arrow keys, Tab and type-ahead), open `{ input }` (double-click, Enter/Space), dragStart/dragEnd (pointer only): dragStart with no detail and dragEnd `{ lost }` for a positional drag, `{ kind: "file", … }` for a Finder outline drag (below) |
| Icon | `div.classicyIcon` | dragging, selected | select `{ selected }` (a click toggle), open `{ input }` (double-click, Enter/Space; only with an open action), dragStart/dragEnd (pointer only): dragStart with no detail and dragEnd `{ lost }` for a positional drag, `{ kind: "file", … }` for a Finder outline drag (below) |
| Taskbar | `nav.classicyTaskbar` | none (`open` stays on the Start button, the window buttons' states on each button) | none beyond `mount` and `unmount` |
| ControlStrip | `div.classicyControlStrip` | collapsed, dragging | collapse/expand `{ input }` (tab or collapse box, click or keys, a drag on a collapsed tab); dragStart `{ kind: "resize" }` (tab drag) or `{ kind: "move" }` (Control-drag of the collapse box) and dragEnd `{ kind, lost }`, pointer only; a drag whose pointer stream is lost ends where it is, storing that width or position, with its `dragEnd` (`lost: true`) |
| Assistant | `div.classicyAssistant` | none | change `{ page, input }` (pager arrows, ←/→; not for a refused or no-op move) |

Every wired component also emits `mount` and `unmount` (no `input`).

Notes on timing and repeats:

- **`close` timing** (BevelButton, PopUpMenu, ComboBox, Placard): it is
  emitted from a passive effect after the commit that hides the surface, so
  it arrives after paint and after a pick's `change`, about a frame later than
  `open`, which the opening handler emits synchronously. A Menu's `open` and
  `close` both come from a passive effect on its open submenu, a commit
  after the change.
- **`select` is per gesture**, not per change (ListBox, Table, DesktopIcon). A
  repeat re-emits `select { selected: true }` though nothing changed:
  re-clicking the selected row, Space on it, or an arrow, Home or End press at
  a boundary, auto-repeat included. A Shift range selection reports only the
  pivot row.
- **RadioInput `change`** fires on user selection only. A parent that passes a
  new `inputs` array emits nothing.

Window:

- `zoom { zoomed, input, cause }`: `cause` is `"zoom"` (the zoom box, a click
  or a key), `"collapse"` or `"resize"`. Collapse and a resize start fire
  `zoom { zoomed: false }` wherever the zoom sound plays; a package that
  wants only zoom-box toggles filters on `cause === "zoom"`.
- `change { kind }` fires while the pointer moves over the window. A fast
  move whose pointer leaves the window reports no `change` until the pointer
  is back over it.
- A move's `dragStart` arrives at the drag threshold. A resize's arrives on
  mousedown, preceded by `zoom { zoomed: false, cause: "resize" }`. There is
  exactly one `dragEnd` per gesture, released on the window or anywhere on the
  document, or ended by the pointer stream being lost (a window `blur`, a
  `pointercancel`, the page turning hidden; its `dragEnd` says
  `lost: true`). A lost gesture ends where it is, as a release there would:
  the window keeps the position and size it was dragged to, and the store's
  `dragging`/`moving`/`resizing` flags clear.
- `close` means the window's own close box, or a modal's Escape. Closes
  dispatched straight to the store emit no `close`: `useClassicyWindowClose`,
  SimpleText, HyperCard, and any `ClassicyWindowClose` dispatch.

Alert: `open` fires once per mount. Under development StrictMode a package
sees `open, open` with no `close` between, because the effect has no cleanup
to pair it.

Menu and MenuItem:

- A `Menu` decoration lands on the list's `<ul>`. `CLASSICY_COMPONENT.Menu`
  names the root class `classicyMenu`, but the `<ul>` carries the caller's
  `navClass` (`classicyDesktopMenu`, `classicyContextMenu`, or a submenu's
  class) instead.
- Menu `open`/`close`: `input` is how the submenu was opened (a hover is
  `"pointer"`), and that open's input also tags the close it causes. A close
  by the menus closing reads the last press.
- MenuItem `focus` is emitted for the item's own keyboard focus, or a pointer
  hover over the item or its own content (not over a submenu's items). It may
  repeat while hovered and is not paired one to one with `blur`, which is
  emitted when the item's own focus leaves or the pointer leaves the item.
- MenuItem `release` is emitted once, when this item's own flash ends: an
  `animationend` of any name on the item itself, or the 400 ms fallback,
  whichever comes first. Then the item's action runs, exactly once.
- A divider is not a MenuItem: it emits nothing and is not decorated.

DesktopIcon and Icon:

- DesktopIcon `select` is emitted when a gesture changes the selection to
  this icon (it becomes selected, or a multiple selection collapses to it),
  once per gesture: a press or click on the icon (`input` from that press),
  or a key press that selects it (the desktop's arrow keys, Tab and type-ahead,
  `input: "keyboard"`), which the icon reports after the selection commits:
  the desktop marks the id it selects, and the icon reports only a marked
  change, never inferring it from the last key. A click that re-selects an
  icon an arrow key deselected mid-press reports again. A click on the icon
  that already is the whole selection emits nothing, so a double-click is
  `select, …, open`. A selection rectangle and a selection set in code emit
  nothing, even right after a key press; the `selected` state class is
  authoritative.
- Icon `select { selected }` is emitted only by a click toggle. Selection
  set programmatically (after a positional or file drag) emits nothing; the
  `selected` state class is authoritative.
- `dragStart` (no detail) and `dragEnd { lost }` bracket every pointer
  press that can move the icon itself, a plain click included, mirroring
  the `dragging` state (as on the Slider). Finder outline drags (file-backed desktop icons,
  `ClassicyIcon` with `onFileDrag`) emit `{ kind: "file" }` events instead, as
  described next, and the `dragging` class stays off for them: the outline
  moves, not the icon.

Finder outline drags (`startClassicyFileDrag`): a file-backed desktop icon
(DesktopIcon), an icon in a file browser's icon view (Icon) and a row in its
list view (Table, through the cell's `emitDrag`) emit them through their own
emitter:

- `dragStart { kind: "file" }`, once, when the pointer has traveled
  `CLASSICY_FILE_DRAG_THRESHOLD` (4 px) and the outline appears. A press that
  never travels that far is a click and emits no drag event.
- `dragEnd { kind: "file", dropped, canceled, lost }`, exactly once per
  `dragStart`, after the outline is removed and before the move is made:
  `{ dropped: true, canceled: false, lost: false }` for a release over a
  drop target (the move may still be refused: a locked item, the same
  folder), `{ dropped: false, canceled: false, lost: false }` for a release
  over nothing (or over a window that refuses drops),
  `{ dropped: false, canceled: true, lost: true }` for the pointer stream
  being lost (a window `blur`, a `pointercancel`, the page turning hidden),
  and `{ dropped: false, canceled: true, lost: false }` for Escape or for
  the source unmounting mid-drag (a Finder window closing, a folder view
  switching). A canceled drag's outline and drop-target highlight are
  removed, nothing is dropped, and the `dragEnd` arrives before the
  source's `unmount`. A lost stream also abandons a press that has not
  dragged yet, with no event.
- The detail is exactly those fields. It never carries the dragged items'
  paths or names, how many there are, the drop target or the pointer, so a
  package learns no more of the user's data than from a window or icon
  drag. Pointer only, so no `input`.

`startClassicyFileDrag` reports the same moments to any caller through
optional `onStart()` and `onEnd({ dropped, canceled, lost })` callbacks
(a `ClassicyFileDragEnd`); a drag the caller abandons (the function it
returns) after `onStart` ends as canceled, not lost, which is how each
source ends its drag when it unmounts (it keeps that function and calls it
from a layout-effect cleanup). An `onEnd` that throws is logged
(`classicyLog`, subsystem `ClassicyFileDrag`) and the drop still happens.

**Platinum's hooks.** `platinumAppearanceHooks`
(`packages/appearance/platinum/src/hooks.ts`, exported by Platinum's own index, not by
`@classicy/classicy`) holds Platinum's feedback
sounds and its menu-item flash. It is the very object Platinum registers, so
it is deeply frozen and read-only to the type checker; a package that builds
on it composes a new object:
`on: { ...platinumAppearanceHooks.on, Button: { ...platinumAppearanceHooks.on?.Button, press } }`. They play for exactly the causes and inputs
that played them before the sounds moved out of the components. Sprite names
are `ClassicySoundSpriteId`s, so a misspelled sprite fails the type check.

| Component | Event | Platinum |
|---|---|---|
| Button | press / release | `ClassicyButtonClickDown` / `ClassicyButtonClickUp` (mouse and Return/Space) |
| BevelButton | press / release | `ClassicyButtonClickDown` / `ClassicyButtonClickUp` (mouse only, as emitted) |
| BevelButton | open | `ClassicyMenuOpen` |
| Placard | press / release | `ClassicyButtonClickDown` / `ClassicyButtonClickUp`, pointer only (Return/Space are silent) |
| RadioInput | press / release | `ClassicyInputRadioClickDown` / `ClassicyInputRadioClickUp` |
| Tabs | press | `ClassicyTabClickDown`, pointer only |
| Tabs | select | `ClassicyTabClickUp` (mouseup, and the tab an arrow, Home or End lands on) |
| Tabs | change | `ClassicyTabClickUp` (the scroll arrows) |
| Assistant | change | `ClassicyTabClickUp` |
| Window | focus | `ClassicyWindowFocus` |
| Window | collapse / expand | `ClassicyWindowCollapse` / `ClassicyWindowExpand` |
| Window | zoom | `ClassicyWindowZoomMaximize` when `zoomed`, else `ClassicyWindowZoomMinimize` (any `cause`) |
| Window | close | `ClassicyWindowClose` |
| Window | dragStart | `ClassicyWindowMoveIdle` for a move; a resize start is silent |
| Window | change | `ClassicyWindowMoveMoving` for a move |
| Window | dragEnd | `ClassicyWindowMoveStop`, as an interrupt |
| MenuItem | press | `ClassicyMenuItemClick`, and returns `{ className: "classicyMenuItemFlash" }` (the flash) |
| MenuItem | release | returns `{}`: clears the flash |
| MenuItem | open / focus | `ClassicyMenuOpen` / `ClassicyMenuItemHover` |

Everything else is unmapped (silent): MenuItem `blur` (no pack has a blur
sprite), the Menu list's own `open`/`close` (a submenu opened by hover was
silent before too), Placard `click`/`open`/`close`, RadioInput `change`, and
every event the table above does not list. The flash class and its keyframes
(`classicyMenuItemFlashKeyframes`) are in Platinum's `_Menu.scss`, in
`classicy.package`.

Behavior that follows from the move:

- **A component with no package hooks is silent.** A component rendered while
  only `CLASSICY_FALLBACK_APPEARANCE_PACKAGE` applies (no package registered:
  a lone-component test that never imports `@classicy/appearance-platinum`, or a host
  that never loads Platinum), or under a package whose hooks map nothing,
  plays no feedback sounds. Rendering `ClassicyDesktop` does not register
  Platinum: import it (in the repo's tests, `@/__tests__/withPlatinum`).
- **A menu with no package flash does not flash.** Under a package whose
  MenuItem `press` returns no decoration (or with no package hooks), a chosen
  item gets no flash class. In a body-level portal outside every
  `.classicyDesktop`, Platinum's class is set but no package CSS animates it.
  Either way the item's action runs, once, through the 400 ms fallback.
- **Error beeps and the boot sound stay in Classicy.** `ClassicySoundPlayError`
  (Window, Alert, Assistant) follows the alert sound preference, and the
  startup screen plays `ClassicyBoot`; both are behavior, not look, and no
  package can change them.

Storybook shows the hook surface: every wired component's
**AppearanceHooks** story renders it under the `storybook-probe` package
(`storybook/.storybook/ClassicyAppearanceProbe.tsx`), which the probe
registers on mount and unregisters on unmount, so no other story (the
Appearance Manager's Packages tab included) lists it. Platinum's CSS is off
there, every decorated root is outlined, and every event is logged in the
Actions panel. Under the probe the structure holds (the window control
boxes keep their size and their `::before`/`::after` layers, the menu
dividers their full width; story 0088-sz9), and package-owned art and glyphs
(the stripes, glyphs and arrows, the tab outline, the placard ▾, the menu
check) are absent by design: they are Platinum's look, not the component's
(ruling E23).

#### System 7

`@classicy/appearance-system7` (`packages/appearance/system7/`) is the second
Appearance Package: System 7.5 in black and white and in color. It is built
the way a third-party package would be (it reaches the core only as
`@classicy/classicy`; `System7SourceImports.test.ts`), and it is the worked
example of the capabilities 3.5 added for it. Install and import it like
Platinum (§1); its README lists what it ships.

- **Themes.** `system7` ("System 7", the package's defaults: every color
  black or white, `assetVariant: "bw"`, `dither.tileSize: 2`) and
  `system7-color` ("System 7 Color": the Standard window colors from System
  7.5's `wctb`/`cctb` tables, no variant, `dither.tileSize: 0`). Both set
  `sound.pack: "system7"` and the optional knobs `menuBar.bandBorders: 9`
  (a 20-row band at its 11-pixel control size, following the Metrics tab)
  and `uiText.smallFontSize: 9` (9 px small text, System 7's small size;
  "Package knob families"). Layout: grow box bottom right, menu bar on the
  screen, icon grid from the top right, and `window.centering:
  "wholePixel"`, so a centered alert or dialog lands on whole pixels (as
  Platinum's does).
- **A raised UI size** (the Fonts tab; chrome-round7 Part B, the owner's
  ruling of 2026-12-03). System 7.5 had no system font size, so each of
  its text-bearing rows is a knob measured at Chicago 12; each grows from
  that knob by as much as the text's line, `--ui-font-line-height`, passes
  `control.staticTextHeight` (16): `grown($knob)` in
  `styles/_uiSize.scss`, 0 at the UI size 12. The rows: the window title
  bar (`window.titleBarHeight`, every reader in `_Window.scss` and
  `_Dialog.scss`; the stripes laid `left center`, centered like the boxes),
  the menu bar's title line (`menuBar.lineHeight`; the band follows
  `--menu-bar-height`), menu items and image items (`menuItem.height`,
  `lineHeight`), the pop-up (`popUpMenu.height`, its triangle centered by
  equal `popUpMenu.arrowTop` margins) and its list's rows, push buttons
  (`--button-height`, `pushButton.lineHeight`), edit fields
  (`--edit-field-height`), list rows (`listBox.rowHeight`) and small tabs
  (`--tab-height`; their label is Chicago at the UI size, so the base
  sheet's compact-size floor does not hold it). The date and time fields'
  digits are max(`textField.pickerFontSize`, 13.333 px, the size a browser
  gives a field and what they drew at 12; the UI size), and Easy Open's
  group title is set in its labels' small type, `--ui-font-size-small`
  (9 at every size; the caption size, also 9, at 12). A window's title
  and a pop-up's value are clipped boxes whose ChicagoFLF ink passes the
  line they are set on (descenders, accented capitals, a glyph's ends);
  each is set in a box that holds that ink and never passes the part it
  sits in (chrome-round9). A title's box takes `$title-ink-room`, 0.2 em,
  of padding on every side at every UI size, given back as a negative
  margin, so it lays out, places and cuts its text short as before
  (`title-holds-its-ink`); its title area keeps its own clip, the line's
  top `max(titleBar.titleTop, 0.15 em)` under the area's top
  (`$title-line-top`: 2 through 13, lower once an accented capital would
  pass the area) and the bar's growth under it. This is the owner's ruling
  of 2026-12-03, "Let the title box grow": at the UI size 12 a title draws
  its descenders' last rows and its accented capitals' tops, which it cut
  before, and nothing else at 12 changes: the bar keeps its 19 rows, every
  window its size (Chromium 377x140, 482x249, 449x415, 462x175, 362x252;
  Firefox 381x142, 482x250, 448x414, 462x175, 362x252, Easy Open,
  the Appearance Manager, Date & Time, Find File and the Control Strip
  panel), and the rest of System 7 is pixel-identical. A pop-up's value
  fills its frame's interior at a raised size, its line centered in it
  (`pop-up-value-line()`, the items' line, the growth and the two rows the
  line left, 0 more at 12), and takes `$pop-up-value-side-room`, 0.05 em,
  past its ends inside the button, so neither its ink nor the pointer's
  target passes the frame: a click beside a pop-up reaches the control
  there (Find File's tabs, Date & Time's little arrows and buttons).
  Standard File's value, a row lower than a plain pop-up's at 12
  (`fileDialog.popUpContentDrop`), drops no further at a raised size,
  where the centered line has already lowered it. At 12 a value draws as
  captured, 14 rows at the interior's top, pixel-identical as the ruling
  keeps everything but the title, so Chromium still cuts a descender's
  last, antialiased row there ("y" in "System 7"; Firefox cuts none)
  (`system7RaisedUiSize.css.test.ts`).
- **Per-theme variants** (§5). Icons and system art register a color base
  tree and a `bw` variant tree under `system7`; the 1-bit theme selects
  `bw`, and a key the variant lacks falls back to the base. Cursors are one
  set for both themes, with hotspots (`{ src, hotspot }`, §5 "CSS
  variables").
- **Standard File, the Application menu, the list view** (story 0214-c61,
  the 7.5.5 captures). Layout `fileDialog: { frame: "fixed", navigation:
  "flat", saveName: "selected" }` and the `fileDialog` knobs (`width`,
  `height`; `popUpLeft`/`Top`/`Width`,
  `volumeLeft`/`Top`/`Gap`/`LineHeight`/`IconDrop`/`Condense` (the disk's
  name condensed a pixel a character, as Standard File draws it),
  `listLeft`/`Top`/`Width`/`Height`,
  `buttonsLeft`, `buttonWidth`, `ejectTop`, `desktopTop`, `dividerTop`,
  `dividerWidth`, `cancelTop`, `openTop`, `filterLeft`/`Top`, the list's
  `listRowHeight`/`listRowInset`/`listIconGap`, the pop-up's `popUpTail`
  (5: six pixels from the name's ink to the triangle) and
  `popUpContentDrop` (1: its icon and name a row lower than a plain
  pop-up's), and the Save box's `save*` counterparts with `saveNew*`,
  `newGlyphGap`/`newGlyphRaise`: px from the inside of the box's inner
  line) place Standard File's parts (`_FileDialog.scss`; the folder pop-up
  centered over the list with an odd pixel of room on its right, as 7.5
  rounds it); a folder row draws Standard File's own folder
  (`fileDialogFolderIcon`, two rows higher than the Finder's), and a file
  a Save box dims has its icon dimmed too (`iconDimming.disabledItem`); the
  Save box opens with its default name selected, the field's whole line
  highlighted (its `selected` state); the
  Application menu's title is the front app's small icon alone
  (`menuBar.switcherTitleStart`/`End` 9, `menuBar.endInset` 6), inverted
  while open in 1-bit (`menuBar.titleArtInvert`), its menu right-aligned
  under it, a hidden application's icon dimmed (the checker in 1-bit; in
  color by the package's `iconDimming` rule, §8 "Icon dimming", with
  `menuItem.hiddenIconOpacity`/`hiddenIconOpacityScale` as the fallback
  opacity; Platinum declares Mac OS 8.5's 16-bit blend instead, its
  fallback 0.42 opacity); list rows are white, 18 px apart
  (`fileBrowserList.rowPadding` 1, no row lines), each row's parts placed
  by System 7's own `fileBrowserList` knobs, read only by its stylesheet
  (`disclosureWidth` 15 and `disclosureTop` 4, the triangle's gutter;
  `iconStart` 7 and `iconEnd` 10, either side of the icon), the name in the
  desktop label's 12-row box (`iconLabel.height`, `textTop`, `pad`); its
  column titles sit above the list, over the window's vertical bar (layout
  `fileBrowser.listColumnTitles: "aboveList"`), in a white band
  `headerStrip.height` tall over the double rule the window header gives up,
  the sorted one underlined with no triangle, the name column's
  `fileBrowserList.titleInset` (1) into the names' boxes and every title
  `headerStrip.titleDrop` (1) below the band's middle. The underline is a
  box, not a `text-decoration`, so no engine's underline metrics move it:
  `headerStrip.underline` (1) thick, `headerStrip.underlineTop` (12) below
  the top of its title's line box, which is the header strip's height. A
  list with nothing scrolling above it to hold the titles (a modal's
  contents) draws them the same way in its own header row; small text is
  Geneva (`typography.uiSmall`).
- **The desktop and the menu bar** (story 0216-1im). The desktop icons sit
  on 7.5's rows (the optional knobs `desktopIconGrid.rowGap: 20` and
  `top: 28`, "Package knob families"); the screen's bottom corners are
  rounded in black like its top ones, by a layer over the desktop (above
  windows, menus and the Control Strip, under the startup screen, no
  pointer events); the Help title's box overlaps the Application title's by
  `menuBar.titleOverlap`, as the application's titles overlap; the clock
  drops the core's margin after it and pads its end by `menuBar.clockEnd`
  (1), so its last ink sits two pixels before Help's box. A keyboard-current
  menu item is inverted, as a tracked one, with no focus ring. A pull-down
  with no room on the right (the Help menu, at the bar's right end) hangs
  with its frame's right edge on its title's right edge, as 7.5's does
  (§4.5 "Where menus open": the core flips it, `classicySubMenuFlipLeft`,
  and the package's own rule places it, `right: 0`).
- **Dimmed controls, group boxes, lists** (story 0218-ll9, the 7.5
  captures). Dimmed, a checkbox's frame and a radio button's circle stay
  black (only the mark and the label dim); a pop-up's frame, shadow and
  triangle are masks over the package's dimmed pattern (`dimmed-pattern()`
  in `src/styles/_pixel.scss`: black where x + y is odd from the window's
  content origin, at both depths, as Memory's 1-bit and color captures
  draw Apple's dimmed pop-up), and its text goes through the same black
  checker (`dimmed-checker`); a slider
  loses its channel's checker band and goes through a 2 x 2 checker in
  black at both depths. The primary group box's dots are one checker on a
  `::before` layer masked to the frame's ring,
  and its title (the primary kind's only, `.classicyControlGroupFieldsetPrimary >
  .classicyControlGroupLegend`) drops the leading `groupBox.titlePad`, moved on by
  as much; the secondary, solid kind keeps the pad on both sides.
  A list row's text is lifted `listBox.textLift` (1) above centered.
- **Dither phase** (story 0219-c62). Every pattern a part is dimmed or
  dotted with lies from the window's content origin (outside a window, the
  desktop's corner, the screen's), as 7.5 laid them from the window's port,
  so a part keeps the window's phase wherever it and its window sit. Its
  layout declares `patternOrigin: { ControlGroup, PopUpMenu, Separator,
  Slider: "window" }` and names by selector in `patternOrigin.elements`
  every other element its stylesheet dims through the core's dither or a
  pattern of its own (dimmed labels, links, menu titles and items, field
  text, list rows, push buttons and their default ring, bevel buttons,
  little arrows, the hidden application's menu icon, Standard File's
  divider; `system7.css.test.ts` pins that every rule reading the origin
  reads it on a published element). QuickDraw's arithmetic gives two phases
  from the origin (`_pixel.scss`, `$dim-x`/`$dim-y` and `$rule-x`/`$rule-y`):
  the standard gray pen inks where x + y is even, so a dotted rule (the
  Views and Sound panels' group boxes, Date & Time's and Standard File's
  separators, the menus' dividers) is even, and dimming by erasing through
  the gray leaves the ink where it is odd, so a dimmed part (Memory's
  pop-up and slider, Clock Options' and Standard File's dimmed text, the
  menus' dimmed titles, items and hidden icon, the Chooser's dimmed OK ring,
  ports of both parities) is odd; a dimmed pop-up is the black checker in
  color too (Memory; Clock Options' gray pop-ups are its own drawing).
  The captures that differ draw by position, not
  through the pen: dots laid from a part's own start (Memory's y 115
  separator, the Chooser's color divider, Clock Options' group boxes) or a
  frame drawn with the pen rather than dimmed (Clock Options' dimmed pop-up
  frames and menu-bar Finder icon). A dimmed mixed checkbox's dash takes the
  dimmed phase; a dimmed checked checkbox's X keeps its checker at the
  box's corner: HIG p.207 dots both diagonals, which no fixed phase can, and
  no capture shows one. The scroll tracks' dots keep the window's phase too
  (`scrollBar.patternOrigin`).
- **Small icons** (§5). Exported icons are `{ src, small }` leaves: the 32 px
  image, and the 16 px one where System 7 had both sizes.
- **Alert sounds** (§10). The `system7` pack declares six `alerts` (Droplet,
  Indigo, Quack, Simple Beep, Sosumi, Wild Eep) with `defaultAlert:
  "ClassicyAlertSimpleBeep"`, so the Sound tab lists those six under System 7.
  Simple Beep is rendered from its square-wave synthesizer commands in the
  waveform the 7.5.5 Sound Manager was recorded playing (an 8-bit square),
  8-bit at 22,050 Hz.
- **Dither vocabulary** ("Dither vocabulary", below): dimmed menu items,
  labels and controls, and menu dividers, through
  `@classicy/classicy/scss/dither`, in a dedicated dim ink
  (`--color-theme-06`: black in the 1-bit theme, gray in color).
- **Scroll bars** (§4.0.1): it draws `ClassicyScrollArea`'s parts, and fixes
  the scroll box's length (equal `min-*`/`max-*` lengths along the bar). Its
  layout declares `scrollBar.thumbDrag: "onRelease"`: a dragged box stays
  put while its outline follows the pointer (a black ring under the
  track's dots, matching `*-scrollbox-dragging.png`), snapping back past
  `scrollBar.snapBack` (24 px past the bar's own pixels on any side, as
  7.5.5's scroll bars were measured; HIG p.165 gives "a little more than
  the width of the scroll box"), `scrollBar.fitsBars: "shown"`: document windows and
  list boxes keep their bars, hollow, while the content fits (HIG p.160),
  and `scrollBar.patternOrigin: "window"`: the track's 25% dots are laid
  from the window's content origin, the same phase in every window
  wherever it lies, as the 7.5 captures draw them.
- **Title bars.** The title and its gap in the stripes are centered on the
  whole bar whatever boxes it has (a window with a close box and no zoom
  box included, as Find File and the control panels are), an odd pixel of
  room going to the right, as 7.5 rounds it.
- **Dialog knobs.** `dialog.alertMaxWidth` 324 (SimpleText's save-changes
  alert, 370 px outside, its message wrapped as 7.5 wraps it),
  `button.minWidth` 60 (SimpleText's Save and Cancel), a push button's
  label centered as QuickDraw centered it (an odd pixel of room on its
  right: `pushButton.labelShift` 0.5 moves half a pixel of the spacing
  class's left padding to the right, the sum and so a label-sized button's
  width unchanged, so a plain label and one wrapped in an inline,
  inline-block or block child are placed alike; a host that sets its own
  padding gets it exactly), and an alert's label and message on one 16 px
  pitch.
- **Alerts** (HIG p.201). The buttons that are neither the default nor
  Cancel (Don't Save) go first, by `order: -1` on `[data-classicy-role=
  other]`, the first `alertLayout.otherButtonInset` (73 px) from the inner
  line, under the message text, and the last takes the free room, so Cancel
  and the default button stay at the lower right, apart from it. A help
  button (System 7's alerts had none) is kept, pinned at the far left
  (`order: -2`); beside a Don't Save it takes no room and Don't Save follows
  it, keyed on the button row's `classicyAlertButtonsHaveHelp` and
  `classicyAlertButtonsHaveOther`, which `ClassicyAlert` sets from its
  buttons (no `:has()`, so Firefox 113 and later).
- **No `:has()` for a look Firefox 113–120 needs.** The chosen tab (its
  wrapper's `selected`), an Application or Apple menu item's 18 px row and
  the open 1-bit Apple and Help titles' inversion (`classicyMenuItemHasImage`,
  which `ClassicyMenu` sets on an item whose title holds an image, from
  `icon` or `image`), the dimmed little arrows' frame (`classicyLittleArrows`
  `disabled`) and the pressed radio button (the input draws the two-pixel
  ring over the wrapper's circle on its own `:active`, under the mark it
  shows unpressed) are keyed on plain classes. The only `:has()` rules left
  in System 7's sheet are the window menu bar's and the menu bar's, each a
  twin of a plain rule (`ClassicyBrowserFloor.repo.test.ts` holds every
  compiled sheet to that).
- **Dialogs.** The modal double frame (HIG p.190), with no title bar on a
  fixed modal, and a `dialogFrame.inset` (13 px, HIG p.196) on every modal's
  inner area except one marked `classicyWindowContentsSelfPadded` (§4.1),
  whose content pads itself: alerts, the input and keyboard-equivalent
  dialogs and dialog-layout forms. Keyed on the class, not `:has()`, so
  Firefox 113–120 gives them one inset too.
- **Small structural hooks**: `classicyWindowModalFixed` (a fixed modal has
  no title bar; the FixedModal story is a `modal movable={false}` window,
  Standard File's Open dialog, so it neither beeps nor takes the error
  scrim), the pop-up's `open` state (the triangle hides and the label
  inverts while the menu is open) and the `helpMenuTitle` art (the Help menu
  is System 7's balloon glyph).
- **Hooks**: `system7AppearanceHooks` decorates a pressed menu item with
  `classicyMenuItemFlash` and an inline `animationIterationCount: 3` (the
  blink: three cycles of 40 ms back to black on white and 40 ms inverted,
  240 ms in all, System 7's default count, General Controls' Menu Blinking)
  and plays no sound: System 7 had no interface feedback sounds.
- **Screen savers.** Platinum's twelve, offered under both packages
  (`packages: ["platinum", "system7"]`), Bouncing Ball by default (§11).
- **Tabs.** System 7.5 had no tab control; System 7's tabs are drawn from
  its own vocabulary (1 px black lines on white), not copied from an
  original.

**The Platinum boundary.** The saver source stays in Platinum's
`src/screenSavers/`. The design's rule, "the only Platinum path System 7 may
import is the saver registration module", covers that module and its SCSS
index together: System 7's `src/index.ts` imports
`../../platinum/src/screenSavers/platinumScreenSavers` (for its side effect;
nothing of it is re-exported, so System 7's declarations never reference
Platinum's files), and its `src/styles/_screenSavers.scss` loads
`screenSavers/_platinumScreenSavers.scss`, the index that lists the twelve
saver partials once, then adds System 7's own reduced-motion pause rule.
Nothing else of Platinum's is reachable: not its mixins, its hooks, its logo
registry module on its own, a saver partial on its own, or
`pkg:@classicy/appearance-platinum/scss/*`; `System7SourceImports.test.ts`
pins both halves. Because the partials ship in neither tarball,
`@classicy/appearance-system7/scss/system7` is not for host compilation; the
sheet ships compiled.

**Beside Platinum.** A host may load both. Both bundles evaluate the saver
registration module, so the twelve ids register twice with equal
definitions (the registry replaces each in place), and the Logo saver's
image registry keeps its state on `globalThis`
(`Symbol.for("@classicy/screen-saver-logos@1")`), so both copies share one
list, and one record of the stock logos whose missing icon was logged, so
each warning shows once. Mixing versions of the two Appearance Packages is unsupported: an
older Platinum can re-register the savers under `platinum` only, or keep its
own logo registry, which then diverges from System 7's.

#### Windows 98

`@classicy/appearance-windows98` (`packages/appearance/windows98/`) is the
third Appearance Package: Windows 95 and 98, as 98.css, os-gui and React95
re-create them, and, through its layout, the Windows 95/98 shell (plan
0020-w98): a taskbar where Mac OS draws its menu bar and Control Strip,
and a menu bar in each window. It is built as a third-party
package would be (it reaches the core only as `@classicy/classicy`, and
nothing of Platinum's or System 7's; `Windows98SourceImports.test.ts`). It
registers Windows 98 Second Edition's own icons and system art, read from
the Windows 98 SE CD (`docs/windows98-asset-inventory.md` maps every key to
its resource), its cursors (USER.EXE's), its interface font (98.css's
recreation of MS Sans Serif, CC BY-SA 3.0), Windows 98's names for the
bundled apps, the Trash and the startup disk, its wallpapers and desktop
patterns, and its screen savers; the glyphs Windows drew in the scheme's
colors stay pixel art drawn from theme tokens. Install and import it like Platinum (§1); its
README lists what it ships and every asset's source.

- **Themes.** Thirty-four, every one `package: "windows98"`, `sound.pack:
  "windows98"`, no `assetVariant`, `dither.tileSize: 0`: the thirty-three
  color schemes of Windows 98 Second Edition's Display control panel, each
  read from the scheme its `SHELL2.INF` writes (`[schemes.reg]`, under
  `HKCU\Control Panel\Appearance\Schemes`: a NONCLIENTMETRICS, the icon
  font and 29 COLORREFs), named exactly as Windows 98 names them, and
  `windows95` ("Windows 95"). The order is the Display control panel's
  (a sorted combo box) after `windows98` ("Windows Standard", the defaults)
  and `windows95`: Brick, Desert, Eggplant, the twelve High Contrast schemes
  (`windows98HighContrast1`, `…1Large`, `…1ExtraLarge`, the same for `2`,
  `Black` and `White`), Lilac, Lilac (large), Maple, Marine (high color),
  Plum (high color), Pumpkin (large), Rainy Day, Red, White, and Blue (VGA),
  Rose, Rose (large), Slate, Spruce, Storm (VGA), Teal (VGA), Wheat, Windows
  Standard (extra large) (`windows98ExtraLarge`) and (large)
  (`windows98Large`); every id 3.7 shipped is kept, so a saved choice still
  resolves. Each scheme maps its colors as Windows draws them: `system`
  ButtonHilight, ButtonLight, ButtonFace, the mid gray between ButtonFace
  and ButtonShadow, ButtonShadow, the one between ButtonShadow and
  ButtonDkShadow, ButtonDkShadow; `window.document` Window, `black`
  WindowText, `window.border` and `outline` WindowFrame, `highlight`
  Hilight (its tints and shades in `theme`), `window.title` TitleText,
  `desktop.backgroundColor` Background; the rest in the package colors
  (below). The named schemes' captions are flat, as the INF stores them;
  Windows Standard and its two sizes keep USER's built-in 0 0 128 → 16 132
  208 and 128 128 128 → 181 181 181 gradients, which a fresh Windows 98
  draws. Windows 95 keeps the palette it shipped with (Windows Standard's
  with ButtonLight on the face, flat captions) and takes Windows Standard's
  metrics and fonts. The metrics are the scheme's: `window.scrollbarSize`
  (iScrollWidth), `window.titleBarHeight` (iCaptionHeight),
  `titleBar.buttonWidth`/`buttonHeight` (SM_CXSIZE − 2 by SM_CYSIZE − 4,
  Wine's caption buttons), `window.utilityTitleBarHeight`
  (iSmCaptionHeight), `menuBar.titleHeight` (iMenuHeight), `sizingBorder.width`
  (iBorderWidth) and `sizingBorder.frame` (SM_CXFRAME, 3 plus it, which the
  stylesheet sets as each window's `--window-frame-inset`, so the frame's
  padding, edges, grip, drag band, keyboard sizing and the taskbar's
  Cascade step follow it), `titleBar.markUnit` (2 in a caption button 24
  or more tall, where the marks are drawn at twice their size, else 1),
  `titleBar.gap` (1: SM_CYCAPTION's last row) and `utilityTitleBar`'s
  11 x 11 tool-window Close in every scheme (Wine's `draw_close_button`);
  the fonts the scheme's caption, small caption, menu,
  message box and icon fonts (`typography.families`, "Package font
  families"; the icon font's size `desktop.iconFontSize`): Arial and Times
  New Roman where Windows 98 names them; MS Sans Serif, a bitmap face, at
  the size GDI draws it (the largest of its 11, 13, 16, 18, 24 and 32 px
  faces at or under the request, 11 for any smaller), the package's two
  pixel faces named only at 11 px, their one cut, `"R95 Sans Serif"` first
  and `"Pixelated MS Sans Serif"` second. The UI font stays 11 px MS Sans Serif in
  every scheme (`"R95 Sans Serif"` and `"Pixelated MS Sans Serif"`, the
  package's own faces, then MS Sans Serif, Microsoft Sans Serif, Tahoma, Arial; Fixedsys, Lucida Console,
  Courier New for monospaced text, which the host supplies): a dialog's font is its template's, not the scheme's. The desktop
  labels are white, black on High Contrast White's white desktop.
- **Color families** ("Package color families"): `titleBar` (`active`,
  `activeGradient`, `inactive`, `inactiveGradient`, `text`, `inactiveText`:
  ActiveTitle, GradientActiveTitle, InactiveTitle, GradientInactiveTitle,
  TitleText, InactiveTitleText), `selection` (`text`: HilightText),
  `tooltip` (`face`, `text`: InfoWindow, InfoText, each scheme's own: Brick's
  dark red on its pale face, Plum's, Marine's), `desktop` (`text`: the
  desktop labels'), `text` (`button`, `gray`: ButtonText, the ink of buttons,
  menus, tabs and arrows, and GrayText, disabled text; High Contrast #1's
  ButtonText is white beside its yellow WindowText, every High Contrast
  GrayText green), `scrollBar` (`track`: Scrollbar), `sizingBorder`
  (`active`, `inactive`: ActiveBorder and InactiveBorder, High Contrast
  Black's yellow and green), `startMenu` (`banner`, `bannerGradient`,
  `bannerText`: the Start menu banner's blue, navy and white, the same in
  every theme, as Windows 98 SE's banner bitmap, explorer.exe bitmap 157,
  was under every scheme), the Windows colors no palette slot holds,
  editable in the Colors tab. Every stylesheet read carries a `--color-*`
  fallback. A disabled control's glyph (DFCS_INACTIVE) and a disabled
  button's label (DSS_DISABLED) are embossed in ButtonShadow, not GrayText.
- **Knob families** ("Package knob families"): `pixel` (`unit`, the
  pixel-art grid), `titleBar` (button width and height, the gap before
  Close, the end, icon and text insets, the gap below), `pushButton`,
  `checkbox`, `radio`, `popUp`, `field` (`height`, every single-line field's,
  21: Windows' edit and combo box height, plus the text's padding),
  `tabControl` (`height`, a tab's, 21; the radius, lift and padding),
  `progressBar` (block width and gap, the stripe, the inset), `tooltip` (`paddingX`, `paddingY` and `pointerOffset`, 20: a ToolTip at the pointer stands that far under its hot spot; `shadow`, 6: how far right and down What's This?'s pop-up casts its shadow, Figure 12.3),
  `menuItem`, `menuBar` (`titleHeight`, 18: a window menu bar's titles,
  which the band draws over a row of ButtonFace, 19 px in all, as ReactOS's
  `MENU_MenuBarCalcSize` and `IntDrawMenuBarTemp` lay out a menu bar and
  Windows 98 SE draws it: `SM_CYMENU`;
  the titles in the scheme's menu font and MenuText; the core's derived
  `--window-menu-bar-height` is 21, and a host's
  `--classicy-window-menu-bar-height` still wins), `taskbar` (the
  taskbar's sizes, which only the package's stylesheet reads, the core's
  band being the bar's measured height: `height` 27, `buttonHeight` 22,
  SM_CYSIZE 18 plus two edges, the Start button, the window buttons and
  the status area 2 px under the bar's one-row edge (ButtonHilight, as
  Windows 98 SE draws it) and 2 px above its bottom; `startButtonWidth` 54, the Start button's least width;
  `startGap` 4, SM_CXSIZEFRAME, before the window buttons, where ReactOS's
  explorer places the task band; `buttonMaxWidth` 160, SM_CXMINIMIZED, and
  `buttonMinWidth` 22, SM_CXSIZE plus two edges, a window button's widest
  and narrowest, `buttonGap` 3, comctl32's BUTTON_SPACINGX, between them
  (ReactOS `UpdateButtonsSize`); `buttonPaddingX` 3 and `iconGap` 3, a
  button's icon from its left side and from its label; `trayIconSize` 16
  and `trayIconPitch` 20, the status area's icons and their cells, two
  pixels each side as explorer's `ICON_BORDER` has them; `trayPaddingX` 3,
  inside the status area's ends; `clockPaddingX` 5, ReactOS's
  `TRAY_CLOCK_WND_SPACING_X`; the pitch and padding read from Figure
  10.2, the rest from Wine and ReactOS; `quickLaunchButtonWidth` 23, a
  Quick Launch button, a 16-pixel icon and comctl32's toolbar padding
  `DEFPAD_CX` 7; `gripperWidth` 3, `gripperInset` 2 and `gripperGap` 4, a
  band's gripper as comctl32's rebar draws it (`GRIPPER_WIDTH`,
  `REBAR_PRE_GRIPPER`, also its inset from the row's top and bottom, and
  `REBAR_ALWAYS_SPACE`); `bandEndGap` 4, `REBAR_POST_CHILD`, after Quick
  Launch's last button; the window buttons' up/down control is
  `--window-scrollbar-size` wide, SM_CXVSCROLL), `startMenu` (the Start menu's
  sizes, which only the package's stylesheet reads: `bannerWidth` 21, the
  banner bitmap's width; `bannerFontSize` 18, its letters' 10-pixel x-height
  and 13-pixel ascenders; `bannerInset` 5, the text's start above the
  banner's foot; `itemHeight` 32 and `iconSize` 32, the first level's rows
  and their large icons; `iconInset` 2 and `iconGap` 9, an icon from the
  banner and from its label's box, as Windows 98 SE measures), `shellDialog` (the shell's Shut Down, Run and
  Log Off dialogs, plan 0020-w98 E2, which only the package's stylesheet
  reads: Windows 98 SE's shell32 templates 1065, 1003 and 1071 in dialog
  units at MS Sans Serif 8, a horizontal unit 1.5 px and a vertical one
  1.625, MulDiv-rounded: `shutDownWidth` 317, `runWidth` 341 and
  `logOffWidth` 282, 211, 227 and 188 units; `top` 7, the icon and the text
  at y 11 units (18 px) below the dialog margin; `shutDownBodyGap` 14 and
  `runBodyGap` 11, the text at x 38 and 36 units beside the 32 px icon;
  `promptGap` 13, `optionHeight` 16 and `optionGap` 3, Shut Down's choices
  from y 27 units, ten units tall twelve apart; `shutDownButtonsGap` 18,
  `shutDownButtonsInset` 48, `shutDownButtonWidth` 78 and `shutDownBottom`
  8, OK and Cancel 52 units wide from x 39 units under the choices,
  `buttonGap` 6 (four units) apart; `runFieldGap` 10 and `runButtonsGap`
  21, the Open box at y 37 units and the buttons at y 63, `runButtonWidth`
  75 and `runBottom` 13; `logOffTop` 10, `logOffSide` 12, `logOffBodyGap`
  30, `logOffPromptTop` 14, `logOffButtonsGap` 20, `logOffButtonsInset` 62,
  `logOffButtonWidth` 65, `logOffButtonGap` 10 and `logOffBottom` 13, Log
  Off's icon at (8, 6) units, its question at (49, 15) and Yes and No 43
  units wide from (49, 38)), `menu` (`popUpMaxHeight`, 106: a drop-down's
  open list eight 13-px rows and its line, the WIG's three to eight items),
  `dialog` (`alertMaxWidth` and `inputMaxWidth`, 415: the core's structural
  family set to the WIG's largest secondary window, 234 dialog base units,
  so a message box or input dialog never grows to the core's 460; the
  package declares no `menuFrame`, its menu frame being `window-frame` from
  `--window-border-size`),
  `appleGuide` (`headerFontSize` and `bodyFontSize`, 11: the core's
  structural family's two type sizes at MS Sans Serif 8, so the Help topic
  window's title band and topic read at the system font's size, where the
  floor's, Platinum's, are 13 and 14; its other keys the floor's),
  `listBox` (`rowHeight`, 13: the 8-point MS Sans Serif row), `toolbar`
  (`buttonWidth`/`buttonHeight`, 24 x 22, and `largeButtonWidth`/
  `largeButtonHeight`, 32 x 30: the WIG's two toolbar button sizes, for a
  medium or small and a large ClassicyButtonToolbar; and `restBevel`, the
  rest bevel's ring width: 0, the flat TBSTYLE_FLAT button, in every
  Windows 98 scheme, 1, the raised one, in Windows 95's, Figure 7.34),
  `slider`, `growBox`, `utilityTitleBar`,
  `desktopLabel` (`shadow`, the desktop labels' text shadow offset, 1; 0
  sends the shadow out of the desktop, the stock Windows 98 label),
  `scrollBar` (`solidTrack`: 1 where ButtonHilight is not Window, the track
  then the solid Scrollbar brush, Wine's DEFWND_ControlColor; 0 the 50%
  checker), `taskbar.solidActive` (the same switch for the active task
  button: comctl32's `TAB_EraseTabInterior` fills a selected TCS_BUTTONS
  item with the checker only where ButtonHilight is Window, else with
  Scrollbar), `sizingBorder` (`width`, iBorderWidth: 1, 2 in Rose (large), 6
  or 7 in the large High Contrast schemes, the band of ActiveBorder or
  InactiveBorder between the window's edge and its last ring of ButtonFace;
  `frame`, SM_CXFRAME) and `menuBar` (`titleHeight`,
  iMenuHeight: 18, up to 38), the last two read by the window frame and the
  menu bar, and `desktopIconGrid` (`rowGap` and `columnGap` 43: Windows'
  75 px IconSpacing over a 32 px icon); `knobs`, and so the Options tab,
  covers `titleBar` (its button sizes up to 40), `progressBar`, `field`,
  `popUp` (`height`), `tabControl`, `desktopLabel`, `toolbar` (`restBevel`,
  "Raised buttons") and `scrollBar` (`solidTrack`, "Solid track"). Layout: the shell,
  `menuBar.placement: "window"`, `taskbar: { startLabel: "Start",
  startBanner: { title: "Windows", edition: "98" } }` and `window: {
  collapse: "minimize" }`: no menu bar crosses the top of the screen (the
  screen bar is headless and `--menu-bar-height` is 0; it still dispatches
  keyboard equivalents), each window with an `appMenu` draws its own bar,
  ending with one Help menu (the system's items, the registered and the
  app's own, then "About <name>"; WIG Ch.7 "The Help Menu", p.99; §8,
  "Window menu bars"), and a
  `ClassicyTaskbar` (§4.7) runs along the bottom in the Control Strip's
  place: the Start button, labelled "Start", whose menu (About This
  Computer, Programs, Settings ▸ Control Panel and the balloon toggle,
  Help, Empty Trash…, Reset PRAM…) carries the banner "Windows" "98",
  CTRL+ESC opening it too; a button per open primary window; and the status
  area, the Control Strip's modules (Sound, Screen Saver, Appearance and
  any a host registers) as notification icons, then the menu bar
  extensions and the clock (WIG Ch.3 "The Taskbar", "The Start Button",
  "Window Buttons" and "The Status Area", pp.15–16, Figure 3.1; Ch.10
  "Taskbar Integration", pp.211–212); the taskbar's measured height is the
  band windows, Clean Up and every menu keep above. Minimize sends a
  primary window to its taskbar button, which brings it back (a palette
  goes with its app's last window, a dialog has no Minimize), and focus
  passes to the next window on screen (WIG Ch.6 "Minimizing Windows",
  p.85; §4.1, "Minimize"); the same stored `collapsed` flag is WindowShade
  under Platinum and System 7, so nothing is lost on a switch. Grow box
  bottom right, the menu bars' `idleTimeoutMs: 0` (an open menu stays until
  the next click), `menu: { keys: "windows", submenuDelayMs: 400, disabledItems:
  "browse", accessKeys: "auto", shortcutSpelling: "names", emptySubmenus:
  "placeholder" }` (the menus take Windows' keyboard, a cascading menu opens
  and closes on Windows' 400 ms time-out, a pop-up menu's on hover too, the
  keyboard browses dimmed items,
  every menu title, item, label of a focusable control and push button
  (OK and Cancel excepted) takes an access key, underlined by `_Menu.scss`,
  `_TextField.scss` (labels, a check box's and an option button's among
  them), `_Button.scss` and `_Tabs.scss` (a tab given one) (`b.access-key`:
  a pixel thick, a pixel below the baseline, as `DrawText` draws a prefixed
  character), so Alt+F opens File, Alt alone activates the bar and Alt and
  a control's key reaches it, ahead of any ⌥ chord, the bundled menus and
  message boxes carrying Windows 98's own letters (Cu&t, Select &All,
  &Yes, &No, &Retry), a menu's shortcuts read "Ctrl+Backspace" and
  "Ctrl+X", the Edit menu's Clear "Del", and an empty submenu shows a
  dimmed "(Empty)"), icon grid
  from the top left, `window.centering:
  "wholePixel"` (a centered alert or dialog lands on whole pixels, as under
  System 7, so its pixel-grid bevels stay sharp), `scrollBar.fitsBars:
  "shown"`, a window's bars drawn, disabled, where its content fits, as
  Windows kept them, `scrollBar.liveSnapBack: true` with `snapBackScale:
  { across: 8, along: 2 }` (a dragged scroll box snaps back, the document
  with it, while the pointer is more than 128 px to the side of a 16-px bar
  or 32 px past its ends, and follows again on return, WIG Ch.6 "Scroll
  Box", p.89; Wine's `point_in_scroll_rect`), and `fileDialog: { frame: "movable", navigation:
  "flat", saveName: "selected", listFlow: "columns" }`: the Open and Save As
  boxes titled and movable, one folder at a time under the path pop-up
  (Windows' Look in), the list flowing in columns as the list view's List
  mode (Left and Right move a column), Save As opening with the name selected
  (WIG Ch.8, Figures 8.6 and 8.7), `fileBrowser.keys: "windows"` (the icon
  view's Shift ranges, the rectangle two icons span, Control toggles,
  Control-Shift setting the range to the anchor's state, a selection
  rectangle adding with Shift and toggling with Control, Home, End and the
  page keys, a letter typed again stepping on, F2 to rename, WIG Ch.5
  "Selection"), `fileBrowser.iconSelection: "view"` (a drag of a selected
  icon carries the whole selection, p.44, p.66), `fileBrowser.regionSelect:
  true` (the list view's selection rectangle from below its rows, either
  view's scrolling the window toward an edge the pointer passes, p.42) and
  `fileList.foldersFirst: true` (folders before files, as Explorer lists
  them, last when a list sorts down), `keyboard: { contextMenuKey: true,
  command: "ctrl", editableShortcuts: true }` (Shift+F10 and the
  Application key open the focused selection's contextual menu, a file
  view's or the desktop's selected item's at its icon's center, WIG Appendix B
  Table B.2; a Command equivalent answers to Control alone, never the
  Windows key, and reads `Ctrl+`, WIG Ch.4 "Shortcut Keys", p.28, Table
  B.3; the bundled apps' shortcuts are the user's to change, in the
  Keyboard control panel's Shortcuts tab, WIG Ch.4 p.27), `finder.commands: "windows"` (Finder's
  item menus lead with Open, their default item, WIG Ch.7 "Icon Pop-up
  Menus", pp.102-103, and its menus are Explorer's: File ▸ Open, New ▸,
  Create Shortcut, Delete and Rename, View ▸ Large Icons, Details, Arrange
  Icons ▸ and Line Up Icons, the same on a folder's white space, Delete
  asking Windows 98 SE's "Confirm File Delete" first, an Extension's
  Properties opening its control panel, an item's handler's verbs after
  Open, Create Shortcut making "Shortcut to <name>" or offering the desktop,
  a missing target's "Problem with Shortcut", Properties last on every
  item's, drive's, app's and the Trash's menu and in the File menus, and on
  Alt+Enter and an Alt double-click, opening Windows 98 SE's General page,
  the empty desktop's opening Display Properties, Cut, Copy, Paste and
  Paste Shortcut on the item menus, the Edit menus and the white spaces and
  on Ctrl+X, Ctrl+C and Ctrl+V, a Paste moving a Cut's items or copying a
  Copy's as "Copy of <name>", WIG Ch.1 p.8, Ch.2 pp.12-13, Ch.5 pp.45, 47,
  51, 59-61, 66-69, Ch.10 pp.199-201, 210),
  `files: { names: "windows", unregisteredOpen: "openWith", extensions:
  "hideRegistered" }` (a name holds none of `\ / : * ? " < > |`, refused in
  Windows 98's words, and New Folder is "New Folder (2)" on a clash; a type
  no application but the Finder opens opens in Open With; a registered
  type's extension is hidden, Finder Preferences offering "Hide file
  extensions for known file types", WIG Ch.10 pp.192, 210),
  `transfer: { activateDropWindow: true, secondaryButton: "menu",
  copyModifier: "ctrl", autoScroll: true, desktopIconDrag: "outline" }` (a
  drop into an inactive Finder window activates it, WIG Ch.5 p.62; a
  button-2 drag of files ends in Windows 98 SE's Move Here, Copy Here,
  Create Shortcut(s) Here and Cancel menu, pp.62-64; Control at the release
  copies and Control with Shift makes shortcuts, pp.67-68; a file drag
  scrolls the area under it by the WIG's velocity rule with shell32's
  figures, pp.64-65; an application's, drive's or the Trash's desktop icon
  drags as an outline the desktop alone takes, p.66), its
  `fileTypeNames` naming the types as Windows 98 does ("File Folder",
  "Text Document", "Local Disk", WIG Ch.10 pp.197-198),
  `tree.keys: "windows"` (a bare Right Arrow expands a branch or goes into
  it, a bare Left Arrow collapses it or goes up, WIG Ch.7 "Tree View
  Controls", pp.123-124) and `balloonHelp.placement: "pointer"` (help as a
  ToolTip under the resting pointer, gone on a press, WIG Ch.7 "Tooltip
  Controls", p.133; the `tooltip` family's `pointerOffset`, 20, sets how far
  under the pointer, as Wine's TOOLTIPS_Show places it), and the mouse's
  conventions: `selection.secondaryButton: "select"` (a right-click on an
  unselected desktop icon or list row selects it alone first, one on a
  selected item keeps the selection for its menu, WIG Ch.5 pp.37-38),
  `selection.selectOn: "press"` (lists, tables, the Finder's list view and
  trees select at the button-1 press, pp.37-38), `selection.dragRange: true`
  (a press dragged across a list's rows selects them, the list scrolling
  toward a pointer past its ends, pp.37-39), `selection.modifiers:
  "windows"` (Control-Shift-click adds the anchor's range in the anchor's
  state, keeping the rest, p.39, and a double-click opens the whole
  selection, App. A Tables A.2 and A.3; on the desktop Control-click
  toggles an icon, Shift-click takes the anchor's rectangle, and a Shift or
  Control rectangle adds or toggles, pp.38-39, 42), `selection.pageKeys: "move"`
  (Page Up and Page Down move a list's, a table's and a tree's keyboard
  row to the page's edge, then a page further, Ch.5 Table 5.1, pp.35-36),
  `selection.keyboard: "windows"` (Space selects a table's row, Control,
  ⌘ or Option with a navigation key moves a multi list's keyboard row
  alone, Shift+F8 toggles Add mode, pp.43-44, and in the icon view Space
  selects, Control-Space toggles, Return alone opens, the view a list box of
  options, as a desktop icon's Space and Enter do; `tree.keys: "windows"`
  also makes a tree's Control chords scroll it, App. B Table B.1, p.357),
  `selection.iconNavigation: "roving"` (the icon view, and the desktop, one
  Tab stop, Table 5.1, pp.35-36),
  `contextMenu.openOn: "release"` (the menu opens when button 2 comes up,
  p.38), `mouse: "windows"` (a tab chosen at the press, an icon moving only
  past 4 px, only button 1 dragging, WIG Ch.4 "Mouse Actions", pp.24-25) and
  `input.escapeCancels: true` (Escape puts back a divider, a slider, an icon
  or a column edge mid-drag, Ch.4 "Shortcut Keys", p.27);
  and `window: { zoom: "maximize", titleDoubleClick: "zoom" }`: the
  Maximize button fills the screen above the taskbar with the frame off
  the screen, Restore (drawn on `expanded`) returns the
  window to the rect it had, even after a reload, a maximized window neither
  moves nor sizes and has no size grip, a double-click on the caption
  maximizes or restores it, and a window with only one of Minimize and
  Maximize draws the other embossed and unavailable beside it, as Windows
  95/98 draws the pair (the Calculator's grayed Maximize; a
  window with neither, a control panel's, draws Close alone; WIG Ch.6 "Maximizing Windows" and "Restoring Windows",
  pp.84–85; §4.1, "Maximize and restore"); and `window:
  { frameEdges: "resize" }`: a resizable window sizes from any edge of its
  four-pixel frame and from its corners, each reaching a caption's height
  along both edges, and a dialog's or other fixed window's frame does
  nothing (WIG Ch.6 "Sizing Borders", p.83; §4.1, "Frame-edge sizing");
  and `window: { systemMenu: true }`: every window has the window pop-up
  menu (Restore, Move, Size, Minimize, Maximize and Close; Move and Close on
  a dialog; Move, Size and Close on a palette), from a right-click on its
  title bar, a press on its icon and ALT+SPACE, Close bold with ALT+F4, a
  double-click on the icon and ALT+F4 closing the window, and its Move and
  Size moving and sizing it with the arrow keys (WIG Ch.7 "The Window Pop-up
  Menu", p.102; §4.1, "The window pop-up (system) menu"); its Minimize, like
  the caption's Minimize box, sends the window to its taskbar button, and a
  right-click on a taskbar button opens its window's menu (WIG Ch.7
  "Command Buttons", p.112). `window: { captionTooltips: true }`: each
  caption button names itself in a tooltip after 500 ms (Windows 98 as
  shipped); `window: { utilityTitle: true }`: a palette's (tool window's)
  caption shows its title, in the small caption font; and `dialog: { caption: "titled" }`: every dialog and message
  box has a titled caption (its app's name when untitled; an About box
  "About <name>") with a Close box, its Cancel (a message box's only
  button when it has no Cancel; embossed and unavailable on a Yes/No
  question, where ALT+F4 does nothing too), and moves by it, alerts included
  (WIG Ch.8, pp.145, 164, 166; §4.1, "Dialog and message box captions").
  Until the package registers cursors of its own, the edges show the
  default package's (Platinum's) `resizeUd` and `resizeLr` art, as the size
  grip shows its `resizeLr`, and the corners the browser's diagonal resize
  cursors, which Platinum does not register.
- **The look** (`src/styles/windows98.scss`, one `components/_<Name>.scss`
  partial per component, `_bevels.scss` and `_pixel.scss`): the four-ring
  bevels as inset box-shadows of the system tokens (`raised`, `pressed`,
  `sunken`, `window-frame`, `etched`), every glyph (the title-bar buttons'
  marks, scroll arrows, the check and the radio dot, menu and pop-up
  arrows, the slider's thumb) as `classicy-px-rect` layers in units of
  `--pixel-unit` (`px()`, `pixel-art()`, `runs()`), the title bar's
  gradient from `title-bar-gradient`, the title-bar buttons reordered by
  CSS `order` (Minimize is Classicy's `collapse`, Maximize its `zoom`, drawn
  as Restore while the window carries `expanded`, Close last after
  `--title-bar-close-gap`) and shown on inactive windows too, the dialog's
  three-ring fixed frame on every modal and on any window that cannot be
  sized (`classicyWindowNoResize`: the control panels, the About windows,
  the Calculator), its drag band and placard corner following,
  a window's menu bar (`_MenuBar.scss`, every rule scoped under
  `.classicyWindowMenuBar` or `.classicyDesktopMenuBar`, so none reaches
  the taskbar's `clock` and `extensions` parts) as the flat 20 px band
  above, its titles MenuText with one average character
  (`--menu-item-padding-x`) each side, plain under the pointer (Windows 98's
  menu bar tracks no hover; the raised title under the pointer is
  Explorer's command bar), sunken one ring (BDR_SUNKENOUTER: ButtonShadow
  at the top and left, ButtonHilight at the bottom and right, the text one
  pixel down and right, as ReactOS's `MENU_DrawMenuItem` offsets a
  highlighted, ungrayed menu bar item's, where Wine draws it in place:
  shell addendum B8) while open or tracked by the keyboard (`:focus-visible`,
  or the title focused in the root list's `focused` state: ALT or F10, then
  the arrows), with no Hilight band or
  focus rectangle, an unavailable one GrayText embossed (sunken in GrayText
  alone, in place, when the keyboard reaches it), an inactive window's
  available titles in GrayText with no emboss, their access keys'
  underlines with them, as Windows 98 SE draws Notepad's under its
  modeless Find dialog (the one rule that reads `inactive` on the bar; no
  hot-tracking; this overrides B12, which drew the bar as an active
  one's), each pull-down hanging from its
  title's bottom-left corner (Wine's `MENU_DrawMenuItem` and
  `MENU_ShowSubPopup`; a screen bar a host forces with `placement="screen"`
  is the same flat strip, with no taskbar dress), the taskbar
  (`_Taskbar.scss`, plan 0020-w98 §7; WIG Ch.3, pp.15–16, Figure 3.1;
  Ch.10, pp.211–212, Figure 10.2) as Windows 98 draws it: a 28 px ButtonFace
  bar (`taskbar` knobs, above) with the raised edge on its top, a
  ButtonLight row over a ButtonHilight row (DrawEdge EDGE_RAISED, BF_TOP),
  everything in it 22 px tall on whole pixels, 2 px under the edge and 2 px
  above the bottom; the Start button 2 px from the left, a raised push
  button at least 54 wide (the soft EDGE_RAISED of `b.raised`), its glyph
  Windows 98's Start flag (Explorer's bitmap 143, its `appleMenu` art, 16 x
  16 from `--classicy-art-apple-menu`, `image-rendering: pixelated`, while
  the glyph carries `classicyTaskbarStartFlag`; shell addendum B2), else
  the package's own 16 x 14 pixel art (a small window, a ButtonFace frame
  outlined in ButtonDkShadow, a caption in the active title's two colors
  with a dash of title text, a Window-colored body), then
  its label bold, pushed in while its menu is open (the soft EDGE_SUNKEN of
  `b.pressed`, its contents a pixel down and right, no checker: a pushed
  button, not a checked one); the window buttons each an even share of
  the row up to 160 px and never under 22, 3 px apart (ReactOS
  `UpdateButtonsSize`), the 16 px icon then the title cut with an ellipsis,
  raised at rest, pushed in on a plain face while held (`pressed`), the
  active window's (`active`) pushed in over the ButtonHilight/ButtonFace
  checker, its title bold and its contents a pixel down and right
  (comctl32's selected TCS_BUTTONS item, Figure 3.1's "Document" button;
  a press on it keeps the checker), a minimized window's (`collapsed`)
  plain raised, a window asking for attention
  (`classicyTaskbarTaskAttention`) raised with a Hilight interior and a
  HilightText title (comctl32's TCIS_HIGHLIGHTED button, Wine's
  `TAB_EraseTabInterior`), toggling with the plain face three times at the
  caret-blink rate (530 ms a phase, Windows' ForegroundFlashCount 3) and
  then held, not animated under reduced motion, nothing under the pointer, the dotted focus rectangle three
  pixels in on both kinds of button; past one row, each window button at
  its least width (`classicyTaskbarTasksPaged`) beside the up/down control,
  16 px wide and the buttons' height, its two buttons the up-down
  control's (raised, a 5-pixel triangle, flat while pressed, embossed while
  dimmed on the first or last row; plan 0020-w98 E1); Quick Launch after
  the Start button, its band and the window buttons' each led by
  comctl32's rebar gripper (3 px of BDR_RAISEDINNER on ButtonFace, 2 px in
  from the band's start and from the row's top and bottom, 4 px before the
  band's toolbar), its buttons flat toolbar buttons 23 px wide (no edge at
  rest, BDR_RAISEDINNER under the pointer, BDR_SUNKENOUTER pressed there,
  the icon a pixel down and right), 4 px after its last, Show Desktop's
  glyph the package's own 16 x 16 pixel art (a desk pad in the desktop's
  color with a sheet of paper and a pencil); and the status area 2 px from the
  right, a pane in one sunken ring (BDR_SUNKENOUTER) holding the
  notification icons and the menu bar extensions as flat 16 px icons in
  20 px cells with no bevel at rest, held or open (Windows 98's tray drew
  none), and the clock, its text 5 px in from either side in the UI font,
  tabular figures; the active button's checker is drawn in every scheme, as
  the scroll-bar track's is (comctl32 fills a selected TCS_BUTTONS item
  with the solid Scrollbar color where Window and ButtonHilight differ, by
  the rule user32 applies to a scroll bar's track, but the themes carry no
  Scrollbar color); the status area's pop-ups, a module's menu every
  menu's and its panel (Sound's slider) in the dialog frame (the window
  edge and one ring of ButtonFace inside it, SM_CXDLGFRAME 3, as Windows
  98's own tray volume pop-up, sndvol32's DS_MODALFRAME dialog, wore it);
  the Start menu (`_StartMenu.scss`, plan 0020-w98 §3 and §7) in one dialog
  frame around its banner and its items (the shell's menu band is WS_POPUP
  | WS_DLGFRAME, ReactOS `CMenuDeskBar`), the menu list's own frame
  cleared, the banner 21 px wide down its left side, its full height:
  Windows 98 SE's own banner bitmap (explorer.exe bitmap 157, its
  `startMenuBanner` art, every pixel kept, while the banner carries
  `classicyStartMenuBannerArt`; shell addendum B2) upright at the banner's
  foot, the space above it the bitmap's first row (navy) stretched, as
  Explorer painted it (ReactOS `CMenuDeskBar::_OnPaint`: a StretchBlt of
  row 0, then a BitBlt at the foot), one `border-image` whose 1-row top
  slice spans all but the last 232 pixels and whose middle is the other 232
  rows; without the art, a gradient from the package's `startMenu` colors
  drawn smooth from that bitmap (navy above the 98th row from the foot,
  blue from the 52nd row to the 28th, back toward navy at the foot), its
  text reading upward in the UI font at 18 px from 5 px above the foot,
  white, the layout's title bold and its edition regular; the first level 32 px rows of
  32 px icons, 2 px in and 4 px before the label, and every submenu an
  ordinary menu with 16 px icons; the shell's own dialogs
  (`_ShellDialog.scss`, plan 0020-w98 E2) at Windows 98 SE's shell32
  templates (the `shellDialog` knobs), Shut Down's and Log Off's buttons
  from under their text, Run's right-aligned, the screen behind Shut Down
  and Log Off dimmed with a 50% checker of black pixels over everything,
  the taskbar included, Stand by's screen black and Shut down's Windows 98's
  LOGOS.SYS drawn, "It's now safe to turn off / your computer." centered in
  orange on black in a bold sans serif sized from the screen's height (the
  CD holds no LOGOS.SYS to take the pixels from; the colors are the
  package's own constants, `--windows98-shell-black` and
  `--windows98-shell-safe-text`, the same in every scheme as the bitmap
  was),
  balloon help drawn as a ToolTip with no tail, a menu's keyboard item the
  one band while the keyboard moved the tracking last (the core's `focused`
  on the root list: an item under the resting pointer plain, a dimmed one
  embossed, and the rule that tracks the pointer's item alone standing
  down), a message box's buttons
  centered (as MessageBox centers them; a dialog's stay right-aligned), a
  selected icon blended with a 50% dither of the highlight (Explorer's
  ILD_BLEND50) through the icon's own shape, on the desktop, in the icon
  component and in the Finder's list (whose rows carry `--classicy-icon-mask`
  for it, §5), a cut icon waiting for a Paste (`classicyFileCut`, §7 "Cut,
  Copy and Paste") blended the same way with the Window color, on the
  desktop with the Background (WIG Ch.5 p.66's "checkerboard dither",
  LVIS_CUT), a cut list row's icon faded to half, the folder row under a
  file drag drawn as a selected one (its name in Hilight and its icon
  dithered, LVIS_DROPHILITED, WIG Ch.5 p.67), the pointer during a file drag
  the arrow over everything, no-drop where nothing takes the drop, the
  arrow with a plus for a copy and with the shortcut curl for shortcuts
  (from the desktop root's `data-classicy-drop`, §4.0.1; WIG Ch.5 Figures
  5.16 and 5.17, Ch.4 Table 4.1; the host's own `no-drop`, `copy` and
  `alias` until the package registers Windows 98's), the pressed side of a
  scroll-bar track inverted from
  the track's `--classicy-scroll-page-start`/`-length` (§4.4, "ClassicyScrollArea"),
  and a scroll arrow at the end of its travel embossed as a fitting bar's
  are (the core's `disabled` on the arrow, §4.0.1; WIG Ch.6 "Scroll
  Arrows", p.87), a split view's split box (`classicySplitViewSplitBox`, a
  `splittable` view's while its split is closed) a raised ButtonFace box at
  the end of the scroll bar (WIG Ch.6 Figure 6.11) and its divider, flat
  ButtonFace at rest, drawn in the halftone while it moves (`dragging`: the
  moving split bar of Figure 6.12, ButtonFace checked with ButtonDkShadow),
  a set image well's option-set border (two solid rings
  inside its client edge, WindowText outside ButtonHilight, WIG Ch.13
  Figure 13.13, drawn as an overlay so it lies over the picture) and the
  HyperCard editor's handles as Hilight squares in a one-ring HilightText
  border (`_HyperCard.scss`; WIG Ch.13 "Handles", pp.319-320), a check
  list's flat check boxes (`ClassicyListBox`'s `checkboxes`, the
  `list-check` part: a ButtonShadow ring outside a ButtonFace one, the 7 × 7
  check while the row is chosen, the chosen row plain; WIG Ch.7 Figure 7.15,
  Ch.13 "Flat Appearance", p.309), an inactive window's tree, list view and
  Finder selections in ButtonFace under WindowText with the icons unblended
  and no focus rectangle (the core's `inactive` on the tree, the table and
  the icon; comctl32's SHOWSELALWAYS look, WIG Ch.13 "Highlighting", p.318;
  a list box keeps its Hilight, as user32's does), the dotted focus
  rectangle on the focus icon's label alone, in a window and on the
  desktop, while it has the focus, never on every selected label, and no
  browser ring on an icon (LVIS_FOCUSED; WIG Ch.5 "Keyboard Selection",
  p.43, "Selection Feedback", p.36: `_Icon.scss`, `_Desktop.scss`), either
  folder view's selection rectangle, and the desktop's, as DrawFocusRect's
  dots XORed over what lies under them (white dots under `mix-blend-mode:
  difference`; the desktop's over its icons, `z-index` 11, and hidden while
  a press has not moved, `classicyDesktopSelectEmpty`, WIG Ch.5 "Region
  Selection", p.42), and a
  meter's warning zones patterned over their color, a WindowText 25% stipple on a
  suboptimal zone's blocks and the 50% checker on a bad zone's
  (`_ProgressBar.scss`; WIG Ch.14 "Visual Disabilities", p.329), a
  toolbar button's bevel from `--toolbar-rest-bevel` (raised at rest under
  Windows 95, flat with a one-ring hot track under Windows 98's schemes,
  `_Button.scss`), a solid track's Scrollbar fill an inset box-shadow over
  the checker spread by `--scroll-bar-solid-track` (its held side inverted
  by a `::after` of white in `mix-blend-mode: difference`, DSTINVERT), the
  menus in `--package-font-menu`, a message box in `--package-font-message`
  and icon labels in `--package-font-icon`, text with no color of its own
  WindowText, and, under `@media (forced-colors: active)` (Windows' High
  Contrast setting, `_ForcedColors.scss`, last), the drawing kept
  (`forced-color-adjust: none`) with every token pointed at a CSS system
  color (ButtonFace, ButtonBorder, ButtonText, Canvas, CanvasText,
  Highlight, HighlightText, GrayText, LinkText), the wallpaper hidden (WIG
  Ch.14 "Color", p.334). It also draws a shortcut's badge (Windows' overlay, drawn over the whole icon) sized to
  the icon (`--alias-badge-size`), the size grip under the diagonal size
  cursor (`resizeNwse`, where the base reads `resizeLr`), kept through a
  grip resize (`.classicyWindow.classicyWindowResizing .classicyWindowResizer`),
  the normal select arrow (`arrow`) over a window being moved
  (`.classicyWindow.dragging`), where the base shows its grabbing hand for
  both (WIG Ch.4 "Mouse Pointers", p.23, Table 4.1; Ch.6 "Moving Windows",
  p.83; the shell addendum's B4), and the desktop's
  text drawn unsmoothed (`-webkit-font-smoothing: none`, as Windows drew its
  bitmap MS Sans Serif), and a desktop picture whole pixels
  (`image-rendering: pixelated` on the desktop, `auto` again on its
  children but the desktop icons, which keep the base's `pixelated`), the
  Desktop tab's preview showing the desktop's own background
  (its color under its picture, tiled as the theme lays it; the `<img>`'s
  own image pushed out with `object-fit: none` at `100vw 100vh`, as System
  7's preview does).
- **Wallpapers and desktop patterns** (`src/assets/windows98Wallpapers.ts`,
  `WINDOWS98_WALLPAPERS`, `WINDOWS98_DESKTOP_PATTERNS`, exported;
  `docs/windows98-asset-inventory.md`, "Wallpapers" and "Desktop
  patterns"): registered with `registerClassicyWallpapers` under
  `windows98`, so the Desktop tab lists them (after the default package's)
  while Windows 98 is active. The nineteen wallpaper bitmaps of Windows 98 SE
  (`WIN98_22.CAB`), every pixel kept, as `wallpapers/<name>.webp`, each
  labeled by the long name Setup installed it under and held by a theme as
  that name in lower case with hyphens (`black-thatch.bmp`, …; spaces are
  not allowed in a wallpaper filename); and the nineteen desktop patterns
  `shell.inf` writes to `control.ini [Patterns]` (not Windows 3.1's
  thirteen), each an 8 x 8 tile drawn from its eight bytes, a 1 bit opaque
  black and a 0 bit clear (`pattern-<name>.png`, shipped as
  `pattern-<name>.webp`, labeled "<Name> Pattern"), so the desktop color
  the base sheet draws under its picture shows through: a pattern is drawn
  in the scheme's Background and black, as Windows drew it, and follows
  every scheme. No preset names one (Windows Standard is plain teal).
- **Screen savers** (`src/screenSavers/`, `windows98ScreenSavers.ts`;
  inventory "Screen savers"): seven, offered under `windows98` only, each a
  port of its `.scr` on the CD, named as `applets.inf` named its file, with
  its Settings dialog's options as a zod `configSchema` (the derived form)
  and its `control.ini` reader's defaults: Flying Through Space
  (`flying-through-space`: warp speed 1-20, 10; stars 10-200, 25), Flying
  Windows (`flying-windows`: warp 1-20, 20; windows 5-75, 25; Wingdings'
  0xFF glyph, its outline read from the CD's `wingding.ttf`, in the default
  palette's colors 1 to 14), Mystify Your Mind (`mystify-your-mind`: per
  polygon Active, Lines 1-15, Two colors or Multiple random colors; Clear
  screen), Curves and Colors (`curves-and-colors`: Speed 0-8, Lines 1-80,
  Curves 2-10, Density 0-6, One color or Multiple random colors, Clear
  screen), Scrolling Marquee (`scrolling-marquee`: Position, Background
  color, Speed 1-60, Text, and Format Text's font, style, size, effects and
  color; "Where do you want to go today?" in red bold 72-point Arial), 3D
  Pipes (`3d-pipes`: Single or Multiple, Traditional with Elbow, Ball, Mixed
  or Cycle joints or Flex, Resolution 0-200, Solid (its sixteen teapot
  materials) or Textured (its own striped texture,
  `Pipes/pipes-texture.webp`), drawn with WebGL, black without it) and Blank
  Screen (`blank-screen`, the package's `defaultScreenSaver`: Windows 98 set
  none). The canvas savers run through `useWindows98Saver`: they tick on
  Windows 98's 55 ms timer tick (`windows98TimerPeriod`), draw on a canvas
  one CSS pixel to a pixel (`image-rendering: pixelated`) with a software
  surface that draws as GDI did (whole-pixel rectangles, Bresenham lines
  with the last pixel left out, filled glyph outlines), erase by drawing in
  black, draw one still frame under `prefers-reduced-motion: reduce` (and
  stop or resume as the preference changes), stop while the page is hidden,
  and start over when their box changes size. Mystify and Curves and Colors
  are `transparentBackground` savers that paint the screen black themselves
  while Clear screen is on, and draw over the desktop when it is off. Their
  stylesheet (`_windows98ScreenSavers.scss`, through `styles/_screenSavers.scss`)
  sits at the package layer's root, keyed on the savers' classes, and ends
  with the reduced-motion pause; no saver sets `cursor`. Each saver's
  component and schema are exported, as Platinum's are.
- **Icons and system art** (`src/assets/windows98Assets.ts`, the key map in
  `windows98Icons.ts`, `docs/windows98-asset-inventory.md`): lossless WebP of
  Windows 98 SE's resources, one base tree for every theme. 85 icon keys draw
  a file: an icon group's 32 px image with its own 16 px one (`{ src, small }`
  leaves, `icons/<binary>-<group>-<size>.webp`), a 16 px image alone (the
  tray's volume icons), a cell of IE 5's toolbar (`browseui.dll` bitmaps 265
  and 266) or Web View's sky (`classicy.bg`); 110 reuse another key's (the
  Fallback rule: a system folder a plain folder, a DVD the CD-ROM drive, …);
  the other 101 are the core's. Its own leaves `windows98.explorer`,
  `windows98.recycleBinEmpty` and `windows98.recycleBinFull` give the
  Finder's override icon and the Trash their 16 px images. System art:
  `appleMenu` (Explorer's Start flag, bitmap 143, drawn 16 x 16 as the Start
  button's glyph), `startMenuBanner` (Explorer's bitmap 157, the "Windows98"
  banner, 21 x 233, every pixel kept), `trashEmpty`/`trashFull` (the Recycle
  Bin), `aliasBadge` (the shortcut overlay), `startupLogo`/`aboutLogo` (the
  About box's Windows logo), `openFolderIcon` and `fileDialogFolderIcon`;
  the other keys resolve to the default package's art, which the stylesheet
  hides or draws over from tokens. A core icon URL follows (§5): under
  Windows 98 a stored folder draws `shell32.dll`'s folder.
- **Cursors** (`WINDOWS98_CURSORS`, exported): USER.EXE's system cursors
  (`cursors/user-cursor-<id>.png`, 32 x 32, black, white and clear, a pixel
  that inverted the screen drawn black), every `ClassicyCursorRole`
  registered `{ src, hotspot }` at the resource's own hotspot (cursor id,
  then hotspot): `arrow` 100 at 0, 0; `watch` 102, the hourglass, at 16, 16;
  `hand` 114, IDC_HAND, at 5, 0; `ibeam` 101 and `crosshair` 103 at 15, 16;
  `resizeLr` 107 at 16, 16; `resizeUd` 108 at 15, 16; `resizeNwse` 105 and
  `resizeNesw` 106 at 16, 16; `help` 112, Help Select (What's This?'s
  pointer), at 5, 7; and, from `windows98AssetAdditions.ts`
  (`WINDOWS98_CURSOR_ADDITIONS`), `notAllowed` 110, Unavailable (a refused
  drop), at 15, 15 and `appStarting` 111, Working in Background (a PDF
  loading), at 0, 0. Windows had no one-way size cursors, so
  `resizeU`/`resizeD` draw 108 and `resizeL`/`resizeR` 107.
- **Fonts** (`src/assets/windows98Fonts.internal.ts`,
  `WINDOWS98_FONT_FACES`): `"R95 Sans Serif"` normal and bold
  (`fonts/R95SansSerif-<weight>-normal.woff2`, `WINDOWS98_FONT_FAMILY`, every
  theme's first family), Windows 95's own MS Sans Serif 8 pt bitmaps as
  React95's R95 Fonts converted them, rebuilt by `bin/convert-r95-font.ts`
  (an 11 px em, so they draw pixel for pixel at the themes' 11 px; GDI's
  overstruck bold; the 26 characters the font never drew, which R95 fills
  with look-alikes, left out), its notice `r95-readme.txt`; and
  `"Pixelated MS Sans Serif"` normal and bold
  (`fonts/PixelatedMSSansSerif-<weight>-normal.woff2`,
  `WINDOWS98_PIXELATED_FONT_FAMILY`, every theme's second family, so it
  draws `…` and the rest R95 leaves out), lou's FontStruct recreations of MS
  Sans Serif 8 pt as 98.css converted them, licensed CC BY-SA 3.0. The user
  picks either per font in the Fonts tab, which lists every registered
  family. The notices, readme and license files sit beside the faces and
  ship in the tarball (`files: "src/assets/fonts/*.txt"`). No face is shared with
  another package. Registered at runtime as `<style
  id="classicy-fonts-windows98">`, and emitted as
  `dist/classicy-windows98.fonts.css` for strict-CSP hosts.
- **Names** (`src/windows98Apps.ts`): `apps` shows the Finder as Windows
  Explorer (with its icon), SimpleText as Notepad, the Appearance Manager as
  Display, the Sound Manager as Sounds, Date and Time as Date/Time, the
  Control Strip as Taskbar & Start Menu, Apple Guide as Windows Help, Movie
  Player as Media Player, Picture Viewer as Imaging, Web Viewer as
  Internet Explorer and HyperCard as ToolBook (Asymetrix's authoring tool
  for Windows), with Windows 98's descriptions, and gives the PDF viewer
  and Drive Setup verb-first descriptions of their own
  (12.6); `desktopIcons` shows the Trash as the Recycle Bin (its name on
  every surface: the window, Empty Recycle Bin, Delete's question, the
  Empty alert; 1.15) and the startup disk as My Computer, with Windows 98's
  own InfoTips, and gives the other drives "Shows the files and folders on
  this disk." (12.5) ("Desktop icon overrides"). Opening My Computer opens
  its window, listing the drives and Control Panel, whose window lists the
  control panels (same section, "My Computer").
- **What lane 3 left** (`src/assets/windows98AssetAdditions.ts`): the
  document icons by type (`system.files.byType`: the text document,
  shell32.dll #152; Imaging's document, kodakimg.exe #129; the video and
  sound clips, quartz.dll #100 and #200; 10.4), and USER.EXE's Unavailable
  (cursor 110, `notAllowed`, the refused drop's pointer) and Working in
  Background (cursor 111, `appStarting`, a PDF loading) pointers.
  `crashScreen: "fatalException"` draws Windows 98's fatal-exception screen
  in place of the Sad Mac (1.14).
- **Documents.** `document: { confirmUnsavedClose: true, reopenActivates:
  true }`, `window.restoreViewState: true` and `menu.standardShortcuts:
  "windows"` (§8, "Layout declarations"): SimpleText asks Notepad's "The
  text in the <name> file has changed." / "Do you want to save the
  changes?" with Yes, No and Cancel before a changed document closes, from
  its close box, File ▸ Close or Quit (WIG Ch.1 "Forgiveness", pp.2-3); an
  open document's or folder's own window comes forward when it is opened
  again (Ch.6 "Opening and Closing Windows", pp.94-95); a document window's
  caret and scroll offsets come back with it (Ch.2 "Persistence", p.12);
  and File ▸ Open… and Save take Ctrl+O and Ctrl+S (App. B Table B.2,
  p.358).
- **Text.** `text: { wordSelect: "trailingSpace" }`, `edit: { scope:
  "window", menu: "windows" }` and `textField: { contextMenu: "edit" }`
  (§8, "Layout declarations"): a double-click takes the word and the spaces
  after it (WIG Ch.5 "Selection Shortcuts", p.44); the Edit commands act
  only on a field of the active window ("Operations for a Multiple
  Selection", p.44); the bundled Edit menu is Notepad's, Undo, Cut, Copy,
  Paste, Delete (Del), Select All, dimmed by the field's selection
  ("Command Method", p.59); and a right-click on a text field shows
  user.exe's edit menu, Undo, Cut, Copy, Paste, Delete, Select All, at the
  pointer, or at the field's center from Shift+F10.
- **Wizards, Help topics and HyperCard's tools.** `assistant: { navigation:
  "buttons" }` (§8, "Layout declarations"): a `ClassicyAssistant` is a
  wizard, "< Back" and "Next >" push buttons in the pager's place (WIG
  Ch.12 "Wizard Buttons", p.289), drawn by `_Assistant.scss` as Windows 98
  SE's comctl32 template places them: a ButtonFace page, the title band
  ruled off by the etched line (ButtonShadow over ButtonHilight, a window
  header strip's), the etched line above the footer's buttons, Back and
  Next first and touching, then the page's own (Finish, Cancel), every one
  a push button (23 × 75 at least), no page number (pp.289-290). Apple
  Guide's window is a WinHelp task topic window (`_AppleGuide.scss`; Ch.12
  "Task Topic Windows", p.280): the title band and topic on InfoWindow in
  InfoText and the UI font at the `appleGuide` knobs' 11 px, a WindowFrame
  line under the title band ("Nonscrolling Regions", p.283) and a text jump
  green (`help.jump`, "Jumps", p.283; LinkText under forced colors).
  `help: { topicWindow: "winhelp" }` (§8): that window can be sized and
  carries WinHelp's command buttons above the topic, Help Topics, Back and
  Options (Copy), on a ButtonFace band ruled off by a WindowFrame line
  (Figure 12.10), and Help Topics opens winhlp32's browser, a ButtonFace
  dialog laid out in its dialog units (the tab control and the buttons 6 px
  in, the Contents page 18 px right of the tab's edge and 44 px below its
  top), its tree a tree view with the client edge and no lines or buttons
  (pp.284-288, Figure 12.13). The Help menu's built-in topic reads "Using
  Help" under Windows 98, two "how" steps, the ToolTip and What's This?
  (pp.280-281), Platinum and System 7 keeping "About Help".
  `balloonHelp: { contextHelp: "whatsThis" }` (§8, §4.8): What's This?
  and F1, the help a ToolTip shows given as WinHelp's context-sensitive
  pop-up, the ToolTip's InfoWindow box with Figure 12.3's shadow, the box
  moved `tooltip.shadow` (6) right and down behind it in a one-pixel
  checker of WindowFrame and transparent (`classicyBalloonHelpContext`,
  `_BalloonHelp.scss`; measured on Figure 12.3 at 600 dpi), and, while the
  mode is on, the `help` pointer over the active window, repeated in the
  package's layer so it beats the package's own `cursor: default` on its
  buttons, check boxes and option buttons.
  `balloonHelp: { unlabeledTips: true, delayMs: 500, autoPopMs: 5000,
  reshowMs: 100, hideOnPress: true, activeWindowOnly: true }` (§8, §4.8;
  WIG Ch.12 "Tooltips", p.276; Wine's `tooltips.c`, TTDT_AUTOMATIC on the
  500 ms double-click time): an icon-only toolbar button is named by a
  ToolTip, shown after half a second, gone after five seconds, on a press
  or when the pointer leaves, the next one a tenth of a second after the
  pointer comes straight from a shown one, and none in an inactive window;
  a tip's title (a desktop icon's name) is its first line, plain, with no
  gap (Figure 12.5; TTM_SETTITLE's bold title came with comctl32 5.80,
  after Windows 98's 4.72); the rich text editor's toolbar tips are
  ToolTips, the balloon's box with their text on one line
  (`.classicyRichTextEditorPopups [data-radix-popper-content-wrapper] >
  *`). `menu.itemHelp: "statusBar"` (§8, §4.5; "Status Bar Messages",
  pp.276-277, Figure 12.7): a highlighted menu item's help goes to the
  window's status bar (a `ClassicyPlacard` with `menuStatus`), not a
  balloon. In
  HyperCard's editor the armed part tool is a latched toolbar button, the
  ButtonHilight / ButtonFace checker in the pressed rings (`_HyperCard.scss`;
  Ch.13 "Option-Set Appearance", pp.304-305), and Escape disarms it
  (`input.escapeCancels`).
- **The shell's own surfaces under these keys** (the shell addendum's
  section C: what the package's layout asks of the desktop, the windows,
  the Start menu and the window bars). The desktop's bar and white-space
  menus are Explorer's (`finder.commands`); a press on its empty area
  selects by Windows' rules (button 2 starts the rectangle, its menu at
  the release; Shift adds, Control toggles; a middle press does nothing),
  Escape takes the rectangle back, its keys rove a focus icon and Space
  selects, and a file let go on a folder is moved, copied (Control) or
  linked (Control+Shift, or the button-2 menu, which carries no Help
  item), the folder's window then activated. A window moves and sizes by
  button 1 alone, and Escape puts a move or a resize back; a window
  reopened comes back at its scroll offset (`window.restoreViewState`). A
  dialog with described controls draws the "?" caption box, which starts
  What's This?; a window bar's Help leads with Help Topics (H) and What's
  This? (W, ⇧F1), and Start ▸ Help opens the Help Topics browser. Each is
  read from its own key, so Platinum, System 7 and `mirrored` keep
  today's desktop, windows and menus.
- **Icon dimming.** `iconDimming.disabledControl`, an emboss in
  ButtonHilight (`system` 0) and ButtonShadow (`system` 4): a disabled
  toolbar button's image as DrawState's DSS_DISABLED draws it ("Icon
  dimming").
- **Theme files.** `themeFileImporter` `{ extensions: [".theme"], read:
  readWindows98ThemeFile }` (`windows98ThemeFile.ts`, exported): a Windows
  `.theme` file (Plus! for Windows 95, Windows 98's Desktop Themes) loads
  through Load Theme… as a custom theme of the package. Its
  `[Control Panel\Colors]` map as the schemes' do (a color it lacks is
  Windows Standard's; GradientActiveTitle and GradientInactiveTitle, which
  no Plus! file has, take their base color, a flat caption), `[Metrics]`'s
  NonclientMetrics and IconMetrics (decimal bytes, ANSI or wide, told apart
  by length) give the metrics and fonts as the schemes' do and the icon
  spacing, `[Control Panel\Desktop]`'s wallpaper is kept by its file name
  when a package registers it (case aside, else none; `TileWallpaper` tiles,
  `WallpaperStyle=2` stretches), and `[Theme] DisplayName`, else the file
  name, names it. Sounds, cursors, icons and screen savers are not read.
- **Sound** (`src/assets/sounds/windows98.ts`). One pack, `windows98`,
  ogg and m4a, from Windows 98 SE's own WAVs (the CD's `C:\WINDOWS\MEDIA`
  files, `src/assets/sounds/windows98/sprites/<sprite>.wav`), mapped as
  its default scheme (`MMOPT.INF`, `MOTOWN.INF`) maps the events:
  `ClassicyBoot` The Microsoft Sound (Start Windows), `ClassicyBeep` Ding
  (Default sound), `ClassicyEmailNewMail` Notify (New Mail Notification),
  `ClassicyTrashEmpty` Recycle (Empty Recycle Bin; an optional sprite).
  `alerts` are the Media folder's eight short WAVs (Chimes, Chord, Ding,
  Logoff, Notify, Recycle, Start, Tada; `defaultAlert` Ding, the Default
  sound an error beep plays), and `alertTypeSounds` gives an alert box
  Chord, its icon's event (Asterisk for a note, Exclamation for a caution,
  `ClassicyAlertExclamation`, Critical Stop for a stop) while the user has
  picked no alert. `ClassicyAlertExclamation` (Chord again) is kept from
  the earlier pack but no longer offered. Each WAV's file and SHA-256 is in
  `docs/windows98-asset-inventory.md`, "Sounds". The scheme gives opening,
  closing, maximizing, minimizing and menus no sound, and the package's
  one hook (below) plays nothing, so controls play no feedback.
- **Dialogs, menus, the Colors tab and the pointers** (the remaining
  chapters' audit's L4-K). `hooks` (`windows98AppearanceHooks`, exported,
  deeply frozen as Platinum's are) holds one handler pair, a chosen menu
  item's: the press gives the item `windows98MenuItemChosen`, whose 1 ms
  animation (`_Menu.scss`) draws nothing and ends within a frame, so the
  core runs the command on its `animationend` at once, with no flash and
  no sound, where it waited for the 400 ms fallback (WIG Ch.4 "Mouse
  Actions", p.24; Ch.7 "Drop-down Menu Interaction", p.97; 1.19 / 4.7);
  the release clears it. `menu.confirmEllipsis: false` drops the ellipsis
  from Empty Trash and Reset PRAM (1.13); `dialog.flushInput: true` keeps a
  held Return out of the alert it raised (10.20); `icon.aliasBadge:
  "everywhere"` draws the shortcut overlay in the Finder's icon and list
  views over the whole image, as on the desktop (11.2). `colorLabels` names
  nine core colors in Windows' words: the Display Properties Items of
  Windows 98 SE's Appearance tab (deskcp16.dll) where an Item is the color
  (`--desktop-background-color` Desktop, `--color-window-document` Window,
  `--color-highlight` Selected Items, `--color-system-03` 3D Objects), and
  the colors Windows offered as no Item, derived from 3D Objects and each
  Item's font color, by their `[Control Panel\Colors]` names in words
  (`--color-system-01` Button Highlight, `-02` Button Light, `-05` Button
  Shadow, `-07` Button Dark Shadow, `--color-black` Window Text); the Items
  that are no core color (the title bars, the window borders, the scroll
  bar, the ToolTip) are its color families (1.2). The message box's Help
  button is a 75 x 23 push button reading its accessible name ("Help"),
  last in the row (WIG Ch.12 "The Help Command Button", p.278, Figure 12.8;
  12.14). The startup screen shows no extensions parade (1.16; the boot
  sound is The Microsoft Sound). The pointers follow Table 4.1
  (WIG Ch.4 "Mouse Pointers", pp.23-24), each in the cursor registry's
  idiom with the host's keyword behind it (`b.registry-cursor`,
  `_bevels.scss`): the arrow over list and tree rows, the list view's expand
  buttons, the tab strip's scroll arrows, the pager's arrows, sliders and
  their thumbs (disabled too) and the Colors tab's swatches and crayons,
  where the base shows the hand or the slashed circle (4.1); the two-headed
  `resize-lr` / `resize-ud` over the split dividers, kept while a drag lasts
  where the base turns to the one-way arrows (4.2); the hourglass (`watch`,
  `wait`) over the startup screen and the host's `progress` pointer over the
  PDF viewer's "Loading…" (`_PDFViewer.scss`; 4.5). ClassicyLink's hand and
  the HyperCard editor's handles stay.
- **Build.** `pnpm --filter @classicy/appearance-windows98 build`: its
  `verify:dist` holds System 7's invariants for its own files, with
  nothing inlined (its `dist/assets` is its two woff2 faces, its package
  icon, its art, icons, wallpapers and pattern tiles and 3D Pipes' texture,
  each byte for byte its WebP, its cursors, each byte for byte its PNG, and
  the two sprites; zod is carried, as Platinum carries it, and is in
  `dependencies`; invariant 6 holds
  `classicy-windows98.fonts.css` to the runtime's rules). Storybook
  registers it only through `storybook/.storybook/windows98.ts` (its own
  stories) or the Package toolbar.
- **Storybook (the shell).** `Appearance/Windows 98/Shell`
  (`Windows98Shell.stories.tsx`, plan 0020-w98 step 20) draws the shell on
  the story desktop, each story leaving `parameters.classicy.controlStrip`
  unset so the status area holds the strip's modules: the taskbar with three
  windows (one active, one minimized), the Start menu with Programs open, a
  tray icon's menu and the Sound panel, a window menu bar's Help, a maximized
  window, the system menu, the three message box types (WIG Figure 8.17),
  the "Windows 95" and "Rainy Day" schemes, and the extras: the taskbar's
  menu, Quick Launch with its tooltip, task-band paging, Shut Down, Run,
  Start ▸ Documents, Log Off (the decorator's `parameters.classicy.userName`
  is the desktop's `userName`), the flashing task button, the Start and
  caption-button tooltips, Taskbar Properties, docking left and top, Auto
  hide and small Start menu icons; then the scenes the build steps left
  out: `MultiRowTaskbar` (the taskbar sized to two rows by
  `ClassicyDesktopTaskbarSetSize`, ten window buttons wrapping onto the
  second), `ApplicationModalDialog` (a movable `ClassicyAlert`, a plain
  modal and so application-modal, over its own app's window, which is
  `inert`, while Paint and the taskbar stay usable: the play opens the
  Start menu over it; a non-movable alert is `type="error"` and keeps the
  desktop-wide scrim) and `MyComputerAndControlPanel`
  (`ClassicyAppFinderOpenShellFolder` for both shell folders). `storybook/.storybook/windows98.ts`
  holds the helpers: `WithActions` (store actions once on mount),
  `WhenWindowsOpen` (window registry commands and actions, run once every
  named window is mounted and open), `noteRecentDocuments`, and the play
  helpers, which act with the events the shell listens for
  (`openStartMenu(doc, path)`, `openTrayIcon(doc, label, button)`,
  `openTaskbarMenu`, `chooseMenuItem`, `openWindowMenu(doc, appId,
  windowId, menuId)`, `hoverForTooltip`, `untilSelector`, `untilElement`,
  `pressElement`, `clickElement`, `contextClickElement`, `hoverElement`);
  `Windows98StoryHelpers.test.tsx` covers them. The "?" caption box has no
  story: no window passes the title bar's `onHelp` until What's This? is
  wired (E3).
