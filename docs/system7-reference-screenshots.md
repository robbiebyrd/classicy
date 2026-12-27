# System 7.5 reference screenshots

This file indexes the reference captures of real System 7.5 that the System 7
Appearance Package is measured against. It is for anyone who checks or
changes the package's look. It says what each capture shows, what the
captures settled, and how to make them again.

The captures settle what the figures in Apple's _Macintosh Human Interface
Guidelines_ (the HIG, below) do not show, chiefly the 1-bit look and the
pressed states. System 7.5 is the package's reference release: a value is
measured on 7.5. The work was plan 0018-dbd, section 3.1, and story
0212-rce.

A script makes the set:
`packages/appearance/system7/bin/capture-references.mjs`, described under
[How to reproduce](#how-to-reproduce). The files are committed in
[`packages/appearance/system7/resources/screenshots/7.5/`](../packages/appearance/system7/resources/screenshots/7.5/).

A second set was made on System 7.5.5, for what 7.5 cannot show: the
Control Strip, which the 7.5 disk's Quadra 650 lacks. Its files have `755`
in their names. The set was removed from the tree and is kept in the git
tag `archive/system7-7.5.5-screenshots`, so every `755` file named below is
in that tag. Restore it with:

```sh
git checkout archive/system7-7.5.5-screenshots -- packages/appearance/system7/resources/screenshots/7.5.5
```

## Source and method

Every capture was taken the same way:

- **Emulator.** [Infinite Mac](https://infinitemac.org) in embed mode, with
  its "System 7.5" disk (7.5, 1994). The machine is the disk's default, a
  Quadra 650 under Basilisk II, at 640x480 with RAM at the disk's default.
  The URL is
  `https://infinitemac.org/embed?disk=System+7.5&machine=Quadra+650&infinite_hd=false&saved_hd=true&screen_update_messages=true&screen_update_interval=100&screenSize=640x480`.
- **Pixels.** Every file is the emulator's own framebuffer, not a browser
  screenshot. With `screen_update_messages=true` the embed posts
  `emulator_screen` messages to its parent, each holding
  `{data, width, height}` as RGBA. At top level the parent is the page
  itself, so a listener keeps the latest frame and writes it out through an
  `OffscreenCanvas` as PNG. So every file is 640x480 at 1x, with no browser
  scaling, smoothing or color management.
- **Depths.** The Monitors control panel (v7.5) is set to "256" colors for
  the `color-` files and to "Black & White" for the `bw-` files. The 1-bit
  files hold only `#000000` and `#FFFFFF`. The panel also offers 4, 16 and
  Thousands, in grays and in colors: `depth-*` shows each.
- **Input.** Playwright moves and presses the real mouse over the emulator
  canvas. It is `playwright` 1.57 from the repo, driving headless Chromium
  1200 with a 700x620 viewport and a device scale factor of 1. The canvas
  sits at an offset in the page, so each coordinate is translated by the
  canvas's bounding rectangle.
- **Held button.** Menus in System 7 stay open only while the button is
  down, so menus and pressed states were shot with the button held. The
  script calls `mouse.down()` and shoots. It then moves off the control and
  releases, so nothing fires.
- **Pointer.** The pointer is part of the framebuffer. It was parked in the
  bottom-right corner for still captures. In pressed-state captures it sits
  on the control. Presses were made at a control's bottom-right pixel so the
  arrow, which extends down and right, covers as little as possible.
- **Crop.** None: every file is the full 640x480 frame. The Region column
  gives the element's approximate bounding box in that frame, as `x,y,w,h`.
  Crop to it with `convert <file> -crop WxH+X+Y +repage`.

## Index

Each table below lists the captures of one part of the interface, one row
for each file. Two of the columns need explaining.

**Region** is where the element lies in the 640 x 480 frame, as `x,y,w,h`.
It is the box to crop with `convert <file> -crop WxH+X+Y +repage`. The
values are approximate, to a few pixels, so measure from the file before
pinning a value.

**Q** names the open question a capture answers. The questions come from
the two design documents that compared the package with the HIG:

- **MWD n** is question n in the Open questions of
  [the menus, windows and dialogs comparison](superpowers/specs/2026-11-11-system7-hig-menus-windows-dialogs.md#open-questions-the-hig-is-silent-or-ambiguous).
- **CIC "…"** names a bullet in the Open questions of
  [the controls, icons and color comparison](superpowers/specs/2026-11-11-system7-hig-controls-icons-color.md#open-questions-hig-silent-or-ambiguous).
- **HIG p.n** is a page of the System 7 HIG whose figure the capture backs.
- A dash means the capture answers no open question: it is the reference
  for the look its Element names.

### Desktop and menus

The desktop with its menu bar and icons, and menus held open: the Finder's,
the Apple menu with a submenu, the Help menu and SimpleText's File menu.

| File | Element | Depth | Source | Region | Q |
| --- | --- | --- | --- | --- | --- |
| `color-desktop-menubar-icons.png` | Menu bar, desktop pattern, desktop icons (Saved HD selected) | color | Finder | full frame; menu bar 0,0,640,20; icons 556,44,84,184 | MWD 11; CIC "default desktop pattern" |
| `bw-desktop-menubar-icons.png` | Same, unselected icons | 1-bit | Finder | same | MWD 11; CIC "default 1-bit desktop pattern" |
| `color-desktop-icon-selected-opened.png` | Macintosh HD icon selected and opened (dark fill) | color | Finder | 556,44,84,30 | CIC "opened-icon pattern" |
| `bw-desktop-icon-selected-opened.png` | Same | 1-bit | Finder | 556,44,84,30 | CIC "opened-icon pattern in B&W" |
| `color-menu-pulldown-edit.png` | Edit menu: dimmed items, separators, Command-key column | color | Finder | 69,19,128,146 | MWD 8 (pull-down shadow) |
| `bw-menu-pulldown-edit.png` | Same | 1-bit | Finder | 69,19,128,146 | MWD 8 |
| `color-menu-pulldown-edit-highlight.png` | Edit menu with Select All highlighted | color | Finder | 69,19,128,146 | — |
| `bw-menu-pulldown-edit-highlight.png` | Same | 1-bit | Finder | 69,19,128,146 | — |
| `bw-menu-pulldown-edit-cdev.png` | Edit menu while a control panel is frontmost (all enabled but Select All) | 1-bit | Monitors | 69,19,128,146 | — |
| `color-menu-pulldown-file.png` | File menu, nothing selected (dimmed and enabled items, three separators) | color | Finder | 33,19,142,258 | — |
| `bw-menu-pulldown-file.png` | Same | 1-bit | Finder | 33,19,142,258 | — |
| `bw-menu-pulldown-file-cdev.png` | File menu with a control panel frontmost | 1-bit | Monitors | 33,19,142,258 | — |
| `color-menu-pulldown-view.png` | View menu with the title and every item dimmed | color | Finder | 107,19,113,114 | — |
| `color-menu-pulldown-label.png` | Label menu: checkmark, color swatches | color | Finder | 152,19,126,147 | — |
| `bw-menu-pulldown-label.png` | Label menu, all items dimmed (nothing selected) | 1-bit | Finder | 152,19,101,146 | — |
| `bw-menu-pulldown-label-alldimmed.png` | Label menu and title dimmed (control panel frontmost) | 1-bit | Monitors | 152,19,101,146 | — |
| `color-menu-pulldown-special.png` | Special menu (dimmed Empty Trash, Eject Disk) | color | Finder | 201,19,139,131 | — |
| `bw-menu-pulldown-special.png` | Same | 1-bit | Finder | 201,19,139,131 | — |
| `color-menu-pulldown-checkmark-outline-sizes.png` | Size menu: checkmark, outlined sizes | color | SimpleText | 149,19,88,128 | — |
| `color-menu-simpletext-file.png` | SimpleText File menu over an active document | color | SimpleText | 33,19,124,196 | — |
| `bw-menu-simpletext-file.png` | Same | 1-bit | SimpleText | 33,19,124,196 | — |
| `color-menu-hierarchical-controlpanels.png` | Apple menu with Control Panels submenu open; submenu scroll arrow at the bottom | color | Apple menu | Apple menu 9,19,195,285; submenu 198,35,202,431 | MWD 8 (submenu shadow) |
| `bw-menu-hierarchical-controlpanels.png` | Same | 1-bit | Apple menu | same | MWD 8 |
| `color-menu-help-and-selected-icon.png` | Help (Apple Guide) menu; selected Sound icon in a window | color | Finder | menu 447,19,159,98; icon 280,124,32,40 | — |
| `bw-menu-help-and-selected-icon.png` | Same | 1-bit | Finder | same | — |

### Windows and scroll bars

Document windows, active and inactive, in icon and list views, with their
scroll bars. Also the pressed close and zoom boxes, the pressed scroll
arrows, a scroll box mid-drag and a floating window.

| File | Element | Depth | Source | Region | Q |
| --- | --- | --- | --- | --- | --- |
| `color-finder-window-fits-active.png` | Active document window, both scroll bars in the "fits" state (no box, plain track) | color | Finder, Macintosh HD | 48,81,381,217 | MWD 4, 9; CIC "inactive scroll bars" |
| `bw-finder-window-fits-active.png` | Same | 1-bit | Finder | 48,81,381,217 | MWD 1; CIC "B&W scroll bar, window frame and title bar" |
| `color-finder-window-fits-iconview-over-inactive.png` | Active System Folder window over the inactive Macintosh HD window | color | Finder | 8,28,359,264 | MWD 1, 4 |
| `bw-finder-window-fits-iconview-over-inactive.png` | Same | 1-bit | Finder | 8,28,359,264 | MWD 1 |
| `color-finder-list-scrollable-active.png` | List view: disclosure triangles, active scroll bars with boxes (vertical and horizontal) | color | Finder, System Folder | window 8,28,359,264; v-bar 350,64,16,212 | MWD 5; CIC "outline triangle" |
| `color-finder-list-scrollable-active-2.png` | Same, scrolled | color | Finder | same | MWD 5 |
| `bw-finder-list-scrollable-active.png` | Same | 1-bit | Finder | same | MWD 5; CIC "B&W scroll bar" (track pattern, box, arrows) |
| `bw-finder-list-scrollable-active-2.png` | Same, scrolled | 1-bit | Finder | same | same |
| `color-finder-list-scrollable-inactive.png` | Inactive list window (Finder hides its scroll bars) under the active Macintosh HD window | color | Finder | 8,28,359,264 | MWD 1; CIC "inactive scroll bars" |
| `bw-finder-list-scrollable-inactive.png` | Same | 1-bit | Finder | same | MWD 1 |
| `color-two-inactive-windows-desktop-active.png` | Two inactive windows, desktop active | color | Finder | 8,28,421,270 | MWD 1, 4 |
| `bw-two-inactive-windows-desktop-active.png` | Same | 1-bit | Finder | same | MWD 1 |
| `color-finder-iconview-scrollable-both.png` | Icon view with both scroll bars active and scrollable | color | Finder, Control Panels | 8,28,406,208 | MWD 5 |
| `bw-finder-iconview-scrollable-both.png` | Same | 1-bit | Finder | same | same |
| `color-simpletext-document-active.png` | Full-size text document, vertical scroll bar, size box with no horizontal bar | color | SimpleText, "System 7.5 --Read Me" | 2,21,576,443 | MWD 7 (partly), 9 |
| `bw-simpletext-document-active.png` | Same | 1-bit | SimpleText | same | same |
| `color-scrapbook-active.png` | Active no-grow window with a horizontal scroll bar (box at the right end) and size box | color | Scrapbook | 18,42,392,306 | MWD 5 |
| `color-scrapbook-inactive.png` | Same window inactive: Scrapbook dims its scroll bar (hollow arrows, white track) instead of hiding it | color | Scrapbook | same | CIC "inactive scroll bars" |
| `color-scrapbook-closebox-pressed.png` | Close box pressed | color | Scrapbook | box 26,46,11,11 | MWD 2 |
| `color-scrapbook-zoombox-pressed.png` | Zoom box pressed | color | Scrapbook | box 389,46,11,11 | MWD 2 |
| `bw-closebox-pressed.png` | Close box pressed | 1-bit | Finder, Macintosh HD | box 56,86,11,11 | MWD 2 |
| `bw-zoombox-pressed.png` | Zoom box pressed | 1-bit | Finder, Macintosh HD | box 408,86,11,11 | MWD 2 |
| `bw-controlpanel-closebox-pressed.png` | Close box pressed on a control panel window | 1-bit | Monitors | box 109,46,11,11 | MWD 2 |
| `color-scrollarrow-up-pressed.png` | Up scroll arrow pressed | color | Finder list | 350,64,16,16 | CIC "B&W scroll bar" (arrow glyphs) |
| `color-scrollarrow-down-pressed.png` | Down scroll arrow pressed | color | Finder list | 350,259,16,16 | same |
| `bw-scrollarrow-up-pressed.png` | Up scroll arrow pressed | 1-bit | Finder list | 350,64,16,16 | same |
| `bw-scrollarrow-down-pressed.png` | Down scroll arrow pressed | 1-bit | Finder list | 350,259,16,16 | same |
| `color-scrollbox-dragging.png` | Scroll box dragged: dotted outline follows the pointer | color | Finder list | 350,64,16,212 | — |
| `bw-scrollbox-dragging.png` | Same | 1-bit | Finder list | same | — |
| `*-scrollbox-drag-24-below.png` | System Folder's horizontal scroll box dragged, pointer 24 px below the bar (tip at y 314): the outline follows | both | Finder list | bar rows 275-290 | — (snap-back distance) |
| `*-scrollbox-drag-25-below.png` | Pointer 25 px below (y 315): the outline is back over the box | both | Finder list | same | — (snap-back distance) |
| `*-scrollbox-drag-24-above.png` | Pointer 24 px above the bar (y 251): follows | both | Finder list | same | — (snap-back distance) |
| `*-scrollbox-drag-25-above.png` | Pointer 25 px above (y 250): back over the box | both | Finder list | same | — (snap-back distance) |
| `color-floating-appleguide.png` | Floating window (Apple Guide): small close box, dotted drag area, no title; the document window behind stays active | color | Macintosh Guide | 93,94,455,297; title bar 93,94,455,14 | MWD 6 |
| `bw-floating-appleguide.png` | Same | 1-bit | Macintosh Guide | same | MWD 6 |
| `color-floating-closebox-pressed.png` | Floating window close box pressed | color | Macintosh Guide | box 96,96,9,9 | MWD 2, 6 |
| `bw-floating-closebox-pressed.png` | Same | 1-bit | Macintosh Guide | box 96,96,9,9 | MWD 2, 6 |

### Dialogs and alerts

Fixed and movable modal dialogs, a modeless dialog, and the stop and caution
alerts.

| File | Element | Depth | Source | Region | Q |
| --- | --- | --- | --- | --- | --- |
| `color-dialog-standardfile-open.png` | Fixed modal dialog (Standard File Open): pop-up menu closed, scrolling list, default button ring, dimmed buttons, checkbox, divider | color | SimpleText, File > Open… | 90,104,461,196 | CIC "dimmed button frame" |
| `bw-dialog-standardfile-open.png` | Same | 1-bit | SimpleText | same | CIC "dimmed button frame" |
| `color-dialog-standardfile-save.png` | Fixed modal dialog (Save): text field with selected text, radio buttons, dimmed list items | color | SimpleText, File > Save | 140,60,360,254 | — |
| `bw-dialog-standardfile-save.png` | Same | 1-bit | SimpleText | same | — |
| `color-dialog-movablemodal-copy-progress.png` | Movable modal dialog (Finder Copy): title bar, no close box, progress bar | color | Finder, Duplicate of System Folder | 172,72,296,106 | — |
| `color-dialog-movablemodal-copy-progress-2.png` | Same, later in the copy | color | Finder | same | — |
| `bw-dialog-movablemodal-copy-progress.png` | Same | 1-bit | Finder, Duplicate of 42 control panels | 172,72,296,106 | — |
| `bw-dialog-movablemodal-copy-progress-2.png` | Same, later | 1-bit | Finder | same | — |
| `color-alert-caution-savechanges.png` | Caution alert, three buttons, default ring | color | SimpleText, close with unsaved changes | 135,85,370,133 | — |
| `bw-alert-caution-savechanges.png` | Same | 1-bit | SimpleText | same | — |
| `color-alert-stop-pagesetup.png` | Stop alert, one default button | color | SimpleText, Page Setup… with no printer | 118,88,404,120 | — |
| `bw-alert-stop-pagesetup.png` | Same | 1-bit | SimpleText | same | — |
| `color-dialog-modeless-findfile.png` | Modeless dialog (Find File 7.5): close box, striped title, no size or zoom box, pop-up menus, edit field, default button | color | Find File (Apple menu > Find File) | 88,85,463,134 | HIG p.178–181 (figs 6-2 to 6-5) |
| `bw-dialog-modeless-findfile.png` | Same, over an inactive Finder window | 1-bit | Find File | same | HIG p.178–181 |
| `color-alert-findfile-noitems.png` | Alert with the application's own icon instead of note/caution/stop (Find File "No items were found."), over the dimmed modeless dialog | color | Find File, search for "zzqqx" | 150,86,338,148 | — (no stock note alert, see Not captured) |
| `bw-alert-findfile-noitems.png` | Same | 1-bit | Find File | same | — |
| `color-alert-stop-sharing.png` | Stop alert, one button (Sharing… with File Sharing not installed) | color | Finder, File > Sharing… on System Folder | 128,86,384,130 | — |
| `color-alert-caution-emptytrash.png` | Caution alert, Cancel and OK (Empty Trash); full Trash icon on the desktop | color | Finder, Special > Empty Trash… | 128,86,384,130 (the message's line count follows what the Trash holds) | — |
| `color-alert-caution-appletalk.png` | Caution alert, one button (over the Chooser) | color | Chooser, AppleTalk "Active on restart" | 143,113,354,174 | — |
| `color-alert-caution-printerchanged.png` | Caution alert, one button ("You have changed your current printer…") | color | Chooser, close after choosing StyleWriter II | 143,113,354,174 | — |
| `color-chooser-dimmed-default-button.png` | Dimmed default button (OK keeps its ring), icon list with selection | color | Chooser, AppleShare | 88,58,464,312 | CIC "dimmed button frame" |

### Controls

Buttons, checkboxes, radio buttons, text fields, pop-up menus, sliders,
little arrows and disclosure triangles, pressed and at rest. Also the Color
and Monitors control panels.

| File | Element | Depth | Source | Region | Q |
| --- | --- | --- | --- | --- | --- |
| `color-button-pressed-cancel.png` | Push button pressed (inverted) | color | Standard File Open | 450,216,82,20 | CIC "pressed buttons" (MWD 3) |
| `bw-button-pressed-cancel.png` | Same | 1-bit | Standard File Open | same | MWD 3 |
| `color-button-pressed-default.png` | Default button pressed, ring kept | color | Standard File Open | 447,246,88,26 | MWD 3 |
| `bw-button-pressed-default.png` | Same | 1-bit | Standard File Open | same | MWD 3 |
| `bw-button-pressed-dontsave-in-alert.png` | Push button pressed in an alert | 1-bit | SimpleText caution alert | 212,180,88,20 | MWD 3 |
| `color-button-pressed-stop-in-movablemodal.png` | Stop button pressed in the Copy dialog | color | Finder Copy | 391,147,60,20 | MWD 3 |
| `color-checkbox-pressed.png` | Checked checkbox, pressed (2 px outline) | color | Standard File Open | 216,278,12,12 | CIC "checkbox and radio pressed state" |
| `bw-checkbox-pressed.png` | Same | 1-bit | Standard File Open | same | same |
| `color-radio-pressed.png` | Unselected radio pressed (2 px ring), beside a selected radio | color | Save dialog | 384,275,66,12 | same |
| `bw-radio-pressed.png` | Same | 1-bit | Save dialog | same | same |
| `color-textfield-caret.png` | Text field with insertion point | color | Save dialog | 160,276,200,22 | — |
| `bw-textfield-caret.png` | Same | 1-bit | Save dialog | same | — |
| `color-popup-open.png` | Pop-up menu open over its button (pointer off the menu) | color | Standard File Open | 258,119,134,56 | MWD 8 (pop-up shadow) |
| `color-popup-open-highlight.png` | Same, current item highlighted | color | Standard File Open | same | MWD 8 |
| `bw-popup-open.png` | Same | 1-bit | Standard File Open | same | MWD 8 |
| `bw-popup-open-highlight.png` | Same, highlighted | 1-bit | Standard File Open | same | MWD 8 |
| `color-popup-open-views-font.png` | Pop-up menu open with checkmark, placed so the current item covers the button | color | Views control panel | 252,36,155,150 | MWD 8 |
| `bw-popup-open-views-font.png` | Same | 1-bit | Views | same | MWD 8 |
| `color-controlpanel-views.png` | Pop-up buttons (closed), group boxes, checkboxes, radio buttons | color | Views control panel | 152,36,337,258 | — |
| `bw-controlpanel-views.png` | Same | 1-bit | Views | same | — |
| `color-controlpanel-sound-slider.png` | Vertical slider (volume) with ticks, pop-up, list with "fits" scroll bar | color | Sound control panel | 100,43,330,250 | — |
| `bw-controlpanel-sound-slider.png` | Same | 1-bit | Sound | same | — |
| `color-controlpanel-datetime.png` | Edit-text fields, push buttons, radio buttons, checkbox | color | Date & Time control panel | 100,42,372,262 | — |
| `bw-controlpanel-datetime.png` | Same | 1-bit | Date & Time | same | — |
| `color-littlearrows.png` | Little arrows beside the selected hour field | color | Date & Time | 428,100,14,24 | — |
| `bw-littlearrows.png` | Same | 1-bit | Date & Time | same | — |
| `color-littlearrows-up-pressed.png` | Little arrows, up half pressed | color | Date & Time | same | — |
| `bw-littlearrows-up-pressed.png` | Same | 1-bit | Date & Time | same | — |
| `color-disclosure-pressed.png` | Disclosure triangle pressed | color | Finder list | 12,85,11,11 | CIC "outline triangle" |
| `bw-disclosure-pressed.png` | Same | 1-bit | Finder list | same | CIC "outline-triangle fill in B&W" |
| `color-disclosure-expanded.png` | Disclosure triangle expanded, nested rows | color | Finder list | 10,84,14,13 | same |
| `bw-disclosure-expanded.png` | Same | 1-bit | Finder list | same | same; see the note below the table |
| `color-controlpanel-color-standard.png` | Color control panel: Highlight color "Black & White", Window color "Standard" (the setting every color capture was shot with) | color | Color control panel | 100,42,292,128 | MWD 4, 12; CIC "highlight color" |
| `color-popup-open-window-color.png` | Window color pop-up open: Standard, Gold, Green, Turquoise, Red, Pink, Blue, Gray, Black & White, each with its swatch | color | Color control panel | 227,132,146,146 | MWD 12 |
| `color-controlpanel-monitors-256.png` | Monitors: depth list (scrollable), radio buttons, buttons | color | Monitors | 100,42,234,280 | CIC "4-bit color variant" |
| `color-controlpanel-monitors-opened-icon.png` | Same, with the opened Monitors icon in the Finder window behind | color | Monitors | same | CIC "opened-icon pattern" |
| `bw-controlpanel-monitors-bw.png` | Monitors after switching to Black & White | 1-bit | Monitors | same | — |

A note on the disclosure triangles. In these captures the color triangle's
checker fill is `#9999FF`, which no palette slot holds: theme-03 is
`#9999CC`, the tinge of the Standard window color table (`wctb`). The
package draws the fill in its own color, `outlineTriangle.checker`, which is
the custom property `--package-color-outline-triangle-checker`. It is
`#9999FF` in color and white in 1-bit (plan 0018-dbd Batch F-b). So against
the disclosure captures a triangle is AE 0, no pixel different, at both
depths (`_Triangle.scss`).

### System 7.5, the scenes first shot on 7.5.5

These are the scenes that `SCENES_75`, the 7.5 recipe, later took over from
`SCENES`, 7.5.5's recipe. They are `appmenu`, `appmenuhidden`, `viewlist`,
`clockoptions`, `memory`, `stickies`, `menublink`, `tints`, `lockedgetinfo`
and `textfieldtail`, then the depths from Monitors. Their files have 7.5.5's
names without `755`. Each was compared with its 7.5.5 twin in the tag: see
"7.5 against 7.5.5" under
[What the captures settle](#what-the-captures-settle).

| File | Element | Depth | Source | Region | Q |
| --- | --- | --- | --- | --- | --- |
| `*-appmenu-closed.png` | Application menu title, closed: the front application's small icon alone | both | Finder | title 600,0,34,19 | — (App Switcher title) |
| `*-appmenu-open.png` | Same, open: Hide Finder, Hide Others, Show All (dimmed), a separator, the Finder with its small icon, checked | both | Finder | title 600,0,34,19; menu 532,19,108,85 | — (App Switcher title) |
| `*-appmenu-hidden-app.png` | Application menu with Scrapbook in front and the Finder hidden (Hide Others): the Finder's icon dimmed | both | Application menu | 508,18,128,104 | — (hidden application) |
| `*-menu-pulldown-view-checkmark.png` | View menu over Macintosh HD's active window, a checkmark against "by Icon" | both | Finder | 107,19,115,114 | — (1-bit checkmark menu) |
| `*-finder-list-row-selected.png` | List view, Apple Extras selected (its icon clicked): small icon darkened, name inverted; rows 16 px apart (7.5's Views: small list icons) | both | Finder, Macintosh HD by Name | row 52,120,180,16; name 83,121,64,16 | — (Finder list selected row) |
| `*-dialog-clockoptions.png` | Clock Options: dimmed checkboxes, dimmed pop-ups and button, group boxes, default ring | both | Date & Time > Clock Options… | 64,46,513,311 | — (dimmed controls) |
| `*-controlpanel-memory.png` | Memory: a dimmed pop-up and a dimmed horizontal slider | both | Memory | 100,42,355,356 | — (dimmed pop-up and slider) |
| `*-slider-dragging.png` | The Memory panel's RAM Disk slider dragged (RAM Disk on) | both | Memory | 262,300,150,20 | — (slider mid-drag) |
| `*-stickies-notes.png` | Stickies' notes: size boxes on windows with no scroll bars | both | Stickies | full frame | MWD 7 |
| `*-menu-blink-1.png` … `-8.png` | Eight consecutive frames after choosing Clean Up Desktop (nothing selected, so Erase Disk is dimmed) | both | Finder, Special menu | 225,0,95,90 | MWD 10 |
| `color-window-tint-<tint>.png` | Macintosh HD's active window over the Color control panel in each Window color: `gold`, `green`, `turquoise`, `red`, `pink`, `blue`, `gray`, `black-and-white` | color | Color control panel | window 48,81,381,217 | MWD 12 |
| `*-getinfo-locked-running-app.png` | Get Info on SimpleText, locked, while it runs: the Locked box checked and enabled, the Comments box dotted, the memory sizes read-only | both | Finder, Apple Extras > SimpleText | 8,27,243,313 | — (dimmed checked checkbox: not dimmed here) |
| `*-getinfo-locked-in-trash.png` | Get Info on CPU Energy Saver, locked, in the Trash: the Locked box checked and enabled | both | Finder, Trash | 8,27,243,281 | — (dimmed checked checkbox: not dimmed here) |
| `*-textfield-tail-selection.png` | The Save box's name field, "untitled 1" selected from its fourth character ("itled 1"): the highlight from that character's pen position to the field's right edge | both | SimpleText > New, Save… | field 160,275,202,22 | — (tail selection, story 0217-etx) |
| `*-textfield-tail-selection-second.png` | Same, from its second character ("ntitled 1") | both | same | same | — (tail selection) |
| `depth-<depth>.png` | Macintosh HD's active window at `4-grays`, `4-colors`, `16-grays`, `16-colors`, `256-grays`, `256-colors` and `thousands`, each set in Monitors after the 1-bit pass (a corner of Monitors at 592,456) | each | Finder | window 48,81,381,217 | CIC "4-bit color variant" |

### System 7.5.5 (story 0212-rce)

The 7.5.5 set was removed from the tree. It is kept in the git tag
`archive/system7-7.5.5-screenshots`, and the restore command is at the top
of this file. It held 98 files, each PNG the full 640 x 480 frame:

- `color-755-*` at 256 colors
- `bw-755-*` at Black & White
- `755-depth-*` at the other depths
- `755-simple-beep-recording.wav`

The scenes it covered that 7.5 also shows are indexed above, under their
names without `755`. The rest show the Control Strip in its rest, pressed,
collapsed and docked-right states. They are described under
[What the captures settle](#what-the-captures-settle).

## What the captures settle

The findings below were measured from the framebuffer files, so they are
exact pixels. Each is named for the open question it settled or for the
element it describes. The values they settle are also listed one row each,
with the theme value that holds them, in
[the package's `EVIDENCE.md`](../packages/appearance/system7/EVIDENCE.md).

A finding that names a `755` file rests on a capture that is now only in the
git tag `archive/system7-7.5.5-screenshots`. The restore command is at the
top of this file.

- **MWD 1, inactive windows in 1-bit:** the frame stays solid black (1 px),
  the title bar is white with no stripes and no boxes, and the title text is
  solid black, not dithered. The Finder hides an inactive window's scroll
  bars (blank area, no arrows). In color the inactive frame is `#555555`,
  the title bar white and the title text gray.
- **MWD 2, pressed close and zoom boxes:** both depths draw a "starburst"
  (eight short rays from the center) inside the box; in color the box fill
  turns dark. The floating window's small close box draws a smaller
  starburst.
- **MWD 4, color values.** These were measured with the Color control
  panel's Window color set to "Standard" and its Highlight color to "Black &
  White", the 7.5 defaults (`color-controlpanel-color-standard.png`). At 256
  colors the 7.5 Standard window colors are:
  - title bar `#EEEEEE`, with six `#777777` stripes on every other row
  - top highlight `#CCCCFF` and bottom shade `#9999CC`
  - box frame `#333366` and inner shade `#666699`
  - scroll track `#DDDDDD`
  - dimmed menu text `#888888`
  - desktop, a `#666666`/`#AAAAAA` checkerboard

  The Standard tinge is this lavender-gray ramp, not a neutral gray: Gray is
  a separate choice in the pop-up.
- **MWD 12, window tints:** the Color control panel offers Standard, Gold,
  Green, Turquoise, Red, Pink, Blue, Gray and Black & White
  (`color-popup-open-window-color.png`); only Standard was captured.
- **CIC "highlight color":** the 7.5 default Highlight color is "Black &
  White" (black selection, white text).
- **MWD 5, scroll box:** the 7.5 color box has horizontal grip ridges. The
  1-bit box is a plain white box with a black frame, no ridges.
- **MWD 6, utility (floating) window:** the close box is 9x9 px including
  its frame, where the document window's is 11x11. The drag area is not
  stripes but three rows of single dots, one pixel in every 3x3. The dots
  are on rows 4, 7 and 10, counting the frame line as row 0. They are
  `#333333` on `#EEEEEE` in color and black on white in 1-bit. The bar has
  13 rows between the frame line and the line under it, or 15 with both.
- **MWD 8, menu shadows:** pull-downs and hierarchical submenus are alike.
  The shadow column, on the right, starts 3 rows below the menu's top
  border. The shadow row, at the bottom, starts 3 px right of its left
  border. A window's shadow starts 1 row below its top. Pop-up menus are in
  the captures too but were not measured.
- **MWD 11, menu-bar corners:** the rounded screen corners are a 5 px radius
  (black runs of 5, 3, 2, 1, 1 px on the top five rows).
- **CIC "dimmed button frame":** in 1-bit the dimmed button's frame stays solid
  black and only the label is dithered (Eject, Create in Standard File). In
  color the label is gray.
- **CIC "B&W scroll bar":** the active track is a 25% pattern (one black pixel
  in four per row, alternate rows offset by two), not 50%. Arrows are hollow
  outlines; a pressed arrow fills black. The box is white.
- **CIC "default 1-bit desktop pattern":** 50% checkerboard.
- **CIC "checkbox and radio pressed state":** pressed checkboxes and radio
  buttons draw a 2 px outline (both depths).
- **CIC "outline-triangle fill in B&W":** the 1-bit triangle is a hollow
  outline, collapsed and expanded.
- **CIC "inactive scroll bars":** it depends on the application. The Finder
  hides the bars of an inactive window; Scrapbook shows them dimmed (hollow
  arrows, plain track, no box). An active window whose content fits shows
  the arrows and a plain track with no box.
- **CIC "4-bit color variant":** Monitors offers Black & White, 4, 16, 256
  and Thousands, color or gray; 7.5.5's Control Strip lists all of them, and
  each is captured (`depth-*.png`, and 7.5.5's `755-depth-*.png`).
- **Alert layout (HIG p.196, figure 6-21).** In
  `*-755-alert-caution-savechanges.png`, positions are measured from the
  inside of the inner black line, which both depths draw in the same place.
  The frame's lines are black, `#CCCCFF`, `#BBBBBB`, `#666699` and black in
  color, and black, two white and two black in 1-bit.
  - The 32 x 32 icon is 13 rows down and 23 columns in.
  - The message's first ink is column 77, 22 columns past the icon. Its
    capitals start on row 16, three below the icon's top.
  - The default button's frame is 13 pixels from the right and the bottom,
    and Cancel is 13 to its left.
  - Don't Save's frame starts at column 73.

  The two depths are identical, and every figure matches figure 6-21's
  A = 13 and B = 23.
- **Note alert (HIG p.194).** Energy Saver puts up a note alert on a machine
  it does not support, captured as `*-755-alert-note-energysaver.png`. It
  draws the talking-face icon in the stop and caution alerts' frame and
  layout.
- **Control Strip docked right** (`*-755-controlstrip-right.png`): Control
  Strip 1.3.1 moves to the right edge when its tab is Option-dragged there.
  Its parts keep their own art and their light from the top left, in reverse
  order: the tab, slanted the other way, is at the left end and the collapse
  box at the right. The strip is a pixel wider than when docked left. The
  extra pixel is a black line past the collapse box's frame, at the screen's
  last column. The rounded corner is counted from that line: the frame's
  lowest two pixels and one inside it.
- **Pressed Control Strip cell** (`*-755-controlstrip-*-pressed.png`):
  - **In color,** a pressed cell has two pixels of #444444 on the top and
    left, and two of the face, #CCCCCC, on the bottom and right. Its fill is
    #888888, and the two off corners are the fill.
  - **In 1-bit,** the dark edge is the 50% checker and the rest is white.
    Its inner row is a pixel longer than in color: it runs to the face's
    outer column, where color's face takes that pixel.
  - **At rest, in 1-bit,** the strip's shadows and a dimmed arrow's dark
    side are the checker too. In color those shadows are #AAAAAA and
    #888888. The inner shadow starts a pixel sooner than in color: its right
    column is a row higher and its bottom row a column further left. This is
    seen where a cell starts on an even x, at x 60.
  - **At rest,** the strip's outer lower corner is rounded off by three
    black pixels, and the collapse box's inner square is shaded #444444.
  - **The checker's phase** is the screen's, not each cell's: it is black
    where the screen's x + y is even. The cells start at x 29, 60 and 91, a
    pitch of 31, so every other cell starts on an odd x + y.
  - **A pressed collapse box** also redraws its glyph a pixel down and
    right. In color the glyph is darkened: #555555 and #444444 to #222222,
    #CCCCFF to #333366, #888888 to #444444 and white to #777777. In 1-bit it
    is inverted, the ring's inside a solid 6 x 6 black square.
- **Opened icon, unselected** (`*-755-icon-opened-unselected.png`): the
  outline and the 25% pattern are as when selected. The fill is #CCCCFF in
  color, the window color's light lavender, and white in 1-bit.
- **Finder list view, selected row**
  (`*-755-finder-list-row-selected.png`): the icon is darkened in color and
  inverted in 1-bit. Only the name is inverted, white on black at both
  depths. The name is drawn the same in 7.5's
  `*-finder-list-row-selected.png`.
  7.5.5's rows are 18 px apart, with its larger list icon; 7.5's disk lists
  small icons, 16 px apart.
- **Scroll-box snap-back** (`*-755-scrollbox-drag-*.png`, and 7.5's
  `*-scrollbox-drag-*.png`, which agree): the outline follows the pointer up
  to 24 px past the bar's own pixels, on either side, and snaps back over
  the box at 25.
- **Simple Beep** (`755-simple-beep-recording.wav`): an 8-bit square, half
  of each cycle at 127 + amplitude / 8 and half at 127 - amplitude / 8,
  whatever the timbre.
  [The asset inventory](system7-asset-inventory.md) has the comparison.
- **Standard File layout** (`*-755-dialog-standardfile-layout.png`, 7.5's
  `*-dialog-standardfile-open.png`): the folder pop-up is centered over the
  list, and the disk's name with its small icon is at the top right. Then
  comes the button column at the right: Eject, Desktop, a line, Cancel and
  the default Open.
- **A tail selection in a text field** (`*-textfield-tail-selection*.png`,
  and 7.5.5's `*-755-textfield-tail-selection*.png`). Compare
  `*-dialog-standardfile-save.png`, which selects the whole name.
  - The whole line's highlight starts a pixel left of the text's pen
    position: 3 px in from the frame's outer edge, with the text at 4.
  - A selection that starts mid-text is highlighted from its first
    character's own pen position. That is the column after the one TextEdit
    draws its caret in for that offset: the "i" of "untitled" is at 26 and
    the caret at 25, and the "n" is at 12.
  - Both run to 198, inside the two white columns and the frame at 199 to
    201, and are the same at both depths.
  - The rule is the selection's kind, not its offset. A tail can be scrolled
    so that its first character sits at the field's left edge: a browser
    field scrolls sideways, where TextEdit's dialog fields wrap. That tail
    starts at the character's pen position, 4, not at the whole line's 3.
    The package keys this on the core's `data-classicy-selection="tail"`.
- **Application menu title** (`*-appmenu-*.png`, as 7.5.5's
  `*-755-appmenu-*.png`): the front
  application's small icon alone, in a title 34 px wide whose right edge is
  6 px from the screen's.
- **MWD 7, size box without scroll bars:** Stickies' notes
  (`*-stickies-notes.png`; 7.5.5's `color-755-stickies-notes.png`).
- **MWD 12, window tints:** each of the Color control panel's Window colors
  on an active document window (`color-window-tint-*.png`, as 7.5.5's
  `color-755-window-tint-*.png`).
- **7.5 against 7.5.5:** each scene SCENES_75 took over from 7.5.5 draws the
  same pixels in the element's region at both depths, except where a
  disk's state differs:
  - 0 px: the Application menu's title and menu (closed, open, and a
    hidden application in color), the View menu's checkmark, Clock Options,
    the slider mid-drag and the selected row's name highlight. Also the
    menu blink's frames (color, the menu closed). Also every window tint and
    depth, compared at the title bar's ends, the size box corner, the
    vertical scroll bar, the desktop, the menu bar and the desktop icons.
  - Text alone, in four scenes:
    - Memory: "Available on disk" and the version, 54 px.
    - Get Info: the dates, sizes and versions. Its title bar, Comments box,
      memory sizes and Locked box are 0 px.
    - The tail selection: "untitled 1", 19 px.
    - The blink's first two frames in color: Erase Disk is enabled on
      7.5.5, with a disk selected, 41 px.
  - The list view's icons: small icons on 7.5's disk, 16 px rows; larger
    ones on 7.5.5's, 18 px rows.
  - 7.5.5's 1-bit pass opened the wrong Apple menu items once Recent
    Documents had joined the menu, because the color pass's last scene opens
    a document. So `bw-755-scrapbook-*.png` show the Recent Documents
    folder, and `bw-755-appmenu-hidden-app.png` shows the Finder alone, with
    no hidden application. `bw-755-stickies-notes.png` and
    `bw-755-menu-blink-*.png` show SimpleSound's Alert Sounds window, with
    no blink. 7.5's 1-bit captures of those scenes are the first that show
    them.

## Not captured

These were looked for and not captured:

- **A dimmed checked checkbox.** None of 7.5.5's panels tried shows one:
  - Clock Options clears a dimmed sub-option's check. Its "…same number of
    times as current hour" box, checked, reads unchecked once "Chime on the
    hour" is cleared.
  - General Controls, Easy Access, Memory, Energy Saver and Get Info dim
    none that is checked. Get Info was tried on the System file and on the
    Finder.
  - Get Info does not dim the Locked box either, on a locked application
    while it runs or on a locked item in the Trash. These were SimpleText
    and CPU Energy Saver. Both draw the Locked box checked and enabled, in
    black, at both depths: `*-755-getinfo-locked-*.png`, from the script's
    `lockedgetinfo` scene.

  The package's dotted dimmed X rests on the HIG's "dithered to 50 percent
  gray" (p.207).
- **Menu blinking at its own rate** (MWD 10). The emulator posts a frame
  every 100 ms, so the eight frames show the item on and off but not every
  phase.
- **The Control Strip on 7.5.** Its Quadra 650 does not run it, so
  `*-755-controlstrip*.png`, in the tag, stay the only captures.
- **Title clipping and truncation** (MWD 9). The title gap can be measured
  from the window captures.

## How to reproduce

One script makes both sets. Run it from the repository root.

**The 7.5.5 set.** It was removed from the tree. Restore it from the tag, or
make it again with:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5.5
node packages/appearance/system7/bin/capture-references.mjs beep packages/appearance/system7/resources/screenshots/7.5.5
```

The script has three commands:

- **`run`** boots Infinite Mac's "System 7.5.5" disk in the repo's
  Playwright Chromium, headless at 700 x 620 with a device scale factor of
  1. It quits Stickies and plays the recipe, `SCENES` in the script, at 256
  colors, then Black & White, then the other depths. Each scene starts and
  ends on the bare desktop, so scenes can be run alone: `--only <names>`
  runs those whose `<depth>-755-<scene>` name contains one of its
  comma-separated names.
- **`beep`** records Simple Beep from SimpleSound and compares it with the
  package's WAV.
- **`serve <port> <out>`** boots the emulator and takes steps over HTTP, to
  work out a new scene. Its routes are POST `/do` with a JSON list of steps,
  GET `/audio` after a `["record"]` step, GET `/frame`,
  `/scene/<name>/<depth>` and `/quit`.

`serve` answers only a script, such as curl or node, or a URL typed in the
browser. A request a web page sends gets a 403 (`bin/captureSafety.mjs`):
that is one with an `Origin` header, or with a `Sec-Fetch-Site` other than
`none`. A capture's name is letters, digits, `_`, `.` and `-` only, so
`<name>.png` stays in `<out>`.

How it works:

1. An init script keeps the latest `emulator_screen` message (with
   `screen_update_messages=true` the embed posts its framebuffer, RGBA) and
   taps every node connected to the audio destination with a
   ScriptProcessor that keeps the samples while recording.
2. The mouse is driven with `page.mouse` at emulator coordinates plus the
   canvas's `getBoundingClientRect()` origin; the emulated pointer follows
   with a lag, so every move waits 400 ms before a press. Menus and pressed
   controls are shot with the button held, the pointer moved off where that
   keeps them held (a menu stays open), and released where nothing happens.
3. A capture waits for a frame drawn after the last input and writes it out
   through an `OffscreenCanvas` as PNG: the emulator's own 640 x 480 pixels.

**The 7.5 set.** On the "System 7.5" disk, a run takes about 40 minutes:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5 --disk "System 7.5"
```

It was first made by hand, following the Source column. The script's
`SCENES_75` now plays the same recipe. Before its scenes it moves and sizes
Macintosh HD's window to where the captures show it: 48,81, 381 x 217.

Monitors stays open through the whole run. The 7.5 disk's Quadra 650 has no
Control Strip, so the depth is set in Monitors. And Monitors is never
closed, because the emulator crashes when it is, even without a depth
change: it logs `do_get_mem_* out of bounds`, then the tab dies. The script
works around that in three passes:

1. **Color.** The pass opens Monitors last and drags it almost off the
   screen's bottom right. A drag past the screen's inset edge snaps it
   back, so it stops at 620,465.
2. **Black & White.** The pass drags Monitors back, chooses Black & White,
   takes the Monitors captures and drags it away again. So a 48 x 24 corner
   of Monitors shows at 592,456 in every 1-bit capture. No Region above
   includes it.
3. **The other depths.** Each depth in `DEPTHS_75` is set the same way:
   Monitors is dragged back, its depth row and its Grays or Colors button
   are clicked, and it is dragged away again. Then Macintosh HD's window is
   shot, as `depth-*.png`.

A run starts from a fresh disk state, so window positions are deterministic
and the regions above repeat. The Region values were checked against the
scripted run. The 1-bit Label menus, the Apple menu, the Empty Trash alert
and the Copy dialog's Stop button were corrected from it.
