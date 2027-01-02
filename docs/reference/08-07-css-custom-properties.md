[Reference index](../AGENT-REFERENCE.md) · §8, "CSS custom properties"

### CSS custom properties

The active theme is materialized as CSS custom properties by
`getThemeVars(theme, packageId)` (the active package's id: a theme of another
package takes that package's knobs) and applied inline on the desktop root by
`ClassicyDesktop` — so they are available to (and only to) elements rendered
inside the desktop. **Style your own components with these variables**, never
hard-coded colors/sizes, and they will follow theme changes automatically:

```css
.myPanel {
    background: var(--color-system-03);
    border: var(--control-frame-width) solid var(--color-window-border);
    font-family: var(--ui-font);
    font-size: var(--ui-font-size);
}
```

Theme-driven variables (values change per theme):

| Family | Variables |
|---|---|
| Core palette | `--color-black`, `--color-white`, `--color-alert`, `--color-error`, `--color-outline`, `--color-select`, `--color-highlight` |
| Highlight text | `--color-highlight-text`, derived: `--color-white` on a black Highlight Color (pure black or the theme's own `black`: 8.1's Black & White, which inverts), else `--color-black`, a dark highlight such as navy included (the List Manager's hilite mode colors white with the highlight and keeps black text black; `classicyIsBlackHighlight`). Selected text (`*::selection`, the base sheet) and both packages' selected list rows and tree nodes are the Highlight Color with this text (Platinum draws Standard File's selected row across the whole list, as Mac OS 8.5 does, `resources/screenshots/mac-os-8.5/date-time/85-standard-file-highlight.png`), as Mac OS 8.1 draws a selection in the one color its Appearance control panel sets (HIGOS8 Figure 1-4). Platinum's presets set their accent's highlight (their `theme-02`, Lavender's #CCCCFF by default), System 7's black. A Platinum theme saved before Platinum drew the Highlight Color (theme format 1: a desktop state with no `Appearance.themeFormat`, a version 1 theme file or link) whose Highlight is exactly 0xAAAAAA, the value every Platinum preset held then, is read with its accent's highlight, `color.theme[1]`, on load (`ClassicyThemeFormat.internal.ts`): its customs and active theme, once, since the state saved after holds the current `themeFormat`; a format 2 or later theme keeps its Highlight, 0xAAAAAA (the Aluminum crayon) included. A host's own themes (`ClassicyDesktopLoadThemes`, a `defaultState` seed) and a bare theme object are read as written: a host theme copied from an older Platinum preset sets its Highlight to its `color.theme[1]` |
| System grays | `--color-system-01` … `--color-system-07` (light → dark; `03` is the standard control-surface gray) |
| Theme accents | `--color-theme-01` … `--color-theme-07` (light → dark accent ramp) |
| Window chrome | `--color-window-border`, `--color-window-border-outset`, `--color-window-border-inset`, `--color-window-frame`, `--color-window-title`, `--color-window-document` |
| Window metrics | `--window-control-size`, `--window-border-size`, `--window-padding-size`, `--window-scrollbar-size`, `--window-scrollbar-arrow-size` |
| Typography | `--header-font`/`--header-font-size`, `--body-font`/`--body-font-size`, `--ui-font`/`--ui-font-size`, `--mono-font`/`--mono-font-size`, `--digital-font`/`--digital-font-size` |
| Package colors | `--package-color-<family>-<key>`: the active theme's `color.families` ("Package color families" below), e.g. Platinum's `--package-color-gray-ramp-step2` |
| Package fonts | `--package-font-<name>`, `-size`, `-weight`: the active theme's `typography.families` ("Package font families"), e.g. Windows 98's `--package-font-menu-size`; none for a theme without them |
| Desktop | `--desktop-icon-size`, `--desktop-icon-font-size`, `--desktop-background-image`, `--desktop-background-color`, `--desktop-background-repeat`, `--desktop-background-position`, `--desktop-background-size`; fixed: `--icon-small-size` (16px), `--icon-size-regular` (32px) |

**Package color families.** An Appearance Package may declare colors of its
own beside the 28 core colors (`CLASSICY_THEME_COLOR_TARGETS`, which do not
change), the way it declares measurement families. They are additive, 3.5.

- **Theme data.** `color.families.<family>.<key>`, a 24-bit RGB integer
  (`ClassicyThemeColors.families?`, `ClassicyThemeColorFamilies`). Family and
  key names are lowercase-first camelCase (`CLASSICY_MEASUREMENT_NAME`;
  `constructor` and `prototype` refused). `families` sits under `color` so a
  theme's colors stay in one place, and no core color key is or will be
  named `families`.
- **Variables.** Each leaf is emitted by `getThemeVars` as
  `--package-color-<family>-<key>`, kebab-cased (`classicyColorFamilyVars`,
  `classicyColorFamilyVarName`, `ClassicyThemeColorFamilies.ts`):
  `grayRamp.step2` → `--package-color-gray-ramp-step2`, `stepA` →
  `--package-color-gray-ramp-step-a`. The `--package-color-` prefix
  (`CLASSICY_PACKAGE_COLOR_VAR_PREFIX`) is the packages' namespace: no core
  variable has it, and it is reserved whole (`isReservedClassicyThemeVar`),
  so no measurement family (`packageColor`, say) can make one; the walker
  skips such a measurement with one warning. `--color-*` stays the core's
  (H-R16). Two leaves that kebab-case to one variable (`grayRamp.stepA`,
  `gray.rampStepA`): the first in key order wins, one `ClassicyAppearance`
  warning. A leaf that is not a 24-bit color, or a bad name, emits nothing.
  Read them from a package's own stylesheet only, and always with a core
  token as fallback (`var(--package-color-gray-ramp-step2,
  var(--color-system-07))`): a theme of another package drawn under the
  package (a host-loaded theme, one a dropped package left) emits none, and
  a read without a fallback would be an invalid declaration. No base
  stylesheet reads one (the core floor holds none); the var-coverage test
  checks each package sheet against its own themes' emitted variables and
  requires the fallback. Collisions resolve the declared families first
  (the theme's package's `defaults.color.families`), so a family a theme
  file adds never shadows one the package declares.
- **Package metadata.** `ClassicyAppearancePackage.colorFamilies`
  (`ClassicyAppearanceColorFamilies`): family → `{ label, colors: key →
  { label } }`, like `knobs`. The package schema refuses a declared color
  that `defaults.color.families` holds no value for.
- **Completion.** `classicyThemeColorFamilyDefaults(packageId)` is the
  registered package's `defaults.color.families` (a missing id the default
  package's; an unregistered id `undefined`: never another package's, since a
  package's colors are its own look). `withDefaultThemeColorFamilies(theme,
  defaults)` fills a theme saved before a family existed key by key
  (copy-on-write; present valid colors win, unknown families and keys are
  kept). `getThemeVars`, the Colors tab, theme export, host-loaded themes
  (`readClassicyLoadedThemes`) and package activation complete; a theme of an
  unregistered package is left whole.
- **Editing.** The Colors tab adds one group per declared family after the
  core groups (the family's `label`; a swatch per color, labeled by its
  `label`; id `appearance_color_family_<family>_<key>`). An edit dispatches
  the family form `ClassicyDesktopChangeColor { family, key, color }`
  (`ClassicyThemeColorFamilyChange`, predicate `hasThemeColorFamilyChange`,
  which requires no `colorKey`). The tab lists, and the reducer accepts,
  only the colors the active theme's own package declares
  (`isDeclaredThemeColorFamily`; an unregistered package declares none,
  others are refused with a warning), so an edit never writes a family the
  theme's package does not draw and writes through
  `editActiveClassicyTheme`, so the first edit forks a built-in into its
  package's Custom theme, as every color edit does (`setThemeColorFamily`
  creates the family when the theme lacks it). The `{ colorKey, index?,
  color }` form is unchanged.
- **Persistence.** Built-ins persist as references, as before. Every other
  theme of a registered package is stored without the family colors equal
  to its package's defaults (`withoutDefaultThemeColorFamilies`, as
  measurements are, H-R17), so a later fix to a package's color reaches
  every theme that never changed it; a theme of an unregistered package is
  stored whole.
- **Theme files.** `ClassicyThemeSchema` keeps `color.families` (each leaf a
  color, names as above, `constructor` and `prototype` refused), optional,
  so a file without it loads. Export
  writes every family color, completed. A build without the capability
  strips the unknown key, so a file with families still loads there in its
  core colors; a theme whose package is not registered is refused as
  before.
- **Platinum** declares `grayRamp`, HIGOS8's 16-step gray ramp in 0x11
  steps, `step1` (#111111) to `stepE` (#EEEEEE) (0 and F are black and
  white), labeled "Gray Ramp" "1" … "E", in `platinum.json`
  `defaults.color.families` only (the presets are filled when it
  registers). Its slider reads them (the channel's #222222 border and
  #AAAAAA etch and fill, the tick's #888888 shadow, the ghost's grays), so
  it draws Figs. 2-18 and 2-19 at rest, and Fig. 2-17's ghost in the figure's own grays;
  so does its checkbox (Fig. 2-8's #444444, #555555, #777777, #888888,
  #999999 and #AAAAAA, the new steps 5, 7 and 9 falling back to
  `--color-system-06`, `-05` and `-04`). It also declares
  `controlStrip.face` / `shadow` / `darkEdge` (#C0C0C0 / #A0A0A0 /
  #404040), the grays of Mac OS 8.5's Control Strip, which the ramp does
  not hold; they fall back to `--color-system-03`, `-04` and `-06`. **System 7** declares
  `outlineTriangle.checker` (#9999FF in color, white in 1-bit) and
  `controlStrip.face` / `darkEdge` / `shadow` / `pressedFace` (#CCCCCC /
  #444444 / #AAAAAA / #888888; white / black / black / white, the 1-bit
  strip drawing its grays through the 50% checker), and
  `controlStrip.pressedGlyphInk` / `pressedGlyphLight` / `pressedGlyphDark`
  (black / #777777 / #222222; white / black / black), a pressed collapse
  box's glyph darkened, inverted in 1-bit, as 7.5.5 draws it. **Windows 98**
  declares `titleBar`, `selection`, `tooltip`, `desktop`, `text`
  (`button`, `gray`: ButtonText and GrayText), `scrollBar` (`track`:
  Scrollbar), `sizingBorder` (`active`, `inactive`: ActiveBorder and
  InactiveBorder), each scheme's own values from Windows 98 SE's SHELL2.INF
  (the Windows 98 section below), and `help` (`jump`: a Help topic's text
  jump, WinHelp's green, #008000 in every scheme).

**Package font families.** An Appearance Package may hold fonts of its own
in a theme beside the core typography (`ui`, `header`, `body`, `mono`,
`digital`, which do not change), the way it holds colors. Additive, 3.8;
Platinum and System 7 hold none and emit none.

- **Theme data.** `typography.families.<name>`: `{ font, size?, weight? }`
  (`ClassicyThemeFontFamily`, `ClassicyThemeFontFamilies`,
  `ClassicyThemeFontFamilies.ts`): `font` a font stack the schema's
  `fontStack` accepts (family names, quotes and commas), `size` a font size
  within 8–72 px, `weight` 100 to 900 in hundreds. Names are
  lowercase-first camelCase (`constructor`, `prototype` and `__proto__`
  never). Windows 98 holds each scheme's `caption`, `smallCaption`, `menu`,
  `message` and `icon` fonts there (the icon font's size is the theme's
  `desktop.iconFontSize`, so it has none).
- **Variables.** `getThemeVars` emits `--package-font-<name>` (the stack),
  `--package-font-<name>-size` (px, when set) and
  `--package-font-<name>-weight` (when set), kebab-cased
  (`classicyFontFamilyVars`, `classicyFontFamilyVarName`): `smallCaption` →
  `--package-font-small-caption`. The prefix
  (`CLASSICY_PACKAGE_FONT_VAR_PREFIX`) is reserved whole
  (`isReservedClassicyThemeVar`), so no measurement family makes one; two
  names that make one variable (`smallCaption`'s size and a family
  `smallCaptionSize`) keep the first in key order, one warning. A malformed
  entry, an unsafe stack, a size or weight out of bounds emits nothing.
  Read them from a package's own stylesheet with a core fallback, a
  typography variable for a stack or a size and a keyword for a weight
  (`var(--package-font-menu, var(--ui-font))`,
  `var(--package-font-menu-weight, normal)`): the var-coverage test
  requires it.
- **Package metadata.** `ClassicyAppearancePackage.fontFamilies`
  (`ClassicyAppearanceFontFamilies`): name → `{ label }`. The package
  schema refuses a declared font that `defaults.typography.families` holds
  no value for.
- **Editing.** The Fonts tab adds a row per family the active theme holds
  after the core rows, in the declared order and labeled by it (else by
  name; `listClassicyThemeFontFamilies`): a family pop-up (the font
  registry) and a size spinner when the entry has a size. They dispatch
  `ClassicyDesktopChangeFont { family, font }` and
  `ClassicyDesktopChangeFontSize { family, fontSize }` (predicates
  `hasFontFamilyFont`, `hasFontFamilySize`), which edit only a family the
  active theme holds, checked before the edit so a refused change never
  forks a built-in; the `fontType` forms are unchanged. The weight is the
  theme's.
- **Persistence and theme files.** The families are stored, exported and
  imported with the theme, whole (`ClassicyThemeSchema` keeps them,
  optional; a build without the capability strips them and loads the theme
  in the core fonts). A theme without them is not completed from its
  package: every read has its core fallback.

**Layout metrics** are theme data too. The inputs live in the theme JSON under
`measurements.<family>` (Platinum defaults in `CLASSICY_DEFAULT_THEME_METRICS`,
`ClassicyThemeMetrics.ts`; they are Apple's HIG Ch. 3 values).
`classicyMeasurementVars` (same file) emits every numeric input as
`--<family>-<key>`, kebab-cased. An Appearance Package may add families of its
own (`measurements.controlStrip.cellHeight` → `--control-strip-cell-height`).
Family and key names must be lowercase-first camelCase; other names are
refused by the schema and skipped by the walker. When two inputs kebab-case to
the same variable (`windowTitle.barHeight` and `window.titleBarHeight`), the
first wins: core inputs always win, then package families in key order. Each
collision is logged once as a `ClassicyAppearance` warning. The core inputs:

| Theme JSON | Variable | Platinum |
|---|---|---|
| `measurements.window.borderSize` | `--window-border-size` | 1 |
| `measurements.window.controlSize` | `--window-control-size` | 12 |
| `measurements.window.paddingSize` | `--window-padding-size` | 6 |
| `measurements.window.scrollbarSize` | `--window-scrollbar-size` | 17 |
| `measurements.window.titleBarHeight` | `--window-title-bar-height` | 19 |
| `measurements.window.utilityTitleBarHeight` | `--window-utility-title-bar-height` | 10 |
| `measurements.control.height` | `--control-height` (also `--button-height`) | 20 |
| `measurements.control.labelGap` | `--control-label-gap` | 5 |
| `measurements.control.staticTextHeight` | `--control-static-text-height` | 16 |
| `measurements.button.minWidth` | `--button-min-width` (standard OK/Cancel) | 58 |
| `measurements.button.textPadding` | `--button-text-padding` | 8 |
| `measurements.button.gap` | `--button-gap` | 12 |
| `measurements.groupBox.marginSide` / `marginTop` / `marginBottom` | `--group-box-margin-side` / `-top` / `-bottom` | 10 / 12 / 10 |
| `measurements.groupBox.titlePad` | `--group-box-title-pad` | 3 |
| `measurements.groupBox.gap` | `--group-box-gap` (frame to frame, stacked) | 12 |
| `measurements.layout.itemGap` | `--layout-item-gap` | 4 |
| `measurements.layout.groupGap` | `--layout-group-gap` | 16 |
| `measurements.layout.dialogEdge` | `--layout-dialog-edge` | 12 |

**Package knob families.** Platinum adds 39 families of its own (254 keys)
to the core five, in `packages/appearance/platinum/src/platinum.json`
`defaults.measurements` only (the 21 presets carry the core five and are
filled from `defaults` when Platinum registers them, H-R8). Each key is
emitted as `--<family>-<key>` like a core input. Pixel-matched surfaces
(the Control Strip, the menu frame, the Pager, Balloon Help, the pop-up
slider, the scroll-bar thumb grip, HyperCard, Finder, Apple Guide, the
Color Picker, the dialogs and the file input) read these instead of `Npx`
literals.

- **Options tab (H-R4).** Platinum declares `knobs` metadata
  (`{ label, min, max, default }`, `default` equal to the
  `defaults.measurements` value, every value a whole number) for six
  families only: `controlStrip`, `menuFrame`, `pager`, `balloonHelp`,
  `popUpSlider` and `scrollbar`, 45 knobs. Those six are the Options tab's
  groups under Platinum. The other 33 families are emitted and editable in
  theme files, but have no knob and no spinner.
- **Structural knobs (H-R13).** A knob variable that a base stylesheet
  (`classicy.base`) or component code reads is part of the component's
  interface, not of Platinum's look: every package's themes must emit it.
  So is one Platinum's own partials read without a fallback, since
  `ChangeTheme` may draw any package's theme under Platinum, whose sheet
  then reads that theme's variables (story 0225-ci7: a System 7 theme drawn
  under Platinum emitted no `--slider-*`, and the slider lost its channel,
  indicator and ticks).
  The core floor guarantees that: `CLASSICY_CORE_MEASUREMENT_DEFAULTS`
  (`src/Appearance/ClassicyCoreTheme.ts`, the core's own data at Platinum's
  values) holds the core five and every structural knob, and
  `classicyThemeMeasurementDefaults` completes every theme from it before
  the package's own values, so a package changes such geometry by
  overriding the knob's value, never the base CSS. 203 of the 254 are
  structural ("Structural: yes"; `ClassicyCoreTheme.test.ts` parses this
  table, so the floor and the column cannot drift), and 61 of those
  no core stylesheet or script reads. Platinum's sheets read 59 of the 61
  (System 7's or Windows 98's read 23 of the 59 as well): the Navigation
  Services dialog's grip, `navDialog`'s two; Mac OS 8.5's menu rows,
  `_Menu.scss`'s and `_PopUpMenu.scss`'s sixteen `menu.*` knobs (all but
  `popUpMaxHeight` and `imageSize`, which the core reads), and its screen
  bar, `menuBar`'s ten (the Application menu title's geometry, the bar's end
  inset and the clock's end, the titles' gap and inset, the Apple title's span); the menu frame
  mixin's five `menuFrame` knobs; `_ControlStrip.scss`'s bevel
  (`controlStrip.bevelWidth`); the scroll bars' two `scrollbar` grip knobs;
  `checkbox.pixel`; `quickTime.captionShadowBlur`; `_Slider.scss`'s seven
  `slider` knobs; the selection and zoom rectangles' pens and checkers,
  `selectionMarquee`'s and `zoomRects`' two each; the window outlines',
  `dragOutline`'s and `growOutline`'s two each;
  `applicationSwitcher.namedButtonWidth`; the progress bar's three
  `progressBar` knobs (its art grid and the startup frame); and Easy Open's
  two `dialog` widths. The other two, `utilityTitleBar.textureWidth` and
  `textureHeight`, only System 7's windoid reads.
  `ClassicyAppearanceDocs.repo.test.ts` computes these counts from the floor
  and the sources. Several of them
  were look-only, Platinum's alone, until story 0225-ci7, and a theme of
  another package drawn under Platinum emitted none of them; the
  rectangles' four (stories 0228-e9l and 0230-n6c), the
  palette's one (integration review G round 3, F5), the title's six
  (integration review G round 6), the startup bar's two (the 8.5
  audit's F12, with the bar's grid), the outlines' four (the
  window-core track's round 3) and the bar titles' four (the
  window-chrome track's round 2) are on the floor for the same reason.
  Since story 0235-xgi a theme drawn under another package is completed
  from the drawing package's own defaults ("A theme drawn under another
  package", below), which supplies those knobs whatever the floor holds;
  they stay on the floor so no theme's emitted variables change. A package
  with stylesheets of its own may ignore them; its themes emit them anyway.
  The other fifty-one are Platinum's alone (on no floor). Twenty-three
  are optional: the Navigation Services dialog's four
  `fileDialog` sizes, read with a fallback, the thirteen `fileBrowserList`
  knobs (below), the desktop grid's three `desktopIconGrid` knobs (Mac OS
  8.5's 64 px rows and 80 px columns from its first row's top, 27; read by
  `classicyDesktopIconMetrics`, unset the grid's formula), the `appleMenuOptions` family's two (the Apple Menu
  Options panel's 8.5 field width and row pitch, read with a fallback) and `zoomRects.enabled`, the zoom rectangles' opt-in (§4.1, "Zoom
  rectangles"), which the core reads with a fallback of 0 so a package
  that does not set it, and draws no rectangles, has no zoom. Three are
  read by a core derivation ("Optional knobs", below): `menuBar.bandBorders`
  and `uiText.smallFontNumerator` and `smallFontDenominator`. The last
  twenty-five only Platinum's own partials read, and a theme of another
  package drawn under Platinum takes them from Platinum's completion ("A
  theme drawn under another package", below): `controlPanel`'s three
  (`dateTimeWidth`, `dateTimeClockIndent`, `controlStripWidth`;
  `_DateAndTime.scss`, `_FindFile.scss`), `findFile`'s two (`width`,
  `locationWidth`) and `easyOpen`'s fourteen (Mac OS 8.1's Easy Open
  control panel, `_EasyOpen.scss`; Easy Open's two `dialog` widths are on
  the floor), `iconLabel`'s three (a desktop icon's name box,
  `_DesktopIcon.scss`) and `scrollbar`'s three small bar knobs
  (`smallSize`, `smallThumbGripWidth`, `smallThumbGripHeight`;
  `_ScrollArea.scss`).
- **Optional knobs.** A third kind of knob is read by a core derivation but
  has no floor value: `menuBar.bandBorders` and `menuBar.bandHeight`.
  `--menu-bar-height` is `menuBar.bandHeight` when a theme sets it to a
  finite number of zero or more (a fixed band, 3.5's knob, which neither
  shipped package now sets), else `max(window.controlSize +
  menuBar.bandBorders × window.borderSize, --ui-font-line-height + 4 ×
  window.borderSize)` when a theme sets that (the titles' line and four
  rows: a raised UI size never draws them past the bar; a
  negative value of either is ignored), else `window.controlSize × 2.5`
  (`ClassicyThemeDerivations.ts`). Neither can be structural, since a floor
  value would change every package's band. Platinum sets `bandBorders: 8`
  and System 7 `bandBorders: 9`: each bar is twenty rows at its default
  control size (12 and 11), as Mac OS 8.1, 8.5 and System 7.5 draw it, and
  follows the Metrics tab's control size and border (H-R25: a fixed band
  would not). Like any package knob each is also emitted as its own
  variable (`--menu-bar-band-borders`, `--menu-bar-band-height`);
  `bandBorders` is in the table below, which lists Platinum's knobs. Use this pattern when a derivation needs a
  package escape hatch from its formula: read the knob first, fall back to
  the formula, and give the knob no core default. A second one is
  `uiText.smallFontSize`: `--ui-font-size-small` is the knob when a theme
  sets it to a positive finite number, else round(`typography.uiSize` ×
  `uiText.smallFontNumerator` / `smallFontDenominator`) when a theme sets
  both, else `typography.uiSize × 0.8`. System 7's is 9 px, a whole size
  whatever the Fonts tab's size (`uiText.smallFontSize: 9`; `× 0.8` of its
  12 px UI size would be 9.6 px); Platinum's follows the Fonts tab as Mac
  OS 8.5's small system font, Geneva 10 under Charcoal 12, a whole size
  (`smallFontNumerator: 5`, `smallFontDenominator: 6`: 10 px at 12, 15 at
  18). It sets the size only; the family is the theme's
  optional `typography.uiSmall` (emitted as `--ui-font-small` only when set;
  small control labels and the slider's readout and tick labels read
  `var(--ui-font-small, var(--ui-font))`, so a theme without it, Platinum's,
  keeps the UI family; System 7 sets Geneva, as 7.5.5's Memory control panel
  draws its slider ticks and labels; pop-ups stay in the UI family, as 7.5.5
  draws them in Chicago; the name is reserved, so no package measurement can
  make it; the Appearance Manager's Fonts tab shows a "Small UI Font" row
  for a theme that has the field, and `ClassicyDesktopChangeFont` takes
  `fontType: "uiSmall"`). Apple Guide's body text has its own optional
  family, `typography.appleGuideBody` (owner ruling of 2026-12-03), emitted
  as `--apple-guide-body-font` from the theme's field, else from its own
  registered package's `defaults.typography.appleGuideBody`
  (`classicyThemeAppleGuideBody(theme)`, store-free; never another
  package's), so a custom, host-loaded or file theme saved before its
  package named a face still sets its guide in it, and reserved like
  `--ui-font-small`; the guide's body reads
  `var(--apple-guide-body-font, var(--body-font)), serif`. Mac OS 8's
  Apple Guide sets its copy in New York 12; Platinum sets
  `"Classicy Schoolbook 12", serif` in its defaults and every preset, a
  12-pixel strike of X.Org's New Century Schoolbook bitmaps (Adobe/DEC's
  permissive notice, `src/assets/fonts/ClassicySchoolbook12-LICENSE.txt`,
  shipped by the package's `files`; built by `bin/bdf-strike.py`; New York
  12's line, ascent 9, descent 3, line gap 2, and x-height, and Mac OS 8.1's
  About Help lines within 3 px of their widths, `platinumPixelStrikes.test.ts`).
  System 7 sets none (no System 7.5 Apple Guide capture shows its face). The
  Fonts tab shows an "Apple Guide Font" row while
  `classicyThemeAppleGuideBody` gives a family, showing that family (a
  custom theme forked before the package named its face shows the
  package's), whose menu also offers the strikes drawn at the guide's body
  size
  (`appleGuide.bodyFontSize`); `ClassicyDesktopChangeFont` takes
  `fontType: "appleGuideBody"`. The tab's font rows share one grid's
  columns and row height (`classicyAppearanceManagerFontsGrid`, each row a
  subgrid), so a row with no size field (Small UI Font, Apple Guide Font, a
  package font without a size) lines its pop-up up with the others'; each
  control keeps its own height, centered in its row, and the label column
  is never narrower than its longest word, so at a raised UI size a
  wrapped label neither stretches the pop-ups nor runs under them; the
  smoothing option follows the rows. Two more optional knobs are read by core code with
  Mac OS 8's values as the fallback: `fileDialog.width` and `fileDialog.height`
  (`--file-dialog-width`/`-height`, the Open box's size; System 7: 355 x
  195, the 7.5.5 Standard File box without QuickTime's Preview area) and
  `fileDialog.saveWidth`/`saveHeight` (the Save box's), read once per
  opening and theme. Its key names a font size, so the theme schema and the load-time
  heal hold it to 8–72 px; it is emitted as `--ui-text-small-font-size` too.
  Component code reads one
  more, `scrollBar.snapBack` (`--scroll-bar-snap-back`), with no floor value
  either: a `ClassicyScrollArea` under a package whose layout declares
  `scrollBar.thumbDrag: "onRelease"` reads it once per thumb drag, and a
  theme that does not emit it snaps back at the bar's own thickness, "the
  width of the scroll box" (System 7 sets 24, measured on 7.5.5). The file
  browser's list view reads four more the same way, the family
  `fileBrowserList`: `smallIconSize`, `mediumIconSize` and `largeIconSize`
  (`--file-browser-list-<step>-icon-size`, `LIST_VIEW_ICON_SIZE_VARS`), a
  step's icon size in px, and `rowPadding`
  (`--file-browser-list-row-padding`), the space above and below a row's
  icon and label. A step the theme gives no size above 0 keeps
  `desktop.iconSize` scaled (`listViewIconSize`: 0.25, 0.375, 0.667), and a
  theme with no `rowPadding` keeps `--file-browser-list-icon-spacing` all
  round. A list with no `listViewOptions` draws the medium step's size
  when the theme gives one, else 18 px as before. Platinum sets
  `mediumIconSize: 16` and `rowPadding: 1`, HIGOS8 Figures 2-24 and 2-43:
  16 px small icons in 18 px rows a 1 px line apart, a 19 px pitch (its
  small and large steps stay scaled, 12 and 32). System 7 sets
  `mediumIconSize: 16` alone, so its 16 px small icons draw unscaled
  (0.375 × 32 is 12). Platinum's two are in the table below as not
  structural: they have no floor value, so a package that sets neither is
  not sized by Platinum's. The desktop's Clean Up and icon placement
  (`classicyDesktopIconMetrics`, `classicyDesktopIconGridPosition`, both
  reducer paths, reading the theme) read two more, the family
  `desktopIconGrid`: `rowGap`, the room under an icon's box before the next
  row's (rows step by `desktop.iconSize` plus it, so the pitch follows an
  edited icon size; the metrics' `rowPitch`), and `top`, the first row's
  top for a top origin and the highest a bottom origin's row goes (the
  metrics' `top`), and `columnGap`, the room beside an icon's box before the
  next column's (columns step by `desktop.iconSize` plus it; the metrics'
  `columnPitch`). Each is read from the measurements the theme draws with
  under the drawing package (`classicyDrawnThemeMeasurements(theme,
  packageId)`, as `getThemeVars` reads every knob), so a saved Custom
  theme, which persistence stores without the values equal to its
  package's defaults, keeps its package's rows, and a theme of another
  package takes the drawing package's.
  Each counts when that value is a finite number of zero or more; unset in
  the theme and in its package, rows and columns step by `cell + padding`,
  rows from `4 × padding`, so Platinum, which sets none, lays its desktop
  out as before. System 7 sets `rowGap: 20` and `top: 28` (7.5's rows: label
  tops at y 60, 112, 164, 216 under its 20 px bar, a 52 px pitch for its
  32 px icons; `*-desktop-menubar-icons.png`). Windows 98 sets `rowGap` and
  `columnGap` 43 over its 32 px icons, Windows' 75 px IconSpacing both ways
  (Wine `sysparams.c`, 1125 twips).
- **Knobs over fixed art.** Three knobs place or size a drawing whose
  pixels are fixed, so their ranges are what the art allows:
  `popUpSlider.trackLeft` and `popUpSlider.thumbLeft` are locked to their
  defaults (4–4 and 1–1), since a sideways move would take the thumb off
  the track (H-R23); `popUpSlider.trackTop` (0–32) moves the track, and the
  pointer math reads it with `readClassicyThemeVar` once per press;
  `balloonHelp.tailOffset` is 12–14, bounded by the 14 px tail drawing
  (H-R22). The thumb's 57 px travel and the 20 × 14 tail are fixed in TSX.
- **JS readers.** `ClassicyControlStrip` reads `--control-strip-module-width`
  plus `--control-strip-border-width` as its scroll step (H-R12), and
  `--strip-menu-overlap` with `--control-strip-border-width` as the inset of
  a module's menu or panel (`modulePopupInset`), each once per gesture.
  `ClassicyPopUpMenu` and `ClassicyComboBox` read `--menu-pop-up-max-height`
  once per opening (H-R26) and pass it to `classicyPopUpMenuPlacement`.

The table was generated from `platinum.json` by a one-off script, with each
variable's readers found by searching `src` (tests and stories excluded):

| Theme JSON (`measurements.…`) | Variable | Platinum | Options tab (label, range) | Structural | Read by |
|---|---|---|---|---|---|
| `controlStrip.cellHeight` | `--control-strip-cell-height` | 22 | "Cell height", 12–64 | yes | ClassicyControlStrip.scss |
| `controlStrip.narrowCellWidth` | `--control-strip-narrow-cell-width` | 13 | "Narrow cell width", 6–40 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleWidth` | `--control-strip-module-width` | 30 | "Module width", 16–96 | yes | ClassicyControlStrip.scss, ClassicyControlStrip.tsx |
| `controlStrip.borderWidth` | `--control-strip-border-width` | 1 | "Border width", 0–4 | yes | ClassicyControlStrip.scss, ClassicyControlStrip.tsx |
| `controlStrip.bevelWidth` | `--control-strip-bevel-width` | 1 | "Bevel width", 0–4 | yes | _ControlStrip.scss |
| `controlStrip.pressedShift` | `--control-strip-pressed-shift` | 1 | "Pressed shift", 0–4 | yes | ClassicyControlStrip.scss |
| `controlStrip.collapseGlyphLeft` | `--control-strip-collapse-glyph-left` | 2 | "Collapse glyph left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.collapseGlyphTop` | `--control-strip-collapse-glyph-top` | 7 | "Collapse glyph top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.scrollGlyphLeft` | `--control-strip-scroll-glyph-left` | 2 | "Scroll glyph left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.scrollGlyphTop` | `--control-strip-scroll-glyph-top` | 6 | "Scroll glyph top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleIconLeft` | `--control-strip-module-icon-left` | 2 | "Module icon left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleIconTop` | `--control-strip-module-icon-top` | 3 | "Module icon top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleArrowLeft` | `--control-strip-module-arrow-left` | 22 | "Module arrow left", 0–64 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleArrowTop` | `--control-strip-module-arrow-top` | 7 | "Module arrow top", 0–32 | yes | ClassicyControlStrip.scss |
| `menuFrame.borderWidth` | `--menu-frame-border-width` | 1 | "Border width", 0–4 | yes | _mixins.scss |
| `menuFrame.bevelWidth` | `--menu-frame-bevel-width` | 1 | "Bevel width", 0–4 | yes | _mixins.scss, _BevelButton.scss |
| `menuFrame.shadowWidth` | `--menu-frame-shadow-width` | 1 | "Shadow width", 0–4 | yes | _mixins.scss |
| `menuFrame.shadowStart` | `--menu-frame-shadow-start` | 1 | "Shadow start", 0–8 | yes | _mixins.scss |
| `menuFrame.shadowGap` | `--menu-frame-shadow-gap` | 0 | "Shadow gap", 0–4 | yes | _mixins.scss |
| `pager.borderWidth` | `--pager-border-width` | 1 | "Border width", 0–4 | yes | ClassicyPager.scss |
| `pager.arrowWidth` | `--pager-arrow-width` | 42 | "Arrow width", 16–96 | yes | ClassicyPager.scss |
| `pager.cellHeight` | `--pager-cell-height` | 36 | "Row height", 16–96 | yes | ClassicyPager.scss |
| `pager.glyphHalfHeight` | `--pager-glyph-half-height` | 8 | "Glyph half height", 2–32 | yes | ClassicyPager.scss |
| `pager.glyphDepth` | `--pager-glyph-depth` | 11 | "Glyph depth", 2–32 | yes | ClassicyPager.scss |
| `pager.punchHalfHeight` | `--pager-punch-half-height` | 5 | "Punch half height", 1–32 | yes | ClassicyPager.scss |
| `pager.punchDepth` | `--pager-punch-depth` | 7 | "Punch depth", 1–32 | yes | ClassicyPager.scss |
| `pager.pageMinWidth` | `--pager-page-min-width` | 32 | "Page minimum width", 8–128 | yes | ClassicyPager.scss |
| `pager.pageTopBorder` | `--pager-page-top-border` | 2 | "Page top border", 0–8 | yes | ClassicyPager.scss |
| `pager.fontSize` | `--pager-font-size` | 12 | "Font size", 8–32 | yes | ClassicyPager.scss |
| `balloonHelp.cornerRadius` | `--balloon-help-corner-radius` | 8 | "Corner radius", 0–32 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.minWidth` | `--balloon-help-min-width` | 80 | "Minimum width", 32–320 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.maxWidth` | `--balloon-help-max-width` | 220 | "Maximum width", 80–512 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.titleGap` | `--balloon-help-title-gap` | 3 | "Title gap", 0–16 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.tailOffset` | `--balloon-help-tail-offset` | 12 | "Tail offset", 12–14 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.tailInset` | `--balloon-help-tail-inset` | 8 | "Tail inset", 0–64 | yes | ClassicyBalloonHelp.scss |
| `popUpSlider.width` | `--pop-up-slider-width` | 17 | "Width", 8–64 | yes | ClassicyPopUpSlider.scss |
| `popUpSlider.height` | `--pop-up-slider-height` | 73 | "Height", 32–256 | yes | ClassicyPopUpSlider.scss |
| `popUpSlider.trackLeft` | `--pop-up-slider-track-left` | 4 | "Track left", 4–4 | yes | ClassicyPopUpSlider.scss |
| `popUpSlider.trackTop` | `--pop-up-slider-track-top` | 3 | "Track top", 0–32 | yes | ClassicyPopUpSlider.scss, ClassicyPopUpSlider.tsx |
| `popUpSlider.thumbLeft` | `--pop-up-slider-thumb-left` | 1 | "Thumb left", 1–1 | yes | ClassicyPopUpSlider.scss |
| `scrollbar.thumbGripWidth` | `--scrollbar-thumb-grip-width` | 7 | "Thumb grip width (across the bar)", 3–32 | yes | _scrollbars.scss |
| `scrollbar.thumbGripHeight` | `--scrollbar-thumb-grip-height` | 8 | "Thumb grip height (along the bar)", 3–32 | yes | _scrollbars.scss |
| `scrollbar.smallSize` | `--scrollbar-small-size` | 11 | "Small bar size (across the bar)", 7–32 | no | _ScrollArea.scss (Platinum's: the thickness of a small window's or scroll area's bars) |
| `scrollbar.smallThumbGripWidth` | `--scrollbar-small-thumb-grip-width` | 5 | "Small thumb grip width (across the bar)", 3–32 | no | _ScrollArea.scss |
| `scrollbar.smallThumbGripHeight` | `--scrollbar-small-thumb-grip-height` | 6 | "Small thumb grip height (along the bar)", 3–32 | no | _ScrollArea.scss |
| `hyperCard.fontSize` | `--hyper-card-font-size` | 11 | — | yes | HyperCard.scss |
| `hyperCard.handleSize` | `--hyper-card-handle-size` | 6 | — | yes | HyperCard.scss |
| `hyperCard.paletteMaxWidth` | `--hyper-card-palette-max-width` | 220 | — | yes | HyperCard.scss |
| `hyperCard.indent` | `--hyper-card-indent` | 12 | — | yes | HyperCard.scss |
| `finder.padding` | `--finder-padding` | 8 | — | yes | FinderAboutThisComputer.scss, FinderPreferences.scss |
| `finder.aboutBannerWidth` | `--finder-about-banner-width` | 260 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutBannerHeight` | `--finder-about-banner-height` | 120 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutBannerShadowOffset` | `--finder-about-banner-shadow-offset` | 4 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutBannerShadowBlur` | `--finder-about-banner-shadow-blur` | 6 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutRowGap` | `--finder-about-row-gap` | 12 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutIconSize` | `--finder-about-icon-size` | 56 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutLabelWidth` | `--finder-about-label-width` | 80 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutValueWidth` | `--finder-about-value-width` | 60 | — | yes | FinderAboutThisComputer.scss |
| `appleGuide.contentWidth` | `--apple-guide-content-width` | 341 | — | yes | AppleGuide.scss |
| `appleGuide.panelLines` | `--apple-guide-panel-lines` | 6 | — | yes | AppleGuidePanels.tsx |
| `appleGuide.windowLeft` | `--apple-guide-window-left` | 6 | — | yes | AppleGuideWindowPlacement.internal.ts |
| `appleGuide.windowBottom` | `--apple-guide-window-bottom` | 21 | — | yes | AppleGuideWindowPlacement.internal.ts |
| `appleGuide.headerHeight` | `--apple-guide-header-height` | 23 | — | yes | AppleGuide.scss |
| `appleGuide.headerPaddingX` | `--apple-guide-header-padding-x` | 5 | — | yes | AppleGuide.scss |
| `appleGuide.headerFontSize` | `--apple-guide-header-font-size` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.bodyFontSize` | `--apple-guide-body-font-size` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.bodyLineHeight` | `--apple-guide-body-line-height` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingTop` | `--apple-guide-body-padding-top` | 7 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingBottom` | `--apple-guide-body-padding-bottom` | 6 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingX` | `--apple-guide-body-padding-x` | 11 | — | yes | AppleGuide.scss |
| `appleGuide.paragraphGap` | `--apple-guide-paragraph-gap` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.listIndent` | `--apple-guide-list-indent` | 10 | — | yes | AppleGuide.scss |
| `appleGuide.listItemGap` | `--apple-guide-list-item-gap` | 0 | — | yes | AppleGuide.scss |
| `appleGuide.footerHeight` | `--apple-guide-footer-height` | 25 | — | yes | AppleGuide.scss |
| `appleGuide.footerPaddingX` | `--apple-guide-footer-padding-x` | 3 | — | yes | AppleGuide.scss |
| `appleGuide.footerPaddingTop` | `--apple-guide-footer-padding-top` | 3 | — | yes | AppleGuide.scss |
| `appleGuide.pagerCellHeight` | `--apple-guide-pager-cell-height` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.pagerArrowWidth` | `--apple-guide-pager-arrow-width` | 19 | — | yes | AppleGuide.scss |
| `appleGuide.pagerPageWidth` | `--apple-guide-pager-page-width` | 16 | — | yes | AppleGuide.scss |
| `appleGuide.pagerGlyphHalfHeight` | `--apple-guide-pager-glyph-half-height` | 6 | — | yes | AppleGuide.scss |
| `appleGuide.pagerGlyphDepth` | `--apple-guide-pager-glyph-depth` | 7 | — | yes | AppleGuide.scss |
| `appleGuide.pagerPunchHalfHeight` | `--apple-guide-pager-punch-half-height` | 4 | — | yes | AppleGuide.scss |
| `appleGuide.pagerPunchDepth` | `--apple-guide-pager-punch-depth` | 5 | — | yes | AppleGuide.scss |
| `picker.wheelMax` | `--picker-wheel-max` | 240 | — | yes | ClassicyColorPicker.scss |
| `picker.labelOverhang` | `--picker-label-overhang` | 14 | — | yes | ClassicyColorPicker.scss |
| `picker.modeListWidth` | `--picker-mode-list-width` | 90 | — | yes | ClassicyColorPicker.scss |
| `picker.itemPaddingY` | `--picker-item-padding-y` | 3 | — | yes | ClassicyColorPicker.scss |
| `picker.crayonHoverLift` | `--picker-crayon-hover-lift` | 8 | — | yes | ClassicyColorPicker.scss |
| `picker.crayonSelectedLift` | `--picker-crayon-selected-lift` | 5 | — | yes | ClassicyColorPicker.scss |
| `picker.boxLipHeight` | `--picker-box-lip-height` | 22 | — | yes | ClassicyColorPicker.scss |
| `picker.fieldWidth` | `--picker-field-width` | 44 | — | yes | ClassicyColorPicker.scss |
| `picker.unitWidth` | `--picker-unit-width` | 14 | — | yes | ClassicyColorPicker.scss |
| `dialog.alertMinWidth` | `--dialog-alert-min-width` | 280 | — | yes | ClassicyAlert.scss |
| `dialog.alertMaxWidth` | `--dialog-alert-max-width` | 460 | — | yes | ClassicyAlert.scss |
| `dialog.alertLabelOffset` | `--dialog-alert-label-offset` | 1 | — | yes | ClassicyAlert.scss |
| `dialog.inputMinWidth` | `--dialog-input-min-width` | 300 | — | yes | ClassicyInputDialog.scss |
| `dialog.inputMaxWidth` | `--dialog-input-max-width` | 460 | — | yes | ClassicyInputDialog.scss |
| `dialog.keyboardEquivalentMinWidth` | `--dialog-keyboard-equivalent-min-width` | 300 | — | yes | ClassicyKeyboardEquivalent.scss |
| `dialog.keyboardEquivalentMaxWidth` | `--dialog-keyboard-equivalent-max-width` | 420 | — | yes | ClassicyKeyboardEquivalent.scss |
| `dialog.fileDialogMinHeight` | `--dialog-file-dialog-min-height` | 220 | — | yes | ClassicyFileOpenDialog.scss |
| `dialog.openWithWidth` | `--dialog-open-with-width` | 437 | — | yes | _EasyOpen.scss (Platinum: Mac OS Easy Open's box, frame included) |
| `dialog.openWithAlertWidth` | `--dialog-open-with-alert-width` | 380 | — | yes | _EasyOpen.scss (Platinum: Easy Open's stop alert, frame included) |
| `formControl.fileInputHiddenSize` | `--form-control-file-input-hidden-size` | 1 | — | yes | ClassicyFileInput.scss |
| `controlPanel.listMaxHeight` | `--control-panel-list-max-height` | 180 | — | yes | DriveSetupList.scss |
| `controlPanel.colorsScrollMaxHeight` | `--control-panel-colors-scroll-max-height` | 210 | — | yes | ClassicyAppearanceManager.Colors.scss |
| `controlPanel.dateTimeWidth` | `--control-panel-date-time-width` | 364 | — | no | _DateAndTime.scss (Platinum's: the Date & Time control panel's content area, Mac OS 8.5's 364 x 341, so its window is 8.5's 376 wide) |
| `controlPanel.dateTimeClockIndent` | `--control-panel-date-time-clock-indent` | 32 | — | no | _DateAndTime.scss (Platinum's: the Menu Bar Clock's On and Off buttons past the heading's box, so the On button's circle is at 8.5's x 197, right of the Help button at 147-167) |
| `controlPanel.controlStripWidth` | `--control-panel-control-strip-width` | 295 | — | no | _FindFile.scss (Platinum's: the Control Strip control panel's content, Mac OS 8.5's panel 307 wide; the panel's window is sized by its contents while the package sets it) |
| `findFile.width` | `--find-file-width` | 460 | — | no | _FindFile.scss (Platinum's: Find File's content, Mac OS 8.1's 460, so its window is 8.1's 472 wide; the window is sized by its contents while the package sets it) |
| `findFile.locationWidth` | `--find-file-location-width` | 220 | — | no | _FindFile.scss (Platinum's: the "Find items" location pop-up, 8.1's 220) |
| `easyOpen.width` | `--easy-open-width` | 376 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the content area, so the window is 8.1's 388 wide) |
| `easyOpen.height` | `--easy-open-height` | 126 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the content area, so the window is 8.1's 154 tall) |
| `easyOpen.translationTop` | `--easy-open-translation-top` | 5 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the translation line's top, its circles on 8.1's rows 13-24) |
| `easyOpen.groupLeft` | `--easy-open-group-left` | 16 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the group box's left) |
| `easyOpen.groupTop` | `--easy-open-group-top` | 43 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the group box's top) |
| `easyOpen.groupWidth` | `--easy-open-group-width` | 177 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the group box's width) |
| `easyOpen.groupHeight` | `--easy-open-group-height` | 66 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the group box's height) |
| `easyOpen.checkboxLeft` | `--easy-open-checkbox-left` | 27 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the group's check boxes' left) |
| `easyOpen.checkboxTop` | `--easy-open-checkbox-top` | 54 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the first check boxes' top) |
| `easyOpen.checkboxPitch` | `--easy-open-checkbox-pitch` | 17 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the check boxes' pitch) |
| `easyOpen.rightLeft` | `--easy-open-right-left` | 206 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: Translate 'TEXT' documents and Delete Preferences…'s left) |
| `easyOpen.buttonTop` | `--easy-open-button-top` | 89 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: Delete Preferences…'s top) |
| `easyOpen.buttonWidth` | `--easy-open-button-width` | 159 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: Delete Preferences…'s width, its frame included) |
| `easyOpen.versionTop` | `--easy-open-version-top` | 112 | — | no | _EasyOpen.scss (Platinum's: Mac OS 8.1's Easy Open control panel, `81-easy-open-control-panel.png`, from the content's corner: the version's top) |
| `uiText.smallFontNumerator` | `--ui-text-small-font-numerator` | 5 | — | no | ClassicyThemeDerivations.ts (optional, with `smallFontDenominator`: `--ui-font-size-small` is round(UI size × 5/6), Mac OS 8.5's small system font, Geneva 10, at the default 12, a whole size following the Fonts tab; without them the small size is the UI size × 0.8) |
| `uiText.smallFontDenominator` | `--ui-text-small-font-denominator` | 6 | — | no | ClassicyThemeDerivations.ts (the fraction's denominator, above) |
| `progressBar.stripeWidth` | `--progress-bar-stripe-width` | 10 | — | yes | ClassicyProgressBar.scss |
| `progressBar.pixel` | `--progress-bar-pixel` | 1 | — | yes | _ProgressBar.scss (the grid of Platinum's determinate bar, Mac OS 8.5's, pixel for pixel) |
| `progressBar.startupWidth` | `--progress-bar-startup-width` | 160 | — | yes | _StartupScreen.scss (the startup screen's progress bar, its frame, Mac OS 8.5's) |
| `progressBar.startupHeight` | `--progress-bar-startup-height` | 12 | — | yes | _StartupScreen.scss (the startup screen's progress bar, its frame, Mac OS 8.5's) |
| `utilityTitleBar.textureWidth` | `--utility-title-bar-texture-width` | 3 | — | yes | _Window.scss (System 7's floating window's dots; Platinum's windoid dots take `--window-utility-dot-cell`, three border widths) |
| `utilityTitleBar.textureHeight` | `--utility-title-bar-texture-height` | 3 | — | yes | _Window.scss (System 7's floating window's dots; Platinum's windoid and the Application Switcher's palette take `--window-utility-dot-cell`) |
| `boot.halftoneTile` | `--boot-halftone-tile` | 4 | — | yes | ClassicyBootSequence.scss |
| `helpButton.glyphSize` | `--help-button-glyph-size` | 14 | — | yes | ClassicyHelpButton.scss |
| `quickTime.captionShadowBlur` | `--quick-time-caption-shadow-blur` | 3 | — | yes | _QuickTimeMovieEmbed.scss |
| `menu.popUpMaxHeight` | `--menu-pop-up-max-height` | 300 | — | yes | ClassicyComboBox.tsx, ClassicyPopUpMenu.scss, ClassicyPopUpMenu.tsx |
| `menu.markPixel` | `--menu-mark-pixel` | 1 | — | yes | _marks.scss (Charcoal's menu check and diamond; on the floor so a theme of another package drawn under Platinum keeps its marks) |
| `navDialog.titleBarHeight` | `--nav-dialog-title-bar-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the dialog's title bar rows, the line under it apart) |
| `navDialog.inset` | `--nav-dialog-inset` | 14 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the left parts' inset from the content box's left (8.5: 12 inside the face, the face 2 inside)) |
| `navDialog.listRightInset` | `--nav-dialog-list-right-inset` | 15 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the list's and the bevel buttons' right inset) |
| `navDialog.buttonRightInset` | `--nav-dialog-button-right-inset` | 14 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the New and default buttons' right inset (the default's ring 9 from the face's right)) |
| `navDialog.locationTop` | `--nav-dialog-location-top` | 13 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Location pop-up's top) |
| `navDialog.locationWidth` | `--nav-dialog-location-width` | 200 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Location pop-up's width) |
| `navDialog.locationHeight` | `--nav-dialog-location-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Location pop-up's height) |
| `navDialog.bevelTop` | `--nav-dialog-bevel-top` | 10 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Shortcuts, Favorites and Recent buttons' top) |
| `navDialog.bevelWidth` | `--nav-dialog-bevel-width` | 36 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: each of those buttons' width) |
| `navDialog.bevelHeight` | `--nav-dialog-bevel-height` | 27 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: their height) |
| `navDialog.listTop` | `--nav-dialog-list-top` | 41 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the list's top) |
| `navDialog.listBottom` | `--nav-dialog-list-bottom` | 104 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Open's list bottom from the content box's bottom) |
| `navDialog.saveListBottom` | `--nav-dialog-save-list-bottom` | 95 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Save's list bottom) |
| `navDialog.formatRowHeight` | `--nav-dialog-format-row-height` | 29 | — | yes | ClassicyNavigationDialog.scss and ClassicyFileDialog.tsx (Mac OS 8.5's Navigation Services: the Format row a Save with more than one format adds under the name row, the window growing by it and the list keeping its height; measured on NavSvcs 1.1's Figure 16, "Save: SimpleText", whose name-to-Format pitch is 17.3 of its pixels at its 12.2-pixel, 20 px row pitch: 28.4, so 29; no 8.5 application saves with formats through Navigation Services) |
| `navDialog.headerHeight` | `--nav-dialog-header-height` | 21 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the list's header, its top line included) |
| `navDialog.rowHeight` | `--nav-dialog-row-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's pitch, its white line included) |
| `navDialog.rowIndent` | `--nav-dialog-row-indent` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a disclosed folder's rows' indent, measured in Appearance's Choose a File with 3D Graphics disclosed, `platinum-85-nav-disclosed-512x384.png`: the child's icon and name 20 px right of the folder's) |
| `navDialog.triangleLeft` | `--nav-dialog-triangle-left` | 7 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's disclosure triangle from the list's inside left) |
| `navDialog.iconLeft` | `--nav-dialog-icon-left` | 19 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's icon) |
| `navDialog.nameLeft` | `--nav-dialog-name-left` | 37 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's name) |
| `navDialog.showBottom` | `--nav-dialog-show-bottom` | 75 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Open's Show pop-up bottom) |
| `navDialog.showLabelWidth` | `--nav-dialog-show-label-width` | 42 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Show and Format labels' width) |
| `navDialog.showWidth` | `--nav-dialog-show-width` | 224 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Show and Format pop-ups' width) |
| `navDialog.messageBottom` | `--nav-dialog-message-bottom` | 54 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Open's message line bottom) |
| `navDialog.saveMessageBottom` | `--nav-dialog-save-message-bottom` | 49 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Save's message line bottom) |
| `navDialog.nameBottom` | `--nav-dialog-name-bottom` | 65 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Save's name field bottom) |
| `navDialog.nameFieldLeft` | `--nav-dialog-name-field-left` | 71 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the name field's left) |
| `navDialog.nameFieldWidth` | `--nav-dialog-name-field-width` | 220 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the name field's width) |
| `navDialog.nameFieldHeight` | `--nav-dialog-name-field-height` | 22 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: its height) |
| `navDialog.newBottom` | `--nav-dialog-new-bottom` | 66 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the New button's bottom) |
| `navDialog.dividerBottom` | `--nav-dialog-divider-bottom` | 41 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the divider's bottom) |
| `navDialog.buttonBottom` | `--nav-dialog-button-bottom` | 14 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Help, Cancel and the default button's bottom) |
| `navDialog.buttonWidth` | `--nav-dialog-button-width` | 83 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Cancel's, the default's and New's width) |
| `navDialog.buttonHeight` | `--nav-dialog-button-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: their height) |
| `navDialog.cancelRight` | `--nav-dialog-cancel-right` | 109 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Cancel's right inset) |
| `navDialog.gripInset` | `--nav-dialog-grip-inset` | 3 | — | yes | _NavigationDialog.scss (Mac OS 8.5's Navigation Services: the size box's grip from the frame's right and bottom) |
| `navDialog.gripSize` | `--nav-dialog-grip-size` | 12 | — | yes | _NavigationDialog.scss (Mac OS 8.5's Navigation Services: the grip's size) |
| `navDialog.newFolderWidth` | `--nav-dialog-new-folder-width` | 251 | — | yes | ClassicyFileDialog.tsx (Mac OS 8.5's Navigation Services: the New Folder dialog's width) |
| `navDialog.newFolderHeight` | `--nav-dialog-new-folder-height` | 124 | — | yes | ClassicyFileDialog.tsx (Mac OS 8.5's Navigation Services: its height) |
| `fileDialog.width` | `--file-dialog-width` | 427 | — | no | ClassicyFileDialog.tsx (read with a fallback: Platinum's Open dialog, 429 px across its frame as 8.5's) |
| `fileDialog.height` | `--file-dialog-height` | 285 | — | no | ClassicyFileDialog.tsx (8.5's Open: 287 rows across its frame) |
| `fileDialog.saveWidth` | `--file-dialog-save-width` | 427 | — | no | ClassicyFileDialog.tsx (8.5's Save: 429 across its frame) |
| `fileDialog.saveHeight` | `--file-dialog-save-height` | 291 | — | no | ClassicyFileDialog.tsx (8.5's Save with no Format pop-up: 293 rows) |
| `menu.firstTitleLeft` | `--menu-first-title-left` | 9 | — | yes | _MenuBar.scss (Mac OS 8.5's menu bar: the Apple title's box from the bar's left) |
| `menu.imageSize` | `--menu-image-size` | 16 | — | yes | _Menu.scss, _PopUpMenu.scss (a menu's small icons and the Apple title's) |
| `menu.markInset` | `--menu-mark-inset` | 4 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: the mark column from a menu's left black border) |
| `menu.textInset` | `--menu-text-inset` | 21 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: a title's pen from the left black border, its ink at 22) |
| `menu.imageInset` | `--menu-image-inset` | 19 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: a small icon from the left black border) |
| `menu.imageTextInset` | `--menu-image-text-inset` | 39 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: a title's pen after an icon, its ink at 40) |
| `menu.textEnd` | `--menu-text-end` | 12 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: the widest title's pen end from the right black border, its last ink at 13) |
| `menu.shortcutEnd` | `--menu-shortcut-end` | 16 | — | yes | _Menu.scss (8.5: a command key's last ink from the right black border) |
| `menu.arrowEnd` | `--menu-arrow-end` | 7 | — | yes | _Menu.scss (8.5: the submenu triangle's apex from the right black border) |
| `menu.scrollArrowInset` | `--menu-scroll-arrow-inset` | 19 | — | yes | _PopUpMenu.scss (8.5: a scroll indicator's base from the left black border) |
| `menu.scrollArrowEdge` | `--menu-scroll-arrow-edge` | 6 | — | yes | _PopUpMenu.scss (8.5: a scroll indicator's rows from the top or bottom black border) |
| `menu.rowHeight` | `--menu-row-height` | 16 | — | yes | _Menu.scss (8.1 and 8.5: a menu row's height, Charcoal 12's) |
| `menu.imageRowHeight` | `--menu-image-row-height` | 18 | — | yes | _Menu.scss (8.5: a row with a small icon, the Apple menu's) |
| `menu.dividerHeight` | `--menu-divider-height` | 6 | — | yes | _Menu.scss (8.1 and 8.5: a divider's slot) |
| `menu.dividerTop` | `--menu-divider-top` | 2 | — | yes | _Menu.scss (8.1 and 8.5: the divider's line, rows into its slot) |
| `menu.submenuOverlap` | `--menu-submenu-overlap` | 5 | — | yes | _Menu.scss (8.1 and 8.5: a submenu's left black border inside its parent menu's right one; its top border a row above its parent item) |
| `table.resizerWidth` | `--table-resizer-width` | 15 | — | yes | ClassicyTable.scss |
| `stripMenu.overlap` | `--strip-menu-overlap` | 3 | — | yes | ClassicyControlStrip.tsx |
| `dither.tileSize` | `--dither-tile-size` | 0 | — | yes | _dither.scss |
| `slider.pixel` | `--slider-pixel` | 1 | — | yes | _Slider.scss |
| `slider.channel` | `--slider-channel` | 7 | — | yes | _Slider.scss |
| `slider.thumbAlong` | `--slider-thumb-along` | 15 | — | yes | _Slider.scss |
| `slider.thumbAcross` | `--slider-thumb-across` | 17 | — | yes | _Slider.scss |
| `slider.thumbRise` | `--slider-thumb-rise` | 3 | — | yes | _Slider.scss |
| `slider.tickWidth` | `--slider-tick-width` | 3 | — | yes | _Slider.scss |
| `slider.tickHeight` | `--slider-tick-height` | 8 | — | yes | _Slider.scss |
| `checkbox.pixel` | `--checkbox-pixel` | 1 | — | yes | _marks.scss (the grid of the checkbox's check, mixed dash and X, Figure 2-8's bitmaps; on the floor so a theme of another package drawn under Platinum keeps its checkboxes) |
| `fileBrowserList.smallIconSize` | `--file-browser-list-small-icon-size` | 12 | — | no | FinderViewOptions.ts (`LIST_VIEW_ICON_SIZE_VARS`; optional; the list view's small step, which scaled from a 48 px desktop icon before theme format 4) |
| `fileBrowserList.mediumIconSize` | `--file-browser-list-medium-icon-size` | 16 | — | no | FinderViewOptions.ts (`LIST_VIEW_ICON_SIZE_VARS`, which the file browser reads; optional; HIGOS8 Fig. 2-24) |
| `fileBrowserList.largeIconSize` | `--file-browser-list-large-icon-size` | 32 | — | no | FinderViewOptions.ts (`LIST_VIEW_ICON_SIZE_VARS`; optional; the list view's large step, a 32 px icon, as it scaled from a 48 px desktop icon before theme format 4) |
| `fileBrowserList.rowPadding` | `--file-browser-list-row-padding` | 1 | — | no | ClassicyFileBrowserViewTable.scss (optional; HIGOS8 Fig. 2-24) |
| `fileBrowserList.disclosureInset` | `--file-browser-list-disclosure-inset` | 3 | — | no | _Table.scss (optional; Mac OS 8.5's list: the disclosure triangle's box in the name cell, whose art starts about 5 px in, so the triangle draws from 8.5's +8) |
| `fileBrowserList.iconInset` | `--file-browser-list-icon-inset` | 22 | — | no | _Table.scss (optional; 8.5: the small icon's left edge) |
| `fileBrowserList.nameInset` | `--file-browser-list-name-inset` | 42 | — | no | _Table.scss (optional; 8.5: the name text's start) |
| `fileBrowserList.nameColumnWidth` | `--file-browser-list-name-column-width` | 215 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Name column; set, the list is 8.5's: the last column fills, the headers move) |
| `fileBrowserList.dateColumnWidth` | `--file-browser-list-date-column-width` | 178 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Date Modified, and Date Created) |
| `fileBrowserList.sizeColumnWidth` | `--file-browser-list-size-column-width` | 66 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Size) |
| `fileBrowserList.kindColumnWidth` | `--file-browser-list-kind-column-width` | 170 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Kind, its own width wherever it stands) |
| `fileBrowserList.dateColumnMinWidth` | `--file-browser-list-date-column-min-width` | 83 | — | no | ClassicyFileBrowser.tsx (optional; the narrowest a date column resizes to) |
| `fileBrowserList.dateFitPadding` | `--file-browser-list-date-fit-padding` | 11 | — | no | ClassicyFileBrowser.tsx (optional; the room a date form needs past its text as the browser measures it: 8.5 left 21-25 px past its text's ink, but Classicy's Geneva sets the abbreviated date 4 px (Chromium, 159 px) to 11 px (Firefox, 166.2 px) wider, so 11 keeps 8.5's 178-px default column on the abbreviated form in both) |
| `desktopIconGrid.rowGap` | `--desktop-icon-grid-row-gap` | 32 | — | no | ClassicyDesktopIconContext.tsx (optional; the desktop's rows step by the icon size and this: Mac OS 8.5's 64, `platinum-85-icons-desktop.png`; unset, `cell + padding`) |
| `desktopIconGrid.columnGap` | `--desktop-icon-grid-column-gap` | 48 | — | no | ClassicyDesktopIconContext.tsx (optional; the columns step by the icon size and this: 8.5's 80, its first column's icons 32 px from the screen's right edge) |
| `desktopIconGrid.top` | `--desktop-icon-grid-top` | 27 | — | no | ClassicyDesktopIconContext.tsx (optional; the first row's top: 8.5's 27, 7 rows under its 20-row menu bar) |
| `iconLabel.height` | `--icon-label-height` | 13 | — | no | _DesktopIcon.scss (Platinum's: a desktop icon's name box, one line of Geneva 10, 8.5's 13 rows) |
| `iconLabel.pad` | `--icon-label-pad` | 2 | — | no | _DesktopIcon.scss (the name box's padding either side: 8.5's "Macintosh HD" box is 70 wide) |
| `iconLabel.gap` | `--icon-label-gap` | 0 | — | no | _DesktopIcon.scss (the space under the icon's box, a pixel taller than its art: 8.5's name a row under the art) |
| `appleMenuOptions.countFieldWidth` | `--apple-menu-options-count-field-width` | 38 | — | no | ClassicyAppleMenuOptions.scss (optional; 8.5's count fields) |
| `appleMenuOptions.rowPitch` | `--apple-menu-options-row-pitch` | 45 | — | no | ClassicyAppleMenuOptions.scss (optional; 8.5's field pitch) |
| `selectionMarquee.width` | `--selection-marquee-width` | 2 | — | yes | _SelectionMarquee.scss (on the floor so a theme of another package drawn under Platinum keeps its selection rectangle) |
| `selectionMarquee.tileSize` | `--selection-marquee-tile-size` | 2 | — | yes | _SelectionMarquee.scss |
| `zoomRects.enabled` | `--zoom-rects-enabled` | 1 | — | no | ClassicyZoomRects.ts (optional, the package's opt-in; fallback 0) |
| `menuBar.bandBorders` | `--menu-bar-band-borders` | 8 | — | no | ClassicyThemeDerivations.ts (optional, `--menu-bar-height`: the control size and this many border widths, the screen bar's rows, which Platinum's menu bar sheet draws that tall, Mac OS 8.1's and 8.5's twenty at Control Size 12; without it the band is the control size × 2.5) |
| `menuBar.titleGap` | `--menu-bar-title-gap` | 13 | — | yes | _MenuBar.scss (a bar title's pen after the last title's advance, 8.1's and 8.5's strides, so a title's box is the inset, its advance and the rest of the gap, 7; on the floor so a theme of another package drawn under Platinum keeps its bar) |
| `menuBar.titleInset` | `--menu-bar-title-inset` | 6 | — | yes | _MenuBar.scss (a bar title's pen in its box, which is its highlight and its pull-down's left side, Mac OS 8.5's: File's box 37-71, its pen 43) |
| `menuBar.appleTitleStart` | `--menu-bar-apple-title-start` | 6 | — | yes | _MenuBar.scss (the Apple title's padding before its small icon's cell, 16 wide, the apple centered in it: 8.5's box 9-36, the apple on 17-28) |
| `menuBar.appleTitleEnd` | `--menu-bar-apple-title-end` | 6 | — | yes | _MenuBar.scss (the Apple title's padding after the cell, to 8.5's column 36, so File's box from 37 and its pen on 43) |
| `zoomRects.steps` | `--zoom-rects-steps` | 11 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.growthPercent` | `--zoom-rects-growth-percent` | 140 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.firstStep` | `--zoom-rects-first-step` | 5 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.trail` | `--zoom-rects-trail` | 0 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.rate` | `--zoom-rects-rate` | 60 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.width` | `--zoom-rects-width` | 2 | — | yes | _ZoomRects.scss (on the floor for the same reason) |
| `zoomRects.tileSize` | `--zoom-rects-tile-size` | 2 | — | yes | _ZoomRects.scss |
| `applicationSwitcher.namedButtonWidth` | `--application-switcher-named-button-width` | 150 | — | yes | _ApplicationSwitcher.scss (the palette's named buttons' least width, Mac OS 8.5's; on the floor for the same reason) |
| `menuBar.endInset` | `--menu-bar-end-inset` | 11 | — | yes | _Menu.scss (the menu bar's right end after the Application menu's title, Mac OS 8.5's; on the floor for the same reason; System 7's own is 6) |
| `menuBar.switcherTitleStart` | `--menu-bar-switcher-title-start` | 6 | — | yes | _Menu.scss (the Application menu title's padding before its icon) |
| `menuBar.switcherTitleGap` | `--menu-bar-switcher-title-gap` | 5 | — | yes | _Menu.scss (between the title's icon and the front application's name) |
| `menuBar.switcherTitleEnd` | `--menu-bar-switcher-title-end` | 7 | — | yes | _Menu.scss (the title's padding after its name, or after its icon alone) |
| `menuBar.titleArtSize` | `--menu-bar-title-art-size` | 16 | — | yes | _Menu.scss (the title's icon) |
| `menuBar.clockEnd` | `--menu-bar-clock-end` | 6 | — | yes | _Menu.scss (the clock's padding before the title's grip: its last ink seven pixels clear of it) |
| `dragOutline.width` | `--drag-outline-width` | 2 | — | yes | _Window.scss (the drag outline's band: Mac OS 8.5's two pixels, System 7's one; on the floor for the selection rectangle's reason) |
| `dragOutline.tileSize` | `--drag-outline-tile-size` | 2 | — | yes | _Window.scss |
| `growOutline.width` | `--grow-outline-width` | 1 | — | yes | _Window.scss (the grow image's line, one pixel in both) |
| `growOutline.tileSize` | `--grow-outline-tile-size` | 2 | — | yes | _Window.scss |

`formControl.fileInputHiddenSize` is the `formControl` family's first knob.
The family holds the sizes of form-control parts outside dialogs, which no
dialog or core family fits (the core `control` family is a persisted
contract). It sizes `ClassicyFileInput`'s visually hidden native input, off
the border metric (H-R29b), so the input never collapses to 0×0, which some
screen readers skip, when Border is 0.

The `slider` family is Platinum's slider drawn from the HIGOS8 figures
(Platinum's `_Slider.scss`; Figures 2-18 and 2-19 at rest, the 1996 draft's
Figure 13 for the vertical; pressed is the at-rest art a step down the
ramp, Fig. 2-17 less its doubled row): the art's grid pixel
(`pixel`), the channel's thickness (`channel`, 7), the indicator's box
(`thumbAlong` x `thumbAcross`, 15 x 17: the 16-row indicator and a spare
row, which the base sheet's turn carries past the point; Platinum sets them
as `--slider-thumb-width`/`-height` on the track group, so the base sheet
sizes and places the native thumb by them, and writes the turned
indicators' art into the box pre-turned), how far its flat side lies past
the channel (`thumbRise`), and the tick marks' size (`tickWidth` x
`tickHeight`). The input's thickness (`thumbAcross - pixel + thumbRise`,
19, odd like the channel so the centered channel sits on a whole pixel),
the thumb's margins on a vertical channel (`channel + thumbRise -
(thumbAcross + thumbAlong) / 2` pointing left, `(thumbAcross - thumbAlong)
/ 2 - thumbRise` pointing right) and Firefox's translations of its centered
thumb (`(thumbAcross - channel) / 2 - thumbRise`, and its negation) are
derived from them. Only Platinum reads them; they are on the core floor
all the same (structural, story 0225-ci7), so a theme of another package
drawn under Platinum keeps the slider.

`dither.tileSize` is the switch of the dither vocabulary
(`@classicy/classicy/scss/dither`, §8 "Dither vocabulary"): the edge of the
checker tile its mixins mask with, in px. It is 0 in the core floor and in
Platinum, which draws no dithers, so the mixins draw plain ink; a 1-bit
theme sets it to its tile's size (2 for a 2 × 2 checker). It is structural
because the core's vocabulary reads it, so every package emits it.

`--progress-bar-stripe-period` is not a knob: it is the derivation
`progressBar.stripeWidth × 2` (H-R27b), so the band and its period never
disagree. Two names went away during Part H: `crashScreen.artWidth` (the Sad
Mac renders outside the desktop, so no theme variable reaches it; the art
keeps its intrinsic size, H-R27a), and the `controlStripPopup` family, renamed
`stripMenu` (`--strip-menu-overlap`) so it cannot collide with a future
`controlStrip.popup*` key (H-R27c).

**Deliberate token couplings.** A few sites read a padding or size token
for a part that is not quite that token's role, because the values matched
and a knob would only have duplicated them: the gaps in Finder Preferences
(`FinderPreferences.scss`, `gap: var(--finder-padding)` twice) and in About
This Computer's usage items (`FinderAboutThisComputer.scss`,
`gap: var(--window-padding-size)`) read padding tokens; the Color Picker's
crayon preview strip is `height: var(--control-height)`; and the crayon
box's lip sits `margin-top: var(--window-padding-size)` below the crayons. A
theme that edits one of those tokens moves these parts with it.

**Filling in missing measurements (H-R2, H-R17).** A theme may lack a
family or a key: one saved before the family existed, an imported file, a
host's partial package. `ClassicyThemeMetrics.ts` fills it key by key:

- `classicyThemeMeasurementDefaults(packageId)` returns what a theme of that
  package is completed with: the core five
  (`CLASSICY_DEFAULT_THEME_METRICS`) and the structural knobs (the core
  floor, `CLASSICY_CORE_MEASUREMENT_DEFAULTS`), then the registered
  package's own `defaults.measurements`, merged key by key with the
  package's values winning. A package that declares part of a family keeps
  the floor's keys it leaves out, the knobs only Platinum's partials read
  included (story 0225-ci7); only Platinum's optional `fileBrowserList`
  knobs are never filled (Storybook's Test Pack declares `controlStrip {
  cellHeight, tabWidth, bevelWidth }`;
  `storybook/.storybook/StorybookPackageKnobs.test.ts` checks every
  Storybook package). An unknown or missing id gets the registered
  default package's (never another registered package's), else the floor
  alone. The result is frozen and cached per package registration.
- `withDefaultThemeMetrics(theme, defaults = CLASSICY_DEFAULT_THEME_METRICS)`
  fills every family and key `defaults` names. It is copy-on-write (the
  same theme back when nothing is missing), keeps families and keys
  `defaults` does not name, and never mutates its input. Its return type is
  `ClassicyThemeWithMetrics<T>`, the input type with complete
  `measurements`; `defaults` is a `ClassicyThemeMeasurementDefaults`
  (family → key → number). `withDefaultThemeMetricsList(themes,
  defaultsFor?)` does the same over a list.
- **Who fills what (H-R17).** The state migration (`migrateClassicyState`)
  runs before a host can register its package, so it fills only the core
  five. Knob families are filled at read time: `getThemeVars` completes the
  theme from the drawing package's defaults before it walks it (below), so
  a theme that reaches it unmigrated (a preview, a story, a test) never
  emits `undefined` or `NaNpx`. The Options and Metrics tabs show the value
  drawn when the theme lacks the key. Theme export, Platinum's registration
  of its presets, `ClassicyDesktopLoadThemes` and package activation fill
  from the theme's own package (theme data, never the drawing package's).
- **A theme drawn under another package** (story 0235-xgi). `ChangeTheme`
  may activate another package's theme (a reload keeps it), and a preset or
  Custom theme stays active when a registry change alters what draws (a
  host dropping a package; `ClassicyDesktopChangeAppearancePackage` itself
  activates the new package's own theme), so the drawing package's
  stylesheet reads a theme its package never completed (a Platinum theme
  under System 7 lacked 156 of the variables System 7's sheet reads without
  a fallback).
  - **Who passes the drawing package.** `getThemeVars(theme,
    drawnPackageId?)` takes the package drawing the theme, and so do
    `classicyDesktopIconMetrics(theme, drawnPackageId?)` and
    `readClassicyDesktopIconMetrics(theme, el?, drawnPackageId?)`.
    `ClassicyDesktop` passes the resolved `Appearance.packageId`;
    `ClassicyWindow`'s menu-bar height, the desktop Clean Up (from the
    draft's `packageId`), the file browser's icon view, the Options and
    Metrics tabs and Storybook's plain frame pass it too. The measurements
    are completed with `classicyDrawnThemeMeasurements(theme,
    drawnPackageId)` (`withDrawnThemeMetrics` for a whole theme).
  - **The completion order.** Under the theme's own package, or with no
    `drawnPackageId`, it is `withDefaultThemeMetrics(theme,
    classicyThemeMeasurementDefaults(theme.package))`, as before. Under
    another package it is, key by key:
    1. the core floor;
    2. the drawing package's defaults;
    3. the measurements of the built-in theme the drawing package names
       for foreign themes, `ClassicyAppearancePackage.foreignThemeDefaults`
       (the id of its defaults or of a preset; absent, its defaults;
       `classicyForeignThemeMeasurementDefaults(packageId)`). System 7
       names its color preset, `system7-color`, so a Platinum theme under
       System 7 draws System 7's color look (beveled boxes, scroll-bar
       grips, no 1-bit dither), not its black-and-white one. Platinum
       names none. The registry refuses an id that names none of the
       package's built-ins. A foreign theme naming an `assetVariant` that
       one of the drawing package's built-ins names (its defaults first,
       then its presets) completes from that built-in instead, and draws
       the drawing package's art of that variant (§5, "Per-theme
       variants"): a Platinum theme naming `bw` draws System 7's 1-bit
       knobs and art under System 7; one naming a variant no built-in
       names takes `foreignThemeDefaults` and the base art (fix round 2);
    4. the theme's own values: every value that differs from its own
       package's default (the core five included), and every value its
       explicit-edit record names (below).
  - **What that draws.** A Platinum theme under System 7 draws System 7's
    knobs (`--window-control-size` 11, `--window-scrollbar-size` 16,
    `--title-bar-box-gap`, Standard File's layout), and the reverse draws
    Platinum's. An edit the theme carries wins under every package. A value
    equal to its package's default, and not in the record, follows the
    drawing package's (as persistence has it), so an opt-in follows the
    drawing package too: a theme carrying its package's
    `zoomRects.enabled: 1` draws no zoom under a package that has not opted
    in, and one that set it to 0 keeps it off everywhere.
  - **The explicit-edit record** (`ClassicyTheme.measurementPins`, family →
    keys; fix round 1). Without it, a value the user sets to the theme's own
    package default while another package draws (Control Size 12 on a
    Platinum theme under System 7, which draws 11) would change nothing
    drawn. Five editable knobs differ between the shipped packages:
    `window.controlSize`, `window.scrollbarSize`,
    `window.utilityTitleBarHeight` and `button.minWidth` (Metrics), and
    `menuFrame.shadowStart` (Platinum's Options).
    - **Written.** `ClassicyDesktopChangeMetric` (either form) records such
      a value (`updateClassicyMeasurementPin`, `ClassicyThemeMeasurementPins.ts`)
      and clears the key when a later edit moves it off the default or is
      made under the theme's own package. The record changing is an edit,
      so a built-in forks into its Custom theme as for any edit.
    - **Honored.** Drawing and `withoutDefaultThemeMeasurements` (so
      persistence) keep a recorded leaf. Theme files carry it
      (`ClassicyThemeSchema`: camelCase families, each an array of
      camelCase keys named once). `migrateClassicyState` normalizes a
      malformed one (`withValidClassicyMeasurementPins`).
    - **Off-limits to options.** `ClassicyDesktopChangeAppearanceOption`
      cannot write it: `measurementPins` is a reserved root, like
      `measurements`.
    - **Never written by a single-package host.** A host that draws only
      its own package's themes never writes the record, so its persisted
      bytes are what they were
      (`ClassicyThemeMeasurementPins.platinumOnly.test.ts` compares them
      with the build's before the record). A theme file exported where
      another package drew the theme may carry one, and importing it keeps
      it; it changes nothing drawn while the theme's own package draws.
    - **Kept when the theme's own package draws again.** The record stays
      on the theme after its own package draws it again, until each key is
      edited (an edit under the theme's own package clears that key), so
      the recorded value still holds if the other package draws again. A
      recorded leaf of a non-core family stays in persisted state meanwhile,
      though it equals the default; that is the record doing its job, not a
      leak.
  - **A theme whose package is not registered** keeps all its values,
    since nothing tells its edits from its package's defaults (persistence
    keeps them all too). The visible effect: its core five and every knob
    it carries win over the drawing package's. A theme naming an
    unregistered package, or a saved Platinum Custom on a host that
    registers only System 7, draws with Control Size 12, scroll bar 17 and
    `dither.tileSize` 0 under System 7; the drawing package supplies only
    the knobs it lacks.
  - **Not completed this way.** Nothing of the drawing package's is written
    to the theme, so persisted state holds the theme's own values alone,
    and a theme and its stored copy draw the same. Package colors are not
    completed this way: they are the theme's palette
    (`classicyThemeColorFamilyDefaults(theme.package)`), and every read of
    one carries a `--color-*` fallback. Render code that reads the
    desktop's live variables (`readClassicyThemeVar`) already gets the
    drawn values.
  - **The test.** `ClassicyPackageKnobReads.test.ts` reads every workspace
    package's stylesheet (`packages/appearance/<id>/src/styles/<id>.scss`).
    It draws every registered package's themes (and their stored copies,
    and a package declaring only the core five) under every registered
    package. It requires every variable the drawing package's sheet and the
    core's base sheets read without a fallback, and every knob the drawing
    package declares, and an unedited foreign theme to draw the drawing
    package's foreign reference.
- **Persistence.** `sanitizeStateForPersistence` stores each theme without
  the package-family values equal to its package's defaults
  (`withoutDefaultThemeMeasurements(theme, defaults)`), and drops a family
  that this empties. So persisted state keeps only what a user changed, and
  a later change to a package's knob defaults reaches existing users. A
  theme whose package is not registered when state is saved (Platinum's
  included, before Platinum registers) is stored whole, so an edit that
  happens to equal another package's value is never lost. A leaf the
  theme's explicit-edit record (`measurementPins`) names is kept even when
  it equals the default.

**Derived metrics** are computed by `getThemeVars` from those inputs, so a
theme that changes an input gets them for free (never stored in JSON):

| Variable | Formula | Platinum |
|---|---|---|
| `--control-frame-width` | `borderSize × 2` | 2 |
| `--control-bevel-sm` / `-md` / `-lg` | `borderSize × 2 / 3 / 4` | 2 / 3 / 4 |
| `--button-default-ring` | `borderSize × 3` | 3 |
| `--control-row-height` | `controlSize × 1.5` (one-line control row: placard, list-box row) | 18 |
| `--edit-field-height` | `control.height + borderSize × 2` | 22 |
| `--progress-height` | `controlSize` | 12 |
| `--help-button-width` / `-height` | `control.height` / `control.height + borderSize` | 20 / 21 |
| `--layout-focus-gap` | `paddingSize` (preferred gap when focus rings show) | 6 |
| `--window-scrollbar-arrow-size` | `scrollbarSize / 4` | 4.25 |

**Named derivations** are the Platinum proportions the stylesheets and the
window geometry share, named once (`CLASSICY_THEME_DERIVATIONS`,
`ClassicyThemeDerivations.ts`: each entry has `cssVar`, `formula`, `doc` and
`compute`). `getThemeVars` emits them last, after every other variable, so a
theme that changes an input moves them all. Values are rounded to three
decimals, except the font sizes, which are emitted **unrounded**
(`unrounded: true`): `--window-header-font-size`,
`--ui-font-size-small`/`-caption`/`-compact`/`-mini`/`-large`/`-xlarge`, the
checkbox X mark's size and line height, the balloon and QuickTime time text,
and About This Computer's four sizes. They replaced
`calc(var(--ui-font-size) / 1.5)` and the like, which the browser computed at
full precision, and a rounded `9.333px` moves the computed `font-size`
(`9.33333px`). So a 14 px UI font gives `--ui-font-size-small: 11.200000000000001px`
(JS `14 * 0.8`). In the formulas, `controlSize`, `paddingSize` and
`borderSize` are `measurements.window.*`, `uiSize` is
`typography.uiSize`, and `iconSize`/`iconFontSize` are `desktop.*`:

| Variable | Formula | Platinum (px) | Read by |
|---|---|---|---|
| `--window-collapsed-height` | `controlSize × 1.25` | 15 | ClassicyWindow.scss |
| `--window-utility-collapsed-height` | `controlSize × 0.5` | 6 | ClassicyWindow.scss |
| `--window-frame-inset` | `paddingSize / 1.25` | 4.8 | ClassicyWindow.scss |
| `--window-zoom-margin` | `borderSize × 3` | 3 | ClassicyWindow.tsx (the standard state's border, Inside Macintosh's three pixels) |
| `--window-resize-inset` | `max(0, paddingSize - borderSize)` | 5 | ClassicyWindow.tsx |
| `--window-header-font-size` | `uiSize × 0.865` | 10.379999999999999 (unrounded) | ClassicyWindow.scss |
| `--window-title-stripe-height` | `controlSize × 1.25` | 15 | ClassicyWindowTitleBar.scss |
| `--menu-bar-height` | `menuBar.bandHeight (when 0 or more), else max(window.controlSize + menuBar.bandBorders * window.borderSize, --ui-font-line-height + window.borderSize * 4) (when bandBorders is 0 or more), else window.controlSize * 2.5` | 20 (Platinum's band; 30 without a knob) | ClassicyWindow.tsx, _MenuBar.scss |
| `--chrome-text-font-size` | `round(uiSize)` | 12 | _mixins.scss, _MenuBar.scss, _Window.scss, _Alert.scss, ClassicyFontSmoothing.ts |
| `--chrome-text-small-font-size` | `round(uiSize × 5 / 6)` | 10 | _mixins.scss, _Alert.scss, ClassicyFontSmoothing.ts |
| `--ui-font-line-height` | `max(control.staticTextHeight, ceil(uiSize × 1.25))` | 16 | ClassicyOutput.scss, ClassicyTimePicker.scss, _AppearanceManager.scss, _EasyOpen.scss, _ListBox.scss, _Menu.scss (Platinum), _uiSize.scss (System 7: every text row's growth), the derivations `--menu-bar-height` and `--window-title-bar-rows` |
| `--menu-min-width` | `controlSize × 15` | 180 | ClassicyMenu.scss |
| `--menu-item-icon-size` | `controlSize × 1.25` | 15 | ClassicyMenu.scss |
| `--menu-item-icon-gap` | `controlSize × 0.5` | 6 | ClassicyMenu.scss |
| `--popup-height` | `controlSize × 2.125` | 25.5 | ClassicyPopUpMenu.scss |
| `--popup-mini-size` | `controlSize × 1.3125` | 15.75 | ClassicyPopUpMenu.scss |
| `--popup-arrow-width` | `controlSize × 1.75` | 21 | ClassicyPopUpMenu.scss |
| `--control-glyph-size` | `controlSize × 1.25` | 15 | ClassicyAssistant.scss, ClassicyFileBrowserViewTable.scss, ClassicyLittleArrows.scss, ClassicyProgressBar.scss, QuickTimeMovieEmbed.scss |
| `--control-square-size` | `controlSize × 2` | 24 | ClassicyButton.scss, ClassicyButtonToolbar.scss, ClassicySpinner.scss, ClassicyTabs.scss, ClassicyWindowTitleBar.scss |
| `--button-square-width` | `controlSize × 4` | 48 | ClassicyBevelButton.scss, ClassicyButton.scss |
| `--control-padding` | `paddingSize × 0.5` | 3 | ClassicyAssistant.scss, ClassicyBevelButton.scss, ClassicyButton.scss, ClassicyButtonToolbar.scss, ClassicyDatePicker.scss, ClassicyFileInput.scss, ClassicyFileOpenDialog.scss, ClassicyKbd.scss, ClassicyListBox.scss, ClassicyMenu.scss, ClassicyMeter.scss, ClassicyOutput.scss, ClassicyPlacard.scss, ClassicyPopUpMenu.scss, ClassicySeparator.scss, ClassicySpinner.scss, ClassicyTabs.scss, ClassicyTree.scss, ClassicyWindow.scss, ClassicyWindowTitleBar.scss, QuickTimeMovieEmbed.scss, _Button.scss, _Tabs.scss (Platinum) |
| `--control-padding-tight` | `paddingSize / 4` | 1.5 | ClassicyButtonToolbar.scss, ClassicyWindow.scss, _Window.scss |
| `--control-padding-narrow` | `paddingSize / 3` | 2 | ClassicyButtonToolbar.scss, ClassicyPlacard.scss, ClassicyPopUpMenu.scss, ClassicyTabs.scss, _Tabs.scss (Platinum) |
| `--control-padding-loose` | `paddingSize / 1.5` | 4 | ClassicyButtonToolbar.scss, ClassicyListBox.scss, ClassicyPlacard.scss, ClassicyPopUpMenu.scss, ClassicyTabs.scss, _Tabs.scss (Platinum) |
| `--control-padding-wide` | `paddingSize × 1.5` | 9 | ClassicyPopUpMenu.scss, ClassicyStartupScreen.scss, ClassicyTabs.scss, _Tabs.scss (Platinum) |
| `--ui-font-size-small` | `uiText.smallFontSize`, else round(`uiSize × uiText.smallFontNumerator / smallFontDenominator`), else `uiSize × 0.8` | 10 (unrounded) | ClassicyColorPicker.scss, ClassicyControlGroup.scss, ClassicyControlLabel.scss, ClassicyPopUpMenu.scss, ClassicySlider.scss, ClassicyTable.scss, ClassicyTextEditor.scss |
| `--ui-font-size-caption` | `uiSize × 0.75` | 9 (unrounded) | _Checkbox.scss, ClassicyControlGroup.scss, ClassicyKbd.scss, ClassicyMenu.scss, ClassicyMeter.scss |
| `--ui-font-size-compact` | `uiSize × 10 / 12` | 10 (unrounded) | ClassicyButtonToolbar.scss, ClassicyPlacard.scss, ClassicyTabs.scss, _Tabs.scss (Platinum) |
| `--ui-font-size-mini` | `uiSize / 1.5` | 8 (unrounded) | ClassicyBevelButton.scss, ClassicyButton.scss, ClassicyButtonToolbar.scss, ClassicyPlacard.scss |
| `--ui-font-size-large` | `uiSize × 1.5` | 18 (unrounded) | ClassicyTabs.scss |
| `--tab-height` | `controlSize × 4 / 2.5` | 19.2 | ClassicyTabs.scss |
| `--tab-min-width` | `controlSize × 4` | 48 | ClassicyTabs.scss |
| `--tab-min-width-large` | `controlSize × 9` | 108 | ClassicyTabs.scss |
| `--slider-thumb-width` | `controlSize × 2` | 24 | ClassicySlider.scss |
| `--slider-thumb-height` | `controlSize × 1.75` | 21 | ClassicySlider.scss |
| `--desktop-icon-padding` | `iconSize / 4` | 8 | ClassicyDesktopIconContext.tsx, ClassicyFileBrowserUtils.ts |
| `--desktop-icon-cell` | `iconSize × 2` | 64 | ClassicyDesktopIcon.scss, ClassicyDesktopIconContext.tsx, ClassicyFileBrowserUtils.ts |
| `--desktop-icon-label-pad` | `iconFontSize / 4` | 2.5 | ClassicyDesktopIcon.scss, ClassicyIcon.scss |
| `--focus-ring-width` | `borderSize` | 1 | ClassicyColorPicker.scss, ClassicyControlStrip.scss, ClassicyLink.scss, ClassicyPopUpSlider.scss |
| `--focus-ring-inset` | `borderSize × 3` | 3 | ClassicyColorPicker.scss, ClassicyControlStrip.scss |
| `--layout-item-gap-half` | `itemGap / 2` | 2 | HyperCard.scss |
| `--control-corner-radius` | `borderSize × 2` | 2 | ClassicyKbd.scss |
| `--window-shadow-offset` | `borderSize × 2` | 2 | ClassicyWindowFrame.scss |
| `--window-frame-inset-whole` | `floor(paddingSize / 1.25)` | 4 | ClassicyWindowFrame.scss |
| `--progress-bar-stripe-period` | `progressBar.stripeWidth × 2` (a package knob) | 20 | ClassicyProgressBar.scss |
| `--window-max-height-reserve` | `controlSize × 4 + paddingSize` | 54 | ClassicyWindow.scss (the stylesheet's height cap, which a window's inline caps replace while it is drawn at its size) |
| `--window-contents-chrome-height` | `controlSize + paddingSize × 1.5` | 21 | ClassicyWindow.scss, ClassicyWindowMenuBar.scss |
| `--window-contents-header-chrome-height` | `controlSize × 3 + paddingSize` | 42 | ClassicyWindow.scss, ClassicyWindowMenuBar.scss |
| `--window-modal-contents-chrome-height` | `titleBarHeight + borderSize + paddingSize × 0.75` | 24.5 | ClassicyWindow.scss |
| `--window-utility-contents-chrome-height` | `controlSize × 0.25 + paddingSize × 1.5` | 12 | ClassicyWindow.scss |
| `--window-placard-end-reserve` | `controlSize × 3.5` | 42 | ClassicyWindow.scss |
| `--window-modal-title-reserve` | `controlSize × 5` | 60 | ClassicyWindow.scss |
| `--window-menu-bar-height` | `controlSize × 1.75` | 21 | ClassicyWindowMenuBar.scss |
| `--ui-font-size-xlarge` | `uiSize × 2` | 24 (unrounded) | ClassicyControlLabel.scss, ClassicyTextEditor.scss, ClassicyPopUpMenu.scss |
| `--control-label-spacing` | `controlSize / 2` | 6 | ClassicyControlLabel.scss, ClassicyRadioInput.scss |
| `--radio-mark-width` | `controlSize / 3` | 4 | ClassicyRadioInput.scss |
| `--radio-mixed-mark-top` | `controlSize / 2.5` | 4.8 | ClassicyRadioInput.scss |
| `--radio-mixed-mark-height` | `controlSize / 4` | 3 | ClassicyRadioInput.scss |
| `--radio-mixed-mark-border` | `controlSize / 8` | 1.5 | ClassicyRadioInput.scss |
| `--balloon-help-font-size` | `uiSize × 0.85` | 10.2 (unrounded) | ClassicyBalloonHelp.scss |
| `--quick-time-time-font-size` | `uiSize × 0.85` | 10.2 (unrounded) | QuickTimeMovieEmbed.scss |
| `--quick-time-control-icon-size` | `controlSize × 0.875` | 10.5 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-track-inset` | `paddingSize × 0.75` | 4.5 | QuickTimeMovieEmbed.scss |
| `--finder-about-font-size` | `uiSize × 0.8571` | 10.2852 (unrounded) | FinderAboutThisComputer.scss |
| `--finder-about-title-font-size` | `uiSize × 1.8571` | 22.2852 (unrounded) | FinderAboutThisComputer.scss |
| `--finder-about-heading-font-size` | `uiSize × 1.0714` | 12.8568 (unrounded) | FinderAboutThisComputer.scss |
| `--finder-about-copyright-font-size` | `uiSize × 0.7857` | 9.4284 (unrounded) | FinderAboutThisComputer.scss |
| `--menu-item-padding-inline` | `paddingSize × 1.25` | 7.5 | ClassicyMenu.scss |
| `--slider-thumb-corner-radius` | `borderSize × 1.5` | 1.5 | none since 3.5 (Platinum's knob is pixel art); kept for hosts |
| `--tab-scroll-arrow-size` | `controlSize / 3` | 4 | ClassicyTabs.scss |
| `--tab-scroll-arrow-size-large` | `controlSize / 2.25` | 5.333 | ClassicyTabs.scss |
| `--tab-min-width-medium` | `controlSize × 7` | 84 | ClassicyTabs.scss |
| `--tab-height-large` | `controlSize × 3` | 36 | ClassicyTabs.scss |
| `--tab-large-padding-top` | `paddingSize × 0.75` | 4.5 | ClassicyTabs.scss, _Tabs.scss (Platinum) |
| `--assistant-header-gap` | `controlSize × 0.5` | 6 | ClassicyAssistant.scss |
| `--assistant-accessory-icon-medium` | `controlSize × 1.75` | 21 | ClassicyAssistant.scss |
| `--assistant-accessory-icon-large` | `controlSize × 2.5` | 30 | ClassicyAssistant.scss |
| `--button-toolbar-square-button-width` | `controlSize × 3` | 36 | ClassicyButtonToolbar.scss |
| `--desktop-icon-label-gap` | `iconFontSize / 2` | 5 | ClassicyDesktopIcon.scss |
| `--disclosure-triangle-offset` | `controlSize / 2` | 6 | ClassicyTriangle.scss |
| `--file-browser-list-icon-spacing` | `iconSize / 16` | 2 | ClassicyFileBrowserViewTable.scss |
| `--menu-sub-menu-offset-block` | `paddingSize × 4` | 24 | ClassicyMenu.scss |
| `--menu-sub-menu-offset-inline` | `paddingSize × 2` | 12 | ClassicyMenu.scss |
| `--picker-swatch-size` | `controlSize × 2.5` | 30 | ClassicyColorPicker.scss |
| `--picker-layout-gap` | `paddingSize × 2` | 12 | ClassicyColorPicker.scss |
| `--quick-time-undocked-video-inset` | `borderSize × 4` | 4 | QuickTimeMovieEmbed.scss |
| `--quick-time-controls-end-reserve` | `controlSize × 2` | 24 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-bar-length` | `controlSize × 5` | 60 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-bar-offset` | `controlSize × 1.75` | 21 | QuickTimeMovieEmbed.scss |
| `--quick-time-thumb-rise` | `controlSize × 0.5` | 6 | QuickTimeMovieEmbed.scss |
| `--quick-time-thumb-shift-inline` | `controlSize × 0.25` | 3 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-track-top` | `controlSize × 0.25` | 3 | QuickTimeMovieEmbed.scss |
| `--quick-time-progress-track-top` | `controlSize × 0.25` | 3 | QuickTimeMovieEmbed.scss |
| `--quick-time-progress-track-height` | `controlSize × 0.75` | 9 | QuickTimeMovieEmbed.scss |
| `--radio-offset-top` | `controlSize / 2` | 6 | ClassicyRadioInput.scss |
| `--tab-gap` | `paddingSize × 2` | 12 | ClassicyTabs.scss |
| `--tab-padding-inline` | `paddingSize × 3` | 18 | ClassicyTabs.scss |
| `--tab-scroll-button-min-width` | `controlSize × 3` | 36 | ClassicyTabs.scss |
| `--tab-small-row-indent` | `controlSize / 2` | 6 | ClassicyTabs.scss |
| `--tab-small-padding-inline` | `paddingSize × 2` | 12 | ClassicyTabs.scss |
| `--tab-small-icon-size` | `controlSize × 0.75` | 9 | ClassicyTabs.scss |
| `--tab-large-padding-inline` | `paddingSize × 4` | 24 | ClassicyTabs.scss |
| `--text-editor-auto-min-height` | `controlSize × 3` | 36 | ClassicyTextEditor.scss |
| `--time-picker-period-min-width` | `uiSize × 4` | 48 | ClassicyTimePicker.scss |
| `--window-title-cap-offset` | `paddingSize / 2` | 3 | ClassicyWindowTitleBar.scss |
| `--window-utility-control-box-size` | `max(0, utilityTitleBarHeight - borderSize × 4)` | 6 | ClassicyWindow.scss |
| `--window-title-bar-rows` | `max(window.titleBarHeight + window.borderSize, window.controlSize + window.borderSize * 8, --ui-font-line-height + window.borderSize * 4)` | 20 | _Window.scss, _WindowFrame.scss (Platinum: a document or movable modal window's bar rows, never clipping its boxes or its title) |
| `--window-control-box-glyph-inset` | `controlSize / 2 - borderSize` | 5 | _Window.scss (Platinum: the zoom and collapse glyphs' place in a box's frame) |
| `--window-utility-control-box-glyph-inset` | `max(0, utilityTitleBarHeight - borderSize × 4) / 2` | 3 | _mixins.scss (Platinum: a floating window's glyphs) |
| `--window-utility-dot-cell` | `borderSize × 3` | 3 | _mixins.scss (Platinum: a floating window's dot cell) |
| `--appearance-manager-swatch-label-gap` | `layout.itemGap / 2` | 2 | ClassicyAppearanceManager.Colors.scss |
| `--drive-setup-list-min-height` | `controlSize × 8` | 96 | DriveSetupList.scss |
| `--startup-screen-panel-gap` | `paddingSize × 3` | 18 | ClassicyStartupScreen.scss |
| `--startup-screen-panel-padding-block` | `paddingSize × 6` | 36 | ClassicyStartupScreen.scss |
| `--startup-screen-panel-padding-inline` | `paddingSize × 8` | 48 | ClassicyStartupScreen.scss |
| `--startup-screen-extensions-inset` | `paddingSize × 2` | 12 | ClassicyStartupScreen.scss |
| `--control-group-legend-overhang` | `uiSize × 0.75 × 1.4 / 2` | 6.3 | ClassicyControlGroup.scss |
| `--keyboard-equivalent-display-inset` | `layout.groupGap × 2` | 32 | ClassicyKeyboardEquivalent.scss |
| `--slider-vertical-min-height` | `controlSize × 8` | 96 | ClassicySlider.scss |
| `--slider-tick-length` | `paddingSize × 0.75` | 4.5 | ClassicySlider.scss |
| `--slider-tick-labels-height` | `uiSize × 1.2` | 14.4 | ClassicySlider.scss |
| `--table-sort-arrow-height` | `uiSize × 0.5` | 6 | ClassicyTable.scss |
| `--window-frame-body-padding` | `paddingSize × 2` | 12 | ClassicyWindowFrame.scss |

The table's types and one helper are public:

- `ClassicyThemeDerivation`: one entry, `{ cssVar, formula, doc, compute,
  unrounded? }`. `compute(inputs)` returns CSS pixels; `unrounded: true` marks
  the font sizes.
- `ClassicyThemeDerivationInputs`: what `compute` may read,
  `{ measurements, typography: { uiSize }, desktop: { iconSize, iconFontSize } }`
  (a `ClassicyTheme` satisfies it).
- `classicyThemeDerivations(inputs)`: every entry as `cssVar` → pixel string,
  rounded or unrounded as above. `getThemeVars` spreads it last.

Equal formulas are separate names on purpose: each name is one role (H-R6),
and a package may want two roles apart. These 21 groups share a formula
(`c` = `controlSize`, `p` = `paddingSize`, `b` = `borderSize`, `u` =
`uiSize`, `g` = `layout.itemGap`):

| Formula | Names |
|---|---|
| `c × 1.25` | `--window-collapsed-height`, `--window-title-stripe-height`, `--menu-item-icon-size`, `--control-glyph-size` |
| `c × 0.5` (or `c / 2`) | `--window-utility-collapsed-height`, `--menu-item-icon-gap`, `--control-label-spacing`, `--assistant-header-gap`, `--disclosure-triangle-offset`, `--quick-time-thumb-rise`, `--radio-offset-top`, `--tab-small-row-indent` |
| `c × 2.5` | `--menu-bar-height`, `--assistant-accessory-icon-large`, `--picker-swatch-size` |
| `c × 1.75` | `--popup-arrow-width`, `--slider-thumb-height`, `--window-menu-bar-height`, `--assistant-accessory-icon-medium`, `--quick-time-volume-bar-offset` |
| `c × 2` | `--control-square-size`, `--slider-thumb-width`, `--quick-time-controls-end-reserve` |
| `c × 3` | `--tab-height-large`, `--button-toolbar-square-button-width`, `--tab-scroll-button-min-width`, `--text-editor-auto-min-height` |
| `c × 4` | `--button-square-width`, `--tab-min-width` |
| `c × 5` | `--window-modal-title-reserve`, `--quick-time-volume-bar-length` |
| `c × 8` | `--drive-setup-list-min-height`, `--slider-vertical-min-height` |
| `c / 3` | `--radio-mark-width`, `--tab-scroll-arrow-size` |
| `c / 4` (or `c × 0.25`) | `--radio-mixed-mark-height`, `--quick-time-thumb-shift-inline`, `--quick-time-volume-track-top`, `--quick-time-progress-track-top` |
| `c × 0.75` | `--quick-time-progress-track-height`, `--tab-small-icon-size` |
| `p × 0.5` (or `p / 2`) | `--control-padding`, `--window-title-cap-offset` |
| `p × 0.75` | `--quick-time-volume-track-inset`, `--tab-large-padding-top`, `--slider-tick-length` |
| `p × 2` | `--menu-sub-menu-offset-inline`, `--picker-layout-gap`, `--tab-gap`, `--tab-small-padding-inline`, `--startup-screen-extensions-inset`, `--window-frame-body-padding` |
| `p × 3` | `--tab-padding-inline`, `--startup-screen-panel-gap` |
| `p × 4` | `--menu-sub-menu-offset-block`, `--tab-large-padding-inline` |
| `b × 2` | `--control-corner-radius`, `--window-shadow-offset` |
| `b × 4` | `--quick-time-undocked-video-inset` |
| `u × 0.85` | `--balloon-help-font-size`, `--quick-time-time-font-size` |
| `g / 2` | `--layout-item-gap-half`, `--appearance-manager-swatch-label-gap` |

The earlier derived variables, outside this table, have equal pairs of their
own: `--control-frame-width` and `--control-bevel-sm` (`b × 2`, the
formula of the named `--control-corner-radius` and `--window-shadow-offset`,
which H-R5 names apart: a key cap's corner and a frame's drop shadow); and
`--control-bevel-md`, `--button-default-ring` and the named
`--focus-ring-inset` (`b × 3`).

Three pairs were checked against H-R6 and kept apart, the first two under
H-R28d and the third as a 6.2a acceptance:

- `--assistant-header-gap` and `--menu-item-icon-gap` (`c × 0.5`): both
  are an icon-to-title gap, but in different components. The menu gap is
  part of the menu item's own metrics (with `--menu-item-icon-size` and
  `--menu-min-width`), and the Assistant's is its window header's; a
  package that respaces menus should not move the Assistant header. This is
  G's own precedent: `--menu-item-icon-size` and `--control-glyph-size` share
  `c × 1.25` and stay apart.
- `--button-toolbar-square-button-width` (`c × 3`) and the square-button
  scale: the toolbar's three square sizes step `--button-square-width`
  (`c × 4`, large), this name (`c × 3`, medium) and `--control-square-size`
  (`c × 2`, small). No existing name has the medium step's formula, so there
  is nothing to merge; only the toolbar has a medium square size (push and
  bevel buttons have none), so the name stays toolbar-scoped.
- `--appearance-manager-swatch-label-gap` and `--layout-item-gap-half`
  (`g / 2`): H-R19's role is a compact list row's vertical padding; the
  Colors tab's is the gap between a swatch and the label centered over it
  (H 6.2a acceptance).

H 6.2b's other equal formulas are separate roles in separate components:
the Drive Setup list's minimum height and a vertical slider's minimum length
(`c × 8`); the startup panel's gap and a tab's inline padding (`p × 3`); the
startup extension parade's inset and the window frame body's padding among
the `p × 2` names; and a slider's tick length among the `p × 0.75` names.

The contract's `--menu-item-height` is not emitted, because no stylesheet
reads a menu row height.

**Reserved names.** `getThemeVars` spreads the measurement inputs first and
sets everything else after them, so a package measurement whose variable it
sets itself could never take effect. Those variables are reserved
(`isReservedClassicyThemeVar(name)`, `ClassicyThemeMetrics.ts`):

- the palette, font and desktop variables (`CLASSICY_THEME_NON_MEASUREMENT_VARS`, 44 names);
- the derived metrics above (`CLASSICY_THEME_DERIVED_VARS`, 15 names);
- the named derivations (`CLASSICY_THEME_DERIVATIONS`, 123 names);
- every `--classicy-*` name. That prefix is Classicy's own: the desktop root
  sets `--classicy-layout-*` after the theme's variables, and
  `--classicy-art-*` and `--classicy-cursor-*` are read with fallbacks a
  stray value would void. So a package family named `classicy` (or
  `classicyLayout`, …) makes nothing;
- every `--color-*` name (H-R16). That prefix is the palette's, so a
  measurement family whose kebab name starts with `color-` (`colorPicker` →
  `--color-picker-*`) makes nothing; this is why the Color Picker's family
  is `picker`.

**For package authors: derivation names are reserved, wherever they sit.**
Several named derivations live in what looks like a knob family's
namespace: `--balloon-help-font-size`, `--menu-item-padding-inline`,
`--picker-swatch-size`, `--progress-bar-stripe-period`,
`--quick-time-time-font-size` and others (H-R28c). A knob that would make
one of those names (`balloonHelp.fontSize`, `menu.itemPaddingInline`) is
skipped by the walker with one `ClassicyAppearance` warning and refused by
the Options tab and the reducer, never silently applied. Check a new knob
against `isReservedClassicyThemeVar(classicyMeasurementVarName(family, key))`
before shipping it; a test pins that no Platinum knob collides with a
derivation.

`classicyMeasurementVars` skips a leaf whose variable
(`classicyMeasurementVarName(family, key)`) is reserved and logs one
`ClassicyAppearance` warning (`menu.minWidth` → `--menu-min-width`;
`desktop.iconSize` → `--desktop-icon-size`). `isThemeMetricFamilyTarget`
refuses the pair as well, so `ClassicyDesktopChangeMetric` rejects it and the
Options tab leaves such a knob out. Tests fail when `getThemeVars` emits a
variable in none of the three lists, and when a core input takes a reserved
name.

**Overriding sizes from a host.** The derived metrics and named derivations
are values `getThemeVars` computes from the theme and sets inline on the
desktop root, not `calc()`s in the stylesheets. Overriding an *input*
variable (`--window-control-size: 16px` in `ClassicyDesktop`'s `style`, or in
host CSS on an element inside the desktop) changes that variable and the
multipliers still left (below), but it **no longer rescales the derived sizes**:
`--menu-min-width` stays 180px. To rescale everything, change the theme
(`measurements.window.controlSize` in a theme file, or
`ClassicyDesktopChangeMetric`). To change one size, override the derived
variable itself:

| Input variable | Derived variables to override |
|---|---|
| `--window-control-size` | `--window-collapsed-height`, `--window-utility-collapsed-height`, `--window-title-stripe-height`, `--menu-bar-height`, `--menu-min-width`, `--menu-item-icon-size`, `--menu-item-icon-gap`, `--popup-height`, `--popup-mini-size`, `--popup-arrow-width`, `--control-glyph-size`, `--control-square-size`, `--button-square-width`, `--tab-height`, `--tab-min-width`, `--tab-min-width-large`, `--slider-thumb-width`, `--slider-thumb-height`, `--control-row-height`, `--progress-height`, `--window-max-height-reserve`, `--window-contents-chrome-height`, `--window-contents-header-chrome-height`, `--window-utility-contents-chrome-height`, `--window-placard-end-reserve`, `--window-modal-title-reserve`, `--window-menu-bar-height`, `--control-label-spacing`, `--radio-mark-width`, `--radio-mixed-mark-top`, `--radio-mixed-mark-height`, `--radio-mixed-mark-border`, `--quick-time-control-icon-size`, `--tab-scroll-arrow-size`, `--tab-scroll-arrow-size-large`, `--tab-min-width-medium`, `--tab-height-large`, `--assistant-header-gap`, `--assistant-accessory-icon-medium`, `--assistant-accessory-icon-large`, `--button-toolbar-square-button-width`, `--disclosure-triangle-offset`, `--picker-swatch-size`, `--quick-time-controls-end-reserve`, `--quick-time-volume-bar-length`, `--quick-time-volume-bar-offset`, `--quick-time-thumb-rise`, `--quick-time-thumb-shift-inline`, `--quick-time-volume-track-top`, `--quick-time-progress-track-top`, `--quick-time-progress-track-height`, `--radio-offset-top`, `--tab-scroll-button-min-width`, `--tab-small-row-indent`, `--tab-small-icon-size`, `--text-editor-auto-min-height`, `--drive-setup-list-min-height`, `--slider-vertical-min-height` |
| `--window-padding-size` | `--control-padding`, `--control-padding-tight`, `--control-padding-narrow`, `--control-padding-loose`, `--control-padding-wide`, `--window-frame-inset`, `--window-frame-inset-whole`, `--window-resize-inset`, `--layout-focus-gap`, `--quick-time-volume-track-inset`, `--menu-item-padding-inline`, `--tab-large-padding-top`, `--window-title-cap-offset`, `--menu-sub-menu-offset-block`, `--menu-sub-menu-offset-inline`, `--picker-layout-gap`, `--tab-gap`, `--tab-padding-inline`, `--tab-small-padding-inline`, `--tab-large-padding-inline`, `--startup-screen-panel-gap`, `--startup-screen-panel-padding-block`, `--startup-screen-panel-padding-inline`, `--startup-screen-extensions-inset`, `--slider-tick-length`, `--window-frame-body-padding` (and the four window contents chrome heights and `--window-max-height-reserve`) |
| `--window-border-size` | `--control-frame-width`, `--control-bevel-sm`, `--control-bevel-md`, `--control-bevel-lg`, `--button-default-ring`, `--edit-field-height`, `--help-button-height`, `--focus-ring-width`, `--focus-ring-inset`, `--control-corner-radius`, `--window-shadow-offset`, `--slider-thumb-corner-radius`, `--quick-time-undocked-video-inset` (and `--window-zoom-margin`, `--window-resize-inset`, `--window-utility-control-box-size`, `--window-modal-contents-chrome-height`) |
| `--window-scrollbar-size` | `--window-scrollbar-arrow-size` |
| `--window-title-bar-height` | `--window-modal-contents-chrome-height` |
| `--window-utility-title-bar-height` | `--window-utility-control-box-size` |
| `--control-height` | `--button-height`, `--edit-field-height`, `--help-button-width`, `--help-button-height` |
| `--ui-font-size` | `--ui-font-size-small`, `--ui-font-size-caption`, `--ui-font-size-compact`, `--ui-font-size-mini`, `--ui-font-size-large`, `--window-header-font-size`, `--ui-font-size-xlarge`, `--balloon-help-font-size`, `--quick-time-time-font-size`, `--finder-about-font-size`, `--finder-about-title-font-size`, `--finder-about-heading-font-size`, `--finder-about-copyright-font-size`, `--time-picker-period-min-width`, `--control-group-legend-overhang`, `--slider-tick-labels-height`, `--table-sort-arrow-height` |
| `--desktop-icon-size` / `--desktop-icon-font-size` | `--desktop-icon-padding`, `--desktop-icon-cell`, `--file-browser-list-icon-spacing` / `--desktop-icon-label-pad`, `--desktop-icon-label-gap` |
| `--layout-item-gap` | `--layout-item-gap-half`, `--appearance-manager-swatch-label-gap` |
| `--layout-group-gap` | `--keyboard-equivalent-display-inset` |
| `--progress-bar-stripe-width` | `--progress-bar-stripe-period` |

JS geometry reads the variables the window inherits from its desktop root
(below), so overriding `--menu-bar-height`, `--window-zoom-margin` or
`--window-resize-inset` in `ClassicyDesktop`'s `style` moves windows too.
`--window-zoom-margin` and `--window-resize-inset` are read at each zoom and
resize gesture, so an override takes effect live; `--menu-bar-height` is read
when a window mounts and again on a theme or menu-bar placement change, so an
override made later reaches mounted windows at the next such change. Under a
package whose layout has `window.resizeOffset: "grab"`,
`--window-resize-inset` has no effect: a resize takes its offset from the
press (§8, "Layout declarations"). Desktop Clean Up does not follow any of
them: it reads the theme.

**Color helpers.** Stylesheets never hold a literal color. They use a
`--color-*` token, or a variant of one from
`src/Appearance/vocabulary/_color.scss` (`@use "@classicy/classicy/scss/color" as c;`
in host SCSS). Each helper takes the token's custom-property **name** as a
string, and a Sass percentage. It expands to `color-mix`, so the variant
follows the active theme:

| Helper | Expands to | Example (Platinum) |
|---|---|---|
| `classicy-tint($token, $pct)` | `color-mix(in srgb, var($token), white $pct)` | `classicy-tint("--color-error", 80%)` → `#ffcccc` (error title bars) |
| `classicy-shade($token, $pct)` | `color-mix(in srgb, var($token), black $pct)` | `classicy-shade("--color-error", 20%)` → `#cc0000` (FileInput error text) |
| `classicy-alpha($token, $pct)` | `color-mix(in srgb, var($token) $pct, transparent)` | `classicy-alpha("--color-black", 50%)` → black at 50% (icon drag overlays) |

A token that is not a string starting with `--` (`"color-error"`, or a Sass
color such as `red`) fails the compile (`classicy-token`), and so does a
`$pct` that is not a percentage from 0% to 100% (`0.5`, `5px`, `120%`;
`classicy-percentage`).

`node bin/classicyLiteralColorSweep.ts` prints every literal color left in
`src/**/*.scss` and exits 1 when there is one. The same check is exported as
`findClassicyLiteralColors`, and a test runs it. A literal is a hex color;
an `rgb()`/`rgba()`, `hsl()`/`hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`
or `oklch()` whose first argument is a number (spaces allowed); a `color()`
with a color space; or any CSS named color (`gray`, `red`, `silver`, …). It
skips:

- comments, including a `//` comment at the end of a line;
- these spans, blanking only the span so the rest of its line is still
  checked: a `var(--classicy-x, <fallback>)` fallback and a data URI. A
  theme variable's fallback (`var(--color-black, #000)`) is not skipped:
  `getThemeVars` always sets the variable, so the literal is dead (H-R14);
- the helpers' own definitions and the screen savers' ported art under
  `packages/appearance/platinum/src/screenSavers/` (whole files);
- the crash screen's `var(--color-black, black)`: the Sad Mac replaces the
  desktop, so it renders outside the element that carries the theme; and,
  for the same reason, Windows 98's fatal-exception screen's VGA light gray
  `#aaaaaa` on blue `#0000aa` (its four declarations);
- in `ClassicyColorPicker.scss`, only the crayon box's art (its cardboard,
  bevel, lip and lip edge) and the RGB/CMYK slider tracks, each listed by
  declaration (`EXEMPT_DECLARATIONS`);
- an Appearance Package's custom-property declarations under
  `src/Appearance/<Package>/` (not `vocabulary`), whether a private constant
  or a value for a component-interface variable: Part E's
  `--platinum-stripe-dark: #787878` and
  `--classicy-color-picker-crosshair: #ffffff`, say. Only the declaration is
  skipped: a property rule such as `color: #c00` in a package partial is
  still a hit.

**Dither vocabulary.** System 7 draws dimmed text and dimmed controls
through a 50% checker, and its menu dividers as dotted rules, on 1-bit
screens, and in plain gray on color ones (HIG p.60, p.62).
`src/Appearance/vocabulary/_dither.scss`
(`@use "@classicy/classicy/scss/dither" as d;`) holds the mixins; the theme
switches them, never the stylesheet:

| Mixin | Draws |
|---|---|
| `classicy-dither-mask` | the element through the checker (a dimmed control) |
| `classicy-dither-text($on)` | `color: var($on)`, through the checker |
| `classicy-dither-line($on)` | `background-color: var($on)`, through the checker; the element's size is the rule's (a 1 px height for a dotted rule) |

The ink `$on` is one token for every theme, because it is fixed when the
stylesheet compiles: name a theme token whose *value* is black in the 1-bit
theme and the dim gray in the color theme (a system-palette entry, such as
`--color-system-05`, that the black-and-white theme sets to black), e.g.
`@include d.classicy-dither-text("--color-system-05")`. Never
`--color-black`, which is black in every theme. `$on` is a token name,
checked like the color helpers' (`classicy-token`).

The mask is a full cover with the checker tile excluded
(`mask-composite: exclude`), the tile sized square by the theme knob
`dither.tileSize` (`--dither-tile-size` for both dimensions, §8 "Package knob
families", so art without an intrinsic size draws too). At 0 (the core
floor's value, and Platinum's) the tile draws nothing and the ink is plain,
so a color theme dims and draws rules solid, in its gray value of `$on`; a
1-bit theme sets the tile's size (2 for a 2 × 2 checker) and the ink shows
where the tile is transparent. The tile is the active package's
`ditherChecker` system art (`--classicy-art-dither-checker`), best a raster
mask as Platinum's `halftone` is (a gradient is pixel-exact at 1x but smears
at fractional zoom); with none registered the mask drops out and the ink is
plain. A package may also declare the tile itself, as a custom property on
its package root (any image value, a CSS gradient included): it serves while
no art is registered, and a registered `ditherChecker`, which
`ClassicyDesktop` publishes inline on the same root, takes its place. System
7 does both: it registers a 2 × 2 SVG tile, imported `?inline` (a mask
fetched by URL is a CORS request, as for Platinum's `halftone`; with the
title-bar stripe and drag-bar dot PNGs, also masks, it is one of the
`data:` URIs System 7's `verify:dist` allows), and declares the same checker
as a `conic-gradient` on its package root. Its 1-bit theme sets
`dither.tileSize` to 2, its color theme to 0. Platinum registers no tile.

Limits of the mask:

- It covers the whole element, so include a mixin on an element that holds
  only the ink (a label, a rule), not on one that also paints a face.
- It clips to the border box: anything painted outside it (an `outline`, a
  `box-shadow` default-button ring) is hidden.
- It replaces the element's own `mask-image`, so it is not for icons
  (`ClassicyIcon.scss` masks their shape) or any other masked element.
- The checker's phase starts at each element's own corner unless the mixin
  is given a position (`$x`, `$y`): a package that needs a fixed phase, as
  QuickDraw's patterns had, passes the origin the core publishes on the
  elements its layout's `patternOrigin` names, offset to its pattern's
  phase (§8 "Layout declarations").

**Reading a metric from JS.** Code that needs a theme size in pixels reads
the variable instead of hard-coding the number:
`readClassicyThemeVar(name, fallback?, el?)` (`ClassicyThemeMetricReader.ts`).

- **What it reads.** The computed value of `name` on `el`, else
  `#classicyDesktop`, else `<html>`. A finite value of 0 or more is returned:
  `0px` is a real value (window placement's `--menu-bar-height`).
- **Fallback.** Anything else, or no DOM, returns `fallback`. It defaults to
  `classicyDefaultThemeVarPx(name)`, the core default theme's value (Platinum's),
  computed once. That throws, after logging, for a name `getThemeVars` does
  not emit, so pass an explicit fallback for a package-only variable.
- **Cost.** Each call forces a style read. Read once per gesture, theme or
  layout pass, never per render or `mousemove`, and never from a reducer:
  reducers compute from `getThemeVars(theme, packageId)` (the draft's
  `Appearance.packageId`).
- **Readers.** `ClassicyWindow` passes its own element as `el`, so it reads
  the desktop it is in (custom properties inherit) even with several desktops
  on a page. It reads `--menu-bar-height` (once per active theme and
  menu-bar placement; also its viewport floor, `windowViewportFloor`),
  `--window-zoom-margin` (zoom) and `--window-resize-inset` (once per resize
  gesture; the `fudge` it passes to `computeClassicyWindowResize`, except
  under a package with `window.resizeOffset: "grab"`, which does not use the
  variable). Balloon help reads `--window-control-size`.
- **The desktop-icon grid** has two forms, both returning
  `ClassicyDesktopIconMetrics { size, padding, cell }`:
  - `classicyDesktopIconMetrics(theme)` is pure, from the theme. Desktop
    Clean Up uses it, inside the reducer.
  - `readClassicyDesktopIconMetrics(theme, el?)` reads the live
    `--desktop-icon-size`/`-padding`/`-cell`, each falling back to the theme.
    Finder's icon and list views use it.

  So a host's inline `--desktop-icon-*` override on the desktop moves
  Finder's icons but not desktop Clean Up. Resize the desktop grid with the
  theme's `desktop.iconSize`.

**Pixel literal gate.** No bare `Npx` is left in `src/**/*.scss` or a
workspace Appearance Package's `packages/appearance/<id>/src/**/*.scss`
(Platinum's): every size reads a core token, a named derivation or a knob.
`node bin/check-pixel-literals.ts` (chained into `pnpm lint`, and run over
those roots by `bin/check-pixel-literals.test.ts`) lists any literal as
`<file>:<line> <literal>` and exits 1. It counts a literal beside a `var()`
read on the same line, Sass declarations (`$x: 22px`) and interpolations, a
package's own `--<pkg>-*: Npx` constants, and a `var(--x, Npx)` fallback
(after its own `var(`'s comma, tracked with a parenthesis stack, so the
`1px` in `classicy-px-rect(var(--color-white), 1px, …)` is bare). It exempts
only `0px`, `calc(infinity * 1px)`, `@media`/`@container` preludes,
comments (`/* */` across lines, and `//` except the `://` of a URL),
`url(…)` payloads (nested parentheses and quotes included) and the screen
savers' ported art under `packages/appearance/platinum/src/screenSavers/`. There is no
allowlist: any literal in any file fails the gate.
A theme variable's pixel fallback is dead, since `getThemeVars` always sets
the variable, so none is left either:
`ClassicyAppearance.varCoverage.test.ts` fails on a `var(--x, Npx)`, and on a
`var(--…)` read in `src/**/*.scss` that is neither emitted by
`getThemeVars`, declared as a custom property in a stylesheet, set from
TS/TSX (a style-object key or `setProperty`), a desktop-root
`--classicy-art-*`, `--classicy-cursor-*` or `--classicy-layout-*` name, nor
a host hook. The two host hooks, `--classicy-window-menu-bar-height` and
`--hc-transition-duration`, are set by nothing in Classicy, so every read of
them must carry a fallback (`reads a host hook only with a fallback`).

**Multipliers in SCSS (the multiplier gate).** A theme variable scaled by a
bare number (`calc(var(--x) * 3)`, `var(--h) / -2`) is a proportion with no
name, so stylesheets read a named derivation (above) or a knob instead. The
pixel-literal gate's scanner also finds these sites
(`scanMultipliersInSource`, `kind: "multiplier"`, in
`bin/check-pixel-literals.ts`), in the same `.scss` files outside the screen
savers and comments. A site is a chain of terms joined by `*` and `/` that
holds something that scales and at least one unitless number. What scales is
a `var()` read; a call, parenthesized group or Sass interpolation (`#{…}`)
holding one or a Sass variable; or a bare Sass variable. The chain's numbers
are multiplied (divided after a `/`), and the chain is a site unless the
product is +1 or -1 (H-R28a): `* -1` alone is a sign flip and needs no name
(H-R7), but `var(--x) * -1 / 2` and `2 * 3 * var(--x)` are sites. A chain is
one site, reported whole at its first operator's line (`var(--r) / 3 * 2`).
A Sass variable that holds a number counts as that number, bare (`* $n`) or
interpolated (`* #{$n}`), since that is what it compiles to: a constant
(`$cp-crayon-tip: 0.31;`, `$f: math.div(1, 2);`, `$g: $f * 2;`), declared at
the top level or inside a block and read within its scope (an inner
declaration shadows an outer one, as in Sass), and a loop variable over
numbers (`@each` over a list or a map's values, `@for` over a range), which
makes a site when any pass's factor is not +1 or -1. So does an
interpolation, group or call that is plain arithmetic over numbers and those
variables (`* #{1 - $cp-crayon-tip}`, which compiles to `* 0.69`, or
`* (2)`). A `@mixin` or `@function` parameter, defaults included, is
unresolved over its body, even where a file constant has its name, since the
caller may pass a number or a theme read; so is a variable declared in the
body as arithmetic over one (`$g: $f * 2;`), and so is an earlier parameter
read in a later one's default (`$b: $a * 2`). A parameter scaling a theme
read (`calc(var(--x) * #{$f})`) or scaled by a number (`$size * 2`) is a
site, and arithmetic over one in an interpolation is one site with its chain
(`var(--x) * #{$f * 2}`); a ratio of two parameters (`$a / $b`) is not, and a
sign flip never makes a site (`$size * -1`, `$a * $b * -1`). Factors with a
unit (`$deg * 1deg`), ratios of two variables, a number scaling a number and
a variable scaling by a constant from another module (`m.$f`) are not sites.
Not seen at all (none is live): `math.div(var(--x), 2)`. The pixel scanner,
likewise, counts a unit written after an interpolation (`#{$n}px`,
`1#{$n}px`, `.#{$n}px`), unless it is in a selector, which it knows by
context: the statement holding it ends at a block's `{` before any `;` or
`}`, and is neither an at-rule nor, as Sass reads a name, a colon and
whitespace, a nested property (`.gap-#{$n}px { … }` and
`a:hover .g-#{$n}px { … }` are names, not lengths;
`@include m(#{$n}px) { … }` and `font: #{$n}px { family: x; }` still
count). It exempts only an
`@media`/`@container` prelude itself, interpolations included (`@media
#{$mq} and (min-width: 600px)`), up to its `{`, never a rule written after it
on the same line; an `@media` nested after other text on its line
(`.a { @media (…) { … } }`) is not seen as a prelude, so its lengths are
reported (a false positive; none is live). A pixel length built by string
concatenation (`$n + px`) is not seen (none is live).
Flagged although not a product (none is live): a slash that CSS reads as a
separator after a theme read, such as `font: var(--size)/1.2 …`,
`grid-row: var(--a) / 3`, `aspect-ratio: var(--w) / 2` or the alpha in
`rgb(var(--r) var(--g) var(--b) / 0.5)`. Sums and
differences of named variables need no name either (H-R7), so a size less a
border on each side is written `var(--x) - var(--window-border-size) -
var(--window-border-size)`.

`bin/multiplier-allowlist.json` holds the sites that stay, per file, as
groups of `{ count, reason }`, each reason one line saying why the sites are
geometry rather than a role. The same ratchet applies to a
file's total: a new site fails `pnpm lint` (and the vitest gate) with
`<file>:<line> <site>`, and a removed one asks for the count to be lowered
(`tighten the multiplier allowlist for …`). The count is per file, not per
group, so the reasons describe a file's kept sites but are not matched to
them site by site. The list is edited by hand, since
every group needs its reason; `node bin/check-pixel-literals.ts
--list-multipliers` prints every site. Every other multiplier is named, so
the list ends at these 56 sites over 21 files, the sites kept on purpose
(Part G), the H-R7 and H-R21 geometry, two on/off switches and the button
spacing scale:

- `ClassicyIcon.scss`, the two `desktop-icon-size × 2`: the `size` prop sets
  `--desktop-icon-size` per icon, and the root's `--desktop-icon-cell` would
  not follow it.
- `ClassicyDesktopIcon.scss`, `desktop-icon-size / 4`: the alias badge is a
  quarter of the icon, which is not the grid padding.
- `ClassicyWindow.scss`, `window-scrollbar-size / 4`: the utility window's
  local arrow size, from its local scroll-bar size.
- `_scrollbars.scss`, the three arrow forms: Platinum glyph geometry.
- Platinum's `_ScrollArea.scss`, `scrollbar-small-size / 4`: a small bar's
  arrow stripe unit, a quarter of the bar, as the normal bar's is.
- `_ControlStrip.scss`, the eight multiples of `control-strip-bevel-width`
  (`× 2`, `× 3`, `× 4`, alone or as `100% - …`): positions on the Control
  Strip art's bevel-pixel grid inside `classicy-px-rect` (H-R7), not theme
  proportions.
- System 7's `_pixel.scss`, the one `box-pixel × n` in its `px()`
  helper: the pressed close and zoom boxes' starburst, the windoid close
  box's cross, the menu bar's screen corners, the menu checkmark, the
  menu and pop-up triangles, the push buttons' rounded corners and
  default ring, and the controls' art (the checkbox's X, the radio
  button's circle and dot, the little arrows, the slider, the outline
  triangle, the dotted group box and separator), one-pixel rectangles on
  the art's pixel grid inside `classicy-px-rect` (H-R7), as the Control
  Strip's.
- Platinum's `_MenuBar.scss`, the two `window-border-size × n` in its
  `corner-layers()` helper: the screen's rounded corners over the menu
  bar's ends, Mac OS 8.5's pixels, one-pixel runs placed and sized on the
  border's grid inside `classicy-px-rect` (H-R7), as System 7's corners.
- Platinum's `_Tabs.scss`, the two `window-border-size × n`, one in its
  `px()` helper and one in `from-end()` (the same length from the far
  edge): the tab and its pane drawn pixel for pixel from Mac OS 8.5's
  Appearance control panel, the rounded corners, the sides' steps (a column
  out every three rows), the bevel inside them and the rows that lap the
  pane one-pixel runs on the border's grid (H-R7), as the menu bar's screen
  corners.
- Platinum's `_ProgressBar.scss`, the one `progress-bar-pixel × n` in its
  `px()` helper: the determinate bar drawn pixel for pixel from Mac OS
  8.5's startup screen (the 8.5 audit's F12), the end line and the
  track's two shadow columns after the fill and the end's shading
  columns, one-pixel columns on the bar's grid (H-R7), as the slider's.
- Windows 98's `_pixel.scss`, the one `pixel-unit × n` in its `px()`
  helper: the title-bar buttons' marks, the scroll arrows, the check, the
  radio ring and dot, the pop-up and menu arrows and the slider's thumb,
  one-pixel rectangles on the art's grid (H-R7), as System 7's.
- Windows 98's two switches, each a knob of 0 or 1 times ten thousand
  pixels: `_Desktop.scss`'s label shadow (`desktopLabel.shadow`; at 0 the
  shadow is sent out of the desktop) and `_ScrollBar.scss`'s solid track
  (`scrollBar.solidTrack`; the inset fill's spread, nothing at 0 and the
  whole track at 1). On/off switches, not theme proportions (H-R7).
- Platinum's `_Slider.scss`, the one `slider-pixel × n` in its `px()`
  helper: the slider drawn pixel for pixel from HIGOS8 Figures 2-18 and
  2-19 at rest (the channel and its caps, the indicator, the knob, the
  ghost, the tick marks and the ticks' half-width shift), pressed being the
  at-rest art a ramp step down (Fig. 2-17 less its doubled row), one-pixel rectangles on the
  art's grid inside `classicy-px-rect` (H-R7), as System 7's; and the one
  `/ 2` in its `half()` helper: the thumb's centering across the channel
  (Chromium places a vertical thumb's box from the channel's edge and the
  quarter turn swings it about its center, so its margin is the knobs' sum
  or difference halved; Firefox centers the box, so its translation is half
  the box's overhang of the channel), geometry, not a role (H-R21).
- Platinum's `_marks.scss`, the `menu-mark-pixel × n` and the
  `checkbox-pixel × n` in its `px()` helper: Charcoal 12's menu check and
  diamond from Mac OS 8.1, and the checkbox's check, mixed dash and X from
  HIGOS8 Figure 2-8 (story 0225-ci7), one-pixel rectangles on each
  art's grid inside
  `classicy-px-rect` (H-R7), as System 7's.
- `HyperCard.scss`, the twelve `hyper-card-handle-size / -2`: a selection
  handle is pulled half its own size over the corner or edge it marks
  (H-R7); and the four `50% - hyper-card-handle-size / 2`: a side handle
  centered on its edge (H-R21).
- `ClassicySlider.scss`, the four `#{$thumb-w} / 2` and `#{$thumb-h} / 2`:
  the tick rail, tick labels and ghost thumb are inset by half the thumb's
  own size, so a value lands under the thumb's center (H-R21); and
  `($track-h - $thumb-h) / 2`, the thumb's margin-top, which centers the
  thumb on the track's center line (H-R21).
- `ClassicyColorPicker.scss`, the crayon rows' overlap
  `-1 * (100% / var(--cp-crayon-cols)) * var(--cp-crayon-aspect) *
  #{1 - $cp-crayon-tip}`: each row slides up by all but a crayon's tip, the
  top 31% of the 36 × 96 crayon drawing. It scales the component's own
  variables, not a theme metric (crayon-art geometry, H-R7). The scanner
  sees it since H 7.1 reads the file's number constants.
- `ClassicyButton.scss`, the three `* #{$mult}` in the spacing loop: the
  `Sm`/`Md`/`Lg`/`Xl` padding and margin classes scale `--control-padding`
  and `--window-padding-size` by the Sass map `$classicy-button-spacing`
  (0.5, 1, 1.5, 2). The scale is named in Sass, and it still follows the
  Metrics tab, since it multiplies the live metrics (H 6.2a). The scanner
  sees it since the final review's fixes read loop variables (H-R29a).

H 6.2b's 24 pending sites: 23 were named and one, `ClassicySlider.scss:6`,
is kept (the thumb-on-track centering above). The 23 became 14 new
derivations (in the table above, from `--window-utility-control-box-size`
on); the PopUpMenu's Large size reads `--ui-font-size-xlarge`, the role 6.2a
named; and the keyboard-equivalent box's line height, the field less its
border above and below, is the difference `var(--edit-field-height) -
var(--window-border-size) - var(--window-border-size)`.

**Multipliers of editable metrics stay derivations (H-R25).** A multiplier
of a metric a user can edit (the Metrics tab's 20 targets, the Fonts tab's UI
size, the desktop icon sizes) is named as a derivation of that metric, never
a fixed knob, even when only one component reads it: a knob would stop
following the metric, and the Metrics tab would silently stop rescaling that
part. A knob may replace only a multiple of a value no user edits (a package
constant, a knob family). `ClassicyThemeDerivations.metricScaling.test.ts`
edits each metric through its action (`ClassicyDesktopChangeMetric`,
`ClassicyDesktopChangeFontSize`, `ClassicyDesktopChangeAppearanceOption`) and
checks that every variable H 6.2 named follows it, as its `calc()` did. It
also sweeps every whole-pixel value of each metric a name reads (the Metrics
tab's 0 or 1 to 512; 1 to 512 for the font and icon sizes) and checks the
emitted value against the `calc()` it replaced; at whole-pixel inputs H
6.2b's names lose nothing to the three-decimal rounding. Metrics can be
fractional (`isValidThemeMetric` has no integer check, and the theme schema
takes any number), and at fractional inputs a rounded name may differ from
the old `calc()` by at most 0.0005 px, G's three-decimal policy. A third
sweep holds each name still while every metric it does not list runs
through its whole range, so a derivation that secretly read another metric
(the tick length as `padding × 0.75 × border`, say) fails.

There are no `--hig-*` variables (removed 2026-10-27, no aliases).
