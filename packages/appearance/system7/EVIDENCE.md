# System 7 evidence

One row per value the System 7 Appearance Package draws: what the value is,
where it came from, and the theme value or stylesheet constant that holds it.
"System 7 Color" is the `system7-color` theme (256 colors, the Color control
panel's Standard window color and Black & White highlight, 7.5's defaults);
"System 7" is the 1-bit `system7` theme.

| Status | Meaning | Rows |
| --- | --- | ---: |
| Measured | read from the pixels of a System 7.5 or 7.5.5 framebuffer capture | 37 |
| Read | decoded from a System 7.5 resource (`wctb`, `cctb`, `ppat`) | 2 |
| Documented | from the System 7 Human Interface Guidelines, not measured | 1 |
| Adapted | a deliberate departure for the web | 2 |

## Sources

- **Captures:** Infinite Mac's own framebuffer (`emulator_screen` messages),
  640 x 480 at 1x, no browser scaling or color management. The 7.5 set
  (Quadra 650, made by hand) and the 7.5.5 set (made by
  `bin/capture-references.mjs`, every file with `755` in its name) are
  indexed, with the region of each element and how to make them again, in
  [docs/system7-reference-screenshots.md](../../../docs/system7-reference-screenshots.md).
  The images are not committed. A name like `*-menu-pulldown-edit.png` means
  both the `color-` and the `bw-` file; **MWD n** and **CIC "…"** name the
  open question a capture settled ("What the captures settle" in that file).
- **Resources:** the System file's window and control color tables (`wctb`
  0, `cctb` 0), the desktop pattern and the Control Strip control panel's
  pictures, decoded by `bin/export-assets.mjs` and `bin/export-pixel-art.mjs`
  ([docs/system7-asset-inventory.md](../../../docs/system7-asset-inventory.md),
  "Window colors" and "Desktop pattern and Control Strip").
- **HIG:** _Macintosh Human Interface Guidelines_ (1992), cited by printed
  page.

## Independent capture

[clio.css](https://github.com/surfine/clio.css) measured System 7.5.3 in
Infinite Mac on its own and keeps one row per value in its
[EVIDENCE.md](https://github.com/surfine/clio.css/blob/d647edb7bd01b9db8539fe616fb9188d2bb5d14f/EVIDENCE.md)
(linked at the commit read for this table). The clio.css column names the
row there (its Component, then the start of its Value) that gives the same
value. Its author checked System 7 Color in this repository's Storybook at
`d2d6e91` (3.7, 2026-11-23) against those numbers and found it matched pixel
for pixel. The theme colors in this table have not changed since; the
stylesheets have (4.0: raised UI sizes, menu and pop-up refinements), so
that check covers the colors here and not every later stylesheet line. The
two captures are of different releases (7.5.3 there; 7.5 and 7.5.5 here),
so a row where they agree is confirmed across three releases.

One row does not agree: the held Control Strip cell (marked **differs**).

## Checked values

The Pinned column is checked by `src/System7Evidence.test.ts` on every test
run: `<theme>:<path>=<value>` must equal `system7.json`'s preset at that
path (colors compared as hex), and `scss:<file>:<text>` must appear in
`src/styles/components/<file>`. A row whose value moves fails the test until
this file moves with it.

## Windows

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| Title bar | System 7 Color | 19 px tall, `#EEEEEE` face, six `#777777` stripes on every other row | Measured | `system7-color:measurements.window.titleBarHeight=19`<br>`system7-color:color.theme.0=#EEEEEE`<br>`system7-color:color.system.5=#777777` | 7.5 `color-finder-window-fits-active.png`; MWD 4 | Window: "Title bar: System 6's rows on #eee with six #777 stripes" |
| Title bar bevel | System 7 Color | `#CCCCFF` light on the top and left inside edges, `#9999CC` shade on the bottom and right | Measured | `system7-color:color.window.borderOutset=#CCCCFF`<br>`system7-color:color.window.borderInset=#9999CC`<br>`system7-color:color.theme.1=#CCCCFF`<br>`system7-color:color.theme.2=#9999CC` | 7.5 `color-finder-window-fits-active.png`; MWD 4 | Window: "Title bar … #ccf light … #99c shade" |
| Window tinge | System 7 Color | the light and dark tinges, `#CCCCFF` and `#333366`, the ends of the lavender ramp (`#CCCCFF`, `#9999CC`, `#666699`, `#333366`) every window and control part draws from | Read | `system7-color:color.theme.1=#CCCCFF`<br>`system7-color:color.theme.6=#333366`<br>`system7-color:color.theme.3=#666699` | System file `wctb` 0 parts 11 and 12, `cctb` 0 parts 13 and 14; the steps between from the 256-color captures | Window: "Close and zoom boxes: … #336/#ccf" |
| Close and zoom boxes | System 7 Color | 11 px; a `#333366` ring with a `#CCCCFF` bevel around an `#AAAAAA` center | Measured | `system7-color:measurements.window.controlSize=11`<br>`system7-color:measurements.box.bevel=1`<br>`system7-color:color.system.3=#AAAAAA` | 7.5 `color-finder-window-fits-active.png` | Window: "Close and zoom boxes: 11px, sunk #336/#ccf outer ring, raised #ccf/#336 inner ring, #aaa centre" |
| Close and zoom boxes | System 7 | 11 px, black on white, no bevel | Measured | `system7:measurements.window.controlSize=11`<br>`system7:measurements.box.bevel=0` | 7.5 `bw-finder-window-fits-active.png` | — |
| Pressed close and zoom boxes | both | a starburst inside the box: four three-pixel rays and four two-pixel diagonals around an empty center; in color the fill turns `#9999CC` | Measured | `scss:_Window.scss:$starburst: (5 1 1 3) (5 7 1 3) (1 5 3 1) (7 5 3 1) (2 2) (3 3) (8 2) (7 3) (2 8) (3 7) (8 8) (7 7);`<br>`system7-color:color.window.borderInset=#9999CC` | 7.5 `color-scrapbook-closebox-pressed.png`, `bw-closebox-pressed.png`; MWD 2 | Window: "Close and zoom boxes: … held: black square, #99c face and the starburst" |
| Inactive window | System 7 Color | `#555555` frame, white title bar with no stripes or boxes, `#888888` title | Measured | `system7-color:color.system.6=#555555`<br>`system7-color:color.system.4=#888888` | 7.5 `color-finder-window-fits-iconview-over-inactive.png`; MWD 1 | Window: "Background window: #555 frame, plain white title bar, #888 title" |
| Inactive window | System 7 | black frame, white title bar with no stripes or boxes, black title (not dithered) | Measured | `system7:color.system.6=#000000`<br>`system7:color.system.4=#000000` | 7.5 `bw-finder-window-fits-iconview-over-inactive.png`; MWD 1 | — |
| Utility (floating) window | System 7 Color | a 13-row title bar of single `#333333` dots on `#EEEEEE`, one in every 3 x 3 (rows 4, 7 and 10 counting the frame line as 0); a 9 x 9 close box | Measured | `system7-color:measurements.window.utilityTitleBarHeight=13`<br>`system7-color:measurements.utilityTitleBar.textureWidth=3`<br>`system7-color:measurements.utilityTitleBar.textureHeight=3`<br>`system7-color:color.theme.4=#333333` | 7.5 `color-floating-appleguide.png`; MWD 6 | Window: "Utility windows are the document window's parts at a 13px title bar" (Inferred there) |

## Menus and the menu bar

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| Menu bar | both | 20 px tall at the default control size (11 plus 9 of borders), its last row a black line | Measured | `system7-color:measurements.window.controlSize=11`<br>`system7-color:measurements.menuBar.bandBorders=9`<br>`system7:measurements.menuBar.bandBorders=9` | 7.5 `*-desktop-menubar-icons.png`; HIG pp.52-55 | Type and tokens: "Japanese … draws at the Roman geometry: menu bar 20px" |
| Screen corners | both | rounded, black runs of 5, 3, 2, 1 and 1 px on the top five rows (and the bottom five) | Measured | `scss:_MenuBar.scss:$screen-corner: (0 0 5 1) (0 1 3 1) (0 2 2 1) (0 3 1 2);`<br>`scss:_Desktop.scss:$screen-corner-bottom: (0 0 5 1) (0 1 3 1) (0 2 2 1) (0 3 1 2);` | 7.5 `*-desktop-menubar-icons.png`, 7.5.5 `*-755-controlstrip.png`; MWD 11 | — |
| Menu frame and shadow | both | 1 px black frame on white; a 1 px black shadow on the right and bottom starting 3 px from the frame's outer corner, pull-downs and submenus alike | Measured | `system7-color:measurements.menuFrame.shadowStart=2`<br>`system7:measurements.menuFrame.shadowStart=2` | 7.5 `*-menu-pulldown-edit.png`, `*-menu-hierarchical-controlpanels.png`; MWD 8 | Pop-up menu: "a 1px shadow that starts 3px in from the corner" |
| Menu items | both | 16 px rows | Measured | `system7-color:measurements.menuItem.height=16`<br>`system7:measurements.menuItem.height=16` | 7.5 `*-menu-pulldown-file.png`; HIG pp.56-82 | Type and tokens: "Japanese … menu rows 16px" |
| Dimmed items and dividers | System 7 Color | solid `#888888`, not dithered | Measured | `system7-color:color.theme.5=#888888`<br>`system7-color:measurements.dither.tileSize=0` | 7.5 `color-menu-pulldown-edit.png`; MWD 4 | Menu bar and menus: "disabled items and the separator are solid #888 instead of a dither" |
| Dimmed items and dividers | System 7 | black through the 50% checker | Measured | `system7:color.theme.5=#000000`<br>`system7:measurements.dither.tileSize=2` | 7.5 `bw-menu-pulldown-edit.png` | — |
| Highlight | both | black, white text: the 7.5 default Highlight color, Black & White | Measured | `system7-color:color.highlight=#000000`<br>`system7:color.highlight=#000000` | 7.5 `*-menu-pulldown-edit-highlight.png`, `color-controlpanel-color-standard.png`; CIC "highlight color" | Menu bar and menus: "Menus keep System 6's rows and black highlight" |
| Pop-up menu | both | 18 px tall; a solid 11 x 6 triangle 5 px inside the right border and 5 px below the top | Measured | `system7-color:measurements.popUpMenu.height=18`<br>`system7-color:measurements.popUpMenu.arrowInset=5`<br>`system7-color:measurements.popUpMenu.arrowTop=5` | 7.5 `*-controlpanel-views.png`; HIG pp.82-91 | Pop-up menu: "An 18px box with an 11×6 black triangle 5px from the right edge" |

## Scroll bars

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| Bar and scroll box | both | 16 px across with its outline; the box a fixed 16 px long | Measured | `system7-color:measurements.window.scrollbarSize=16`<br>`system7-color:measurements.scrollBar.boxLength=16`<br>`system7:measurements.scrollBar.boxLength=16` | 7.5 `*-finder-list-scrollable-active.png` | Scroll bar: "the scroll box is the #555 line and 15 rows, 16 in all" |
| Track | System 7 Color | a 25% pattern, one `#777777` dot in four on each row, each row's two over, on `#DDDDDD` | Measured | `system7-color:color.system.0=#DDDDDD`<br>`system7-color:color.system.5=#777777` | 7.5 `color-finder-list-scrollable-active.png`; MWD 4 | Scroll bar: "Lane: ltGray pattern in #ddd and #777" |
| Track | System 7 | the same 25% pattern, black on white (not 50%) | Measured | `system7:color.system.0=#FFFFFF`<br>`system7:color.system.5=#000000` | 7.5 `bw-finder-list-scrollable-active.png`; CIC "B&W scroll bar" | — |
| Arrows | System 7 Color | in a 14 x 14 box: `#DDDDDD` face, white light, `#777777` shadow; the arrow `#9999CC` outlined in `#333366`; pressed, filled black | Measured | `scss:_ScrollBar.scss:--system7-arrow-fill: var(--color-theme-03);`<br>`scss:_ScrollBar.scss:--system7-arrow-ink: var(--color-theme-07);`<br>`system7-color:measurements.scrollBar.bevel=1` | 7.5 `color-finder-list-scrollable-active.png`, `color-scrollarrow-up-pressed.png` | Scroll bar: "Arrow boxes and grow box … #ddd face, white light, #777 shade, #99c arrows outlined #336" |
| Scroll box | System 7 Color | `#AAAAAA`, a `#CCCCFF`/`#333366` bevel, a `#555555` leading edge and a 6-px grip of ridges | Measured | `system7-color:color.system.3=#AAAAAA`<br>`system7-color:measurements.scrollBar.grip=6`<br>`system7-color:color.system.6=#555555` | 7.5 `color-finder-list-scrollable-active.png`; MWD 5 | Scroll bar: "scroll box #aaa with #ccf/#336 bevel, a #555 leading edge and a 6×10 grip" |
| Scroll box | System 7 | white in a black frame, no ridges | Measured | `system7:measurements.scrollBar.grip=0`<br>`system7:color.system.3=#FFFFFF` | 7.5 `bw-finder-list-scrollable-active.png`; MWD 5 | — |
| Scroll box drag | both | a dotted outline follows the pointer up to 24 px past the bar, and snaps back over the box at 25 | Measured | `system7-color:measurements.scrollBar.snapBack=24`<br>`system7:measurements.scrollBar.snapBack=24` | 7.5.5 `*-755-scrollbox-drag-*.png` | — |

## Dialogs and alerts

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| Modal frame | System 7 Color | from the outside: 1 px black, a raised `#CCCCFF`/`#666699` ring, a `#BBBBBB` band, a sunken ring, 1 px black | Measured | `system7-color:measurements.dialogFrame.bevel=1`<br>`system7-color:measurements.dialogFrame.band=1`<br>`system7-color:measurements.dialogFrame.line=1`<br>`system7-color:color.system.1=#BBBBBB`<br>`system7-color:color.theme.3=#666699` | 7.5 `color-alert-caution-savechanges.png`; `wctb` 0 part 9 | Dialogs and alerts: "Alert frame: 1px black, a raised #ccf/#669 ring, #bbb, a sunken #669/#ccf ring, 1px black" |
| Modal frame | System 7 | 1, 2 and 2 px of black, white and black | Measured | `system7:measurements.dialogFrame.bevel=0`<br>`system7:measurements.dialogFrame.band=2`<br>`system7:measurements.dialogFrame.line=2` | 7.5 `bw-alert-caution-savechanges.png`; HIG p.190 | — |
| Alert layout | both | the 32 x 32 icon 13 px down and 23 px in from the inner line; buttons 13 px from the right and bottom | Documented | `system7-color:measurements.alertLayout.iconTop=13`<br>`system7-color:measurements.alertLayout.iconInset=23`<br>`system7-color:measurements.alertLayout.edge=13` | HIG p.196, figure 6-21 (SimpleText's save-changes alert shows the same) | — |
| Progress bar | System 7 Color | 11 px in a 1 px black frame; a `#CCCCFF` track and a `#444444` fill (drawn half `#333333`, half `#555555`) | Measured | `system7-color:color.theme.1=#CCCCFF`<br>`system7-color:color.theme.4=#333333`<br>`system7-color:color.system.6=#555555` | 7.5 `color-dialog-movablemodal-copy-progress.png` | Progress bar: "11px, 1px black frame, #ccf track, #444 fill" |
| Standard File list | both | 218 x 128, 18 px rows; buttons 80 px wide | Measured | `system7-color:measurements.fileDialog.listWidth=218`<br>`system7-color:measurements.fileDialog.listHeight=128`<br>`system7-color:measurements.fileDialog.listRowHeight=18`<br>`system7-color:measurements.fileDialog.buttonWidth=80` | 7.5 `*-dialog-standardfile-open.png`, 7.5.5 `*-755-dialog-standardfile-layout.png` | Standard File dialog: "the list 218x128 … 18px rows … 80x20 buttons" |

## Controls

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| Check box and radio button | both | 12 px; pressed, a 2 px outline | Measured | `system7-color:measurements.checkBox.size=12`<br>`system7-color:measurements.radioButton.size=12` | 7.5 `*-checkbox-pressed.png`, `*-radio-pressed.png`; CIC "checkbox and radio pressed state" | Check box: "Identical to System 6: 12px" |
| Text field | both | a 1 px black frame, the text 3 px in | Measured | `system7-color:measurements.textField.inset=3` | 7.5 `*-textfield-caret.png` | Text field: "a 1px black frame with the text 3px in" |
| List box | both | 16 px rows; the selected row inverted | Measured | `system7-color:measurements.listBox.rowHeight=16` | 7.5 `*-controlpanel-sound-slider.png` | List box: "a selected row inverts across the list" |
| Disclosure triangle | System 7 Color | an 11 px square; a 1 px black outline around a checker of `#9999FF` and white (not the tinge's `#9999CC`) | Measured | `system7-color:measurements.outlineTriangle.size=11`<br>`system7-color:color.families.outlineTriangle.checker=#9999FF` | 7.5 `color-disclosure-expanded.png` | Disclosure triangle: "11px, a black outline with a blue and white checker inside" |
| Disclosure triangle | System 7 | a hollow outline, closed and open | Measured | `system7:color.families.outlineTriangle.checker=#FFFFFF` | 7.5 `bw-disclosure-expanded.png`; CIC "outline-triangle fill in B&W" | — |

## Desktop, icons and the Control Strip

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop pattern | System 7 Color | System `ppat` 16, a 1 px checker of `#666666` and `#AAAAAA`, dark where x + y is even | Read | `system7-color:desktop.backgroundImage=desktop-gray.png`<br>`system7-color:desktop.backgroundColor=#AAAAAA` | the System file's `ppat` 16; 7.5 `color-desktop-menubar-icons.png`; MWD 4 | Desktop and icons: "The desktop is a 1px #666/#aaa checker" |
| Desktop pattern | System 7 | a 50% checker, black and white | Measured | `system7:desktop.backgroundImage=desktop-gray-bw.png`<br>`system7:desktop.backgroundColor=#FFFFFF` | 7.5 `bw-desktop-menubar-icons.png`; CIC "default 1-bit desktop pattern" | — |
| Icon label | both | Geneva 9 on a white box 12 rows tall, 2 px wider than the name each side | Measured | `system7-color:measurements.iconLabel.height=12`<br>`system7-color:measurements.iconLabel.pad=2`<br>`system7-color:desktop.iconFontSize=9` | 7.5 `*-desktop-menubar-icons.png` | — |
| Opened icon | System 7 Color | the icon's outline filled with the 25% pattern on `#CCCCFF` (white in 1-bit) | Measured | `system7-color:color.theme.1=#CCCCFF` | 7.5.5 `*-755-icon-opened-unselected.png` | — |
| Control Strip cell | System 7 Color | `#CCCCCC` face, a white highlight one pixel in on the top and left, `#AAAAAA` then `#888888` on the bottom and right | Measured | `system7-color:color.families.controlStrip.face=#CCCCCC`<br>`system7-color:color.families.controlStrip.shadow=#AAAAAA`<br>`system7-color:color.system.4=#888888` | the control panel's `PICT` -4044; 7.5.5 `color-755-controlstrip.png` | Control Strip: "#ccc cells, white light, #aaa then #888 shade" |
| Held Control Strip cell | System 7 Color | two pixels of `#444444` on the top and left, two of the face on the bottom and right, a `#888888` fill | Measured | `system7-color:color.families.controlStrip.darkEdge=#444444`<br>`system7-color:color.families.controlStrip.pressedFace=#888888` | 7.5.5 `color-755-controlstrip-module-pressed.png` | **differs**: Control Strip: "Held module in System 7 greys (#888 face, #555 light, #ccc shade)": `#555` where 7.5.5 draws `#444444`; not yet resolved |

## Adapted

| Element | Theme | Value | Status | Pinned | Source | clio.css |
| --- | --- | --- | --- | --- | --- | --- |
| System font | both | ChicagoFLF, a free recreation of Chicago, at 12 px in place of Apple's bitmap Chicago 12, which is not redistributable | Adapted | `system7-color:typography.uiSize=12`<br>`system7-color:typography.ui="ChicagoFLF", "Geneva", sans-serif` | `src/assets/fonts/README.md` | Type and tokens: clio.css uses its own faces |
| Icon label text | both | the vector Geneva set 2 rows down in the label box, so its capitals sit 3 rows in, where the bitmap face's do | Adapted | `system7-color:measurements.iconLabel.textTop=2` | 7.5 `*-desktop-menubar-icons.png` | — |
