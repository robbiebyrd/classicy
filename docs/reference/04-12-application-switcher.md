[Reference index](../AGENT-REFERENCE.md) · §4.12

### 4.12 The Application Switcher

Mac OS 8.5 let the user tear the Application menu off into a floating
palette of the open applications, and switch applications from the
keyboard. `ClassicyDesktop` mounts `ClassicyApplicationSwitcher`
(`src/SystemFolder/Extensions/ApplicationSwitcher/`), a background extension
(`ApplicationSwitcher.app`, listed in the Extensions folder) that does both.
The references are Mac OS 8.5 on Infinite Mac (captures in
`packages/appearance/platinum/resources/screenshots/mac-os-8.5/`), its Mac
OS Help page "Switching between open programs", and HIG7 pp.93-95
("Tear-Off Menus").

**The Application menu's title.** As Mac OS 8.5 draws it (observed on
Infinite Mac; captures `platinum-85-appmenu-title-finder.png`,
`-title-long-name.png`, `-title-icon-only.png`, `-grip-pressed.png` and
`-grip-drag-cut.png`): the front application's small icon, then its name
(`titleClassName` `classicyDesktopMenuAppSwitcherName`), in a title as wide
as that name, so an application opening behind it changes nothing and a
switch moves the clock and the bar items left of it (8.1's title was the
icon alone; 8.5 named it). No width is reserved for the other open
applications' names any more (`titleWidthSamples`). Its left edge is a grip,
a part of its own beside the title (`data-classicy-part="switcher-grip"`,
`classicyDesktopMenuAppSwitcherGrip`, `ClassicyAppMenuTitleGrip.internal.tsx`),
so a press on it never opens the menu or tears it off, closes an open menu,
and moves no focus. Dragged, the title follows the pointer live
(its border box on the bar's `--classicy-app-menu-title-width`), as narrow
as its icon alone and as wide as its whole name, the name cut with an
ellipsis between; let go, a drag right leaves the icon alone and a drag left
the name (8.5: 19 px right, 11 px left), unchanged when let go where it was
pressed; Escape cancels, a lost pointer stream ends it where it is. The
result is one setting for every application, `ClassicyDesktopSetAppMenuName`
(`System.Manager.Desktop.appMenuShowsName`, persisted; TN1142's Menu
Manager: "It is now possible to remove the current application's name from
the application menu"). Collapsed, the title carries the `collapsed` state
and its name is not drawn; its accessible name is its icon's text, the
application's name. The grip is an ARIA window splitter (`role="separator"` on an `<li>`, an
item of the bar's list as every child of the bar's `<ul>` must be;
`aria-valuenow` 100 with the name, 0 without), out of the Tab order as the
bar's titles are (`tabIndex` -1: 8.5 has no key for it), and focused, it
takes Left Arrow or Home (name), Right Arrow or End (icon alone) and Enter
(toggle). The look is the package's: Platinum draws 8.5's grip pixel for
pixel (`_Menu.scss`) and the title's geometry from its `menuBar` knobs (§8);
System 7 hides the grip and draws the title as its icon alone, as 7.5.5
does, whatever the setting.

**Tearing off.** With the mouse button held from a press on the Application
menu (its title, or the open menu), dragging past the menu's bottom (three
pixels, HIG7 p.93) shows a dotted outline of the menu, centered across the
pointer with its bottom edge at the pointer, as 8.5 draws it; back over the
menu the outline goes, and letting go past the bottom closes the menu and
opens the palette at the outline's top-left corner, kept on the desktop (no
further left than its edge or up than the menu bar's underside, no further
right or down than leaves the outline's box on it:
`classicyAppSwitcherTearOffPosition`). The release and the click the
browser sends after it are the tear-off's (stopped on the document in the
capture phase), so a window under the pointer never comes forward: 8.5
never switches applications on a tear-off. A press on the closed
title pulled down past it opens the menu first. Escape or a lost pointer
stream ends the drag with nothing torn off, and nothing tears off while a
modal window is open (8.5 dims the Application menu's title under a dialog:
`platinum-85-appmenu-modal.png`). Tearing off again moves the
palette: one copy at a time (HIG7 p.93). The tracker is
`ClassicyAppSwitcherTearOff.internal.tsx`, mounted in the screen menu bar
(none under window placement, which has no Application menu).

**The palette.** A utility window (`windowType="utility"`, `utilityTitle`)
titled "Applications", with a bevel button for each application the
Application menu lists, in its order: the front application's held down
(`aria-pressed`), a hidden application's icon dimmed by the package's
`iconDimming` rule (`hiddenApp`), as the menu dims it. 8.5's palette draws
no ◆ for an application a notification marks (its menu does:
`platinum-85-switcher-notification.png`), so the palette has none. A click
switches to the application through the menu's path (`focusApp`: a hidden
one is shown); an Option-click also hides the application that was in
front. The zoom box sets its options, as in 8.5: a click shows or hides the
names, an Option-click switches small (16) and large (32) icons, an
Option-Shift-click switches vertical and horizontal. The horizontal palette
is a side-titled utility window (`titleBarSide="left"`;
[§4.1, "Platinum's window chrome"](04-01-windows.md#platinums-window-chrome-mac-os-85-else-81),
"Floating windows"): under a package whose layout has
`window.sideTitleBar`, as Platinum's has, its drag bar runs down the left
side, the close box at the top, the zoom and collapse boxes at the bottom.
Under a package without the key the bar runs across the top in either
orientation, and only a package that titles every utility window
(`window.utilityTitle`) draws a title in the horizontal palette's: Windows
98, whose palette is a tool window with its caption across the top (WIG
Ch.8 p.163). A column of small icons without names draws no title and no
collapse box. It is an extension's menuless window, so it floats in the
desktop's floating layer (§11) above every application's windows, stacking
by recency with Apple Guide's, and never takes the menu bar, the focus, the
keyboard or the chord scope from the front application: activating an
extension whose only open windows are menuless (`ClassicyApp`'s container
click, `ClassicyAppActivate`, `ClassicyAppFocus`) raises its most recent
window through `focusWindow`'s floating path and never marks it focused
(`focusApp`); a press anywhere in the palette moves no DOM focus (its
default is prevented in the capture phase), and a switch from it releases a
focus left in another application or on a palette button, so typed keys,
Enter and Space included, reach the application switched to. A hidden
application's button, like its Application menu row, has the accessible
description "Hidden". More applications than a column the desktop can hold
wrap into another column (another row, horizontal): the line comes from the
desktop's capacity (its height from the menu bar's underside, and no more
than the window's maximum height, its computed `max-height` resolved in
pixels, `classicyCssLengthPx`: a browser reports it as `calc(100% - 54px)`;
or its width), less the palette's own frame,
filled by the buttons' natural sizes (`classicyAppSwitcherPaletteLines`:
the most per line whose grid fits, each track as large as its largest
button, the list's gap between; so a line that fits by the sum of its
buttons stays one line). The stylesheet sizes the wrapped grid's tracks the
same way (`max-content`), so a wrapped palette never shrinks to the room
left of where it sits, squeezing its names, and keeps its shape when moved.
The natural sizes are read from copies of the buttons, laid out together in
one hidden, unwrapped copy of the list as large as its content, placed
beside the palette's list and removed at once: a copy's size along the line
(its height in a column, its width in a row) is its button's natural size,
which the palette's own wrap never changes, so the count always settles;
across the line the copies stretch to the largest, as the list's buttons
do, so that size is no button's own. The count
starts when the buttons' list mounts, not when the window's record exists:
after a reload the record is there from the first render, and the window
draws a render later, once the desktop's floating layer has committed. It
is made again when the desktop resizes (from the natural sizes it holds:
no copy is built), when a
button resizes and its natural size with it (a metric edit, a theme switch,
a font that loads late; the copy is built only when a button's box is no
longer what it was when the sizes were last read, and a resize the wrap
alone caused counts nothing),
when the theme changes (the frame and the menu bar's height) and when its
buttons (each keyed by its application's id, so another application of the
same name is another button, counted and watched), options or collapse
state change, never on a move, so a palette
dragged partly past an edge keeps its
shape and clips like any window. Across (horizontal), the window's contents
lay the list out as a stretched flex item, so the list's whole box, a
package's margin and border around the buttons included, fits the height
a drag bar down the side gives the window (Platinum's well closes at the
bottom, as 8.5's does). Collapsed across with its bar down the side, it
keeps its height and shows that bar alone, as every side-titled utility
window does, so its close, zoom and collapse boxes stay in reach; with its
bar on top, and down a column, it collapses to its bar, as 8.5's column
does (`platinum-85-switcher-collapsed.png`). That is where a utility window
collapses at all (`window.collapse: "shade"`, §8, "Layout declarations"):
under `"minimize"`, Windows 98's, the palette has no collapse box and does
not collapse, in either orientation.
`node bin/check-app-switcher-palette.ts --port <n> [--browser
chromium|firefox]` checks it in a browser, in a served static Storybook's
`ManyApplications` story (jsdom lays nothing out: the unit tests run on a
layout model): down a column with large and small icons, and across a row
with large and small icons, on desktops of several sizes, the palette
settles, the window cuts no button and no part of the list, the count is
the most the desktop holds, the copy it read was hidden and unwrapped, and
each copy's size along the line was that button's laid out alone; across,
the list with its margin fills the window's contents from top to bottom;
collapsed across, its three boxes lie inside it and are what a click there
hits, and a click on the collapse box expands it with its list where it
was. In the `Persisted` story, whose page keeps its desktop state as a
host's does (Storybook's `parameters.classicy.persistence`,
`storybook/.storybook/StorybookSavedDesktop.ts`; every other story saves
nothing), it waits for the desktop to save a wrapped column, then reloads
twice (moving the palette between): each reload draws the palette from its
saved window record, where it was left (the story tears nothing off once
the palette is open), counted and wrapped as above, and counted again on a
resize. In the `Palette` story the palette with names is 158 pixels wide;
under System 7 no palette is drawn. Firefox needs a Playwright that has it
(`$PARITY_PLAYWRIGHT`). 8.5's palette with more applications than
its screen holds was not observed (the emulator hung while they were
launched); Classicy wraps only a line the desktop cannot hold at all. Like 8.5's, the switcher shows no icon in the startup
parade (`platinum-85-startup-parade.png`; `bootIcon={false}`). While a modal window is
open its buttons are dimmed and do nothing, as 8.5's are under a dialog
(`platinum-85-switcher-modal.png`); 8.5 draws the palette above the dialog,
Classicy keeps it under (modal dialogs come above utility windows, HIG7
p.145, and the floating layer sits under the modal bands, §11). Its window record keeps its position, and `paletteOpen` its
open state, so both survive a reload.

**Its look under Platinum** (from `platinum-85-switcher-palette.png` and
its variants, row for row): the floating window's frame, bar and boxes
(`platinum-windoid`, §4.1, "Platinum's window chrome"), with what 8.5 draws
differently from 8.1 (`components/_ApplicationSwitcher.scss`): the bar a
row taller above and below the boxes whether or not it shows its title
(twelve rows inside the bevel), the dots' shade #777777, and the frame
bevel's top right corner the face, as its bottom left one is
(`platinum-windoid`'s `$face-corners`; 8.1's floating window draws it
white); the title in
the small UI font, bold, centered on the window (no dots in the narrow
palette); a sunken well
around a black line holding the buttons with no gap, each a #CCCCCC face in
two one-pixel bevels, the held one #888888, its icon 4 pixels in from its
edge on every side (`--control-padding-loose`: 24 x 24 and 40 x 40 without
names, as `-no-names.png` and `-large-icons.png` draw them) and its name's
box 23 pixels in, its first ink at 8.5's column 24; with names a button is
at least 150 pixels wide (`applicationSwitcher.namedButtonWidth`, §8, on
the core floor), so the palette is 8.5's 158 whatever the names
(`-palette.png`, `-notification.png`, `-modal.png` and `-click.png`), and
a longer name than it holds widens it; the names in the small UI font
(the theme's `--ui-font-small`, else the body font) at
`--ui-font-size-small`, 8 rows tall as 8.5's. 8.5's grays between
Platinum's seven are the theme's black mixed toward its white.

**Switching from the keyboard.** The chord switches to the next application
in the Application menu's order, wrapping, and the same chord with Shift to
the previous one; switching to a hidden application shows it; extensions
are skipped; nothing happens while a modal window is open (8.5's
Command-Tab does nothing under a dialog: `platinum-85-command-tab-modal.png`),
by the menu bar's test (`classicyModalWindowOf`): a modal of an application
that is hidden (Hide <app> under a movable modal) or not open does not count,
for the chord, the palette's clicks or its dimmed buttons
(`classicyModalWindowOpen`). It switches at once, with no
overlay, as 8.5's Command-Tab did. The default is **Control-`**
(`CLASSICY_APP_SWITCHER_DEFAULT_SHORTCUT`, `"⌃`"`): 8.5's Command-Tab
belongs to the operating system in a browser (Command-Tab on macOS, and
Alt-Tab on Windows and Linux desktops), Control-Tab and Control-Shift-Tab
to the browser's tabs (they never reach the page in Chromium or Firefox),
and Command to the browser. Any key but a letter is matched by the character typed or by
its physical key (`code`, so Shift-` typing `~` and a layout that types
another character there both match). `ClassicyApplicationSwitcher` reads it
on the document in the capture phase, ahead of the menu bar's dispatcher
and the windows' own keys (8.5 took Command-Tab ahead of the front
application), and leaves a key another handler already took (a
keyboard-equivalent dialog recording, which listens on `window` first) and
any key while the screen saver shows (the saver's alone, whichever of the
two capture listeners runs first). A chord with both Control and Command
needs both held; a letter matches by the character typed (the physical key
only where Option composed another character), so on a layout that moves
letters one key matches it. A switch hands the keyboard to the application
switched to, as 8.5's Command-Tab did and as the palette's buttons do: an
element with the DOM focus outside that application's own windows (a text
field of the application left behind) gives it up, so the keys that follow
reach the new front application; a chord that switches nothing (a modal
window open) leaves the focus where it is. Both
chords are also registered as global shortcuts (`Keyboard.global`, titled
"Switch to the next/previous application"), so the Keyboard Shortcuts topic
lists them and another extension cannot take them.

**Changing the chord.** Help ▸ Keyboard Shortcuts… ends with its pages on
switching applications (`classicyApplicationSwitcherShortcutPages(appId,
tearsOff)`, `ClassicyApplicationSwitcherShortcutPage.internal.tsx`), the
counterpart of 8.5's Mac OS Help script "Help me modify the keyboard
shortcuts" (whether to use a shortcut at all, then a modifier and a key),
each written to the guide's six lines and measured in Chromium and Firefox
under Platinum and System 7 (`AppleGuideFit.test.tsx`): "Switching
applications", the chord and its Shift form; the palette's tear-off, only
under a package that tears the Application menu off
(`applicationSwitcher.palette`; the topic's static `pages` leave it out); a
checkbox, "Use a keyboard shortcut to switch applications"; and, with
"- End -" under it, a `ClassicyKeyboardEquivalentField` with no group box
(`groupBox={false}`) that records the chord for the next application, its
display and button on one row. A chord needs Control, Option or Command and no Shift (Shift
reverses it; `classicyAppSwitcherShortcutProblem`), and may not be one the
system menus, the Help menu, another extension's global shortcut or any
open application's menus use (its windows' menus, the front application's
published menu, and the chords an application claimed while in front, for a
windowless menu; `classicyAppMenuEquivalentsInUse`), with or without Shift
(the previous-application chord), Control and Command counted as one (a ⌘
menu command answers to Control too; `classicyAppSwitcherChordConflicts`):
the refusal names the command and its application ("Quit in
Calculator").

**State and actions.** `apps["ApplicationSwitcher.app"].data`
(`ClassicyApplicationSwitcherData`, `classicyApplicationSwitcherSettings`
fills the defaults): `paletteOpen`, `paletteAt` (where a palette with no
window record yet opens), `showNames` (default `true`), `iconSize`
(`"small"`), `orientation` (`"vertical"`), `keyboardCycling` (`true`) and
`cyclingShortcut` (`"⌃`"`); the palette's position is its window record's
(`apps["ApplicationSwitcher.app"].windows.applications`).

| Action (prefix `ClassicyAppApplicationSwitcher`) | Payload | Does |
|---|---|---|
| `TearOff` | `{ position?: [x, y] }` (desktop coordinates) | opens the palette, there when given (moving an existing window record) |
| `Close` | — | closes the palette |
| `SetPalette` | `{ showNames?, iconSize?: "small" \| "large", orientation?: "vertical" \| "horizontal" }` | sets the palette's options |
| `SetCycling` | `{ enabled?: boolean, shortcut?: string }` | turns keyboard switching on or off, or sets its chord (refused unless usable) |
| `Cycle` | `{ direction: 1 \| -1 }` | switches to the next or previous application |
| `Switch` | `{ app: { id }, hideFront?: boolean }` | switches to an open application (refused for an extension, a closed app, or under a modal window); `hideFront` hides the one that was in front |

None is scriptable. Helpers: `nextClassicyAppSwitcherAppId(ids, frontId,
direction)`, `classicyAppSwitcherChordDirection(shortcut, event)` (`1`,
`-1` or `0`), `classicyAppSwitcherReverseShortcut(shortcut)`,
`isClassicyAppSwitcherShortcut(shortcut)`, `classicyAppMenuEquivalentsInUse(sources)`,
`classicyAppSwitcherChordConflicts(inUse)`; internal (in the `.internal`
tracker and palette modules, out of the barrel):
`classicyAppSwitcherTearOffPosition(outline, desktop, menuBarHeight)`,
`classicyAppSwitcherPaletteLines(space, chrome, naturalSizes, gap?)`
(`space`: the room the desktop has along the line; `chrome`: the palette's
own frame along the line, what lies before the first button and after the
last, together; `gap`: the list's, between tracks),
`classicyCssLengthPx(value, whole)` (a computed length holding a percentage,
in pixels).

**Per package.** A package's `layout.applicationSwitcher.palette` (§8,
"Layout declarations") is `"tearOff"` (the default) or `"none"`. System 7
declares `"none"`: System 7.5's Application menu had no tear-off, and there
is no 7.5 palette to draw, so the menu does not tear off there and the
palette is not drawn (its state is kept, so switching back to Platinum
shows it again). The keyboard chord is behavior every package shares.

**The Application menu's order.** `appSwitcherAppsFrom` lists the
applications alphabetically by the name shown (the package's display name
included; a tie by id), as 8.5's Application menu and palette do
(`platinum-85-appmenu-order.png`) and 8.1's menu does
(`mac-os-8.1/platinum-81-appmenu-order.png`: Scrapbook, Note Pad, Key Caps
and Calculator launched in that order are listed Calculator, Finder, Key
Caps, Note Pad, Scrapbook, Stickies), so the menu, the palette and the
chord share one order, independent of the store's key order.
