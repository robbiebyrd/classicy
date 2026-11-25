# About this directory

Files in the "Resources" folder are additional sources that may be used as part of a build process, or added for optional use by other developers.

## `screenshots/mac-os-8.1/`

Mac OS 8.1 as Infinite Mac runs it (its "Mac OS 8.1" disk, 640 x 480),
captured from the emulator's own framebuffer with
`packages/appearance/system7/bin/capture-references.mjs serve` (story
0225-ci7). They are the references for Platinum's menu marks and checkbox
check (`src/styles/_marks.scss`) and for the Notification Manager's menu
bar (`docs/AGENT-REFERENCE.md` §4.11). The emulator shows #DDDDDD as
#E7E7E7, #888888 as #A5A5A5, #AAAAAA as #C0C0C0, #999999 as #B3B3B3,
#777777 as #969696, #555555 as #777777 and #444444 as #666666; in the alert
boxes' red rings, the light red #FF9999 as #FFB3B3 (each channel as the
grays) and the dark red as #FF8787, which HIGOS8 Figures 3-6 and 3-8 print
#FF6666.

| File | Shows |
| --- | --- |
| `platinum-81-appmenu-notification.png` | A background Script Editor's notification (`display dialog` after `tell application "Finder" to activate`): the Application menu's ◆ beside Script Editor and ✓ beside the Finder (Charcoal 12's diamond and check) |
| `platinum-81-appmenu-notification-open.png` | The same menu open: the title shows the front application's (the Finder's) own icon |
| `platinum-81-blink-appmenu-open-sheet.png` | Twelve crops of the open Application menu, at six phases of the blink, twice each: the title always the Finder's icon |
| `platinum-81-blink-filemenu-open-sheet.png` | Twelve crops of the Application title with the Finder's File menu open, at six phases (rows), twice each (columns): the blink frozen on the frame it showed |
| `platinum-81-appmenu-order.png` | The Application menu after Scrapbook, Note Pad, Key Caps and Calculator were launched from the Apple menu, in that order, with the Finder and Stickies running from startup: Calculator, Finder, Key Caps, Note Pad, Scrapbook, Stickies, alphabetical as in 8.5, not in launch order (story 0231-8c6) |
| `platinum-81-finder-view-menu.png` | The Finder's View menu: the check in a text-only menu |
| `platinum-81-popup-font.png` | Finder Preferences' "Font for views" pop-up, open: the check in a pop-up menu |
| `platinum-81-finder-preferences.png` | Finder Preferences: "Simple Finder" empty (the box at 154,84) and "Spring-loaded folders" checked (154,128), the Appearance Manager's checkbox and check, each HIGOS8 Figure 2-8's box pixel for pixel |
| `platinum-81-finder-preferences-pressed-empty.png` | The same, the mouse held down on "Simple Finder"'s label (so the pointer is off the box): the pressed empty box, Figure 2-8's pixel for pixel (#999999 shows as #B3B3B3, #444444 as #666666) |
| `platinum-81-finder-preferences-pressed-checked.png` | The mouse held down on "Spring-loaded folders"' label: the pressed checked box, Figure 2-8's pixel for pixel, the check reaching past the box |
| `platinum-81-script-editor-syntax-error.png` | Script Editor's "Syntax Error" box (Apple Extras > AppleScript > Script Editor, a script that does not compile), a movable modal dialog box: its frame is two rings inside the black border, #DDDDDD (shown #E7E7E7) along the top and left and #555555 (shown #777777) along the bottom and right, then white and #999999 (shown #B3B3B3), the inner ring's two far corners #DDDDDD; the title bar white along its top and left, #999999 along its bottom and right (story 0236-2f8). No stock 8.1 application found shows a movable alert box (Figure 3-4's red frame): the Finder's alerts are fixed (Figure 3-5's), and this, the one other alert-like box looked at, is a dialog box |
| `platinum-81-finder-startup-disk-alert.png` | The Finder's fixed stop alert (select Macintosh HD, File > Put Away: "The startup disk cannot be removed from the desktop, because it contains the active system software."), the window's border box at x 133-506, y 87-190: no title bar; inside the black border a ring of #FF9999 (shown #FFB3B3) along the top and left, both far corners included, and #FF6666 (shown #FF8787) along the right and bottom; then white along the top and left and #999999 (shown #B3B3B3) along the right and bottom, that ring's two far corners #FF9999; the face #DDDDDD (shown #E7E7E7); the drop shadow from two pixels in. HIGOS8 p.62, Figure 3-5's frame, pixel for pixel; Platinum's fixed alert draws it (`src/styles/components/_Alert.scss`, `alertFrame.css.test.ts`; story 0236-2f8) |
| `platinum-81-window-drag-start.png` | Note Pad (Apple menu) as it opens: its frame at x 29-260, y 29-326, the menu bar 20 high. The reference for how far a window may be dragged (`src/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal.ts` in the core; the window-core report). The first drag presses its title bar at (70, 39), 41 across the frame and 10 down |
| `platinum-81-window-drag-outline-bottom.png`, `platinum-81-window-drag-released-bottom.png` | The button held with the pointer at (70, 470): the window where it was and its dotted outline at the pointer, its top at y 460; let go there, the window's top is at 460, its title bar the only part on the screen (behind the Control Strip at its left). Let go at y 475 it moved (top 467 from a press 8 down); at y 476 and 479 it did not |
| `platinum-81-window-drag-outline-gone.png` | The button held with the pointer at y 478, within four pixels of the screen's bottom: no outline is drawn, and a release there moves nothing. Back inside the bounds the outline returns and the drag goes on |
| `platinum-81-window-drag-left.png` | From (129, 193), pressed 71 across its frame, and let go at x 4: the window's left edge at -67, most of it off the screen. At x 3 and x 0 it did not move; on the right it moved for a release at x 635 and not at x 636 |
| `platinum-81-window-drag-under-menu-bar.png` | Pressed 10 down its title bar and let go at y 24: the window's top at 14, six rows of its title bar under the menu bar. At y 23 it did not move |
| `platinum-81-window-drag-frame-edge.png` | Dragged by its bottom frame edge up to y 24: only rows 20-26 of the window show, under the menu bar. The bounds are the pointer's, four pixels in from the menu bar and the screen's other edges (`DragWindow`'s bounds rectangle), whatever part of the frame it holds. System 7.5.3 gave the same six numbers (x 4/3, y 24/23, y 475/476) |
| `platinum-81-keyboard-typed.png`, `platinum-81-keyboard-finder-front.png`, `platinum-81-keyboard-back-typed.png` | "ab" typed into Note Pad; the Finder brought forward from the Application menu (Note Pad's window inactive, and an "x" typed went to the Finder); Note Pad brought forward again from the menu and "c" typed with no click: the text reads "abc". The reference for a window's keyboard focus (`ClassicyWindowKeyboardFocus.internal.ts`) |
| `platinum-81-keyboard-title-click-typed.png` | The Finder brought forward by a click on the desktop, then a click on Note Pad's title bar and "d" typed: "abcd" |
| `platinum-81-keyboard-menu-down.png`, `platinum-81-keyboard-after-menu-typed.png` | Note Pad's Edit menu pulled down, its window still the active one; let go off the menu and "e" typed: "abcde". A menu never has the keyboard (`ClassicyMenuKeyboardReturn.internal.ts`) |
| `platinum-81-keyboard-zoom-box-typed.png` | "ab" typed into Note Pad, its zoom box clicked (the window zoomed to the screen), then "c" typed with no other click: the text reads "abc". A click on a title-bar box leaves the keyboard with the text (`src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx` in the core: the boxes take no focus from a press) |

## `screenshots/mac-os-8.5/`

Mac OS 8.5 as Infinite Mac runs it (its "Mac OS 8.5" disk on the Power
Macintosh 9500, 640 x 480), captured from the emulator's framebuffer with a
copy of `packages/appearance/system7/bin/capture-references.mjs serve` whose
embed URL names that machine (story 0231-8c6). This emulator shows #DDDDDD
as #DDDDDD. They are the references for the Application Switcher
(`docs/AGENT-REFERENCE.md` §4.12).

| File | Shows |
| --- | --- |
| `platinum-85-appmenu-order.png` | The Application menu with Calculator, Finder, Note Pad and Stickies open: alphabetical |
| `platinum-85-startup-parade.png` | The last frame of the startup screen before the Finder's menu bar is drawn (the boot recorded every 100 ms, a frame kept whenever the parade's strip changed and the latest one before the bar): the progress bar full and the parade complete, twelve extension icons, none the Application Switcher's, so the switcher keeps out of Classicy's parade (story 0231-8c6) |
| `platinum-85-tearoff-outline.png`, `…-outline-2.png` | Dragging past the menu's bottom: a dotted outline of the menu, centered on the pointer, its bottom at the pointer, the menu still drawn |
| `platinum-85-tearoff-palette.png` | Let go: the palette where the outline was |
| `platinum-85-switcher-palette.png` | The palette: a utility window titled "Applications", close box, zoom and collapse boxes, a bevel button per application with its small icon and name, the front application's held down |
| `platinum-85-switcher-click.png` | A click on Stickies: Stickies in front, its button held down |
| `platinum-85-switcher-no-names.png` | Zoom box: names hidden, no title and no collapse box |
| `platinum-85-switcher-large-icons.png` | Option-click on the zoom box: large icons |
| `platinum-85-switcher-horizontal.png` | Option-Shift-click on the zoom box: buttons across, the drag bar down the left side |
| `platinum-85-switcher-hidden-app.png`, `platinum-85-appmenu-hidden-app.png` | Stickies hidden (Option-click on Finder's button): its icon dimmed in the palette and in the menu |
| `platinum-85-command-tab.png` | Command-Tab with Stickies hidden: Stickies in front and shown at once, Command still held, no overlay |
| `platinum-85-switcher-notification.png` | A background Script Editor's notification: the menu's ◆, and no mark in the palette |
| `platinum-85-switcher-collapsed.png` | The collapse box: the palette collapsed to its title bar |
| `platinum-85-tearoff-reopened.png` | Torn off again after its close box: the options kept |
| `platinum-85-appmenu-modal.png` | A modal dialog up in Script Editor (`display dialog`): the Application menu's title dimmed, and a press on it opens nothing to tear off |
| `platinum-85-command-tab-modal.png` | The same dialog: Command-Tab switches nothing |
| `platinum-85-switcher-modal.png` | The same dialog with the palette torn off: the palette drawn above the dialog, every button dimmed, and a click on Finder's switches nothing |
| `platinum-85-help-switcher.png`, `platinum-85-help-switching.png` | Mac OS Help, "Switching between open programs": the zoom box's options, Command-Tab and Command-Shift-Tab, "You can use AppleScript scripts to change the keyboard shortcuts" |
| `platinum-85-help-shortcut-on.png`, `…-modifier.png`, `…-key.png` | Its "Help me modify the keyboard shortcuts" script: use a shortcut at all, then the modifier (Command, Control or Option), then any single key; the palette drawn over the script's dialog |
| `platinum-85-window-drag-outline.png` | Note Pad's window dragged (from where a drag by its bottom frame edge had left it, under the menu bar): its outline is a band two pixels wide of the 50% checker in XOR (rows 29-30, columns 29-30 and 260-261 for the frame (29,29)-(260,326) with its shadow), lit where x + y is odd, the window itself drawn where it was. 8.1 drew one pixel (`../mac-os-8.1/platinum-81-window-drag-outline-bottom.png`). The reference for the drag outline's pen (`src/styles/components/_Window.scss`, knobs `dragOutline.width`/`tileSize`; the window-core report, round 3) |
| `platinum-85-window-drag-outline-under-menu-bar.png` | The outline held with its top at y 14, under the menu bar: it is cut at the bar's underside (y 20), never drawn over the bar (`ClassicyWindowOutline.scss`'s layer order, under the menu bar) |
| `platinum-85-window-grow-image.png` | Note Pad's grow box held at (400, 305): the window keeps its size, drawn, while GrowWindow's grow image follows the pointer, one pixel of the checker in XOR: the frame with its shadow, and the content region notched around the 15-px grow box (inner lines at x 404 and y 302, the notch from (389, 287)). The reference for the grow image (`grow-outline` and its parts) |
| `platinum-85-first-click-finder-front.png`, `platinum-85-first-click-text.png`, `platinum-85-first-click-typed.png` | Note Pad reading "abcdefghijklmnop", the Finder brought forward (its window active, Note Pad's not); one click in Note Pad's text after "abc": the window comes forward with its insertion point still at the end; "x" typed: "abcdefghijklmnopx". The first click in an inactive window only activates it (HIG7 p.139; `ClassicyWindowFirstClick.internal.ts` in the core) |
| `platinum-85-first-click-icon-before.png`, `platinum-85-first-click-icon.png` | The Finder's exception: with the Applications window inactive, one click on its Utilities icon activates the window and selects the icon (`clickThrough`, which Finder's windows pass for their icon views) |
| `platinum-85-window-zoomed.png` | Note Pad zoomed by its zoom box: frame (3,23)-(635,475), its shadow at x 636 and y 476, three pixels from every edge of the screen and under the 20-row menu bar: the Window Manager's default standard state, "the entire gray region on the main screen, minus a three-pixel border on all sides" (Inside Macintosh: Macintosh Toolbox Essentials, "The Window State Data Record"). 8.1's Note Pad zoomed to (3,29)-(636,476). The reference for `--window-zoom-margin` and the zoom's room (`ClassicyWindow.tsx`) |

## `screenshots/zoom-rects/mac-os-8.5/`

Mac OS 8.5's Finder zooming (the same emulator as `mac-os-8.5/`), frames
read off the canvas with their times in ms (`frames.txt`). The references
for where the zoom rectangles end and begin (`ClassicyZoomRects.ts`'s
`classicyWindowZoomRect`, `docs/AGENT-REFERENCE.md` §4.1, "Zoom
rectangles"; the window-core report, round 3).

| Folder | Shows |
| --- | --- |
| `open-from-desktop/` | Macintosh HD opened from its desktop icon: six rectangles, (500,28)-(583,87), (470,27)-(573,98), (428,27)-(559,114), (369,27)-(540,136), (286,26)-(513,167) and (170,26)-(476,210), heading to the window's whole box, the frame (7,25)-(422,270) with its shadow at x 423 and y 271, not to its content box as 8.1's did (`../mac-os-8.1/open-from-desktop/`) |
| `close-to-desktop-icon/` | The same window closed: the first rectangle is that whole box, (7,25)-(423,271) (frame-006), then the open's rectangles in reverse |

## `screenshots/higos8/`

Figures of the Mac OS 8 Human Interface Guidelines
(`Apple_HIGOS8_1997_Guidelines.pdf`, and its 1996 draft,
`Apple_HIGOS8_1996_Guidelines.pdf`) as the PDFs embed them: 1:1 screen
bitmaps, extracted with `pdfimages -png`. The 1997 PDF prints some figures in
the screen's own palette (Figures 3-6 and 3-8: the window's face #DDDDDD,
the colors Mac OS 8.1 draws) and others in a palette lifted from it, about
v^0.81 (Figures 3-4, 3-5 and 3-7: #DDDDDD printed #E3E4E4, #CCCCCC #D5D5D6,
#999999 #A9A9A9, #FF6666 #FC7D78); the draft prints its own lifted palette
(the face #E4E4E4). So a lifted figure gives the pixels' places, and a
screen figure their colors.

| File | Shows |
| --- | --- |
| `figure-3-4-movable-alert.png` | p.61, Figure 3-4, "A movable alert box" (a caution alert), in the lifted palette: 375 x 132, the window 374 x 131 with its drop shadow. Inside the black border, the title bar (rows 1-20) is beveled white along its top and left and light red (#FDABA9) along its bottom and right, its face (#FED6D5) at the two far corners; a black line (row 21); then two rings around the contents: light red along the top and left (both far corners included) and dark red (#FC7D78) along the right and bottom, then white along the top and left and gray (#A9A9A9) along the right and bottom, that ring's two far corners light red. Figure 3-7 (p.63) is the same image. Platinum's movable alert draws its frame pixel for pixel, in Figure 3-6's colors (`src/styles/components/_Alert.scss`, `alertFrame.css.test.ts`; story 0236-2f8) |
| `figure-3-5-alert.png` | p.62, Figure 3-5, "An alert box" (a fixed, non-movable alert), in the lifted palette: 375 x 111, the window 374 x 110. No title bar: right inside the black border, Figure 3-4's two rings around the contents, pixel for pixel ("a red border around the placard which forms the content region"), as Mac OS 8.1's Finder draws it (`../mac-os-8.1/platinum-81-finder-startup-disk-alert.png`). Platinum's fixed alert draws it (story 0236-2f8) |
| `figure-3-6-note-alert.png` | p.62, Figure 3-6, "A note alert box", a movable alert box in the screen's palette: 375 x 132, Figure 3-4's frame role for role, in the colors Mac OS 8.1 draws: the light red #FF9999, the dark red #FF6666, the inner ring's shadow #999999, the title bar's face #FFCCCC, its stripes six white rows (window rows 4, 6, ... 14, x 5 to the right border - 6) over six #FF6666 rows (5, 7, ... 15, x 6 to the right border - 5), and the window's face #DDDDDD. The reference for Platinum's alert frame and stripe colors (the error red mixed with white 60%, 40% and 80%, `--color-system-04` with black 10%; story 0236-2f8) |
| `figure-3-8-stop-alert.png` | p.64, Figure 3-8, "A stop alert box", in the screen's palette: 375 x 138, the window 374 x 137, Figure 3-6's frame and colors on a taller box |
| `draft-1996-figure-9-movable-alert.png` | The 1996 draft's p.13, Figure 9, "Movable alert box design": a stop alert, 378 x 136 (the window one pixel in from the image's edge). The same frame as Figure 3-4, pixel for pixel, in the draft's palette (#FFACAA, #FF7F7A, #FFD7D6) |
