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
#777777 as #969696, #555555 as #777777 and #444444 as #666666.

| File | Shows |
| --- | --- |
| `platinum-81-appmenu-notification.png` | A background Script Editor's notification (`display dialog` after `tell application "Finder" to activate`): the Application menu's ◆ beside Script Editor and ✓ beside the Finder (Charcoal 12's diamond and check) |
| `platinum-81-appmenu-notification-open.png` | The same menu open: the title shows the front application's (the Finder's) own icon |
| `platinum-81-blink-appmenu-open-sheet.png` | Twelve crops of the open Application menu, at six phases of the blink, twice each: the title always the Finder's icon |
| `platinum-81-blink-filemenu-open-sheet.png` | Twelve crops of the Application title with the Finder's File menu open, at six phases (rows), twice each (columns): the blink frozen on the frame it showed |
| `platinum-81-finder-view-menu.png` | The Finder's View menu: the check in a text-only menu |
| `platinum-81-popup-font.png` | Finder Preferences' "Font for views" pop-up, open: the check in a pop-up menu |
| `platinum-81-finder-preferences.png` | Finder Preferences: "Simple Finder" empty (the box at 154,84) and "Spring-loaded folders" checked (154,128), the Appearance Manager's checkbox and check, each HIGOS8 Figure 2-8's box pixel for pixel |
| `platinum-81-finder-preferences-pressed-empty.png` | The same, the mouse held down on "Simple Finder"'s label (so the pointer is off the box): the pressed empty box, Figure 2-8's pixel for pixel (#999999 shows as #B3B3B3, #444444 as #666666) |
| `platinum-81-finder-preferences-pressed-checked.png` | The mouse held down on "Spring-loaded folders"' label: the pressed checked box, Figure 2-8's pixel for pixel, the check reaching past the box |
| `platinum-81-finder-putaway-alert-640x480.png` | The Finder's Put Away of the startup disk: 8.1's fixed stop alert, no title bar, its black border at y 87 (374 × 104 at x 133-506), the stop icon's 16 white pixels outside its lower diagonal edges |

## `screenshots/mac-os-8.5/`

Mac OS 8.5 as Infinite Mac runs it (its "Mac OS 8.5" disk on the Power
Macintosh 9500, true color), captured by the Mac OS 8.5 audit of the shell
track (feature review, 2026-11-25). Platinum follows 8.5 where 8.5 has the
feature and 8.1 where it does not (owner, 2026-11-25).

| File | Shows |
| --- | --- |
| `platinum-85-finder-putaway-alert-640x480.png` | The Finder's Put Away of the startup disk at 640×480: a movable alert box with no title, its red striped title bar and line above the content, window 374 × 125 at (133, 66), the content's black line at y 87 where 8.1's fixed box sits (`layout.window.finderAlerts: "finderMovable"`) |
| `platinum-85-finder-putaway-alert-1024x768.png` | The same at 1024×768: window at (325, 138), the content's line at y 159 |
| `platinum-85-finder-empty-trash-alert-640x480.png` | Special ▸ Empty Trash…: the same movable alert box |
| `platinum-85-finder-empty-trash-alert-dragged.png` | The same alert dragged by its title bar to (160, 171): it moves |
| `platinum-81-85-stop-icon-sheet.png` | The stop icon, 8.1 (left) and 8.5 (right), enlarged: 8.5 draws the 16 pixels outside its lower diagonal edges transparent, the face showing through (`assets/img/icons/system/error.png`) |
| `platinum-85-pagesetup-alert.png` | Page Setup with no printer: the Finder's movable alert box at y 66, the menu bar under it |
| `platinum-85-pagesetup-alert-apple-menu.png` | Under it, the Apple menu held open: the title and every item dimmed |
| `platinum-85-pagesetup-alert-help-menu.png` | Under it, the Help menu held open: Help Center and Mac OS Help dimmed, the balloon toggle enabled |
| `platinum-85-pagesetup-alert-application-menu.png` | Under it, the Application menu held open: its title and Hide Finder and Hide Others enabled, as under a movable dialog (`ClassicyModalMenus.ts`) |

| `platinum-85-finder-menu-bar.png` | The Finder's menu bar (smoothing off): title ink at File 44, Edit 79, View 115, Special 160, Help 219, a pixel right of 8.1's; the Apple icon at 17-28 (`menu.firstTitleLeft`, `menu.titlePadding`); the bar's rows: white (0), the face (1-17), #999999 (18), black (19), as 8.1's |
| `platinum-85-file-title-open.png` | File held open: its highlight box at x 37-71, 6 px clear of the text each side, abutting its neighbors' (Apple 9-36, Edit 72-108, …); the title's highlight #6666CC (row 0), #333399 (1-17), #000088 (18) over the black line (19); the first item highlighted: #6666CC top row and left column (38), #333399 face, #000088 right column (189), rows 20-35; rows 16 px apart, the divider's line at 102 in a 6 px slot (`menu.rowHeight`, `dividerHeight`, `dividerTop`) |
| `platinum-85-edit-menu.png` | The Finder's Edit menu: titles 22 px inside the left black border, the command keys' last ink 16-17 and the widest title's 13 from the right one, dimmed items #777777 (`menu.textInset`, `textEnd`, `shortcutEnd`) |
| `platinum-85-apple-menu.png` | The Apple menu: small icons at border+19..+34, titles after them at +40/41, the submenu triangle 6 × 11 with its apex 7 px from the right border (`menu.imageInset`, `imageTextInset`, `arrowEnd`); rows with an icon 18 px apart, the icon a row in (`menu.imageRowHeight`) |
| `platinum-85-control-panels-submenu.png` | The Control Panels submenu, too long for the screen: its ▼ indicator, 11 × 6, its base at border+19..+29, rows 6-11 above the bottom border (`menu.scrollArrowInset`, `scrollArrowEdge`) |
| `platinum-85-control-panels-submenu-scrolled.png` | The same, scrolled: its ▲ on rows 6-11 below the top border |
| `platinum-85-views-font-popup.png` | Views control panel's Font pop-up, open: its rows and indicator as the pull-downs' (titles at border+22) |
| `platinum-85-edit-title-open-under-alert.png` | Edit pulled down under Stickies' fixed alert: the dimmed title's text white on the highlight (8.1 drew it #9999FF) |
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
