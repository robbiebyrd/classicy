[Reference index](../AGENT-REFERENCE.md) · §5

## 5. Asset registries

Every swappable image, cursor, wallpaper and font is registered under an
appearance **package id** and read back through one registry
(`src/Appearance/ClassicyAssetRegistry.ts`). Platinum registers everything it
ships as package `"platinum"` (`packages/appearance/platinum/src/assets/platinumAssets.ts`
plus the icon tree in `ClassicyIcons.ts`); a host registers its own assets at
app entry, once, before rendering.

Five kinds (`ClassicyAssetKind`):

| Kind | Holds | Register with |
|---|---|---|
| `icons` | the nested icon tree (`ClassicyIcons`: `classicy`, `applications`, `controlPanels`, `system`, `ui`, and your own namespaces) | `registerClassicyIcons` |
| `cursors` | one cursor image per `ClassicyCursorRole` | `registerClassicyCursors` |
| `wallpapers` | desktop wallpapers by display name, each with the filename themes name it by | `registerClassicyWallpapers` |
| `fonts` | font faces, `fonts.<family>.<weight>-<style>` | `registerClassicyFonts` |
| `systemArt` | named pieces of system artwork (`ClassicySystemArtKey`) | `registerClassicySystemArt` |

An asset is a `ClassicyAssetSource`, a plain string: an imported URL, a relative,
`http(s)` or `blob:` URL, a `data:` URI, or an absolute URL on the library
module's own protocol (`new URL(import.meta.url).protocol`) or the page's
(`location.protocol`), so `file:` (Electron), `app:`, `tauri:`, `capacitor:` and
extension hosts work. `isClassicyAssetSource` refuses any other scheme,
`javascript:` and `vbscript:` always (case-insensitive, after trimming), and any
string holding a `"`, `\`, CR or LF, which could break out of the quoted CSS
`url("…")` every emitter writes. Spaces and parentheses are fine.
`registerClassicyAssets` (so every `registerClassicy*` registrar) checks each
leaf with it: an invalid leaf is skipped with a `classicyLog` warning naming the
kind, package and dotted path, and the rest of the tree still registers. A
namespace whose every leaf is skipped is left out, so it never replaces an
existing asset with an empty namespace.

### Registering

```ts
import {
    registerClassicyAssets,   // (kind, packageId, tree, options?: { variant? }) — the primitive
    registerClassicyIcons,    // <T extends ClassicyAssetTree>(icons: T, packageId = "platinum"): T
    registerClassicyCursors,  // (packageId, Partial<Record<ClassicyCursorRole, ClassicyAssetSource | { src, hotspot: [x, y] }>>, options?)
    registerClassicyWallpapers, // (packageId, Array<{ name: string; src: ClassicyAssetSource; file?: string; legacyDigests?: string[] }>)
    registerClassicyFonts,    // (packageId, ClassicyFontFace[])
    registerClassicySystemArt, // (packageId, Partial<Record<ClassicySystemArtKey, ClassicyAssetSource>>, options?)
} from '@classicy/classicy'

// ClassicyFontFace = { family: string; src: ClassicyAssetSource | ClassicyAssetSource[];
//   weight?: string ("normal"); style?: string ("normal") }   (an array = fallback sources in order)

// Module scope in your entry file, before the first render:
export const AppIcons = registerClassicyIcons({ myApp: { app: tvIcon } })  // returns its argument, typed
registerClassicySystemArt('platinum', { aliasBadge: myAliasArrow })       // replaces ONE key, nothing else
registerClassicyCursors('platinum', { hand: myHand, ibeam: { src: myIBeam, hotspot: [7, 4] } })
registerClassicyWallpapers('platinum', [{ name: 'Bubbles', file: 'bubbles.png', src: bubblesPng }])
registerClassicyFonts('platinum', [{ family: 'MyFace', src: [myWoff2, myTtf] }])
```

- **Document icons by type.** The icon tree's optional `system.files.byType`
  family (`system.files.byType.<type>`, a `ClassicyFileSystemEntryFileType`
  value) is the document icon of an entry of that type that stores none of
  its own: `iconImageByType(type, packageId?)` reads it (the active or given
  package, then the default package) before the generic
  `system.files.file`. Platinum and System 7 register none, so every type
  draws the generic page as before; Windows 98 registers the text document,
  Imaging's, and the video and sound clips (WIG Ch.10 "Registering Icons",
  p.200; the audit's 10.4).
- **Kinds of system icon.** The icon tree's `system` declares one icon for
  each kind of thing a desktop shows, in the groups `folders`, `files`,
  `drives` and `network`. Besides the plain folder, document and disk there are:
  `system.folders.dropBox`, `system.folders.sounds` and
  `system.folders.suitcaseFont`; `system.files.controlPanel`,
  `system.files.sharedLibrary` and `system.files.clippingText`;
  `system.drives.removable`, `system.drives.diskImage` and
  `system.drives.pcCard`; `system.network.ftpServer`,
  `system.network.appleTalkZone` and `system.network.locationHttp`. The tree
  in `ClassicyIcons.ts` is the full list. A package registers its own picture
  for any of them, and a key the active package does not register draws the
  default package's, which for the kinds listed here is Mac OS 8.5's own
  picture. Nothing in the core's own desktop reads the keys listed here: they
  are there for packages, hosts and file entries that name them. Storybook's page
  "Appearance/Icons" lists every key with the picture each package draws.
- **Deep merge.** Registration merges into the package's tree for that kind:
  new leaves are added, an existing leaf is replaced, and sibling entries are
  kept. `registerClassicyIcons({ system: { files: { document } } })` therefore
  replaces only `system.files.document`, not the rest of `system`. A leaf replaced by a namespace (or
  the reverse) logs a `classicyLog` warning and the new value wins. The keys
  `__proto__`, `constructor` and `prototype` are ignored.
- **Per-package namespaces and fallback.** Each package id has its own tree per
  kind. A read looks in the active package first, then in `"platinum"`, so a
  package only registers what it changes. The active package is the store's
  `System.Manager.Appearance.packageId` resolved against the registered
  Appearance Packages, read at call time: an id whose package is not
  registered reads as `"platinum"`. `useClassicyAsset`, `useClassicyAssetTree`
  and `useClassicyAssetVars` re-render when it changes
  (`ClassicyDesktopChangeAppearancePackage`, or the stored package
  registering later). Register overrides of the stock art under `"platinum"`,
  and a package's own art under its id.
  `registerClassicyIcons(icons, packageId)` takes the id last, and defaults to
  `"platinum"`.
- **Fonts write CSS.** `registerClassicyFonts(packageId, faces)` also writes the
  `@font-face` rules into `<style id="classicy-fonts-<packageId>">` (placed
  after `classicy-styles`) and registers each face's primary source in the
  tree. A face with an unsafe family, descriptor or source is skipped with a
  warning. Platinum's twenty-three faces are `.woff2` files in `dist/assets/`.
  A face may name its `file` (any non-empty name for its bytes, such as the
  basename): faces of two packages with the same family, weight, style and
  `file` share one rule, in the element of the package whose first
  `registerClassicyFonts` call came first (a re-registration that changes
  that package's file hands the face back), so a host loading Platinum and
  System 7, whose five faces are copies of Platinum's, writes each face
  once. Each package's asset tree still names its own source. A face with
  no `file` (or one that is not a non-empty string, warned) is never shared.
- **Wallpapers** register as `wallpapers.<name>`; the Appearance Manager's
  Desktop tab lists the merged tree. **Fonts** feed its Fonts tab the same way.
  A wallpaper's `file` (a plain filename, holding no `|`; anything else is
  ignored with a warning) is the portable reference a theme's
  `desktop.backgroundImage` holds and persists, resolved at render through
  the wallpaper index (`ClassicyWallpaperIndex.ts`, store-free). A filename
  is unique within its package only: a bare filename means the theme's own
  package's (then Platinum's, then the active one's), and another package's
  wallpaper is named **`<package>|<file>`** (`"platinum|default.png"` in a
  theme of a package that has its own `default.png`;
  `CLASSICY_WALLPAPER_PACKAGE_SEPARATOR`). A theme stores a wallpaper bare
  when it is its own package's, or Platinum's and its package has no file of
  that name, and qualified otherwise: decided from the theme's package and
  Platinum only, never the active package (session state), so a stored theme
  renders the same image whichever package is active. Neither
  half holds a `:` or `/`, so a reference never reads as a URL, a `data:`
  URI or a path; it resolves to that package's wallpaper only, or to no
  image while that package has not registered it. So two packages
  registering `default.png` stay two Desktop-tab choices, each stored and
  rendered as its own. Its optional `legacyDigests`
  (`classicyWallpaperDigest(dataUri)`: payload length and FNV-1a 64, the
  media type ignored) name the `data:` URIs older builds inlined it as;
  Platinum registers those of every 2.x build
  (`platinumLegacyWallpapers.ts`). The index:
  `resolveClassicyWallpaper(value, packageId?)` (the given package,
  Platinum, then the active one, so the active package never takes over a
  bare name Platinum owns; `getThemeVars` passes the theme's own package;
  `data:`, `blob:`, http(s) and `//` URLs, in any case, and registered
  sources pass through; a filename, or a path whose basename is one, also
  with a bundler hash stripped in a path (`/assets/azul_dark-0a1b2c3d.png` →
  `azul_dark.png`: `-` and exactly 8 of `[A-Za-z0-9_-]`, not all lowercase
  letters, before the extension, so `sunny-afternoon.png` and
  `sunny-evenings.png` keep their names), resolves to its
  source; a name registered without a file resolves by name; anything else
  is `""`, one warning per value), `classicyWallpaperFilename(value)` (the
  filename for a registered filename, its exact source, or a plain base64
  `data:` URI matching a legacy digest, a registered `<package>|<file>`
  itself; else `undefined`; never by basename),
  `classicyWallpaperReference(packageId, file, themePackage)` (bare for the
  theme's own package, `<package>|<file>` for another's),
  `classicyWallpaperReferenceFor(value, themePackage)` (that reference for
  the wallpaper `value` names, qualified for every package but the theme's:
  a bare filename is searched in the theme's package, Platinum, the active
  package, then every other package in registration order, the first that
  registers it winning, so when two other packages share the filename the
  pick depends on the host's active package; theme files use it),
  `portableClassicyWallpaper(value, packageId?)` (the stored form: a bare
  filename and a `<package>|<file>` as they are, so they resolve as before,
  except a reference to the theme's own package, stored bare; any other
  registered form, or the basename rule above for a path, by its filename
  when it is the theme's package's, or Platinum's and the theme's package
  has no such file, else as `<package>|<file>`; else the value) and
  `withPortableClassicyWallpaper(theme)` (for `theme.package`), `listClassicyWallpapers(packageId?)`
  and `defaultClassicyWallpaper(packageId?)` (the package's `default.png`,
  else its first, else Platinum's; `""` with none). A wallpaper's `file` is
  its identity, not the name of the file its `src` points at: since 3.7
  Platinum's and System 7's wallpapers ship as WebP under unchanged
  identities (`azul_dark.png` is the file `azul_dark.webp`, Platinum's
  `default.jpg` is `default_photo.webp`), so saved themes, theme files and
  2.x digests resolve as before. Each package's index also knows the
  emitted file's name: when no package registers any of a value's names as
  an identity, a bare `azul_dark.webp`, or a local path to that file from
  any build, hashed or not (`/assets/azul_dark-AbC12345.webp`), resolves to
  the wallpaper (`resolveClassicyWallpaper`) and stores as its identity,
  `"azul_dark.png"` (`portableClassicyWallpaper`; `classicyWallpaperFilename`
  takes the bare name only). A remote URL is stored that way only when its
  name carries a bundler hash (another build's emitted file); an unhashed
  `https://…/azul_dark.webp` may be a host's or user's own image and is kept
  as a URL, which still renders. An identity name always wins. `ClassicyThemeSchema`
  (files, imports, `ClassicyDesktopLoadThemes`) accepts a wallpaper filename
  or `<package>|<file>` only once a package has registered it; a package's
  own `defaults` and `presets` (`ClassicyPackageThemeSchema`) may name any
  plain filename or `<package>|<file>`, so its wallpapers may register after
  it.

### Reading (the rule)

Read an asset when you render or when you act, never once at import time.

```tsx
import { useClassicyAsset, useClassicyAssetTree, resolveClassicyAsset } from '@classicy/classicy'

// In a component: re-renders when that path is (re)registered, even after mount.
const alias = useClassicyAsset('systemArt', 'aliasBadge') ?? ''
const icon = useClassicyAsset('icons', 'applications.myApp.app') ?? ''

// Outside React (event handlers, reducers, utilities): read at call time.
const url = resolveClassicyAsset('cursors', 'hand')   // string | undefined

// A whole merged kind (a stable COPY, the default package's under the active one):
const wallpapers = useClassicyAssetTree('wallpapers')
```

- `resolveClassicyAsset(kind, dottedPath, packageId?, variant?)` returns the
  leaf from the given (or active) package's variant tree, then its base tree,
  then the default package's (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`,
  `"platinum"`, where the core's icon tree registers), else `undefined`.
  Components use `?? ""`. `variant` defaults to the active theme's when that
  theme belongs to the package, even when `packageId` is given; `""` reads
  the base tree alone. `resolveClassicyOwnAsset(kind, dottedPath, packageId?,
  variant?)` (and the hook `useClassicyOwnAsset(kind, path)`, for the active
  package) reads the package's own variant and base trees only, never the
  default package's: `undefined` says the package registered nothing there
  itself (the taskbar draws its Start flag and Start menu banner from a
  package's own `appleMenu` and `startMenuBanner` art only, never
  Platinum's Apple). `resolveClassicyThemeAsset(kind, dottedPath, theme)`
  resolves for a theme that need not be active (a preview of a sibling
  theme): `theme.package` (Platinum when absent) at `theme.assetVariant`,
  else its base tree, never the active theme's variant, with no warning.
- **Per-theme variants**: `registerClassicyAssets(kind, packageId, tree, {
  variant: "bw" })` (and `registerClassicyCursors`/`registerClassicySystemArt`
  with the same last argument) registers an extra tree for a named variant of
  the package (`CLASSICY_ASSET_VARIANT_NAME`: a letter or digit, then letters,
  digits, `_` or `-`, at most 64), deep-merged like the base tree. A theme
  selects it with `assetVariant: "bw"`, which the schema, theme files,
  persistence and custom-theme forks keep. The variant applies while the
  active theme belongs to the drawn package, and to another package's theme
  only when one of the drawn package's built-in themes names that variant
  (its knobs then complete from that built-in, §8; story 0235-xgi: a
  Platinum theme naming `bw` draws System 7's 1-bit art under System 7);
  `variant` defaults to that theme's, and every reader (`useClassicyAsset`,
  `useClassicyAssetTree`, `resolveClassicyAsset`, the published
  `--classicy-art-*` / `--classicy-cursor-*`) follows a theme switch. A
  variant's art is the drawing package's: it is drawn when that package
  takes the variant (the theme is its own, or one of its built-in themes
  names the variant) and registered trees for it. A theme naming a variant
  that draws no art (a misspelled name, a variant its package never
  registered, a variant only another package has) draws the drawing
  package's base assets and is warned once per page with `classicyLog`,
  whichever package draws it and whichever package's id a lookup is made
  with: `Theme asset variant "<v>" is not registered for package "<id>"; its
  base assets are used` for the drawing package when it takes the variant
  and never registered it, and for the theme's own package, when another
  draws, if that package is registered and never registered it either
  (both, when both hold); else `Theme asset variant "<v>" of package
  "<own>" is not drawn by package "<drawing>"; its base assets are used`
  (the variant is its own package's, or its package is not registered,
  and the drawing package takes none of another package's theme). A theme
  with no `package` is the default package's. So a System 7 Custom theme
  naming `sepia` drawn under Platinum warns for `"system7"`, System 7's
  1-bit theme drawn under Platinum warns that `bw` is not drawn by
  `"platinum"`, and so does a Custom theme naming `bw` whose package is not
  loaded: one the host dropped, or one a later import registers (a dynamic
  import, as Storybook's Package toolbar does), which is never named as
  lacking a variant it may well have. A theme whose variant the drawing
  package draws logs nothing: a Platinum theme naming `bw` under System 7
  draws System 7's 1-bit art, and the lookups the core makes with Platinum's
  id (`classicyCoreIcon`, `iconImageByType(type,
  CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`) read Platinum's base tree, as
  they should (0235-xgi N4). Each warning is checked after the current
  task, against what holds then (trees, or a drawing package, registered in
  the same module evaluation never warn), and one that no longer applies
  leaves no mark, so it is logged if it applies again (a variant another
  package drew, once its own package draws it). Lookups given an explicit
  `variant` (`resolveClassicyThemeAsset`) never warn. A variant is registered by its
  first accepted leaf: a variant registration whose every leaf is dropped
  (or that holds none) registers nothing, so a theme naming it is still
  warned. Wallpapers vary by name only
  (`registerClassicyWallpapers` registers the base tree); a theme picks its
  wallpaper with `desktop.backgroundImage` anyway.
- **Small icon images**: an `icons` leaf may be `{ src, small? }` as well as a
  string (base and variant trees alike). `resolveClassicyAsset` and
  `useClassicyAsset` still return the `src` string, so every `icon={…}` prop
  and persisted URL is unchanged; `resolveClassicyIcon(path)` returns both
  images. Small renders look the URL up: `resolveClassicyIconImage(src, px |
  true)` / `useClassicyIconImage` return the leaf's `small` when `px` is at
  most `CLASSICY_SMALL_ICON_SIZE` (16; `true` for a CSS-sized small surface),
  else `src`. `ClassicyIcon` (`size`), menu item icons, `ClassicyControlLabel`
  (`iconSize="sm"`), the file browser's list view, Control Strip modules
  (`ClassicyBevelButton` `iconSmall`, which picks the image only: it is for
  a surface whose stylesheet draws the button's icon at 16 px, as the
  Control Strip's does, and never sizes the icon) and the 16 px icons in PDF Viewer, About
  This Computer and Finder Preferences do this; a leaf with no `small`
  scales as before. A string registered over a leaf replaces it (no `small`).
  The keys decide the form: an object whose keys are `src` and optionally
  `small`, and nothing else, is a leaf, so a namespace whose only icons are
  named `src` (and `small`) registers as one; name such icons otherwise.
  List box and pop-up menu option icons, the window title bar's proxy icon and
  menu bar extension icons draw small too; `ClassicyIcon` and desktop icons
  draw small when `size` (or, without it, the theme's `desktop.iconSize`) is
  16 or less. A small image belongs to its `src` image: a leaf with no `small`
  that shares a `src` with a leaf that has one draws that `small`. If leaves
  sharing a `src` declare different `small` images, the most specific tree
  wins (variant, then the active package, then the default package), within a
  tree the first key, with one `classicyLog` warning per such `src`.
  `ClassicyInputDialog` draws its icon at the regular 32 px, so it draws the
  regular image. Platinum registers small images of its own: the list
  view's 16 px folder (`system.folders.directory`, `art/folder-small.webp`,
  cut pixel for pixel from HIGOS8 Fig. 2-24), over the core's 32 px folder;
  the hard disk's and the Trash's; and the Applications, Extensions and
  Control Strip Modules folders' (`system.folders.applications`,
  `.extensions`, `.controlStrip`), so a Finder window's proxy icon never
  scales a 32 px icon.
- **Selected icon images** (3.5, story 0197-s0z):
  `registerClassicySelectedIconImages(packageId, { [image]: selectedImage },
  { variant? })` gives, for an icon image's URL (full-size or small, as drawn),
  the image a selected icon draws instead, for the package's base look or,
  with `variant`, that variant's. `resolveClassicyIconImage(src, px, true)` /
  `useClassicyIconImage(src, px, true)` return it while that look is active
  (after the follow and small steps below), else the image unchanged. A
  selected `ClassicyIcon` or desktop icon draws it once it has loaded (each
  icon preloads it when it mounts; until then it keeps its plain image, so
  the package's own selected look never drops before the image arrives) and
  adds the `SelectedImage` part class to its mask pair (`classicyIconSelectedImage`,
  `classicyDesktopIconSelectedImage`), so the package's stylesheet can leave
  out its own selected look there; the mask keeps the plain image's shape.
  The small-icon `<img>` surfaces take it only when they can draw an icon
  selected (`ClassicyIconImage`'s `selectable` and `selected`; without
  `selectable` nothing is preloaded): the Finder list view does, for a
  selected row's icon (the table's cell context carries `selected`; the
  base sheet's darkening filter stands down over a selected image, marked
  `classicyIconSelectedImage`; System 7 replaces that filter with one keyed
  on `iconSelection.invert`, which inverts the icon in its 1-bit theme, as
  a selected desktop icon, and darkens it as the base sheet does in
  color). Menus, title bars, tabs and list boxes do
  not: 7.5 drew a selected Standard File row inverted with its icon as it
  is. A failed preload is not retried on the page.
  System 7 registers every color icon's pre-rendered selected rendering for
  System 7 Color (7.5 darkened through the 8-bit color table, which no CSS
  filter matches; `docs/system7-asset-inventory.md`, "Selected color icons").
- **A core icon URL stands for its key** (story 0193-801). Before picking
  the small image, `resolveClassicyIconImage` / `useClassicyIconImage` map a
  URL the default package registers for an icon key (the core's icons,
  `ClassicyIcons.*`, and anything a host registers there) to the image the
  active theme draws for that key: its variant tree, then the active
  package's base tree, then the default package's. So every icon surface
  draws an icon held as the core's URL (a captured `ClassicyIcons.*` value, a
  stored file-system `_icon`, a persisted desktop icon record, an `icon` prop)
  as the active package's, and follows a package or theme switch, while the
  value itself never changes. Under the default package with no variant every
  URL draws as is. Another package's URL and any URL no default-package key
  holds draw unchanged; a URL several keys share stands for the first in tree
  order, with one `classicyLog` warning per URL (naming the keys) when the
  active theme draws those keys differently.
  - **Store core URLs.** Code that stores an icon stores the core's
    (`resolveClassicyAsset("icons", path, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`,
    `iconImageByType(type, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`, the
    generic page, since the default package registers no
    `system.files.byType` key), never the active package's, so the stored bytes are the same under every package
    and nothing keeps another package's art after a switch. The file system
    does this for new folders, the derived folders, the Desktop Folder's
    desktop icons, and the Open and Save dialogs' volumes (their entries'
    fallback icons, the volumes' own icons and a saved file's icon).
  - **Opting out.** A host that wants an image drawn as is under every
    package passes its own URL (its own file, or an icon registered under
    its own key), not the core's: only a URL a default-package key holds
    follows the package.
  - **The surfaces.** `ClassicyIcon`, desktop icons, menu items, list box
    and pop-up menu options, the file browser's list view, the
    window title bar's proxy icon, menu bar extensions, `ClassicyControlLabel`,
    `ClassicyBevelButton`, PDF Viewer, About This Computer and Finder
    Preferences, and, since this story, `ClassicyTree`'s `leftIcon` and
    `rightIcon` (the Open and Save lists), `ClassicyTabs`' tab icons,
    `ClassicyComboBox`'s option icons, `ClassicyInputDialog`'s icon, `ClassicyAboutWindow`'s app icon,
    `ClassicyAssistant`'s label and accessory icons and the startup screen's
    extension parade, which drew a plain `<img>` before. Small surfaces
    (tree rows, standard and small tabs, combo box options, the assistant's
    label icon and `sm` accessory) draw the small image; the others draw the
    regular image. Pictures that are not icons (a picture well, a HyperCard
    image, Picture Viewer, the startup logo) stay plain `<img>`s, and the
    alerts, QuickTime controls and About This Computer's logo read their art
    from the registry at render.
- `useClassicyAsset(kind, path)` and `useClassicyAssetTree(kind)` subscribe via
  `useSyncExternalStore` (`subscribeClassicyAssets(listener)` is the raw
  subscription). The tree is a copy, stable until the next registration;
  never mutate it.
- **Never capture an asset in a module-scope constant**
  (`const arrow = ClassicyIcons.system.alias`). The value is frozen at import:
  it misses a host's later re-registration of that key under the default
  package, and an asset that is not an icon (system art, cursors, wallpapers)
  misses package switches too. A captured core icon URL does follow a package
  or theme switch on the icon surfaces (above), but not where it is used as
  anything else (a CSS `url()`, a plain `<img>`). `ClassicyIcons` is only the
  Platinum icon tree that gets registered; components read through the
  registry. Registration-time values such as a Control Strip module's
  `fileIcon` may name a core icon URL.

Moved: [Migrating icon overrides (breaking change)](../upgrading/icon-overrides.md).

Moved: [Migrating to the shared vocabulary (breaking change)](../upgrading/shared-vocabulary.md).

Moved: [Migrating to the scoped packages (breaking change)](../upgrading/scoped-packages.md).

Moved: [Migrating to Appearance Packages (breaking change)](../upgrading/appearance-packages.md).

Moved: [Upgrading: package knobs and the pixel-literal purge (Part H)](../upgrading/package-knobs-part-h.md).

### System art

`ClassicySystemArtKey` is a union of 66 keys. Platinum registers 46 of them;
the rest resolve to `undefined` and their consumers fall back to the stylesheet
default (or draw nothing). Each registered entry is published on the desktop
root as `--classicy-art-<kebab-key>` (pixel art excepted: its
`data:text/x-classicy-pixel-art` sources are no CSS images).

| Registered by Platinum | Notes |
|---|---|
| `appleMenu`, `sadMac`, `startupLogo`, `trashEmpty`, `trashFull`, `aliasBadge`, `helpButton`, `helpButtonPressed`, `aboutLogo` | read by the menu bar, crash screen, startup screen, Finder, desktop icons, `ClassicyHelpButton`, About This Computer (`helpButtonPressed`, the icon a held Help button draws, is read only by Platinum's sheet, as `--classicy-art-help-button-pressed`; Platinum's `helpButton` and `helpButtonPressed` are Mac OS 8.5's question mark in a circle, 15 x 14, cut from 8.5's Date & Time, the button 21 x 20 in 8.5's rings). The Trash art (and the generic folder, the core's `folders/directory.png` and Platinum's 16 px `system.folders.directory.small`) is Mac OS 8.5's, its shadow graded (an 8-bit mask, TN1142), where 8.1's 1-bit mask drew it opaque (the 8.5 audit's F10). Of the other core icons Platinum draws with 8.1's 1-bit mask and opaque #222222, #444444 or #555555 pixels, those 8.5 shows in a Finder window are 8.5's, as 8.5 draws them, each solved per pixel from 8.5 captures over two flat backgrounds and composited over both by `platinumIconShadows.test.ts` (integration review G rounds 5 and 6; `resources/README.md`). With an 8-bit mask, a graded shadow: the Clipboard, the System suitcase, System Resources, the System Folder and the Apple Menu Items, Extensions, Fonts, Preferences and PrintMonitor Documents folders, the generic preferences file, the font suitcase (`folders/suitcase.png`, the Fonts folder's), the sound file (`files/sound.png`, the System suitcase's), and the generic document and stationery (`files/file.png`, `files/stationary-black.png`, a gradient fill). With a 1-bit mask, as 8.5 still draws them, their dark pixels 8.5's own opaque shadow: AppleShare, Apple Guide, Ethernet, Contextual Menu, FM Radio, SystemAV, Time Synchronizer, Sherlock, Network Browser, QuickTime Settings, Internet, the caution icon, the Crayon and HTML pickers, PrintingLib (`printer.png`, without its LIB label), and five whose art the core had from elsewhere and now takes from 8.5: the generic extension (`extension.png`), QuickDraw 3D (`extensions/quickdraw.png`), QuickTime and QuickTime MPEG Extension (`extensions/quicktime.png`, `quicktime-mpeg.png`, 8.5's QuickTime 3 Q, not Mac OS 9's blue one) and Sound Manager (`extensions/sound-manager.png`). The rest were read from 8.5's own resources (integration review G round 7; Infinite Mac's "Mac OS 8.5 HD" disk read whole, every file's resource fork, since the emulator presents no CD, floppy or file server; references in `resources/mac-os-8.5-icons/`, compared pixel for pixel by the same test): the core icon is the 8.1-era resource of an ID, and 8.5 draws that ID's `icns`. Graded in 8.5 (Icon Services' System Resources, an `il32` image and `l8mk` mask), now 8.5's art: the CD-ROM (`drives/cdrom`, -3987), the floppy (`drives/floppy`, -3998), the RAM disk (`drives/rom`, -3988), the file server (`network/file-server`, -3972, which 8.5 draws as a networked drive) and the locked System Folder (`folders/folder-system-protected`, the System file's -3774); and the special folders under the keys the file system and the Finder draw, whose colors were 8.5's but whose shadow was other art, cut short beside the tab and below the folder: `folders/apple_menu_item`, `application_support`, `assistant`, `colorsync_profiles`, `contextual_menu_items`, `control_panels`, `control_strip`, `extensions`, `extras`, `favorites`, `fonts`, `help`, `internet`, `internet_search_sites`, `preferences`, `scripts`, `startup_items`, `system`, `text_encodings` and `utilities`. Still 1-bit in 8.5, the core's art its resource pixel for pixel: the DVD, DVD-Audio and DVD-Video volumes (UDF Volume Access), the external drive and the ProDOS and PC floppies (File Exchange), the network drive (the System file's -20725), `raid` (the Finder's ICN# 500), `big-switch-on`, `comport1`, `comport2`, `info`, `internet`, `files/file-invisible`, `file-pc`, `photo`, `settings-sync`, `slideshow`, `folders/folder-ldap`, `network/network-public`, `usenet`, `sherlock/search-files` and `sherlock`. Kept with their 1-bit masks because no resource on 8.5's disk matches them (the test's `NO_85_CAPTURE` names each): `big-switch-off` and `shut-down`, `mac`, `mac-wink`, `shockwave`, `files/internationalization`, `folders/folder-flip`, `network/ldap-directory`, `ssl`, `ssl-invalid`, `user-directory`, `sherlock/search-data`, and the 48-pixel `network/globe` and `globe-animated` (the disk holds no 48-pixel icon); and two that are not icons (`quicktime/cc.png`, a 306 x 230 picture; `rich-text-editor/menubar/bold-depressed.png`, a toolbar button) |
| `windowStripes`, `windowStripesRed` | the title-bar stripes, gray and red, in their own colors: one ridge (a white row over a #777777 one; the red art the white row alone, over the theme's dark red), the tile of each stripe band's `background` (`platinum-title-bar-stripes` in `_mixins.scss`); a movable alert box draws 8.5's stripes as gradients instead (`_Alert.scss`) |
| `windowUtilityTexture` | the white pixel of a floating window's raised dot, in a 3 × 3 cell, clear elsewhere: the tile of the dots' bands (`platinum-windoid-dots`), over the theme's #777777 shade a pixel down and to the right (Mac OS 8.5's; the Application Switcher's palette the same) |
| `windowGrip` | the grow-box grip (image) |
| `windowDither`, `windowControlBoxPressed` | a document window's control box face inside its 11-pixel #222222 frame, Mac OS 8.1's and 8.5's stepped diagonal from #999999 to white, and its pressed face (HIGOS8 Figure 5-7); the glyphs over it are the box's own `background` layers, #222222 lines at `--window-control-box-glyph-inset` (`platinum-window-control-box`) |
| `windowUtilityControlBox`, `windowUtilityControlBoxPressed` | a floating window's smaller box faces, Mac OS 8.5's Guide window's (the pressed one derived by Figure 5-7's rule) |
| `submenuArrow`, `popupArrows` (and their aliases `triangle`, `downArrow`) | the submenu triangle (`::after` image) and the pop-up double arrow (the indicator's image) |
| `sliderThumb`, `sliderThumbRect`, `sliderStrikes` | the slider thumb's image layers |
| `tabOutline` | a tab's outline as a picture, Mac OS 8.5's rounded tab 72 × 24. Platinum's stylesheet does not read it: it draws the tab itself on the border's pixel grid (`_Tabs.scss`), because the tab's ends are the same pixels at every width and a stretched image is not. A package may set it as the tab wrapper's background image, which the base sheet stretches over the wrapper |
| `quickTimeThumbSlider`, `quickTimeVolumeSlider` | the QuickTime controller's seek and volume thumbs, their `::-webkit-slider-thumb` images |
| `navShortcuts`, `navFavorites`, `navRecent`, `navRecentDimmed`, `navNetwork`, `navConnectServer`, `navNewFolder`, `navGrip` | Mac OS 8.5's Navigation Services dialog (`layout.fileDialog.kind: "navigation"`): the Shortcuts, Favorites and Recent buttons' icons (Recent's clock in color while Recent holds an item, `navRecent`, from Appearance's Choose a File, `platinum-85-nav-recent-enabled-512x384.png`, and gray while it is empty, `navRecentDimmed`), the Shortcuts menu's Network and Connect to Server… icons and the New button's folder (`<img>`s), and the size box's grip (`--classicy-art-nav-grip`), each cropped from 8.5's captures, the face transparent. System 7, which has no Navigation Services, registers a transparent SVG for each |
| `halftone`, `halftoneLarge` | the open-icon dot pattern (the mask of `platinum-halftone`'s `::before`, no fallback) and the pre-boot dither |
| `controlStripTab`, `controlStripCollapse`, `controlStripScrollLeft`, `controlStripScrollLeftDisabled`, `controlStripScrollRight`, `controlStripScrollRightDisabled`, `controlStripModuleArrow`, `popUpSliderTrack`, `popUpSliderThumb` | `ClassicyPixelArt` rows (`<ClassicyPixelArt art={key} />`, `useClassicyPixelArtRows`) |

`sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge` are badges a
package may register beside `aliasBadge`; nothing draws them yet, and no package
of this repository registers them.

Unregistered by Platinum (20 keys): the four badges above, `zoomGlyph`, `collapseGlyph` (images a package may lay over its control boxes' faces; Platinum draws its glyphs as background layers, so registers neither), `newFolderGlyph` (pixel art the file
dialog's New Folder button draws after "New", in its part
`classicyFileDialogNewGlyph`, which the base sheet hides; System 7 shows it
and hides the noun part `classicyFileDialogNewNoun`), `openFolderIcon` (the
image the flat file dialog's pop-up draws for the folder shown, else the
folder icon; System 7 registers 7.5's), `fileDialogFolderIcon` (the image a
flat file dialog's list draws for a folder row with no icon of its own, else
the folder icon; System 7 registers Standard File's, the folder two rows
higher), `controlStripTabRight` (a strip docked
right draws this art unflipped, marking its tab `classicyControlStripTabRight`,
when the active package registers it, else the left tab mirrored; System 7
registers 7.5.5's), `aboutBackground` (no Platinum art),
`menuCheck`, `menuDash` (the menu check and dash are `::before` glyphs in
Platinum's menu partial), `ditherChecker` (the dither vocabulary's checker
tile, a mask, §8 "Dither vocabulary"; Platinum draws no dithers),
`helpMenuTitle` (the menu bar draws it in place of the Help menu's title
text when the active package registers it, else the word "Help", which
stays the image's `alt`; Platinum titles its Help menu with the word),
`startMenuBanner` (the Windows shell's Start menu banner bitmap: the taskbar
draws it while the active package registers its own, marking the banner
`classicyStartMenuBannerArt` and naming it with the layout's
`taskbar.startBanner` text, else that text; Windows 98 registers Explorer's
bitmap 157; Platinum and System 7 have no taskbar), `taskbarPreview`,
`taskbarPreviewShadow` (the pieces Taskbar Properties' preview paints,
Windows 98's art), `findAnimation` (Find: All Files' search animation,
Windows 98's) and `bootScreen` (a
full-screen boot image: while the active package registers its own, read
with `useClassicyOwnAsset`, `ClassicyStartupScreen` draws it alone,
`div.classicyStartupScreen.classicyStartupScreenImage` with the `<img>`
contained in it, in place of the panel, progress bar and extensions parade,
keeping the boot sound, `duration` and the once-per-session gating; Windows
98 registers its animated LOGO.SYS as a GIF, and the Windows 95 theme's
`windows95` asset variant Windows 95's; Platinum and System 7 register none
and draw the panel).

The window, menu, pop-up, slider, tab and QuickTime art is drawn as **image layers**,
never masks, so it shows the colors the file holds (`currentColor` draws black
in an image), and a package recolors it by registering recolored files. A mask
over a theme color would recolor with the theme, but it anti-aliases edges
(and the stripes' row boundaries, drawn at fractional scales and positions)
differently from the one image: up to 21 levels off in Chromium and 25 in
Firefox for the stripes. Platinum must render as it did before it was a
package.

Images also load where masks may not. `mask-image` URLs are fetched in CORS
mode, and the CSS Masking spec requires that of every engine: a mask whose
file comes from another origin without CORS headers is dropped. Firefox
enforces it today; Chromium still draws such a mask, but that leniency is not
guaranteed. Both draw masks from `file:` pages, and a background image always
loads. So Platinum's art is safe when a host serves `dist/assets/` from a CDN
or packages the app for `file:`. Platinum's one mask art, the open icon's
halftone (below), is registered as an inline `data:` URI, so it needs no fetch
at all. System 7 does the same for its masks: the dither checker (below),
the art its title bars mask a token layer with, `windowStripes` (the
racing stripes) and `windowUtilityTexture` (the windoid's drag-bar dots),
and the 1-bit `appleMenu` and `helpMenuTitle` art, which masks an open
Apple or Help title's inversion layer, all registered as inline `data:`
URIs (their files still ship in `dist/assets/`, and its `verify:dist`
allows exactly these). Its color `appleMenu` and `helpMenuTitle` art stays
a file: the same mask is fetched there, but the layer it masks draws
nothing in color (`menuBar.titleArtInvert` is 0), so a mask dropped there
changes no pixel. The masks that remain are the icons'
`--classicy-icon-mask` (the icon's own image, any URL the host gives, and
the alias badge; `ClassicyFileBrowser`'s list rows,
`classicyFileBrowserViewTableRowContainer`, carry it too, the row's icon,
for a package that draws a selected icon through its shape, as Windows 98
does, while the row's `<img>` is unchanged): a host serving those from
another origin must send CORS headers, in every engine.

The four title-bar cap keys (`titleBarCapLeft`, `-Right`, `-LeftRed`,
`-RightRed`) and the split windoid keys (`windowUtilityShade`,
`windowUtilityHighlight`) are gone from the union: the caps were 0 px tall and
never painted, and the windoid texture is one image, `windowUtilityTexture`.

The icon dither (`platinum-halftone`, on every icon mask's `::before`) reads
`--classicy-art-halftone` as an alpha **mask**, tiled at 7% of the icon under
the icon mask, painted with a color token. There is no built-in fallback:
Platinum registers `halftone` (as an inline `data:` URI, so the mask never
needs a CORS fetch; `dist/assets/halftone.svg` still ships with the rest of
the art), asset lookups fall back to Platinum, and
`ClassicyDesktop` publishes the variable on its root, so a standalone
component's wrapper needs `useClassicyAssetVars()` (as for all of Platinum's
art) or its open icons lose the dither. Registering a `halftone` art changes
the dither of every icon. Only an image whose alpha carries the pattern works
there: a pixel-art source (`data:text/x-classicy-pixel-art`) is not an image,
so it cannot serve as that mask.

`triangle` and `downArrow` are true aliases of `submenuArrow` and
`popupArrows`: `registerClassicySystemArt` writes each alias with its key, so
registering either name registers both (a package that registers only
`submenuArrow` also covers `triangle`), and when one call gives the two names
different art, the key's art wins with a warning.

`registerClassicySystemArt` also checks each source's form against its key and
logs a `ClassicyAssetRegistry` warning, without refusing it, when it would draw
nothing: a plain image for one of the nine pixel-art keys (`controlStrip*`,
`popUpSlider*`, which need `encodeClassicyPixelArtRows` rows), or pixel art
for an image key. In development it also logs a key outside the union, such
as a removed `titleBarCap*` key registered by a JS host.

Platinum's own test (`platinumAssets.test.ts`) classifies every key in an
exhaustive `Record<ClassicySystemArtKey, boolean>`, so adding a key to the union
without deciding whether Platinum registers it is a type error (the registry's
own form table, `"image"` or `"pixelArt"` per key, is exhaustive the same way).

### Cursor roles

`ClassicyCursorRole`: `arrow`, `watch`, `hand`, `ibeam`, `crosshair`,
`resizeLr`, `resizeUd`, `resizeNwse`, `resizeNesw`, `resizeU`, `resizeD`,
`resizeL`, `resizeR`, `help`, `notAllowed`, `appStarting`. Platinum registers `arrow`, `watch`, `hand`, `resizeLr`,
`resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR`; `ibeam`, `crosshair`,
`resizeNwse` and `resizeNesw` have no Platinum file and stay unregistered, so
the browser's own cursor shows for them. `help` is the contextual Help
pointer What's This? shows over the active window (§4.8; WIG Ch.12 p.273,
Figure 12.2), read as `--classicy-cursor-help` with the browser's `help`
keyword behind it; Mac OS had no such mode, so neither Platinum nor System 7
registers it. `notAllowed` (Windows' Unavailable, the slashed circle) and
`appStarting` (Working in Background, the arrow with a small hourglass; WIG
Ch.4 Table 4.1) are read only by the Windows 98 package's stylesheet (a
refused drop's `data-classicy-drop="none"`, a loading PDF), as
`--classicy-cursor-not-allowed` and `--classicy-cursor-app-starting` with
the browser's `no-drop` and `progress` keywords behind them; Windows 98
registers USER.EXE's cursors 110 and 111, and no Mac package registers
either.

`useClassicyCursor()` returns a stable `setCursor(role?)` that reads the role
from the registry at call time and sets `document.body.style.cursor`; a role
with no registered cursor (or no argument) restores the default. For a cursor
over one element, use CSS instead: `cursor: var(--classicy-cursor-<role>,
url('data:,')) <x> <y>, <keyword>` (the window grow box, a window's sizing
border under `layout.window.frameEdges: "resize"`, §4.1, and the split-view
dividers do this; inside a desktop, `.classicyDesktop { cursor: default }`
hides a body cursor anyway).

### CSS variables

`ClassicyDesktop` defines one custom property per registered cursor and system
art entry on its root element, as a `url("…")` value (`useClassicyAssetVars`
returns the same map; the names are camelCase keys turned kebab-case):

- `--classicy-cursor-<role>`: `--classicy-cursor-arrow`, `-watch`, `-hand`,
  `-ibeam`, `-crosshair`, `-resize-lr`, `-resize-ud`, `-resize-nwse`,
  `-resize-nesw`, `-resize-u`, `-resize-d`, `-resize-l`, `-resize-r`.
- `--classicy-art-<key>`: one per system-art key, e.g.
  `--classicy-art-alias-badge`, `--classicy-art-window-grip`,
  `--classicy-art-slider-thumb`.

Only registered entries are defined, and they update when a registration
changes. Use them in your own SCSS inside the desktop, with a fallback because
an undefined variable voids the whole declaration:

```scss
.myDivider {
  cursor: var(--classicy-cursor-resize-lr, url('data:,'))
    var(--classicy-cursor-resize-lr-hotspot, 8 8), col-resize;
}
```

A cursor registered as `{ src, hotspot: [x, y] }` (whole numbers, 0–127) also
defines `--classicy-cursor-<role>-hotspot` (`"x y"`); the hotspot belongs to
the image, so a role reads it from whichever tree its image resolves from.
`useClassicyCursor` sets it too, and `resolveClassicyCursorHotspot(role)`
returns it. Without one, the stylesheet's fallback applies (`8 8` above).
Because the hotspot is stored with the image, never hotspot an image another
package shares, such as the core's own cursor images: the hotspot would
follow that image into every package that draws it. Register a file of your
own with the hotspot, or leave the shared image without one (System 7 keeps
the core's hand that way, unhotspotted).
`ClassicySplitView`, the window's grow box and the PDF viewer's pan tool use
exactly this form. The
variables are scoped to the desktop root, so they do not exist outside it.

Platinum draws all of its window, menu, pop-up, slider and tab art from these
variables (image layers, see "System art"); `_assets.scss` holds no art, only
the package root's custom properties (`platinum-root-properties`).
