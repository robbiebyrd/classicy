[Upgrading](../UPGRADING.md)

### Migrating to Appearance Packages (breaking change)

Classicy's look is now the Platinum **Appearance Package** (§8, "Appearance
Packages"): structure stays in `classicy.css` (`classicy.base`), and every
bevel, border, gradient and piece of art moved into Platinum's own stylesheet
(`classicy.package`, scoped under
`.classicyDesktop[data-classicy-appearance="platinum"]`). Rendering inside
`ClassicyDesktop` looks exactly as before. What changes for hosts:

- **The theme partials moved and were renamed.** Through 2.1.x, Platinum's
  SCSS was `classicy/scss/appearance`, `classicy/scss/scrollbars` and
  `classicy/scss/assets` (with the theme list at `classicy/scss/themes.json`
  and the fonts at `classicy/scss/fonts`); `@classicy/classicy/scss/*` is now the
  vocabulary. Platinum's SCSS is at `@classicy/appearance-platinum/scss/*`
  (`mixins`, `scrollbars`, `assets`), and the mixins are renamed to
  kebab-case with a `platinum-` prefix. The helpers that are not Platinum's
  moved to the vocabulary, `@classicy/classicy/scss/layout`. (Pre-release builds
  exposed the same partials as `classicy/scss-platinum/*`; that bridge is
  gone too, and the table applies to it unchanged.)

  ```scss
  // before (2.1.x)
  @use 'classicy/scss/appearance';
  .bar { @include appearance.platinumWindowControlBoxBorder; }
  // after
  @use '@classicy/appearance-platinum/scss/mixins';
  .bar { @include mixins.platinum-window-control-box-border; }
  ```

  | Before (`classicy/scss/appearance`, `scrollbars`, `assets`) | Now |
  |---|---|
  | `appearance.platinumMenuFrame`, `platinumMenuDivider` | `mixins.platinum-menu-frame`, `platinum-menu-divider` |
  | `appearance.platinumBoxShadow`, `platinumWindowBoxShadow` | `mixins.platinum-box-shadow`, `platinum-window-box-shadow` |
  | `appearance.platinumWindowBorder` | `mixins.platinum-window-border` |
  | `appearance.platinumWindowHeaderBorder`, `platinumWindowHeaderBorderDepressed` | `mixins.platinum-window-header-border`, `platinum-window-header-border-depressed` |
  | `appearance.platinumWindowInnerBoxShadow`, `platinumWindowInnerBoxShadowOuter`, `platinumWindowInnerBorder` | `mixins.platinum-window-inner-box-shadow`, `platinum-window-inner-box-shadow-outer`, `platinum-window-inner-border` |
  | `appearance.platinumWindowControlBox`, `platinumWindowControlBoxBorder`, `platinumWindowControlBoxDepressable` | `mixins.platinum-window-control-box`, `platinum-window-control-box-border`, `platinum-window-control-box-depressable` |
  | `appearance.platinumWindowUndepressable`, `platinumWindowDepressable`, `platinumWindowDepressed` | `mixins.platinum-window-undepressable`, `platinum-window-depressable`, `platinum-window-depressed` |
  | `appearance.platinumDepressableDefault`, `platinumDepressableBoxShadowActive` | `mixins.platinum-depressable-default`, `platinum-depressable-box-shadow-active` |
  | `appearance.theme-halftone($color, $size)` | `mixins.platinum-halftone($token, $size)`: `$token` is a color custom-property name (`"--color-black"`), not a color, and the dots are painted on the element's `::before` (the element gets `position: relative`) |
  | `appearance.encode-color($string)` | Nothing: removed, since `platinum-halftone` no longer bakes a color into its data URI |
  | `appearance.px-rect(…)` | `layout.classicy-px-rect(…)` (`@use '@classicy/classicy/scss/layout'`) |
  | `appearance.no-select` | `layout.classicy-no-select` |
  | `scrollbars.scrollbars`, `scrollbars-split-arrows`, `scrollbars-themed` | `scrollbars.platinum-scrollbars`, `platinum-scrollbars-split-arrows`, `platinum-scrollbars-themed` |
  | `scrollbars.scrollbars-inactive` | Nothing: removed. Classicy included it on the inactive window's root, which never scrolls (its contents do), so it never drew; if you used it on a scroller of your own, copy its rules from the 2.1.7 source, `src/SystemFolder/ControlPanels/AppearanceManager/styles/scrollbars.scss` (no Classicy release after 2.1.7 ships them) |
  | `scrollbars.sb-glyph-up`/`-down`/`-left`/`-right`, `sb-btn-box`, `sb-btn-pressed` | `scrollbars.platinum-scrollbar-glyph-up`/`-down`/`-left`/`-right`, `platinum-scrollbar-button-box`, `platinum-scrollbar-button-pressed` |
  | `assets.$…` (the art variables) | Gone: read the registered art as `var(--classicy-art-<key>)` ("System art", below). `@classicy/appearance-platinum/scss/assets` exports only `platinum-root-properties` |
  | `classicy/scss/themes.json` (the theme list) | `getAllThemes()` (the `presets` of `packages/appearance/platinum/src/platinum.json`) |
  | `classicy/scss/fonts` (the `@font-face` rules) | Nothing: the Platinum package registers its fonts at runtime. Strict-CSP hosts link `@classicy/appearance-platinum/classicy-platinum.fonts.css` (§1) |
- **Hand-built Classicy markup needs the vocabulary.** Markup a host builds to
  look like Classicy's (a CMS chrome, a custom menu bar or title bar) needs the
  bare state classes (§4.0.1) and the part attributes that flex `order` keys on:
  `data-classicy-part` on menu-bar clusters (`apple`, `app`, `help`,
  `switcher`, `extensions`, `clock`) and `data-classicy-control` on title-bar
  boxes (`close`, `zoom`, `collapse`). Without them the parts sort by their
  default order and, for one, the zoom box lands left of the title.
- **Compiling Platinum's SCSS needs a package importer.** Its partials `@use`
  the vocabulary as `pkg:@classicy/classicy/scss/*`, so pass Sass's
  `NodePackageImporter` (Vite: `css.preprocessorOptions.scss.importers`). Import
  it from the Sass package the build compiles with: `sass-embedded` for a host
  on `sass-embedded`, `sass` for one on `sass`.
- **Components outside a desktop lose their look.** The package's rules only
  match inside an element carrying `class="classicyDesktop"` and
  `data-classicy-appearance="platinum"`; wrap standalone components in one,
  with the theme and asset variables spread on it (§1, "Cascade layers"). A
  portal that falls back to `document.body` (no `#classicyDesktop` mounted) is
  unstyled the same way.
- **Strict-CSP hosts link three files.** `dist/classicy.css` no longer
  carries the look, and `dist/fonts.css` is gone: link
  `@classicy/appearance-platinum/classicy-platinum.css` right after
  `classicy.css`, then `@classicy/appearance-platinum/classicy-platinum.fonts.css`
  for the fonts (§1). Both are the Platinum package's, in its own `dist/`.
- **Platinum's art is registered system art.** The window, menu, pop-up,
  slider and tab art is read as `var(--classicy-art-<key>)`, which only
  `ClassicyDesktop` (and Storybook's frame) define. A standalone component
  needs `useClassicyAssetVars()` spread on its wrapper too, or its art is
  missing: for a slider the thumb's whole `background` shorthand, body
  gradient included, is invalid at computed-value time. The published
  `platinum-window-control-box` and `platinum-window-control-box-depressable`
  mixins (one mixin under two names, arguments `($face, $pressed, $glyph)`
  optional) draw Mac OS 8.1's box: a #222222 border around the registered
  face, `--classicy-art-window-dither`, and the pressed face,
  `--classicy-art-window-control-box-pressed`, while held, so a host using
  them outside a desktop must define both (or accept no face);
  `platinum-window-control-box-border` is the old #222222 border and inner
  bevel, unchanged. They
  and `platinum-menu-divider` draw only the look: the box's size and its
  `::before`/`::after` geometry, and the divider's full-width stretch, are
  base structure ("What the base sheets already carry", §8), so a host
  including them on an element of its own sets those itself.
- **The window frame draws the window's title bar.** `ClassicyWindowFrame`
  renders `ClassicyWindowTitleBar` (§4.1); its `classicyWindowFrameTitleBar`
  and `classicyWindowFrameTitleText` classes are gone. Target
  `.classicyWindowFrame .classicyWindowTitleBar` and
  `.classicyWindowFrame .classicyWindowTitleText` instead.
- **The Control Strip and pop-up slider row constants are no longer
  exported** (`controlStripTab`, `controlStripCollapseGlyph`,
  `controlStripScroll{Left,Right}{,Disabled}`, `controlStripModuleArrow`,
  `popUpSliderTrack`, `popUpSliderThumb`). They are Appearance Package data:
  read them with `useClassicyPixelArtRows(key)` (key `controlStripCollapse`
  for the old `controlStripCollapseGlyph`), draw them with
  `<ClassicyPixelArt art={key} />`, and replace them with
  `registerClassicySystemArt(packageId, { [key]: encodeClassicyPixelArtRows(rows) })`.
- **Text glyphs moved to package CSS.** The menu check and mixed dash, the
  pop-up and combo-box check, the bevel button arrows (▸ ▾), the placard
  arrow (▾), the file input's remove cross (✕) and the HyperCard tools
  palette's armed ✓ are no longer text: each component renders an empty
  `aria-hidden` span and the package draws the glyph as `::before`/`::after`
  content (§8, "Glyphs and colors a package supplies"). A host test or script
  that reads those spans' `textContent`, or queries `getByText("✓")`, now
  gets `""` or no match; assert the state instead (`aria-checked`,
  `aria-pressed`, the `checked`/`mixed`/`selected` state classes).
- **Checkable menu items and palette entries changed role.** A
  `ClassicyMenuItem` with `checked` set (`true`, `false` or `"mixed"`) renders
  as `role="menuitemcheckbox"` with that `aria-checked` (§4,
  `ClassicyMenuItem`), so `getByRole("menuitem", { name })` misses it; query
  `menuitemcheckbox` (and, since 3.8, `menuitemradio` for an option item,
  one with `mark: "bullet"`, such as Finder's View as Icons / View as
  List). A HyperCard tools-palette entry is `role="button"` with
  `aria-pressed` (a toggle: pressing the armed entry again disarms it).
- **Caption colors are custom properties.** A `captionStyle`'s colors reach
  the cue as `--classicy-caption-fg`/`-bg` and their `-alpha` properties,
  composed by `.quickTimePlayerCaptions.quickTimePlayerCaptionsCustomStyle` in
  `classicy.base`, not as inline `color`/`background-color`. A host reading
  the cue's `style.color` gets `""`, and the precedence changed: host CSS in
  `classicy.user`, or unlayered, now beats the viewer's caption colors. To
  theme captions and still honor a `captionStyle`, select
  `.quickTimePlayerCaptions:not(.quickTimePlayerCaptionsCustomStyle)` (§4.9).
- **`ClassicyKbd` wraps each modifier glyph** in its own
  `<span class="classicyKbdModifier" data-classicy-part="modifier-<name>">`
  (inside its own cap in `keycaps`). The text is unchanged, but snapshots of
  its child structure change.
- **Host overrides keep working.** Unlayered host CSS, host layers and
  `classicy.user` outrank `classicy.package` just as they outrank
  `classicy.base`, and resets in the reserved `classicy.base.host` sublayer
  still yield to both.
- **Appearance Manager and Screen Saver behavior changes.** The Screen
  Saver's schema-derived options form is now `ClassicySchemaForm` (§4.4), so
  an undescribed field shows its humanized key ("Speed seconds") instead of
  the raw key, and a number entry is clamped to the field's `.min()`/`.max()`
  and rounded for `.int()`, with an implicit floor of 0 when there is no
  `.min()` ("Screen savers", the two behavior changes). Custom themes are now
  one slot per package: a non-Platinum theme persisted under the legacy
  `"custom"` id (an import made before its package registered) is moved aside
  to `custom-2` (or the next free number), keeping its name and data, the
  first time a Platinum built-in forks (§8, "Custom themes and color edits").
- **Fixed: Firefox and the tab strip's scroll bar.** In the shipped
  `dist/classicy.css` the tabs stylesheet came before the desktop's, so the
  desktop's Firefox scroll-bar fallback beat `.classicyTabScroller
  { scrollbar-width: none }` and Firefox users of the built library saw a
  scroll bar under tab strips. The package re-asserts the tab scroller's rule
  after the desktop's, so it is hidden everywhere.
