# System 7 evidence

This file records where each value the System 7 Appearance Package draws
came from. It is for anyone who changes the package's look, or who wants to
check it against System 7.5. Each value has one row, and a test fails when a
row and the package disagree.

A row gives the value, how it was established, the theme value or stylesheet
text that holds it, and its source.

The Theme column says which of the package's two themes a row covers:

- **System 7 Color** is the `system7-color` theme: 256 colors, with the
  Color control panel's Standard window color and Black & White highlight.
  Those are 7.5's defaults.
- **System 7** is the 1-bit `system7` theme.
- **both** means the two of them.

The Status column says how a value was established:

| Status | Meaning | Rows |
| --- | --- | ---: |
| Measured | read from the pixels of a System 7.5 framebuffer capture, or for the two Control Strip rows a 7.5.5 one (in the archive tag, below) | 38 |
| Read | decoded from a System 7.5 resource (`wctb`, `cctb`, `ppat`) | 2 |
| Documented | from the System 7 Human Interface Guidelines, not measured | 0 |
| Adapted | a deliberate departure for the web | 2 |

## Sources

The Source column names where a value came from. These are its sources, with
the short names the rows use for them:

- **Captures.** System 7.5 is the package's reference release. Its captures
  are Infinite Mac's own framebuffer, read from `emulator_screen` messages:
  640 x 480 at 1x, with no browser scaling or color management.
  `bin/capture-references.mjs` makes them, and they are committed in
  [`resources/screenshots/`](resources/screenshots/), under `7.5/`.
  [The capture index](../../../docs/system7-reference-screenshots.md) lists
  each file, the region of each element, and how to make them again. A row
  cites a capture by its file name. A name like `*-menu-pulldown-edit.png`
  means both the `color-` and the `bw-` file.
- **The 7.5.5 captures.** A System 7.5.5 set was made for what 7.5 cannot
  show, since the 7.5 disk's Quadra 650 has no Control Strip. Every file in
  it has `755` in its name. The set is no longer in the tree: it is kept in
  the git tag `archive/system7-7.5.5-screenshots`, so a file named `755`
  below is in that tag. Restore the set with
  `git checkout archive/system7-7.5.5-screenshots -- packages/appearance/system7/resources/screenshots/7.5.5`.
- **MWD n and CIC "…".** Each names an open question that a capture
  settled. The questions came from comparing the package with Apple's
  guidelines: the MWD ones are numbered, and cover menus, windows and
  dialogs; the CIC ones are quoted, and cover controls, icons and color.
  [What the captures settle](../../../docs/system7-reference-screenshots.md#what-the-captures-settle)
  gives each answer.
- **Resources.** The System file's window and control color tables, `wctb`
  0 and `cctb` 0, with the desktop pattern and the Control Strip control
  panel's pictures. `bin/export-assets.mjs` and `bin/export-pixel-art.mjs`
  decode them.
  [The asset inventory](../../../docs/system7-asset-inventory.md) describes
  them under "Window colors" and "Desktop pattern and Control Strip".
- **HIG.** The _Macintosh Human Interface Guidelines_ (1992), cited by
  printed page.

## Checked values

The Pinned column is what the test reads. `src/System7Evidence.test.ts`
checks every pin on every test run. A pin takes one of two forms:

- `<theme>:<path>=<value>` must equal the value at that path in the theme's
  preset in `system7.json`. Colors are compared as hex.
- `scss:<file>:<text>` must appear in `src/styles/components/<file>`. A
  `$name` or `--name` that the text defines must also be used there.

A row pins each theme its Theme column names, and only those. A "both" row
pins at least one value of each theme, unless it is pinned by stylesheet
text alone.

A row whose value moves fails the test until this file moves with it.

## Windows

The title bar and its bevel, the window's tinge, and the close and zoom
boxes at rest and pressed. Also the inactive window and the floating window.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Title bar | System 7 Color | 19 px tall, `#EEEEEE` face, six `#777777` stripes on every other row | Measured | `system7-color:measurements.window.titleBarHeight=19`<br>`system7-color:color.theme.0=#EEEEEE`<br>`system7-color:color.system.5=#777777` | 7.5 `color-finder-window-fits-active.png`; MWD 4 |
| Title bar bevel | System 7 Color | `#CCCCFF` light on the top and left inside edges, `#9999CC` shade on the bottom and right | Measured | `system7-color:color.window.borderOutset=#CCCCFF`<br>`system7-color:color.window.borderInset=#9999CC`<br>`system7-color:color.theme.1=#CCCCFF`<br>`system7-color:color.theme.2=#9999CC` | 7.5 `color-finder-window-fits-active.png`; MWD 4 |
| Window tinge | System 7 Color | the light and dark tinges, `#CCCCFF` and `#333366`, the ends of the lavender ramp (`#CCCCFF`, `#9999CC`, `#666699`, `#333366`) every window and control part draws from | Read | `system7-color:color.theme.1=#CCCCFF`<br>`system7-color:color.theme.6=#333366`<br>`system7-color:color.theme.3=#666699` | System file `wctb` 0 parts 11 and 12, `cctb` 0 parts 13 and 14; the steps between from the 256-color captures |
| Close and zoom boxes | System 7 Color | 11 px; a `#333366` ring with a `#CCCCFF` bevel around an `#AAAAAA` center | Measured | `system7-color:measurements.window.controlSize=11`<br>`system7-color:measurements.box.bevel=1`<br>`system7-color:color.system.3=#AAAAAA` | 7.5 `color-finder-window-fits-active.png` |
| Close and zoom boxes | System 7 | 11 px, black on white, no bevel | Measured | `system7:measurements.window.controlSize=11`<br>`system7:measurements.box.bevel=0` | 7.5 `bw-finder-window-fits-active.png` |
| Pressed close and zoom boxes | both | a starburst inside the box: four three-pixel rays and four two-pixel diagonals around an empty center; the fill turns `#9999CC` in color and stays white in 1-bit | Measured | `scss:_Window.scss:$starburst: (5 1 1 3) (5 7 1 3) (1 5 3 1) (7 5 3 1) (2 2) (3 3) (8 2) (7 3) (2 8) (3 7) (8 8) (7 7);`<br>`system7-color:color.window.borderInset=#9999CC`<br>`system7:color.window.borderInset=#FFFFFF` | 7.5 `color-scrapbook-closebox-pressed.png`, `bw-closebox-pressed.png`; MWD 2 |
| Inactive window | System 7 Color | `#555555` frame, white title bar with no stripes or boxes, `#888888` title | Measured | `system7-color:color.system.6=#555555`<br>`system7-color:color.system.4=#888888` | 7.5 `color-finder-window-fits-iconview-over-inactive.png`; MWD 1 |
| Inactive window | System 7 | black frame, white title bar with no stripes or boxes, black title (not dithered) | Measured | `system7:color.system.6=#000000`<br>`system7:color.system.4=#000000` | 7.5 `bw-finder-window-fits-iconview-over-inactive.png`; MWD 1 |
| Utility (floating) window | System 7 Color | a 13-row title bar of single `#333333` dots on `#EEEEEE`, one in every 3 x 3 (rows 4, 7 and 10 counting the frame line as 0); a 9 x 9 close box | Measured | `system7-color:measurements.window.utilityTitleBarHeight=13`<br>`system7-color:measurements.utilityTitleBar.textureWidth=3`<br>`system7-color:measurements.utilityTitleBar.textureHeight=3`<br>`system7-color:color.theme.4=#333333` | 7.5 `color-floating-appleguide.png`; MWD 6 |

## Menus and the menu bar

The menu bar, the screen's rounded corners, a menu's frame, shadow, items
and highlight, and the pop-up menu.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Menu bar | both | 20 px tall at the default control size (11 plus 9 of borders), its last row a black line | Measured | `system7-color:measurements.window.controlSize=11`<br>`system7-color:measurements.menuBar.bandBorders=9`<br>`system7:measurements.menuBar.bandBorders=9`<br>`system7:measurements.window.controlSize=11` | 7.5 `*-desktop-menubar-icons.png`; HIG pp.52-55 |
| Screen corners | both | rounded, black runs of 5, 3, 2, 1 and 1 px on the top five rows (and the bottom five) | Measured | `scss:_MenuBar.scss:$screen-corner: (0 0 5 1) (0 1 3 1) (0 2 2 1) (0 3 1 2);`<br>`scss:_Desktop.scss:$screen-corner-bottom: (0 0 5 1) (0 1 3 1) (0 2 2 1) (0 3 1 2);` | 7.5 `*-desktop-menubar-icons.png` (top) and every 7.5 color frame (bottom); MWD 11 |
| Menu frame and shadow | both | 1 px black frame on white; a 1 px black shadow on the right and bottom starting 3 px from the frame's outer corner, pull-downs and submenus alike | Measured | `system7-color:measurements.menuFrame.shadowStart=2`<br>`system7:measurements.menuFrame.shadowStart=2` | 7.5 `*-menu-pulldown-edit.png`, `*-menu-hierarchical-controlpanels.png`; MWD 8 |
| Menu items | both | 16 px rows | Measured | `system7-color:measurements.menuItem.height=16`<br>`system7:measurements.menuItem.height=16` | 7.5 `*-menu-pulldown-file.png`; HIG pp.56-82 |
| Dimmed items and dividers | System 7 Color | solid `#888888`, not dithered | Measured | `system7-color:color.theme.5=#888888`<br>`system7-color:measurements.dither.tileSize=0` | 7.5 `color-menu-pulldown-edit.png`; MWD 4 |
| Dimmed items and dividers | System 7 | black through the 50% checker | Measured | `system7:color.theme.5=#000000`<br>`system7:measurements.dither.tileSize=2` | 7.5 `bw-menu-pulldown-edit.png` |
| Highlight | both | black, white text: the 7.5 default Highlight color, Black & White | Measured | `system7-color:color.highlight=#000000`<br>`system7:color.highlight=#000000` | 7.5 `*-menu-pulldown-edit-highlight.png`, `color-controlpanel-color-standard.png`; CIC "highlight color" |
| Pop-up menu | both | 18 px tall; a solid 11 x 6 triangle 5 px inside the right border and 5 px below the top | Measured | `system7-color:measurements.popUpMenu.height=18`<br>`system7-color:measurements.popUpMenu.arrowInset=5`<br>`system7-color:measurements.popUpMenu.arrowTop=5`<br>`system7:measurements.popUpMenu.height=18`<br>`system7:measurements.popUpMenu.arrowInset=5`<br>`system7:measurements.popUpMenu.arrowTop=5` | 7.5 `*-controlpanel-views.png`; HIG pp.82-91 |

## Scroll bars

The bar with its track, arrows and scroll box, and the scroll box while it
is dragged.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Bar and scroll box | both | 16 px across with its outline; the box a fixed 16 px long | Measured | `system7-color:measurements.window.scrollbarSize=16`<br>`system7-color:measurements.scrollBar.boxLength=16`<br>`system7:measurements.scrollBar.boxLength=16`<br>`system7:measurements.window.scrollbarSize=16` | 7.5 `*-finder-list-scrollable-active.png` |
| Track | System 7 Color | a 25% pattern, one `#777777` dot in four on each row, each row's two over, on `#DDDDDD` | Measured | `system7-color:color.system.0=#DDDDDD`<br>`system7-color:color.system.5=#777777` | 7.5 `color-finder-list-scrollable-active.png`; MWD 4 |
| Track | System 7 | the same 25% pattern, black on white (not 50%) | Measured | `system7:color.system.0=#FFFFFF`<br>`system7:color.system.5=#000000` | 7.5 `bw-finder-list-scrollable-active.png`; CIC "B&W scroll bar" |
| Arrows | System 7 Color | in a 14 x 14 box: `#DDDDDD` face, white light, `#777777` shadow; the arrow `#9999CC` outlined in `#333366`; pressed, filled black | Measured | `scss:_ScrollBar.scss:--system7-arrow-fill: var(--color-theme-03);`<br>`scss:_ScrollBar.scss:--system7-arrow-ink: var(--color-theme-07);`<br>`system7-color:measurements.scrollBar.bevel=1` | 7.5 `color-finder-list-scrollable-active.png`, `color-scrollarrow-up-pressed.png` |
| Scroll box | System 7 Color | `#AAAAAA`, a `#CCCCFF`/`#333366` bevel, a `#555555` leading edge and a 6-px grip of ridges | Measured | `system7-color:color.system.3=#AAAAAA`<br>`system7-color:measurements.scrollBar.grip=6`<br>`system7-color:color.system.6=#555555` | 7.5 `color-finder-list-scrollable-active.png`; MWD 5 |
| Scroll box | System 7 | white in a black frame, no ridges | Measured | `system7:measurements.scrollBar.grip=0`<br>`system7:color.system.3=#FFFFFF` | 7.5 `bw-finder-list-scrollable-active.png`; MWD 5 |
| Scroll box drag | both | a dotted outline follows the pointer up to 24 px past the bar, and snaps back over the box at 25 | Measured | `system7-color:measurements.scrollBar.snapBack=24`<br>`system7:measurements.scrollBar.snapBack=24` | 7.5 `*-scrollbox-drag-24-{above,below}.png`, `*-scrollbox-drag-25-{above,below}.png` |

## Dialogs and alerts

The modal dialog's frame, the alert's layout, the progress bar and the
Standard File list.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Modal frame | System 7 Color | from the outside: 1 px black, a raised `#CCCCFF`/`#666699` ring, a `#BBBBBB` band, a sunken ring, 1 px black | Measured | `system7-color:measurements.dialogFrame.bevel=1`<br>`system7-color:measurements.dialogFrame.band=1`<br>`system7-color:measurements.dialogFrame.line=1`<br>`system7-color:color.system.1=#BBBBBB`<br>`system7-color:color.theme.3=#666699` | 7.5 `color-alert-caution-savechanges.png`; `wctb` 0 part 9 |
| Modal frame | System 7 | 1, 2 and 2 px of black, white and black | Measured | `system7:measurements.dialogFrame.bevel=0`<br>`system7:measurements.dialogFrame.band=2`<br>`system7:measurements.dialogFrame.line=2` | 7.5 `bw-alert-caution-savechanges.png`; HIG p.190 |
| Alert layout | both | from the inside of the inner black line: the 32 x 32 icon 13 rows down and 23 columns in; the message's first ink 22 columns past the icon (`textGap` 21 and ChicagoFLF's 1 px side bearing), its capitals 3 rows below the icon's top; the default button 13 px from the right and bottom, 13 px between buttons; a third button (Don't Save) at column 73 | Measured | `system7-color:measurements.alertLayout.iconTop=13`<br>`system7-color:measurements.alertLayout.iconInset=23`<br>`system7-color:measurements.alertLayout.textTop=12`<br>`system7-color:measurements.alertLayout.textGap=21`<br>`system7-color:measurements.alertLayout.edge=13`<br>`system7-color:measurements.alertLayout.otherButtonInset=73`<br>`system7:measurements.alertLayout.iconTop=13`<br>`system7:measurements.alertLayout.iconInset=23`<br>`system7:measurements.alertLayout.edge=13`<br>`system7:measurements.alertLayout.textTop=12`<br>`system7:measurements.alertLayout.textGap=21`<br>`system7:measurements.alertLayout.otherButtonInset=73` | 7.5 `*-alert-caution-savechanges.png` (identical at both depths, and to 7.5.5's, in the `archive/system7-7.5.5-screenshots` tag); HIG p.196, figure 6-21 (A = 13, B = 23) |
| Progress bar | System 7 Color | 11 px in a 1 px black frame; a `#CCCCFF` track and a `#444444` fill (drawn half `#333333`, half `#555555`) | Measured | `system7-color:color.theme.1=#CCCCFF`<br>`system7-color:color.theme.4=#333333`<br>`system7-color:color.system.6=#555555` | 7.5 `color-dialog-movablemodal-copy-progress.png` |
| Standard File list | both | 218 x 128, 18 px rows; buttons 80 px wide | Measured | `system7-color:measurements.fileDialog.listWidth=218`<br>`system7-color:measurements.fileDialog.listHeight=128`<br>`system7-color:measurements.fileDialog.listRowHeight=18`<br>`system7-color:measurements.fileDialog.buttonWidth=80`<br>`system7:measurements.fileDialog.listWidth=218`<br>`system7:measurements.fileDialog.listHeight=128`<br>`system7:measurements.fileDialog.listRowHeight=18`<br>`system7:measurements.fileDialog.buttonWidth=80` | 7.5 `*-dialog-standardfile-open.png` (7.5.5's box the same, but for the pop-up's width; in the `archive/system7-7.5.5-screenshots` tag) |

## Controls

Check boxes and radio buttons, the text field, the list box and the
disclosure triangle.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Check box and radio button | both | 12 px; pressed, a 2 px outline | Measured | `system7-color:measurements.checkBox.size=12`<br>`system7-color:measurements.radioButton.size=12`<br>`system7:measurements.checkBox.size=12`<br>`system7:measurements.radioButton.size=12` | 7.5 `*-checkbox-pressed.png`, `*-radio-pressed.png`; CIC "checkbox and radio pressed state" |
| Text field | both | a 1 px black frame, the text 3 px in | Measured | `system7-color:measurements.textField.inset=3`<br>`system7:measurements.textField.inset=3` | 7.5 `*-textfield-caret.png` |
| List box | both | 16 px rows; the selected row inverted | Measured | `system7-color:measurements.listBox.rowHeight=16`<br>`system7:measurements.listBox.rowHeight=16` | 7.5 `*-controlpanel-sound-slider.png` |
| Disclosure triangle | System 7 Color | an 11 px square; a 1 px black outline around a checker of `#9999FF` and white (not the tinge's `#9999CC`) | Measured | `system7-color:measurements.outlineTriangle.size=11`<br>`system7-color:color.families.outlineTriangle.checker=#9999FF` | 7.5 `color-disclosure-expanded.png` |
| Disclosure triangle | System 7 | a hollow outline, closed and open | Measured | `system7:color.families.outlineTriangle.checker=#FFFFFF` | 7.5 `bw-disclosure-expanded.png`; CIC "outline-triangle fill in B&W" |

## Desktop, icons and the Control Strip

The desktop pattern, icon labels, an opened icon, and the Control Strip's
cells.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Desktop pattern | System 7 Color | System `ppat` 16, a 1 px checker of `#666666` and `#AAAAAA`, dark where x + y is even | Read | `system7-color:desktop.backgroundImage=desktop-gray.png`<br>`system7-color:desktop.backgroundColor=#AAAAAA` | the System file's `ppat` 16; 7.5 `color-desktop-menubar-icons.png`; MWD 4 |
| Desktop pattern | System 7 | a 50% checker, black and white | Measured | `system7:desktop.backgroundImage=desktop-gray-bw.png`<br>`system7:desktop.backgroundColor=#FFFFFF` | 7.5 `bw-desktop-menubar-icons.png`; CIC "default 1-bit desktop pattern" |
| Icon label | both | Geneva 9 on a white box 12 rows tall, 2 px wider than the name each side | Measured | `system7-color:measurements.iconLabel.height=12`<br>`system7-color:measurements.iconLabel.pad=2`<br>`system7-color:desktop.iconFontSize=9`<br>`system7:measurements.iconLabel.height=12`<br>`system7:measurements.iconLabel.pad=2`<br>`system7:desktop.iconFontSize=9` | 7.5 `*-desktop-menubar-icons.png` |
| Opened icon | System 7 Color | the icon's outline filled with the 25% pattern on `#CCCCFF` (white in 1-bit) | Measured | `system7-color:color.theme.1=#CCCCFF` | 7.5 `color-finder-list-scrollable-active.png` (Macintosh HD's desktop icon, its window open; 7.5.5's the same, pixel for pixel, in the `archive/system7-7.5.5-screenshots` tag) |
| Control Strip cell | System 7 Color | `#CCCCCC` face, a white highlight one pixel in on the top and left, `#AAAAAA` then `#888888` on the bottom and right | Measured | `system7-color:color.families.controlStrip.face=#CCCCCC`<br>`system7-color:color.families.controlStrip.shadow=#AAAAAA`<br>`system7-color:color.system.4=#888888` | the control panel's `PICT` -4044; 7.5.5 `color-755-controlstrip.png`, in the tag `archive/system7-7.5.5-screenshots` (the 7.5 disk's Quadra 650 has no Control Strip) |
| Held Control Strip cell | System 7 Color | two pixels of `#444444` on the top and left, two of the face on the bottom and right, a `#888888` fill | Measured | `system7-color:color.families.controlStrip.darkEdge=#444444`<br>`system7-color:color.families.controlStrip.pressedFace=#888888` | 7.5.5 `color-755-controlstrip-module-pressed.png`, in the tag `archive/system7-7.5.5-screenshots` (no Control Strip on 7.5) |

## Adapted

Two values depart from System 7.5 on purpose, for the web.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| System font | both | ChicagoFLF, a free recreation of Chicago, at 12 px in place of Apple's bitmap Chicago 12, which is not redistributable | Adapted | `system7-color:typography.uiSize=12`<br>`system7-color:typography.ui="ChicagoFLF", "Geneva", sans-serif`<br>`system7:typography.uiSize=12`<br>`system7:typography.ui="ChicagoFLF", "Geneva", sans-serif` | `src/assets/fonts/README.md` |
| Icon label text | both | the vector Geneva set 2 rows down in the label box, so its capitals sit 3 rows in, where the bitmap face's do | Adapted | `system7-color:measurements.iconLabel.textTop=2`<br>`system7:measurements.iconLabel.textTop=2` | 7.5 `*-desktop-menubar-icons.png` |

## Differences from clio.css

[clio.css](https://github.com/surfine/clio.css) measured System 7.5.3 in
Infinite Mac independently. Its
[EVIDENCE.md](https://github.com/surfine/clio.css/blob/d647edb7bd01b9db8539fe616fb9188d2bb5d14f/EVIDENCE.md),
linked at the commit compared, agrees with every value above that both files
measured. Three things read differently in the two files, and none of them is
a disagreement between measurements.

**The held Control Strip cell.** The row above gives `#444444` for the cell's
top and left edge, measured in 7.5.5
(`color-755-controlstrip-module-pressed.png`, in the tag
`archive/system7-7.5.5-screenshots`). clio.css gives `#555` and marks it
Inferred: it took the color from Mac OS 9's held module and did not capture
the cell in 7.5.3.

**The Standard File boxes.** The two files measured different applications'
dialogs, and an application lays out its own Standard File box. The rows
above are SimpleText's: its Open box is 355 wide and its Save box 358 x 252
with a list 146 tall. clio.css measured Stickies' Import Text box (360 x 182)
and Export Text box (360 x 227, a list 92 tall and a Save As Stationery check
box). The sizes are not comparable.

**Where positions count from.** clio.css gives its positions in content
coordinates. The Standard File knobs here count from the inside of the
dialog's inner line, which puts each of ours 3 px further down and, where
the two boxes are laid out alike, 3 px further right.
