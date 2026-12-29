# About this directory

Reference material for the Platinum Appearance Package: captures of Mac OS
8.1 and 8.5, icons read from an 8.5 disk, and figures from Apple's
guidelines. It is kept in the repository and is not published with the
package.

Each section below is one folder. It says what the folder holds and how it
was made, then lists each file with what it shows.
[`EVIDENCE.md`](../EVIDENCE.md) cites these files by name.

## `screenshots/mac-os-8.1/`

Mac OS 8.1 as Infinite Mac runs it, from its "Mac OS 8.1" disk at 640 x 480.
The captures are read from the emulator's own framebuffer with
`packages/appearance/system7/bin/capture-references.mjs serve` (story
0225-ci7).

Mac OS 8.5's set, [`screenshots/mac-os-8.5/`](#screenshotsmac-os-85), is
Platinum's reference. These captures are kept for two reasons:

- They show what 8.5 has no capture of: the pressed checkboxes, Apple
  Guide's About Help, a fixed alert with nothing over it, the window drag
  bounds and keyboard focus.
- Tests and notes use them to pin how 8.1 drew a part differently.

This emulator shows grays lighter than they are, about v^0.69. Read a color
off these captures through this mapping:

- #EEEEEE shows as #F3F3F3, #DDDDDD as #E7E7E7, #CCCCCC as #DADADA and
  #BBBBBB as #CDCDCD.
- #AAAAAA shows as #C0C0C0, #999999 as #B3B3B3, #888888 as #A5A5A5 and
  #777777 as #969696.
- #555555 shows as #777777, #444444 as #666666 and #222222 as #3F3F3F.
- In the alert boxes' red rings, the light red #FF9999 shows as #FFB3B3,
  each channel mapped as the grays are. The dark red shows as #FF8787;
  HIGOS8 Figures 3-6 and 3-8 print it #FF6666.

| File | Shows |
| --- | --- |
| `platinum-81-appmenu-notification.png` | A background Script Editor's notification (`display dialog` after `tell application "Finder" to activate`): the Application menu's ◆ beside Script Editor and ✓ beside the Finder (Charcoal 12's diamond and check) |
| `platinum-81-appmenu-notification-open.png` | The same menu open: the title shows the front application's (the Finder's) own icon |
| `platinum-81-blink-appmenu-open-sheet.png` | Twelve crops of the open Application menu, at six phases of the blink, twice each: the title always the Finder's icon |
| `platinum-81-blink-filemenu-open-sheet.png` | Twelve crops of the Application title with the Finder's File menu open, at six phases (rows), twice each (columns): the blink frozen on the frame it showed |
| `platinum-81-appmenu-order.png` | The Application menu after Scrapbook, Note Pad, Key Caps and Calculator were launched from the Apple menu, in that order, with the Finder and Stickies running from startup: Calculator, Finder, Key Caps, Note Pad, Scrapbook, Stickies, alphabetical as in 8.5, not in launch order (story 0231-8c6) |
| `platinum-81-9500-apple-title.png`, `platinum-81-9500-apple-title-dimmed.png` | Mac OS 8.1 on Infinite Mac's Power Macintosh 9500, which draws at true color (#DDDDDD as #DDDDDD, unlike the captures above): the Finder at rest, then the Finder's Page Setup stop alert ("no printer has been selected"), the Apple menu's title dimmed under it. Every changed pixel of the rainbow Apple (x 17-28, 120 pixels in 29 colors) is the high byte of (c * 257 + 65535) / 2, as 8.5's is: the screen's depth, not the release, set the Quadra captures' 4-bit, palette-snapped dimming apart (Platinum's `platinumIconDimming.test.ts`; the 8.5 audit's M10) |
| `platinum-81-9500-control-strip-panel.png` | Mac OS 8.1 on the 9500: the Control Strip control panel, its frame x 95-397, y 39-311 (303 x 273), its contents on #EEEEEE, secondary group boxes (#808080 lines at x 110 and 382), under the Finder's File, Edit, View (dimmed), Special and Help menus (the 8.5 audit's F13) |
| `platinum-81-9500-trash-empty.png` | Mac OS 8.1 on the 9500: the empty Trash on the desktop (x 576-607, y 412-443), its drop shadow opaque #222222, #444444 and #555555 pixels (a 1-bit mask; the 8.5 audit's F10) |
| `platinum-81-finder-view-menu.png` | The Finder's View menu: the check in a text-only menu |
| `platinum-81-popup-font.png` | Finder Preferences' "Font for views" pop-up, open: the check in a pop-up menu |
| `platinum-81-finder-preferences.png` | Finder Preferences: "Simple Finder" empty (the box at 154,84) and "Spring-loaded folders" checked (154,128), the Appearance Manager's checkbox and check, each HIGOS8 Figure 2-8's box pixel for pixel |
| `platinum-81-finder-preferences-pressed-empty.png` | The same, the mouse held down on "Simple Finder"'s label (so the pointer is off the box): the pressed empty box, Figure 2-8's pixel for pixel (#999999 shows as #B3B3B3, #444444 as #666666) |
| `platinum-81-finder-preferences-pressed-checked.png` | The mouse held down on "Spring-loaded folders"' label: the pressed checked box, Figure 2-8's pixel for pixel, the check reaching past the box |
| `platinum-81-script-editor-syntax-error.png` | Script Editor's "Syntax Error" box (Apple Extras > AppleScript > Script Editor, a script that does not compile), a movable modal dialog box: its frame is two rings inside the black border, #DDDDDD (shown #E7E7E7) along the top and left and #555555 (shown #777777) along the bottom and right, then white and #999999 (shown #B3B3B3), the inner ring's two far corners #DDDDDD; the title bar white along its top and left, #999999 along its bottom and right (story 0236-2f8). No stock 8.1 application found shows a movable alert box (Figure 3-4's red frame): the Finder's alerts are fixed (Figure 3-5's), and this, the one other alert-like box looked at, is a dialog box |
| `platinum-81-finder-document-window.png` | The Finder's Macintosh HD window, active, its border box at x 7-358, y 25-169: the frame (black border, a white and #999999 bevel with its two far corners the face, two pixels of #CCCCCC, then the contents' black border in a #999999 and white groove), the title bar twenty rows between the border and the line under it, the stripes on rows 4 to 15 (white rows x 28-135 and 228-320, #777777 rows x 29-136 and 229-321: five pixels after the close box's white line at x 23, five before the zoom box's line at x 326, the dark rows four pixels from the title's ink at x 141-224 on both sides), the boxes an 11-pixel #222222 frame inside a #888888 line and a white one, and the drop shadow from two pixels in (the window-chrome pass) |
| `platinum-81-simpletext-save-changes.png` | SimpleText's "Save changes" box (open a Read Me file, File > New, type, Close), a title-less movable modal dialog box, its border box at x 136-501, y 81-230, over SimpleText's inactive document window: the title bar twenty rows, its one band of stripes on rows 4 to 15, the white rows from five pixels inside the border (x 141) to six short of the far one (x 495), the #777777 rows a pixel to the right (x 142-496); the bar beveled white and #999999, the contents ringed #DDDDDD and #555555, then white and #999999. SimpleText is not Appearance-savvy, so the face is white; the Finder's boxes draw #DDDDDD |
| `platinum-81-about-help-floating-window.png` | Help > About Help: Apple Guide's floating window (HIGOS8 Figure 5-4's), dragged up off the Control Strip, its border box at x 116-464, y 175-338, over the Finder's still-active window: a black border and a one-pixel bevel (white, #999999, the bottom left corner the face) with no ring of face; the drag bar ten rows, the close box against its left end and the zoom and collapse boxes against its right end a pixel apart (each a 10 x 10 footprint: a #888888 line, an 8-pixel #222222 frame, a white line); three rows of raised dots on a 3 x 3 grid between them, a white pixel and #555555 (shown #777777) down and to the right, from two pixels after the close box; the contents' black border in a groove, #999999 and #EEEEEE (shown #F3F3F3), its bottom left corner the light side; the shadow from two pixels in |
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
| `platinum-81-finder-document-window-9500.png` | The same Macintosh HD window on the Power Macintosh 9500 (Infinite Mac's 8.1 on that machine shows #DDDDDD as #DDDDDD: true colors, no display curve; the 8.5 audit's capture `v81-01-hd-active.png`), its border box at x 7-358, y 25-169: each control box a 13-pixel footprint on rows 4-16, a #888888 line along its top and left (the far corners the face), an 11-pixel #222222 frame, inside it a white top left pixel, #CCCCCC along the top row and left column, a stepped diagonal face #999999 to #FFFFFF two diagonals a step, #888888 along the right column and bottom row, then a white line along the right and bottom; the close box's line on column 4, the zoom box R-32 to R-20 (its glyph's lines on row 7 and column 7), the collapse box R-16 to R-4 (its bars on rows 5 and 7). Platinum's boxes draw it (`windowChrome.css.test.ts`) |
| `platinum-81-finder-inactive-window-9500.png` | The Macintosh HD window active over an inactive Apple Extras window (border box x 7-399, y 25-270), true colors: the inactive frame a #555555 border and drop shadow, the bar and the four-pixel ring flat #DDDDDD, the contents' line #555555, the header flat #DDDDDD between #555555 lines, the title #6E6E6E, the scroll bars empty #EEEEEE tracks between #555555 lines, the grow box flat #DDDDDD (the 8.5 audit's `v81-06-hd-active-folder-inactive.png`) |
| `platinum-81-finder-putaway-alert-640x480.png` | The Finder's Put Away of the startup disk: 8.1's fixed stop alert, no title bar, its black border at y 87 (374 × 104 at x 133-506), the stop icon's 16 white pixels outside its lower diagonal edges |
| `platinum-81-date-time-ticking-1.png`, `platinum-81-date-time-ticking-2.png` | Date & Time open, 2.5 s apart: Current time reads 3:03:54 AM, then 3:03:57 AM (the panel ticks; minutes and seconds with a leading zero), Current date 11/25/26 (the default short date, two-digit year) |

## `screenshots/mac-os-8.5/`

Mac OS 8.5 as Infinite Mac runs it, from its "Mac OS 8.5" disk on a Power
Macintosh 9500. The captures are 640 x 480, or 512 x 384 or 1024 x 768 where
a file's name says so, and are read from the emulator's framebuffer. This
emulator shows true color: #DDDDDD as #DDDDDD, with no display curve.

These captures are Platinum's reference (owner, 2026-12-11). Its window
chrome, menus, dialogs, icons, tabs, control panels and
[Application Switcher](../../../../docs/reference/04-12-application-switcher.md)
are measured against them, and [`EVIDENCE.md`](../EVIDENCE.md) cites them.

Every file here is scripted, `date-time/` and `../zoom-rects/mac-os-8.5/`
included. This command recreates the scenes from a fresh boot:

```sh
node packages/appearance/system7/bin/capture-references.mjs run \
  packages/appearance/platinum/resources/screenshots --disk "Mac OS 8.5"
```

Each group of scenes starts from a fresh boot. Run one capture at a time.

If a group fails, the run prints a `capture again: --scenes …` line. Run the
same command with that `--scenes a,b` to take those groups again without the
rest. A retake rewrites those groups' files in place, so one that stops
partway leaves a group part old and part new. Check `git status`, then take
the group again or restore it with `git checkout`.

Six files are hand-made, and are marked so in their rows below. The scripted
run did not rewrite them, and they keep their old bytes:

- `platinum-81-85-stop-icon-sheet.png`
- `platinum-85-icons-color-picker.png`
- `platinum-85-icons-color-picker-2.png`
- `platinum-85-icons-documents.png`
- `platinum-85-icons-documents-desktop.png`
- `date-time/81-date-time.png`

| File | Shows |
| --- | --- |
| `platinum-85-appmenu-order.png` | The Application menu with Calculator, Finder, Note Pad and Stickies open: alphabetical |
| `platinum-85-startup-progress.png` | The startup screen mid-boot (a frame of the boot recorded every 100 ms): "Starting Up..." over the Appearance progress bar, its black frame x 240-399, y 338-349 (160 x 12) in a one-pixel well (#AAAAAA row 337 and column 239, white row 350 and column 400), filled 53 of 158 pixels: ten one-pixel rows #333399 #6666CC #9999FF #CCCCFF #EEEEEE #CCCCFF #9999FF #6666CC #333399 #000055, a #6666CC first column, a second column a step lighter, per-row end shading, a black end line at x 294, then #555555 and #888888 columns and a #BBBBBB track with an #888888 top row and #DDDDDD bottom row and last column (the 8.5 audit's F12; Platinum's `progressBar.css.test.ts` lays its bar out over it) |
| `platinum-85-startup-parade.png` | The last frame of the startup screen before the Finder's menu bar is drawn (the boot recorded every 100 ms, a frame kept whenever the parade's strip changed and the latest one before the bar): the progress bar full and the parade complete, twelve extension icons, none the Application Switcher's, so the switcher keeps out of Classicy's parade (story 0231-8c6) |
| `platinum-85-tearoff-outline.png`, `…-outline-2.png` | Dragging past the menu's bottom: a dotted outline of the menu, centered on the pointer, its bottom at the pointer, the menu still drawn |
| `platinum-85-tearoff-palette.png` | Let go: the palette where the outline was |
| `platinum-85-switcher-palette.png` | The palette: a utility window titled "Applications", close box, zoom and collapse boxes, a bevel button per application with its small icon and name, the front application's held down |
| `platinum-85-finder-document-window.png` | The Finder's Macintosh HD window, active, "Smooth all fonts on screen" off (the Mac OS Default theme), its border box at x 7-422, y 25-270: the control boxes as 8.1 draws them, the proxy icon (16 x 16, bar rows 3-18, four pixels after the left band's dark row, the title three after it), the header strip inside the contents' frame and groove (rows 21 black, 22 white, 23-40 #DDDDDD, 41 #AAAAAA, 42 black; its bevel's top right and bottom left corners the face, 8.1's top right white), the groove's bottom left corner the face (8.1's white) (the scene of the 8.5 audit's `v85-11-hd-active.png`) |
| `platinum-85-finder-inactive-window.png` | The Macintosh HD window active over an inactive Applications window (border x 7, y 25): the inactive frame as 8.1's, the header strip flat #EEEEEE (8.1's #DDDDDD) between #555555 lines, the title and the header's text #777777, the folder's proxy icon drawn half way to white (each channel (c + 255) / 2), an inactive disk window's none (the scene of the 8.5 audit's `v85-14-hd-active-apps-inactive.png`) |
| `platinum-85-guide-floating-window.png` | Apple Video Player's Apple Guide window, a floating window (border box x 89-549, y 94-394): 8.1's About Help window but for three pixels' colors, the dots' shade #777777 (8.1 #555555), the bevel's top right corner the face (8.1 white), the groove's light side white and its bottom left corner the face (8.1 #EEEEEE); a close box and a collapse box, each a 10-pixel footprint with an 8-pixel #222222 frame around a six-pixel stepped face (the scene of the 8.5 audit's `v85-17-guide.png`). Platinum's floating window draws it pixel for pixel (`windowChrome.css.test.ts`) |
| `platinum-85-finder-long-title.png` | The Applications window resized narrower than its title: the title drawn condensed (each glyph's advance a pixel tighter) and truncated with an ellipsis, "Applicatio...", the proxy icon kept (TN1142: "Window titles are now drawn using condensed and truncated text"; the scene of the 8.5 audit's `v85-20-apps-mid.png`) |
| `platinum-85-general-controls-1024x768.png` | The General Controls control panel at 1024 × 768 (the scene of the 8.5 audit's `13-general-controls.png`): its labels in Geneva 9 and its group box titles in Geneva 9 in QuickDraw's bold, with 8.5's revised glyphs, a V-shaped "y" ("system", "improperly") and plain "i" and "l" (8.1 draws a u-shaped "y" and a pixel left of the "i"'s and "l"'s stem tops). Platinum's Geneva 9 strike draws every label and title pixel for pixel (`src/assets/platinumPixelStrikes.test.ts`; the 8.5 audit's A6 and A7) |
| `platinum-85-switcher-click.png` | A click on Stickies: Stickies in front, its button held down |
| `platinum-85-switcher-no-names.png` | Zoom box: names hidden, no title and no collapse box |
| `platinum-85-switcher-large-icons.png` | Option-click on the zoom box: large icons |
| `platinum-85-switcher-horizontal.png` | Option-Shift-click on the zoom box: buttons across, the drag bar down the left side |
| `platinum-85-switcher-hidden-app.png`, `platinum-85-appmenu-hidden-app.png` | Stickies hidden (Option-click on Finder's button): its icon dimmed in the palette and in the menu |
| `platinum-85-command-tab.png` | Command-Tab with Stickies hidden: Stickies in front and shown at once, Command still held, no overlay |
| `platinum-85-switcher-notification.png` | A background Script Editor's notification: the menu's ◆, and no mark in the palette |
| `platinum-85-switcher-collapsed.png` | The collapse box: the palette collapsed to its title bar |
| `platinum-85-tearoff-reopened.png` | Torn off again after its close box: the options kept |
| `platinum-85-apple-title.png`, `platinum-85-apple-title-dimmed.png` | The Finder at rest, then its Page Setup stop alert: the Apple menu's and Application menu's titles dimmed under it. Every changed pixel of the rainbow Apple (x 17-28, 120 pixels in 29 colors, #444444 to #A2A2A2, #00BB00 to #7FDD7F) is the high byte of (c * 257 + 65535) / 2, halfway to white on QuickDraw's 16-bit components, Platinum's dimming rule (`platinumIconDimming.ts`; the 8.5 audit's M10) |
| `platinum-85-control-strip-panel.png` | Control Strip 2.0, an application in 8.5 (TN1142): the same controls and words as 8.1's, its frame x 166-472, y 56-331 (307 x 276), its contents on white #FFFFFF (group lines at x 182 and 454), under its own File, Edit and Help menus with the Application menu titled "Control Strip". Classicy's Control Strip panel draws its contents on the window's document face, white (the 8.5 audit's F13) |
| `platinum-85-control-strip-module-pressed.png` | The Control Strip's first module held, its menu open and the pointer moved off the menu. The cell is at x 29-58, y 457-478, and the menu covers its top three rows. Two pixels of #404040 on the left, two of #C0C0C0 on the right and the bottom, a #808080 face; the module's icon is unchanged |
| `platinum-85-control-strip-collapse-pressed.png` | The strip's collapse box held, the pointer's tip on the box's last pixel (13, 478) so that the arrow hides none of it. The cell is at x 1-13, y 457-478: two pixels of #404040 on the top and left, two of #C0C0C0 on the right and bottom, a #808080 face, and the face color in the top right and bottom left corners. The box's glyph is drawn darker |
| `platinum-85-push-button-pressed.png` | Date & Time's Set Time Zone button held, the pointer's tip in its bottom right corner. The button is at x 360-478, y 220-239. Inside the black frame: #444444 then #555555 along the top and left, #777777 then #888888 along the bottom and right, a #666666 face and a white title |
| `platinum-85-default-button-pressed.png` | Date Formats' default button, OK, held the same way. Its ring is as at rest: a black line, then #DDDDDD and #AAAAAA along the top and left and #AAAAAA and #777777 along the bottom and right. Inside the frame it is a held push button: #444444 then #555555, #777777 then #888888, a #666666 face and a white title |
| `platinum-85-trash-empty.png`, `platinum-85-trash-full.png` | The Trash, empty and full, on the desktop's #9999CC (x 576-607, y 412-443): the can drawn as 8.1's, its shadow translucent (an 8-bit mask, TN1142's Icon Services), the desktop under it darkened to #757599, #8484AE, #3F3F4C and so on. Platinum's `art/trash-empty.webp` and `trash-full.webp` carry 8.5's alpha, solved per pixel from these and the `platinum-85-icons-desktop*` captures below (`platinumIconShadows.test.ts`; the 8.5 audit's F10) |
| `platinum-85-folder-icon-view.png`, `platinum-85-folder-list-view.png` | The generic folder ("Web Pages") at 32 px in an icon view over white (x 179-210, y 200-231) and at 16 px in a list view over the sorted column's #DDDDDD (x 35-50, y 223-238): a navy outline, shaded faces and a soft graded shadow. The core's `folders/directory.png` and Platinum's `art/folder-small.webp` are these icons, their alpha solved per pixel from the `platinum-85-icons-hd*` captures below, over two backgrounds each (the 8.5 audit's F10) |
| `platinum-85-icons-system-folder.png`, `-system-folder-2.png`, `-system-folder-buttons.png`, `-system-folder-buttons-2.png`, `-system-folder-buttons-3.png` | The System Folder in icon view over a Finder window's white, top and bottom, and in button view, each icon on the buttons' flat #CCCCCC face: Clipboard, System, System Resources (the Finder's icon too), Apple Menu Items, Extensions, Fonts, Preferences and PrintMonitor Documents. With two flat backgrounds a pixel's alpha and color are solved, not inferred: each of these icons has an 8-bit mask and a graded shadow (inks near #222222 for the folders and System Resources, #444444 for the Clipboard and the System suitcase), and the core's `clipboard.png`, `folders/suitcase-system.png` (and its `suitecase-system.png` twin), `system-resources.png` and the six `folders/folder-*.png` are 8.5's, solved from these (integration review G round 5, findings 4 and 5) |
| `platinum-85-icons-hd.png`, `-hd-buttons.png`, `-hd-small.png`, `-hd-list.png` | Macintosh HD in icon view over white, in button view over #CCCCCC, with small (16 px) icons over white and in list view over the sorted column's #DDDDDD: the System Folder and the plain folder ("Web Pages"), 32 px and 16 px, each with a graded shadow (`folders/folder-system.png`, `folders/directory.png`, Platinum's `art/folder-small.webp`) |
| `platinum-85-icons-preferences.png`, `-preferences-desktop.png` | The Preferences folder in icon view over white, and a copy of "Apple Menu Options Prefs" on the desktop's #9999CC (x 585-616, y 248-279): 8.5's generic preferences document, its shadow graded (`files/preferences.png`) |
| `platinum-85-icons-desktop.png`, `-desktop-buttons.png`, `-desktop-trash-full.png`, `-desktop-trash-full-buttons.png` | The desktop in icon view (#9999CC) and button view (#CCCCCC), the Trash empty and then full: the Trash's alpha over two backgrounds (`art/trash-empty.webp`, `art/trash-full.webp`) |
| `platinum-85-icons-extensions.png`, `-extensions-2.png`, `-extensions-3.png`, `-extensions-buttons.png`, `-extensions-buttons-2.png`, `-extensions-buttons-3.png`, `-apple-menu-items.png`, `-apple-menu-items-buttons.png`, `-applications.png`, `-applications-buttons.png`, `-control-panels.png`, `-control-panels-buttons.png` | Extensions, Apple Menu Items, Applications and Control Panels in icon and button views: AppleShare, Apple Guide, Apple Built-In Ethernet, Contextual Menu Extension, FM Radio Extension, SystemAV, Time Synchronizer, Sherlock, Network Browser, QuickTime Settings and Internet still have 1-bit masks in 8.5, their dark pixels their own opaque shadow: the core's art is 8.5's, pixel for pixel over both backgrounds (AppleShare's mask gains one white pixel at 29,2) |
| `platinum-85-icons-empty-trash-alert.png`, `-color-picker.png`, `-color-picker-2.png` | The Empty Trash caution alert (its icon at x 156-187, y 100-131 on #DDDDDD) and the Color Picker's list of pickers on white (Crayon Picker at 100,151; HTML Picker at 100,210; the two Color Picker files are hand-made, captured before the scripted set and kept as they were): 1-bit, as the core's `warn.png`, `colors/picker-crayon.png` and `colors/picker-hex.png` draw them |
| `platinum-85-icons-extensions-generic.png`, `-extensions-generic-buttons.png`, `-extensions-printinglib.png`, `-extensions-quicktime.png`, `-extensions-quicktime-buttons.png`, `-extensions-sound-manager.png`, `-extensions-sound-manager-buttons.png` | The Extensions folder, the rest of it, in icon view over white and button view over #CCCCCC (integration review G round 6): the generic extension (Apple CMM 2 at 56,264 over white; the same art at 312,80 in button view), PrintingLib (56,398; 56,155), QuickDraw 3D (56,92; 56,241), QuickTime (184,156; 184,326), QuickTime MPEG Extension (312,156; 312,326) and Sound Manager (312,106; 312,125). All six have 1-bit masks in 8.5. The core's `extension.png`, `extensions/quickdraw.png`, `extensions/quicktime.png`, `extensions/quicktime-mpeg.png` and `extensions/sound-manager.png` drew later or other art (Mac OS 9's blue QuickTime Q, a 3D speaker, a taller puzzle piece) and are now 8.5's, solved from these; `printer.png` is PrintingLib's art without its LIB label (x 5-12, y 15-19), every other pixel 8.5's |
| `platinum-85-icons-fonts.png`, `-fonts-buttons.png` | The Fonts folder in icon view over white (Chicago at 159,136) and button view over #CCCCCC (Chicago at 159,164): every item is a TrueType font suitcase, its "A" on the suitcase and its shadow graded. The core's `folders/suitcase.png` (the plain suitcase, 8.1's art, which 8.5's Fonts folder does not show) is now this icon |
| `platinum-85-icons-system-suitcase.png`, `-system-suitcase-buttons.png` | The System suitcase opened, in icon view over white (the sound Droplet at 174,200) and button view over #CCCCCC (174,251): 8.5's sound file, its shadow graded (`files/sound.png`) |
| `platinum-85-icons-documents.png`, `-documents-desktop.png` | A new ResEdit file with no icon of its own (the Finder's generic document) and a duplicate marked Stationery Pad in Get Info (the generic stationery), in Macintosh HD's icon view over white (309,212 and 367,129) and on the desktop's #9999CC (468,290 and 472,387); both files are hand-made, captured before the scripted set and kept as they were: 8.5 draws both with a gradient fill and a graded shadow (`files/file.png`, `files/stationary-black.png`) |
| `platinum-85-appmenu-blink-name.png`, `platinum-85-appmenu-blink-request.png` | A background Script Editor's Notification Manager request (`display dialog` after `tell application "Finder" to activate`) blinking over the Application menu's title, two consecutive frames: the Finder's icon (x 561-576) and name (ink 582-620) in its 555-628 title, then Script Editor's 1-bit icon alone at x 584-599, centered in the unchanged title; outside x 561-620 the two frames are the same, so the grip and the clock do not move (the 8.5 audit's F1) |
| `platinum-85-appmenu-modal.png` | A modal dialog up in Script Editor (`display dialog`): the Application menu's title dimmed, and a press on it opens nothing to tear off |
| `platinum-85-command-tab-modal.png` | The same dialog: Command-Tab switches nothing |
| `platinum-85-switcher-modal.png` | The same dialog with the palette torn off: the palette drawn above the dialog, every button dimmed, and a click on Finder's switches nothing |
| `platinum-85-help-switcher.png`, `platinum-85-help-switching.png` | Mac OS Help, "Switching between open programs": the zoom box's options, Command-Tab and Command-Shift-Tab, "You can use AppleScript scripts to change the keyboard shortcuts" |
| `platinum-85-help-shortcut-on.png`, `…-modifier.png`, `…-key.png` | Its "Help me modify the keyboard shortcuts" script: use a shortcut at all, then the modifier (Command, Control or Option), then any single key; the palette drawn over the script's dialog |
| `platinum-85-window-drag-outline.png` | Note Pad's window dragged (from where a drag by its bottom frame edge had left it, under the menu bar): its outline is a band two pixels wide of the 50% checker in XOR (rows 29-30, columns 29-30 and 260-261 for the frame (29,29)-(260,326) with its shadow), lit where x + y is odd, the window itself drawn where it was. 8.1 drew one pixel (`../mac-os-8.1/platinum-81-window-drag-outline-bottom.png`). The reference for the drag outline's pen (`src/styles/components/_Window.scss`, knobs `dragOutline.width`/`tileSize`; the window-core report, round 3) |
| `platinum-85-window-drag-outline-under-menu-bar.png` | The outline held with its top at y 14, under the menu bar: it is cut at the bar's underside (y 20), never drawn over the bar (`ClassicyWindowOutline.scss`'s layer order, under the menu bar) |
| `platinum-85-window-grow-image.png` | Note Pad's grow box held, the pointer at (400, 305): the window keeps its size, drawn, while GrowWindow's grow image follows the pointer, one pixel of the checker in XOR: the frame with its shadow (outer lines at x 410 and y 315), and the content region notched around the 15-px grow box (inner lines at x 404 and y 309, the notch from (389, 294)). The reference for the grow image (`grow-outline` and its parts) |
| `platinum-85-first-click-finder-front.png`, `platinum-85-first-click-text.png`, `platinum-85-first-click-typed.png` | Note Pad reading "abcdefghijklmnop", the Finder brought forward (its window active, Note Pad's not); one click in Note Pad's text after "abc": the window comes forward with its insertion point still at the end; "x" typed: "abcdefghijklmnopx". The first click in an inactive window only activates it (HIG7 p.139; `ClassicyWindowFirstClick.internal.ts` in the core) |
| `platinum-85-first-click-icon-before.png`, `platinum-85-first-click-icon.png` | The Finder's exception: with the Macintosh HD window inactive (the Applications window in front), one click on its Utilities icon activates the window and selects the icon (`clickThrough`, which Finder's windows pass for their icon views) |
| `platinum-85-window-zoomed.png` | Note Pad zoomed by its zoom box: frame (3,23)-(635,475), its shadow at x 636 and y 476, three pixels from every edge of the screen and under the 20-row menu bar: the Window Manager's default standard state, "the entire gray region on the main screen, minus a three-pixel border on all sides" (Inside Macintosh: Macintosh Toolbox Essentials, "The Window State Data Record"). 8.1's Note Pad zoomed to (3,29)-(636,476). The reference for `--window-zoom-margin` and the zoom's room (`ClassicyWindow.tsx`) |
| `platinum-85-view-menu.png` | The Finder's View menu held open over the active Macintosh HD window, its border x 109-287, y 19-182. Its items are "as Icons" (checked), "as Buttons" and "as List", a divider, "as Window" (checked) and "as Pop-up Window", a divider, "Clean Up", "Arrange" and "Reset Column Positions" (dimmed), a divider, and "View Options…". The dividers' lines are at y 70, 108 and 162. No item has a command key |
| `platinum-85-popup-window-open.png` | Macintosh HD as an open pop-up window, docked at the screen's bottom edge right of the Control Strip. The window's border box is x 169-580, y 255-479 (412 x 225, the tab not counted), and the tab's is x 309-432, y 236-255, its last row on the window's top line. **Frame**, from the outside in: the top is #000000 (255), white (256), two rows of #CCCCCC (257-258), #AAAAAA (259) and #000000 (260); the left is #000000 (169), white (170), #AAAAAA (171) and #000000 (172); the right is #000000 (580), #999999 (579), #EEEEEE (578) and #000000 (577), with a #444444 shadow at x 581 from y 257 down. There is no bottom frame: the scroll bar's black line is on the screen's last row. The header strip inside it is the document window's, white on row 261 and column 173, #DDDDDD, #AAAAAA on row 280 and column 576, black on row 281. **Tab**: a #000000 outline whose top corners are cut (top line x 311-430, one pixel at 310 and 431 on row 237, sides from row 238), white inside it along the top (row 237) and left (column 310, and 311 on row 238), #999999 along the right (column 431, rows 238-254) and on row 255 where it meets the window, a flat #CCCCCC fill, and a #444444 shadow at x 433, rows 240-254. The icon's 16-pixel box is x 316-331, y 239-254; the title's first ink is at x 336, its last at 419, its baseline on row 249. **Corner handles**: two 12 x 12 boxes in the header strip, x 175-186 and x 563-574, y 263-274, mirror images. Each is drawn in diagonal lines over the strip's #DDDDDD, one at every second pixel of a row from the long diagonal to the corner: #555555, white, #777777, white, #777777, white. Where the scroll bars meet there is no grow box but a blank square, x 563-576, y 465-478: #CCCCCC, white along the top and left, #999999 along the bottom and right |
| `platinum-85-popup-window-closed.png` | The same window closed by a click on the desktop: its tab alone, x 309-432, y 461-479, 19 rows on the screen's bottom edge. The rows are the open window's tab above its foot (236-254), pixel for pixel, the icon's box at y 464-479 and the title's baseline on row 474. The title stays black though the window is not active |
| `platinum-85-popup-window-drag.png` | Macintosh HD as a document window (border box x 194-609, y 89-334) dragged by its title bar to the screen's bottom edge, the button still held. The outline is no longer the window's but a tab's: x 303-448, from y 466 down, two pixels wide in the 50% checker, its corners cut, centered on the pointer. The window itself is drawn where it was |
| `platinum-85-popup-window-dropped.png` | The button let go: the window is docked and closed. Its tab is at x 309-432, y 461-479, the same pixels as in `platinum-85-popup-window-closed.png`; only the disk's icon, still selected on the desktop, tells the two captures apart |
| `platinum-85-popup-drag-window-459.png`, `platinum-85-popup-drag-window-460.png` | Macintosh HD as a document window (border box x 7-422, y 25-270), grabbed at (300, 35) and dragged down, the button held: the pointer at (366, 459), then one pixel lower. At 459 the outline is the window's own, its top line on rows 449-450, x 73-489. At 460, 20 pixels above the screen's bottom, it is an open pop-up window's: the tab x 294-439 from row 447, centered on the pointer, and the body from row 466, its right line at x 486-487. On a 768-high screen the change is at 748. Let go from there down, the window docks closed |
| `platinum-85-popup-drag-tab-slide.png` | The closed tab (x 300-423, y 461-479) pressed at (366, 470), moved right to x 440 and then up to y 300, the button held. Having gone sideways first it only slides: the outline is the tab's alone, on the edge, x 374-498 from row 461, moved by the pointer's 74 pixels, however high the pointer is |
| `platinum-85-popup-drag-tab-lift.png` | The closed tab (x 310-433) pressed at (376, 470) and moved straight up to y 350. The outline is the open pop-up window's, lifted out of the edge by the pointer's 120 pixels: the tab from row 341, x 310-434, the body from row 360, x 170-582, down to the screen's foot. Let go here, the window is docked and open at that height until it is closed |
| `platinum-85-popup-drag-tab-246.png`, `platinum-85-popup-drag-tab-245.png` | The same drag at y 246 and one pixel higher. At 246 the tab's outline starts on row 237, one below the open window's place at its full height (236), and is still a pop-up window's. At 245 it is a document window's: x 168-584, its top line on rows 239-240. The change is tied to the window's own height, not to the pointer's: for a window 64 pixels taller it comes with the tab's top at 172. Once it is a document window's the outline stays one until the pointer is 20 pixels from the bottom again |
| `platinum-85-finder-putaway-alert-640x480.png` | The Finder's Put Away of the startup disk at 640×480: a movable alert box with no title, its red striped title bar and line above the content, window 374 × 125 at (133, 66), the content's black line at y 87 where 8.1's fixed box sits (`layout.window.finderAlerts: "finderMovable"`); under it Figure 3-5's two rings around the contents, #FF9999 (top and left, both far corners) and #FF6666, then white and #999999 (far corners #FF9999), on the #DDDDDD face; OK the default button, its column x 443 rows 155-180 (`windowChrome.css.test.ts`) |
| `platinum-85-finder-putaway-alert-1024x768.png` | The same at 1024×768: window at (325, 138), the content's line at y 159 |
| `platinum-85-finder-empty-trash-alert-640x480.png` | Special ▸ Empty Trash…: the same movable alert box |
| `platinum-85-finder-empty-trash-alert-dragged.png` | The same alert dragged by its title bar to (160, 171): it moves |
| `platinum-81-85-stop-icon-sheet.png` | Hand-made (a sheet cut from 8.1 and 8.5 captures, kept as it was): the stop icon, 8.1 (left) and 8.5 (right), enlarged: 8.5 draws the 16 pixels outside its lower diagonal edges transparent, the face showing through (`assets/img/icons/system/error.png`) |
| `platinum-85-pagesetup-alert.png` | Page Setup with no printer: the Finder's movable alert box at y 66, the menu bar under it |
| `platinum-85-pagesetup-alert-apple-menu.png` | Under it, the Apple menu held open: the title and every item dimmed |
| `platinum-85-pagesetup-alert-help-menu.png` | Under it, the Help menu held open: Help Center and Mac OS Help dimmed, the balloon toggle enabled |
| `platinum-85-pagesetup-alert-application-menu.png` | Under it, the Application menu held open: its title and Hide Finder and Hide Others enabled, as under a movable dialog (`ClassicyModalMenus.ts`) |
| `platinum-85-finder-menu-bar.png` | The Finder's menu bar (smoothing off): title ink at File 44, Edit 79, View 115, Special 160, Help 219, a pixel right of 8.1's; the Apple icon at 17-28 (`menu.firstTitleLeft`, `menuBar.appleTitleStart`/`appleTitleEnd`, `menu.imageSize`); the bar's rows: white (0), the face (1-17), #999999 (18), black (19), as 8.1's |
| `platinum-85-file-title-open.png` | File held open: its highlight box at x 37-71, 6 px clear of the text each side, abutting its neighbors' (Apple 9-36, Edit 72-108, …); the title's highlight #6666CC (row 0), #333399 (1-17), #000088 (18) over the black line (19); the first item highlighted: #6666CC top row and left column (38), #333399 face, #000088 right column (189), rows 20-35; rows 16 px apart, the divider's line at 102 in a 6 px slot (`menu.rowHeight`, `dividerHeight`, `dividerTop`) |
| `platinum-85-edit-menu.png` | The Finder's Edit menu: titles 22 px inside the left black border, the command keys' last ink 16-17 and the widest title's 13 from the right one, dimmed items #777777 (`menu.textInset`, `textEnd`, `shortcutEnd`) |
| `platinum-85-apple-menu.png` | The Apple menu: small icons at border+19..+34, titles after them at +40/41, the submenu triangle 6 × 11 with its apex 7 px from the right border (`menu.imageInset`, `imageTextInset`, `arrowEnd`); rows with an icon 18 px apart, the icon a row in (`menu.imageRowHeight`) |
| `platinum-85-control-panels-submenu.png` | The Control Panels submenu, too long for the screen: its ▼ indicator, 11 × 6, its base at border+19..+29, rows 6-11 above the bottom border (`menu.scrollArrowInset`, `scrollArrowEdge`) |
| `platinum-85-control-panels-submenu-scrolled.png` | The same, scrolled: its ▲ on rows 6-11 below the top border |
| `platinum-85-appearance-themes.png`, `platinum-85-appearance-fonts.png` | The Appearance control panel (its window at (161, 68)) with Themes chosen, then Fonts: its six tabs foot to foot from x 171 to 607 (72, 101, 57, 74, 62 and 71 wide), their top line on row 100 and the pane's frame on row 121. A tab's outline is black: its top line starts ten columns in from each end whatever the tab's width, the corners are rounded and the sides lean out a column every three rows. The first pixel of each step is #222222 on the left, and on the right #222222 on the chosen tab and #333333 on the others; the left foot is #222222 on the chosen tab alone. Inside the outline the chosen tab is #EEEEEE in #CCCCCC and white rings and runs into the pane; the others are #CCCCCC in #CCCCCC and #DDDDDD rings, the frame's black line under them. The pane's frame is the box x 166-631, y 121-400 (its side and bottom lines are the black line inside the window's frame): inside it #CCCCCC then white along the top and left, #999999 then #BBBBBB along the right and bottom, on a #EEEEEE face. The window's face around the control is #DDDDDD (Platinum's `components/_Tabs.scss` and `_AppearanceManager.scss`; `styles/tabs85.css.test.ts` compares every pixel of the tabs outside their labels, and the pane's rings, with both) |
| `platinum-85-views-font-popup.png` | Views control panel's Font pop-up, open: its rows and indicator as the pull-downs' (titles at border+22) |
| `platinum-85-edit-title-open-under-alert.png` | Edit pulled down under Stickies' fixed alert (its border box x 136-501, y 86-214, the menu over its top left): the dimmed title's text white on the highlight (8.1 drew it #9999FF) |
| `platinum-85-nav-save.png` | Navigation Services' Save (Sherlock's Save: Find): 429 × 293 at (105, 103), centered under the menu bar; the Location pop-up, the Shortcuts, Favorites and Recent buttons, the list (Name, Date Modified), Name:, New, the message, the divider, Help, Cancel and Save; the source of Platinum's `nav-*.webp` button art (`fileDialog.kind: "navigation"`, `navDialog` knobs) |
| `platinum-85-nav-open.png` | Navigation Services' Open (Sherlock's Open: Find): 429 × 287 at (105, 106); disclosure triangles, the first row selected, Show: and the message; the source of the grip art (`nav-grip.webp`) |
| `platinum-85-nav-choose-file.png` | Appearance's Choose a File (Place Picture): Show Preview, no Show pop-up |
| `platinum-85-nav-save-resized.png` | Save moved and grown 80 × 30: the list grows, Date Modified widens to "3/15/23, 11:21 PM"; reopened, it comes back at that rect |
| `platinum-85-nav-new-folder.png` | Command-N in Save: the New Folder dialog, "untitled folder" filled in and selected, Cancel and Create |
| `platinum-85-nav-shortcuts.png` | The Shortcuts menu: Desktop ⌘D, Network, Connect to Server…, the volumes, Eject Disk dimmed |
| `platinum-85-nav-favorites.png` | The Favorites menu: Add to Favorites, Remove From Favorites… |
| `platinum-85-nav-location.png` | The Location pop-up open: the folder shown, checked, its enclosing folders, the Desktop |
| `platinum-85-nav-open-sorted-by-date.png` | Open sorted by Date Modified (its header dark, its column shaded) |
| `platinum-85-nav-recent-enabled-512x384.png` | Appearance's Choose a File (Place Picture) at 512×384 after a picture was chosen: the Recent button enabled, its clock in color (the source of `nav-recent.webp`) |
| `platinum-85-nav-disclosed-512x384.png` | The same dialog with 3D Graphics disclosed: its items' icons and names 20 px right of the folder's (`navDialog.rowIndent`) |
| `platinum-85-menu-bar-crowded-512x384.png` | Graphing Calculator at 512×384: its titles at the Finder's places, not condensed, and the Application menu's title its icon alone, its name dropped where the bar has no room for it (W19) |
| `platinum-85-menu-bar-simpletext-512x384.png` | SimpleText at 512×384: seven titles at the Finder's places and the Application menu's icon and name, which fit |

The rows from `platinum-85-finder-putaway-alert-640x480.png` on recreate the
scenes of the Mac OS 8.5 audit of the shell track (feature review,
2026-11-25). Platinum follows 8.5 where 8.5 has the feature, and 8.1 where it
does not (owner, 2026-11-25).

## `mac-os-8.5-icons/`

Mac OS 8.5's own icon resources. They were read from a disk image, not
captured from the emulator, which presents no CD, floppy or file server
(integration review G round 7).

**Where they came from.** Infinite Mac's "Mac OS 8.5 HD" disk is the 200 MB
HFS image its emulator boots. It was fetched as the site serves it, in
256 KiB chunks from `https://infinitemac.org/Disk/<chunk>.chunk`, and read
with machfs 1.3 and macresources 1.2.

**How its chunks are listed.** The emulator page's main script imports a
module named `Mac OS 8.5 HD.dsk-<hash>.js`. It holds the disk's size, its
chunk size and one string of 800 chunk names in disk order, separated by
periods. An empty name is a chunk of zeros, which the site does not serve: 345
of the 800 are.

**How each is decoded.** Each file is a 32 x 32 RGBA PNG, decoded as 8.5's
Icon Services draws it. Where the icon has an `icns` family, it is that
family's `il32` image (RLE, per channel) with its 8-bit `l8mk` mask.
Otherwise it is the `icl8` image in the 8-bit system palette, with its
`ICN#` mask: the family's own two where it has no `il32`, as with many in
System Resources, else the two resources of that ID.

**Where 8.5 keeps them.** The generic icons live in System Resources, new in
8.5, as `icns` under the System file's IDs. The System file keeps 8.1's
`ICN#`/`icl8` of the same ID, which the core's old CD-ROM, floppy, RAM disk
and file server art matched pixel for pixel. The special folders' old art
was not their 8.1 resource but other art in 8.5's colors. The 1-bit rows
below come from the files the Resource column names.

**How they are checked.** Every resource fork on the disk was searched for
the core's other 1-bit icons, as `ICN#`/`icl8` and as `icns`. In
`platinumIconShadows.test.ts`, `FROM_RESOURCES` compares each file below with
the core art it names, and `NO_85_CAPTURE` lists the icons with no match on
the disk. The files `bin/systemIcons85.ts` lists (`SYSTEM_ICONS_85`, the last
55 rows below) are written by two scripts: `bin/dump-85-resources.py` reads the
disk image, and `bin/export-85-icons.mjs` writes each picture as the core's file
and as the reference here. With `--check` the second writes nothing and
verifies both files of each of those rows against the disk.

| File | Resource (System Folder) | Core art |
| --- | --- | --- |
| `system-resources-icns-3987.png` | `System Resources`, `icns` -3987 | `assets/img/icons/system/drives/cdrom.png` |
| `system-resources-icns-3998.png` | `System Resources`, `icns` -3998 | `assets/img/icons/system/drives/floppy.png` |
| `system-resources-icns-3988.png` | `System Resources`, `icns` -3988 | `assets/img/icons/system/drives/rom.png` |
| `system-resources-icns-3972.png` | `System Resources`, `icns` -3972 | `assets/img/icons/system/network/file-server.png` |
| `system-icns-3774.png` | `System`, `icns` -3774 | `assets/img/icons/system/folders/folder-system-protected.png` |
| `udf-volume-access-icl8-1006.png` | `Extensions:UDF Volume Access`, `icl8` 1006 | `assets/img/icons/system/drives/dvd.png` |
| `udf-volume-access-icl8-1007.png` | `Extensions:UDF Volume Access`, `icl8` 1007 | `assets/img/icons/system/drives/dvd-video.png` |
| `udf-volume-access-icl8-1008.png` | `Extensions:UDF Volume Access`, `icl8` 1008 | `assets/img/icons/system/drives/dvd-audio.png` |
| `file-exchange-icl8-4052.png` | `Control Panels:File Exchange`, `icl8` -4052 | `assets/img/icons/system/drives/drive-external.png` |
| `file-exchange-icl8-4066.png` | `Control Panels:File Exchange`, `icl8` -4066 | `assets/img/icons/system/drives/floppy-mac.png` |
| `file-exchange-icl8-4048.png` | `Control Panels:File Exchange`, `icl8` -4048 | `assets/img/icons/system/drives/floppy-pc.png` |
| `system-icl8-20725.png` | `System`, `icl8` -20725 | `assets/img/icons/system/drives/network-drive.png` |
| `finder-icl8-500.png` | `Finder`, `icl8` 500 | `assets/img/icons/system/drives/raid.png` |
| `finder-icl8-29021.png` | `Finder`, `icl8` 29021 | `assets/img/icons/system/big-switch-on.png` |
| `system-icl8-20192.png` | `System`, `icl8` -20192 | `assets/img/icons/system/comport1.png` |
| `system-icl8-20194.png` | `System`, `icl8` -20194 | `assets/img/icons/system/comport2.png` |
| `file-exchange-icl8-4036.png` | `Control Panels:File Exchange`, `icl8` -4036 | `assets/img/icons/system/files/file-invisible.png` |
| `file-exchange-icl8-4041.png` | `Control Panels:File Exchange`, `icl8` -4041 | `assets/img/icons/system/files/file-pc.png` |
| `apple-photo-access-icl8-129.png` | `Extensions:Apple Photo Access`, `icl8` 129 | `assets/img/icons/system/files/photo.png` |
| `apple-photo-access-icl8-128.png` | `Extensions:Apple Photo Access`, `icl8` 128 | `assets/img/icons/system/files/slideshow.png` |
| `system-icl8-16506.png` | `System`, `icl8` -16506 | `assets/img/icons/system/files/settings-sync.png` |
| `system-resources-icns-3977.png` | `System Resources`, `icns` -3977 | `assets/img/icons/system/folders/folder-ldap.png` |
| `system-resources-icns-3820.png` | `System Resources`, `icns` -3820 | `assets/img/icons/system/info.png` |
| `browse-the-internet-icl8-16455.png` | `Apple Menu Items:Internet Access:Browse the Internet`, `icl8` -16455 | `assets/img/icons/system/internet.png` |
| `internet-icl8-233.png` | `Control Panels:Internet`, `icl8` 233 | `assets/img/icons/system/network/network-public.png` |
| `internet-icl8-232.png` | `Control Panels:Internet`, `icl8` 232 | `assets/img/icons/system/network/usenet.png` |
| `sherlock-icl8-130.png` | `Apple Menu Items:Sherlock`, `icl8` 130 | `assets/img/icons/system/sherlock/search-files.png` |
| `sherlock-icl8-131.png` | `Apple Menu Items:Sherlock`, `icl8` 131 | `assets/img/icons/system/sherlock/sherlock.png` |
| `system-resources-icns-3982.png` | `System Resources`, `icns` -3982 | `assets/img/icons/system/folders/apple_menu_item.png` |
| `system-resources-icns-3944.png` | `System Resources`, `icns` -3944 | `assets/img/icons/system/folders/application_support.png` |
| `system-resources-icns-3946.png` | `System Resources`, `icns` -3946 | `assets/img/icons/system/folders/assistant.png` |
| `system-resources-icns-20792.png` | `System Resources`, `icns` -20792 | `assets/img/icons/system/folders/colorsync_profiles.png` |
| `system-resources-icns-3942.png` | `System Resources`, `icns` -3942 | `assets/img/icons/system/folders/contextual_menu_items.png` |
| `system-resources-icns-3976.png` | `System Resources`, `icns` -3976 | `assets/img/icons/system/folders/control_panels.png` |
| `system-resources-icns-3962.png` | `System Resources`, `icns` -3962 | `assets/img/icons/system/folders/control_strip.png` |
| `system-resources-icns-3973.png` | `System Resources`, `icns` -3973 | `assets/img/icons/system/folders/extensions.png` |
| `system-resources-icns-3943.png` | `System Resources`, `icns` -3943 | `assets/img/icons/system/folders/extras.png` |
| `system-resources-icns-20729.png` | `System Resources`, `icns` -20729 | `assets/img/icons/system/folders/favorites.png` |
| `system-resources-icns-3968.png` | `System Resources`, `icns` -3968 | `assets/img/icons/system/folders/fonts.png` |
| `system-resources-icns-3960.png` | `System Resources`, `icns` -3960 | `assets/img/icons/system/folders/help.png` |
| `system-resources-icns-20744.png` | `System Resources`, `icns` -20744 | `assets/img/icons/system/folders/internet.png` |
| `system-resources-icns-20801.png` | `System Resources`, `icns` -20801 | `assets/img/icons/system/folders/internet_search_sites.png` |
| `system-resources-icns-3974.png` | `System Resources`, `icns` -3974 | `assets/img/icons/system/folders/preferences.png` |
| `system-resources-icns-20797.png` | `System Resources`, `icns` -20797 | `assets/img/icons/system/folders/scripts.png` |
| `system-resources-icns-3981.png` | `System Resources`, `icns` -3981 | `assets/img/icons/system/folders/startup_items.png` |
| `system-resources-icns-3983.png` | `System Resources`, `icns` -3983 | `assets/img/icons/system/folders/system.png` |
| `system-resources-icns-3955.png` | `System Resources`, `icns` -3955 | `assets/img/icons/system/folders/text_encodings.png` |
| `system-resources-icns-3945.png` | `System Resources`, `icns` -3945 | `assets/img/icons/system/folders/utilities.png` |
| `system-resources-icns-3994.png` | `System Resources`, `icns` -3994 | `assets/img/icons/system/folders/private.png` |
| `system-resources-icns-3980.png` | `System Resources`, `icns` -3980 | `assets/img/icons/system/folders/owned.png` |
| `system-resources-icns-3979.png` | `System Resources`, `icns` -3979 | `assets/img/icons/system/folders/drop-box.png` |
| `system-resources-icns-3978.png` | `System Resources`, `icns` -3978 | `assets/img/icons/system/folders/shared.png` |
| `system-resources-icns-3975.png` | `System Resources`, `icns` -3975 | `assets/img/icons/system/folders/print-monitor.png` |
| `system-resources-icns-3964.png` | `System Resources`, `icns` -3964 | `assets/img/icons/system/folders/recent-servers.png` |
| `system-resources-icns-3963.png` | `System Resources`, `icns` -3963 | `assets/img/icons/system/folders/read-me.png` |
| `system-resources-icns-3961.png` | `System Resources`, `icns` -3961 | `assets/img/icons/system/folders/sounds.png` |
| `system-resources-icns-3959.png` | `System Resources`, `icns` -3959 | `assets/img/icons/system/folders/scripting-additions.png` |
| `system-resources-icns-3958.png` | `System Resources`, `icns` -3958 | `assets/img/icons/system/folders/internet-plug-ins.png` |
| `system-resources-icns-3957.png` | `System Resources`, `icns` -3957 | `assets/img/icons/system/folders/language-support.png` |
| `system-resources-icns-3956.png` | `System Resources`, `icns` -3956 | `assets/img/icons/system/folders/shared-libraries.png` |
| `system-resources-icns-3954.png` | `System Resources`, `icns` -3954 | `assets/img/icons/system/folders/printer-drivers.png` |
| `system-resources-icns-3953.png` | `System Resources`, `icns` -3953 | `assets/img/icons/system/folders/printer-descriptions.png` |
| `system-resources-icns-3952.png` | `System Resources`, `icns` -3952 | `assets/img/icons/system/folders/voices.png` |
| `system-resources-icns-3951.png` | `System Resources`, `icns` -3951 | `assets/img/icons/system/folders/control-panels-disabled.png` |
| `system-resources-icns-3950.png` | `System Resources`, `icns` -3950 | `assets/img/icons/system/folders/extensions-disabled.png` |
| `system-resources-icns-3949.png` | `System Resources`, `icns` -3949 | `assets/img/icons/system/folders/startup-items-disabled.png` |
| `system-resources-icns-3948.png` | `System Resources`, `icns` -3948 | `assets/img/icons/system/folders/shutdown-items-disabled.png` |
| `system-resources-icns-3947.png` | `System Resources`, `icns` -3947 | `assets/img/icons/system/folders/system-extensions-disabled.png` |
| `system-resources-icns-3812.png` | `System Resources`, `icns` -3812 | `assets/img/icons/system/folders/workgroup.png` |
| `system-resources-icns-3811.png` | `System Resources`, `icns` -3811 | `assets/img/icons/system/folders/user.png` |
| `system-icns-3773.png` | `System`, `icns` -3773 | `assets/img/icons/system/folders/applications-protected.png` |
| `system-resources-icns-20724.png` | `System Resources`, `icns` -20724 | `assets/img/icons/system/folders/speakable-items.png` |
| `system-resources-icns-20723.png` | `System Resources`, `icns` -20723 | `assets/img/icons/system/folders/appearance.png` |
| `system-resources-icns-3805.png` | `System Resources`, `icns` -3805 | `assets/img/icons/system/folders/suitcase-desk-accessory.png` |
| `system-resources-icns-3804.png` | `System Resources`, `icns` -3804 | `assets/img/icons/system/folders/suitcase-font.png` |
| `system-resources-icns-3991.png` | `System Resources`, `icns` -3991 | `assets/img/icons/system/files/desk-accessory.png` |
| `system-resources-icns-3969.png` | `System Resources`, `icns` -3969 | `assets/img/icons/system/files/mover-object.png` |
| `system-resources-icns-3967.png` | `System Resources`, `icns` -3967 | `assets/img/icons/system/files/shared-library.png` |
| `system-resources-icns-3850.png` | `System Resources`, `icns` -3850 | `assets/img/icons/system/files/component.png` |
| `system-resources-icns-3824.png` | `System Resources`, `icns` -3824 | `assets/img/icons/system/files/control-panel.png` |
| `system-resources-icns-3808.png` | `System Resources`, `icns` -3808 | `assets/img/icons/system/files/font-true-type.png` |
| `system-resources-icns-3807.png` | `System Resources`, `icns` -3807 | `assets/img/icons/system/files/font-bitmap.png` |
| `system-resources-icns-3806.png` | `System Resources`, `icns` -3806 | `assets/img/icons/system/files/keyboard-layout.png` |
| `system-resources-icns-3803.png` | `System Resources`, `icns` -3803 | `assets/img/icons/system/files/clipping-sound.png` |
| `system-resources-icns-3802.png` | `System Resources`, `icns` -3802 | `assets/img/icons/system/files/clipping-text.png` |
| `system-resources-icns-3801.png` | `System Resources`, `icns` -3801 | `assets/img/icons/system/files/clipping-picture.png` |
| `system-resources-icns-3800.png` | `System Resources`, `icns` -3800 | `assets/img/icons/system/files/clipping.png` |
| `system-resources-icns-3831.png` | `System Resources`, `icns` -3831 | `assets/img/icons/system/drives/floppy-apple-ii.png` |
| `system-resources-icns-3817.png` | `System Resources`, `icns` -3817 | `assets/img/icons/system/drives/removable.png` |
| `system-resources-icns-20800.png` | `System Resources`, `icns` -20800 | `assets/img/icons/system/drives/disk-image.png` |
| `system-resources-icns-20799.png` | `System Resources`, `icns` -20799 | `assets/img/icons/system/drives/pc-card.png` |
| `system-resources-icns-20727.png` | `System Resources`, `icns` -20727 | `assets/img/icons/system/network/apple-talk-zone.png` |
| `system-resources-icns-20795.png` | `System Resources`, `icns` -20795 | `assets/img/icons/system/network/ftp-server.png` |
| `system-resources-icns-20793.png` | `System Resources`, `icns` -20793 | `assets/img/icons/system/network/afp-server.png` |
| `system-resources-icns-20731.png` | `System Resources`, `icns` -20731 | `assets/img/icons/system/network/ip-file-server.png` |
| `system-resources-icns-20726.png` | `System Resources`, `icns` -20726 | `assets/img/icons/system/network/apple-talk.png` |
| `system-resources-icns-20739.png` | `System Resources`, `icns` -20739 | `assets/img/icons/system/network/location-generic.png` |
| `system-resources-icns-20738.png` | `System Resources`, `icns` -20738 | `assets/img/icons/system/network/location-news.png` |
| `system-resources-icns-20737.png` | `System Resources`, `icns` -20737 | `assets/img/icons/system/network/location-mail.png` |
| `system-resources-icns-20736.png` | `System Resources`, `icns` -20736 | `assets/img/icons/system/network/location-file.png` |
| `system-resources-icns-20735.png` | `System Resources`, `icns` -20735 | `assets/img/icons/system/network/location-apple-share.png` |
| `system-resources-icns-20734.png` | `System Resources`, `icns` -20734 | `assets/img/icons/system/network/location-ftp.png` |
| `system-resources-icns-20733.png` | `System Resources`, `icns` -20733 | `assets/img/icons/system/network/location-http.png` |

## `screenshots/zoom-rects/mac-os-8.5/`

Mac OS 8.5's Finder zooming a window, on the same emulator as `mac-os-8.5/`.
The frames are read off the canvas. Each folder's `frames.txt` lists them
with their times in milliseconds, and the folder holds exactly those frames.

The same `capture-references.mjs run … --disk "Mac OS 8.5"` command as
[`mac-os-8.5/`](#screenshotsmac-os-85) scripts them, its `--scenes` retake
included.

They are the references for where the zoom rectangles begin and end:
`classicyWindowZoomRect` in `ClassicyZoomRects.ts`, described in
[AGENT-REFERENCE §4.1, "Zoom rectangles"](../../../../docs/reference/04-01-windows.md#zoom-rectangles)
(the window-core report, round 3).

| Folder | Shows |
| --- | --- |
| `open-from-desktop/` | Macintosh HD opened from its desktop icon (the File menu's Open, frames 005-018): six rectangles (frames 020-022), (500,28)-(583,87), (470,27)-(573,98), (428,27)-(559,114), (369,27)-(540,136), (286,26)-(513,167) and (170,26)-(476,210), heading to the window's whole box, the frame (7,25)-(422,270) with its shadow at x 423 and y 271, not to its content box as 8.1's did (`../mac-os-8.1/open-from-desktop/`) |
| `close-to-desktop-icon/` | The same window closed: the first rectangle is that whole box, (7,25)-(423,271) (frame-002), then the open's rectangles in reverse (frames 003-004) |

## `screenshots/higos8/`

Figures of the Mac OS 8 Human Interface Guidelines as the PDFs embed them:
1:1 screen bitmaps, extracted with `pdfimages -png`. The PDFs are
`Apple_HIGOS8_1997_Guidelines.pdf` and its 1996 draft,
`Apple_HIGOS8_1996_Guidelines.pdf`.

The figures are not all printed in the same colors:

- **Screen palette.** The 1997 PDF prints Figures 3-2, 3-6 and 3-8 in the
  screen's own palette: the window's face is #DDDDDD, the colors Mac OS 8.1
  draws.
- **Lifted palette.** It prints Figures 3-3, 3-4, 3-5 and 3-7 in a palette
  lifted from the screen's, about v^0.81: #DDDDDD is printed #E3E4E4,
  #CCCCCC #D5D5D6, #999999 #A9A9A9 and #FF6666 #FC7D78.
- **The draft** prints its own lifted palette, with the face #E4E4E4.
- **Five bits a channel.** Figures 2-30 and 2-31 hold the screen's colors as
  a screen set to thousands of colors stores them: #EEEEEE is #EFEFEF,
  #CCCCCC #CECECE and #888888 #8C8C8C. They give both places and colors.

So a lifted figure gives the pixels' places, and a screen figure gives their
colors.

| File | Shows |
| --- | --- |
| `figure-2-3-push-button-dimmed.png` | p.23, Figure 2-3, "Push buttons", the dimmed button (titled Eject) as the 1997 PDF embeds it (`pdfimages -png`), in the screen's palette: 55 x 25, the page's white around it. Its rounded frame and its title #888888 on the #DDDDDD face, with no bevel: Platinum's `.classicyButton:disabled` |
| `figure-2-30-tab-control.png` | p.43, Figure 2-30, "Tab control with 12-point font labels": 303 x 47, the page's white around it, in the screen's colors at five bits a channel (#EEEEEE stored #EFEFEF, #CCCCCC #CECECE, #BBBBBB #BDBDBD, #222222 #212121). Three large tabs, the first chosen, their top line on row 1 and the pane's frame on row 22 (x 1-300): 21 rows above the frame. The outline is the one Mac OS 8.5 draws (`../mac-os-8.5/platinum-85-appearance-themes.png`). It is Mac OS 8.0's tab, and differs from 8.5's in a few places: a label lies 18 pixels in from each foot (8.5: 12), the first tab stands 4 pixels in from the frame (8.5: 5), and an unchosen tab's inner light is white (8.5: #DDDDDD) |
| `figure-2-31-tab-control-small.png` | p.43, Figure 2-31, "Tab control with 10-point font labels", the small tab, in the same colors: 288 x 45. Three tabs at x 5-86, 87-183 and 184-257, the first chosen, their top line on row 1 and the pane's frame on row 17 (x 1-285): 16 rows above the frame. The top line starts ten columns in and the corner is the large tab's five rows; below it the sides lean out a column every two rows, to the foot on the sixteenth. Mac OS 8.5 ships no window with small tabs, so this figure is the reference for the outline of Platinum's small tab (`components/_Tabs.scss`, compared in `styles/tabs85.css.test.ts`), which takes its inks from 8.5's large tab |
| `figure-3-2-movable-modal-dialog.png` | p.59, Figure 3-2, "A movable modal dialog box", in the screen's palette: 302 x 201, the window 301 x 200 with its drop shadow (from two pixels in). The title bar is rows 1-20: white along its top and left, #999999 along its bottom and right, its two far corners the face (#CCCCCC); the stripes on rows 4-15, white rows x 5-79 and 220-294, #777777 rows x 6-80 and 221-295 (the right border at x 300). A black line (row 21), then two rings around the contents: #DDDDDD along the top and left (both far corners included) and #555555 along the right and bottom, then white and #999999, that ring's two far corners #DDDDDD; the face #DDDDDD. Platinum's movable modal dialog box draws it (`src/styles/components/_Window.scss`, `windowChrome.css.test.ts`) |
| `figure-3-3-modal-dialog.png` | p.60, Figure 3-3, "A modal dialog box" (fixed), in the lifted palette: 364 x 117, the window 363 x 116. No title bar: right inside the black border the same two rings, the outer one's light side #C7C7C7 (#BBBBBB on the screen, as #686868 is #555555 and #E3E4E4 #DDDDDD) |
| `figure-5-4-utility-window.png` | p.102, Figure 5-4, "Utility window" (Apple Guide's About Help), in a 16-gray palette: 355 x 169, the window at x 2-350, y 2-165. Mac OS 8.1 draws it pixel for pixel (`../mac-os-8.1/platinum-81-about-help-floating-window.png`); the reference for Platinum's floating window (`platinum-windoid`, `src/styles/_mixins.scss`) |
| `figure-5-6-window-normal.png` | p.104, Figure 5-6, "Window in normal and collapsed states", the open window, in the screen's palette: 208 x 159, the window 207 x 158 with its drop shadow (from two pixels in). Its title bar fills the twenty rows from the border: the bevel's white row, two of #CCCCCC, the stripes on rows 4-15 (white over #777777), four of face, the groove's #999999 row 20; the contents' black line on row 21. The frame along the sides: the bevel, two of face, the #999999 groove, the contents' line (a four-pixel ring). Platinum's document window draws these rows (`src/styles/components/_Window.scss`, `windowChrome.css.test.ts`), as 8.1's Finder window does (`../mac-os-8.1/platinum-81-finder-document-window.png`) |
| `figure-5-6-window-collapsed.png` | p.104, Figure 5-6, the collapsed window: 232 x 23, the window 22 rows (the border, the same twenty rows of title bar, the bevel's #999999 last, the border) and its drop shadow. Platinum's collapsed document window draws it |
| `figure-5-7-zoom-box.png` | p.105, Figure 5-7, "Full zoom box", its two states at twice the size in a 16-gray palette (#181818 for #222222, #7B7B7B for #888888, #C6C6C6 for #CCCCCC, …): 90 x 45. The first is 8.1's zoom box pixel for pixel; the second, pressed, has no white or #CCCCCC highlight inside the frame, its face the ramp #444444 to #BBBBBB from the top left corner, two diagonals a step, and #999999 along its right column and bottom row where the ramp is lighter, the glyph unchanged. Platinum's pressed box face is drawn from it (`art/control-box-pressed.svg`) |
| `figure-3-4-movable-alert.png` | p.61, Figure 3-4, "A movable alert box" (a caution alert), in the lifted palette: 375 x 132, the window 374 x 131 with its drop shadow. Inside the black border, the title bar (rows 1-20) is beveled white along its top and left and light red (#FDABA9) along its bottom and right, its face (#FED6D5) at the two far corners; a black line (row 21); then two rings around the contents: light red along the top and left (both far corners included) and dark red (#FC7D78) along the right and bottom, then white along the top and left and gray (#A9A9A9) along the right and bottom, that ring's two far corners light red. Figure 3-7 (p.63) is the same image. Platinum's movable alert draws its frame pixel for pixel, in Figure 3-6's colors (`src/styles/components/_Alert.scss`, `alertFrame.css.test.ts`; story 0236-2f8) |
| `figure-3-5-alert.png` | p.62, Figure 3-5, "An alert box" (a fixed, non-movable alert), in the lifted palette: 375 x 111, the window 374 x 110. No title bar: right inside the black border, Figure 3-4's two rings around the contents, pixel for pixel ("a red border around the placard which forms the content region"), as Mac OS 8.1's Finder draws it (`../mac-os-8.1/platinum-81-finder-startup-disk-alert.png`). Platinum's fixed alert draws it (story 0236-2f8) |
| `figure-3-6-note-alert.png` | p.62, Figure 3-6, "A note alert box", a movable alert box in the screen's palette: 375 x 132, Figure 3-4's frame role for role, in the colors Mac OS 8.1 draws: the light red #FF9999, the dark red #FF6666, the inner ring's shadow #999999, the title bar's face #FFCCCC, its stripes six white rows (window rows 4, 6, ... 14, x 5 to the right border - 6) over six #FF6666 rows (5, 7, ... 15, x 6 to the right border - 5), and the window's face #DDDDDD. The reference for Platinum's alert frame and stripe colors (the error red mixed with white 60%, 40% and 80%, `--color-system-04` with black 10%; story 0236-2f8) |
| `figure-3-8-stop-alert.png` | p.64, Figure 3-8, "A stop alert box", in the screen's palette: 375 x 138, the window 374 x 137, Figure 3-6's frame and colors on a taller box |
| `draft-1996-figure-2-zoom-boxes.png` | The 1996 draft's p.7, Figure 2, "Horizontal and vertical zoom boxes": 177 x 21, the standard, the vertical and the horizontal zoom box, each plain and then pressed, on a title bar's face. The boxes' 11-pixel frames are on rows 5-15, at x 5-15 and 31-41 (standard), 68-78 and 95-105 (vertical), 133-143 and 160-170 (horizontal). Each line has the color of the box's frame (#2D2D2D here for #222222, as the PDF renders it), plain and pressed. The vertical box has one line across its whole nine-pixel interior and the horizontal box one down it, with 3 pixels before the line and 5 after; the standard box's two lines have 5 before them and 3 after. The reference for Platinum's two one-direction zoom glyphs (`platinum-zoom-glyph-vertical` and `-horizontal`, `src/styles/_mixins.scss`; `zoomGlyphs.css.test.ts`). The 1997 edition's Figure 5-8 (p.105), "Vertical and horizontal zoom boxes", has its caption and its labels and no picture |
| `draft-1996-figure-9-movable-alert.png` | The 1996 draft's p.13, Figure 9, "Movable alert box design": a stop alert, 378 x 136 (the window one pixel in from the image's edge). The same frame as Figure 3-4, pixel for pixel, in the draft's palette (#FFACAA, #FF7F7A, #FFD7D6) |

## `screenshots/easy-open/`

Mac OS Easy Open's dialog on Mac OS 8.1: what the Finder shows for a
document no application opens. Here the document is Apple Menu Options
Prefs, opened from Find File's Open Item or from a Finder window.

The captures are from Infinite Mac at 640 x 480, with the same capture
method and color mapping as [`mac-os-8.1/`](#screenshotsmac-os-81). This
install's Highlight Color is Black & White.

They are the references for `FinderOpenWith.internal.tsx` (the
feature-review integration's finder track, fix rounds 3 and 4).

| File | Shows |
| --- | --- |
| `81-easy-open-dialog.png` | The dialog: 437 x 278 at (101, 54), white, its frame black outside, a light bevel at the top and left, two dark ones at the right and bottom, a one-pixel shadow; "…named “Apple Menu Options Prefs” ." (a space before the period); the dimmed Open keeps its ring in grays |
| `81-easy-open-selected.png` | A click selects a row (the Highlight Color, here black with white text) and Open turns on |
| `81-easy-open-down-arrow.png` | With nothing selected, Down Arrow selects the first application |
| `81-easy-open-up-arrow-twice.png` | With nothing selected, Up Arrow twice selects nothing |
| `81-easy-open-tab.png` | Tab with nothing selected selects the first application; the keyboard stays in the list |
| `81-easy-open-tab-from-selection.png` | Tab with CPU Meter selected selects the first application |
| `81-easy-open-shift-tab.png` | Shift-Tab selects the first application |
| `81-easy-open-escape.png` | Escape closes it; the Finder stays in front |
| `81-easy-open-application-in-front.png` | The application chosen (SoundApp) comes forward with the document |
| `81-easy-open-translation-off-alert.png` | With Easy Open's translation off, the Finder's own stop alert instead |
| `81-easy-open-yellow-highlight.png`, `81-standard-file-yellow-highlight.png` | Highlight Color Yellow: the selected row yellow with black text, in Easy Open's list and in Standard File's |
| `81-easy-open-remembered-reopen.png` | Easy Open's memory: after Blueprint was chosen for Apple Menu Options Prefs, the next open of the document goes straight to Blueprint, no dialog (finder round 3) |
| `81-easy-open-remembered-copy.png` | A copy of the document (same type and creator) goes straight to Blueprint too |
| `81-easy-open-auto-pick.png` | "Auto pick if only 1 choice": with DigitalColor Meter the one application that opens any document, the open launches it at once (its own alert: no AppleVision display) |
| `81-easy-open-control-panel.png` | The Mac OS Easy Open 1.1.3 control panel, a white document window 388 x 154 at (95, 39), content 376 x 126: "Automatic document translation:" On; "Translation Choices Dialog box": "Always show dialog box" off, "Include applications on servers" and "Auto pick if only 1 choice" on; "Translate 'TEXT' documents" on; "Delete Preferences…" |
| `81-easy-open-control-panel-translation-off.png` | The same, translation Off: the other controls stay enabled |
| `81-easy-open-delete-preferences.png` | Delete Preferences…'s caution alert: "The system keeps a record of all preferences you’ve indicated. Are you sure you want to delete these and select new preferences for your translations?", Cancel (the default) and Delete |
| `81-easy-open-asks-after-delete.png` | After Delete, the document asks again |
| `81-easy-open-always-show-selected.png` | "Always show dialog box" on: the dialog comes back with the remembered application (SoundApp 68K) selected and Open enabled |
| `81-easy-open-no-application-alert.png` | Easy Open on, no application left to offer: Easy Open's own stop alert, 380 x 170 at (129, 74), white, the 1-bit stop sign, "The document “Apple Menu Options Prefs” could not be opened, because the application program that created it could not be found." and, in the same bold system font, "Could not find a translation extension with appropriate translators.", OK |
| `81-standard-file-list.png` | Standard File's list with three rows keeps its dimmed vertical scroll bar |

`screenshots/find-file/81-apple-menu-find-file-keeps-find-closed.png` shows
Find File chosen from the Apple menu while Find File is running, with its
Find window closed and Items Found open. Find File comes forward with Items
Found alone.

## `screenshots/mac-os-8.5/date-time/`

Mac OS 8.5's Date & Time control panel and its dialogs, as Infinite Mac runs
them from its "Mac OS 8.5" disk at 640 x 480. They are scripted with the
rest of `mac-os-8.5/`, and recreate the scenes of the feature-review 8.5
audit's `audit-85/dialogs-time/`. One hand-made Mac OS 8.1 capture is kept
for comparison.

They are the references for `ClassicyDateAndTimeManager.tsx` and
`ClassicyDateAndTimeDialogs.internal.tsx` (finder round 3, the audit's D16
to D23). The disk's city is Montréal, and its Highlight Color is Purple
(#CCCCFF).

| File | Shows |
| --- | --- |
| `85-date-time.png` | The panel, 376 x 369 at (131, 38), content 364 x 341: Current Date and Current Time boxes (the run's date and time: 12/12/26, 12:44:47 AM) with Date Formats… and Time Formats…; Time Zone with "Set Daylight-Saving Time Automatically" checked, "Daylight-Saving Time is in effect" dimmed, "Montréal is a city in the current time zone." and Set Time Zone…; "Use a Network Time Server" off, "Time server: Apple Americas/…", "Clock has not been synchronized.", Server Options… dimmed (x 359-477, y 286-305: a #888888 frame, the flat #DDDDDD face, no bevel, its title #777777); Menu Bar Clock On / Off and Clock Options…; the Help button, 21 x 20 at x 147-167, rows 371-390 (#666666 and #333333 frame, the face #CCCCCC, a question mark in a circle: Platinum's `helpButton` art, cut from here; `.classicyHelpButton`, `_BevelButton.scss`); the On button's circle at x 197 (`controlPanel.dateTimeClockIndent`) |
| `85-help-button-pressed.png` | The same panel with the Help button held down, the pointer on its bottom right corner (165-167, 388-390): #111111 and #444444 outside, #444444 and #BBBBBB, #666666 and #999999, the face #888888, the icon darkened (Platinum's `helpButtonPressed` art, x 150-164, rows 374-387) |
| `81-date-time.png` | Hand-made (Mac OS 8.1 on Infinite Mac, kept as it was): Mac OS 8.1's panel for comparison: icon headings, the 'Menubar Clock' heading, no network time, one daylight-saving checkbox |
| `85-date-formats.png` | Date Formats, a titled movable modal, 438 x 307: Region U.S.; Long Date (Prefix, Weekday ",", Month, Day ",", Year, Leading zero for day); Short Date (Month/Day/Year, Separator "/", Leading zero for day, for month, Show century); Samples "Thursday, January 2, 1992", "Thu, Jan 2, 1992", "1/2/92" |
| `85-time-formats.png` | Time Formats, 346 x 256: Region U.S.; Clock 24 hour / 12 hour (12 hour), Noon & midnight 0:00 / 12:00 (12:00); Format Before noon "AM", After noon "PM", Separator ":"; Use leading zero for hour (off); Samples "12:34 AM", "4:56 PM" |
| `85-set-time-zone.png` | Set Time Zone, 381 x 250: "Select the closest city in your current time zone:", the City (sorted) and Country columns, Montréal selected in the Highlight Color |
| `85-clock-options.png` | Clock Options, 506 x 312: Menu Bar Display Format (seconds off, AM/PM on, day of the week off, flash off, battery level dimmed, custom clock color off; the check boxes' frames at x 84, seconds' at y 100, AM/PM's at 120, the dimmed battery level's, a #888888 frame, at 180), Chime Settings, Sample, Font Settings (Charcoal 12) |
| `85-menu-bar-clock-date.png` | A click on the menu bar's clock: the short date (12/12/26 in this run) |
| `85-network-time-on.png` | "Use a Network Time Server" checked: Server Options… enabled |
| `85-server-options.png` | Server Options: Network Time Server (Apple Americas/U…), Update the time: automatically / every 24 hours / manually, Set Time Now, Cancel, OK |
| `85-standard-file-highlight.png` | SimpleText's Open: Standard File's selected row in the Highlight Color (#CCCCFF) across the list, black text |
