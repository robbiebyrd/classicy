# About this directory

Files in the "Resources" folder are additional sources that may be used as part of a build process, or added for optional use by other developers.

## `screenshots/mac-os-8.1/`

Mac OS 8.1 as Infinite Mac runs it (its "Mac OS 8.1" disk, 640 x 480),
captured from the emulator's own framebuffer with
`packages/appearance/system7/bin/capture-references.mjs serve` (story
0225-ci7). They are the references for Platinum's menu marks and checkbox
check (`src/styles/_marks.scss`) and for the Notification Manager's menu
bar (`docs/AGENT-REFERENCE.md` §4.11), and, with HIGOS8's figures below,
for Platinum's window chrome (§4.1, "Platinum's window chrome";
`src/styles/windowChrome.css.test.ts`). The emulator shows #DDDDDD as
#E7E7E7, #888888 as #A5A5A5, #AAAAAA as #C0C0C0, #999999 as #B3B3B3,
#777777 as #969696, #555555 as #777777 and #444444 as #666666 (and #EEEEEE
as #F3F3F3, #CCCCCC as #DADADA, #BBBBBB as #CDCDCD and #222222 as #3F3F3F:
about v^0.69); in the alert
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
| `platinum-81-finder-document-window.png` | The Finder's Macintosh HD window, active, its border box at x 7-358, y 25-169: the frame (black border, a white and #999999 bevel with its two far corners the face, two pixels of #CCCCCC, then the contents' black border in a #999999 and white groove), the title bar twenty rows between the border and the line under it, the stripes on rows 4 to 15 (white rows x 28-135 and 228-320, #777777 rows x 29-136 and 229-321: five pixels after the close box's white line at x 23, five before the zoom box's line at x 326, the dark rows four pixels from the title's ink at x 141-224 on both sides), the boxes an 11-pixel #222222 frame inside a #888888 line and a white one, and the drop shadow from two pixels in (the window-chrome pass) |
| `platinum-81-simpletext-save-changes.png` | SimpleText's "Save changes" box (open a Read Me file, File > New, type, Close), a title-less movable modal dialog box, its border box at x 136-501, y 81-230, over SimpleText's inactive document window: the title bar twenty rows, its one band of stripes on rows 4 to 15, the white rows from five pixels inside the border (x 141) to six short of the far one (x 495), the #777777 rows a pixel to the right (x 142-496); the bar beveled white and #999999, the contents ringed #DDDDDD and #555555, then white and #999999. SimpleText is not Appearance-savvy, so the face is white; the Finder's boxes draw #DDDDDD |
| `platinum-81-about-help-floating-window.png` | Help > About Help: Apple Guide's floating window (HIGOS8 Figure 5-4's), dragged up off the Control Strip, its border box at x 116-464, y 175-338, over the Finder's still-active window: a black border and a one-pixel bevel (white, #999999, the bottom left corner the face) with no ring of face; the drag bar ten rows, the close box against its left end and the zoom and collapse boxes against its right end a pixel apart (each a 10 x 10 footprint: a #888888 line, an 8-pixel #222222 frame, a white line); three rows of raised dots on a 3 x 3 grid between them, a white pixel and #555555 (shown #777777) down and to the right, from two pixels after the close box; the contents' black border in a groove, #999999 and #EEEEEE (shown #F3F3F3), its bottom left corner the light side; the shadow from two pixels in |
| `platinum-81-finder-startup-disk-alert.png` | The Finder's fixed stop alert (select Macintosh HD, File > Put Away: "The startup disk cannot be removed from the desktop, because it contains the active system software."), the window's border box at x 133-506, y 87-190: no title bar; inside the black border a ring of #FF9999 (shown #FFB3B3) along the top and left, both far corners included, and #FF6666 (shown #FF8787) along the right and bottom; then white along the top and left and #999999 (shown #B3B3B3) along the right and bottom, that ring's two far corners #FF9999; the face #DDDDDD (shown #E7E7E7); the drop shadow from two pixels in. HIGOS8 p.62, Figure 3-5's frame, pixel for pixel; Platinum's fixed alert draws it (`src/styles/components/_Alert.scss`, `alertFrame.css.test.ts`; story 0236-2f8) |
| `platinum-81-finder-document-window-9500.png` | The same Macintosh HD window on the Power Macintosh 9500 (Infinite Mac's 8.1 on that machine shows #DDDDDD as #DDDDDD: true colors, no display curve; the 8.5 audit's capture `v81-01-hd-active.png`), its border box at x 7-358, y 25-169: each control box a 13-pixel footprint on rows 4-16, a #888888 line along its top and left (the far corners the face), an 11-pixel #222222 frame, inside it a white top left pixel, #CCCCCC along the top row and left column, a stepped diagonal face #999999 to #FFFFFF two diagonals a step, #888888 along the right column and bottom row, then a white line along the right and bottom; the close box's line on column 4, the zoom box R-32 to R-20 (its glyph's lines on row 7 and column 7), the collapse box R-16 to R-4 (its bars on rows 5 and 7). Platinum's boxes draw it (`windowChrome.css.test.ts`) |
| `platinum-81-finder-inactive-window-9500.png` | The Macintosh HD window active over an inactive Apple Extras window (border box x 7-399, y 25-270), true colors: the inactive frame a #555555 border and drop shadow, the bar and the four-pixel ring flat #DDDDDD, the contents' line #555555, the header flat #DDDDDD between #555555 lines, the title #6E6E6E, the scroll bars empty #EEEEEE tracks between #555555 lines, the grow box flat #DDDDDD (the 8.5 audit's `v81-06-hd-active-folder-inactive.png`) |

## `screenshots/mac-os-8.5/`

Mac OS 8.5 as Infinite Mac runs it (its "Mac OS 8.5" disk on the Power
Macintosh 9500, 640 x 480), captured from the emulator's framebuffer with a
copy of `packages/appearance/system7/bin/capture-references.mjs serve` whose
embed URL names that machine (story 0231-8c6). This emulator shows #DDDDDD
as #DDDDDD. They are the references for the Application Switcher
(`docs/AGENT-REFERENCE.md` §4.12) and, where 8.5 draws a part of the window
chrome differently from 8.1, for Platinum's window chrome (§4.1; the 8.5
audit's captures, `platinum-85-finder-*` and `platinum-85-guide-*`).

| File | Shows |
| --- | --- |
| `platinum-85-appmenu-order.png` | The Application menu with Calculator, Finder, Note Pad and Stickies open: alphabetical |
| `platinum-85-startup-parade.png` | The last frame of the startup screen before the Finder's menu bar is drawn (the boot recorded every 100 ms, a frame kept whenever the parade's strip changed and the latest one before the bar): the progress bar full and the parade complete, twelve extension icons, none the Application Switcher's, so the switcher keeps out of Classicy's parade (story 0231-8c6) |
| `platinum-85-tearoff-outline.png`, `…-outline-2.png` | Dragging past the menu's bottom: a dotted outline of the menu, centered on the pointer, its bottom at the pointer, the menu still drawn |
| `platinum-85-tearoff-palette.png` | Let go: the palette where the outline was |
| `platinum-85-switcher-palette.png` | The palette: a utility window titled "Applications", close box, zoom and collapse boxes, a bevel button per application with its small icon and name, the front application's held down |
| `platinum-85-finder-document-window.png` | The Finder's Macintosh HD window, active, "Smooth all fonts on screen" off (the Mac OS Default theme), its border box at x 7-422, y 25-270: the control boxes as 8.1 draws them, the proxy icon (16 x 16, bar rows 3-18, four pixels after the left band's dark row, the title three after it), the header strip inside the contents' frame and groove (rows 21 black, 22 white, 23-40 #DDDDDD, 41 #AAAAAA, 42 black; its bevel's top right and bottom left corners the face, 8.1's top right white), the groove's bottom left corner the face (8.1's white) (the 8.5 audit's `v85-11-hd-active.png`) |
| `platinum-85-finder-inactive-window.png` | The Macintosh HD window active over an inactive Applications window (border x 7, y 25): the inactive frame as 8.1's, the header strip flat #EEEEEE (8.1's #DDDDDD) between #555555 lines, the title and the header's text #777777, the folder's proxy icon drawn half way to white (each channel (c + 255) / 2), an inactive disk window's none (the 8.5 audit's `v85-14-hd-active-apps-inactive.png`) |
| `platinum-85-guide-floating-window.png` | Apple Video Player's Apple Guide window, a floating window (border box x 89-549, y 94-394): 8.1's About Help window but for three pixels' colors, the dots' shade #777777 (8.1 #555555), the bevel's top right corner the face (8.1 white), the groove's light side white and its bottom left corner the face (8.1 #EEEEEE); a close box and a collapse box, each a 10-pixel footprint with an 8-pixel #222222 frame around a six-pixel stepped face (the 8.5 audit's `v85-17-guide.png`). Platinum's floating window draws it pixel for pixel (`windowChrome.css.test.ts`) |
| `platinum-85-finder-long-title.png` | The Applications window resized narrower than its title: the title drawn condensed (each glyph's advance a pixel tighter) and truncated with an ellipsis, "Applicatio...", the proxy icon kept (TN1142: "Window titles are now drawn using condensed and truncated text"; the 8.5 audit's `v85-20-apps-mid.png`) |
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

## `screenshots/higos8/`

Figures of the Mac OS 8 Human Interface Guidelines
(`Apple_HIGOS8_1997_Guidelines.pdf`, and its 1996 draft,
`Apple_HIGOS8_1996_Guidelines.pdf`) as the PDFs embed them: 1:1 screen
bitmaps, extracted with `pdfimages -png`. The 1997 PDF prints some figures in
the screen's own palette (Figures 3-2, 3-6 and 3-8: the window's face #DDDDDD,
the colors Mac OS 8.1 draws) and others in a palette lifted from it, about
v^0.81 (Figures 3-3, 3-4, 3-5 and 3-7: #DDDDDD printed #E3E4E4, #CCCCCC #D5D5D6,
#999999 #A9A9A9, #FF6666 #FC7D78); the draft prints its own lifted palette
(the face #E4E4E4). So a lifted figure gives the pixels' places, and a
screen figure their colors.

| File | Shows |
| --- | --- |
| `figure-2-3-push-button-dimmed.png` | p.23, Figure 2-3, "Push buttons", the dimmed button (titled Eject) as the 1997 PDF embeds it (`pdfimages -png`), in the screen's palette: 55 x 25, the page's white around it. Its rounded frame and its title #888888 on the #DDDDDD face, with no bevel: Platinum's `.classicyButton:disabled` |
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
| `draft-1996-figure-9-movable-alert.png` | The 1996 draft's p.13, Figure 9, "Movable alert box design": a stop alert, 378 x 136 (the window one pixel in from the image's edge). The same frame as Figure 3-4, pixel for pixel, in the draft's palette (#FFACAA, #FF7F7A, #FFD7D6) |
