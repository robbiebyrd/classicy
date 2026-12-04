# Release notes: 4.0

4.0.0 is a major release: it renames how the UMD bundle ships and removes
every deprecated API. Read **Breaking changes** and work through the
**Migration** checklist first, then **Changes**: behavior every host sees
without changing a line, such as windows that drag as an outline. The rest
are new features and fixes a host may use or meet.

## Breaking changes

### The UMD bundle ships under two names, and `require` is Node's alone

Every package (`@classicy/classicy` and each Appearance Package) ships its
UMD bundle under two names, byte for byte the same file:

| File | For | Named by |
|---|---|---|
| `dist/<name>.umd.cjs` | Node's `require()` | `main`, and the exports map's `require` under `node` |
| `dist/<name>.umd.js` | `<script>` tags and CDNs | the new `unpkg` and `jsdelivr` fields |

(`<name>` is `classicy`, `appearance-platinum`, `appearance-system7` or
`appearance-windows98`.) The exports map's `require` entry is
`{ types: <the .d.cts declarations>, node: "./dist/<name>.umd.cjs", default: null }`.

- **`require()` in Node works.** In 3.11 the exports map's `require` named
  `dist/<name>.umd.js`, which Node reads as an ES module in these
  `"type": "module"` packages, so `require("@classicy/classicy")` threw.
  Under the `.cjs` name Node runs the bundle as CommonJS. It needs Node
  20.19, 22.12 or later (the core requires `react-player`, which ships ES
  modules only); on an older Node, on 22.10 and 22.11, or under
  `--no-require-module`, the bundle's first statement throws an error that
  names those versions. A stack trace names `dist/<name>.umd.cjs` and its own
  lines and columns, and `--enable-source-maps` maps it through
  `dist/<name>.umd.js.map`, which both names share. A CommonJS TypeScript
  host type-checks `require()` against the `.d.cts` declarations.
- **A browser bundle that `require()`s a Classicy package fails at its
  build** (esbuild and webpack report the package's `require` entry as
  disabled): `import` it instead, as for any bundler. In 3.11 the bundler
  took the UMD bundle as an ES module, which then threw when the page ran.
- **Jest 29's jsdom environment** resolves under `browser`, so it needs
  `testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`
  (or a `moduleNameMapper` to `require.resolve(name)`); Jest 30 needs none.
- **`main`** names `dist/<name>.umd.cjs` (3.11: `dist/<name>.umd.js`). Only a
  resolver that reads no exports map reads it, and such a resolver is a
  CommonJS one.
- **`<script>` tags and CDNs** keep `dist/<name>.umd.js`, unchanged, with
  the same globals (`classicy`, `classicyAppearancePlatinum`, …). The new
  `unpkg` and `jsdelivr` fields name it, so a bare package URL
  (`https://unpkg.com/@classicy/classicy`,
  `https://cdn.jsdelivr.net/npm/@classicy/classicy`) serves the script-tag
  file, not `main`'s. Never point a `<script>` tag at the `.cjs` name:
  jsDelivr serves a `.cjs` file as `application/node` with `nosniff`, so the
  browser refuses to run it (unpkg serves it as `text/javascript`).

Details: [`HOSTING.md`](HOSTING.md), "Server rendering (Next.js, Remix, Astro)", and
`docs/AGENT-REFERENCE.md` §1 (stories 0223-a0y and 0224-siu).

### Removed deprecated APIs

Every API 3.x marked deprecated is removed in 4.0. Each entry says what it
was, what to use instead and, where it helps, the line before and after.
Saved desktop state from 3.x still loads: only code-facing APIs went, never
a migration that reads an old saved shape.

#### App registration

##### `registerAppEventHandler(prefix, handler)`

Routed actions whose type starts with `prefix` to `handler`, and recorded no
manifest (so no balloon help, no stack-script discovery, no dev-mode state
check). Use `registerApp`, which takes the same `prefix` and `handler` beside
the app's described manifest. Behavior is the same: a prefix registered
twice still routes to the first handler.

```ts
// 3.x
registerAppEventHandler("ClassicyAppNotes", notesReducer);
// 4.0
registerApp({
  id: "Notes.app",
  description: "Keeps short notes.",
  prefix: "ClassicyAppNotes",
  handler: notesReducer,
  actions: { ClassicyAppNotesAdd: { description: "Add a note." } },
});
```

##### `registerClassicyUntrustedActionAllowlist(type)`

Added an action type to the allowlist an untrusted dispatch (a HyperCard
stack script) must clear. Declare the action in a manifest with
`scriptable: true` instead; it is added to the same allowlist, can never pass
the guarded-route floor, and has its script arguments checked against its
`params`. A reviewed effect with no reducer of its own needs no `prefix` or
`handler`. `isUntrustedActionAllowed`, `isUntrustedActionAllowlisted` and
`getClassicyUntrustedActionAllowlist` remain.

```ts
// 3.x
registerClassicyUntrustedActionAllowlist("ClassicyAppMyCustomEffect");
// 4.0
registerApp({
  id: "MyHost.app",
  description: "The host's reviewed stack-script effects.",
  actions: {
    ClassicyAppMyCustomEffect: { description: "Show the score.", scriptable: true },
  },
});
```

##### `activateApp(ds, appId)`

An alias of `focusApp`. Call `focusApp(ds, appId)`. The
`ClassicyAppActivate` action is unchanged.

##### `isFinderData(data)`

Finder's hand-rolled type guard for `apps["Finder.app"].data`. Use
`parseAppData<FinderData>("Finder.app", data)`, which checks the data against
Finder's registered state schema and returns it typed, or `undefined`.

```ts
// 3.x
const finder = isFinderData(raw) ? raw : {};
// 4.0
const finder = parseAppData<FinderData>("Finder.app", raw) ?? {};
```

#### `ClassicyApp` props

##### `noDesktopIcon`

Kept an app off the desktop. Pass `showDesktopIcon={false}`.

##### `inApplicationsFolder`

Listed the app in the Applications folder. Pass `showInApplicationsFolder`
(it defaults to `true`; `showInApplicationsFolder={false}` keeps an app out).

```tsx
// 3.x
<ClassicyApp id="TV.app" name="TV" icon={icon} noDesktopIcon inApplicationsFolder />
// 4.0
<ClassicyApp id="TV.app" name="TV" icon={icon} showDesktopIcon={false} />
```

#### Sound

##### `ClassicySoundStateEventReducer` and `seedSoundState`

The impure sound reducer (it built Howler players and played inside the
reducer, twice under StrictMode) and its seed, kept for a sound provider of
the host's own. Mount `ClassicySoundManagerProvider` (`Classicy` and
`ClassicyAppManagerProvider` already do), which reduces with the pure
`classicySoundStateReducer`, seeds with `seedClassicySoundState`, builds the
players with `buildClassicySoundPlayers` and runs the queued plays with
`runClassicySoundCommand`. They are no longer re-exported from
`ClassicySoundManagerContext` either. The sound reducer's warning for an
unknown action is now logged under the `ClassicySoundManager` subsystem.

##### `CLASSICY_ALERT_SOUNDS` and `DEFAULT_ALERT_SOUND`

Platinum's seven alert sounds and its default, Sosumi, as constants. The
alerts come from the active sound pack: read them with
`classicyPackAlerts(pack)`, the default with `classicyPackDefaultAlert(pack)`
and the alert that plays with `resolveClassicyAlertSound(pack, stored)`.

##### `ClassicyDesktopMenuWidgetSound`

The menu-bar mute toggle, not mounted since sound moved to the Control Strip.
Use the Control Strip's Sound module (`classicy-sound`), shown by default;
under the Windows shell it is the taskbar's volume icon. Its class,
`classicyDesktopMenuWidgetSound`, is gone from the vocabulary and from
Windows 98's stylesheet.

#### No-op props and their classes

Each did nothing but add a class no stylesheet drew; the class is gone from
the vocabulary too.

| Component | Removed | Class it added |
|---|---|---|
| `ClassicyMenu` | `isSubmenu` (never read; style nested lists with `subNavClass`) | none |
| `ClassicyInput` | `isDefault` | `classicyInputDefault` |
| `ClassicySpinner` | `isDefault`, `placeholder` (the field always holds a number) | `classicySpinnerDefault` |
| `ClassicyDatePicker` | `isDefault`, `placeholder` (the fields always show a date) | `classicyDatePickerDefault` |
| `ClassicyTimePicker` | `isDefault` (its `placeholder` stays) | `classicyTimePickerDefault` |

Drop the prop: `<ClassicyInput id="name" isDefault />` becomes
`<ClassicyInput id="name" />`. A host stylesheet that targeted one of the
classes matches nothing now.

#### Types

##### `ClassicyContextMenuOptions`

An alias of `ClassicyContextualMenuOptions`, the options
`showContextMenu(items, at, options)` takes. Import
`ClassicyContextualMenuOptions`.

#### Theme variables

##### `--checkbox-x-mark-font-size` and `--checkbox-x-mark-line-height`

Two derivations `getThemeVars` still emitted for a host stylesheet, read by
nothing since Platinum draws HIGOS8 Figure 2-8's X itself. A host rule that
read them sizes from `--ui-font-size` instead (they were 1.25 and 0.65 times
it). `CLASSICY_THEME_DERIVATIONS` lists 124 names.

#### Platinum's SCSS

##### `platinum-slider-thumb($body-gradient)`

The mixin that drew Platinum's slider indicator before 3.5, a pentagon from
the `sliderThumb` and `sliderStrikes` art, exported through
`@classicy/appearance-platinum/scss/*`. Platinum's slider is drawn from
HIGOS8 Figure 2-17 now; a host that wants the old indicator writes it from the
art, which stays registered (`var(--classicy-art-slider-thumb)`,
`var(--classicy-art-slider-strikes)`).

#### Builds

##### `@classicy/classicy/fonts`

A no-op entry (`dist/fonts.js` and `dist/fonts.d.ts`) kept so 2.x's
`import "@classicy/classicy/fonts"` lines resolved. An Appearance Package
registers its own fonts. Delete the import; it no longer resolves. The
`./fonts` export and its `sideEffects` entry are gone too, and the core's
`verify:dist` now fails if either file comes back.

```ts
// 3.x
import "@classicy/classicy/fonts"; // did nothing
// 4.0: no line
```

## Migration

- [ ] Install every Classicy package you use at `^4.0.0`, together
      (`@classicy/classicy` and each `@classicy/appearance-*`).
- [ ] In a browser app, `import` Classicy; replace any `require()` of a
      Classicy package in code a browser bundler builds.
- [ ] In Node, `require()` works on Node 20.19, 22.12 or later; on an older
      Node, `import` Classicy (the ES build). To require a file by its path,
      require `@classicy/classicy/dist/classicy.umd.cjs` (the `.js` name is an
      ES module to Node).
- [ ] Jest 29 with jsdom: add
      `testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`
      ([`HOSTING.md`](HOSTING.md#jest), "Jest").
- [ ] A `<script>` tag that loads `dist/<name>.umd.js` needs no change; keep
      it on the `.js` name, never the `.cjs` one. A bare unpkg or jsDelivr
      URL now serves the `.js` file.
- [ ] A tool that read `main` to find the script-tag file reads `unpkg` (or
      `jsdelivr`) instead: `main` names the `.cjs` name now.
- [ ] Replace each removed deprecated API with its replacement (above).

## Changes

Not breaking, but every host sees them, with no change to its code.

- **Windows drag as an outline under Platinum and System 7.** A move or a
  resize leaves the window where it is while an outline of its frame (a
  resize: the grow image) follows the pointer, and the window moves or
  resizes at the release, as Mac OS 8 and System 7 draw it. A package
  chooses with `layout.window.dragFeedback`; Windows 98 keeps the live drag.
  To keep windows following the pointer under every package, set
  `windowDragFeedback="live"` on `Classicy` (or `ClassicyDesktop`).
  AGENT-REFERENCE §4.1, "Dragging, the desktop's box and the keyboard"
  (story 0236-2f8).
- **The first click in an inactive window only brings it forward.** Its
  contents hear none of that press (Mac OS's first click; HIG7 p.139); the
  title bar, frame and the window's own menu bar act as before. A window's
  `clickThrough` (a CSS selector) names elements whose first click also
  acts, as the Finder's icon views pass their icons. Floating, utility and
  modal windows are unaffected. AGENT-REFERENCE §4.1, "Dragging, the
  desktop's box and the keyboard".
- **Platinum's menus are Mac OS 8.5's.** The menu bar's titles and the
  menus' rows are laid out as 8.5's; a press on a title opens it at once
  (released over an item it chooses it, elsewhere in the menus it stays
  open); on a narrow screen the bar stays one row, condensing and then
  truncating its titles (`data-classicy-menu-bar-fit`). The row a menu
  tracks under the pointer carries the `hover` state class, which the
  package draws, in place of CSS `:hover`: the base sheet draws no hover
  highlight, so host CSS that styled `.classicyMenuItem:hover` styles
  `.classicyMenuItem.hover` instead. A keyboard-driven list carries
  `focused`. AGENT-REFERENCE §4.5, "Menu keyboard and press tracking".
- **Platinum's file dialog is Mac OS 8.5's Navigation Services dialog**
  (`layout.fileDialog.kind: "navigation"`): a movable, resizable window
  titled "Open: <app>" or "Save: <app>", with the Location pop-up, the
  Shortcuts, Favorites and Recent buttons and a sortable list, each
  application's dialog remembering its place, folder and sort
  (`Desktop.fileDialogs`). System 7 keeps its Standard File box. Apps open
  it as before, through `ClassicyFileOpenDialog` and `ClassicyFileSaveDialog`.
  AGENT-REFERENCE §8, "Layout declarations" (`fileDialog.kind`).
- **The Finder's alerts are 8.5's movable alerts under Platinum** (Empty
  Trash, Reset PRAM, the Finder's refusals; `ClassicyAlert`'s
  `position="finderAlert"`, `layout.window.finderAlerts: "finderMovable"`).
  System 7's stay fixed where 7.5's Finder put them.
- **The Apple menu is sorted.** Its items after the About section are listed
  alphabetically, each divider-delimited group on its own, and it holds
  Recent Applications and Recent Documents (below).
- **The Application menu's title is Mac OS 8.5's.** It is as wide as the
  front application's name (no room reserved for the longest open app's, so
  a switch moves the clock), and its grip drags between the icon alone and
  the name, for every application (`Desktop.appMenuShowsName`, saved). The
  menu lists the open applications alphabetically by the name shown
  (below, "the Application Switcher").
- **Desktop icons follow each package's icon grid.** A package switch (or a
  theme that changes the icon metrics, or a saved desktop loaded under
  another package) carries every desktop icon to the same column and row of
  the new grid, counted from its own corner: Windows 98's icons, laid out
  from the top left, mirror onto Mac OS's from the top right, and a round
  trip puts each back. In 3.x a switch did not move them. The grid the
  icons were laid out in is saved as `Desktop.iconGrid`, so a
  `registerClassicyStateAdapter` backend's snapshots carry it.
  AGENT-REFERENCE §8, "Layout declarations" (`desktop.iconGridOrigin`).
- **Windows keep their frame on the desktop.** A window's inline
  `max-height` and `max-width` keep its frame, shadow and grow box inside
  the work area from where it is, so a zoom, a resize or a desktop that
  shrank never leaves its grow box off-screen; a window opens where it is
  drawn whole. `scrollable="whenCapped"` makes a window that does not scroll
  at its size scroll while the caps hold it smaller (About This Computer).
  AGENT-REFERENCE §4.1.
- **Apple Guide's window is sized to its page**, growing or shrinking as
  the pages turn, as Mac OS 8.5's; a topic's pages never scroll.

## Builds: the ES bundles start with `"use client"`, and the desktop renders on a server

- `@classicy/classicy`'s ES entry starts with `"use client";`, so a Next.js
  server component imports Classicy's components directly. Rollup used on
  its own prints one harmless `MODULE_LEVEL_DIRECTIVE` warning for it, which
  an `onwarn` filter silences; Vite, Remix, React Router and Astro hosts are
  unaffected. An Appearance Package registers itself when it runs, so import
  it from a client module.
- The bundles load in Node with no DOM, so a server-rendering host needs no
  `ssr: false` import. On the server `ClassicyDesktop` renders an empty shell
  (`<div class="classicyDesktop">` with your `className` and `style`), which
  hydration matches; the desktop draws right after. Lone components render in
  full.

Details: [`HOSTING.md`](HOSTING.md), "Server rendering" and "Next.js (App Router)"; AGENT-REFERENCE
§1.

## The virtual clock keeps running across a reload (`clockPersistence`)

`ClassicyAppManagerProvider` (and `Classicy`) take a new prop,
`clockPersistence: "offset" | "absolute"`, that chooses how the desktop
state saves the virtual clock (`System.Manager.DateAndTime`).

- **`"offset"`, the new default**, saves the clock's lead over the host's
  clock (`DateAndTime.clockOffsetMs`) instead of its time. The clock keeps
  running while the page is closed, so a reload shows the right time, and the
  menu bar clock's minute tick no longer changes the saved state every
  minute. A paused clock, or one held at its upper bound, is saved as the
  moment it stopped at.
- **`"absolute"`** saves the moment the clock last showed
  (`DateAndTime.dateTime`), as 3.11 and earlier did, so a reload resumes from
  there.

It is a developer's option, never a user setting, and is never saved.
Setting the time, a time zone, Pause and Resume, and
`ClassicyManagerDateTimeLock` / `Unlock` work as before under both.

**Upgrading.** A save written by 3.11 or earlier holds `dateTime` alone and
loads as it did: under `"offset"` its first load shows the moment it was
saved at, and from then on the clock keeps running across reloads.

**Desktop state adapters and backends.** Under the default `"offset"`, the
saved state (`localStorage["classicyDesktopState"]`, and so every snapshot
a `registerClassicyStateAdapter` adapter receives) holds a running clock as
`System.Manager.DateAndTime.clockOffsetMs`, with no `dateTime`; a paused
clock, or one held at its upper bound, still holds `dateTime`. A backend
that reads `dateTime` from a snapshot reads `clockOffsetMs` too (the clock's
time at any moment is the host's time then plus it), or the host sets `"absolute"`, which keeps
`dateTime` in every snapshot as before. The change key that decides
whether to send, and `seq`, leaves both fields out.

**Projects that run on real time must set `"absolute"` in their own
project.** A project whose clock is a playback position, such as
911realtime.org ([github.com/keeping-history/rt911](https://github.com/keeping-history/rt911)),
which replays a historical day in real time, needs a returning visitor to
resume where they left off rather than skip ahead by the time they were away:

```tsx
<ClassicyAppManagerProvider clockPersistence="absolute">…</ClassicyAppManagerProvider>
// or, with the one-tag form:
<Classicy clockPersistence="absolute">…</Classicy>
```

## New: the Notification Manager

`classicyNotify({ appId, message?, mark?, icon?, sound?, removeOnActivate?,
onResponse? })` and `removeClassicyNotification(id)` let an app or a host ask
for the user's attention from anywhere, as Mac OS's Notification Manager did:
a diamond in the Application menu, a blinking menu-bar icon, the alert sound
and a note alert. A request is removed when its app comes to the front,
unless `removeOnActivate: false`. `docs/AGENT-REFERENCE.md` §4.11 (story 0225-ci7).

## New: Recent Items and the Apple Menu Options control panel

The Apple menu lists Recent Applications and Recent Documents, and the
Apple Menu Options control panel turns them on and off and sets how many
each remembers (on for every host; seed
`System.Manager.Desktop.recentItems: { enabled: false }` to keep no
history). A host's app feeds Recent Documents by naming a document's window
`${id}_file_${path}` and dispatching its `CloseFile` when it closes, or by
passing its window ids to `openApp(ds, id, name, icon, { document?,
windows? })`, which then reopens and brings forward only that document's
windows (AGENT-REFERENCE §11, the window-id convention). `ClassicyApp`
gains `windowlessMenu`, the menus an app keeps in the bar with no window
open, and `onReopen`, called when a running app with no window is opened
again (SimpleText opens a new untitled window, as Mac OS 8.1's did; the PDF
Viewer keeps running with no document, its menus in the bar). Recent
items carry `analyticsPrivate`, so no file name reaches analytics.
**Behavior change for every host:** the Apple menu's items after the About
section are listed in alphabetical order, as Mac OS lists them; a group a
divider starts is sorted on its own. AGENT-REFERENCE §11, "Recent Items
(Apple Menu Options)" (story 0226-a6f).

## New: Find File, with search sources a host registers

File ▸ Find… opens Find File; a host adds sources of its own, offered on a
tab of their own. **Under Windows 98, Find File is Windows 98's Find: All
Files** (`layout.find.window: "filesOrFolders"`), opened from Start ▸ Find,
the Start button's menu and F3, with its Name & Location, Date and Advanced
pages; a host's sources get a page of their own there. AGENT-REFERENCE §11, "Find File and search sources"
(story 0227-815).

## New: rubber-band selection

A drag on the desktop or in a Finder icon view draws a selection rectangle
and selects what it touches. AGENT-REFERENCE §7, "Selection rectangle"
(story 0228-e9l).

## New: desktop state adapters (`registerClassicyStateAdapter`)

A host mirrors the desktop state (themes, windows, icons, settings) to a
backend, so a signed-in user's desktop follows them across devices, with
`registerClassicyStateAdapter`, `flushClassicyState` and
`reconcileClassicyState`. AGENT-REFERENCE §7, "Mirroring the desktop state"
(story 0229-ymq); the clock's saved shape is above. A snapshot also carries
`Desktop.iconGrid`, the icon grid the desktop icons were laid out in (under
Changes), which a backend stores with the rest.

## New: zoom rectangles

A window opened from an icon, and closed back to it, draws Mac OS's zoom
rectangles (a package opts in with `zoomRects.enabled`; Platinum and System
7 do). An app's icon passes its rectangle as the `origin` argument of
`ClassicyIcon`'s `onClickFunc(origin)` (and `ClassicyFileBrowser`'s
`dirOnClickFunc`/`fileOnClickFunc(path, origin)`); the app records it with
`noteClassicyWindowZoomSource(appId, windowId, origin)` before opening the
window, and a `ClassicyWindow` with `zoomIconPath` zooms back to that path's
icon when it closes. AGENT-REFERENCE §4.1, "Zoom rectangles" (story
0230-n6c). Window drag feedback is under Changes, above.

## New: the Application Switcher

Mac OS 8.5's tear-off Application menu palette and keyboard switching
between open applications (**⌃`**, Shift for the previous one; the user
can turn it off or record another in Help ▸ Keyboard Shortcuts…). The
Application menu, the palette and the chord share one order, alphabetical
by the name shown. System 7 has no tear-off
(`layout.applicationSwitcher.palette: "none"`). AGENT-REFERENCE §4.12 (story 0231-8c6).

## New: Mac OS Easy Open

Opening a document no application opens (from the Finder, the desktop or
Find File) goes to Mac OS Easy Open, as on Mac OS 8.1: the application
chosen before for its kind, else the only one offered, else a dialog listing
the applications that open documents (`ClassicyAppFinderOpenWith`). The
choices are saved (`Finder.app`'s `data.openWithChoices`). The Mac OS Easy
Open control panel (`EasyOpen.app`, part of `ClassicyControlPanels`) sets
"Always show dialog box", auto pick and translation
(`ClassicyAppFinderSetEasyOpenOption`) and forgets the choices.
AGENT-REFERENCE §2 (the Finder's actions) and §11, "Find File and search
sources".

## New: smaller APIs for apps

- `ClassicyTable`'s `windowed` draws only the rows in view (and ten either
  side), for long lists; `onRowsShown` reports the ids of the rows drawn.
- `analyticsPrivate` on a `ClassicyMenuItem`, a `ClassicyInput` or a
  `ClassicyPopUpMenu` keeps what it shows (a file name, typed words) out of
  its analytics events (AGENT-REFERENCE §9).
- `ClassicyPopUpMenu` options take `dividerBefore` and `disabled`, and
  `ClassicyListBox` options take `depth` (an indented row, as Find File's
  path pane).
- `fs.size(path)` takes a `signal`, so a slow size read can be aborted.
- The Date & Time control panel has Mac OS 8.5's Help button, opening its
  Apple Guide topic.

## New: theme links (`themeLinks`)

The Appearance Manager's Copy Theme Link makes a link that carries the
theme; a host that sets `themeLinks` on `Classicy` or `ClassicyDesktop`
opens such links, after asking. AGENT-REFERENCE §8, "Theme links (share by
link)" (story 0232-tj2).

## New: a Keyboard Shortcuts Apple Guide topic

An Apple Guide topic lists the keyboard equivalents in effect, the
desktop's and the front application's. AGENT-REFERENCE §11,
`registerAppleGuideTopic` (story 0233-c79).

## New: the startup disk's name follows the Appearance Package

The startup disk has no name of its own until the user gives it one: each
Appearance Package names it (`startupDiskName`: "Macintosh HD" under Platinum
and System 7, "(C:)" under Windows 98, a named disk "Work (C:)"), on every
surface that names it. Renaming it (a slow click on its desktop icon's name,
or its Properties) stores the name on the drive (`_volumeName`) and moves
nothing, so every `Macintosh HD:` path is unchanged and the name survives
theme and package switches. A host's `defaultFileSystem` that names its disk
otherwise keeps that name. `fs.setMetadata` now removes a key given
`undefined` and journals it in `unsetMetadata`. AGENT-REFERENCE §8, "The
startup disk's name".

## New: paths are shown as the Appearance Package writes them

A package's `pathDisplay` sets how a path is shown as text: Windows 98 writes
`C:\Documents\Report.txt` (a backslash, the startup disk `C:` and other
drives `D:`, `E:`…), Platinum and System 7 keep `Macintosh HD:Documents`.
Properties' Location, Find's In Folder and Look in, Run and the shortcut
message follow it, and a typed `C:\…` path is read back in Run and Look in;
stored paths keep `Macintosh HD:` and `:`. AGENT-REFERENCE §8, "Shown paths".

## New: every app's File menu ends with Quit

`ClassicyApp` adds File ▸ Quit to an app's menus by itself: the last command
of its File menu, after a divider (a File menu holding Quit when it has
none), ⌥Q under Platinum and System 7, Exit with access key X and no
shortcut under Windows 98 (`layout.menu.quitShortcut`). Menus with a Quit of
their own keep it. It quits through the app's quit guard. Opt out with
`quitMenuItem={false}`, or set its chord with `quitMenuItem={{
keyboardShortcut }}`; extensions and the Finder get none. The bundled apps'
menus are unchanged. BUILDING-APPS §9, "Quitting".

## For Appearance Package authors

Everything a package may now declare, each optional (AGENT-REFERENCE §8,
"Appearance Packages", "Layout declarations" and "Package knob families"):

- Package fields: `startupDiskName` (`{ default, labeled? }`) and
  `pathDisplay` (`{ separator?, root?: "name" | "driveLetter" }`).
- Layout keys: `window.dragFeedback` (`"outline"` | `"live"`),
  `window.finderAlerts`, `window.alertPosition`, `window.centering`,
  `fileDialog.kind` (`"standardFile"` | `"navigation"`),
  `applicationSwitcher.palette` (`"tearOff"` | `"none"`), `find.window`
  (`"findFile"` | `"filesOrFolders"`), `menu.quitShortcut` (`"none"`).
- Theme data: `typography.appleGuideBody`, Apple Guide's body family (a
  Fonts tab row of its own).
- Knobs: `zoomRects` (`enabled`, which is the package's own opt-in, and the
  path and pace), `dragOutline`, `growOutline` and `applicationSwitcher`.
- Parts to draw: `zoom-rect`, `drag-outline`, `grow-outline` (with
  `grow-outline-content` and `grow-outline-grow-box`) and `switcher-grip`;
  and the menus' `hover` state class.

## Fixes

- **`quitMenuItemHelper`'s Quit runs the app's quit guard**: it calls
  `requestClassicyAppQuit` (`onClickFunc`) instead of dispatching
  `ClassicyAppClose`, which quit at once, so an app with a guard
  (`registerClassicyAppQuitGuard`) that built its Quit with the helper no
  longer loses unsaved work. The item carries no `event` or `eventData` now.

- **A theme drawn under another Appearance Package** takes that package's
  layout knobs, so it draws that package's title bars, menus and dialogs,
  while its own edits still win (story 0235-xgi; AGENT-REFERENCE §8, "A theme
  drawn under another package").
- **Platinum's movable alert box** draws HIGOS8 Figure 3-4's red frame and
  Mac OS 8.5's red title bar (story 0236-2f8).
- **Fonts:** Geneva italic's `cmap` is repaired (Firefox reported it
  malformed), and Platinum's Geneva 9 and Charcoal 12 strikes take Mac OS
  8.5's revised bitmaps (story 0234-exp).
- **Apple Guide's body text** is set in Classicy Schoolbook 12, an open
  serif that looks like New York, under Platinum: a theme's
  `typography.appleGuideBody`, which the Appearance Manager's Fonts tab
  edits on a row of its own (story 0238-l3l; AGENT-REFERENCE §8).
- **A window sized to its contents shrinks with them again**: under Platinum
  and System 7 the Appearance Manager kept its tallest tab's height after a
  switch to a shorter tab (the whole-pixel rounding held a minimum height;
  it now pads the contents instead).
- **Under Windows 98, HyperCard shows as ToolBook**, Asymetrix's authoring
  tool for Windows (its `apps` display name; its id, actions and saved
  stacks are unchanged).
- **Windows 98's message boxes** open centered in the work area, as
  MessageBox does, through the new `layout.window.alertPosition: "center"`
  (AGENT-REFERENCE §8, "Layout declarations").
- **A number field (`ClassicySpinner`) can be cleared and retyped**: text
  that is not yet a value in range stays the field's until it is committed
  (the field losing focus, Return, or a step), then is clamped and
  reported. Out-of-range typed values are reported once, when committed,
  rather than at each keystroke.
- **A desktop icon dragged live follows the pointer wherever it goes.** A
  fast drag used to leave it behind, floating after the pointer with the
  button up; its moves and release are now heard on the whole document, and
  a moving icon no longer redraws the whole desktop.
- **`ClassicySplitView`'s divider has no margin.** The panes meet it edge to
  edge; the band of background the base sheet left above and below it is
  gone, so a host's split view is that much taller inside.
