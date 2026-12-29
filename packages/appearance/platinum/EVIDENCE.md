# Platinum evidence

This file records where each value the Platinum Appearance Package draws
came from. It is for anyone who changes the package's look, or who wants to
check it against Mac OS 8. Every size and color has one row, and a test fails
when a row and the package disagree.

A row gives the value, how it was established, the theme value or stylesheet
text that holds it, and its source.

The Theme column says which themes a row covers:

- **Default** is the `default` theme, Platinum's defaults.
- **all** means every one of the 21 themes.

The themes share every value but three: the accent colors, the highlight and
the French Blue theme's system font. The rows record those three for Default
alone. The other 20 themes' accent ramps (`color.theme`) and highlights have
no recorded source yet, so they have no rows.

The Status column says how a value was established:

| Status | Meaning | Rows |
| --- | --- | ---: |
| Measured | read from the pixels of a Mac OS 8.5 framebuffer capture (Mac OS 8.1's where 8.5 has none) | 48 |
| Read | decoded from a Mac OS 8.5 resource (a font suitcase's bitmap strikes) | 2 |
| Documented | from a figure or the text of the Mac OS 8 Human Interface Guidelines, not measured from a screen | 12 |
| Adapted | a deliberate departure for the web | 3 |

## Sources

The Source column names where a value came from. These are its sources, with
the short names the rows use for them:

- **Captures.** Platinum's reference is Mac OS 8.5, as Infinite Mac runs it
  on a Power Macintosh 9500 in true color. The captures are in
  [`resources/screenshots/`](resources/screenshots/), under `mac-os-8.5/` and
  `zoom-rects/mac-os-8.5/`. A script takes them from a fresh boot.
  [The capture index](resources/README.md#screenshotsmac-os-85) gives the
  command and lists every file. A row cites a capture by its file name, which
  is also its name in the index.
- **Mac OS 8.1 captures.** The folders `mac-os-8.1/`, `easy-open/` and
  `find-file/` stay for what 8.5 has no capture of, such as Easy Open and the
  pressed checkbox. They also back the notes on how 8.1 drew a part
  differently. The emulated Quadra they were taken on shows the grays lighter
  than they are: `#DDDDDD` shows as `#E7E7E7`, about v^0.69. Their colors are
  read through that mapping, which
  [the index's 8.1 section](resources/README.md#screenshotsmac-os-81) gives
  in full.
- **HIGOS8.** The _Mac OS 8 Human Interface Guidelines_ (1996 and 1997), kept
  in [`resources/`](resources/) and cited by figure and printed page. Its
  figures are 1:1 screen bitmaps. Some are printed in a lifted palette, and
  [the index's figures section](resources/README.md#screenshotshigos8) says
  which.
- **HA.** [`docs/plans/hig-audit.md`](../../../docs/plans/hig-audit.md), the
  audit of the package against those guidelines. A row cites one of its table
  rows or numbered findings.
- **AR.** [`docs/AGENT-REFERENCE.md`](../../../docs/AGENT-REFERENCE.md), the
  public reference. A row cites a section and the name of a part in it, then
  the paragraph inside that part after a colon.
- **Fonts.** Mac OS 8.5's own Charcoal and Geneva suitcases. Their bitmap
  strikes are drawn into the faces Platinum ships, as
  [the fonts' README](src/assets/fonts/README.md) describes.
- **Stylesheets.** A path such as `components/_Window.scss:394-434` is under
  `src/styles/`, with the lines that draw the value.

## Checked values

The Pinned column is what the test reads. `src/PlatinumEvidence.test.ts`
checks every pin on every test run, with the shared checker in
`src/__tests__/evidenceTable.ts` at the repository root. A pin takes one of
two forms:

- `<theme>:<path>=<value>` must equal the value at that path in the theme's
  preset in `platinum.json`. Colors are compared as hex. A path the preset
  lacks is read from `defaults`, because the package fills its presets from
  its defaults when it registers. The theme `*` means every theme: the value
  must hold in each.
- `scss:<file>:<text>` must appear in that stylesheet. A Sass variable or a
  custom property that the text defines must also be used there.

A row whose value moves fails the test until this file moves with it.

## Windows

What a window is drawn from: the title bar and its stripes, the frame and drop
shadow, the boxes and the header strip. Also the inactive and floating
windows, the outline a drag draws and the zoom rectangles.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Document window title bar | all | 20 rows between the border and the contents' black line (the bevel's white row, two of face, the stripes on rows 4-15, four of face, the groove's #999999 row 20); collapsed, 22 rows | Measured | `*:measurements.window.titleBarHeight=19`<br>`*:measurements.window.borderSize=1`<br>`*:measurements.window.controlSize=12`<br>`*:color.families.grayRamp.step9=#999999` | 8.5 `platinum-85-finder-document-window.png`; HIGOS8 p.104, Figure 5-6; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Document windows |
| Stripes | all | ridges, a white row over a #777777 row, one pixel a row, the dark row a pixel right of the white; a band starts 5 px after the border or a box's white line and ends 5 px before the next box; beside the title it stops 3 px before the title's box and starts 2 px after | Measured | `*:measurements.window.controlSize=12`<br>`*:color.families.grayRamp.step7=#777777` | 8.5 `platinum-85-finder-document-window.png`, `platinum-85-nav-save.png`; HIGOS8 Figure 3-2; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Stripes and title; `_mixins.scss:551-578` |
| Frame | all | a 4-pixel ring: the bevel white and #999999 (its two far corners the face), two rows of #CCCCCC face, then the contents' black border in a #999999/white groove | Measured | `*:color.window.frame=#CCCCCC`<br>`*:color.families.grayRamp.step9=#999999`<br>`*:color.window.border=#000000` | 8.5 `platinum-85-finder-document-window.png`; HIGOS8 Figure 5-6; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Frame |
| Drop shadow | all | one border width of black along the right and bottom, starting two widths in from the top and the left; #555555 behind an inactive window | Measured | `scss:_mixins.scss:@function platinum-window-drop-shadow($color: var(--color-black)) {`<br>`scss:_Window.scss:box-shadow: mixins.platinum-window-drop-shadow(mixins.platinum-gray("5"));` | 8.5 `platinum-85-finder-document-window.png`, `platinum-85-finder-inactive-window.png`, `platinum-85-finder-putaway-alert-640x480.png`, `platinum-85-nav-save.png`, Stickies' fixed alert in `platinum-85-edit-title-open-under-alert.png`, `platinum-85-guide-floating-window.png`; `_mixins.scss:117-126`; HIGOS8 Figures 3-4, 3-6, 3-8; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Drop shadow |
| Close, zoom and collapse boxes | all | a 13-pixel footprint at control size 12: a #888888 line along the top and left, a white one beyond the right and bottom, an 11-pixel #222222 frame, inside it a white top left pixel, #CCCCCC top row and left column, a #999999-to-#FFFFFF diagonal ramp, #888888 right column and bottom row; close box 4 px from the border, zoom R-32 to R-20, collapse R-16 to R-4 | Measured | `*:measurements.window.controlSize=12`<br>`*:color.families.grayRamp.step2=#222222`<br>`*:color.families.grayRamp.step8=#888888`<br>`scss:_mixins.scss:border: var(--window-border-size) solid platinum-gray("2");` | 8.5 `platinum-85-finder-document-window.png`, `platinum-85-finder-long-title.png`; HIGOS8 Figure 5-7; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Control boxes (8.1 on the 9500 draws them the same) |
| Pressed box | all | no white or #CCCCCC highlight; the face a ramp #444444 to #BBBBBB from the top left, #999999 along the right and bottom; the glyph unchanged | Documented | `*:color.families.grayRamp.step4=#444444`<br>`*:color.families.grayRamp.stepB=#BBBBBB` | HIGOS8 p.105, Figure 5-7 (art `art/control-box-pressed.svg`) |
| Zoom box, vertical zoom | all | one line across the box's whole interior, #222222: 3 px before it and 5 after in a document window's 9-px interior, 2 and 3 in a floating window's 6-px one; the same pressed | Documented | `scss:_mixins.scss:@function platinum-zoom-glyph-vertical($inset)` | HIGOS8, 1996 draft p.7, Figure 2 (`higos8/draft-1996-figure-2-zoom-boxes.png`); 8.1 `platinum-81-about-help-floating-window.png`, whose floating window has a vertical zoom box |
| Zoom box, horizontal zoom | all | one line down the box's whole interior, #222222: 3 px before it and 5 after in a document window's 9-px interior, 2 and 3 in a floating window's 6-px one; the same pressed | Documented | `scss:_mixins.scss:@function platinum-zoom-glyph-horizontal($inset)` | HIGOS8, 1996 draft p.7, Figure 2 (`higos8/draft-1996-figure-2-zoom-boxes.png`); the floating window's offsets follow its vertical zoom box |
| Header strip (8.5) | all | inside the contents' frame and groove: row 21 black, 22 white, 23-40 #DDDDDD, 41 #AAAAAA, 42 black | Measured | `*:color.system.1=#DDDDDD`<br>`*:color.system.3=#AAAAAA` | 8.5 `platinum-85-finder-document-window.png`; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Header strip |
| Inactive window | all | #555555 border and drop shadow; the bar and ring flat #DDDDDD, no bevel, stripes or boxes; the contents' line #555555 with no groove; the title #777777 (8.5; 8.1 drew #6E6E6E); the header flat #EEEEEE | Measured | `*:color.families.grayRamp.step5=#555555`<br>`*:color.families.grayRamp.step7=#777777`<br>`*:color.system.1=#DDDDDD`<br>`*:color.system.0=#EEEEEE`<br>`scss:_Window.scss:color: mixins.platinum-gray("7");` | 8.5 `platinum-85-finder-inactive-window.png`; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Inactive windows; `components/_Window.scss:394-434` (8.1's on the 9500, drew the title #6E6E6E and the header #DDDDDD) |
| Floating (utility) window | all | a black line and a one-pixel bevel, no ring of face; a 10-row bar with 10-pixel box footprints (an 8-pixel #222222 frame) against its ends; three rows of raised dots on a 3 x 3 cell, white then #777777 down and right (8.5; 8.1 #555555) | Measured | `*:measurements.window.utilityTitleBarHeight=10`<br>`*:color.families.grayRamp.step7=#777777`<br>`*:color.families.grayRamp.step2=#222222` | 8.5 `platinum-85-guide-floating-window.png`; HIGOS8 p.102, Figure 5-4; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Floating windows (8.1's About Help, the same window but for three pixels' colors) |
| Window drag outline | all | a band two pixels wide of the 50% checker in XOR (8.5; 8.1 drew one pixel); the grow image one pixel | Measured | `*:measurements.dragOutline.width=2`<br>`*:measurements.dragOutline.tileSize=2`<br>`*:measurements.growOutline.width=1`<br>`*:measurements.growOutline.tileSize=2` | 8.5 `platinum-85-window-drag-outline.png`, `platinum-85-window-grow-image.png`; [AR §4.1, "Dragging, the desktop's box and the keyboard"](../../../docs/reference/04-01-windows.md#dragging-the-desktops-box-and-the-keyboard): What a drag draws |
| Zoom rectangles | all | 11 steps each 1.4 times the last; Platinum draws steps 5-10 (the six nearest the window) and keeps them all, one a tick at 60 Hz; a 2-pixel XOR checker pen | Measured | `*:measurements.zoomRects.steps=11`<br>`*:measurements.zoomRects.growthPercent=140`<br>`*:measurements.zoomRects.firstStep=5`<br>`*:measurements.zoomRects.trail=0`<br>`*:measurements.zoomRects.rate=60`<br>`*:measurements.zoomRects.width=2` | 8.5 `zoom-rects/mac-os-8.5/` captures; [AR §4.1, "Zoom rectangles"](../../../docs/reference/04-01-windows.md#zoom-rectangles); `components/_ZoomRects.scss:1-11` (8.1's, `zoom-rects/mac-os-8.1/`, ended at the window's content box) |

## Menus and the menu bar

The menu bar and its titles, the frame, rows, dividers and marks of an open
menu, and the screen's rounded corners.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Menu bar | all | 20 rows (control size 12 and 8 border widths): white along row 0 and the left column, the #DDDDDD face, #999999 along row 18 and the right column, one black row 19 | Measured | `*:measurements.window.controlSize=12`<br>`*:measurements.menuBar.bandBorders=8`<br>`*:color.system.1=#DDDDDD`<br>`*:color.families.grayRamp.step9=#999999` | 8.5 `platinum-85-finder-menu-bar.png`; `components/_MenuBar.scss:1-10`; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Menu bar |
| Screen corners | all | 8.5's rounded top corners, eight rows each, in black, white, the face and gray-ramp steps (8.1's right corner differs in two #222222 pixels) | Measured | `scss:_MenuBar.scss:$corner-left: ("000005ad", "0005afff", "005df", "05df", "0af", "5f", "af", "df");`<br>`scss:_MenuBar.scss:$corner-right: ("000025adff", "00058bc", "0058b", "058b", "28b", "5a", "7b", "8c");` | 8.5 `platinum-85-finder-document-window.png` and every 8.5 capture (`components/_MenuBar.scss:19-28`) |
| Bar titles | all | boxes abut from x 9; each title's pen 6 px into its box and the next pen 13 px after its advance (File's box 37-71); the Apple title a 16-px cell with 6 px either side (box 9-36) | Measured | `*:measurements.menu.firstTitleLeft=9`<br>`*:measurements.menuBar.titleInset=6`<br>`*:measurements.menuBar.titleGap=13`<br>`*:measurements.menu.imageSize=16`<br>`*:measurements.menuBar.appleTitleStart=6`<br>`*:measurements.menuBar.appleTitleEnd=6` | 8.5 `platinum-85-finder-menu-bar.png`, `platinum-85-file-title-open.png`; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Menu bar |
| Highlight (open title and item) | Default | #333399 with a #6666CC top row (and left column on an item) and #000088 on the right column / bottom row; text white | Measured | `default:color.theme.3=#6666CC`<br>`default:color.theme.4=#333399`<br>`default:color.theme.5=#000088` | 8.5 `platinum-85-file-title-open.png`; `components/_Menu.scss:54-69`; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Menu bar |
| Menu frame | all | 1 px black border; inside it white on the top and left and #999999 on the bottom and right, meeting at face-colored corners; a 1 px #222222 shadow on the right and bottom starting 2 px from the outer corner | Measured | `*:measurements.menuFrame.borderWidth=1`<br>`*:measurements.menuFrame.bevelWidth=1`<br>`*:measurements.menuFrame.shadowWidth=1`<br>`*:measurements.menuFrame.shadowStart=1`<br>`*:measurements.menuFrame.shadowGap=0`<br>`*:color.families.grayRamp.step9=#999999`<br>`*:color.families.grayRamp.step2=#222222`<br>`scss:_mixins.scss:background-color: platinum-gray("2");` | 8.5 `platinum-85-edit-menu.png`: the Edit menu's border at x 72-202, y 19-160, its shade on column 201 and row 159, its shadow on column 203 from row 21 and on row 161 from column 74. HIGOS8 p.126, Figure 6-15 shows the same layout in a lifted palette (#AAAAAA and #202020). [Menu Frame](../../../docs/architecture/menus-and-keyboard.md#menu-frame); HA finding 4.7 |
| Menu rows | all | 16-px text rows, 18-px rows with a small icon; dividers a 6-px slot with the line 2 rows in; the mark at 4, a small icon at 19, a title's pen at 21 (39 after an icon), the widest title's pen end 12 and a command key's last ink 16 from the right border | Measured | `*:measurements.menu.rowHeight=16`<br>`*:measurements.menu.imageRowHeight=18`<br>`*:measurements.menu.dividerHeight=6`<br>`*:measurements.menu.dividerTop=2`<br>`*:measurements.menu.markInset=4`<br>`*:measurements.menu.imageInset=19`<br>`*:measurements.menu.textInset=21`<br>`*:measurements.menu.imageTextInset=39`<br>`*:measurements.menu.textEnd=12`<br>`*:measurements.menu.shortcutEnd=16` | 8.5 `platinum-85-file-title-open.png`, `platinum-85-edit-menu.png`, `platinum-85-apple-menu.png`, `platinum-85-views-font-popup.png`; `components/_Menu.scss:85-118` |
| Dividers | all | a #888888 line over a white one across the menu's full inner width | Measured | `*:color.families.grayRamp.step8=#888888`<br>`scss:_mixins.scss:border-top-color: platinum-gray("8");` | 8.5 `platinum-85-edit-menu.png`: rows 38-39 and 140-141 of the Edit menu. HIGOS8 Figure 6-15 prints the line as #808080; HA finding 4.7 |
| Dimmed items | all | solid #777777 (8.5; 8.1 drew #808080) | Measured | `*:color.families.grayRamp.step7=#777777`<br>`scss:_Menu.scss:color: var(--package-color-gray-ramp-step7, var(--color-system-05));` | 8.5 `platinum-85-edit-menu.png`; `components/_Menu.scss:71-77` |
| Submenu triangle | all | 6 x 11, solid, its apex 7 px from the right border (8.5; 8.1's was 17) | Measured | `*:measurements.menu.arrowEnd=7`<br>`scss:_Menu.scss:$submenu-triangle: (0 0 1 1) (0 1 2 1) (0 2 3 1) (0 3 4 1) (0 4 5 1) (0 5 6 1) (0 6 5 1) (0 7 4 1) (0 8 3 1) (0 9 2 1) (0 10 1 1);` | 8.5 `platinum-85-apple-menu.png`; `components/_Menu.scss:46-47, 185-189` |
| Menu scroll indicators | all | ▲/▼ 11 x 6, solid, the base from 19 px inside the left border, 6 rows from the top or bottom border | Measured | `*:measurements.menu.scrollArrowInset=19`<br>`*:measurements.menu.scrollArrowEdge=6`<br>`scss:_PopUpMenu.scss:$scroll-arrow-up: (5 0 1 1) (4 1 3 1) (3 2 5 1) (2 3 7 1) (1 4 9 1) (0 5 11 1);` | 8.5 `platinum-85-control-panels-submenu.png`, `-scrolled.png`; `components/_PopUpMenu.scss:19-21, 167-172` |
| Check and diamond marks | all | Charcoal 12's bitmaps: the check 9 x 8, the diamond 7 x 7, the left column the frame's fourth pixel, the bottom row the title's baseline | Measured | `*:measurements.menu.markPixel=1`<br>`*:measurements.menu.markInset=4` | 8.5 `platinum-85-views-font-popup.png` (the check, 1-bit), `platinum-85-switcher-notification.png` (the check and the diamond at those sizes and places, drawn smoothed in that scene); `_marks.scss:1-14` (8.1's `platinum-81-appmenu-notification.png`, draws the diamond 1-bit) |

## Scroll bars

One row so far: the scroll bars of an inactive window.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Inactive window's bars | all | an empty #EEEEEE track the bar's whole length between unbroken #555555 lines, no arrows and no thumb; the corner flat #DDDDDD | Measured | `*:color.system.0=#EEEEEE`<br>`*:color.families.grayRamp.step5=#555555`<br>`*:color.system.1=#DDDDDD` | 8.5 `platinum-85-finder-inactive-window.png`; `_scrollbars.scss:450-459` |

## Dialogs and alerts

The frames of modal dialog boxes and alerts, the progress bar, and the sizes
of the Open With and Navigation Services dialogs.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Movable modal dialog box | all | a 20-row title bar beveled white and #999999; a black line; two rings around the contents, #DDDDDD (top and left, both far corners) and #555555 (right and bottom), then white and #999999 (far corners #DDDDDD); the face #DDDDDD | Measured | `scss:_Window.scss:@include contents-rings(mixins.platinum-gray("-d"));`<br>`*:color.families.grayRamp.step5=#555555`<br>`*:color.families.grayRamp.step9=#999999`<br>`*:color.system.1=#DDDDDD` | 8.5 `platinum-85-nav-save.png`, `platinum-85-nav-open.png`; HIGOS8 p.59, Figure 3-2, screen palette; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Modal dialog boxes |
| Fixed modal dialog box | all | no title bar; the same two rings, the outer ring's light side #BBBBBB | Documented | `scss:_Window.scss:@include contents-rings(mixins.platinum-gray("-b"));`<br>`*:color.families.grayRamp.stepB=#BBBBBB` | HIGOS8 p.60, Figure 3-3, lifted palette (#C7C7C7 read as #BBBBBB); [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Modal dialog boxes |
| Alert frame | all | inside the black border a ring #FF9999 (top and left, both far corners) and #FF6666 (right and bottom), then white and #999999, that ring's far corners #FF9999; the face #DDDDDD | Measured | `*:color.error=#FF0000`<br>`scss:_Alert.scss:$frame-light: c.classicy-tint("--color-error", 60%);`<br>`scss:_Alert.scss:$frame-dark: c.classicy-tint("--color-error", 40%);`<br>`scss:_Alert.scss:$frame-shadow: c.classicy-shade("--color-system-04", 10%);` | 8.5 `platinum-85-finder-putaway-alert-640x480.png` (the rings under its title bar), Stickies' fixed alert in `platinum-85-edit-title-open-under-alert.png` (the parts the Edit menu leaves); HIGOS8 pp.61-64, Figures 3-5, 3-6, 3-8; `components/_Alert.scss:26-34`; story 0236-2f8 (8.1's `platinum-81-finder-startup-disk-alert.png`, the whole fixed frame with nothing over it) |
| Movable alert title bar | all | 20 rows, a #FFCCCC face in a one-pixel bevel (white top and left, #FF9999 bottom and right); three rows down, six stripe pairs, a white row from four columns in and an #FF6666 row a column further right, ending four columns short | Measured | `*:measurements.window.titleBarHeight=19`<br>`scss:_Alert.scss:$title-face: c.classicy-tint("--color-error", 80%);` | 8.5 Finder Empty Trash and Put Away alerts (`components/_Alert.scss:14-21`;); HIGOS8 Figure 3-6 |
| Progress bar | Default | 8.5's bar in a 1-pixel well (#AAAAAA top and left, white bottom and right) around a black frame; ten 1-px fill rows #333399 #6666CC #9999FF #CCCCFF #EEEEEE #CCCCFF #9999FF #6666CC #333399 #000055; a black end line, #555555 and #888888 columns, a #BBBBBB track; the startup bar 160 x 12 | Measured | `default:measurements.window.controlSize=12`<br>`default:measurements.progressBar.startupWidth=160`<br>`default:measurements.progressBar.startupHeight=12`<br>`default:color.theme.4=#333399`<br>`default:color.theme.6=#000055`<br>`default:color.families.grayRamp.stepB=#BBBBBB` | 8.5 `platinum-85-startup-progress.png`; `components/_ProgressBar.scss:1-28`; the `ClassicyProgressBar` row of [AR's "Labels, grouping, display"](../../../docs/reference/04-04-labels-grouping-display.md) |
| Open With dialog | all | 437 px wide | Measured | `*:measurements.dialog.openWithWidth=437` | 8.1 `81-easy-open-dialog.png`: 437 x 278 |
| Navigation Services dialogs | all | the Location pop-up 200 x 20; Open 429 x 287, Save 429 x 293; the `navDialog` knobs (bevel buttons 36 x 27, push buttons 83 x 20, 20-px rows) from these captures | Measured | `*:measurements.navDialog.locationWidth=200`<br>`*:measurements.navDialog.locationHeight=20`<br>`*:measurements.navDialog.bevelWidth=36`<br>`*:measurements.navDialog.bevelHeight=27`<br>`*:measurements.navDialog.buttonWidth=83`<br>`*:measurements.navDialog.buttonHeight=20`<br>`*:measurements.navDialog.rowHeight=20` | 8.5 `platinum-85-nav-save.png`, `platinum-85-nav-open.png`; `components/_PopUpMenu.scss:33-36` |

## Controls

Push buttons, the checkbox, pop-up menus, tabs, the slider and the Help
button. Also the sizes of two control panels and of an Application Switcher
button.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Push button size | all | 20 rows tall; OK and Cancel at least 58 wide; text at least 8 px from the edges | Documented | `*:measurements.control.height=20`<br>`*:measurements.button.minWidth=58`<br>`*:measurements.button.textPadding=8` | HIGOS8 Ch.2 "Push Buttons" (p.21): HA, the Push Buttons row; 20 rows also 8.5's OK, Cancel and Formats… (`components/_Button.scss:30-35`) |
| Push button title | all | its capitals in the middle of the button's height: at 20 rows they take rows 5 to 13, five rows above them and six below | Measured | `scss:_Button.scss:text-box: trim-both cap alphabetic;`<br>`scss:_Button.scss:$title-lift: 0.01lh;` | 8.5 `date-time/85-date-time.png`: Date & Time's Set Time Zone… button at x 360-478, y 220-239, its title's capitals in rows 225 to 233 (`components/_Button.scss:45-83`) |
| Push button bevel | all | inside the black border: the face then white along the top and left, #777777 (beside the border) then #AAAAAA along the bottom and right | Measured | `scss:_Button.scss:inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 0 mixins.platinum-gray("7"),`<br>`*:color.system.3=#AAAAAA`<br>`*:color.system.1=#DDDDDD` | 8.5 Put Away alert's OK (`platinum-85-finder-putaway-alert-640x480.png`; `components/_Button.scss:10-21`); [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Modal dialog boxes |
| Default button ring | all | a black line 3 px out; inside it #DDDDDD then #AAAAAA along the top and left, #777777 then #AAAAAA along the bottom and right; unchanged while the button is held | Measured | `scss:_mixins.scss:0 0 0 var(--button-default-ring) var(--color-black)`<br>`*:color.families.grayRamp.step7=#777777` | 8.5 Put Away alert's OK (`platinum-85-finder-putaway-alert-640x480.png`) and Date Formats' OK held (`platinum-85-default-button-pressed.png`); `_mixins.scss`, `platinum-default-ring`; HIGOS8 p.21 "outset 3px" (HA, the Push Buttons row); [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Modal dialog boxes |
| Dimmed push button | all | the #DDDDDD face, no bevel, a #888888 frame and a #777777 title | Measured | `scss:_mixins.scss:border-color: platinum-gray("8");`<br>`scss:_mixins.scss:color: platinum-gray("7");`<br>`*:color.families.grayRamp.step8=#888888`<br>`*:color.families.grayRamp.step7=#777777` | 8.5 `date-time/85-date-time.png`: Date & Time's dimmed Server Options button at x 359-477, y 286-305. HIGOS8 p.23, Figure 2-3 prints the title #888888 |
| Pressed push button | all | inside the black border #444444 then #555555 along the top and left, #777777 then #888888 along the bottom and right, a #666666 face and a white title; a held default button the same inside its ring | Measured | `scss:_mixins.scss:background-color: platinum-gray("6");`<br>`*:color.families.grayRamp.step4=#444444`<br>`*:color.families.grayRamp.step5=#555555`<br>`*:color.families.grayRamp.step6=#666666`<br>`*:color.families.grayRamp.step7=#777777`<br>`*:color.families.grayRamp.step8=#888888` | 8.5 `platinum-85-push-button-pressed.png`: Date & Time's Set Time Zone button held, at x 360-478, y 220-239; `platinum-85-default-button-pressed.png`: Date Formats' OK held; `_mixins.scss`, `platinum-held-bevel` |
| Checkbox | all | the 12-px box in a 1-px black frame; white along the top and left, #888888 along the right and bottom, the meeting corners #DDDDDD; pressed a #777777 face between #555555 and #999999; dimmed a #888888 frame; the check reaches 2 px past the right side | Measured | `*:measurements.window.controlSize=12`<br>`*:measurements.window.borderSize=1`<br>`*:measurements.checkbox.pixel=1`<br>`*:color.families.grayRamp.step8=#888888`<br>`scss:_marks.scss:$check-black: (11 0) (9 1) (8 2 2 1) (7 3 2 1) (1 4 2 1) (6 4 2 1) (2 5 2 1) (5 5 2 1) (3 6 3 1) (4 7);` | 8.5 `85-clock-options.png`, at rest and dimmed; 8.1 `platinum-81-finder-preferences-pressed-empty.png`, `-pressed-checked.png`, pressed, which no 8.5 capture shows; HIGOS8 p.28, Figure 2-8; `components/_Checkbox.scss:1-22`; `_marks.scss:16-28, 108-118`; [AR §8, "Glyphs and colors a package supplies"](../../../docs/reference/08-02-appearance-packages.md#appearance-packages) |
| Pop-up menu | all | a push button's 20 rows, titled in Charcoal 12; the current item checked with Charcoal 12's check | Measured | `*:measurements.control.height=20`<br>`*:typography.uiSize=12` | 8.5 Navigation Services' Location pop-up and Date & Time's (`components/_PopUpMenu.scss:33-37`), and the Views control panel's Font pop-up, `platinum-85-views-font-popup.png` (`components/_PopUpMenu.scss:271-274`) |
| Tab labels | all | the standard tab at the UI size (12, the HIG's 12 pt) | Documented | `*:typography.uiSize=12` | HIGOS8 Ch.2 "Tabs" (p.42), 12/10 pt: HA, the Tab Controls row and finding 2.10 |
| Tab outline | all | a 1-px black line around the face, open at the bottom, the same at each end of a tab of any width: the top line 10 columns in; a row 2 columns further out, 2 px wide; a row 1 more column out; two rows 1 more; then a column further out every 3 rows, down to the foot 20 rows under the top line. Each step's first pixel is #222222 on the left, and on the right #222222 on the chosen tab and #333333 on the others; the left foot is #222222 on the chosen tab alone | Measured | `scss:_Tabs.scss:$inset: 10;`<br>`scss:_Tabs.scss:$rise: 3;`<br>`scss:_Tabs.scss:--platinum-tab-step: #{mixins.platinum-gray("3")};`<br>`*:measurements.window.borderSize=1`<br>`*:color.families.grayRamp.step2=#222222`<br>`*:color.families.grayRamp.step3=#333333` | 8.5 `platinum-85-appearance-themes.png`, `platinum-85-appearance-fonts.png`: the Appearance control panel's six tabs at x 171-607, their top line on row 100 and the pane's frame on row 121; `components/_Tabs.scss:15-29`; `styles/tabs85.css.test.ts` compares every pixel of the six tabs outside their labels with both captures |
| Tab bevel and faces | all | inside the outline, lit from the top left. The chosen tab's face is #EEEEEE: under the top line a #CCCCCC row and a white one; down the left #CCCCCC (#BBBBBB on a step's row) and white; down the right #DDDDDD and #888888 (#BBBBBB and #444444 on a step's row). An unchosen tab's face is #CCCCCC: its top rows #CCCCCC and #DDDDDD; its left side #CCCCCC (#AAAAAA on a step's row) and #DDDDDD; its right side one pixel, #888888 under a step and #AAAAAA above the next (#BBBBBB and #444444 on a step's row) | Measured | `scss:_Tabs.scss:--platinum-tab-face: var(--color-system-03);`<br>`scss:_Tabs.scss:--platinum-tab-face: var(--color-system-01);`<br>`scss:_Tabs.scss:--platinum-tab-shade: #{mixins.platinum-gray("8")};`<br>`scss:_Tabs.scss:--platinum-tab-shade-step: #{mixins.platinum-gray("4")};`<br>`*:color.system.0=#EEEEEE`<br>`*:color.system.1=#DDDDDD`<br>`*:color.system.2=#CCCCCC`<br>`*:color.system.3=#AAAAAA`<br>`*:color.families.grayRamp.step4=#444444`<br>`*:color.families.grayRamp.step8=#888888`<br>`*:color.families.grayRamp.stepB=#BBBBBB` | 8.5 `platinum-85-appearance-themes.png`, `platinum-85-appearance-fonts.png`: Themes chosen in the first, Fonts in the second; `components/_Tabs.scss:31-38`; the same test |
| Tab pane | all | a black frame; inside it #CCCCCC then white along the top and left, #999999 then #BBBBBB along the right and bottom, the top right and bottom left corners #DDDDDD then #EEEEEE; the face #EEEEEE. The frame's line runs on under the tabs that are not chosen. The chosen tab laps the pane by 3 rows: its sides cross the frame's row and its face covers the pane's two bevel rows | Measured | `scss:_Tabs.scss:$overlap: 3;`<br>`scss:_Tabs.scss:--platinum-tab-pane-face: var(--color-system-01);`<br>`scss:_Tabs.scss:--platinum-tab-pane-edge: #{mixins.platinum-gray("9")};`<br>`*:color.families.grayRamp.step9=#999999`<br>`*:color.system.0=#EEEEEE` | 8.5 `platinum-85-appearance-themes.png`, `platinum-85-appearance-fonts.png`: the pane's frame is the box x 166-631, y 121-400; `components/_Tabs.scss:40-45`; the same test compares the pane's three rings on all four sides |
| Tab spacing | all | tabs stand foot to foot, the first 5 px in from the pane's frame; a label lies 12 px in from each foot; a tab is 21 rows above the frame, 24 with the rows that lap the pane | Measured | `scss:_Tabs.scss:$indent: 5;`<br>`scss:_Tabs.scss:$label-inset: 12;`<br>`scss:_Tabs.scss:$rows: 24;` | 8.5 `platinum-85-appearance-themes.png`, `platinum-85-appearance-fonts.png`: the frame on x 166 and Themes from x 171; the six tabs 72, 101, 57, 74, 62 and 71 wide with no column between them; Themes' label 48 px of its 72. Apple's Appearance.h gives the same rows (`kThemeLargeTabHeight` 21, `kThemeTabPaneOverlap` 3); `components/_Tabs.scss:47-49` |
| Small tab | all | 16 rows above the frame and 3 over it; the top line 10 columns in and the standard tab's corner, then a column further out every 2 rows; drawn in the standard tab's inks | Documented | `scss:_Tabs.scss:$rows-small: 19;`<br>`scss:_Tabs.scss:$inset-small: 10;`<br>`scss:_Tabs.scss:$rise-small: 2;` | HIGOS8 p.43, Figure 2-31 (`higos8/figure-2-31-tab-control-small.png`): three small tabs, their top line on row 1 and the pane's frame on row 17; Appearance.h, `kThemeSmallTabHeight` 16. Mac OS 8.5 ships no window with small tabs, so there is no capture; the figure is Mac OS 8.0's and gives the outline, and the inks are those 8.5 draws on its standard tab; `components/_Tabs.scss:51-60`; `styles/tabs85.css.test.ts` compares the outline with the figure |
| Large tab, and a strip below the pane | all | the large tab is the standard corner 14 columns in, a column every 3 rows down 33 rows. A strip below the pane is the tab upside down, its label upright, the two rows inside its bottom edge in the right side's shade | Adapted | `scss:_Tabs.scss:$inset-large: 14;`<br>`scss:_Tabs.scss:$rows-large: 36;`<br>`scss:_Tabs.scss:transform: scaleY(-1);` | Classicy's own: Mac OS 8's tab control has two sizes, and no Mac OS 8.5 window hangs its tabs below a pane, so neither has a reference; both are carried over from the standard tab; `components/_Tabs.scss:61-70` |
| Appearance control panel face | all | #DDDDDD around the tabs and their pane, one gray lighter than a tab that is not chosen | Measured | `scss:_AppearanceManager.scss:background-color: var(--color-system-02);`<br>`*:color.system.1=#DDDDDD` | 8.5 `platinum-85-appearance-themes.png`, `platinum-85-appearance-fonts.png`: the window's face beside the tabs, row 110; `components/_AppearanceManager.scss:10-17` |
| Slider | Default | a 7-row channel (#AAAAAA etch, a dark border, three #AAAAAA rows, a dark border, a white row); the indicator 15 x 17 (its last row clear), its flat side 3 px past the channel; tick marks 3 x 8 (white, black, #888888) | Documented | `default:measurements.slider.channel=7`<br>`default:measurements.slider.thumbAlong=15`<br>`default:measurements.slider.thumbAcross=17`<br>`default:measurements.slider.thumbRise=3`<br>`default:measurements.slider.tickWidth=3`<br>`default:measurements.slider.tickHeight=8` | HIGOS8 p.34, Figures 2-17, 2-18, 2-19; 1996 draft Figure 13 (p.16): `components/_Slider.scss:1-45` |
| Help button | all | 21 x 20: #666666/#333333 outside, the face/#777777, then white/#999999 around a #CCCCCC face; held, #111111/#444444, #444444/#BBBBBB, #666666/#999999 on #888888 | Measured | `*:measurements.control.height=20`<br>`*:color.system.2=#CCCCCC`<br>`*:color.families.grayRamp.step4=#444444` | 8.5 `85-date-time.png`, `85-help-button-pressed.png`; `components/_BevelButton.scss:90-99`; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Control panels at their 8.x captures |
| Application Switcher button | all | with names, at least 150 px wide | Measured | `*:measurements.applicationSwitcher.namedButtonWidth=150` | 8.5 `platinum-85-switcher-click.png`, `platinum-85-switcher-notification.png` and others (158-px palettes, 105): `components/_ApplicationSwitcher.scss:120-123` |
| Date & Time panel | all | content 364 wide | Measured | `*:measurements.controlPanel.dateTimeWidth=364` | 8.5 `85-date-time.png`, content 364 x 341; [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Control panels at their 8.x captures |
| Easy Open control panel | all | content 376 x 126 | Measured | `*:measurements.easyOpen.width=376`<br>`*:measurements.easyOpen.height=126` | 8.1 `81-easy-open-control-panel.png`, content 376 x 126 |

## Desktop, icons, lists and the Control Strip

Icon labels and the desktop's icon grid, list views, and the Control Strip
with its modules and pop-up slider.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Icon label | all | Geneva 10 (the one-pixel strike) in a 13-row box a pixel under the image | Measured | `*:measurements.iconLabel.height=13`<br>`*:desktop.iconFontSize=10` | 8.5 `platinum-85-icons-desktop.png`; `components/_DesktopIcon.scss:1-22`; [AR §8, "CSS custom properties"](../../../docs/reference/08-07-css-custom-properties.md#css-custom-properties): the knob's row in its table |
| Desktop icon grid | all | rows 64 apart and columns 80 apart at 32-px icons; the first row's top at 27, 7 rows under the menu bar | Measured | `*:desktop.iconSize=32`<br>`*:measurements.desktopIconGrid.rowGap=32`<br>`*:measurements.desktopIconGrid.columnGap=48`<br>`*:measurements.desktopIconGrid.top=27` | 8.5 `platinum-85-icons-desktop.png`: [AR §8, "CSS custom properties"](../../../docs/reference/08-07-css-custom-properties.md#css-custom-properties): Structural knobs, and the knobs' rows in its table |
| Sorted column (list view) | all | the sorted column #DDDDDD on the list's #EEEEEE, a white line still between rows; Finder lists only | Documented | `scss:_Table.scss:$sorted: var(--color-system-02);`<br>`*:color.system.1=#DDDDDD`<br>`*:color.system.0=#EEEEEE` | HIGOS8 p.38, Figure 2-24, and p.51, Figure 2-43: `components/_Table.scss:8-14`; [the sorted column's note](../../../docs/architecture/theming.md#theming); story 0214-c61 |
| List rows | all | 16-px small icons in 18-px rows a 1-px line apart (a 19-px pitch) | Documented | `*:measurements.fileBrowserList.mediumIconSize=16`<br>`*:measurements.fileBrowserList.rowPadding=1` | HIGOS8 Figures 2-24 and 2-43: [AR §8, "CSS custom properties"](../../../docs/reference/08-07-css-custom-properties.md#css-custom-properties): Optional knobs |
| Control Strip | all | 24 px tall: 1-px black lines round 22-px cells; collapse box and scroll arrows 13 px, modules 30 px; a raised cell's face #C0C0C0 with a white highlight 1 px in on the top and left and #A0A0A0 then #808080 on the bottom and right; a dimmed scroll arrow's cell sunk, #808080 on the top and left and white on the bottom and right | Measured | `*:measurements.controlStrip.cellHeight=22`<br>`*:measurements.controlStrip.narrowCellWidth=13`<br>`*:measurements.controlStrip.moduleWidth=30`<br>`*:measurements.controlStrip.borderWidth=1`<br>`*:measurements.controlStrip.bevelWidth=1`<br>`*:color.families.controlStrip.face=#C0C0C0`<br>`*:color.families.controlStrip.shadow=#A0A0A0`<br>`*:color.system.4=#808080`<br>`scss:components/_ControlStrip.scss:$face: var(--package-color-control-strip-face, var(--color-system-03));` | 8.5 `platinum-85-control-strip-panel.png` and `platinum-85-edit-menu.png`: the strip at y 456-479, its collapse box at x 1-13, the dimmed scroll arrow at x 15-27 and the first module at x 29-58. HIGOS8 p.125, Figure 6-15 shows the same layout in a lifted palette (#C6C6C6, #A5A5A5, #848484); HA, the Control Strip row |
| Pressed Control Strip module | all | 2 px of #404040 on the top and left, 2 px of #C0C0C0 on the bottom and right, a #808080 face that also shows in the top right and bottom left corners; a held collapse box or scroll arrow the same | Measured | `*:color.families.controlStrip.darkEdge=#404040`<br>`*:color.families.controlStrip.face=#C0C0C0`<br>`*:color.system.4=#808080`<br>`scss:components/_ControlStrip.scss:$dark-edge: var(--package-color-control-strip-dark-edge, var(--color-system-06));` | 8.5 `platinum-85-control-strip-collapse-pressed.png`: the collapse box held, at x 1-13, y 457-478; `platinum-85-control-strip-module-pressed.png`: the first module held at x 29-58, its menu over the cell's top three rows. HIGOS8 Figure 6-15 shows the same layout in a lifted palette |
| Module menu overlap | all | a module's menu overlaps the strip by 3 px | Documented | `*:measurements.stripMenu.overlap=3` | HIGOS8 Figure 6-15: `src/SystemFolder/SystemResources/ControlStrip/ClassicyControlStrip.tsx:74-75` |
| Pop-up slider | all | 17 x 73 | Documented | `*:measurements.popUpSlider.width=17`<br>`*:measurements.popUpSlider.height=73` | HIGOS8 Figure 2-16: the `ClassicyPopUpSlider` row of [AR's "Desktop & shell"](../../../docs/reference/04-07-desktop-and-shell.md) |

## Fonts

The faces Platinum uses for the system font, the small system font, Apple
Guide's text and monospaced text.

| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| System font | Default | Charcoal at 12 px, with its one-pixel 12-px strike drawn from Mac OS 8.5's own Charcoal (`bin/pixel-strike.py`) for the chrome (the French Blue theme names ChicagoFLF first) | Read | `default:typography.uiSize=12`<br>`default:typography.ui="Charcoal", "ChicagoFLF", "Geneva", sans-serif` | 8.5 install CD's font suitcases: [the fonts' README](src/assets/fonts/README.md); [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Stripes and title (UI size 12 the owner's ruling of 2026-11-25) |
| Small system font | all | Geneva 10 (UI size x 5/6), strikes from 8.5's NFNT 7227 and 15197 | Read | `*:measurements.uiText.smallFontNumerator=5`<br>`*:measurements.uiText.smallFontDenominator=6` | [the fonts' README](src/assets/fonts/README.md); [AR §4.1, "Platinum's window chrome"](../../../docs/reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81): Stripes and title; `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations.ts:94-97` |
| Apple Guide body | all | Classicy Schoolbook 12, a strike of X.Org's New Century Schoolbook bitmaps with New York 12's line metrics, in place of New York 12 | Adapted | `*:typography.appleGuideBody="Classicy Schoolbook 12", serif` | [the fonts' README](src/assets/fonts/README.md); [AR §8, "CSS custom properties"](../../../docs/reference/08-07-css-custom-properties.md#css-custom-properties): Optional knobs (owner ruling of 2026-12-03) |
| Monospace | all | "Monaco", a FontStruct face by Jamie Place (2012, CC BY-SA), as the file records it | Adapted | `*:typography.mono=Monaco` | [the fonts' README](src/assets/fonts/README.md) |


## Differences from clio.css

[clio.css](https://github.com/surfine/clio.css) measured Platinum
independently, on Mac OS 9.0. Its
[EVIDENCE.md](https://github.com/surfine/clio.css/blob/a6dacbb8a01c06fa65f0d611eaab2c5481dd3248/EVIDENCE.md),
linked at the commit compared, agrees with the values above except in one:
the menu check mark.

**The menu check mark.** Mac OS 8.5 draws it 9 x 8 in one bit
(`platinum-85-views-font-popup.png`). clio.css measured it 10 x 8 and
antialiased on 9.0 (its `popup-open` capture). The mark changed between the
two releases.

The menu frame, the menu divider, the Control Strip's cells and the held and
dimmed push buttons measure the same on 8.5's screen as clio.css measured
them on 9.0. HIGOS8's figures print some of them in a lifted palette, so the
rows above cite the captures and name the figure's color beside them.
