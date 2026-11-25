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
| `platinum-81-date-time-ticking-1.png`, `platinum-81-date-time-ticking-2.png` | Date & Time open, 2.5 s apart: Current time reads 3:03:54 AM, then 3:03:57 AM (the panel ticks; minutes and seconds with a leading zero), Current date 11/25/26 (the default short date, two-digit year) |

## `screenshots/easy-open/`

Mac OS Easy Open's dialog on Mac OS 8.1 (Infinite Mac, 640 x 480, the same
capture method and color mapping as above): what the Finder shows for a
document no application opens (Apple Menu Options Prefs, from Find File's
Open Item or a Finder window). The references for `FinderOpenWith.internal.tsx`
(the feature-review integration's finder track, fix rounds 3 and 4).
This install's Highlight Color is Black & White.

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

`screenshots/find-file/81-apple-menu-find-file-keeps-find-closed.png`: the
Apple menu's Find File with Find File running, its Find window closed and
Items Found open: Find File comes forward with Items Found alone.

## `screenshots/mac-os-8.5/date-time/`

Mac OS 8.5's Date & Time control panel and its dialogs as Infinite Mac runs
them (its "Mac OS 8.5" disk, 640 x 480; the feature-review 8.5 audit's
captures, `audit-85/dialogs-time/`), with one Mac OS 8.1 capture for
comparison: the references for `ClassicyDateAndTimeManager.tsx` and
`ClassicyDateAndTimeDialogs.internal.tsx` (finder round 3, the audit's D16
to D23). The disk's city is Montréal and its Highlight Color Purple
(#CCCCFF).

| File | Shows |
| --- | --- |
| `85-date-time.png` | The panel, 376 x 369 at (131, 38), content 364 x 341: Current Date (11/25/26) and Current Time (6:15:31 AM) boxes with Date Formats… and Time Formats…; Time Zone with "Set Daylight-Saving Time Automatically" checked, "Daylight-Saving Time is in effect" dimmed, "Montréal is a city in the current time zone." and Set Time Zone…; "Use a Network Time Server" off, "Time server: Apple Americas/…", "Clock has not been synchronized.", Server Options… dimmed; Menu Bar Clock On / Off and Clock Options…; the Help button |
| `81-date-time.png` | Mac OS 8.1's panel for comparison: icon headings, the 'Menubar Clock' heading, no network time, one daylight-saving checkbox |
| `85-date-formats.png` | Date Formats, a titled movable modal, 438 x 307: Region U.S.; Long Date (Prefix, Weekday ",", Month, Day ",", Year, Leading zero for day); Short Date (Month/Day/Year, Separator "/", Leading zero for day, for month, Show century); Samples "Thursday, January 2, 1992", "Thu, Jan 2, 1992", "1/2/92" |
| `85-time-formats.png` | Time Formats, 346 x 256: Region U.S.; Clock 24 hour / 12 hour (12 hour), Noon & midnight 0:00 / 12:00 (12:00); Format Before noon "AM", After noon "PM", Separator ":"; Use leading zero for hour (off); Samples "12:34 AM", "4:56 PM" |
| `85-set-time-zone.png` | Set Time Zone, 381 x 250: "Select the closest city in your current time zone:", the City (sorted) and Country columns, Montréal selected in the Highlight Color |
| `85-clock-options.png` | Clock Options, 506 x 312: Menu Bar Display Format (seconds off, AM/PM on, day of the week off, flash off, battery level dimmed, custom clock color off), Chime Settings, Sample, Font Settings (Charcoal 12) |
| `85-menu-bar-clock-date.png` | A click on the menu bar's clock: the short date, 11/25/26 |
| `85-network-time-on.png` | "Use a Network Time Server" checked: Server Options… enabled |
| `85-server-options.png` | Server Options: Network Time Server (Apple Americas/U…), Update the time: automatically / every 24 hours / manually, Set Time Now, Cancel, OK |
| `85-standard-file-highlight.png` | SimpleText's Open: Standard File's selected row in the Highlight Color (#CCCCFF) across the list, black text |
