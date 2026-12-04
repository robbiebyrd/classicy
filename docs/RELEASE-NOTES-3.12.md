# Release notes: 3.12

Two changes affect how a host builds or imports Classicy; read them first.
The rest are new features and fixes a host may use or meet.

## Builds: the exports map's `require` entry is Node's alone

Every package (`@classicy/classicy` and each Appearance Package) now maps
`require` to a CommonJS loader, `dist/<name>.umd.cjs`, typed by `.d.cts`
declarations, under the `node` condition only; its `default` is `null`. So:

- A browser bundle that `require()`s a Classicy package fails at its build
  (esbuild and webpack report the package's `require` entry as disabled):
  `import` it instead, as before for any bundler.
- Node 20.19, 22.12 or later loads the loader (it `require()`s an ES
  module); an older Node gets an error that names them.
- Jest 29's jsdom environment resolves under `browser`, so it needs
  `testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`
  (or a `moduleNameMapper` to `require.resolve(name)`); Jest 30 needs none.
- A `<script>` tag still loads `dist/classicy.umd.js`, unchanged. The UMD
  bundle itself is renamed `.umd.cjs`, and this shim dropped, in 4.0 (owner
  ruling of 2026-12-03); 3.x keeps it.

Details: README, "Server rendering (Next.js, Remix, Astro)", and
`docs/AGENT-REFERENCE.md` §1 (stories 0223-a0y and 0224-siu).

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

Details: README, "Server rendering" and "Next.js (App Router)"; AGENT-REFERENCE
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

`classicyNotify({ appId, message?, mark?, icon?, sound?, onResponse? })`
and `removeClassicyNotification(id)` let an app or a host ask for the user's
attention from anywhere, as Mac OS's Notification Manager did: a diamond in
the Application menu, a blinking menu-bar icon, the alert sound and a note
alert. `docs/AGENT-REFERENCE.md` §4.11 (story 0225-ci7).

## New: Recent Items and the Apple Menu Options control panel

The Apple menu lists Recent Applications and Recent Documents, and the
Apple Menu Options control panel turns them on and off and sets how many
each remembers (on for every host; seed it off to keep no history).
**Behavior change for every host:** the Apple menu's items after the About
section are listed in alphabetical order, as Mac OS lists them; a group a
divider starts is sorted on its own. AGENT-REFERENCE §11, "Recent Items
(Apple Menu Options)" (story 0226-a6f).

## New: Find File, with search sources a host registers

File ▸ Find… opens Find File; a host adds sources of its own, offered on a
tab of their own. AGENT-REFERENCE §11, "Find File and search sources"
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
(story 0229-ymq); the clock's saved shape is above.

## New: zoom rectangles and window drag feedback

A window opened from an icon, and closed back to it, draws Mac OS's zoom
rectangles (a package opts in with `zoomRects.enabled`; Platinum and System
7 do). A window move and resize show an outline, as Mac OS draws them, under
a package whose `layout.window.dragFeedback` is `"outline"` (Platinum and
System 7); `ClassicyDesktop`'s `windowDragFeedback` (`"outline"` or
`"live"`) chooses for every package. AGENT-REFERENCE §4.1, "Zoom rectangles"
and "Dragging, the desktop's box and the keyboard" (stories 0230-n6c and
0236-2f8).

## New: the Application Switcher

Mac OS 8.5's tear-off Application menu palette and keyboard switching
between open applications. AGENT-REFERENCE §4.12 (story 0231-8c6).

## New: theme links (`themeLinks`)

The Appearance Manager's Copy Theme Link makes a link that carries the
theme; a host that sets `themeLinks` on `Classicy` or `ClassicyDesktop`
opens such links, after asking. AGENT-REFERENCE §8, "Theme links (share by
link)" (story 0232-tj2).

## New: a Keyboard Shortcuts Apple Guide topic

An Apple Guide topic lists the keyboard equivalents in effect, the
desktop's and the front application's. AGENT-REFERENCE §11,
`registerAppleGuideTopic` (story 0233-c79).

## Fixes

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
  serif that looks like New York, under Platinum (story 0238-l3l;
  AGENT-REFERENCE §8).
- **Windows 98's message boxes** open centered in the work area, as
  MessageBox does, through the new `layout.window.alertPosition: "center"`
  (AGENT-REFERENCE §8, "Layout declarations").
- **A number field (`ClassicySpinner`) can be cleared and retyped**: text
  that is not yet a value in range stays the field's until it is committed
  (the field losing focus, Return, or a step), then is clamped and
  reported. Out-of-range typed values are reported once, when committed,
  rather than at each keystroke.
