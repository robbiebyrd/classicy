# Desktop and shell

The screen saver, the Control Strip, the Notification Manager, the Application Switcher, and selecting on the desktop.

Read this when you touch the desktop surface or one of the system extensions it mounts.

### Screen Saver

`ScreenSaver.app` (`src/SystemFolder/Extensions/ScreenSaver/`) is an extension
mounted by `ClassicyDesktop` that idle-activates a full-viewport screensaver.
The core holds the mechanism only (registry, overlay, reducer, control panel);
the savers themselves ship with an Appearance Package, Platinum's twelve in
`@classicy/appearance-platinum` (plan 0016-vbq) and Windows 98's seven in
`@classicy/appearance-windows98` (`src/screenSavers/`, offered under
`windows98` only: canvas savers that tick on Windows 98's 55 ms timer, draw
whole pixels and erase in black as GDI did, draw one still frame under reduced
motion and stop while the page is hidden, `useWindows98Saver.ts`; 3D Pipes in
WebGL).
Idle detection is **wall-clock** (document-level activity listeners + refs;
independent of the Classicy virtual clock, and never writes the store per
event — only the activate/deactivate transitions dispatch). The waking
keystroke/click is swallowed in the capture phase.

- State in `apps["ScreenSaver.app"].data`: `enabled` (default true),
  `timeoutMinutes` (default 5, clamped 1–240), `selectedSaver` (default
  unset: see Resolution below), `saverConfigs` (per-saver options), and transient `active`
  (stripped in `sanitizeStateForPersistence`).
- Actions (prefix `ClassicyAppScreenSaver`): `Activate` (scriptable),
  `Deactivate`, `SetSaver { saverId }`, `SetTimeout { minutes }`,
  `SetEnabled { enabled }`, `SetConfig { saverId, config }` (validated against
  the saver's zod schema).
- Register savers at module scope:
  `registerClassicyScreenSaver({ id, name, component, configSchema?, defaultConfig?, configComponent?, transparentBackground?, packages? })`
  (`ClassicyScreenSaverRegistry.tsx`). Re-registering an id replaces it,
  `packages` included (the Map keeps its original registration position).
  Options UI is two-tier: a custom `configComponent`, else a form derived from
  `configSchema` (`ClassicyScreenSaverConfigForm`, which identifies fields by
  zod's definition type, not `instanceof`, so a second copy of zod is
  tolerated). `transparentBackground` savers (Fade Out, Spotlight) reveal the
  live desktop through the overlay.
- Offer and resolution (`ClassicyScreenSaverOffer.ts`): `packages` names the
  Appearance Package ids a saver is offered under; absent or empty, every
  package. Only the active package's savers (`activeClassicyScreenSaverPackageId`,
  the id drawn) are listed (`listClassicyScreenSaversFor`) and run. The saver
  in effect (`resolveClassicyScreenSaverFor(packageId, selectedSaver)`) is the
  stored choice when offered, else the package's `defaultScreenSaver`
  (`ClassicyAppearancePackage`), else the first offered saver in registration
  order; the stored choice is never overwritten, so switching packages and
  back restores it. With none offered the panel reads "This appearance has no
  screen savers.", Test and the Control Strip's Sleep Now are disabled and
  the overlay never activates (no idle timer). `SetSaver`/`SetConfig` accept
  any registered saver, even one another package offers. Hooks and readers:
  `isClassicyScreenSaverOffered`, `subscribeClassicyScreenSavers`,
  `useClassicyScreenSavers`.
- The 12 built-ins ported from bryanbraun/after-dark-css live in Platinum
  (`packages/appearance/platinum/src/screenSavers/`; CSS is MIT, sprite art ©
  Berkeley Systems), registered at module load with `packages: ["platinum",
  "system7"]` by `screenSavers/platinumScreenSavers.ts` (imported by
  Platinum's `index.ts`, in its `sideEffects`, and bundled by System 7's
  `index.ts` by relative import, the one Platinum module System 7 imports,
  re-exporting none of it; `System7SourceImports.test.ts`) and exported from
  `@classicy/appearance-platinum` under their 3.0 names; both packages'
  `defaultScreenSaver` is `bouncing-ball`, and a host loading both registers
  the same ids twice, harmlessly.
  The core names no saver, art or Platinum saver id outside tests
  (`ClassicyCoreImportGraph.test.ts`). To offer one under another package,
  re-register it (`{ ...getClassicyScreenSaver(id), packages: [...] }`, or
  from Platinum's exported parts) with its id added to `packages`. Keyframes/classes are prefixed `classicySaver*`. Saver
  stylesheets are Sass partials (`screenSavers/<X>/_ClassicyScreenSaver<X>.scss`)
  listed once in the index `screenSavers/_platinumScreenSavers.scss`, which
  `styles/_screenSavers.scss` loads into Platinum's single package
  stylesheet, in `@layer classicy.package` at the root (`@at-root`), outside
  the `[data-classicy-appearance="platinum"]` scope, since the overlay is a
  portal; saver art ships as files in Platinum's `dist/assets`. System 7's
  sheet loads the same index the same way, from its own
  `styles/_screenSavers.scss` (the only Platinum stylesheet it loads), with
  its own pause rule, and its `dist/assets` ships the saver art too. The savers'
  ported art is exempt from the pixel and color gates by path.
- The `logo` saver's image comes from its own live registry
  (`screenSavers/Logo/ClassicyScreenSaverLogoRegistry.ts` in Platinum, in
  `sideEffects`; one registry per page, its state on `globalThis`, so the copy
  System 7's bundle carries joins Platinum's): `registerClassicyScreenSaverLogo({ id, name, src, width?, height? })`
  at module scope, exported from `@classicy/appearance-platinum`; `src` is a
  string or a `() => string` read when the logo draws (so a built-in logo
  follows the active package's `classicy.logo`/`system.macosSvg` icons);
  built-ins `berkeley-systems` (default), `classicy`, `startup-screen`
  (`CLASSICY_SCREEN_SAVER_LOGO_IDS`). Config `{ logo: id }` is picked in a
  custom `configComponent` pop-up (a schema enum could not list logos
  registered later); an unregistered id draws the default. The bounce
  keyframes read the mark's size from CSS custom properties, declared or
  measured on load, so any image travels edge to edge.
- The Screen Saver control panel
  (`ControlPanels/ScreenSaverManager/`) is part of `ClassicyControlPanels`.
- Overlay z-index is 100001 (above the dialog overlay and the menu bar over a modal, 99999, and startup 100000);
  reduced-motion users get a paused (static) saver: a stylesheet rule keyed
  on the overlay's id (`#classicy-screen-saver-overlay`) sets
  `animation-play-state: paused` (in the core's base sheet: it covers base-layer
  and host savers, but an `animation:` shorthand in a later layer resets the
  play state and beats it, so a package shipping savers in its own layer must
  carry its own reduced-motion pause rule: Platinum's `_screenSavers.scss`
  ends with one, after every saver, pinned by a test, and its saver styles set
  neither `animation-play-state` nor `cursor`), and the overlay also pauses its subtree's
  animations from JS when the saver mounts or changes and, through a
  capture-phase `animationstart` listener, every CSS animation that starts
  later — so CSS animations (stylesheet or inline, whenever they start) are
  paused. It pauses only running animations and, when reduced motion is
  turned off, resumes only those, so an animation a saver paused itself stays
  paused. Web Animations API `element.animate()` animations are not caught:
  savers should use CSS animations.
- The pointer is hidden by a stylesheet rule too
  (`html.classicyScreenSaverActive:has(#classicy-screen-saver-overlay) *`, no
  `!important`), so savers must set `cursor` from stylesheets, never inline —
  an inline `cursor` on a saver element shows the pointer over it. Browsers
  without `:has()` (Firefox < 121, Safari < 15.4, Chrome < 105) drop that
  rule; a separate `#classicy-screen-saver-overlay, … *` rule hides the
  pointer over the full-viewport overlay there.

### Control Strip

`ClassicyDesktop` mounts a `ClassicyControlStrip` at its lower left — the home
of the Sound control (the menu bar has no speaker widget). Its `controlStrip`
prop takes the strip's props (`disabledModules`, `defaultCollapsed`,
`defaultWidth`) or `false` to hide it; Storybook desktop stories opt out with
`parameters.classicy.controlStrip: false`.

Under a package whose layout declares `taskbar` (Windows 98) no strip is
drawn: `ClassicyDesktop` mounts the taskbar in its place, and the strip's
modules become the status area's notification icons (Windows Shell, [windows-shell.md](windows-shell.md)).

Modules come only from `registerClassicyControlStripModule`
(`ClassicyControlStripRegistry.ts`) — `{ id, label, icon, appId?, order?,
menuItems?, content?, fileIcon?, panel?, trayLabel? }`, called at module scope
(`panel` `{ id, name, icon, command? }` and `trayLabel` are read only by the
Windows shell's status area, never by the strip). There is no
`modules` prop. The registry is live (`useSyncExternalStore`), so the strip,
the control panel and the file system follow registrations made after mount.

- Function forms of `icon`/`menuItems` and the `content` component are hooks
  run inside the providers (each module is its own component, keyed by
  `id:revision`).
- `appId` ties a module to a mounted `ClassicyApp` — runtime presence via
  `ClassicyMountedApps.ts` (`ClassicyApp` marks itself on mount), never the
  persisted `apps[id]` record. Same `appId` re-registering replaces; another
  `appId` is ignored with a `classicyLog` warning.
- Built-ins register like any module: Sound (`classicy-sound`, order 10, no
  owner) from `ClassicySoundManagerProvider`'s import graph; Screen Saver
  (`classicy-screen-saver`, order 20, owner `ScreenSaver.app`) from the
  extension; Appearance (`classicy-appearance`, order 30, owner
  `AppearanceManager.app`; switches theme, and package when two or more are
  registered) from the Appearance control panel. All three files are in
  `package.json` `sideEffects`.
- System and registered modules **always show** unless the host lists them in
  `disabledModules` (not drawn, not offered in the control panel — published
  for it via `setClassicyControlStripDisabledModules`) or the user hides them.
- Persisted state: `System.Manager.Desktop.controlStrip` `{ visible, collapsed?,
  width?, hiddenModules, moduleOrder, edge?, bottom? }`, written by
  `ClassicyDesktopControlStrip{SetVisible,SetCollapsed,SetWidth,SetModuleHidden,SetModuleOrder,SetPosition}`.
  `defaultCollapsed`/`defaultWidth` apply only until the user changes them.
  Ids in `moduleOrder` lead; the rest follow in declared order. Settings for
  unregistered ids are kept.
- Moving it (#298, #299): Control-dragging the collapse box carries the strip
  up and down and docks it to the edge on the pointer's half of the desktop
  (`computeClassicyControlStripPosition`), between the desktop's bottom and
  the menu bar's underside; release stores `SetPosition { edge: "left" |
  "right", bottom }` (px above the desktop's bottom). The collapse box claims
  the Control-click's `contextmenu` and swallows the click, so it never
  collapses or raises the strip's menu. Docked right, the strip mirrors via
  CSS `order` (tab first, flipped; collapse box last), and the tab widens it
  when dragged — or arrowed — left. The offset is a CSS custom property
  (`--classicy-control-strip-bottom`), capped in SCSS so a shrunken desktop
  never pushes the strip off the top. Docked right, a package that registers
  the `controlStripTabRight` system-art key draws it unflipped as the tab
  (`classicyControlStripTabRight`; System 7 does, from 7.5.5), else the left
  tab mirrors. `--classicy-control-strip-phase` (`1px` while the strip's
  origin is odd, else `0px`; the base sheet owns it, as it does `-bottom`)
  lets a package align a screen-fixed pattern to the strip (System 7's 1-bit
  checker).
- The Control Strip control panel (`ControlPanels/ControlStripManager/`,
  `ControlStripManager.app`) edits all of it; the strip's contextual menu
  offers Hide Control Strip and Open Control Strip Control Panel.
- Each installed module is a read-only file (Extension type, so Finder won't
  open it) in the derived `Macintosh HD:System Folder:Control Strip Modules`
  (`ClassicyFileSystemControlStripModules.ts`), built like the Extensions
  folder and never persisted.

HIG p.125: a module for a control panel must include an "Open … Control Panel"
command (`classicyControlStripOpenControlPanelItem`).

The strip's layout is HIGOS8 Figure 6-15's. Under Platinum its cells'
colors are Mac OS 8.5's, held in the package's `controlStrip` color family,
because the figure prints a lifted palette. Bevels are background
layers drawn with the `classicy-px-rect` function
(`src/Appearance/vocabulary/_layout.scss`), and the tab, arrows and slider are
`ClassicyPixelArt` (rows of theme tokens rendered as SVG runs), so every pixel
follows the theme. Widths snap to whole modules (module width plus its
separator, `--control-strip-module-width` + `--control-strip-border-width`,
31 px under Platinum).

### Notification Manager

`classicyNotify({ appId, message?, mark?, icon?, sound?, removeOnActivate?,
onResponse? })` → id and `removeClassicyNotification(id)`
(`src/SystemFolder/SystemResources/Notification/`; Inside Macintosh:
Processes, ch. 5) let an app or host ask for attention from anywhere: a
module store (`ClassicyNotificationStore.internal.ts`, read with
`useClassicyNotifications`/`useClassicyNotifiedAppIds`), session state only.
The menu bar draws a ◆ beside a marked background app in the Application
menu (`ClassicyMenuItem.mark: "diamond"`, class `classicyMenuItemDiamond` in
the mark column, drawn by each package; entries carry `notified` from
`appSwitcherAppsFrom(apps, overrides, { frontAppId, notifiedAppIds })`, so the ◆ and ✓ follow the front app) and blinks each
request's icon (default the app's) over the Application menu's title (a
marked, listed app; on the request's frame the icon alone, centered in the
title, the name hidden but keeping its width, as Mac OS 8.5 draws it:
`classicyDesktopMenuAppSwitcherRequest`) or the Apple menu's, 1 s per frame
(`CLASSICY_NOTIFICATION_BLINK_MS`, measured on Mac OS 8.1), steady under
reduced motion; while a menu is open the blink stops on its frame and an
open title shows its own icon (observed on 8.1 for the Application title;
the Apple title's case is inferred, since stock 8.1 posts no unmarked
request to blink there; `ClassicyMenu`'s `onOpenItemChange`), no timer under window placement, and each carrying
title has an `aria-description` naming its apps
(`ClassicyNotificationBlink.internal.ts`). `ClassicyDesktop` mounts
`ClassicyNotificationController` (`.internal.tsx`): the sound once at the
alert volume (`classicyAlertVolumeSoundAction`; silent when muted), one
`ClassicyAlert` at a time over the front app (`useFrontAppId`; over an
extension's own dialog, as that extension's window, while the dialog holds
the focus, so answering hands the focus back to it; `playSound={false}`; the
window's `playAlertSound={false}`), moved to the app in front if its owner
quits or hides (no overlay wrapper; its window id carries a per-page token,
and `sanitizeStateForPersistence` drops every modal window record),
`onResponse` after OK, and removal when the
app comes forward (it becomes the front application, `frontAppIdOf`, so a
click back from Apple Guide's floating window or an extension's dialog
handing the focus back brings nothing forward; unless `removeOnActivate:
false`, or the alert's own window brought it forward, as with no app in
front when the host is the notifying app), when the user answers an alert
its own app hosts (same opt-out), or when it quits; it waits for its second commit and while a boot
screen covers the desktop (`useClassicyBooting`, the theme links' hold: Classicy's own power-on and
startup screens, and a host's `bootScreen` that calls `useClassicyBootScreenActive`). HyperCard stacks cannot
post (no scriptable action). Details: `docs/AGENT-REFERENCE.md` §4.11.

### Application Switcher

`ClassicyDesktop` mounts `ClassicyApplicationSwitcher`
(`src/SystemFolder/Extensions/ApplicationSwitcher/`, extension
`ApplicationSwitcher.app`, story 0231-8c6), Mac OS 8.5's Application
Switcher (references: 8.5 on Infinite Mac,
`packages/appearance/platinum/resources/screenshots/mac-os-8.5/`; HIG7
pp.93-95). The Application menu's title is 8.5's: the front application's
icon and name, as wide as that name (no width reserved for the other open
applications', so a switch moves the clock), its left edge a grip
(`data-classicy-part="switcher-grip"`, `ClassicyAppMenuTitleGrip.internal.tsx`,
beside the title, so a press on it never opens or tears off the menu):
dragged, the title follows live between its icon alone and its whole name,
the name cut with an ellipsis (`--classicy-app-menu-title-width` on the
bar); let go, right gives the icon alone, left the name, for every
application (`ClassicyDesktopSetAppMenuName`,
`Desktop.appMenuShowsName`, persisted; TN1142's Menu Manager); Escape
cancels; an ARIA window splitter out of the Tab order (8.5 has no key for
it). Platinum draws 8.5's grip pixel for pixel and the title's geometry
from its `menuBar` knobs (`_Menu.scss`: 6 + 16-px icon + 5 + name + 7, 11
from the bar's end, the clock's ink 7 clear of the grip); System 7 hides the
grip and keeps its icon-only title. Dragging past the Application menu's bottom (3 px) with the
button held from a press on it shows a dotted outline of the menu (centered
on the pointer, bottom at the pointer) and, let go, opens the palette there
(`ClassicyAppSwitcherTearOff.internal.tsx` in the screen bar; a pulled-down
press on the closed title opens the menu first; Escape, a lost pointer
stream or an open modal window cancels): a utility window titled "Applications" (`utilityTitle`)
with a bevel button per app the menu lists (`appSwitcherAppsFrom`, now
**alphabetical by display name**, which the menu, palette and chord share),
the front app's held down, a hidden app's icon dimmed (`iconDimming`), no
◆ (8.5 draws none there); click switches (`focusApp`, a hidden app shown),
Option-click also hides the app that was in front; the zoom box sets names
/ Option: icon size / Option-Shift: orientation (`onZoomBox`; horizontal
puts the drag bar down the left side under a package with
`layout.window.sideTitleBar`, the palette passing the window
`titleBarSide="left"`, and leaves it across the top under any other,
[windows.md](windows.md)). It floats in the floating layer, an
extension's menuless window, and never takes the bar, the focus or the
keyboard (a press in it moves no DOM focus, a switch from it releases a
focus left elsewhere); modals stay above it and dim its buttons (8.5 dims
them under a dialog). A tear-off's release and its click are swallowed (no
window under it comes forward), and the stored position is kept on the
desktop (`classicyAppSwitcherTearOffPosition`). Platinum draws it as 8.5
does: the floating window's frame, bar and dots (`platinum-windoid`,
[theming.md](theming.md)), with 8.5's taller bar, #777777 dots and face-colored top right
bevel corner (`$face-corners`; 8.1's is white), and its own packed buttons
in a sunken well, each icon 4 px in from its button's edge, named buttons
at least 8.5's 150 px wide (knob `applicationSwitcher.namedButtonWidth`, on
the core floor), names at `--ui-font-size-small`
(`components/_ApplicationSwitcher.scss`); collapsed across, under a package
with `layout.window.sideTitleBar`, it keeps its height and shows its side
bar alone, so its three boxes stay in reach (Platinum's `_Window.scss`
restates that height over its floating window's collapsed one, which the
package layer would otherwise apply); without the key its bar is across the
top, and where the package's collapse is `shade` it collapses to that bar,
as a column does (under Windows 98, whose palette is a tool window and whose
`layout.window.collapse` is `minimize`, the palette has no collapse box and
does not collapse, in either orientation); more apps than a column the
desktop can hold wrap into another column
(`classicyAppSwitcherPaletteLines`, from the desktop's
capacity, no more than the window's maximum height (its computed
`max-height`, a `calc()` in a browser, resolved by `classicyCssLengthPx`),
filled by the buttons' natural sizes: their copies' sizes along the line in
one hidden, unwrapped, content-sized copy of the list, so the palette's own
wrap never changes the count and it settles; counted when the buttons' list
mounts (after a reload the window's record exists a render before the
floating layer draws it), and again when the desktop resizes, a button's
natural size changes, the buttons change (keyed by app id) or the theme
changes, never the palette's place: a move
never reshapes it, and a palette dragged past an edge clips like any window;
across, the contents lay the list out as a stretched flex item, so a
package's well fits the window; `bin/check-app-switcher-palette.ts --port
<n> [--browser chromium|firefox]` checks the count, the settle, what the
window cuts, the collapsed horizontal palette's boxes and the named width
in a browser, in the `ManyApplications` and `Palette` stories, and two
reloads of saved state in the `Persisted` story, whose page keeps its
desktop state as a host's does (Storybook's
`parameters.classicy.persistence`, `StorybookSavedDesktop.ts`; every
other story saves nothing)); hidden apps' buttons and menu
rows carry `aria-description` "Hidden"; it shows no icon in the startup
parade (`bootIcon={false}`, which an extension may now pass; 8.5's has
none, `platinum-85-startup-parade.png`). The menu's alphabetical order is
8.1's too (`mac-os-8.1/platinum-81-appmenu-order.png`).
State `apps["ApplicationSwitcher.app"].data` (`paletteOpen`, `paletteAt`,
`showNames`, `iconSize`, `orientation`, `keyboardCycling`,
`cyclingShortcut`; position in the window record `applications`), actions
`ClassicyAppApplicationSwitcher{TearOff,Close,SetPalette,SetCycling,Cycle,Switch}`.
The chord (default **⌃`**, Shift for the previous app; Control-Tab and
Alt-Tab never reach a page) switches through the menu's order with no
overlay, read on the document in the capture phase (ahead of the menu bar's
dispatcher), skipped while a modal is open (a hidden or quit application's
not counting, as for the menu bar) or the screen saver shows,
matched by key or physical `code` (a letter by the character typed only;
⌃⌘ needs both), and registered as two global shortcuts; a switch by it
hands the keyboard to the app switched to, as a palette switch does (a
focus left in another app's window is released,
`ClassicyApplicationSwitcherKeyboard.internal.ts`); Help ▸ Keyboard
Shortcuts… ends with its pages on switching (each fitting the guide's six
lines, the palette's only where the menu tears off,
`classicyApplicationSwitcherShortcutPages`), which turn it off or record
another (`ClassicyKeyboardEquivalentField`, `groupBox={false}`; Control,
Option or Command, no Shift;
refused when any open app's menus use it, with or without Shift, Control
and Command as one: `classicyAppSwitcherChordConflicts`). A package's
`layout.applicationSwitcher.palette` is `"tearOff"` (default) or `"none"`
(System 7: no tear-off, palette not drawn, state kept). Details:
`docs/AGENT-REFERENCE.md` §4.12.

### Desktop Selection

The desktop's icons select as Mac OS 8's did (a click selects one, a press on
empty space clears and draws `classicyDesktopSelect`) unless the package's
layout says otherwise, each behind its key (WIG Ch.5 pp.38-43; App. A Tables
A.2, A.3): `selection.modifiers: "windows"` makes Control/⌘-click toggle,
Shift-click take the anchor's rectangle and both set it to the anchor's state
(`ClassicyDesktopIconSelect { iconId, mode: "toggle" | "range" | "addRange" }`,
`classicyDesktopIconSelection`, `classicyDesktopIconRectRange`), a modified
press on an unselected icon applying at the press and on a selected one at the
click, so a drag carries the selection; and makes a Shift or Control rectangle
keep the selection (`classicyDesktopSelectPress`'s `keep`,
`classicyDesktopBoxSelection`, `ClassicyDesktopFocus { keepIconSelection }`).
`selection.keyboard: "windows"` makes Space select (Control/⌘ toggles, Shift
extends), Enter alone open and the icons `role="option"`;
`selection.iconNavigation: "roving"` makes the focus icon
(`classicyDesktopFocusIconId`) the one Tab stop. The anchor and the focus icon
are session fields (`Desktop.selectionAnchor`, `Desktop.focusIcon`, written
only under those keys, by `ClassicyDesktopIconSelect` and
`ClassicyDesktopIconMoveFocus`; stripped by `sanitizeStateForPersistence`).
The desktop's keys (`classicyDesktopKeyCommand`, `classicyDesktopListboxAttributes`
in `Desktop/ClassicyDesktopKeyNav.ts`) and the rectangle's wiring are in
`ClassicyDesktop`: a press on the empty desktop goes by
`classicyDesktopSelectPress` (button 2 may start the rectangle, its menu at
the release; a third button does nothing under `mouse: "windows"`), the
outline carries `classicyDesktopSelectEmpty` while it is 0 x 0, Escape takes
the rectangle back under `input.escapeCancels`, the arrows, Home, End, the
page keys and Space go to `classicyDesktopKeyCommand`, and the root spreads
`classicyDesktopListboxAttributes`.

Desktop icons follow the grid the desktop draws: `Desktop.iconGrid`
(persisted) records the grid (`desktop.iconGridOrigin`, pitches, insets,
whether the package draws a taskbar) their locations were laid out in, and
when the grid drawn differs (a package switch, a theme or edit that changes
the icon metrics, a save loaded under another package) every drawn icon goes
to the same column and row of the new grid, fractions kept, counted from its
origin corner, in the same store update (`followClassicyDesktopIconGrid`,
`Desktop/ClassicyDesktopIconGridFollow.internal.ts`, run by the reducer
around `ClassicyDesktopChange*`, `ImportTheme` and `LoadThemes`, and by the
store's registration, drawn-package and load paths; store-free math in
`ClassicyDesktopIconGridMap.ts`). So Windows 98's icons from the top left
mirror onto Mac OS's from the top right and back, and a round trip returns
them (to a thousandth of a pixel; the icon draws at the nearest). Hidden
icons and every other field are left alone; a save with no record moves
nothing (the grid drawn before an appearance action stands in) and the next
save records it. The Finder refreshes its drive icons in place when its commands
change (a switch to or from Windows 98), rather than taking them away and
adding them again, which laid the whole desktop out afresh.

### Selection Rectangle

A drag from empty space selects icons with a rectangle, as the Mac OS 8.1
Finder does (story 0228-e9l): on the bare desktop, in a file browser's icon
view (around the icons, the window contents below them included) and in its
list view (a row's name cell beside its icon and name, or below the rows).
One engine, `useClassicyMarqueeSelection`
(`File/useClassicyMarqueeSelection.internal.ts`): a press without Shift
deselects at once; the rectangle starts at 2 px of travel
(`CLASSICY_MARQUEE_THRESHOLD`); an item is touched by its icon's opaque
pixels (`readClassicyIconOpaqueMask`, the drag outline's alpha rule, cached
by image and size) or its label's box, live as it grows and shrinks; Shift
keeps the selection and toggles what it touches, Command does nothing more;
a Control-press, like a right-press (HIGOS8 p.93), is the contextual-menu
click on the desktop and in a file browser, icons, rows and empty space
alike (`ContextualMenu/ClassicyContextualPress.internal.ts`, as 8.1 does it:
empty space deselects, an item is selected as a press selects it, a
selection it is in kept; no drag or rectangle; the menu, sent from the
target off macOS, and the click after it swallowed); release keeps it,
Escape restores the selection from before the press (8.1 did not cancel;
the story asked), every other key but a modifier is held off while it lasts,
a lost pointer stream ends it where it is; held past a window's contents
(less a list's sticky titles) it scrolls a line (`CLASSICY_SCROLL_LINE_STEP`)
every `CLASSICY_PRESS_REPEAT_INTERVAL_MS`, and is clipped there, never
re-framed: a clip box (`classicySelectionMarqueeClip`, no stacking context)
holds the part `data-classicy-part="selection-marquee"`
(`classicySelectionMarquee`, base: absolute, z-index 15, under the desktop's
windows) at the whole rectangle, with the desktop's corner as
`--classicy-pattern-origin-x`/`-y`. The package draws it (the core draws no
look; a package that does not shows an invisible rectangle): Platinum two
pixels, System 7 one, both the 50% checker in XOR laid from the desktop
(`mix-blend-mode: difference`, knobs `selectionMarquee.width`/`tileSize`).
Under Windows' modifiers (`selection.modifiers` and `fileBrowser.keys`
"windows", Windows 98) Shift keeps the selection and adds what the rectangle
touches and Control (or ⌘) toggles it (`classicyIconMarqueeSelection`,
`classicyDesktopBoxKeep`/`classicyDesktopBoxSelection`, passed to the engine
as `keepsSelection`/`combine`), a Control-press is no contextual-menu click
(it copies or toggles there), and button 2 under `selection.secondaryButton`
"select" clears the selection and starts a rectangle. The file browser's
rectangle also carries `classicyFileBrowserSelect` and the desktop's
`classicyDesktopSelect`, which Windows 98 draws as DrawFocusRect's dots
(Windows 95's `startClassicyFileBrowserMarquee` engine stays exported, with
its tests, unused by the views).
The desktop selects through `ClassicyDesktopIconSelectBox` (Shift-press:
`ClassicyDesktopFocus { keepSelection: true }`, Windows' `keepIconSelection`
too); the icon view keeps its icons' selection (`ClassicyIcon`'s
controlled `selected`, `onSelectClick` and `onSelectPress`): under the Mac's
keys (Mac OS 8.1's Finder, whatever `selection.selectOn` says for lists) a
press on an unselected icon selects it alone, a press on a selected one
leaves the selection to the click, a click selects alone, Shift or Command
toggles; the click ending a drag, a press past `CLASSICY_FILE_DRAG_THRESHOLD`
(4 px), is none, a `detail` 0 click always counts; and drags a selection as
one (`fileDragParts`, `moveBy`; `fileBrowser.iconSelection` "perIcon" keeps
a drag to the icon pressed), moves it with the arrow keys and Tab as 8.1 did, by the same rules
as the desktop's (`iconForArrowKey`, `iconForTabKey` in
`ClassicyDesktopKeyNav.ts`: an arrow from the icon selected last for
Right/Down, first for Left/Up, with none the first or last icon in reading
order; Tab/Shift-Tab the next or previous name, with none the first or
last, and past the last (first) name the keyboard leaves the icons for the
page's next (previous) stop, `moveClassicyFocusOutOf`
(`Keyboard/ClassicyTabbable.internal.ts`), where 8.1 wrapped: in a page a
wrap is a keyboard trap, WCAG 2.2 SC 2.1.2),
takes the keyboard from a press on its empty space (the `mousedown`
`preventDefault`ed, so the browser's focus never lands on the desktop) and
from window activation (its holder is the browser's `focusTargetRef`),
keeps its selection when the window switches to the list view and back
(`ClassicyFileBrowser` carries it across `display`, as Mac OS 8.1's View
menu did; both views report it through `onSelectionChange`), and lends Select All
through the browser's `selectionApiRef` (Finder's Select All is ⌘A, marked
`nativeShortcut` like every editing command: the focused file browser takes
the key, a text field keeps it); the list view selects through
`ClassicyTableSelectionApi.select` (which moves the keyboard cursor), and
swallows only the gesture's own click (`detail` > 0). Details:
`docs/AGENT-REFERENCE.md` §7, "Selection rectangle".
