# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Classicy is a React/TypeScript UI framework that replicates the Mac OS 8 (Platinum) interface. It's distributed as four npm packages, each with ES and UMD module formats and its own type declarations: `@classicy/classicy`, the framework (it registers no look of its own), and three Appearance Packages, `@classicy/appearance-platinum`, the Platinum Appearance Package (`packages/appearance/platinum`), `@classicy/appearance-system7`, the System 7 Appearance Package (`packages/appearance/system7`; System 7.5 in black and white and in color, design 0017-6me), and `@classicy/appearance-windows98`, the Windows 98 Appearance Package (`packages/appearance/windows98`; Windows 95 and 98, and through its layout the Windows 95/98 shell (see Windows Shell): the thirty-three color schemes of Windows 98 SE's Display control panel, each read from its `SHELL2.INF`, and Windows 95; it registers themes, a layout, color and font families, an emboss for disabled controls' images, a `.theme` file importer, Windows' names for the file types (`fileTypeNames`), Windows 98 Second Edition's own icons, system art and cursors read from its CD and its own sounds as its sound pack (the CD's WAVs, mapped as its default sound scheme maps the events; `docs/windows98-asset-inventory.md`), two recreations of MS Sans Serif as its fonts, which a user picks between per font in the Fonts tab: `"R95 Sans Serif"`, every theme's first family (React95's R95 Fonts conversion of Windows 95's own `SSERIFE.FON` bitmaps, rebuilt by `bin/convert-r95-font.ts` with an 11 px em, GDI's overstruck bold and no stand-ins; its source TTF in `resources/fonts/`, its notice `r95-readme.txt`), and 98.css's `"Pixelated MS Sans Serif"`, the second (lou's FontStruct faces, CC BY-SA 3.0), notices shipped in `src/assets/fonts/`, Windows 98's names for the bundled apps, the Trash and the startup disk (`apps`, `desktopIcons`), its nineteen wallpapers and nineteen desktop patterns (black-on-clear 8 x 8 tiles over the scheme's desktop color, `src/assets/windows98Wallpapers.ts`) and its seven screen savers, ports of the CD's `.scr` files offered under Windows 98 only (`src/screenSavers/`, Blank Screen its `defaultScreenSaver`), and its boot screens, the `bootScreen` system art the startup screen draws alone in place of its panel and parade (Windows 98's animated LOGO.SYS and, under the Windows 95 theme's `windows95` asset variant, Windows 95's, GIFs kept byte for byte); every other glyph Windows drew in the scheme's colors is pixel art from theme tokens), each of which a host imports once at its entry and which peer-depend on the core. All four publish at one version, with a fifth, `create-classicy` (`packages/create-classicy`, below), and a host installs and bumps the ones it uses together (mixing the Appearance Packages' versions is unsupported: Platinum and System 7 share the savers' registration module and the Logo saver's registry). Platinum is not always present: with no package registered, the core draws only a stop screen (design plan 0014-ahm; it supersedes plan 0002's D14, "Platinum is always present").

## Common Commands

This project uses **pnpm** (enable via `corepack enable`). The repo is a pnpm workspace: the root is the `@classicy/classicy` library, `example/` is a member that consumes it via a `workspace:*` dependency — no `npm link` needed — and `packages/appearance/platinum` is `@classicy/appearance-platinum`, the Platinum Appearance Package (peer-depends on the core; its own `vite.config.ts` and `vitest.config.ts`; the root `pnpm test` runs it as a second vitest project). Root tests, Storybook and the example import it by name; vitest, both tsconfigs, Storybook and the example's live-source dev server alias `@classicy/appearance-platinum` to its `src/index.ts`, and `build:source` builds its `dist/` for the example's production build. `packages/appearance/system7` is `@classicy/appearance-system7`, the System 7 Appearance Package (plan 0018-dbd), wired the same way (a third vitest project; the same aliases, the example's live-source one included, and the example imports it); in Storybook only its own stories register it (`storybook/.storybook/system7.ts`, the `mirrored` pattern). `packages/appearance/windows98` is `@classicy/appearance-windows98`, the Windows 98 Appearance Package, wired the same way again (a fourth vitest project, the same aliases, imported by the example; its stories register it through `storybook/.storybook/windows98.ts`, which also holds the shell stories' scene and play helpers, `Windows98Shell.stories.tsx`, and the decorator's `parameters.classicy.userName` is the desktop's `userName`); its `src/styles/windows98.scss` includes one `components/_<Name>.scss` partial per component inside the package wrapper, its bevels and pixel-art helpers are `_bevels.scss` and `_pixel.scss`, its screen savers' sheet `_screenSavers.scss` (at the package layer's root, as Platinum's), and it reaches the core only as `@classicy/classicy` and nothing of Platinum's or System 7's (`Windows98SourceImports.test.ts`).

`packages/create-classicy` is `create-classicy`, the `npm create classicy` scaffolder: a dependency-free Node CLI (`index.js`, exporting `scaffold()` for its tests) that copies a template from the repository's `templates/` (`react-ts`, a Vite + React + TypeScript app with one starter app; copied into the package by its `prepack`, `scripts/copyTemplates.js`, and read from `../../templates` in a checkout, told by `scripts/`, which is not published), names the package after the directory, sets every `@classicy/*` dependency to `^` its own version, and imports, installs and excludes from Vite's pre-bundling the Appearance Packages chosen (`--appearance`), seeding `defaultState`'s `packageId` when the first is not Platinum. A template is a working Platinum app: the CLI rewrites its `import "@classicy/appearance-platinum";` line, its `optimizeDeps.exclude` and `<Classicy>`, so keep those as they are. Its tests are a fifth vitest project (Node); `pnpm --filter create-classicy check:template` scaffolds, installs from npm and builds each template (network; not in CI). The root tsconfig excludes `templates/`. It releases in lockstep (`push.yml` syncs, checks and publishes it; `pnpm sync:versions` covers it).

```bash
pnpm install              # Install dependencies (root + example workspace)
pnpm build:source         # TypeScript + Vite build only (fastest iteration)
pnpm build                # Full build (audio sprites + source)
pnpm build:audio          # Generate audio sprites from packages/appearance/platinum/src/assets/sounds/, then System 7's, then Windows 98's
pnpm build:watch          # Watch mode: rebuilds source + audio on file changes
pnpm --filter @classicy/appearance-platinum exec vitest run   # Platinum package tests only
pnpm --filter @classicy/appearance-platinum build             # Platinum's vite build + its verify:dist (build the core first: it needs the core's declarations)
pnpm --filter @classicy/appearance-system7 exec vitest run    # System 7 package tests only
pnpm --filter @classicy/appearance-system7 build              # System 7's vite build + its verify:dist (core first, likewise)
pnpm --filter @classicy/appearance-windows98 exec vitest run  # Windows 98 package tests only
pnpm --filter @classicy/appearance-windows98 build            # Windows 98's vite build + its verify:dist (core first, likewise)
pnpm lint                 # Run Biome (`biome check .`), the only linter; lint:fix writes changes
pnpm storybook:typecheck  # Type-check the stories under storybook/tsconfig.json (strict)
pnpm preview              # Full build → run example app
pnpm storybook            # Run the component showcase (Storybook) dev server
pnpm build:storybook      # Build static Storybook to storybook/storybook-static/
pnpm parity:shoot / parity:app / parity:compare   # Visual parity (AE) checks: bin/parity/README.md
pnpm --filter create-classicy exec vitest run   # create-classicy's tests only
pnpm --filter create-classicy check:template    # scaffold, install from npm and build each template
pnpm sync:versions        # Set every packages/appearance/*/package.json and create-classicy's to the root's version (after merging a main that bumped it; --check only reports)
```

**CI** (`.github/workflows/ci.yml`) runs `pnpm lint`, `pnpm exec tsc --noEmit -p .`, `pnpm storybook:typecheck` (the stories and `storybook/.storybook/`, under the strict `storybook/tsconfig.json`; the root tsconfig excludes stories), `pnpm test` and `pnpm build:source && pnpm --filter classicy-example build` (the example app's `tsc -b && vite build` against the freshly built library, so a broken consumer import or type error fails the PR) on every pull request and push to `main`; run the same five locally before pushing. They run as parallel jobs: static checks, the tests sharded four ways (`vitest run --shard=<i>/4`), and the build (which never waits on or is skipped by the tests), rolled up into one `CI passed` status. Every workflow pins `runs-on: ubuntu-26.04` rather than `ubuntu-latest`, so the image, and with it the distro ffmpeg that builds the released audio sprites, cannot change without a commit.

**Local dev workflow**: `pnpm build:source` to (re)build the library; the `example/` app resolves it automatically through the workspace symlink. For live iteration use `pnpm build:watch` (or `pnpm preview`, which builds then runs the example dev server with the source watcher).

## Path Aliases

- `@/` → `./src/`
- `@img/` → `./assets/img/`

## Architecture

### Component Hierarchy

```
Classicy                       # One root tag: the provider with the desktop inside, both components' props
ClassicyAppManagerProvider     # Thin wrapper - Analytics + SoundManager only
  └── AnalyticsProvider        # Google Analytics/GTM
       └── ClassicySoundManagerProvider  # Sound (still uses React Context)
            └── ClassicyDesktop          # Desktop surface with icons and menu bar
                 ├── ClassicyDesktopMenuBar
                 └── ClassicyApp         # Individual application container
                      └── ClassicyWindow # Window component with controls
                           └── UI Components (Button, Input, Tabs, etc.)
```

### State Management

Uses **Zustand** for app/desktop state with the existing event reducer for domain logic:

- **Zustand store** (`src/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils.tsx`) - Global store created with `create<ClassicyStore>()`; it holds state only, no actions (there is no `getState().dispatch`)
- **`useAppManager(selector)`** - Zustand hook to read state. Use selectors for performance.
- **`useAppManagerDispatch()`** - Returns `dispatch`, the module export of the same file (`dispatch(action, trust?)` runs the reducer inside `useAppManager.setState`)
- **classicyDesktopStateEventReducer** (`ClassicyAppManager.ts`) - Still routes events by prefix to domain-specific handlers (called inside Zustand's `set()`)
- **App windows** — `apps[id].windows` is a `Record<windowId, ClassicyStoreSystemAppWindow>` (1.0; an array in 0.x). Read/write it only through `getAppWindow`, `listAppWindows`, `hasAppWindow`, `countAppWindows`, `setAppWindow`, `removeAppWindow`, `updateAppWindow` (`ClassicyAppWindows.ts`); never branch on key order. `migrateClassicyState` (`ClassicyStateMigrations.ts`) converts 0.x arrays on load (after the merge over defaults) and on every `mergeClassicyState` result; it is shape-detecting and idempotent — there is no state version number
- **SoundManager** still uses React Context/useReducer (not migrated to Zustand). Its provider's reducer is pure (`classicySoundStateReducer`; StrictMode calls it twice): plays and stops are queued in the state's `commands`, each with the mute and levels it was queued under, and loading a pack records only `packId`/`pack`/`sprites`/`fallbackPackId`; `ClassicySoundManagerProvider` builds the Howls in an effect (`buildClassicySoundPlayers`, one per pack, unloaded on a real unmount when they have `unload`), sets a new player's gain, then runs each queued command once on the state's players (`runClassicySoundCommand`; `ClassicySoundSet` players included). Where the environment plays no audio at all (Howler's `noAudio`, or none of the formats Howler knows: jsdom, audio disabled; `classicyAudioAvailable`, `ClassicySoundAvailability.internal.ts`) no Howl is built and one `info` entry per page says so; where audio works every pack gets its Howl, so a pack whose own sources fail (an unsupported format, a `blob:` or extensionless URL) still logs its load `error`, per pack. A host's `ClassicySoundSet` player survives the provider's players for the same pack (`hostPlayerPackId`), mount-effect sets included; a load of another pack replaces it and clears `hostPlayerPackId`, so returning to the first pack plays on the provider's player for it. Its `volume` (0–100, `ClassicyVolumeSet`) is the Howl player's gain, applied by `ClassicySoundManagerProvider` and re-applied when a sound pack loads; it is per-mount, like the mute flag (`"*"` in `disabled`); alerts (`ClassicyAlertSound`/`ClassicySoundPlayError`) play at that gain × the persisted `Appearance.alertVolume` (0–100, `ClassicyDesktopChangeAlertVolume`). The Howl is loaded from the registered sound pack named by `activeTheme.sound.pack` (`ClassicySoundPacks.ts`), reloaded when that changes, with Platinum as the fallback for sprites the pack lacks when Platinum's pack is registered (a switch away from the default pack keeps its player as that fallback rather than unloading and rebuilding it, and a player unloaded on purpose logs no load error: `unloadClassicySoundPlayer` retires it first) (the sound modules import no pack; with none registered, no Howl is built and sound is silent, logging each missing pack id once). The alert sounds a user may pick are the pack's: `alerts` (`{ value, label }[]`; absent, the default pack's, as for sprites; `[]`, none) and `defaultAlert` (`ClassicyAlertSounds.ts`: `classicyPackAlerts`, `classicyPackDefaultAlert`, `resolveClassicyAlertSound`). The alert played is the stored `Appearance.alertSound` when the pack offers it, else, for an alert box (`ClassicyAlert` sends `ClassicySoundPlayError { alertType }`, its fixed variant through its window, `ClassicyWindowAlertType.internal.ts`), the pack's `alertTypeSounds[alertType]` (Windows 98's Chord; Platinum and System 7 declare none), else the pack's default; it is never rewritten, and the default state seeds none. `CLASSICY_OPTIONAL_SOUND_SPRITES` (`ClassicyTrashEmpty`, played after Special ▸ Empty Trash removes something) are dispatched but outside the contract: never reported missing, played only by a pack that defines them (Windows 98's), never by the default pack in its place, and labeled in the sound state's `labels` only while such a pack plays

Event routing by prefix (unchanged):
- `ClassicyWindow*` → Window operations (focus, move, resize, collapse, zoom)
- `ClassicyDesktop*` → Desktop operations (menus, themes, backgrounds)
- `ClassicyDesktopIcon*` → Icon selection and interaction
- `ClassicyApp*` → App lifecycle (open, close, focus, activate)
- `ClassicyAppFinder*`, `ClassicyAppMoviePlayer*`, `ClassicyAppPictureViewer*` → App-specific handlers
- `ClassicyManagerDateTime*` → Date/time manager operations

The virtual clock (`System.Manager.DateAndTime`) is saved as the provider's `clockPersistence` prop says (story 0237-k6w; `ClassicyClockPersistence.ts`, a developer's option, never saved): `"offset"` (default) saves a running clock as `clockOffsetMs`, its lead over the host's clock (from the store's running clock, which keeps its anchor at the minute tick), so it runs on across a reload and the tick changes no saved byte; `"absolute"` saves `dateTime` as before; a stopped clock saves `dateTime`; `migrateClassicyState` turns `clockOffsetMs` back into `dateTime` on load and notes the real time of that read, which the store's running clock anchors on (`classicyClockAnchorRealMs`), so the offset survives a reload to the millisecond; the menu bar clock and `useClassicyDateTime` anchor on the store's running clock when they mount (from their first render) or the time changes (`readClassicyStoreRunningClock`), so one mounted after a Pause and Resume, which write no `dateTime`, shows the time now. Projects that run the clock on real time as a playback position (911realtime.org) set `"absolute"`.

State persists to localStorage (key: `classicyDesktopState`) via Zustand's `subscribe()` on every state change, 500 ms after the last one, and a host may mirror it to a backend (Desktop State Sync Adapters, below), whose due snapshot is sent at once on the same page leave and hide; `startAppManagerPersistence` also writes a pending save at once on `pagehide` and on `visibilitychange` to hidden (`flushAppManagerPersistence`, which the Windows shell's Restart, Shut Down and Log Off call too), and `stopAppManagerPersistence` removes those listeners. One tab writes at a time: `ClassicyDesktop`'s `sessionLock` (default on; `Session/ClassicySessionLock.ts`, the Web Locks API) gives the first tab the session; the desktop state's and the file system's writers (tree, journal count, seed-migration record, both adapters' deliveries) check `isClassicySessionWritable()`, writes made while the lock's answer is pending land once it is granted, another tab draws `ClassicySessionElsewhere` (Use Here, `takeOverClassicySession()`: over a `BroadcastChannel` the holder acks, writes what is pending (a due desktop state snapshot sent too), refuses if a write fails (`ClassicySessionTakeoverError`, the screen saying so), else stops writing, waits up to 5 s for running adapter calls (both adapters', `settleClassicyAdapterHooks`) and lets go, and the new tab reloads holding it; no ack in 2 s and the lock is taken with `steal`, the old holder then stopping), journal entries made while pending reach `onChange` once granted, and with no Web Locks API, a refused lock request or `sessionLock={false}` (Storybook) every tab writes as before. Tests use `src/__tests__/fakeWebLocks.ts`.

### Directory Structure

- `src/SystemFolder/ControlPanels/` - System-level managers (AppManager, SoundManager, AppearanceManager, DateAndTimeManager)
- `src/SystemFolder/SystemResources/` - Reusable UI components (Window, Button, Input, Menu, BalloonHelp, etc.)
- `src/SystemFolder/Finder/` - Finder app implementation
- `src/SystemFolder/QuickTime/` - Media player apps
- `example/` - Standalone Vite app that consumes the built package for local testing

### Creating Apps

Full narrative guide: [`docs/BUILDING-APPS.md`](docs/BUILDING-APPS.md). Flat API
dump: [`docs/AGENT-REFERENCE.md`](docs/AGENT-REFERENCE.md).

Apps follow this pattern:
1. Use `ClassicyApp` wrapper with id, name, icon props
2. Use `useAppManager(selector)` to read state with a selector for performance
3. Use `useAppManagerDispatch()` to get the dispatch function for events
4. Wrap content in `ClassicyWindow` components
5. Register a manifest with `registerApp` (`ClassicyAppManifest.ts`) — including a
   reducer, if the app needs custom state

The app slice is **`System.Manager.Applications`**, not `System.Manager.App`.

```tsx
// Reading state — always use a selector to avoid unnecessary re-renders
const appState = useAppManager(state => state.System.Manager.Applications.apps[id]);

// Dispatching actions
const dispatch = useAppManagerDispatch();
dispatch({ type: 'ClassicyAppOpen', app: { id, name, icon } });
```

`name` is the internal name: action types, Finder's OpenFile routing, records
and analytics use it, and an Appearance Package may display another. For text
that names your app, use `useClassicyAppIdentity(id, { name, icon }).name`.

#### App Manifests

Apps register through `registerApp` (`ClassicyAppManifest.ts`) — one call
declaring routing, actions, and state shape as zod schemas with `.describe()`
commentary:

- `actions`: per-type `{ description, params?, scriptable? }`. `scriptable:
  true` exposes the action to HyperCard stack scripts (delegates to the
  untrusted-action allowlist; the guarded-route floor still applies, and
  script-authored args are validated against `params` before dispatch).
- `state`: a `z.looseObject` describing `apps[id].data`. MUST be loose (the
  kernel writes undeclared keys like `openFiles` queues) with `.optional()`
  top-level fields. In dev builds the kernel warns (never rejects) when a
  routed app's data fails its schema.
- Re-registering an id merges additively (HyperCard.app spans two modules:
  player and editor prefixes); the same prefix twice is a no-op, actions
  merge first-wins, and the first `state` schema wins.
- `creates` (optional): the document types the app makes from File ▸ New
  under `layout.finder.commands` "windows" (Explorer's ShellNew entries),
  `{ fileType, typeName, extension?, data? }[]`, each validated by
  `ClassicyAppCreatesEntrySchema` (a failing one dropped with a warning),
  merged first-wins; `listClassicyCreatableFileTypes(appIds?)` lists them by
  name, and New ▸ lists the mounted apps'. SimpleText declares Text Document
  (`.txt`).
- `verbs` (optional): the commands the app adds to its files' menus under
  `layout.finder.commands` "windows", after Open (a type's Shell verbs, WIG
  Ch.10 pp.200-201), `{ id, title, action, accessKey? }[]`, each validated
  by `ClassicyAppVerbEntrySchema` (a failing one dropped with a warning),
  merged first-wins by `id`; `listClassicyAppVerbs(appId)` reads them.
  Finder lists the verbs of the app `fileTypeHandlers` names for an item's
  type while it is mounted, and runs one by dispatching `{ type: action,
  app: { id }, path }`, trusted, per selected item of that type. No bundled
  app declares one (Classicy has no printing).
- Read side: `getAppManifest`, `listAppManifests`, `listScriptableActions`,
  `describeAppAction`/`describeAppState` (balloon-ready `{title, content}`),
  and `parseAppData` (the typed guard for an app's data; 4.0 removed the
  hand-rolled `isXData` functions).
- Declaring `<prefix>OpenFile` in `actions` makes Finder's open-with reduce
  the app's own case with `{ app: { id }, path }` (`routeClassicyAppOpenFile`,
  `ClassicyAppOpenFileRouting.ts`), under the trust Finder's action arrived
  with. Without the declaration, or when the kernel would route the type
  elsewhere (another app's earlier, shorter prefix, or a built-in route), the
  generic `ClassicyApp${name}OpenFile` queue (`data.openFiles`) is used.

`registerApp` is the only registration: 4.0 removed `registerAppEventHandler`
and `registerClassicyUntrustedActionAllowlist` (the kernel's routing table and
allowlist are internal, `ClassicyAppEventHandlers.internal.ts` and
`ClassicyUntrustedActionAllowlist.internal.ts`). A host's reviewed script
effect is a manifest action with `scriptable: true`, with or without a
`prefix` and `handler`. Removed APIs: `docs/RELEASE-NOTES-4.0.md, "Removed deprecated APIs"`.

#### App Icon Visibility

`ClassicyApp` controls its two icon surfaces independently. Both default to on;
`extension` apps get neither.

```tsx
<ClassicyApp
    id="TV.app" name="TV" icon={icon}
    showDesktopIcon={false}          // keep it off the desktop
    showInApplicationsFolder={true}  // but list it in Applications
    desktopIconBalloonHelp="Double-click to watch TV."
/>
```

- `showDesktopIcon` (default `true`) — draw an icon on the desktop.
- `showInApplicationsFolder` (default `true`) — list the app in the derived
  Applications folder. Independent of `showDesktopIcon`, so all four
  combinations are reachable; turning both off removes any icon record.
- `desktopIconBalloonHelp` — `string` (titled at render with the name the
  icon shows, the active package's display name included) or
  `{ title?, content, position?, delay? }`. When omitted, the balloon is the
  active package's `apps[id].description`, else the app's registered manifest
  description (`registerApp`), resolved at render, so every registered app
  — bundled apps included — carries purpose copy with no extra wiring. Every
  bundled app registers a described manifest; apps without a reducer use a
  description-only `*Manifest.ts` module (pinned by
  `ClassicyBundledAppManifests.test.ts`).

4.0 removed the `noDesktopIcon` and `inApplicationsFolder` aliases: pass
`showDesktopIcon={false}` and `showInApplicationsFolder`.

The Trash and drive icons carry stock balloon help automatically
(`ClassicyDesktopIconBalloons.ts`), resolved by icon kind at render time.

#### Alias Badging

Desktop icons whose `kind` is `app_shortcut` or `shortcut` — every icon
`ClassicyApp` registers — or `file_shortcut` (a Desktop Folder item that is
a file shortcut, `classicyDesktopItemIconAction`) render the Mac OS 8 alias
arrow over the icon's bottom-left corner and italicize their label. System kinds (`drive`, `trash`,
`directory`, `file`, `icon`) get neither. The predicate lives in
`ClassicyDesktopIconKinds.ts`; the badge is a second mask pair reusing
`classicyDesktopIconMaskOuter`/`classicyDesktopIconMask`, so it inherits the
selected and open state styling automatically. Swap the artwork by registering
`registerClassicySystemArt("<package>", { aliasBadge })` — the badge reads the
system-art key `aliasBadge` at render time.

### Window Order & Focus Succession

Windows stack and refocus by recency (`zOrder` = last open/focus time;
`lastAccessedWindowId` = last focused):

- `ClassicyWindowOpen` places a brand-new window at the `position` it sends,
  `[0, 0]` included; only a dispatch with no `position` (or `autoPosition:
  true`) is cascaded to `30 + 10·n` (G18). `ClassicyWindow` always sends one.
- `ClassicyWindowOpen` focuses a brand-new window, and a window **reopened**
  after being closed this session (`closedThisSession`, set by
  `ClassicyWindowClose`, stripped in `sanitizeStateForPersistence`), and a
  closed window reopening as it mounts in the front app while none of its
  windows is focused (a relaunch). A window re-registering after a reload
  never steals focus.
- An app that is not open (`apps[id].open` false) never takes the focus:
  `markAppFocused` and `focusWindow` refuse it and leave the focus where it
  is (a `ClassicyWindowFocus` for a dialog of an app not yet launched changes
  nothing; launched, the dialog mounts and takes the focus as a new window),
  and `frontAppIdOf` passes over a saved focus on one.
- Under a modal window or alert the bar keeps the front app's menus, dimmed
  (`ClassicyModalMenus.ts`; Mac OS 8.1 observed, HIGOS7 1995 pp. 187-192):
  `Desktop.appMenuAppId` (session-only, written with every `appMenu`) names
  whose menus the bar holds, and a menuless modal keeps them only when they
  are the front app's, else takes that app's latest non-modal window's menus,
  its `windowlessMenu` (published while it has no open document window) or,
  for the Finder, the desktop's. Both bars dim the app's menus but Edit's
  Cut/Copy/Paste when the modal holds a text field, plus the Apple and
  Application menus, Help's items but the balloon toggle and the menu-bar
  extensions under a fixed modal (the record's `fixedModal`, sent with
  `ClassicyWindowOpen`), the Apple menu and Help's items but the balloon
  toggle under a movable alert box (Mac OS 8.5; the window's modal trait
  `alert`, `classicyAlertMovableWindow`), or only the Apple menu's About
  under a movable dialog;
  the clock stays live (its double-click inert under a fixed modal); a
  dimmed title still pulls down (`ClassicyMenu` `menuBar`); every claimed
  chord is consumed, a dimmed one running nothing, but for a text-editing
  key typed in a field (`isClassicyTextEditingKeyEvent`: Ctrl+Backspace
  keeps its word delete). The keyboard stays the modal's, as 8.1's menus
  never take it (`ClassicyModalMenuFocus.internal.ts`): a press on either
  bar or the floating layer has its focus move prevented, and while a bar's
  menu is down the keys the modal takes do nothing. While a modal is up the
  bar is at 99999 (`classicyDesktopMenuBarOverModal`'s menu wrapper), Apple
  Guide's floating layer at 99998, the alert band at 99997 and its scrim at
  99996, as 8.1 draws a guide and the menus over an alert. Alerts and fixed
  modals open at the alert position (`initialPosition` `"alert"`; a fixed
  modal's `"center"` top becomes it): HIGOS7 p. 150's fifth, with what
  Mac OS 8.1 places being the structure, the frame and the shadow it paints
  (`classicyWindowStructureShadow`, measured: 1 px under Platinum, none
  under System 7): `x = floor((W - w - s) / 2)`, `y = bar + floor((H - bar
  - h - s) / 5)` (Stickies' 366 × 129 alert at (136, 86), (232, 114) and
  (328, 143)). The bar counted is the one drawn, its painted underside
  (`classicyScreenMenuBarUnderside`, the measurement window-core's drag
  bounds count too: 20 rows in 8.1 and 8.5 and under both packages,
  Platinum's bar drawn as theirs: a white row, the face, a #999999 row and
  the black line), not the 30 px band windows keep clear of. The
  8.1 Finder puts its own alerts elsewhere (its 104 px box at y 87, 123
  and 159 on 640×480, 832×624 and 1024×768: `(H - h - 28) / 4`, centered
  on its frame), and so do the alerts Classicy's Finder owns
  (`ClassicyAlert` `position="finderAlert"`: Empty Trash, Reset PRAM, the
  saved-settings choice, and a `Desktop.errorDialog` with `finder: true`,
  its refusals and alias alerts; any other errorDialog, an application's or
  a host's, opens at the alert position) under Platinum, as Mac OS 8.5's
  Finder draws them (`layout.window.finderAlerts: "finderMovable"`): a
  movable alert box with no title text, its content where 8.1's fixed box
  was and its title bar above it (`max(bar, floor((H - (h - t) - 28) / 4)
  - t)`, `t` the title bar's depth, `classicyWindowTitleBarDepth`: 374 ×
  125 at (133, 66), (229, 102) and (325, 138)); under System 7 they stay
  fixed at the alert position, where 7.5.3's Finder alert sits; the
  Standard File box (System 7) opens at the Standard File position
  (`"standardFile"`: across as an alert, the bar, then a fifth of the
  whole height, rounded; 8.1 and System 7.5.3 measured), and Platinum's
  Navigation Services dialog where its app left it, else centered under
  the bar (`"navigation"`, NavSvcs.8: Save at (105, 103) on 640×480). Every symbolic position, the clamp that keeps a
  window on screen and the guide's corner are measured in the room on the
  desktop the window opens in (`classicyWindowRoom`,
  `ClassicyWindowRoom.internal.ts`: window-core's `classicyDesktopBox`,
  `Desktop/ClassicyDesktopBox.internal.ts`, cut only where the user can
  never scroll it into view: the browser window's edge on an axis the page
  cannot scroll, an ancestor that clips without scrolling; from where the
  desktop's corner sits), not the browser window, so an embedded desktop
  places them inside itself, one below the fold of a page that scrolls in
  its whole box, and a larger one on a page that hides its overflow in the
  part that shows; `resolvePosition` and `clampWindowPositionToViewport`
  take that room as their `viewport` argument. A window at a symbolic
  position is placed before it is first drawn: measured in a layout effect
  where its width does not depend on its left edge (at the room's left for
  a symbolic left) and drawn there, once; its `ResizeObserver` places it
  again when its content changes size. A collapsed window is never placed
  again (it rolls up in place). Both packages center on whole pixels
  (`layout.window.centering: "wholePixel"`). A guide topic opens as 8.1's:
  a windoid (`windowType="utility"`) sized by its 341 px wide content
  area, as tall as each page (Mac OS 8.5: header, the body fitted to the
  page's lines, footer; About Help's six lines 146, 349 × 164 in
  Platinum's windoid, 8.1's frame; a page turn grows or shrinks it upward,
  its bottom-left corner fixed), 6 px from the desktop's
  left and its bottom 21 px above the desktop's (`[left, { bottom }]`),
  with 8.1's interior (a 23 px header, 12 px text on a 14 px pitch, a 1 px
  rule, a 25 px footer and a pager 58 × 19 by the `appleGuide` knobs, 8.1's
  57 × 19 as Platinum draws it; the lines, fills and the pager's 1-bit
  arrows are each package's `components/_AppleGuide.scss`: Platinum's
  frame, bands and pager equal 8.1's About Help but for the text, and its
  windoid rolls up to its whole bar and frame), so the two never meet. A
  topic's pages never scroll: the window grows to each; a split list's
  pages hold six lines (`appleGuidePanelLines`, `appleGuide.panelLines`), a live topic (`HelpTopic.usePages`, Keyboard
  Shortcuts) split by `appleGuideListPanels` (`AppleGuidePanels.tsx`, both
  public for host topics). The window follows the topic registry
  (`subscribeAppleGuideTopics`) and mounts a topic's pages keyed by the
  topic object, so a topic replaced or registered while its window is open
  runs its own hooks.
  `ClassicyWindow` records whether a modal holds a text field
  (`ClassicyModalWindowTraits.internal.ts`, a layout effect).
- A non-modal `ClassicyWindow` that unmounts while its record is open
  dispatches `ClassicyWindowClose` on the next tick, unless a window with the
  same app+id has mounted again by then (StrictMode's phantom remount, or a
  replacement instance). Modal windows are destroyed instead, as before.
- `ClassicyWindowClose` promotes the app's highest-`zOrder` open sibling.
- An extension (Apple Guide) never takes the **front application** (`frontAppIdOf`/`useFrontAppId`, `ClassicyFrontApp.ts`, `ClassicyFrontAppId.ts`): an extension window that publishes no menus is a floating window (`isFloatingExtensionWindow`), active beside the front app's windows without moving `focusedAppId`, the bar, the chords or the keyboard (and `focusApp` never marks an extension with no document window focused: it raises its most recent window, so a click in a floating utility window leaves the front app's window focused); one that publishes menus is the front app (it stays so under its own dialog); a modal window or alert never floats, whichever app owns it. Floating windows draw in the desktop's **floating layer** (`ClassicyFloatingLayer`, `#classicy-floating-layer`, an element of `ClassicyDesktop`'s tree at z-index 356 (`CLASSICY_FLOATING_LAYER_Z_INDEX`), above the Control Strip, as Mac OS 8.5 draws its Application Switcher palette over the strip, and under the modal bands, and 99998 while any modal is up, over the dialog or alert, as 8.1 draws Apple Guide; a window portals into it through `ClassicyFloatingLayerContext` and stacks there by recency with z-indices 1..N, so a raise moves no node). A front app with no open window keeps its menus through `ClassicyApp`'s `windowlessMenu` prop (SimpleText's File/Edit/Help; closing its last window opens no other), and when opened again in that state (a plain `ClassicyAppOpen` of a running app, counted by `openApp` as `apps[id].reopened`, session state) its `onReopen` shows a window as on launch: Finder 8's reopen application Apple event (TN1102); SimpleText opens a new untitled window, as Mac OS 8.1's did.
- Under a layout with `taskbar` (plan 0020-w98 E3, WIG Ch.10 "Message
  Notification" p.212), `ClassicyAppRequestAttention { app: { id },
  window? }` sets the session-only `attention` on the app's named (else
  front) open primary window, minimized included, when the app is open and
  not focused (`requestClassicyAppAttention`, `ClassicyAppHelpers.ts`); its
  taskbar button flashes until any focus of the app (`markAppFocused`)
  clears it; a close clears it, `sanitizeStateForPersistence` strips it,
  and it is a no-op under every other package. `ClassicyWindow` sends
  `ClassicyWindowOpen`'s `window.background` for a modal an inactive app
  opens while the page has no transient user activation
  (`classicyModalOpensInBackground`, `Window/ClassicyWindowAttention.internal.ts`;
  no User Activation API counts as active); the reducer then opens it
  unfocused and requests attention instead, when that succeeds, and the
  window takes no DOM focus until the store focuses it.
- Under `layout.window.collapse: "minimize"` (the Windows shell, plan
  0020-w98 §5; Windows 98 declares it; absent, `"shade"`, every other
  package is as above) the
  collapse box minimizes: the same `collapsed` flag, but the window is
  `classicyWindowMinimized` (`display: none`, tree mounted), its click does
  not bubble and `zoomed` is kept. A modal or palette never minimizes (no box;
  the reducer refuses it; a stored flag is drawn expanded), and palettes hide
  while every primary window of their app is minimized
  (`classicyAppPalettesHidden`). When the focused window minimizes (or the
  last shown primary window under the app's focused palette, which goes with
  it), and on `ClassicyWindowClose` and a modal's `ClassicyWindowDestroy`,
  focus goes by
  `classicyVisibleSuccession` (`ClassicyAppHelpers.ts`): the app's front
  on-screen primary window, else another open, unhidden app's by `zOrder`,
  else the desktop (Finder, no window); it never picks a minimized window.
  `focusWindow` restores a minimized window it focuses.
- Under `layout.window.zoom: "maximize"` (Windows 98 declares it; absent,
  `"standard"`, the zoom box toggles Mac OS 8's standard state) the zoom box
  is Maximize/Restore: the same `zoomed` flag, but the content box takes the
  work area (desktop less the menu bar's and taskbar's bands) with the frame
  outside it (`classicyMaximizedWindowRect`, `ClassicyWindowMaximize.ts`),
  the root carries `classicyWindowMaximized` (`max-height: none`), the clamp,
  the caption drag, the frame edges and the grow box are off, and the rect is
  re-applied on mount, band changes and desktop resizes. The zoom sends
  `restore` (the rect it had), stored as the record's persisted
  `restoreRect` and deleted on un-zoom; Restore uses this mount's rect, else
  `restoreRect` (under every package, validated by
  `isClassicyWindowRestoreRect`), else the opening rect. A palette or modal
  never maximizes there, and a primary window with only one of the zoom and
  collapse boxes draws the other unavailable (`ClassicyWindowTitleBar`'s
  `zoomDisabled`/`collapseDisabled`), Windows 95's Minimize/Maximize pair. `layout.window.titleDoubleClick: "zoom"` makes the
  caption's double-click the zoom box's toggle, never a collapse.
- Under `layout.window.frameEdges: "resize"` (Windows 98 declares it; absent,
  `"move"`, the four frame edges move the window) a resizable window drawn at
  its size (not maximized, shaded or minimized) has a sizing border: the root
  carries `classicyWindowSizingBorder`, each edge (`--window-frame-inset`
  thick, Windows' `SM_CXFRAME`) and eight corner arms
  (`classicyWindowFrameCorner-<corner>-<h|v>`, the frame plus
  `--window-title-bar-height` long, Wine's `NC_HandleNCHitTest`) size it
  through the grow box's gesture, with the registry's resize cursors; a press
  activates the window and takes the pointer's capture, and the moving edges
  (`computeClassicyWindowEdgeResize`, `ClassicyWindowResize.ts`) stop at the
  viewport floor, the work area's right and bottom, `minimumSize` and the
  room the window's size caps give it, less its frame, shadow and cap
  margin (a right or bottom edge from its place, a left or top one from the
  band; the caps lifted while it sizes), so the size stored is the size
  drawn and the release clamp never moves the window. A
  non-resizable window's edges do nothing.
- Under `layout.mouse: "windows"` a window moves (its caption, a moving frame
  edge) and sizes (its grow box, a sizing frame edge) by button 1 alone
  (`isClassicyGestureButton`, `Utils/ClassicyMousePolicy.ts`). Under
  `layout.input.escapeCancels`, Escape during a press puts a move or resize
  back: the inline geometry, the record's position and size, and a `dragEnd`
  with `canceled: true`; the release that follows moves nothing. The Control
  Strip's Control-drag and tab drag take Escape the same way. Under
  `layout.window.restoreViewState` the window hands `useClassicyWindowViewState`'s
  scroll pair to its content `ClassicyScrollArea`. Under
  `balloonHelp.contextHelp: "whatsThis"`, a non-alert `modal` whose content
  holds a described control (`classicyHasHelpAnchorWithin`) draws the title
  bar's "?" box (`onHelp`, wrapper `data-classicy-whats-this`), which starts
  What's This? over the window.
- Under `layout.dialog.caption: "titled"` (Windows 98 declares it; absent,
  `"plain"`, a modal's caption is as above) every `modal` window's caption is
  titled (its app's display name, `useClassicyAppIdentity`, when `title` is
  empty), always draws a Close box (closing a closable modal, else running
  the new `onCaptionClose` prop, else drawn unavailable through
  `ClassicyWindowTitleBar`'s `closeDisabled`: `disabled`, `aria-disabled`),
  and moves (no modal is `classicyWindowModalFixed`). The registry's `close`
  command (ALT+F4, the icon's double-click) and the pop-up menu's Close follow
  the box. Each bundled dialog passes its Cancel (an alert its cancel-role
  button, else its only button; none for Yes/No). `layout.window.captionTooltips:
  true` gives each box a forced 500 ms tooltip of its label (the title bar's
  `buttonTooltips`). Under `layout.dialog.modality: "application"` (Windows
  98, the shell addendum's B18; absent, `"desktop"`, every modal draws its
  scrim) a modal draws no `classicyWindowModalScrim` and
  `useClassicyApplicationModal` (`Window/ClassicyWindowModality.internal.ts`)
  makes its app's other modeless windows (from the window registry) `inert`;
  a capture-phase press over one (or handed past it to the desktop, an icon
  or a lower window, `classicyApplicationModalBlocks`) beeps, focuses the
  dialog and returns focus to its last-focused control; it leaves the
  modal-front band while its app is unfocused. `type="error"` alerts and
  dialogs under the internal `ClassicyWindowModalOwnerContext` `"system"`
  (errorDialog, Empty Trash, Reset PRAM, Shut Down, Log Off) keep the scrim;
  `"taskbar"` (Run) blocks nothing. `layout.window.utilityTitle: true` (Windows 98) makes a
  palette's caption show its title (the title bar's `utilityTitle`); a
  package may set `--window-frame-inset` on its windows (Windows 98's
  `sizingBorder.frame`, SM_CXFRAME), which the keyboard Size mode and the
  taskbar's Cascade read from a window. A modeless window with the
  `contextHelp` prop (Explorer's Properties and Taskbar Properties) also
  draws the "?" box under `balloonHelp.contextHelp` "whatsThis"; its
  controls are described for What's This? alone by `useClassicyWhatsThisHelp`
  (`BalloonHelp/useClassicyWhatsThisHelp.internal.ts`).
- The Application menu's Hide <app>, Hide Others and Show All dispatch
  `ClassicyAppHide`, `ClassicyAppHideOthers` and `ClassicyAppShowAll`
  (HIG7 p.127). `apps[id].session` is session state too (kept when the app
  quits, dropped by `sanitizeStateForPersistence`): the file dialog's last
  folder (`ClassicyAppRememberFileDialogFolder`, `ClassicyFileDialog` reopens
  there) and tab strips' last tabs (`ClassicyAppRememberTab`,
  `useClassicySessionTab`; the Appearance Manager and Finder Preferences),
  WIG Ch.8 p.146. `apps[id].hidden` is **session state**: `sanitizeStateForPersistence`
  drops it, `closeApp` clears it, and any focus of the app (`focusApp`,
  `focusWindow`, a window opening) shows it again. A hidden app's container
  and modals are `display: none` with its windows still mounted; the next
  shown app takes the menu bar, and a hidden app's icon is dimmed in the
  Application menu (`iconDimming`, below).
- `ClassicyApp` (with `defaultWindow` set) refocuses the last-focused open
  window via `pickWindowToRestore` when the app is focused but no window is,
  reading the **live** store, not the render snapshot, so a window that
  registered or took focus in the same commit is never covered back up.
- Every mounted `ClassicyWindow`, modals included, also registers in the
  runtime window registry (`Window/ClassicyWindowRegistry.internal.ts`, plan
  0020-w98 §5): its title, icon and capabilities, which the persisted record
  does not hold, and `run(command)` (`activate`, `minimize`, `restore`,
  `maximize`, `close`, `move`, `size`, `systemMenu`, `place`) through the window's
  own paths, read with
  `useClassicyWindowEntries()` and `runClassicyWindowCommand(appId, windowId,
  command)`; `place` puts a window at a rect (restoring a maximized one
  first) for the taskbar's Cascade and Tile, and the entry's `geometry()`
  reads its drawn and restore rects, chrome and minimum. The entry is updated in place, a stale token unregisters
  nothing, and registering adds no DOM and no store field. Its `move` and
  `size` start the keyboard Move and Size modes
  (`Window/ClassicyWindowKeyboardMove.internal.ts`, WIG Ch.6 p.83): until
  ENTER, a button-1 release or a lost pointer stream ends one where it is,
  or ESC puts the window back, document capture-phase listeners hold every
  key press and mouse button, and each arrow moves the window, or the edges being sized
  (the first arrow picks one, an arrow across it makes the corner), 8 px,
  the mouse by its travel; the store's `moving` or `resizing` shows the
  drag band. One mode runs at a time, and any other command ends it first.
  Its `systemMenu` opens the window pop-up menu under
  `layout.window.systemMenu` (at `at`, else from the caption with its first
  item selected, as ALT+SPACE does; see Contextual Menus) and reports
  `false` without the flag.
- A mounted taskbar's measured thickness is the **taskbar band**
  (`Taskbar/ClassicyTaskbarBand.internal.ts`, store-free:
  `setClassicyTaskbarBand(px, owner?, edge?)`, the thickest band any owner
  publishes in effect, on the edge it is docked to (plan 0020-w98 E4);
  `getClassicyTaskbarInsets`/`useClassicyTaskbarInsets` give it per edge,
  `getClassicyTaskbarBand`/`useClassicyTaskbarBand` the bottom's; all 0
  with no taskbar, under Auto hide or with Always on top off, as Windows 98
  SE's explorer.exe reserves the tray's edge only while Always on top is on
  and Auto hide is off).
  Window geometry (`resolveSize`, `resolvePosition`,
  `clampWindowPositionToViewport`, each with an optional `bottomBand` that
  takes the insets, a number being the bottom's, the zoom's standard state,
  maximize, and a grow-box drag's `ceiling`, passed only while a band is
  not 0), Cascade and Tile, Clean Up's grid and every menu's bounds keep to
  the work area it leaves, so with no taskbar every number is today's.
  Under a taskbar each window also re-clamps its stored position into the
  work area on a `#classicyDesktop` resize (ResizeObserver, else the
  viewport's `resize`), dispatching `ClassicyWindowMove` only when the clamp
  moves it (B14; maximized windows re-apply their rect instead).
- Opening a document or folder that is already open, under a package's
  `layout.document.reopenActivates` (Windows 98), focuses the object's own
  window once the app has come forward: the generic `*OpenFile` route
  (`${appId}_file_${path}`), the PDF Viewer's, Picture Viewer's and Movie
  Player's OpenFile cases and `ClassicyAppFinderOpenFolder` call the
  store-free `focusClassicyReopenedWindow(ds, appId, windowId, wasOpen)`
  (`ClassicyDocumentReopen.ts`); without the key the app's last-focused
  window comes forward, as before.
- A window's view state, under `layout.window.restoreViewState`: `scroll`
  (`[scrollLeft, scrollTop]`) and `caret` on its record, written only under
  the key by `ClassicyWindowSetScroll` (finite values; a no-op otherwise, so
  Platinum's and System 7's records never gain them) and kept by
  `sanitizeStateForPersistence`. `useClassicyWindowViewState(appId,
  windowId)` (`Window/ClassicyWindowViewState.internal.ts`) hands back the
  record's values as the window mounted and the callbacks that write them,
  for `ClassicyScrollArea`'s `initialScroll`/`onScrollSettled` and
  `ClassicyTextEditor`'s `initialCaret`/`onCaretSettled`, all `undefined`
  without the key; SimpleText's plain-text windows pass them. The store-free
  rules the reducer uses are `ClassicyWindowViewStatePatch.internal.ts`.

### Window Drags, the Desktop's Box and the Keyboard

Measured on Mac OS 8.1 and System 7.5.3 (Infinite Mac; the window-core
report holds the captures):

- **The desktop is its contents' containing block and never scrolls.**
  `.classicyDesktop` is `position: relative; overflow: hidden`, a held
  scroll container (`holdClassicyDesktopOrigin`, its `onScroll`, puts it
  back at its origin in the same frame,
  `Desktop/ClassicyDesktopBox.internal.ts`), so a window left past an edge
  or below a desktop that shrank is clipped and extends neither the
  desktop's scrollable area nor the page's, full-page or embedded, and the
  browser's scroll into view of a control it cuts off (a focus, a Tab, a
  find) stops at the desktop, never the host's page (with `clip` it went
  on to the page). Bring a row into view with
  `scrollClassicyIntoViewWithin(el, scroller?)`
  (`ScrollArea/ClassicyScrollIntoView.internal.ts`: its own scrollers only,
  its scroll margin and their scroll padding honored, so a Finder list row
  stops below the sticky column header where the header is in the list, its
  margin keyed on `classicyFileBrowserViewTableHeaderInList`; System 7's
  titles above the list leave the rows none), never `Element.scrollIntoView`;
  the one exception is a pop-up menu's and a combo box's list, fixed-position
  portals placed inside the desktop's bounds and the viewport, which keep
  `scrollIntoView({ block: "nearest" })` for their active row. A window's and a desktop icon's
  `left`/`top` count from the desktop's corner, not the viewport's: turn a
  pointer position or a bounding rectangle into one with
  `classicyContainingBlockOrigin(el)`, and read the desktop's box with
  `classicyDesktopBox(el?)` (the viewport stands in with no desktop or one
  not laid out), never `window.innerWidth`; the window's placement and the
  grow box (held to the box, `classicyPointWithinDesktop`; past the
  anchored corner a resize gives the window's smallest usable size, its
  title bar whole above its grow box, `classicyWindowSmallestSize`, which
  it is drawn at least at too) do, and a reducer
  (the icon grid) reads `classicyPublishedDesktopSize()`, which
  `ClassicyDesktop` publishes (`useClassicyDesktopSizePublisher`). Nothing
  is left where it cannot be reached: when the desktop resizes
  (`useClassicyDesktopResizeEpoch`, one shared `ResizeObserver` per desktop)
  a window out of the pointer's reach and an icon none of which shows
  (`holdClassicyDesktopIconLocation`) are drawn back inside at once, their
  stored places kept (a click stores nothing; a press on a held icon draws
  it where it is held until it moves), so they return when the desktop
  grows back.
- **A drag follows `DragWindow`** (`Window/ClassicyWindowDrag.internal.ts`):
  the rule is the pointer's, never the window's. While the pointer is inside
  the bounds (the desktop four pixels in from each edge and from the menu
  bar's underside as drawn, `classicyWindowDragBounds`,
  `classicyScreenMenuBarUnderside`: under Platinum from y 25, not from its
  30 px `--menu-bar-height` band, which stands in only where no bar is
  drawn) the window goes where it is taken,
  past any edge and under the menu bar; with the pointer outside them it is
  back where the drag found it, and a release there moves nothing. A real
  move with no button down (`isClassicyPressReleaseMissed`: the release was
  never heard, and how Firefox reports a pointer past the viewport) is taken
  as the release, there; a lost pointer stream ends the move where it last
  put the window. What a drag draws is the package's
  `layout.window.dragFeedback` (a host's `ClassicyDesktop`/`Classicy`
  `windowDragFeedback` wins; none declared, `"live"`): under `"outline"`
  (Platinum and System 7, as 8.1 and 8.5) the window stays drawn where it
  is, contents and all, while the outline of its frame and shadow follows
  the pointer (gone outside the bounds), and it moves at the release; a
  resize likewise keeps its size while GrowWindow's grow image follows.
  The core places the parts (`drag-outline`; `grow-outline` with
  `grow-outline-content` and `grow-outline-grow-box` side by side inside
  it) in a `classicyWindowOutlines` layer on the desktop, z-index 400, under
  the menu bar (`startClassicyWindowOutline`,
  `Window/ClassicyWindowOutline.ts`); the package draws them (Platinum 8.5's
  two-pixel XOR checker band and its notched one-pixel grow image, System 7
  one pixel and HIG7 Figure 5-26's lines; knobs `dragOutline`/`growOutline`
  `width`/`tileSize`). Under `"live"` the window follows (`.dragging`,
  `.classicyWindowResizing`). A move or resize captures the press's pointer
  (`setPointerCapture` on the element pressed), so a frame the pointer
  crosses (a web view's iframe) never takes its moves or its release. The first click in a document window that is
  not the active one only brings it forward, at the press
  (`Window/ClassicyWindowFirstClick.internal.ts`, HIG7 p.139): its contents
  hear none of it, its default is prevented, and the page hears it as a
  press on the window's root; the title bar (which drags on it), frame
  edges and the window's own menu bar, the `clickThrough` selector's
  elements (Finder's icons: 8.1 and 8.5 select on the first click), a
  right, middle or Control press, and floating, utility and modal windows
  are left alone; the grow box is the active window's only (FindWindow's
  `inGrow`). A zoom fills the Window Manager's default standard state, the
  window's desktop under its drawn menu bar less a three-pixel border
  (`--window-zoom-margin`) with its shadow counted, as 8.5's Note Pad
  zoomed (SimpleText's documents, `idealSize` `["100%", "100%"]`, fill it,
  as 8.5's SimpleText did); the window's inline `max-height` and `max-width` keep its frame and shadow
  that margin (none under the Windows shell) inside the work area's bottom
  and right (the desktop's, less a taskbar's band there), counted from its place with no floor but its minimum size,
  except that a move never squashes it (from a move's start they count from
  the highest, leftmost place it has had, until the desktop shrinks along
  that axis or it closes); its frame reach is measured again on a theme,
  package, activation or kind change. A window opens where they draw it
  whole (its measured frame fitted to the room and the place clamped with
  its shadow and the margin, a numeric place too). So a zoom is drawn at
  the size it stores, a window opened anywhere or left over-tall or
  over-wide by a desktop that shrank keeps its frame and grow box on the
  desktop, and a resize stops there too, never shrinking a window past it
  under a pointer that grows it (`bin/check-window-caps.ts`). A window with
  `scrollable="whenCapped"` (About This Computer) is drawn as
  `scrollable={false}` at its size and scrolls only while the caps draw it
  smaller, its contents' inner box then held at the size it has at the
  window's size, so they keep their layout. A stored position is drawn as stored wherever a drag could
  have left it (`holdClassicyWindowPosition`: some point of the frame within
  the bounds); only one out of the pointer's reach (the desktop shrank) is
  brought back by `clampWindowPositionToViewport` (#248), which also places
  a window that opens.
- **The keyboard is the active window's**
  (`Window/ClassicyWindowKeyboardFocus.internal.ts`). A window remembers the
  element of its contents that last had the DOM focus (not a box of its
  title bar, which a press never focuses: `ClassicyWindowTitleBar`'s boxes
  are Tab stops only, as 8.1's zoom box left the keys with the text), gives
  the focus up when it stops being the active window (so
  no key reaches a window behind), and takes it back when it is active
  again: a switch (the Application menu, the palette, the chord), a click on
  its title bar, the window in front or a dialog over it closing, its
  application shown, and a press in it on nothing that takes the focus (a
  label, blank contents) once let go (its own release, and a primary
  press's click), unless that press selected text, a selection left from
  before not counting (8.1's Find File kept "abcd" through both). A collapsed window keeps it (8.1 took
  typing while collapsed): its contents are clipped (`overflow: clip`, no
  scroll container, a `scrollable={false}` window's included) and
  unpainted, never `visibility: hidden`. A contenteditable's selection range is kept and put
  back with its focus. With nothing remembered (its first
  activation, or reopened) the focus goes to `initialFocusRef` (#270; Find
  File's is its first field). It
  never takes the focus from something already inside it, nor while a modal
  window is up. Modals keep their focus trap, and a floating extension
  window neither remembers nor gives up. A menu never has the keyboard
  either: when the menus a press opened close, on the screen bar, a
  contextual menu, an extension's pull-down, a window's own bar or a Control
  Strip module's pop-up, the active window takes its focus back
  (`useClassicyMenuKeyboardReturn`,
  `Menu/ClassicyMenuKeyboardReturn.internal.ts`, through
  `restoreClassicyActiveWindowKeyboardFocus`; a title opened with Return
  keeps the focus), and a press on the bar outside its titles (the clock,
  the empty stretch, an extension's button) or anywhere on the Control
  Strip moves no focus (`keepClassicyKeyboardOnPress`; a field there still
  takes it). With the focus back in a text field, an
  Option chord is typing again, as after a click in it: ⌥Q after switching
  back to SimpleText types into its text and does not quit.

### Zoom Rectangles

A window opened from an icon zooms out of it, and a folder's window zooms
back to its icon when it closes, with the Finder's outline rectangles (story
0230-n6c; `Window/ClassicyZoomRects.ts`, measured in Infinite Mac, captures
in `packages/appearance/platinum/resources/screenshots/zoom-rects/`, and the
Drag Manager's `ZoomRects`): an 11-step path from the icon's image box to
the window, each step 1.4 times the last (`classicyZoomFraction`), one
rectangle a tick, paced by display frames (`requestAnimationFrame`: at most
one a frame and none before its tick is due, so a late frame delays the
rest without skipping any; a timer where there are no frames, none on a
hidden page). Mac OS 8.1 (Platinum, the core floor's path and pace) draws
the six steps nearest the window and keeps them all (100 ms), System 7.5 all
11 with a trail of four (183 ms). Opening ends at the window's whole box, its
frame, title bar and shadow (`classicyWindowZoomRect`, as Mac OS 8.5's Finder;
8.1's ended at the content area, `classicyWindowContentRect`), and the window stays laid out but transparent
(`classicyWindowZoomHidden`, `opacity: 0` only: focused, given the keyboard
and taking the pointer at once, so a click during the zoom lands on it) until
the last rectangle is erased; the open zoom ends early if the window closes,
unmounts or reopens (StrictMode's re-run starts it over). Closing runs from
the window's whole box after it is gone. The open path carries the source,
nothing in the store: `ClassicyIcon`'s `onClickFunc(origin)`,
`ClassicyFileBrowser`'s `dirOnClickFunc`/`fileOnClickFunc(path, origin)` and
`ClassicyDesktopIcon`'s `onOpenFilePath(path, origin)` pass a
`ClassicyZoomOrigin` (`{ rect, desktop }`, `classicyZoomOriginOf`) when there
is one, by mouse or keyboard; the opener records it with
`noteClassicyWindowZoomSource(appId, windowId, origin)` for a window not yet
open (Finder's `openFolder`, the desktop's folder and drive icons, the
Trash's contextual Open, as 8.1's File ▸ Open and contextual Open zoomed),
and the window takes it (`takeClassicyWindowZoomSource`, 1 s TTL) in a
layout effect when it becomes open. A window with `zoomIconPath` zooms back
on close (its record `closed` a tick after its root leaves the DOM) to that
path's icon, else the nearest enclosing folder's or drive's that shows
(`findClassicyZoomIcon`); Finder passes each folder window's path, and its
Close All zooms back only the window it was chosen from (8.1's Option-click
erased every window and zoomed the clicked one; `skipClassicyWindowCloseZoom`
in `ClassicyZoomSources.internal.ts`, beside the source registry). An icon
whose open starts an application zooms to the whole desktop
(`withClassicyLaunchZoom`, `ClassicyLaunchZoom.ts`, comparing the open apps
around the dispatch; none for a document opened in a running application),
the started application's windows hidden until it ends. No zoom for a window
already open (8.1 and 7.5 drew none: `ClassicyAppFinderOpenFolder` brings it
to the front, expanded, as both Finders did), an open from anything but an
icon, or `prefers-reduced-motion: reduce`. The zoom is opt-in per package: `zoomRects.enabled` is a package's
own knob (not on the core floor; read with a fallback of 0), set to 1 by
Platinum and System 7, which also draw the part; a package that does not set
it has no zoom and no hidden window, whichever package's theme it draws (the
opt-in follows the drawing package, story 0235-xgi; a theme's own 0 still
turns it off). Rectangles are plain DOM in a
`classicyZoomRects` layer the core appends to the desktop (no stacking
context; each `classicyZoomRect`, part `zoom-rect`, z-index 1000, carrying
the desktop's corner as `--classicy-pattern-origin-x`/`-y`); the package
draws them (`_ZoomRects.scss`: Platinum two pixels, System 7 one, the 50%
checker in XOR, shared with the selection rectangle through
`platinum-xor-checker-frame` / System 7's `xor-checker-frame`; knobs
`zoomRects.width`/`tileSize`, on the floor like the selection rectangle's)
and the structural `zoomRects` knobs set the path and pace (`readClassicyZoomRectsSettings`: `steps`,
`growthPercent`, `firstStep`, `trail`, `rate`; System 7 overrides
`firstStep` 0 and `trail` 4). Details: `docs/AGENT-REFERENCE.md` §4.1,
"Zoom rectangles".

### Analytics

`useClassicyAnalytics()` returns `track(eventName, payload)` and
`page(path, title)`. Both are referentially stable, and both fall back to
silent no-ops when no `AnalyticsProvider` is mounted. Event names are prefixed
with `ClassicyAnalyticsPrefixContext` (default `classicy_`); **pageview paths
are not** — a path is a URL namespace, not an event name.

`ClassicyWindow` emits a pageview whenever a window becomes open (whether or
not it is focused) and whenever an open window gains focus — there is no
deduplication between the two. Emission waits until the window is actually
registered in the store: a brand-new window's first render has no store entry
yet, so nothing is emitted for that render; the first commit where the window
is present in the store is what counts as "just opened", even though that
commit already has the window focused (opening a window focuses it in the same
store update), so that's a single emit, not two. A window that opens unfocused
(e.g. several windows restored on reload) emits on open, then emits again when
it's later focused. Closing and blurring emit nothing.

```tsx
<ClassicyWindow analyticsPath="/editor/compose" />  // override the derived path
<ClassicyWindow analyticsExclude />                 // no pageview at all
```

Paths are derived by `ClassicyAnalyticsPath.ts` as `/<app>/<window>`: the
`appId` minus a trailing `.app`, plus the window id with any redundant app
prefix stripped. **A window id containing a filesystem separator (`:` or `/`)
is treated as user data** and collapses to `/file` or `/folder` — `ClassicyApp`
builds file-window ids as `` `${id}_file_${filePath}` `` and Finder keys its
windows by folder path, so slugifying either would leak user file names into GA
and make path cardinality unbounded.

That collapse is a *syntactic* rule — it can only catch user data that happens
to carry a separator. **If your app builds a window id from user or consumer
data, pass `analyticsPath` explicitly**; only the app knows that a segment is
user data. Movie Player and Picture Viewer do this, because their window ids
embed a document key that may be a bare relative URL (`clip.mp4`) with no
separator to catch. Build the override with
`classicyWindowPagePath(appId, "<safe-token>")` rather than hand-writing the
path, so the app segment stays in sync with `appId`.

The window *title* is sent to GA verbatim, including titles derived from user
file names. That is a deliberate trade-off for readable content reports; the
path is what stays free of user data.

### Balloon Help

`ClassicyBalloonHelp` is a Mac OS 8-style tooltip component. Wrap any element with it to show a speech-bubble tooltip after a delay:

```tsx
<ClassicyBalloonHelp content="Click to open" title="Open File" position="top-left">
  <ClassicyButton>Open</ClassicyButton>
</ClassicyBalloonHelp>
```

- `position`: one of `top-left | top-center | top-right | bottom-left | bottom-center | bottom-right` (default `top-left`)
- `delay`: hover delay in ms before balloon appears (default `600`)
- Rendered via a React portal into `#classicyDesktop` so it is never clipped by parent overflow
- The wrapper is `position: relative; display: inline-block`. If that would break your layout (e.g. an absolutely positioned element), use the `useClassicyBalloonHelp(ref, config, options?)` hook instead — it returns `{ handlers, balloon }` to spread onto an element you already own, adding no DOM. `ClassicyDesktopIcon` does this. `options.force` shows it even while balloon help is off (a tooltip: the taskbar's cut-short window titles).
- Globally disabled by `System.Manager.Desktop.disableBalloonHelp` (Zustand store). Toggle with event `ClassicyDesktopSetBalloonHelp` — e.g. `dispatch({ type: 'ClassicyDesktopSetBalloonHelp', disableBalloonHelp: true })`
- Placement is the active package's `layout.balloonHelp.placement`: `anchor` (default; Platinum, System 7) as above; `pointer` (Windows 98's ToolTip) opens once the pointer rests on the anchor for the delay, at the pointer (`classicyBalloonHelpPointerBelow`, the package offsetting it under the cursor; above the anchor, `classicyBalloonHelpPointerAbove`, at the desktop's bottom; moved left at its right edge), no tail, hidden by a press until the pointer leaves. The hook follows the pointer with listeners on the anchor element itself, so `handlers` keeps its keys and never overrides the anchor's own mouse handlers (`resolveBalloonPointerPlacement`).

### Schema-Driven Forms

`ClassicySchemaForm` (`SystemResources/SchemaForm/`) renders a nested zod object; the Screen Saver options and the Appearance Manager's Options tab both use it. The Appearance Manager has eight tabs (Themes, Packages, Options, Desktop, Colors, Fonts, Metrics, Sound); measurements write through `ClassicyDesktopChangeMetric` (`metricKey` or `{ family, key }`), everything else through `ClassicyDesktopChangeAppearanceOption { path, value }`. The Themes tab's Interface scale pop-up writes the whole-interface scale factor (`System.Manager.Desktop.uiScale`, 1–1.5, default 1) through `ClassicyDesktopChangeUiScale`; the desktop root (`#classicyDesktop`) is drawn at that CSS `zoom` so everything grows together, and it is published as `--classicy-ui-scale`. Window dragging divides pointer travel by the scale so it still tracks the pointer (`classicyActiveUiScale`, `Desktop/ClassicyUiScale.ts`); #365.

### Logging & Diagnostics

All internal diagnostics go through `classicyLog(level, subsystem, message,
...details)` (`src/SystemFolder/SystemResources/Log/ClassicyLog.ts`) — never
call `console.warn/error` directly in library code (the only exceptions: the
`debug`-flag `console.group` state dumps, the crash boundary's own
`console.error`, and ClassicyLog's sink-failure report). Hosts subscribe via
`registerClassicyLogSink({ id, onLog?, onError?, onCrash? })`.

- Sinks get every entry **including in production**; the console mirror is
  dev-only for `debug/info/warn` and unconditional for `error`.
- Console format is `[Subsystem] message` — byte-identical to the pre-pipeline
  bracket prefixes, so tests asserting console output keep passing.
- `onCrash` is fed by `ClassicyCrashScreen.componentDidCatch` via
  `emitClassicyCrash`.
- Sink exceptions are isolated and reported straight to the console (never
  back through the pipeline — recursion).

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

### Split Views

`ClassicySplitView` (`src/SystemFolder/SystemResources/SplitView/`) is a
resizable container splitting two or three content areas along one axis:

```tsx
<ClassicySplitView direction="horizontal" defaultSizes={[30, 70]} onResizeCommit={saveSizes}>
  <Sidebar />
  <Content />
</ClassicySplitView>
```

- `direction` (`"horizontal"` default = side-by-side), `minPaneSize` (px,
  default 48), `defaultSizes` (percentages, normalized to 100; equal split
  when the length doesn't match the pane count).
- Max **3 panes** per component (extras dropped with a dev warning) — nest a
  split view inside a pane to combine directions.
- Sizes are uncontrolled after mount. `onResize` fires per drag step;
  `onResizeCommit` fires once per gesture (mouse release, a lost pointer
  stream, or arrow-key release) — persist there and feed the saved sizes
  back as `defaultSizes`.
- The divider follows the ARIA window-splitter pattern (`role="separator"`,
  focusable, arrow keys nudge by 1%) and uses the same document-level drag
  listener idiom as `ClassicyWindow`; it carries `dragging` while it moves
  (Windows 98 draws the halftone split bar). Pure resize math is exported as
  `computeSplitViewSizes` for tests.
- `splittable` (two panes; WIG Ch.6 "Splitting Windows", HIG7 pp.170-172):
  dragging the divider to either end of the view (within its thickness,
  `classicySplitViewClosingPane`) or double-clicking it (the smaller pane)
  closes that pane, kept mounted with `collapsed`; the other pane keeps its
  bar along the split (`always`) with a split box (`classicySplitViewSplitBox`,
  in the bar's `barAccessories`) at the closed pane's end, dragged out to
  reopen, double-clicked to reopen where the split last was.
  `defaultClosed`, `onSplitChange(closed | null)`. `commandsRef`'s `split()`
  is the WIG's Split command (a closed split opens in the middle; the
  divider takes focus, arrows move it, Enter sets, Escape restores),
  `removeSplit()`, `isSplit()`. No bundled app splits a view: stories only.

### Scroll Bars

Classicy draws its own scroll bars: `ClassicyScrollArea`
(`src/SystemFolder/SystemResources/ScrollArea/`) keeps a native scroller (the
viewport, `overflow: auto`, its own bars hidden by `scrollbar-width: none` and
`::-webkit-scrollbar`) and draws each bar beside it as `data-classicy-part`
parts the package styles (`scrollbar` > `scroll-arrow-start`, `scroll-track`,
`scroll-arrow-end`, `scroll-thumb`; `scroll-corner`), so a package draws them
in every browser (Firefox now shows Platinum's full bars).

- States: `inactive` (root, bars, corner) from `ClassicyWindowActiveContext`
  (`ClassicyWindow` provides it) or the `inactive` prop (`ClassicyTree`, an
  unscrolled `ClassicyTable` and `ClassicyIcon` emit it on their roots from
  the same context, a list box's and a scrolling table's root being a scroll
  area's; only Windows 98 reads it there); `fits` on a bar whose
  axis has nothing to scroll (no thumb); `pressed` on a held arrow or track;
  `dragging` on the thumb; `disabled` on an arrow at the end of its travel
  (`classicyScrollAxisEnds`: the start arrow while the axis is scrolled to 0,
  the end arrow while it is at its maximum, within a pixel, both while the
  axis fits), from the measurement that sets `fits` and the thumb, so on
  every scroll; WIG Ch.6 "Scroll Arrows" (p.87) asks the application to
  disable that arrow, Windows 98 embosses it, and Platinum and System 7 read
  it not at all (a press there scrolls nothing, as before).
- Behavior: arrows scroll `lineStep` and repeat while held, the track pages
  toward the pointer until the thumb reaches it (both through
  `useClassicyPressRepeat`, `LittleArrows/useClassicyPressRepeat.internal.ts`,
  which the little arrows share; while the track is held and paging it
  carries `--classicy-scroll-page-start` and `--classicy-scroll-page-length`,
  the stretch between the thumb and the arrow on the pointer's side, from
  the track's start, removed when the thumb reaches the pointer or the hold
  ends, so a package may draw that side alone, as Windows 98's inverts it;
  Platinum and System 7 read neither), the thumb drags proportionally, live, or
  on release when the package's `layout.scrollBar.thumbDrag` is `"onRelease"`
  (System 7: the thumb stays put, a `scroll-drag-outline` part follows the
  pointer and snaps back past the theme's `--scroll-bar-snap-back`, else the
  bar's thickness times `layout.scrollBar.snapBackScale` across and along;
  keys and wheel wait, Escape cancels); `layout.scrollBar.liveSnapBack`
  (Windows 98, with `snapBackScale` 8 across, 2 along, Wine's
  `point_in_scroll_rect`) snaps a live drag back the same way, the content
  returning to where the drag began until the pointer comes back; a lost pointer
  stream (`onClassicyPointerStreamLost`) ends each (an on-release drag
  scrolling nothing). Content changes are measured once a frame (rAF).
  `barAccessories` puts controls in a bar past its arrows
  (`scroll-accessory-start`/`-end` parts; a split box). The viewport is
  registered (`ClassicyScrollViewportRegistry.internal.ts`, a `WeakMap`) so
  a file drag can auto-scroll it.
  Bars are
  `aria-hidden` and never focusable; a focusable root scrolls its viewport for
  the paging keys its own handler leaves.
- Geometry follows Chromium's (`computeClassicyScrollThumb`,
  `computeClassicyScrollBars` in `ClassicyScrollAreaMetrics.ts`; the thumb's
  `min-`/`max-height` or `-width` in the package's sheet, px lengths only,
  bound its length, so equal limits make a fixed box), and each bar is nudged
  onto the device-pixel grid (`--classicy-scroll-snap-x|y`), so Platinum's
  parts (`platinum-scroll-bar-parts`, `_scrollbars.scss`, sharing the native
  mixins' declarations) draw the old native bars pixel for pixel.
  The viewport inherits the root's background color (an opaque scroller, as
  the browser rasterizes text over); an inset bevel the old scroller drew
  moves to the viewport (`classicyListBoxViewport`, …).
- Policies `vertical`/`horizontal` (`auto`/`always`/`never`), `pairBars`,
  `scrollable={false}` (clips), `renderViewport` (a `<textarea>` as the
  viewport: `ClassicyTextEditor`). Windows pass `always`/`never` from the
  area's `onOverflowChange` (both bars or none), and `always` when their
  `fitsScrollBars` prop says so (default: the package's
  `layout.scrollBar.fitsBars` for a resizable, non-utility window; Picture
  Viewer and HyperCard's card pass `false`, and Movie Player's window is
  `scrollable={false}`, never drawing bars); list boxes and
  Standard File's list keep their vertical bar too
  (`useClassicyFitsBarPolicy`), by `layout.scrollBar.listFitsBars`, else
  `fitsBars` (Platinum keeps a list's bar alone, as 8.1's List Manager
  lists do). Adopted
  by windows, list boxes, tables (`scrollable={false}` in the Finder list
  view, whose window scrolls), text editors, split-view panes, the Assistant,
  file dialogs, Drive Setup, the color picker, the PDF viewer, HyperCard
  locked fields and About This Computer. Menus have no bars: a long pop-up,
  combo box or pull-down list scrolls by indicators over its first and last
  rows (`useClassicyMenuScrollArrows`, `Menu/`, given each list's row
  selector and layer; parts `menu-scroll-up` and `menu-scroll-down`), as
  HIG7 p.78 has it. The geometry is measured on open, placement and new rows;
  a scroll reads only the extents.
- View state: `initialScroll` (`[scrollLeft, scrollTop]`, read at mount,
  finite and non-negative) is tried on each measurement until the viewport
  reaches it, the user scrolls, presses or types in the area, or two seconds
  pass, so a list still filling is restored; `onScrollSettled` reports the
  offsets 200 ms after the last scroll event when they changed (never the
  offsets put back), and once more on unmount while due.

### Pop-Up Bevel Buttons

`ClassicyBevelButton` opens a Platinum menu (`menuItems`) or any other surface
(`popupContent`, e.g. `ClassicyPopUpSlider`) in a fixed-position portal
(z-index 5000), built from the shared `ClassicyMenu`/`ClassicyMenuProvider`:

- Placement: `popupPlacement` `"below"` or `"right"`, defaulting to where
  `popupDirection`'s arrow points; flips to the other side when there is no
  room (`classicyBevelPopupPlacement`). `popupAlign` `"start"` (default: left
  edges / tops aligned) or `"center"`; `popupAnchorInset` (an object, or a
  function of the button called each time the surface opens) shifts the edges
  the surface is placed against (the Control Strip reads `--strip-menu-overlap`,
  3 px, and its border width that way).
- Both surfaces share the Platinum menu frame (below).
- `popupTrigger="click"` (default in `popup` mode): a quick click leaves the
  menu open (sticky); a press held past `popupHoldDelayMs` (500) is a standard
  menu — a document `mouseup` over an item `click()`s it.
- `popupTrigger="hold"` (default in other modes): the click keeps the mode's
  behavior and only a long press opens the surface; the click ending that
  press is swallowed (`suppressClickRef`).
- Keyboard: a click with `detail === 0` (Enter/Space) toggles a click-trigger
  surface; Down Arrow opens either kind with the first item focused. In a
  menu the arrows walk only the items shown (a closed submenu's, drawn
  `display: none`, are passed over).
- The surface itself, `ClassicyBevelButtonPopup`, takes an optional `aside`,
  drawn as its first child before the menu or panel (the Windows Start
  menu's banner, plan 0020-w98 §3); without it the DOM is unchanged. Its
  optional `keyboard` (the Start menu's and the tray's) is Windows' menu
  loop: the arrows reach the menu from anywhere and walk dimmed items too,
  and it never closes for idleness; absent, the 15 s idle close and the
  enabled-only walk stand.

### Menu Frame

Every menu — menu bar dropdowns, contextual menus, submenus, pop-up bevel
menus — draws the Platinum frame from the `platinum-menu-frame` mixin
(`packages/appearance/platinum/src/styles/_mixins.scss`). HIGOS8 Ch.4 (p.91)
describes it only in words ("beveled edges", "etched" dividers); the pixels are matched to the open Control Strip
menu in Figure 6-15 (p.126), so the same figure is cited here and for the
Control Strip. The frame: 1 px black border, white/system-04 inner bevel with
face-colored corners, and a 1 px `system-07` shadow on the right and bottom
starting 2 px in, drawn by `::before`/`::after` (so the menu list must be
positioned). Dividers are system-05 over white (`platinum-menu-divider`, the
look) across the full inner width (`ClassicyMenu.scss`, base structure, story
0088-sz9). Bevel-button panels (`popupContent`) reuse the frame. Inside
it, Platinum lays its rows and its menu bar out as Mac OS 8.5 does
(`_Menu.scss`, `_PopUpMenu.scss`, the `menu.*` knobs; captures in
`resources/screenshots/mac-os-8.5/`): bar titles boxed from x 9, each
box its pen 6 px in and the next title's pen 13 after its Charcoal 12
advance, abutting (`_MenuBar.scss`, the one placement), in a bar of 20 rows (white, the face,
#999999, black), a title held open #333399 under a #6666CC row and over a
#000088 one (the theme's accent ramp, 04-06; a highlighted item #333399
under #6666CC); in a menu the rows 16 px (18 with a small icon; dividers a 6 px slot), the mark
at +4, a title 22 px in (40 after a 16 px icon at +19), the widest title's
ink 13 and a command key's 16 from the right border, a menu as wide as its
widest row, never wrapping; dimmed text #777777, white on a dimmed title
held open; the submenu triangle (6 × 11) 7 from the right border and the
scroll indicators (11 × 6) at +19, pixel art; a submenu (a pull-down's
or a contextual menu's) beside its item, its frame's top border a row
above the item's and its left border `menu.submenuOverlap` (5) inside the
parent's right one, flipped likewise. On a narrow screen the bar
stays one row: its titles never wrap, and the Application menu drops its
name to its icon, then the titles condense, then the clock gives its
room, then the longest titles truncate with an ellipsis, none below its
first character (`useClassicyMenuBarFit`, `data-classicy-menu-bar-fit`;
8.5 observed at 512 × 384, Technote 1142).

Menus open where they show (`ClassicyMenuPlacement.internal.ts`,
`useClassicySubmenuPlacement.internal.ts`): measured in layout effects, frame
shadow included (border box, outer `box-shadow`, absolute
`::before`/`::after`), against the bounds, `.classicyDesktop`'s box where it
overlaps the viewport, less a mounted taskbar's band on the edge it is
docked to, on both axes. A pull-down (screen or window bar) or
submenu that would pass the right edge gets `classicySubMenuFlipLeft`, a
pull-down then hanging with its right side under its title's right side
(base `ClassicyDesktopMenuBar.scss`; a package that places pull-downs itself
places it too, as System 7 does); a submenu passing both sides keeps the side
it passes by less; one still outside is pinned by equal and opposite wrapper
margins, across and down. The scroll cap ends 4 px above the bounds'
bottom (`POPUP_MENU_VIEWPORT_MARGIN`), or flush on it under a host that sits
its menu there (`ClassicyMenuScrollMarginContext`, provided by
`ClassicyBevelButtonPopup`'s `menuScrollMargin`, which only the taskbar's
Start menu and tray pop-ups pass, as 0: they sit on the band's top edge, and
as 0 by a contextual menu opened from a point below the bounds, in the band:
the taskbar's, the clock's, a tray icon's and a window button's menus); a
capped list's shadow sibling is rendered in the cap's own commit; a menu
whose 64 px floor still passes the bounds is pinned, top winning. Again on
reopen and on a desktop resize (the outermost open menu's `ResizeObserver` +
`flushSync`; submenus follow via `ClassicyMenuPlacementEpoch`). Contextual
menus (`flipLeftTo`), extension pull-downs, pop-up menus, combo box lists and
bevel pop-ups (`classicyBevelPopupPlacement`'s `bounds`) keep to the same
bounds on both axes, on whole pixels (`classicyMenuWholePixel`), at
`width: max-content`, as every pull-down and submenu is (`.classicySubMenu`,
`.classicyContextSubMenu`: as wide as the widest item, which never wraps;
the Application menu hangs left of its title's right side).
`bin/check-menus-on-desktop.ts [--browser chromium|firefox] [--embed WxH+L+T]`
checks it in a browser, that no item runs onto a second line, and that
each submenu opens beside its item.

### Menu Keyboard and Press Tracking

A root `ClassicyMenu` (no `open`: a menu bar, a contextual menu, a bevel
pop-up's) registers its lists and items (`ClassicyMenuTree.internal.ts`) and
takes the presses for its whole tree in every package, and the keys only
under `layout.menu.keys: "windows"` (Windows 98; absent or `"mac"`, a menu
takes Return alone, as Mac OS 8's did, and the bevel pop-up keeps its own
Up/Down walk and Escape). Its `orientation` (default: `"vertical"` under a
`startActive` provider, else `"horizontal"`) says whether its items are bar
titles. Under `"windows"`: roving focus on the `tabIndex={-1}` items (the
package draws `:focus-visible`), Up/Down through a list (wrapping, past
dividers and, unless `layout.menu.disabledItems` is `"browse"`, dimmed
items; on a closed title, open on the first item), Right/Left into and out of
submenus and across the bar's titles, Home/End, Return/Space as a click,
typing to the next item a letter starts, Escape a level at a time (a bar's
menu back to its title, then the bar, focus going back; a contextual menu
too), F10 to the bar's first title and back (a window's bar only while its
window is active); with focus outside a shown root, Escape and Up/Down come
from a document capture listener; while the keyboard moved the tracking
last, the root list carries `focused` until the pointer moves, the
package dropping its hover highlight under it (the base sheet draws none:
every menu item's hover highlight is the package's). In every package the
row a shown menu tracks under the pointer carries the `hover` state class
(`Menu/ClassicyMenuTrackedItem.internal.ts`: one item per tree, never a bar
title, off on leave, on close and while `focused`), which Platinum draws
instead of CSS `:hover`. In every package a press on a
bar title opens it at once (`useClassicyMenuPress.internal.ts`; HIGOS8
p.92): released over an enabled leaf it chooses it, over the title or
elsewhere in the menus it stays sticky (the ending click swallowed through
the tree's `swallowClickWithin`), off every menu it closes; a press on an
open title is still a click that closes it. `layout.menu.submenuDelayMs`
(absent: hovered submenus open at once and stay) delays a cascade's open and
its close under a resting pointer, and opens pop-up menus' submenus on hover;
under every package a dimmed item's submenu never opens (a dimmed bar title
still pulls down).
`layout.menuBar.idleTimeoutMs` (absent: 15 s; `0`: never) is every
provider's default `idleTimeoutMs` (`useClassicyMenuIdleTimeout`), so the
bars pass none. Shift+F10 and the Application key
(`useClassicyContextMenuKey.internal.ts`, in `ClassicyContextualMenuProvider`)
act only under `layout.keyboard.contextMenuKey` (Contextual Menus, below).
Access keys (`layout.menu.accessKeys`) are under Keyboard Equivalents.
Details: `docs/AGENT-REFERENCE.md` §4.5, "Menu keyboard and press tracking".

### Keyboard Equivalents

`ClassicyKeyboardEquivalentField` (HIGOS8 pp.120–122) captures a new
combination in `ClassicyKeyboardEquivalentDialog`, which listens on `window`
in the **capture phase** and `preventDefault`s, so the menu-shortcut
dispatcher and dialog keyboard hooks (both skip `defaultPrevented`) never act
on a recorded key. Recorded shortcuts use the menu-item form (`"⌃⌘S"`, via
`keyboardShortcutFromEvent`) and round-trip through `shortcutMatchesEvent`.
Rules live in `checkKeyboardEquivalent` (needs ⌘ or a function key unless
`requireCommandKey={false}`; `inUse` conflicts name their owner).

Which key ⌘ answers to is the package's `layout.keyboard.command`
(`classicyCommandIsCtrl`, read store-free inside `shortcutMatchesEvent`,
`canonicalChordsFromEvent`, `keyboardShortcutFromEvent` and
`classicyCommandKeyHeld`, so the dispatcher needs no change): Command or
Control by default, Control alone under Windows 98's `"ctrl"`, where a
Windows-key (`metaKey`) chord runs nothing and Command-period is
Ctrl+period (match a ⌘ chord by hand only through `classicyCommandKeyHeld`).
Under `menu.shortcutSpelling` `"names"` ⌘ is then spelled `Ctrl+`, as is a
`nativeShortcut` item's off a Mac (`classicyCommandSpelledCtrl`).

Access keys (`layout.menu.accessKeys` only; `Keyboard/ClassicyAccessKeys.internal.tsx`):
menus, menu bar titles and `ClassicyControlLabel`, plus
`ClassicyButton`, `ClassicyCheckbox`, `ClassicyRadioInput`'s inputs and
`ClassicyTabs`' tabs, all one register per window
(`useClassicyLabelAccessKey`). Alt and a key listens in the capture phase
on `window` and `preventDefault`s what it takes, so an access key beats a
menu item's ⌥ chord (WIG Ch.4 p.27) and the dispatcher stands down. The
bundled menus and message boxes take Windows 98's letters through
`useClassicyBundledAccessKeys()` (the key only under the flag, so Platinum
and System 7 store and draw none); a new bundled menu item or button gets
its letter the same way.

### Control Strip

`ClassicyDesktop` mounts a `ClassicyControlStrip` at its lower left — the home
of the Sound control (the menu bar has no speaker widget). Its `controlStrip`
prop takes the strip's props (`disabledModules`, `defaultCollapsed`,
`defaultWidth`) or `false` to hide it; Storybook desktop stories opt out with
`parameters.classicy.controlStrip: false`.

Under a package whose layout declares `taskbar` (Windows 98) no strip is
drawn: `ClassicyDesktop` mounts the taskbar in its place, and the strip's
modules become the status area's notification icons (Windows Shell, below).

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

The strip is pixel-matched to HIGOS8 Figure 6-15: bevels are background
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

### Recent Items (Apple Menu Options)

The Apple menu's **Recent Applications** and **Recent Documents** (story
0226-a6f; Mac OS 8.1 and System 7.5.3 observed on Infinite Mac) are fed by
the kernel (`src/SystemFolder/SystemResources/RecentItems/`, store-free):
`openApp` records an app that is really there (its `ClassicyApp` mounted,
its record held, an `app_shortcut` icon record or an Apple-menu entry;
never the Finder, an extension, or an app whose manifest
says `controlPanel: true`), and every document open records through one
helper, `recordClassicyRecentDocument`, which keeps a path only when it
names a file of the desktop's file system (`peekClassicyFileSystemEntry`
under the provider's `fileSystemStorageKey`, default `"classicyStorage"`,
which every `useClassicyFileSystem()`/accessor without a key of its own
follows too): the generic
`ClassicyApp${name}OpenFile` queue, `routeClassicyAppOpenFile`, the Finder's
QuickTime hand-off, the bundled apps' own open actions, and the Open dialog
(`ClassicyFileDialog` dispatches `ClassicyDesktopRecentItemsRecordDocument`,
so any app's Open dialog choice is one; `ClassicyFileInput`'s host files are
not). `openApp(ds, id, name, icon, { document?, windows? })` reopens only
windows whose `ClassicyWindow` is mounted (`ClassicyMountedWindows.internal.ts`;
the rest reopen as they mount), only brings forward an app running with a
window open (a plain open, as 8.1's Process Manager activates it: a closed
window stays closed), and is a **document open** when either
option is given: only the document's windows (`${id}_file_${path}`,
`classicyDocumentWindowId`, plus `windows`) reopen and come to the front;
a document launch holds the windows mounting with it to that rule
(`launchedFor`, `mayClassicyWindowReopen`; never a modal or utility window),
and its end (`ClassicyApp`'s `ClassicyAppLaunchSettled`, `settleAppLaunch`;
session state) fails open, reopening the mounted windows when none of the
app's held windows opened (dialogs and palettes do not count). `closeApp` (Quit) empties `data.openFiles` and runs the app's
quit handler (`ClassicyAppQuitHandlers.internal.ts`: Web Viewer's pages,
HyperCard's stacks); on relaunch the viewers show their sample again; PDF
Viewer asks for a document on a launch and when opened again with none, and
with none keeps running, its File and Help menus in the bar
(`windowlessMenu`). `ClassicyAppClose`
quits at once; `requestClassicyAppQuit(appId)` (`ClassicyAppQuit.ts`) runs the
app's quit guard first (`registerClassicyAppQuitGuard`; SimpleText's and
HyperCard's File > Quit use it); it never rejects (a guard that throws is a
logged refusal), and a guard must always settle (one that never does holds
its own app's requests only, until it is replaced or unregistered). Every app's File menu ends with an automatic Quit that calls it (`ClassicyApp`'s `quitMenuItem`, `App/ClassicyAppQuitMenu.ts`: id `${appId}_quit`, after a divider, a File menu made when there is none, none where the menus hold a Quit already; ⌥Q, none under `layout.menu.quitShortcut: "none"`, Windows 98's Exit; `false` opts out, the Finder does, extensions get none), and so does `quitMenuItemHelper`'s item. SimpleText asks before closing or quitting
with unsaved text (Mac OS 8.1's box: Don’t Save, Cancel, Save, in a movable
modal dialog's frame, `ClassicyAlert`'s `dialogBox`), and registers a
`beforeunload` handler while text is unsaved. A host names a document window
`${id}_file_${path}` and dispatches its `CloseFile` on close, or passes its
window ids to `openApp` (the window-id convention,
`docs/AGENT-REFERENCE.md` §11). State is
`System.Manager.Desktop.recentItems` `{ enabled, counts: { application,
document } (0–99, default 10), items }`, persisted and normalized on load (a
`migrateClassicyState` step); `ClassicyDesktopRecentItems{SetEnabled,SetCount,
RecordDocument,Forget,Missing}` are routed before `ClassicyDesktop*` (off
forgets every item; a host turns it off with a `defaultState` seed of
`recentItems: { enabled: false }` or that action). Finder's `PathsMoved`
moves a document's path with it, into the Trash too, where choosing it draws
the Finder's "original item is in the trash" alert and keeps it. **The Apple
menu's items after the About section are sorted alphabetically** (HIG7 p.98;
each divider-delimited group on its own), the Recent entries among them; the
submenus list the newest items up to the count, alphabetically, without
icons. A document opens through `openClassicyFileSystemPath`
(`File/ClassicyFileOpen.ts`, the Finder's way, reusable); a missing one draws
the Finder's alias alert and is dropped. Hosts add items with
`registerClassicyRecentItemsSource({ id, kind, list, subscribe? })`, merged
by time. Recent items carry `ClassicyMenuItem.analyticsPrivate`, so no name
reaches `track`. The Apple Menu Options control panel (`AppleMenuOptions.app`,
counts set when a field is left) is part of `ClassicyControlPanels`.
Details: `docs/AGENT-REFERENCE.md` §11, "Recent Items".

### Find File and search sources

Find File (`FindFile.app`, `src/SystemFolder/FindFile/`, mounted by
`ClassicyDesktop`; story 0227-815; Mac OS 8.1's, observed on Infinite Mac)
opens from the Finder's File ▸ Find… (**⌥F**, on every Finder File menu, the
desktop's too; `ClassicyAppFindFileShowFind`, which brings a running Find
File forward with its windows in their own order, as 8.1's ⌘F did) and the
Apple menu. Its rows
(`ClassicyFindCriteria.ts`: 8.1's twelve criteria and operators, plus
visibility and name/icon lock when the criterion pop-up opens with Option;
More Choices adds the first unused criterion, ten at most) are matched by
`searchClassicyFileSystem` (`ClassicyFindFileSearch.ts`): async, aborted by
its `AbortSignal`, over the live tree of the desktop's
`fileSystemStorageKey`, under every disk and the Trash, the Desktop Folder,
the Finder selection or one disk (the location is kept, `data.location`,
but a launch turns the Finder selection to all disks; its pop-up is
`analyticsPrivate`). "In the Finder selection" (8.1's) searches each
selected folder or disk, itself and all inside it, never a selected file;
dimmed with none, and a Find with none left searches all disks and keeps
that choice. The Finder selection is that of the place acted in last, a
Finder window or the desktop, that still selects something: each window
publishes its browser's `onSelectionChange` (an item that left the folder
dropped, in either view) and the Finder the desktop's icons' paths to
`ClassicyFinderSelection.internal.ts`, session only, never stored; a click
on the item already selected (`onSelectionTouch`), a window focused or a
click on the desktop or one of its icons makes that place's selection the
Finder's again (`touch`). Rows needing no read are checked first; a size (`fs.size`
takes a `signal`) or contents (Option's contents criterion, `_data` only,
never a `_url` fetch; its first 5 MiB, `CLASSICY_FIND_CONTENTS_LIMIT`,
inflated chunk by chunk when gzip, else read as text) is read only for an
item that passed them, at most four reads at once across the session
(`ClassicyFindLookups.internal.ts`), under the search's signal, yielding
every 8 ms; "is within N of" follows 8.1 as measured (N
weeks D−7N−1…D+7N, N months of 31 days D−31N−1…D+31N, days ±N). Invisible
items are found only by a visibility row, but invisible folders are
searched (the Trash's items are found); the Desktop Folder counts as
visible, and "on the desktop" lists it too. Items Found (one window,
reused; "No items were found." leaves the last results; a failed search
is a stop alert) lists Name/Size/Kind/Last Modified (Classicy's clock, as
every file browser's list view shows its dates: the zone read as the menu
bar's clock reads it, `classicyClockOffsetHours`, never the browser's,
`classicyClockDate` + `formatFinderClockDate`) with
the name highlighted as the Finder's list draws it, and a path pane
(`ClassicyListBox` options' `depth`); it is memoized, draws only the rows
in view (`ClassicyTable`'s `windowed`/`onRowsShown`) and reads a file's
size as its row is drawn, so a keystroke or an unrelated write redraws
nothing. Neither window has a title-bar icon (8.1); a running search shows
the asynchronous arrows and "Items Found:N" beside Stop. Captures:
`packages/appearance/platinum/resources/screenshots/find-file/`. Open Item
(⌥O) uses `openClassicyFileSystemPath` (Finder routing, recorded as a recent
document; a folder now opens in front, `ClassicyAppFinderOpenFolder`'s
`focus`; a document no application opens, from there, a Finder window or
the desktop, goes to Mac OS Easy Open as 8.1's: the application chosen
before for its kind, `<type>|<creator>`, while offered (`Finder.app`
`data.openWithChoices`, persisted), else the one application offered
("Auto pick if only 1 choice"), else the Finder forward with its dialog,
`data.openWith`, session only, `FinderOpenWith.internal.tsx`: the
applications that open documents, `classicyFinderCanOpenWith`, the
remembered one selected, opened through `ClassicyAppFinderOpenWith`, or
Cancel; with none, Easy Open's own stop alert in its white box, two
paragraphs; with translation off, the Finder's stop alert; never a window
of its own; the Mac OS Easy Open control panel, `EasyOpen.app` in
`ClassicyControlPanels`, sets "Always show dialog box", auto pick and
translation through `ClassicyAppFinderSetEasyOpenOption` and forgets the
choices with Delete Preferences…); Open Enclosing Folder (⌥E) uses `revealClassicyFileSystemPath` →
`ClassicyAppFinderRevealItem` (the folder's Finder window in front, the item
selected through `ClassicyFileBrowser`'s `reveal`, `Finder.app`
`data.reveal`, stripped from persistence and forgotten once shown,
`ClassicyAppFinderRevealDone`, or when that window closes; a desktop item's
icon selected),
refusing an invisible place with 8.1's alert. Closing the last window quits.
Hosts make their content findable with `registerClassicyFindSource({ id,
name, icon?, search(words, { signal }) })` (`ClassicyFindSources.ts`):
results `{ name, kind, icon?, open }`; Find File then shows Sherlock's
Search Internet tab (both packages: a ruling, System 7.5 had no Sherlock;
`registerClassicyFindSource(source, { labels: { tab, sites, site } })`
renames it, its list and the site column); a new search, Stop, Quit or the
source's `timeoutMs` (30 s) aborts it; a failing source is logged
(`classicyLog("error", "ClassicyFindFile", …)`) and the others still show;
each tab dims only for its own search.
Typed words stay out of analytics (`ClassicyInput`'s `analyticsPrivate`).
Under a package whose layout says `find.window: "filesOrFolders"` (Windows
98; finder round 5) Find File is Windows 98's **Find: All Files**
(`FindFilesOrFolders.internal.tsx`, data in `ClassicyFindFilesOrFolders.ts`;
Windows 98 SE's shell32.dll dialogs 1062 and 1066-1068, strings 9232-9250,
menu 303), mounted under the taskbar (a shell without the key has no Find),
no Apple menu item (so Start ▸ Settings ▸ Control Panel does not list it):
Start ▸ Find ▸ Files or Folders..., the Start button's Find... (Look in the
Applications folder) and F3 on the desktop or in a Finder window
(`useClassicyFindFilesKey.internal.ts`: Look in that folder, My Computer
from My Computer's window (`FIND_FILE_LOOK_IN_MY_COMPUTER`), the default
from any other Finder window; the browser's find in page prevented while the
Finder is in front) open it through `ClassicyAppFindFileShowFind`'s
`lookIn` (`data.lookIn`/`lookInSeq`, written only under the key). One window
titled "Find: All Files", "Find: Files named …", "… containing text …", "Files
of type …" as the criteria change: Name & Location (Named: names `;` or `,`
apart, a plain name found within, `*`/`?` whole-name wildcards,
`classicyFindNameSpecMatches`; Containing text, Options ▸ Case Sensitive;
Look in: Desktop, My Computer, each disk, "Local hard drives (…)", a folder
from Browse... (`FindFilesBrowseForFolder.internal.tsx`, dialog 1079) or F3;
Include subfolders, the engine's `subfolders`), Date (All files / Find all
files Modified or Created between two days, or during the previous N months
or days, a `between` row; Last accessed is dimmed: Classicy keeps no access
date) and Advanced (Of type, every type by the package's name; Size is At
least / At most N KB); Find Now, Stop, New Search (Windows' "This will clear
your current search." first) and the search animation (`find-animation`
part, the package's `findAnimation` art, shell32's AVI 151). The results
(Name, In Folder, Size "n KB", Type, Modified "M/d/yy h:mm AM") lie under the
status bar's "n file(s) found" and "Monitoring New Items": the items are
listed as they are found (the engine's `onResult`, a few times a second,
at most 2,000 new items a listing, `FindFilesListing.internal.ts`, each
listing making and sorting rows for its new items alone:
`FindFilesRows.internal.ts`, and `ClassicyTable`'s rows that grow at their
end, `ClassicyTableRowModels.internal.ts`),
a finished search runs again as the tree changes, and Stop keeps the items
found so far and watches nothing. A header click sorts the list (View ▸
Arrange Icons too), a second reverses it. A double-click opens a result;
its menu is Explorer's: Open, the verbs, Open Containing Folder, Cut, Copy,
Create Shortcut, Delete, Rename (in place), Properties (File's the same
without Cut and Copy, which are in Edit); Alt+Enter and an Alt double-click
open Properties. Registered search
sources get a fourth page (their `labels.tab`), searched by Find Now, their
results in the same list. Save Search and Save
Results are left out (Classicy has no `.fnd` documents). Platinum and System
7 keep Find File as above.
Pop-up options take `dividerBefore` (each package draws its menu divider)
and `disabled` (a dimmed item, never highlighted or chosen; each package
draws it as its dimmed menu text).
Details: `docs/AGENT-REFERENCE.md` §11, "Find File and search sources".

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
puts the drag bar down the left side). It floats in the floating layer, an
extension's menuless window, and never takes the bar, the focus or the
keyboard (a press in it moves no DOM focus, a switch from it releases a
focus left elsewhere); modals stay above it and dim its buttons (8.5 dims
them under a dialog). A tear-off's release and its click are swallowed (no
window under it comes forward), and the stored position is kept on the
desktop (`classicyAppSwitcherTearOffPosition`). Platinum draws it as 8.5
does: the floating window's frame, bar and dots (`platinum-windoid`,
below), with 8.5's taller bar, #777777 dots and face-colored top right
bevel corner (`$face-corners`; 8.1's is white), and its own packed buttons
in a sunken well, each icon 4 px in from its button's edge, named buttons
at least 8.5's 150 px wide (knob `applicationSwitcher.namedButtonWidth`, on
the core floor), names at `--ui-font-size-small`
(`components/_ApplicationSwitcher.scss`); collapsed across, it keeps its
height and shows its side bar alone, so its three boxes stay in reach
(down a column, its bar; Platinum's sheet restates that height over its
floating window's collapsed one, which the package layer would otherwise
apply; under Windows 98 the palette is a tool window whose caption runs
across its top in either orientation, `_ApplicationSwitcher.scss`); more apps than a column the desktop can hold wrap
into another column (`classicyAppSwitcherPaletteLines`, from the desktop's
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

### Windows Shell

Plan 0020-w98 (`docs/plans/0020-w98-dsgn-windows-98-shell-taskbar-and-window-menu-bars.md`)
gives the Windows 95/98 shell to a package whose layout asks for it: a
taskbar in the Control Strip's place, a Start menu, window menu bars that
end with Help, and Windows' minimize, maximize, sizing border, system menu
and dialog captions. Every piece is keyed on an optional layout flag
(`ClassicyAppearanceLayoutSchema`; absent, Mac OS 8's behavior), so
Platinum, System 7 and Storybook's `mirrored` package render and behave as
before; Windows 98 declares them all (`windows98.json` `layout`):

| Flag | Windows 98 | Absent (every other package) | Where |
|---|---|---|---|
| `menuBar.placement` | `"window"`: a headless screen bar, each window its own bar | `"screen"` | Theming, "Arrangement" |
| `taskbar` (`startLabel`, `startBanner`) | the taskbar, the Start menu (its banner), CTRL+ESC | the Control Strip | below |
| `window.collapse` | `"minimize"` | `"shade"` | Window Order & Focus Succession |
| `window.zoom` | `"maximize"` | `"standard"` | the same |
| `window.titleDoubleClick` | `"zoom"` | a collapse | the same |
| `window.frameEdges` | `"resize"` | `"move"` | the same |
| `window.systemMenu` | `true`: the window pop-up menu, ALT+SPACE, ALT+F4 | `false` | Contextual Menus |
| `window.captionTooltips` | `true` | `false` | Window Order & Focus Succession |
| `window.utilityTitle` | `true`: a palette's (tool window's) small caption carries its title | `false`: one title-less band | Window Order & Focus Succession |
| `dialog.caption` | `"titled"` | `"plain"` | the same |
| `dialog.modality` | `"application"`: no scrim; the modal's own app's other windows `inert`, a press there beeps and refocuses the dialog | `"desktop"`: every modal's desktop-wide scrim | Window Order & Focus Succession |
| `document.titleAppName` | `true`: "<document> - <app>" window titles (WIG Ch.6 p.78) | the document's name alone | SimpleText, the taskbar buttons |
| `find.window` | `"filesOrFolders"`: Find File is Windows 98's Find: All Files (Start ▸ Find, F3) | `"findFile"`: Mac OS 8.1's Find File | Find File and search sources |

The window behaviors (minimize and `classicyVisibleSuccession`, maximize and
`restoreRect`, the sizing border, keyboard Move and Size, the window
registry, attention, the taskbar band) are under Window Order & Focus
Succession above; the system menu under Contextual Menus below; Help in one
menu, and the window bar's Help and About under a taskbar, under App display
overrides. Under a taskbar a window bar's Help leads with Help Topics
(`APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT`, as Start ▸ Help does, under
`help.topicWindow: "winhelp"`) and What's This? (W, Shift+F1 drawn only,
`startClassicyWhatsThis`, under `balloonHelp.contextHelp: "whatsThis"`), and
a non-alert modal whose content holds a described control draws the title
bar's "?" box (`onHelp`, carrying `data-classicy-whats-this`, so its second
press ends the mode). The look is the package's (`_Taskbar.scss`, `_StartMenu.scss`,
`_ShellDialog.scss`, `_MenuBar.scss` (window menu bars), `_Window.scss` in
`packages/appearance/windows98/src/styles/components/`, from its `taskbar`,
`startMenu`, `shellDialog` and `menuBar` knobs and `startMenu` colors). The example
app marks Demo `showInQuickLaunch` and passes `userName`, so it shows a
host's Quick Launch button and Log Off; `Appearance/Windows 98/Shell`
(`Windows98Shell.stories.tsx`, helpers in `storybook/.storybook/windows98.ts`)
draws every scene.

**The Start menu** (`Taskbar/ClassicyStartMenu.internal.tsx`, items from
`classicyStartMenuItems`, `ClassicyStartMenuItems.internal.ts`; WIG Ch.3
p.15, Figure 3.1) is a `ClassicyBevelButtonPopup` (`#classicy-start-menu`,
`classicyStartMenu`) against the Start button, flipped onto the band's edge,
with the layout's `taskbar.startBanner` as its `aside`
(`classicyStartMenuBanner`, `start-menu-banner` part; while the active
package registers its own `startMenuBanner` system art, `useClassicyOwnAsset`,
it is that bitmap, `classicyStartMenuBannerArt`, `role="img"` named by the
banner text, Windows 98's Explorer bitmap 157 at the foot with its first row
stretched above; the Start icon carries `classicyTaskbarStartFlag` while the
package registers its own `appleMenu` art, never Platinum's) and Windows' menu loop
as its `keyboard`: About This Computer, Programs ▸ (the Applications folder's
mounted apps), Documents ▸, Settings ▸ (Control Panel ▸, the balloon
toggle), Find ▸ Files or Folders... (under `find.window: "filesOrFolders"`
while Find File is mounted), Help, Run..., Empty Trash… and Reset PRAM…, Log
Off <name>... and Shut Down... . The Start button toggles it, and so does CTRL+ESC anywhere on
the page (`useClassicyTaskbarKeys.internal.ts`, WIG App. B Table B.2; not
while a modal's scrim is open, so it works over an application modal; the
WINDOWS key is Command and is not bound; the items carry explorer.exe's
access keys, P, D, S, C, T, F, H, R, L, u). A press that opens it is followed to
its release (`classicyStartPressRelease`): over an enabled leaf it chooses it,
off the menu and the button it closes. The Start button's button 2 opens Open
and Explore (`classicyStartButtonMenuItems`) on the Applications folder, and
Find... (F) looking in it under `find.window: "filesOrFolders"`.

**The taskbar.** `ClassicyDesktop` mounts `ClassicyTaskbar` (`Taskbar/`) in
the Control Strip's place, at the same point among its children, and no
strip: a `<nav>` along the
bottom, or the edge it is docked to (z-index 355) with the Start button (`taskbar-start`, `open`; its
tooltip Windows 98's "Click here to begin.", forced, 500 ms, never over the
open menu), a
button per open primary window from the window registry (`taskbar-tasks`;
no modal, palette or window with `taskbarButton={false}` (Finder Preferences,
About This Computer); `active` for the active window or, under its app's
dialog or palette, the app's front window; `collapsed`; `pressed`; a click
restores, minimizes or activates through the registry at a button-1 release
over it (never after a release elsewhere or a lost pointer stream), button 2
activates the window (unless it is minimized) and asks for its `systemMenu` at the release; creation order for the session; a cut-short title
is a forced 500 ms tooltip; each carries `data-classicy-drop-activate`, so a
file drag resting on it 500 ms restores or activates its window, never
minimizing it, WIG Ch.3 p.16; `classicyTaskbarTaskAttention` while its
record's session-only `attention` is set, below) and the status area
(`taskbar-tray`). It takes
`controlStrip`'s `disabledModules` (published for the control panel, as the
strip does) and `hideModules` for `controlStrip={false}`, and publishes its
measured height as the taskbar band. Its inner edge (`classicyTaskbarSizer`,
`taskbar-sizer`, `Taskbar/ClassicyTaskbarSize.internal.ts`) sizes it by a
drag: whole rows at the top or bottom, px at a side, between one row (the
Start button's width) and half the desktop, stored per edge as
`Desktop.taskbar.size` (`ClassicyDesktopTaskbarSetSize`,
`classicyTaskbarSize`); past one row the root carries `classicyTaskbarRows`
and the list `classicyTaskbarTasksRows` with `--classicy-taskbar-rows|columns`,
paging only once every row is full. Start, Quick Launch, the window buttons
and the tray are one Tab stop each with a roving focus
(`useClassicyTaskbarRovingGroup`, `classicyTaskbarRovingKey`). A file let go
on a window button gets `classicy:droprefused` and the `taskbarDrop` shell
dialog. Pressing any of it, or a window's menu bar, keeps the desktop's and
every folder window's selection (only a press on `#classicyDesktop` itself
clears the icons).

**The status area.** Under a taskbar the strip's modules are its notification icons
(`ClassicyTaskbarTray.internal.tsx`, WIG Ch.10 pp.211–212): the strip's
arrangement, none under `hideModules` (`classicyTaskbarTrayModules`; the
strip's `visible` and `hiddenModules` are not read, since under the shell
the control panel is Taskbar Properties and nothing edits them); each its own
component keyed `id:revision`, a `button.classicyTaskbarTrayIcon` (`open`
while its surface is) opening its own `ClassicyBevelButtonPopup`
(`classicyTaskbarTrayPopup`, flipped above the band). Button 1 opens
`content`, else `menuItems` (after 500 ms when the menu has an `isDefault`
item, so a double-click runs that item alone); button 2 opens `menuItems` at
the pointer; the label (the module's `trayLabel`, else its label: Sound's
"Volume" / "Volume (muted)") is a forced 500 ms tooltip, and Shift+F10 or the
Application key on a focused icon opens its menu. The menu is the tray's own
copy (`classicyTaskbarTrayMenuItems`): a module's `panel` makes its Open item
(`classicyControlStripOpenControlPanelItemId`) the default, and gives a module
with no menu that one command (Sound's "Open Volume Controls"); no What's
This?, as systray.exe's menus have none. Then the menu bar
extensions' region, `ul#classicyDesktopMenuExtensions`
(`classicyTaskbarTrayExtensions`; an extension there is its icon alone, else
the package's generic application icon, never its children or text), which `ClassicyMenuBarExtension` looks up
again when the placement or the taskbar's presence changes; then the clock
(`ClassicyTaskbarClock.internal.tsx`, `time.classicyTaskbarClock`, the
`clock` part): `h:mm AM` (`HH:mm` under `militaryTime`), hidden while
`DateAndTime.show` is false, the long date (`dddd, MMMM dd, yyyy`) a forced
500 ms tooltip, a double-click opening Date & Time, button 2 the taskbar's
menu led by Adjust Date/Time (`isDefault`); it shares the menu bar clock's
tick (`Widgets/Time/useClassicyClockTime.internal.ts`, which writes
`DateAndTime.dateTime` each minute), so the store keeps time under the
headless screen bar. The strip's
`collapsed`, `width`, `edge` and `bottom` stay stored, unused. Button 2 on
the taskbar's background opens its own menu (`ClassicyTaskbarMenu.internal.ts`,
Windows 98 SE's explorer.exe menu, plan 0020-w98 E1): Toolbars ▸ Quick
Launch (over the bar and its bands only; `ClassicyDesktopTaskbarSetQuickLaunch`,
stored as `Desktop.taskbar.quickLaunch`, absent = shown), Cascade Windows
and Tile Windows Horizontally (stacked) / Vertically (side by side), placing
each shown window button's window from the back through the registry's
`place` command as ReactOS's `CascadeWindows`/`TileWindows` do
(`ClassicyTaskbarArrange.internal.ts`), Minimize All Windows (one
`ClassicyWindowCollapse` per window with a Minimize box, from one handler,
the active window last), the one Undo of the last of those (Undo Cascade,
Undo Tile, Undo Minimize All, which a window opening or another window's
activation forgets), and Properties (the Control Strip control
panel). Quick Launch (`ClassicyTaskbarQuickLaunch.internal.tsx`) follows the
Start button: the Finder, Show Desktop (Minimize All, then its Undo) and the
apps marked `showInQuickLaunch` (a runtime mark,
`App/ClassicyQuickLaunchApps.internal.ts`), each band then led by a
`classicyTaskbarGripper`. Past one row at their least width (the package's
`min-width` and `column-gap`, measured) the window buttons page
(`classicyTaskbarTasksPaged`, an up/down `classicyTaskbarPager`).

**Docking and Taskbar Properties.** The taskbar docks to any edge (plan 0020-w98 E4,
`Taskbar/ClassicyTaskbarDock.internal.ts`): a drag of its empty area moves it
to the edge whose diagonal quarter of the desktop holds the pointer, stored
as `Desktop.taskbar.edge` (`ClassicyDesktopTaskbarSetEdge`; root classes
`classicyTaskbarEdge<Edge>`, `classicyTaskbarVertical` at a side, where the
buttons stack and page down the band), and the band lies on that edge
(`setClassicyTaskbarBand(px, owner, edge)`, `getClassicyTaskbarInsets`; every
geometry function's band argument takes insets, a number being the
bottom's), so windows, maximize, Cascade and Tile, Clean Up and menus keep to
the work area, and the Start menu and tray pop-ups open toward the desktop.
Under a taskbar the Control Strip control panel is Taskbar Properties
(`Taskbar/ClassicyTaskbarProperties.internal.tsx`; Windows 98 names the panel
"Taskbar & Start Menu" through its `apps`): Always on top (off:
`classicyTaskbarBelow`, z-index 15, until the taskbar is used, and no band,
so a maximized window covers it), Auto hide
(`classicyTaskbarAutoHide`, `collapsed` while slid off to a 2 px strip, no
band), Show small icons in Start menu (`classicyStartMenuSmallIcons`, no
banner) and Show Clock (above them explorer's preview,
`classicyTaskbarPropertiesPreview` and its `…StartMenu`, `…Taskbar`,
`…NoClock` and `…Window` pieces drawn from the page's choices, painted by the
package from the system art `taskbarPreview` and `taskbarPreviewShadow`),
written together by `ClassicyDesktopTaskbarSetOptions`
on OK or Apply (`Desktop.taskbar.alwaysOnTop|autoHide|smallStartMenuIcons|showClock`,
defaults from `classicyTaskbarOptions`); Clear
(`ClassicyDesktopTaskbarClearHistory`) empties Documents and the Run history.

**The shell's dialogs.** The Start menu (plan 0020-w98 E2) adds Documents ▸ (the session's recent
documents, `File/ClassicyRecentDocuments.internal.ts`: Finder's
`ClassicyAppFinderOpenFile` records each document it opens, trusted opens
only, most recent first, at most 15, `ClassicyAppFinderPathsMoved` renames
them; store-free, never persisted), Run..., and, after Empty Trash… and
Reset PRAM…, Log Off <name>... (only with `ClassicyDesktop`'s `userName`) and
Shut Down...; Find ▸ Files or Folders... (Find File and search sources,
above); no Favorites. Those open the shell's dialogs through
`ClassicyDesktopShowSystemDialog` (`"shutDown"`,
`"run"`, `"logOff"`, and the taskbar's `"taskbarDrop"` message box (titled
"Taskbar", the stop icon, as explorer.exe's `ShellMessageBox(…, 711, 518,
MB_ICONHAND)`), accepted
only under `layout.taskbar`), which
`ClassicyDesktop` draws (`Taskbar/ClassicyShellDialogs.internal.tsx`, mounted
only under a taskbar; Windows 98 SE's shell32 dialogs): Shut Down Windows
(dialog 1064: icon `system.shutDown`, shell32 #136 under Windows 98; OK,
Cancel and Help, which dispatches `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` and
leaves the dialog open; Stand by: a dark `classicyPowerScreen` until a key or press; Shut down:
`closeClassicySessionPrograms`, then "It's now safe to turn off your
computer." until a key or press reloads; Restart: the programs closed, then
`startClassicyFreshSession("restart")`, a reload replaying the startup
screen with settings and files kept; the last choice stored as
`Desktop.taskbar.shutDownChoice`), Run (`ClassicyRunCommand.internal.ts`: an
http(s) URL through `ClassicyDesktopOpenUrl`, a path through Finder, an app
by id or name; else Windows' "Cannot find the file" message; history in
`Desktop.taskbar.runHistory`, 26 at most) and Log Off Windows (Yes runs the
host's `onLogOff`, else a reload). Shut Down and Log Off draw
`classicyShellDialogDim` over the taskbar (z 358) for the package to dim.
Closing the programs writes the state at once (`flushAppManagerPersistence`).

### Contextual Menus

Right-click menus resolve target-based, innermost wins: a `ClassicyContextualMenuTarget`-wrapped control > the window's `contextMenu` prop > the app's `contextMenu` prop (`ClassicyApp`) > the desktop default menu (empty desktop only). Desktop icons take an optional `contextMenu` prop. A single `ClassicyContextualMenuProvider` (mounted by `ClassicyDesktop`) renders the one open menu via portal.

```tsx
<ClassicyContextualMenuTarget menuItems={[{ id: "copy", title: "Copy" }]}>
  <ClassicyButton>Copy</ClassicyButton>
</ClassicyContextualMenuTarget>
```

- Components with custom right-click behavior and no menu call `e.preventDefault()` in their own `onContextMenu`; every menu layer checks `e.defaultPrevented` and stays silent.
- If neither a window nor its app defines a menu, right-click shows nothing (the native browser menu stays suppressed inside the desktop).
- Right-clicking a window focuses it first, so the active menu always tracks focus.
- `showContextMenu(items, at, options?)` takes optional `ClassicyContextualMenuOptions` (`helpItem: false` leaves the HIG's leading Help item out; `placement: "corner"` puts the menu's top-left at `at` instead of 1 px off a click; `focusFirstItem`; `keyboard`: the arrows walk the items, ESC closes, no idle timeout; `anchor`: a press on that element is not an outside press, for a menu opened by a press, whose outside-press listener is in place before that press reaches the document). With none, a menu opens exactly as before.
- A call that leaves `helpItem` or `placement` unsaid takes the package's `layout.contextMenu.helpItem` (false: no leading Help item) and `layout.contextMenu.placement` (`"corner"`: the menu's corner at the click). Windows 98 declares both; absent, Mac OS 8's Help item and 1 px offset. Under `finder.commands: "windows"` the empty desktop's menu is Explorer's (`useClassicyDesktopCommands().whiteSpaceMenu`), and the bar's File, Edit and View are Explorer's, with Special after them.
- **The window pop-up (system) menu** (`layout.window.systemMenu: true`, Windows 98 only; plan 0020-w98 §5, WIG Ch.7 p.102): a right-click anywhere in a window's own title bar shows `classicyWindowSystemMenuItems` (`Window/ClassicyWindowSystemMenu.ts`: Restore, Move, Size, Minimize, Maximize, Close; Move and Close on a modal; Move, Size, Close on a palette; enabled as Wine's `MENU_InitSysMenuPopup`; Close the `isDefault` item with `⌥F4`) instead of the `contextMenu` chain, with no Help item; a press on the title bar's icon (`ClassicyWindowTitleBar`'s `onIconMouseDown`) and ALT+SPACE drop it from the caption's bottom-left (Wine's `NC_GetSysPopupPos`), the icon's double-click (`onIconDoubleClick`) and ALT+F4 close the window, and a taskbar button's right-click opens it through the registry's `systemMenu` command. Each item runs the window registry command of its name. `ClassicyDesktop` binds the two keys (`useClassicyWindowShellKeys`, `Window/useClassicyWindowShellKeys.internal.ts`) only under the flag. Without it the title bar's right-click resolves as anywhere in the window and the icon is inert. The menu's items carry `CLASSICY_WINDOW_SYSTEM_MENU_ACCESS_KEYS` (R, M, S, n, x, C). Under `layout.taskbar` the same hook (`{ switchWindows }`) also binds ALT+F6 and ALT+SHIFT+F6 (WIG App. B Table B.2): the focused app's next or previous open, unminimized, non-modal window, palettes included, in ascending `zOrder` with wrap-around (`classicyWindowShellSwitchTarget`), activated through the registry; nothing while a modal is focused.
- Shift+F10 and the Application key open the focused element's menu only under `layout.keyboard.contextMenuKey` (Windows 98; `useClassicyContextMenuKey`, mounted by the provider), and Escape closes an open one a level at a time only under `layout.menu.keys: "windows"`; a Mac OS package declares neither.
- Under a package whose layout says `contextMenu.openOn: "release"` (Windows 98) the provider holds a `showContextMenu` made while button 2 is down (a capture-phase document `mousedown`/`mouseup` watch) and opens it at the release; under `selection.secondaryButton: "select"` a right-click on a selected desktop icon or table row keeps the selection for its menu, and an unselected one is selected alone at the press. The press discipline (`layout.mouse`, `isClassicyGestureButton`, `Utils/ClassicyMousePolicy.ts`) and Escape's cancel of a drag (`layout.input.escapeCancels`, `useClassicyEscapeCancel`/`onClassicyEscapeCancel`, `Keyboard/useClassicyEscapeCancel.internal.ts`) are read the same way; the desktop's empty-area press rule is `classicyDesktopSelectPress` (`Desktop/ClassicyDesktopSelectBox.internal.ts`).
- Under `layout.textField.contextMenu: "edit"` (Windows 98) a text field is the innermost target: `ClassicyInput`, `ClassicyTextEditor`, `ClassicyRichTextEditor`'s text, `ClassicyComboBox`'s and `ClassicySpinner`'s fields put `useClassicyTextFieldContextMenu()` (`App/ClassicyTextFieldMenu.internal.ts`; `undefined` under other layouts, so no handler is attached) on the field, which keeps its selection through the button-2 press and opens user.exe's edit menu (Undo, Cut, Copy, Paste, Delete, Select All) with `showContextMenu(items, at, { helpItem: false })`, each item running `classicyEditCommandsFor(field)`. The hook reads the context from `ContextualMenu/ClassicyContextualMenuContext.internal.ts`, never the provider module: a field importing the provider's renderer moved the store's evaluation order and broke wallpaper healing at boot (`ClassicyWallpaperPersistence.test.ts`).
- The Edit commands (`App/ClassicyEditCommands.ts`) act on the last focused field only while its window is active under `layout.edit.scope: "window"`, and the bundled Edit menu takes Notepad's form under `layout.edit.menu: "windows"` (dimmed from `subscribeEditTargetState`); `layout.text.wordSelect: "trailingSpace"` makes a double-click take the spaces after its word (`App/ClassicyWordSelect.internal.ts`).

### File System: Shared Live Tree

Names are compared without case and kept as typed (HFS and FAT both did),
under every package: `resolve`, `move`, `writeFile`, `mkDir`, `rmDir` and
`setMetadata` find an entry by any case of its names, the exact spelling
first (`classicyFileSystemEntryKey`), so a stored tree with case-only twins
keeps each reachable; `move` onto another entry's name in any case is
`exists`, a change of case alone renames in place, `writeFile` of a twin
replaces it under its stored name, `mkDir` keeps a folder already there, and
journals spell names as stored (`fs.storedPath`).

Every `ClassicyFileSystem` for a storage key shares **one live tree**
(`sharedTrees` in `ClassicyFileSystem.ts`); `fs` is a getter onto it. Every
journaled mutation bumps a version and notifies
`subscribeClassicyFileSystem(storageKey, listener)`; `useClassicyFileSystem`
subscribes with `useSyncExternalStore`, so consumers get a fresh `fs` (and
re-render) on any change made through any instance — no store event needed.
`useClassicyFileSystemAccessor()` gives handlers a stable `() => fs` without
subscribing. `fsVersion` (`ClassicyDesktopFileSystemVersionBump`) is now only a
reload *epoch*: an instance constructed under a different epoch re-reads
localStorage into the shared record (adapter reconcile replace, Drive Setup).
A storage key's first instance (or an epoch reload with nothing stored) seeds
the live tree from a deep copy of the defaults (`copyClassicyFileSystemSeed`),
so `DefaultFSContent`, a host's `defaultFileSystem` and seed-migration entries
are never edited in place (0098).
Tests reset the trees in `src/__tests__/setup.ts`, after flushing the last
case's debounced writes into its own storage (`flushClassicyFileSystemPending`,
`ClassicyFileSystemAdapter.ts`): left pending, the next case's first instance
would drain them into its fresh storage and read them back as its tree.

Derived overlays (Applications, Extensions, Control Strip Modules) mark their
entries `_derived: true`; each rebuild drops the previous build's entries
(`withoutDerivedEntries`) so removed apps/modules don't linger in the shared
tree. Because `fs` changes identity on every mutation, effects keyed on `fs`
must be idempotent — key non-idempotent ones on a derived value (Finder's
drive icons key on `drivesKey`).

### The Startup Disk's Name

The startup disk keeps its key in every path (`CLASSICY_STARTUP_DISK_KEY`,
`"Macintosh HD"`); its shown name is resolved at render, store-free
(`File/ClassicyStartupDiskName.ts`: `classicyDriveDisplayName`,
`classicyItemDisplayName`, `useClassicyVolumeNames(fs)`,
`useClassicyDriveDisplayName(drive)`): the user's name, the drive entry's
`_volumeName`, else its key when that is not `"Macintosh HD"` (a host's seed or
an older build's rename, so no migration), else the active package's
`startupDiskName.default` (Platinum, System 7 "Macintosh HD"; Windows 98
"(C:)"), else the core's "Macintosh HD"; a user's name goes through the
package's `labeled` (Windows 98 `"{name} (C:)"`). A rename of the startup disk
(`renameClassicyFileSystemItem`; a slow second click on its desktop icon's
name, or its property sheet's name field) sets `_volumeName` through
`fs.setMetadata` and moves nothing; empty or the package's default clears it
(`setMetadata` removes a key given `undefined`, journaled in `unsetMetadata`).
Other drives keep their keys as names (with their letter under a
`driveLetter` package, below). Every surface that names a drive reads
the resolver (desktop icon, Finder titles, My Computer, Properties, file
dialogs via `ClassicyFileDialogEntry.label`/`ClassicyFileDialogVolume.displayName`,
Find File and Find: All Files, move/copy alerts); analytics and stored paths
keep the key. `docs/AGENT-REFERENCE.md` §8, "The startup disk's name".

A path shown as text is written as the package's optional `pathDisplay`
says (`{ separator?, root?: "name" | "driveLetter" }`; Windows 98
`WINDOWS98_PATH_DISPLAY`, `\` and drive letters: `C:\Documents\Report.txt`,
a drive alone `C:\`, other drives `D:`, `E:`… in tree order, which their
shown names then carry, "Zip 100 (D:)"; absent, `:` and the drive's shown
name): `formatClassicyDisplayPath(fs, path, packageId?)`,
`useClassicyDisplayPath(fs)`, and `parseClassicyDisplayPath(fs, text,
packageId?)` reading a typed path back (Run, Find: All Files' Look in)
(`File/ClassicyDisplayPath.ts`, letters in `ClassicyDriveLetters.internal.ts`,
store-free). Display only: code, storage, actions, window ids and analytics
keep `Macintosh HD:…` with `fs.separator`. Shown by Properties' Location,
Find's In Folder and Look in, Run's Browse… and the missing-shortcut
message. `docs/AGENT-REFERENCE.md` §8, "Shown paths".

### Finder Icon View Selection

`ClassicyFileBrowserViewIcons` keeps one selection for its icons
(`ClassicyIcon`'s controlled `selected` / `onSelectClick`); under every
package, as Mac OS 8's Finder (HIG7 pp.288-291): a click selects one icon,
empty space deselects, Shift/⌘/Control-click toggles one, arrows go to the
nearest icon (the desktop's `nearestIconInDirection`), typing selects by name
(1 s buffer), a drag across empty space draws `classicyFileBrowserSelect`
(the desktop marquee's base look) selecting what it touches, a slow second
click on a selected icon's name (`CLASSICY_FILE_BROWSER_RENAME_DELAY_MS`,
500) renames it in a `classicyIconRename` field (each package draws its
frame), committed through `onRenameItem` (Finder: `renameClassicyFileSystemItem`),
and Select All works in icon view. `layout.fileBrowser.keys: "windows"` adds
Explorer's Shift ranges (the rectangle the anchor's icon and the item span,
`classicyIconRectRange`), Control toggles, Control-Shift by the anchor's
state, the rectangle's Shift-adds / Control-toggles, Home/End/Page keys,
letter cycling and F2. Rules: `ClassicyFileBrowserIconSelection.ts`; the
rectangle, both views': `startClassicyFileBrowserMarquee`
(`ClassicyFileBrowserMarquee.internal.ts`). The view reports its selection
(`onSelectionChange`, the commit that draws it), which the browser's
`commandsRef`, Delete and item menus read, never the DOM. Windows-only, each
behind a layout key: press selection (`selection.selectOn`, via
`ClassicyIcon`'s `onSelectPress`), button 2 (`selection.secondaryButton`), a
drag carrying the selection (`fileBrowser.iconSelection: "view"`:
`fileDragParts`, and `moveBy` for a drop in its own folder), the list view's
rectangle and either rectangle's auto-scroll (`fileBrowser.regionSelect`),
Space/`role="option"` (`selection.keyboard`), one Tab stop
(`selection.iconNavigation: "roving"`, `tabStop`), a double-click opening the
selection (`selection.modifiers`, `openItemsFunc`), and Open first, the
default item (`isDefault`), in Finder's item menus (icons, list rows, desktop
file icons; `finder.commands: "windows"`; under `mac` the menus hold Move To
Trash or Restore alone, with no default, and a desktop file stores none).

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

### Explorer's Commands in Finder

`layout.finder.commands: "windows"` (Windows 98) gives Finder's and the
desktop's menus Windows 98 SE Explorer's commands (shell32.dll's items and
access keys); `mac` and absent keep Mac OS 8's menus byte for byte. The
shared pieces are `File/ClassicyFileCommands.internal.ts` (New ▸, Arrange
Icons ▸, Line Up Icons, Delete with a native Del, Rename, the rules
`classicyCanMakeItemIn` and `classicyCanRename`, and
`classicyDeleteConfirmation`'s three Windows 98 boxes). A folder window's
header is Explorer's status bar (`ClassicyWindow` `headerVariant: "status"`,
drawn after the contents as `classicyWindowHeaderStatus`, `role="status"`, its
parts `classicyWindowStatusPart`; `Finder/FinderStatusBar.ts`: "n object(s)"
/ "(plus n hidden)" / "n object(s) selected" from the browser's
`onSelectionChange`, the files' size, "My Computer"). A folder window's File
menu is Open ⌃O, New ▸, Delete, Rename, Close; its View menu Large Icons,
Details, Arrange Icons ▸, Line Up Icons; its white space's menu is
`ClassicyFileBrowser`'s `backgroundContextMenu(at)`; an item's menu Open,
Delete, Rename (an Extension's Properties first: its control panel,
`classicyExtensionControlPanelId`, which its double-click opens too, in
FinderContext); app shortcuts' and drives' menus lead with Open too. The
desktop's are `useClassicyDesktopCommands()` (`barMenu`, `whiteSpaceMenu(at)`,
`Desktop/ClassicyDesktopCommands.internal.tsx`), which `ClassicyDesktop`
draws as the bar's File, Edit and View (Special after them) and the
white-space menu under `finder.commands: "windows"`, its Move To Trash chord
following the user's editable shortcut. New makes "New Folder" (2)… or a registered `creates` type in the
folder (`classicyFirstFreeName`), places, selects and renames it in place
through `ClassicyFileBrowserCommands` (`place`, `select`, `rename`; both
views edit names in place, the list view in `classicyFileBrowserViewTableRename`)
or, on the desktop, `startClassicyDesktopIconRename`
(`Desktop/ClassicyDesktopIconRename.internal.ts`, session state, the field
`classicyDesktopIconRename`). Every Delete route asks first while Finder is
mounted: `moveClassicyItemsToTrash` hands the paths to Finder
(`ClassicyAppFinderConfirmDelete`, Finder's session-only `confirmDelete`,
stripped by `sanitizeStateForPersistence`) and Finder's Yes moves them with
`{ confirmed: true }`. `layout.files.names: "windows"` refuses `\ / : * ? " < >
|` in names (`isClassicyValidFileName`, `ClassicyFileNames.ts`; renames in
Windows 98's "Rename" box, the file dialog's Save and New Folder) and offers
New Folder's first free name.

Create Shortcut (10.6; File menus, item menus, a drive's and the Trash's
icon, the desktop's `barMenu`) makes a `file_shortcut` entry
(`ClassicyFileSystemEntryFileType.FileShortcut`, `_targetPath` its target,
`File/ClassicyFileShortcut.ts`): "Shortcut to <name>", "Shortcut (2) to
<name>"… beside each item, placed and selected, through
`classicyCreateShortcuts` (`ClassicyFileCommands.internal.ts`); a shortcut
to a shortcut is a copy of it. Where the item's folder takes no new item (a
drive, the Trash, a derived or read-only folder) it dispatches
`ClassicyAppFinderOfferDesktopShortcut` (Finder's session-only
`desktopShortcutOffer`, stripped by sanitize) and Finder asks Windows 98 SE's
"Windows cannot create a shortcut here." box, whose Yes makes them in the
Desktop Folder. Opening one, under every package, is Finder's
`ClassicyAppFinderOpenFile` resolving `_targetPath` in the live tree
(`getClassicySharedFileSystem`, store-free) and opening the target as its
double-click would, under the open's trust; a missing one shows "Problem
with Shortcut" under the flag (`classicyShortcutProblem`), the core's text
otherwise. An item's menu lists its handler's `verbs` after Open.

Properties (2.2, 5.27, B.10) ends every item's, Desktop Folder item's,
drive's (`buildDriveContextMenu`'s `properties`), app shortcut's (`ClassicyApp`)
and the Trash's menu, and sits after Rename in the File menus; Alt+Enter and
an Alt double-click run it (`ClassicyFileBrowser`'s `onPropertiesItems`,
`ClassicyDesktopIcon` itself). It dispatches `ClassicyAppFinderPropertiesOpen
{ paths } | { appId }` (`File/ClassicyFileProperties.ts`: the key, the window
id `properties:<key>`, `classicyDesktopIconPropertiesTarget`, Windows 98 SE's
General page text), and Finder renders one `ClassicyFilePropertiesWindow`
(`Finder/`) per sheet in its session-only `properties` (sanitize drops them and
their window records; a sheet follows its items through PathsMoved; choosing it
again focuses it). The empty desktop's Properties opens the Appearance panel on
its Desktop tab (`openClassicyAppAtTab`, `Tabs/useClassicySessionTab.ts`;
`APPEARANCE_MANAGER_DESKTOP_TAB`). `layout.files.unregisteredOpen: "openWith"`
turns Finder's last OpenFile route (a type only the Finder opens) into Finder's
session-only `openWith: { path, trust }`, shown as `ClassicyOpenWithDialog`,
whose OK (`ClassicyAppFinderOpenWithChoose`) routes through
`routeClassicyAppOpenFile` under the kept trust; the item's first command then
reads "Open With…" (`classicyFinderOpensWithDialog`). `layout.files.extensions:
"hideRegistered"` hides a registered type's extension wherever names show
(`useClassicyDisplayFileName`, `classicyDisplayFileName` in
`ClassicyFileNames.ts`, which takes the handler map: store-free), renames
keeping it, and Finder Preferences offers the check box (Finder's persisted
`hideFileExtensions`). A package's `fileTypeNames` (Windows 98's "File Folder",
"Text Document") name the types in the Kind column and the sheet's Type
(`fileTypeDisplayName(type, packageId?)`, `useClassicyFileTypeDisplayName`,
`src/Appearance/ClassicyFileTypeNames.ts`).

Cut, Copy, Paste and Paste Shortcut (5.28; item menus after Open and the verbs,
a Trash item's Cut alone, a folder window's Edit menu before Select All, the
white spaces, the desktop's `barMenu` and `whiteSpaceMenu`; Ctrl+X, Ctrl+C and
Ctrl+V through `ClassicyFileBrowser`'s `onClipboardCommand` and the desktop
hook's own document listener, never in a text field) fill and paste the file
clipboard, `File/ClassicyFileClipboard.ts` (`{ op: "cut" | "copy", paths,
storageKey }`, module state apart from the system clipboard,
`useClassicyFileClipboard`; Escape after a Cut, or text cut or copied in a
field, empties it). `classicyPasteItems` moves a Cut's items
(`moveClassicyFileSystemItems`, emptying it) or copies a Copy's
(`copyClassicyFileSystemItems` over `fs.copy`, a deep copy journaled as
`copy`, "Copy of <name>", "Copy (2) of <name>" where the name is taken, so it
never replaces) into the window's folder or the Desktop Folder, placed (the
first at the menu's point) and selected; `classicyPasteShortcuts` makes
shortcuts after a Copy. A cut item carries `classicyFileCut` on its
`ClassicyIcon` (`cut`), `ClassicyDesktopIcon` and list row container, which
only Windows 98 draws. `layout.transfer.activateDropWindow` (5.31) makes a drop
into an inactive Finder window focus it (`activateClassicyDropWindow`,
`ClassicyFileMove.ts`, from Finder's `onMoveItems`, which now gets the drop
target); the desktop's `moveDesktopItems` (`ClassicyDesktop`) transfers a
desktop file icon let go on a folder by the drop's effect
(`transferClassicyFileSystemItems`), then brings the folder's window forward
(`activateClassicyDropWindow`); its drop menu has no Help item.

### Finder Drag and Drop

Finder items (icon and list views) and the desktop's file icons drag as Mac OS
8 does: a 1-px dotted outline of the icon's opaque shape ∪ its label box
(`drawClassicyDragOutline`, canvas contour walk) follows the pointer in a
body-level ghost (`startClassicyFileDrag`, `ClassicyFileDrag.ts`; 4 px threshold,
Escape cancels, and so does losing the pointer stream: a window `blur`, a
`pointercancel` or the page turning hidden, watched by
`onClassicyPointerStreamLost` (`ClassicyPointerStreamLost.internal.ts`), which
the other pointer-following gestures use too; a window move or resize, a
split view's divider, a table's column resize (ended through
`@tanstack/react-table`'s own release, a position-less document `mouseup` or
`touchend`), the Control Strip's tab and Control-drag, sliders and icon drags
end where they are instead, as a release there would). Targets are hit-tested
with `elementsFromPoint` against
`data-classicy-drop-folder="<path>"` (folder/drive icons, list rows' name cells,
each file browser's root) and `data-classicy-drop-desktop` (the desktop root);
`.classicyWindow`, the menu bar, Control Strip, the taskbar (`.classicyTaskbar`)
and dialogs block. Folder targets get `.classicyFileDropTarget` (darkened
icon/row, framed window). An element marked `data-classicy-drop-activate`
(the taskbar's window buttons), found before the blocking check, takes no
drop: once the drag has rested on it 500 ms (`CLASSICY_DROP_ACTIVATE_DELAY_MS`)
it gets one non-bubbling `classicy:dropactivate`, the wait stopped by leaving
it or the drag ending.
While the pointer rests within a line step of a registered `ClassicyScrollArea`
viewport's edge, and that area holds a drop target, the area auto-scrolls a
line per press-repeat interval (120 ms) until its end
(`findClassicyFileDragAutoScroll`; WIG Ch.6 p.91, HIG7 p.274; every package:
the Mac OS Finder scrolled too, and nothing changes outside a drag); an
icon-view icon dropped in its own folder counts the scroll in its travel.

- `fs.move(path, toFolder)` does the move (refusals: `missing`, `not-a-folder`,
  `same-folder`, `into-itself`, `locked`, `exists`; journal op `"move"` with
  `to`). `moveClassicyFileSystemItems` (`ClassicyFileMove.ts`) wraps it:
  `ClassicyAppFinderPathsMoved { moves }` (Finder renames open paths, window
  records and folder views), desktop icon placement, and an alert for the first
  refusal.
- The desktop's files live in the invisible `Desktop Folder` on the startup disk
  (created on first drop). Finder windows pass `showInvisible={false}` to
  `ClassicyFileBrowser`, so it — like every `_invisible` entry — is hidden there
  (the header counts it as hidden); other browsers list invisibles dimmed. Finder mirrors it as desktop icons with appId
  `classicy-desktop-item:<path>`, `kind` `file`/`directory`, and `filePath`;
  `ClassicyDesktopIconAdd` with a `location` places the icon there without
  re-laying-out the desktop. `ClassicyDesktop` opens and moves them through the
  accessor.
- Desktop icons are laid out in the room windows open in
  (`classicyWindowRoom`: the desktop's own box, `classicyDesktopBox`, cut
  only where the page cannot be scrolled to it; never smaller than one
  cell, else the desktop's box; `.classicyDesktop` is their containing
  block and clips them), so an embedded desktop's icons start at its own
  right edge, a desktop below the fold of a page that scrolls lays them
  out as in view, and a desktop larger than a browser window that hides
  the rest keeps them in the part that shows; nothing depends on where
  the page is scrolled. When the desktop mounts, whenever its box resizes
  and whenever the browser window does, an icon whose middle the room does
  not show moves to the nearest free cell of its grid
  (`ClassicyDesktopIconBringIntoView`, `ClassicyDesktopIconReach.internal.ts`,
  `useClassicyDesktopIconsInView.internal.ts`; with no cell free it stays
  where it is, never on another's place), its stored location with it,
  so it stays there when the desktop grows back (window-core's draw-time
  hold, `holdClassicyDesktopIconLocation`, covers only the moment before).
- Dropped back in its own folder, an icon-view icon repositions by the pointer's
  travel (snapping when the arrangement is a grid).
- Which element a press below a list view's rows lands on (the list's own box, which fills the window) is a browser fact jsdom cannot show: `bin/check-list-view-marquee.ts --port <n> [--browser chromium|firefox]` drags from there and from beside a name in the `FileBrowser` list-view story under Platinum and System 7, and fails unless the rectangle draws and the rows are selected.
- A list-view row's drag carries the selection when the row is in it, else the
  row alone, read when the drag begins, not at the press: under
  `layout.selection.selectOn: "press"` (Windows 98) the table's own row handler,
  below the name cell's, selects at the press, so the drag carries what is
  drawn selected. The list passes `rowsDrag` to `ClassicyTable`, so
  `selection.dragRange` (a press dragged across rows selecting them,
  `startClassicyListRangeDrag`, `Utils/ClassicyListPressSelection.internal.ts`,
  which `ClassicyListBox` shares) never runs there; under
  `selection.modifiers: "windows"` a double-click opens every selected item
  (`openItemsFunc`).
- While the outline is shown the desktop root carries `data-classicy-drop`,
  Windows' drop effect under the pointer (`none` over nothing that takes the
  drop, else `move`, `copy` or `link`), under every package and read only by
  Windows 98's stylesheet (its drag pointers, keyed on `#classicyDesktop` and
  included last). The drop's effect reaches every callback
  (`onDrop(…, effect)`, `onMoveItems`, `onFileDrag`, `onMoveFilePaths`; a
  move unless the package says otherwise), and Finder transfers by it
  (`transferClassicyFileSystemItems`, `ClassicyFileCommands.internal.ts`:
  move, copy, or `linkClassicyFileSystemItems`' shortcuts). Windows 98's
  `layout.transfer` adds Explorer's rules: `secondaryButton: "menu"` (button
  2 drags too and ends in shell32's transfer menu, Move Here, Copy Here,
  Create Shortcut(s) Here, Cancel, through `useClassicyFileDropMenu`,
  `File/ClassicyFileDropMenu.ts`, the press's own item menu closed at the
  drag's start and the browser's `contextmenu` after the release
  swallowed), `copyModifier: "ctrl"` (Control at the release copies,
  Control and Shift make shortcuts, never read from the press; a Mac host's
  Control press moves), `autoScroll` (the WIG's velocity rule with
  shell32's `DAD_AutoScroll` figures, `ClassicyFileDragAutoScroll.internal.ts`,
  in place of the line-step band) and `desktopIconDrag: "outline"` (an
  application's, drive's or the Trash's desktop icon drags as an outline
  only the desktop takes, `canDrop`). The desktop's own `moveDesktopItems`
  passes the effect on (`transferClassicyFileSystemItems`), so a copy or link
  drop on a desktop folder is never carried out as a move.
- Absent `desktopIconDrag` (`live`: Platinum, System 7) such an icon itself
  follows the pointer: `ClassicyDesktopIcon` hears its moves and release on
  the document (capture phase) from the press to the release, Escape or a
  lost pointer stream, so a pointer that outruns it never leaves it
  floating; a real move with no button down (`isClassicyPressReleaseMissed`)
  ends it there, and it stores its place at most once a display frame, the
  latest (`createClassicyFrameThrottle`,
  `Desktop/ClassicyFrameThrottle.internal.ts`; the first move at once, the
  release flushing the last). `ClassicyDesktop` reads the icons through
  `useClassicyDesktopIconRoster` (`Desktop/useClassicyDesktopIconRoster.internal.ts`),
  which ignores places, so a moving icon does not draw the desktop, its
  applications and the menu bar again each frame; the desktop's keys read
  places from the store when they act.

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

### Trash

The Trash is a folder at the **root** of the tree (`CLASSICY_TRASH_PATH =
"Trash"`, beside the drives; `_system`, `_invisible`), created by
`ensureClassicyTrash` (Finder runs it on mount). `ClassicyTrash.ts` holds the
fs-only operations; `ClassicyFileMove.ts` the dispatching wrappers.

- **In:** `trashClassicyFileSystemItems` / `moveClassicyItemsToTrash` move items
  with `fs.move(path, "Trash", { name, metadata })`, recording `_trashed`,
  `_trashedFrom` (parent folder), `_trashedName` (when renumbered — clashes
  become "Plan 2.txt") and, for desktop items, `_trashedLocation` (icon spot).
  Locked items are refused with an alert. Routes: drag onto the Trash icon or
  a Trash window (`moveClassicyFileSystemItems` delegates for destination
  `"Trash"`), File ▸ Move To Trash **⌃⌫**, Delete/⌃⌫ in a file browser
  (`onDeleteItems`) or on the desktop (selected file/folder icons).
- **Out:** Restore (right-click an item in the Trash window via
  `ClassicyFileBrowser`'s `itemContextMenu`, or File ▸ Restore there) moves it
  back under its original name (`restoreClassicyTrashItems`; refuses
  `no-origin`/`exists`) and re-places desktop icons. Dragging an item out of
  the Trash clears its trash metadata.
- **Empty:** Special ▸ Empty Trash… (desktop and every Finder window, plus the
  Trash icon's contextual menu; dimmed while the Trash holds nothing, as 8.1
  dims it) → `ClassicyDesktopShowSystemDialog { dialog: "emptyTrash" }` →
  `ClassicyEmptyTrashAlert`, 8.1's caution alert ("The Trash contains 1
  item. It uses zero K of disk space. Are you sure you want to remove it
  permanently?"; "…724 items, which use 60.1 MB … remove these items
  permanently?"), counting every item in it, its folders' contents too
  (`classicyTrashItemCount`), drawn once the Trash's size is known
  (`classicyTrashSize`, `classicyFinderDiskSpace`: "zero K", "504K",
  "60.1 MB"); under Explorer's commands (`finder.commands` "windows",
  Windows 98) Windows 98 SE's Confirm File Delete box, Yes and No, counting
  the Recycle Bin's top-level items → `emptyClassicyTrash`, then, when it
  removed anything, `ClassicySoundPlayInterrupt ClassicyTrashEmpty` (an
  optional sprite: silent under Platinum and System 7).
  Special ▸ **Reset PRAM…** (`dialog: "resetPram"`) is the old "clear saved
  state and reload". `Desktop.systemDialog` and the refusal alerts'
  `Desktop.errorDialog` are stripped from persistence.
  Under the Mac packages (Platinum and System 7, not Windows 98, which shuts
  down from its Start menu) Special ends, after a divider, with **Restart**
  then **Shut Down** (Mac OS 8's order; no ellipsis, no shortcut), unless
  `ClassicyDesktop`'s `shutdownCommands={false}` removes them (an embedded
  desktop that must not reload). Each dispatches `ClassicyDesktopEndSession
  { end: "restart" | "shutDown" }` (the reducer records it only under a
  package with no taskbar, as `sessionEndRequest`/`sessionEndRequestId`,
  session-only); `ClassicyShutdownController` (mounted by `ClassicyDesktop`
  for the Mac packages) consumes it: it quits every program through its quit
  guard (`closeClassicySessionPrograms`, the same path Windows 98's shell
  session uses — an app with unsaved work asks, and Cancel stops the whole
  thing), then Restart replays the startup screen
  (`startClassicyFreshSession("restart")`) and Shut Down shows a dark "It is
  now safe to switch off your Macintosh." screen that a key or click powers
  back on from into a fresh startup.
- Finder owns the Trash desktop icon (`filePath: "Trash"`, full/empty art; a
  re-add refreshes `icon`). Finder's `ClassicyApp` passes
  `restoreWindowFocus={false}` so clicking the desktop doesn't raise a Finder
  window (the desktop is Finder's surface).
- **Its icon** (plan 0019-fb7 Part 5): every surface that draws the Trash
  folder (its window's title bar, a file browser's icon and list views)
  draws the **active** package's `trashFull`/`trashEmpty` art at render
  (`useClassicyTrashIcon`, `isClassicyTrashFolder`,
  `ClassicyTrashIcon.internal.ts`), not the stored `_icon`; only while no
  package has Trash art does it fall back to the stored `_icon`, else
  `iconImageByType`, as every entry does (`Finder.trashIconNoArt.test.tsx`). The stored
  `_icon` is the **default** package's `trashEmpty` from its base tree
  (`classicyStoredTrashIcon`, `ClassicyTrashStoredIcon.internal.ts`), so a
  package or theme switch never changes the saved tree;
  `ensureClassicyTrash(fs, icon = classicyStoredTrashIcon())` writes it on
  creation and heals a stored `_icon` that differs (an older build's art, the
  first package's) through `fs.setMetadata`, journaled only on change, and
  never to `""` (no default art registered yet: the heal waits). Finder runs
  it on every tree change (it is idempotent) and again when the default
  package registers its art after mount (`useClassicyStoredTrashIcon`). It
  was the one persisted asset URL that named the active package's art.

**Keyboard equivalents use Control (⌃) or Option (⌥), not Command** — the
browser keeps ⌘. `⌫`/`⌦` in a shortcut string mean Backspace/Delete.

### File System Sync Adapters

`ClassicyFileSystem` is browser-local (localStorage-primary), but consumers can
mirror it to a backend by registering an adapter at app entry
(`src/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter.ts`):

```ts
registerClassicyFileSystemAdapter({
    id: 'my-backend',
    onChange: (entry) => {},          // journal mode: every mutation, sequenced
    onSnapshot: (snapshot) => {},     // snapshot mode: debounced full tree + sha256 hash
    reconcile: async (local) => ({ action: 'useLocal' }),  // two-way boot sync
}, { snapshotDebounceMs: 500 })
```

All methods are optional (capability-based). Every mutation flows through
`writeFile`/`mkDir`/`rmDir`/`load`/`setMetadata`/`move`/`copy` — never mutate `fs.fs` or
entries directly; use `fs.setMetadata(path, patch)` for metadata changes.
Snapshots carry a sha256 hash and a persisted monotonic `seq` for drift/gap
detection. At boot, `reconcile` may return
`{ action: 'replace', tree }` to adopt a remote tree (validated, persisted,
then rebuilt via the store's `fsVersion` bump); errors always degrade to
local-wins. Derived folders (Applications, Extensions) are applied via
`applyDerivedTree()` and never journal. Design spec:
`docs/superpowers/specs/2026-07-20-filesystem-adapter-design.md`.

### Desktop State Sync Adapters

The desktop state mirrors the same way (story 0229-ymq;
`ControlPanels/AppManager/ClassicyStateAdapter.ts`, the public re-exports
of `ClassicyStateSync.internal.ts`): `registerClassicyStateAdapter({ id,
onSnapshot?, reconcile?(local, { signal }) }, { snapshotDebounceMs?,
reconcileTimeoutMs? })`. A snapshot's `state` is `sanitizeStateForPersistence`'s
JSON, the bytes localStorage holds (no field list, so a new persisted field
travels; never built-in themes or session state), with its sha256 `hash`,
the building `version`, and a `seq`; the saved clock is `DateAndTime.dateTime`
or, a running clock under the default `"offset"` clock persistence,
`DateAndTime.clockOffsetMs` (one of the two); whether to send and `seq`
follow a key that leaves both out plus the page's clock edits, so the
menu bar clock's minute tick (noted by the widget,
`DateAndTimeManager/ClassicyClockTick.internal.ts`) or a host clock running
at real speed is no change. One shared timer at the shortest debounce
(default 500 ms) sends it, one delivery per adapter at a time (the latest
after), skipping a key the adapter has; `pagehide` and `visibilitychange`
to hidden send a waiting one and make the pending localStorage write. Only
the tab holding the session (`isClassicySessionWritable()`) sends: one that
comes due while it cannot write is sent once it may, and a hand-off to
another tab sends a due one first. `ClassicyDesktop` runs the page's
first reconcile on its first client mount and draws its shell until it
settles (`useClassicyStateSyncGate`), each adapter bounded by
`reconcileTimeoutMs` (default 5000 ms, then its `signal` aborts and local
wins). An adapter that reconciles takes no snapshot until a reconcile with
it succeeds (retried after 10 s, doubling to 5 min), so a failed boot never
pushes a fresh or stale desktop over the account's copy. The context also
carries `reason` (`boot`, `retry`, `request`) and `userActed`: work the
adapter never took, a trusted `pointerdown`/`keydown` (one capture-phase
listener from the page's first reconcile on) since the desktop was drawn and
either since the last snapshot it took (or its adopted state) or with the
live state no longer that state (a change landing after its press's
snapshot), or an earlier session's, listed in
`localStorage["classicyDesktopState:unsent"]` (adapter ids that take
snapshots: added when a held adapter's snapshot comes due, a snapshot comes
due while a reconcile holds them, or a delivery fails while `userActed`, and
when the user is asked; removed when it takes a snapshot built after the
mark or its state is adopted, all by Reset PRAM). A
boot's or a retry's unmerged `replace` while `userActed` is not adopted
unasked: the adapter stays held (no timer) and the desktop shows the caution
alert `systemDialog: "syncChoice"` ("Use your saved settings on this
computer?"; Use Saved adopts, Keep Current sends this desktop;
`resolveClassicyStateChoice`), waiting for any other alert, with no default
button and the focus on the alert, not a button (`ClassicyAlert`
`defaultButtonId={null}`, HIG7 p.206); `merged: true` skips it, and a
`useLocal` while `userActed` sends this desktop. Adapters after a winning
`replace` are asked with the adopted state, and one that answers `replace`
too stays held until the host's next request; a host request during a retry
runs after it. A `replace` goes
through the localStorage load path itself (`adoptPersistedClassicyState` in
`ClassicyAppManagerUtils.tsx`: `readPersistedClassicyState` with its
container-kind check, then the active-theme refresh and drawn package's
defaults), is saved at once and applied in one synchronous step with the
desktop's remount (the gate closes, the store is replaced, the epoch key
moves), keeping the session's `availableThemes` and the browser's
`fsVersion`, and is not sent back to its source; a later
`reconcileClassicyState()` (a sign-in) is a restart. `flushClassicyState()`
saves now. Reset PRAM (`resetClassicyPersistedState`; its alert names the
other computers when an adapter takes snapshots, `useClassicyStateMirrored`)
shows the wristwatch, ignores a second click, stops saving (when the saved
state cannot be removed, it starts saving again, logs and stays on the
page, returning false), hands snapshot
adapters a first session's state with the provider's seed
(`rememberClassicyDefaultStateSeed`; bounded, 5000 ms), and marks the next
boot (`classicyDesktopState:reset`) to skip its reconcile. Nothing runs
without a `window`. Details: `docs/AGENT-REFERENCE.md` §7, "Mirroring the
desktop state"; the example's `?stateSync=<account>` mock.

### Untrusted Action Allowlist

`classicyDesktopStateEventReducer` takes an optional trust argument
(`ClassicyActionTrust`, default `"trusted"`). Dispatching an action with
`"untrusted"` — e.g. an effect produced by an interpreted HyperCard stack
script — makes it clear **two** checks in
`src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.ts` before any
handler, built-in or plugin, sees it:

1. **The guarded-route floor** (`isActionTrustGuarded`) — `ClassicyDesktop*`,
   `ClassicyWindow*`, `ClassicyAppFinderEmptyTrash`, `ClassicyAppHCEditSetScript`
   are unreachable to untrusted actions, unconditionally. Nothing can opt back in.
2. **The deny-by-default allowlist** — an untrusted action must *also* be an
   allowlisted type. Clearing the floor is necessary but not sufficient.

Both are enforced **in the kernel**, not only at call sites. That is deliberate:
the guarantee must not depend on every dispatch site remembering to check, so a
call site that forgets still cannot reach a non-allowlisted route. There is a
single definition of the rule — `isActionTrustPermitted("untrusted", …)`
delegates to `isUntrustedActionAllowed`, so a call-site check and the kernel's
own check can never disagree.

Call sites should still consult the gate explicitly, because for something like
a HyperCard effect the action `type` itself is script-authored data — checking
first lets the caller drop the effect quietly instead of dispatching a doomed
action and tripping the reducer's warning:

```ts
import { isUntrustedActionAllowed, registerApp } from '@classicy/classicy'

registerApp({
    id: 'MyHost.app',
    description: 'The host’s reviewed stack-script effects.',
    actions: {
        ClassicyAppMyCustomEffect: { description: 'Show the score.', scriptable: true },
    },
})

// at the dispatch call site:
if (!isUntrustedActionAllowed(actionType)) return // drop the effect quietly
dispatch(action, 'untrusted') // the kernel re-checks the same rule anyway
```

The default allowlist holds exactly one entry, `ClassicyAppOpen` — HyperCard's
core function, so a stack opens apps with zero host configuration. Every other
type must be declared `scriptable: true` in an app manifest (`registerApp`),
which adds it to the allowlist (`ClassicyUntrustedActionAllowlist.internal.ts`;
4.0 removed the public `registerClassicyUntrustedActionAllowlist`). That can
never grant a type past the floor: `isUntrustedActionAllowed` ANDs allowlist
membership with `!isActionTrustGuarded(...)`, so declaring e.g.
`ClassicyDesktopSetTheme` scriptable has no effect. Two manifests declaring
the same type add it once.

Plugin handlers receive the kernel's trust as the third `AppEventHandler`
argument (always passed, normalized by `classicyActionTrustOf` so a garbage
value arrives as `"untrusted"`; a handler may still declare only `(ds,
action)`). Any reduction a handler performs on the action's behalf must
forward it, passing the value it received or `classicyActionTrustOf(trust)`
(`classicyDesktopStateEventReducer(ds, next, trust)`,
`routeClassicyAppOpenFile(…, trust)`, or `checkClassicyActionTrust(trust,
type)` before calling a handler directly), since the reducer's own `"trusted"`
default would upgrade a missing one. `routeClassicyAppOpenFile` and Finder's
handler take `trust` as a required argument, and a missing one counts as
untrusted: the router normalizes it with `classicyActionTrustOf`, and Finder's
handler refuses through `checkClassicyActionTrust`, which fails closed. `dispatchToPlugin` carries no trust
and is always trusted. A host that declares `ClassicyAppFinderOpenFile`
scriptable must also declare each target app's OpenFile type (and
`ClassicyAppMoviePlayerOpenDocument` for legacy QuickTime documents); a URL
shortcut never opens untrusted, since `ClassicyDesktopOpenUrl` is on the floor.

### Theming

Themes are JSON presets of an Appearance Package (`packages/appearance/platinum/src/platinum.json` for Platinum: its 21 `presets`, completed and registered by `packages/appearance/platinum/src/index.ts`; `getAllThemes`/`getTheme` read the registered packages' themes, and with none registered serve the core's own `CLASSICY_CORE_DEFAULT_THEME`, `src/Appearance/ClassicyCoreTheme.ts`) and control:
- Typography (body, ui, header fonts; an optional `typography.uiSmall` family, emitted as `--ui-font-small` only when set, for small control labels and the slider's ticks and readout: System 7 sets Geneva, Platinum keeps the UI family; the name is reserved and the Fonts tab shows a "Small UI Font" row only for a theme that has it; an optional `typography.appleGuideBody`, emitted as `--apple-guide-body-font` from the theme's field, else from its own registered package's defaults (`classicyThemeAppleGuideBody`, so a custom, host-loaded or file theme saved before the package named a face, saved whole and never refreshed, still gets it), Apple Guide's body family (the guide's body reads `var(--apple-guide-body-font, var(--body-font)), serif`): Platinum sets `"Classicy Schoolbook 12"`, a 12-pixel strike of X.Org's New Century Schoolbook bitmaps standing in for New York 12 (`packages/appearance/platinum/bin/bdf-strike.py`; license and provenance in `src/assets/fonts/ClassicySchoolbook12-LICENSE.txt`, shipped by its `files`), System 7 none; reserved likewise, its "Apple Guide Font" row only while that resolves to a family, showing it, that row also offering the strikes at `appleGuide.bodyFontSize`; the Fonts tab's font rows share one grid's columns and row height (`classicyAppearanceManagerFontsGrid`), so a row with no size field lines up, and the smoothing option follows them; and an optional `typography.families`, a package's own fonts, `{ font, size?, weight? }` by name, emitted as `--package-font-<name>`/`-size`/`-weight` (`ClassicyThemeFontFamilies.ts`, the prefix reserved), labeled by the package's `fontFamilies`, edited in the Fonts tab by `ClassicyDesktopChangeFont { family, font }` and `ClassicyDesktopChangeFontSize { family, fontSize }`, read with a core fallback: Windows 98 holds each scheme's caption, small caption, menu, message box and icon fonts there, Platinum and System 7 none)
- Colors (system palette, theme accent colors)
- Desktop appearance (background, patterns)

Appearance Packages (`registerClassicyAppearancePackage`, registry in `src/Appearance/ClassicyAppearancePackageRegistry.ts`, hooks and resolution in `ClassicyAppearancePackage.ts`) own the look: base component SCSS is structure only, and every bevel, border, gradient and piece of art lives in the package's stylesheet, one `@layer classicy.package` block scoped under `.classicyDesktop[data-classicy-appearance="<id>"]` (written with `classicy-package($id)` from `src/Appearance/vocabulary/_package.scss`, imported `?inline`, injected as `<style id="classicy-appearance-<id>">`). The active package is the persisted `System.Manager.Appearance.packageId` (default `CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, `"platinum"`), switched by `ClassicyDesktopChangeAppearancePackage { packageId }` (unregistered id: logged no-op), resolved by `useActiveClassicyAppearancePackage` / `resolveClassicyAppearancePackage` (registered id → registered default package → first registered → `CLASSICY_FALLBACK_APPEARANCE_PACKAGE`, for lone components only); the desktop root's `data-classicy-appearance` carries the **resolved** id, and the desktop warns once per page per unregistered stored id other than the default id (which the default state seeds). With no package registered `ClassicyDesktop` draws only `ClassicyNoAppearancePackage` (`Desktop/`; "No Appearance Package is loaded", the `import "@classicy/appearance-platinum";` line, one `classicyLog("error", "Appearance", …)` per page; styled from the core theme's variables it sets itself; not the Sad Mac) and mounts no children until one registers. A package's optional `icon` (an asset source; Platinum's `platinum.webp` is in its art) is shown in the Themes tab, else the generic `system.extension` glyph. Every theme names its package (`theme.package`, missing → `"platinum"`). The `platinum-*` mixins (`_mixins.scss`, `_scrollbars.scss`, `_assets.scss`) live in the package, `packages/appearance/platinum/src/styles/` (one `components/_<Name>.scss` partial per component, included by `platinum.scss` in `dist/classicy.css` bundle order, except Tabs and ScrollArea, which come after Desktop so the tab scroller's and the scroll areas' viewports' hidden native scroll bars beat the desktop's Firefox fallback); when a look declaration moves there, every base declaration that must still beat it moves with it, since anything in `classicy.package` beats all of `classicy.base`. `@classicy/classicy/scss/*` is the vocabulary (`vocabulary`, `layout`, `package`, `color`, `dither`: the 1-bit checker mixins, switched per theme by the `dither.tileSize` knob, 0 = plain ink); `@classicy/appearance-platinum/scss/*` is Platinum's SCSS (`mixins`, `scrollbars`, `assets` for host `@use`; `platinum.scss` itself ships compiled and is not for host compilation); The core neither imports nor exports Platinum: nothing `src/index.ts` reaches lies under `packages/`, and it has none of Platinum's names (`ClassicyCoreImportGraph.test.ts`); Platinum is the workspace package `@classicy/appearance-platinum` (`packages/appearance/platinum`), whose source imports the core only as `@classicy/classicy` (`PlatinumSourceImports.test.ts`) and whose own build leaves it external (`PlatinumOneRegistry.test.ts`). So a host imports a package at its entry; tests that draw Platinum import `@/__tests__/withPlatinum` (`setup.ts` registers no package); Storybook's preview imports it by name; its Package toolbar switches between the shipped packages (`storybook/.storybook/StorybookPackages.ts`: Platinum, System 7 and Windows 98, the latter two imported only once chosen), a story's own `parameters.classicy.appearancePackage` winning, and its Theme toolbar lists the registered packages' presets, then each unregistered switchable package's from its JSON, a theme of another package than the drawn one falling back to that package's defaults. The core's library build enters at `src/index.ts` and bundles no package (`verify:dist` invariants 5 and 7); Platinum has its own build (below); the example imports `@classicy/appearance-platinum` (its dev server aliases the name to Platinum's source, its production build uses the package's dist, which `build:source` builds). Components rendered outside a `.classicyDesktop[data-classicy-appearance]` element get no look. Details: `docs/AGENT-REFERENCE.md` §8, "Appearance Packages".

Components call `useClassicyAppearance(component, state, ref)` (`src/Appearance/useClassicyAppearance.ts`) on their root: it returns `{ className, style, attrs, emit }`, where `className` is the state classes then the package's `decorate()` class then the last decoration a handler returned (a handler returning nothing keeps it, `{}` clears it), `attrs` holds only package `data-*` keys outside `data-classicy-*` and is spread before the component's own attributes, and `emit(event, detail)` runs the package's `hooks.on[component][event]`; `decorate` must be a pure function of `(component, state)` (memoized on the state classes). User gestures with both a pointer and a keyboard path carry `detail.input` (`ClassicyAppearanceInput`, `"pointer" | "keyboard"`), read from the last press or release (bare modifier keys ignored) unless a pointer-only handler passes it outright. Feedback sounds and the menu-item flash are Platinum hooks (`packages/appearance/platinum/src/hooks.ts`, deeply frozen: compose a new object to build on them; sounds played with `playClassicyAppearanceSound`, mapped per input exactly as the components played them), never component code; error beeps (`ClassicySoundPlayError`) and the boot sound stay in the components. So a component with no package hooks is silent, and a menu item with no package flash runs its action through the 400 ms fallback. The hook reads the active package without the store, so store-mocking tests need no `System.Manager.Appearance`; tests that assert a feedback sprite or the flash `import "@classicy/appearance-platinum"`. Each wired component has an `AppearanceHooks` story under the `storybook-probe` package (`storybook/.storybook/ClassicyAppearanceProbe.tsx`), registered only while the probe is mounted (`unregisterClassicyAppearancePackage`). Details: `docs/AGENT-REFERENCE.md` §8, "Package hooks".

Arrangement (where parts go, not how they look) is CSS `order` on the parts carrying `data-classicy-control` (title-bar boxes; base 10/30/40, title 20), `data-classicy-role` (alert buttons) and `data-classicy-part` (menu-bar clusters 10–60; a balloon-wrapped title's anchor is ordered by `:has()`), plus the alert icon/body, tab strip and disclosure label classes, all set in base SCSS and overridden in a package's CSS; plus the package's `layout` block (`window.growBoxCorner`, `window.dragFeedback` (`outline` | `live`, behavior: a move's and a resize's feedback), `window.centering`, `window.finderAlerts` and `window.alertPosition` (where centered windows land, where the Finder's own alerts open, and whether alerts and fixed modals open at Mac OS's alert position or centered, Windows 98's MessageBox), `menuBar.placement`, `desktop.iconGridOrigin`, `fileDialog.frame` (`movable` | `fixed`: Mac OS 8's movable titled window, System 7's fixed Standard File box), `fileDialog.navigation` (`tree` | `flat`: folders expand in place, or one folder at a time) `fileDialog.kind` (`standardFile` | `navigation`: Platinum's is Mac OS 8.5's Navigation Services dialog, movable, resizable, titled "Open: <app>", remembered per app and kind in `Desktop.fileDialogs`, placed by the `navDialog` knobs, `ClassicyNavigationDialog.scss`; `docs/AGENT-REFERENCE.md` §8) and `fileDialog.listFlow` (`single` | `columns`: a flat list in one column, or flowing in columns as Windows' list view in List mode, `classicyFileOpenDialogWellColumns`, Left/Right moving a column), `fileBrowser.keys` (`mac` | `windows`: the icon view's modified clicks and paging keys, the Finder's or Explorer's), `fileBrowser.iconSelection` (`perIcon` | `view`: a drag of a selected icon carrying the icon or the whole selection; absent under the Mac's keys, the selection, as Mac OS 8.1's Finder) and `fileBrowser.regionSelect` (Windows' list-view rectangle rules; the rectangle itself, from beside a name or below the rows, and its scrolling are every package's), `selection.iconNavigation` (`each` | `roving`: every icon a Tab stop, or one), `fileList.foldersFirst` (folders before files in `ClassicyFileBrowser`'s views, `ClassicyTable`'s `sortGroup`; a descending list sort reverses it, as Explorer's), the optional behavior group `scrollBar` { `thumbDrag`, `fitsBars`, `listFitsBars`, `patternOrigin`, `liveSnapBack`, `snapBackScale` }, read by `ClassicyScrollArea`, `ClassicyWindow` and the lists, not published on the root, `tree.keys` (`mac` | `windows`: `ClassicyTree`'s bare Right/Left Arrow expand or enter, collapse or go up, and its Control (or ⌘) chords scroll it without moving its row (`TREEVIEW_ScrollKeyDown`), under `windows` alone, where a `ClassicyTable`'s tree rows expand on the bare arrows too), `selection.pageKeys` (`scroll` | `move`: Page Up/Down page the list, or move its keyboard row to the page's edge then a page further, `useListNavigation`'s `pageRows` and `classicyListPageIndex`) and `selection.keyboard` (`follow` | `windows`: a table's Space, Control with a navigation key moving a multi list's row alone, Shift+F8's Add mode published as `data-classicy-selection-mode="add"`; both in `Keyboard/ClassicyListKeys.internal.ts`) and `balloonHelp.placement` (`anchor` | `pointer`, above); and the optional `patternOrigin` { `ControlGroup`, `PopUpMenu`, `Separator`, `Slider`: `element` | `window` | `desktop`; `elements`: `{ selector, origin }[]` }, where a component's (or a selected element's) patterns are laid from: the core publishes the window's content origin or the desktop's corner on them from the padding box as `--classicy-pattern-origin-x`/`-y` (`useClassicyPatternOrigin`, `useClassicyPatternOriginElements` in `ClassicyWindow` and `ClassicyDesktop`, `ClassicyPatternOrigin.internal.ts`, one watcher per window, scroll bars included), and the dither mixins take `($x, $y)` to place their tile; System 7 lays every dither from `window`), read by `useClassicyAppearanceLayout()` (components) or the store-free `getClassicyAppearanceLayout(packageId?)` (reducers), resolved from `Appearance.packageId`, and published on the desktop root as `data-classicy-grow-box` / `data-classicy-menu-bar` and `--classicy-layout-*` (by `ClassicyDesktop`, not `getThemeVars`). Placement `window` makes the screen bar headless (it still dispatches chords), zeroes `--menu-bar-height` on the desktop root (`classicyLayoutThemeVars`, spread after the theme's variables and before the host's `style`), so windows may use the full height, and gives each window with an `appMenu` a `ClassicyWindowMenuBar`; the grow-box corner drives the grip CSS and `computeClassicyWindowResize` (fed the live `--window-resize-inset` as its fudge and `[0, --menu-bar-height]` as its floor, counted from the desktop's corner, the floor a window opens above, a taskbar's band added to it and its top the far edge's ceiling; the window reads both from its own element, so it follows the desktop it is in). Existence of parts stays behavioral: a package only reorders or hides, except that `scrollBar.fitsBars: "shown"` keeps scroll bars drawn (in the `fits` state) where the content fits, `scrollBar.listFitsBars: "shown"` (Platinum's, else `fitsBars`) keeps a list's vertical bar drawn so, and `thumbDrag: "onRelease"` adds the drag outline while a thumb drag lasts. The Storybook-only `mirrored` package (`storybook/.storybook/MirroredPackage.ts`, `mirrored.scss`: Platinum's mixins rescoped, then the flips) is the proof, with seven `Mirrored` stories (`mirroredParameters` from `storybook/.storybook/mirrored.ts`, which registers the package; only those story files import it, never `preview.tsx`, so other iframes' package lists stay clean), and the template for a new package. Details: `docs/AGENT-REFERENCE.md` §8, "Layout declarations".

Built-in themes are never mutated: the first color/font/desktop/metric edit on one (`ClassicyDesktopChangeColor { colorKey, index?, color }`, `ChangeFont*`, `ChangeBackground*`, `ChangeMetric`, `ChangeAppearanceOption`) forks it into its package's "Custom" theme (`classicyCustomThemeSlotId`: `"custom"` for Platinum, `custom-<packageId>` otherwise; a slot held by another package's theme moves that theme aside to `<slotId>-<n>`) in `Appearance.customThemes` and activates it; later edits modify the active custom theme (`editActiveClassicyTheme`, `ClassicyCustomTheme.ts`). `ChangeTheme` searches the active package's loaded built-ins, then its defaults and presets (completed like a package switch's defaults: a registered wallpaper held by its filename), then customs, then other packages' built-ins, so an id another package also uses resolves to the active package's theme; it never changes `packageId`. Built-ins are never persisted (`ClassicyBuiltInThemes.internal.ts`): `sanitizeStateForPersistence` drops `availableThemes` (the load path drops one saved by an older build; the default state lists none, and `ClassicyDesktop` loads `getAllThemes()` when it mounts with a package registered, else when the first one registers) and saves a built-in active theme as `{ id, package }`, plus `defaults: true` when it is its package's defaults theme. On load, an active theme whose id names a built-in of its package is replaced by the current preset (same completion as `ChangeTheme`), whatever data it held, in-place edits saved before custom themes (v0.83) included; for a package not registered yet that happens when it registers, Platinum included: a first session's active theme is the core's `CLASSICY_CORE_DEFAULT_THEME`, refreshed when the store is created (default package registered first) or when that package registers (store first, as a host's entry loads them); an active theme that is its own package's defaults (by id; the core stand-in's id for the unregistered default package; for another unregistered package, a pending reference saved with `defaults: true`, so a package the host dropped still heals) gives way to the drawn package's defaults whenever the drawn package differs, at store creation, on every registry change and on a drawn-package change through the store, without writing `packageId` (`drawnClassicyPackageDefaults`; customs, presets and an unregistered package's host-loaded themes are never replaced; another package's defaults chosen explicitly last until the next load); a provider `defaultState` seed's theme tweaks (data, not id) are forked into the Custom theme of the package the seed draws, so they persist, and that fork follows the drawn package while it stays untouched in the session (`withClassicyDefaultStateSeed`). A reference to a preset that is gone falls back to its package's defaults with one `classicyLog` warning. Customs, host-loaded themes and an unregistered package's themes (Platinum's too, before it registers: no load or persist helper treats a package as known until it registers, except that the default state's merge base is always stripped of default knobs, since it holds no user edits) are saved whole and never refreshed, except that a package's registration stores by filename the wallpaper of each of its themes that a `data:` URI or older URL saved before the index had it, in the same store write as the preset refresh. Themes hold and persist a registered wallpaper by its filename (`"azul_dark.png"`, the `file` given to `registerClassicyWallpapers`), never a build's URL for it; that identity is not the name of the file shipped (since plan 0019-fb7 the wallpapers are WebP: `azul_dark.png` ships as `azul_dark.webp`, Platinum's `default.jpg` as `default_photo.webp`, and no identity, `legacyDigests` entry or theme JSON changed), and the index also maps the emitted file's name back to it (`fileBySrcBasename`: a bare `azul_dark.webp`, or a local path to it, hashed or not, stores as `"azul_dark.png"`; a remote URL only when its name carries a bundler hash; an identity name always wins): `ChangeBackground`, theme loading, `sanitizeStateForPersistence` and a `migrateClassicyState` step store `portableClassicyWallpaper(value, theme.package)` (a 2.x save's inlined `data:` URI matches by the `legacyDigests` Platinum registers, `platinumLegacyWallpapers.ts`; an old path or hashed asset URL by its basename, hash stripped), and `getThemeVars` resolves it at render (`resolveClassicyWallpaper`, `src/Appearance/ClassicyWallpaperIndex.ts`, store-free); an unmatched `data:` or http(s) URL is kept and still renders, any other unmatched value renders no image. A filename is unique within its package only (0143): a bare filename means the theme's own package's (then Platinum's, then the active one's), a theme stores a wallpaper bare when it is its own package's or Platinum's that its package has no file of that name for, and `<package>|<file>` otherwise (`"platinum|default.png"` in a theme of a package with its own `default.png`; neither half may hold `:` or `/`, so it never reads as a URL or `data:` URI), decided from the theme's package and Platinum only, never the active package, so a stored theme renders the same image whichever package is active; a reference resolves to that package's only, and a bare filename is never rewritten, so a Platinum-only host's saved bytes are unchanged; theme files write and import `classicyWallpaperReferenceFor`, which qualifies every other package's wallpaper (an import pins a bare filename its package lacks to the first of Platinum, the importing host's active package, then the other packages in registration order that registers it, so with two other packages sharing it the pick depends on the importing host). A host's `ClassicyDesktopLoadThemes` list is session state, dispatched on every boot.
The 28 editable colors are defined once in `CLASSICY_THEME_COLOR_TARGETS` (`ClassicyThemeColorTargets.ts`), which drives the reducer's validation and the Appearance Manager's Colors tab. Details: `docs/AGENT-REFERENCE.md` §8. A package may declare more colors of its own (`colorFamilies` metadata, values under `color.families.<family>.<key>`, emitted as `--package-color-<family>-<key>`, a prefix reserved against measurements; completed from the package's defaults, edited in the Colors tab by `ClassicyDesktopChangeColor { family, key, color }` against the active theme's package's declarations, stored without the default values, every stylesheet read carrying a `--color-*` fallback for a theme of another package (`ClassicyAppearance.varCoverage.test.ts`); `ClassicyThemeColorFamilies.ts`, `docs/AGENT-REFERENCE.md` §8, "Package color families").
The 20 editable layout metrics are defined the same way in `CLASSICY_THEME_METRIC_TARGETS` (`ClassicyThemeMetricTargets.ts`, edited by `ClassicyDesktopChangeMetric { metricKey, value }`): layout constants are theme data under `measurements.<family>` (window, control, button, groupBox, layout; Platinum defaults in `CLASSICY_DEFAULT_THEME_METRICS`; an Appearance Package may add families of numbers, which the schema and `withDefaultThemeMetrics` keep), every numeric input is emitted as `--<family>-<key>` (kebab-case) by `classicyMeasurementVars` (`ClassicyThemeMetrics.ts`; names must be lowercase-first camelCase, and on a name collision core inputs win, then package families in key order, each collision logged once), derived sizes (frames, bevels, the edit-field height, …) are computed in `getThemeVars`, and there are no `--hig-*` variables. Themes persisted or saved before the groups existed are completed by `withDefaultThemeMetrics(theme, defaults?)` (on load via `migrateClassicyState`, in files via zod defaults); the migration fills only the core five, because it runs before a host registers its package (H-R17).
No bare `Npx` in `src/**/*.scss` or a workspace Appearance Package's `packages/appearance/<id>/src/**/*.scss` (`bin/check-pixel-literals.ts`, run by `pnpm lint`; it reads `#{…}px` too; the SCSS gates share these roots, `classicyScssSourceRoots` in `bin/classicyScssSource.ts`); pixel-matched surfaces read `measurements.<family>` knobs from `platinum.json`, emitted as `--<family>-<key>` by `getThemeVars`. Platinum's `defaults.measurements` holds 39 knob families (251 keys) beside the core five (only in `defaults`; Platinum's `index.ts` fills the 21 presets); `knobs` metadata, and so the Options tab, covers six of them (`controlStrip`, `menuFrame`, `pager`, `balloonHelp`, `popUpSlider`, `scrollbar`; 42 knobs, H-R4), the other 33 families having none. A knob a base stylesheet or component reads is a structural knob (H-R13): every package's themes must emit it, which the core floor guarantees (`CLASSICY_CORE_MEASUREMENT_DEFAULTS`, `src/Appearance/ClassicyCoreTheme.ts`: the core five and the 203 structural knobs at Platinum's values, never read from `platinum.json`, the 60 that only Platinum's own partials read among them (the selection and zoom rectangles' pens and checkers, Easy Open's two `dialog` widths (`openWithWidth`, `openWithAlertWidth`), Mac OS 8.5's menu bar and menu rows, `menu.*`, the Navigation Services dialog's grip, the Application Switcher palette's named buttons' least width, the Application menu title's six `menuBar` knobs, the screen bar titles' four and the progress bar's `progressBar.pixel`, `startupWidth` and `startupHeight`, and the window outlines' pens and checkers included; put there in 0225-ci7 so a theme drawn under Platinum emits them, now also supplied by the drawing package's completion below, and kept so no theme's variables change); only its forty-eight other knobs are Platinum's alone: the Navigation Services dialog's four `fileDialog` sizes, read with a fallback, the thirteen `fileBrowserList` knobs, the list view's HIGOS8 icon sizes and row padding and Mac OS 8.5's list columns and name cell (finder round 4: `nameColumnWidth` and its siblings turn on the 8.5 list, `ClassicyTable`'s `fillLastColumn` and `reorderColumns`, and dates picked by their column's width), which the file browser and Platinum's sheet read with a fallback, `appleMenuOptions`' field width and row pitch, read the same way, the three `desktopIconGrid` knobs, Mac OS 8.5's desktop grid (64 px rows, 80 px columns, the first row at 27), read with the grid's formula as fallback, `zoomRects.enabled`, the zoom rectangles' opt-in, read with a fallback of 0, and `menuBar.bandBorders`, the screen bar's band as border widths beyond the control size (20 rows at 12; without it the band is the control size × 2.5; a theme's fixed `menuBar.bandHeight` still wins), `uiText.smallFontNumerator` and `smallFontDenominator`, the small UI size's ratio, read by the core's `--ui-font-size-small` derivation, which falls back to × 0.8, and the twenty-two only Platinum's partials read, which a theme drawn under Platinum takes from Platinum's completion (below): `controlPanel`'s three (`dateTimeWidth`, `dateTimeClockIndent`, `controlStripWidth`), `findFile`'s two (`width`, `locationWidth`) and the fourteen `easyOpen` knobs of Mac OS Easy Open's box, and `iconLabel`'s three, a desktop icon's name box). `getThemeVars(theme, drawnPackageId?)` completes a theme key by key before walking it (`classicyDrawnThemeMeasurements`, story 0235-xgi): under its own package (or with no `drawnPackageId`) from `classicyThemeMeasurementDefaults(theme.package)` (the core floor, then the registered package's own values, the package winning; H-R2); under another package (`ChangeTheme` may activate another package's theme, which a reload keeps, and a preset or Custom stays active when a registry change alters what draws, a host dropping a package say; an explicit package switch activates that package's own theme) from the core floor, then the **drawing** package's defaults, then the built-in it names for foreign themes (`ClassicyAppearancePackage.foreignThemeDefaults`, a preset id, absent its defaults; `classicyForeignThemeMeasurementDefaults`; System 7 names `system7-color`, so a Platinum color theme draws System 7's color look, not its 1-bit one; a foreign theme naming an `assetVariant` one of the drawing package's built-ins names completes from that built-in instead and draws the drawing package's art of that variant, so one naming `bw` draws System 7's 1-bit look), then the theme's own values: every value that differs from its own package's default, the core five included, and every value its **explicit-edit record** names (`ClassicyTheme.measurementPins`, family → keys: written by `ClassicyDesktopChangeMetric` when the user sets a knob, while another package draws, to the theme's own package default, and cleared when an edit moves it off or is made under its own package (`updateClassicyMeasurementPin`, `ClassicyThemeMeasurementPins.ts`), so the Metrics and Options tabs can set any of the five knobs the shipped packages' defaults differ in; the record changing forks a built-in like any edit; kept by persistence, theme files (`ClassicyThemeSchema`) and the migration (`withValidClassicyMeasurementPins`); a reserved root for `ChangeAppearanceOption`; never written by a host that draws only its own package's themes, whose persisted bytes are unchanged, `ClassicyThemeMeasurementPins.platinumOnly.test.ts`, though an imported theme file may carry one, which changes nothing drawn under the theme's own package; kept when that package draws again, until each key is edited). So the drawing package's knobs are all present (a Platinum theme under System 7 draws System 7's title bars, menus and Standard File box, and the reverse) and the theme's edits still win; a value equal to its package's default and not recorded follows the drawing package's, opt-ins like `zoomRects.enabled` too; a theme of an unregistered package keeps all its values, its core five included (under System 7 a saved Platinum Custom on a host without Platinum draws Control Size 12 and scroll bar 17). `ClassicyDesktop` passes the resolved package id, as do `ClassicyWindow`'s menu-bar height, the desktop Clean Up (`classicyDesktopIconMetrics(theme, packageId)`), `readClassicyDesktopIconMetrics`, the Options and Metrics tabs and Storybook's plain frame; package colors stay the theme's own. `ClassicyPackageKnobReads.test.ts` reads every workspace package's sheet and draws every registered package's themes under every registered package. Nothing of the drawing package's is written to the theme: `sanitizeStateForPersistence` stores each theme without the knob values equal to its own package's defaults, recorded ones kept (`withoutDefaultThemeMeasurements`; a theme whose package is not registered yet is stored whole). The pixel gate has no allowlist (any literal in a scanned `.scss` fails), and `ClassicyAppearance.varCoverage.test.ts` (over the same roots, Platinum's scripts included) fails on a `var(--x, Npx)` fallback or on a read nothing emits, declares or sets. Full table and rules: `docs/AGENT-REFERENCE.md` §8, "Package knob families" and "Pixel literal gate".
Colors: never a literal — use a `--color-*` token or `classicy-tint`/`classicy-shade`/`classicy-alpha("--color-x", pct)` from `src/Appearance/vocabulary/_color.scss` (`@classicy/classicy/scss/color`; `color-mix` expansions). `node bin/classicyLiteralColorSweep.ts` (also run by a test) lists any literal left; it scans the same roots and exempts an Appearance Package's custom-property declarations (`--name: value`) under `src/Appearance/<Package>/` or `packages/appearance/<id>/src/`, `var(--classicy-*, …)` fallbacks and data URIs (the span only, not the rest of the line; a theme variable's literal fallback is dead and flagged), the screen savers' art under `packages/appearance/platinum/src/screenSavers/`, and the crash screen's and color picker's listed declarations. Proportions: `getThemeVars` emits 123 named derivations last (`CLASSICY_THEME_DERIVATIONS`, `ClassicyThemeDerivations.ts`), such as `--window-collapsed-height`, `--menu-bar-height`, `--popup-height` and `--ui-font-size-small`: rounded to three decimals except the font sizes, which are unrounded to match the `calc()`s they replaced. Stylesheets read the name, never a new `calc(var(--x) * N)`: `node bin/check-pixel-literals.ts` (in `pnpm lint`, and a test) also gates multipliers against `bin/multiplier-allowlist.json`, which holds only the 53 sites over 19 files kept on purpose (Part G's, the H-R7/H-R21 pixel-grid (the Control Strip's bevels, System 7's and Windows 98's pixel-grid art, Platinum's slider, menu marks, progress bar and screen corners), crayon-art and centering geometry, Windows 98's two on/off switches (the desktop labels' shadow, the solid scroll track), and the button spacing scale; a file's Sass constants, in-block ones included, and numeric loop variables count as factors), each group with a one-line reason (`docs/AGENT-REFERENCE.md` §8); a multiplier of a user-editable metric becomes a derivation of it, never a fixed knob (H-R25). Every variable `getThemeVars` sets after the measurement inputs, every `--classicy-*` name and every `--color-*` name (H-R16) is reserved (`isReservedClassicyThemeVar`): a package measurement that would make one is skipped by the walker, and is never an editable knob (`isThemeMetricFamilyTarget`) — derivation names that sit in a knob family's namespace (`--balloon-help-font-size`) included (H-R28c). Derived sizes are computed from the theme, so a host overriding an input variable no longer rescales them; it overrides the derived variable instead. JS reads a size with `readClassicyThemeVar(name, fallback?, el?)` (`ClassicyThemeMetricReader.ts`), never a hard-coded number, and never from a reducer: reducers compute from `getThemeVars(theme)` (desktop icons: `classicyDesktopIconMetrics` in the reducer, `readClassicyDesktopIconMetrics` in render and handler code).
Theme files (`ClassicyThemeFile.ts`, Themes tab "Save Theme…"/"Load Theme…") are `{ format: "classicy-theme", version: 4, theme }` (the version is the theme format, `ClassicyThemeFormat.internal.ts`: format 2, every package draws the Highlight Color; format 3, Platinum's default UI size is 12; format 4, Platinum's desktop icons are Mac OS 8.5's 32 px with 10 px Geneva 10 names on its 64 x 80 grid; a version 1 file, and a desktop state saved with no `Appearance.themeFormat`, read a Platinum theme's undrawn Highlight 0xAAAAAA as its accent's highlight, `color.theme[1]`, once, and a version 1 or 2 file or state a Platinum theme's old default UI size 14 as the new default 12, once, keeping any other UI size, the user's choice, which every release drew whole, and a version 1 to 3 file or state a Platinum theme's old default icon size 48 as 32 and icon font size 12 as 10, each once and on its own, `withClassicyFormat4DesktopIcons`), validated by the zod `ClassicyThemeSchema` (strips unknown keys except measurement families and package color families, `color.families`, whose names may not be `constructor` or `prototype`; font sizes are 8–72 px (`ClassicyThemeFontSizes.ts`): the typography sizes, `desktop.iconFontSize` and, by key name, any measurement key `fontSize` or `…FontSize` in any family, which `ClassicyDesktopChangeMetric` and the Options tab also bound and `migrateClassicyState` clamps on load; `package` defaults to `"platinum"`; `backgroundImage` must be a registered wallpaper, a filename or `<package>|<file>` (a package's own themes, `ClassicyPackageThemeSchema`, may name any plain filename or `<package>|<file>`) or a plain http(s) URL because it lands in a CSS `url("…")`). Export writes wallpapers by filename, another package's than the theme's as `<package>|<file>`. A theme whose `package` is not registered, Platinum's included, is refused (`readClassicyTheme`): Load Theme… refuses it before any dispatch (`parseClassicyThemeFile`) and shows the error in the Appearance Manager's own alert, a raw `ClassicyDesktopImportTheme` for an uninstalled package sets `Desktop.errorDialog`, and a raw dispatch whose payload fails the schema is ignored silently. `ClassicyDesktopImportTheme { theme }` re-validates, always appends a new custom theme (`custom-<slug>` id, a taken name renamed as the Mac OS 8.1 Finder names a duplicate, `"<name> copy"`, then `"copy 1"`, `"copy 2"`, …, a copy of a copy continuing the numbering (`"zed copy 1"` → the next free `"zed copy <n>"`), against every theme and the active package's presets, never a registered package's Custom slot) and activates it; the Appearance Manager's Load Theme… switches to the file's installed package first. A package's optional `themeFileImporter` (`{ extensions, read(text, fileName) }`) reads another system's theme files: while it is the active package, Load Theme… accepts those extensions (`classicyThemeFileAccept`) and validates what `read` returns as a theme file's theme (`parseClassicyForeignThemeFile`); Windows 98's reads Windows `.theme` files, Platinum and System 7 declare none.
Theme links (`ClassicyThemeLink.ts`, story 0232-tj2) carry a theme file in the address's fragment, `#classicy-theme=<base64url(deflate(compact theme file JSON))>` (fflate, level 9; payload capped at `CLASSICY_THEME_LINK_MAX_LENGTH`, 8192, both ways, and the inflate at `CLASSICY_THEME_FILE_MAX_LENGTH`), read through `parseClassicyThemeFile(text, "link")`. The codec (`ClassicyThemeLinkCodec.internal.ts`) imports only fflate and loads with `import()`, so fflate stays out of the ES entry (where the pdf.js worker's lazy chunk would import it from the entry, failing invariant 17). `ClassicyDesktop`'s (and `Classicy`'s) `themeLinks` prop, off by default (on in the example and Storybook's decorator), opens a link on mount and on `hashchange` (`ClassicyThemeLinkImport.internal.tsx`): a stop alert for a link it cannot open (read again when the package registry changes while it shows), else a caution alert with Cancel the default (ringed, left of Add Theme: HIGOS8 p.72 keeps button places), then, for an http(s) desktop picture, a second one naming the host with Don't Use the default (until Use Picture the URL is neither drawn nor stored); then the Load Theme… import (package switch, `ClassicyDesktopImportTheme`), and the fragment is removed with `history.replaceState`. No alert shows while a boot screen covers the desktop (`useClassicyBootScreenActive`, `Boot/ClassicyBootScreenActive.ts`, called by the pre-boot and startup screens; a host's `bootScreen` should call it too; the Notification Manager waits on the same hold); a cancelled link is not asked about again that page load; a claimant unmounted mid-question hands the link on. fflate is its own lazy chunk, `fflate-[hash].js` (`chunkFileNames`). While a desktop has it on, the Themes tab offers Copy Theme Link (`ClassicyThemeLinkCopy.internal.ts`, the link made ahead so the click writes the clipboard in Safari's gesture). Details: `docs/AGENT-REFERENCE.md` §8, "Theme links".

Swappable assets (icons, cursors, wallpapers, fonts, system art) live in the per-package asset registry, `src/Appearance/ClassicyAssetRegistry.ts`: `registerClassicyAssets(kind, packageId, tree)` deep-merges (so `registerClassicyIcons({ system: { files: { document } } })` keeps every other `system` entry), reads resolve the active package then the default package (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, where `ClassicyIcons.ts` registers the core icon tree), with the active theme's `assetVariant` tree of the active package first when it names one (another package's theme's variant only when one of the active package's built-in themes names it, story 0235-xgi) (`registerClassicyAssets(…, { variant })`; a theme whose variant draws no art, an unregistered or misspelled name or a variant the drawing package does not take, draws the drawing package's base assets and warns once per page, whichever package draws it and whichever package's id a lookup passes, and one whose variant the drawing package draws logs nothing, `undrawnThemeVariantWarnings`), and components read at render time with `useClassicyAsset`/`useClassicyAssetTree` (elsewhere `resolveClassicyAsset` at call time) — never a module-scope capture like `const x = ClassicyIcons.…`. A core icon URL stands for its key: every icon surface (`resolveClassicyIconImage`, via `ClassicyIconImage`/`ClassicyIcon`/desktop icons) draws a URL the default package registers as the active package's and variant's image for that key, so code that stores an icon stores the core's URL (`classicyCoreIcon`, `iconImageByType(type, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`), never the active package's, and a host that wants an image drawn as is passes its own URL (story 0193-801). `ClassicyDesktop` publishes registered cursors and system art as `--classicy-cursor-<role>` / `--classicy-art-<key>` on its root (`useClassicyAssetVars`); stylesheets use them with a fallback, since an undefined variable voids the whole `cursor` declaration. Everything Platinum registers is in `packages/appearance/platinum/src/assets/platinumAssets.ts` (cursors by `ClassicyCursorRole`, the `ClassicySystemArtKey` art, wallpapers, the twenty-three `.woff2` faces, the pixel strikes Charcoal 12, Geneva 10 and Geneva 9 (Mac OS 8.5's revised `y`, `i` and `l`), each plain and bold, and Apple Guide's Classicy Schoolbook 12 in four styles among them; a license note beside their sources, `src/assets/fonts/README.md`, ships at that path in Platinum's and System 7's tarballs, the faces in `dist/assets/`) plus the core icon tree registered by `ClassicyIcons.ts` under `CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`; each of Platinum's registrations is made under `const PLATINUM = "platinum"`. Full reference: `docs/AGENT-REFERENCE.md` §5.
Platinum's art lives in `packages/appearance/platinum/src/assets/` (`art/*.svg|webp`, mapped to `ClassicySystemArtKey`s by `art/platinumArt.ts`, the alias badge alone kept as `art/alias.png`; beside it `cursors/` (PNG), `sounds/` and `wallpapers/` (WebP); Control Strip and pop-up slider pixel art in `pixelart/`, read by `ClassicyPixelArt`'s `art` prop) and is read from package SCSS as `var(--classicy-art-<key>)` image layers (title-bar stripes and windoid texture, control-box glyphs and dither, grip, menu and pop-up arrows, slider thumbs, tab outline, QuickTime controller thumbs: images, not masks, because masks blend anti-aliased edges differently and Platinum must render pixel-identical) or as `::before`/`::after` glyph `content` in the component partials (menu dash, bevel ▸ ▾, placard ▾, file-input ✕, written as CSS escapes so the CSS stays ASCII); the menu, pop-up and HyperCard-palette checks and the Notification Manager's ◆ are Charcoal 12's bitmaps from Mac OS 8.1, pixel art in `currentColor` on the title's baseline (`styles/_marks.scss`, grid knob `menu.markPixel`), and the checkbox is HIGOS8 Figure 2-8 pixel for pixel, as 8.1 draws it: its bevel (no outside shadow; bands a `window.borderSize` wide from the box's edges, so it follows the editable control size and border) and the Appearance Manager's shaded check, mixed dash and X, at rest, pressed and dimmed, the check reaching two pixels past the box (`components/_Checkbox.scss`, `_marks.scss`, the marks' grid knob `checkbox.pixel`); a click shows no focus ring (HIGOS8 p.66), and the keyboard's `:focus-visible` ring sits clear of the check; the 8.1 captures are in `resources/screenshots/mac-os-8.1/`. Never embed a `data:` URI or a text glyph in component code. Both chromes draw one title bar, `ClassicyWindowTitleBar` (structure mixins in `Window/ClassicyWindowTitleBar.scss`, stripes from Platinum's `platinum-title-bar-stripes`).

Platinum's window chrome is Mac OS 8.5's where 8.5 has the part, else 8.1's, pixel for pixel (references: `resources/screenshots/mac-os-8.1/`, `mac-os-8.5/` and `higos8/`; `styles/windowChrome.css.test.ts` lays the compiled sheet on each reference's box). Every window's drop shadow is one border width, from two widths in (`platinum-window-drop-shadow($color)`, #555555 when inactive; a raised part that is no window, a table's column titles or the split view's divider, keeps `platinum-raised-box-shadow`'s line from one width in). The frame ring is whole pixels, 8.1's four, along a document window's sides and bottom: Platinum sets `--window-frame-inset` to `--window-frame-inset-whole` on `.classicyWindow` and its `layout.window.centering` is `"wholePixel"` (the Storybook `mirrored` package's too): a centered window lands on whole pixels, a content-sized one (alert, dialog, palette) is rounded up to a whole CSS pixel that is also a whole device pixel at a whole or half-whole ratio (Firefox drew a half-CSS-pixel edge's ring a device row thin at 2x), the next whole CSS pixel alone at any other zoom, the fraction added to its contents' bottom or right padding, never as a minimum, so it still shrinks and grows with its contents (the Appearance Manager follows its tab's height), and dropped from an axis the moment the window takes a size of its own (a resize or zoom) and every window is shifted onto the device grid under a container at a fractional page offset (`useClassicyWholePixelWindow`, `Window/useClassicyWholePixelWindow.internal.ts`), so rings, shadows and text are crisp in Chromium and Firefox at 1x and 2x (`bin/check-dialog-rings.ts`, on a served static Storybook). A document window's title bar fills `--window-title-bar-rows` from the border (twenty at the default metrics, more as the control size grows or the Fonts tab's UI size makes the title's line, `--ui-font-line-height`, and four rows taller, so neither a box nor the title is cut; `padding-top: 0` on the window, the bar border-box with its parts three rows down: the stripes on rows 4 to 15, the groove's row 20, the contents' line row 21), the contents fill what it leaves, and a collapsed one is the bar between the border's two lines, 22 rows (HIGOS8 Figure 5-6); `ClassicyWindowFrame` draws the same chrome. The control boxes are 8.1's and 8.5's (a #888888/white well, an 11-pixel #222222 frame, the registered `windowDither` face, pressed `windowControlBoxPressed`, HIGOS8 Figure 5-7; floating windows' `windowUtilityControlBox`/`windowUtilityControlBoxPressed`; glyph lines at `--window-control-box-glyph-inset`). The stripes are ridges, a white row over #777777, a pixel a row, each white row ending a pixel left of the dark row under it: the art (`windowStripes`, `windowStripesRed`) is one ridge laid as a tile two border widths square, never stretched, under two one-pixel columns of the bar's face that end the rows; a band starts five pixels after the border or box before it and ends five before the next (`platinum-title-bar-bands`), and the title is centered on the bar, not between its boxes (`--classicy-title-bar-lead`/`-trail`). Platinum's metrics are Mac OS 8.x's (the owner's ruling of 2026-11-25): its UI type is Charcoal 12 (`typography.uiSize` 12 in every Platinum theme and the core's default), its push buttons and pop-up menus 20 px tall (`control.height`; the button's label line one UI size, whole, so Firefox lays it as Chromium does), group box titles in the UI font at the UI size, the small text Geneva 10's size (round(uiSize × 5/6), `uiText.smallFontNumerator`/`smallFontDenominator`, so it follows the Fonts tab's UI size), and Date & Time's content area 8.5's 364 wide at least (`controlPanel.dateTimeWidth`, `_DateAndTime.scss`; wider only for a raised UI size's unbreakable line), its Menu Bar Clock buttons right of the Help button (`controlPanel.dateTimeClockIndent`); the Help button is 8.5's, 21 x 20, its frame, face and question-mark icon cut from 8.5's Date & Time, pressed too (`helpButtonPressed` system art, `_BevelButton.scss`); Mac OS Easy Open is laid from 8.1's 388 x 154 on a grid whose tracks are 8.1's distances at least and grow with their contents (the `easyOpen` knobs, `_EasyOpen.scss`), so a raised UI size pushes the items after a grown one along and widens the window; its labels are in the Geneva 10 strike (8.1 sets them in its Geneva 9, but Platinum's Geneva 9 strike is 8.5's revision and Easy Open is 8.1's alone), whose longest label widens the group to 191 and the window to 402 x 154 (the owner's ruling of 2026-12-03: Easy Open stays in Geneva 10), the group keeping 8.1's insets: at the UI size 12 the translation line, the group, its check boxes and the version are at 8.1's places, and the right column, 8.1's 12 pixels from the widened group, starts 14 pixels right of 8.1's 206, at 220 (x from the corner the tests model 8.1's capture from, its content area's, one pixel left of `.classicyWindowContents`' frame); text lines that follow the UI size read the derivation `--ui-font-line-height`, max(`control.staticTextHeight`, ceil(uiSize x 1.25)) (the Appearance Manager's labels and tab lines, Easy Open's dialog text, `ClassicyOutput`, the floor of Platinum's list and menu rows), and at a raised UI size nothing clips or overlaps (chrome-round6, `ClassicyRaisedUiSize.test.ts`: Date & Time's boxes start under their titles' line, its "Time server" line a whole line 1.2 of its size that holds its glyphs, its fields' digits at the UI size, tabs hold and pad their labels, the Appearance Manager's theme file buttons wrap; each at 8.x's size at 12; under System 7 too, chrome-round7: its title bar, menu bar titles, menu and pop-up rows, push buttons, edit fields, list rows and small tabs each grow from its knob by as much as `--ui-font-line-height` passes `control.staticTextHeight` (`grown()`, `packages/appearance/system7/src/styles/_uiSize.scss`, 0 at 12), its date and time digits are max(`textField.pickerFontSize`, the browser's 13.333 px, the UI size), Easy Open's group title is its labels' small type, its window titles and pop-up values are set in boxes that hold their ChicagoFLF ink and never pass their part (chrome-round9): a title's box 0.2 em past its line on every side at every size, given back as a negative margin (`title-holds-its-ink`), its line `max(titleBar.titleTop, 0.15 em)` under the title area's top, and a pop-up's value its frame's interior at a raised size, its line centered, a click beside it reaching the control there (`pop-up-value-line()`; Standard File's lowered value drops no further), and its default draws pixel for pixel as before except the title, which by the owner's ruling of 2026-12-03 ("Let the title box grow") draws at 12 the descenders' last rows and accented capitals' tops it cut, the bar and every window keeping their size (a value at 12 still cuts a descender's last antialiased row in Chromium, as captured), `system7RaisedUiSize.css.test.ts`), Find File 8.1's 472 x 142 without a search source (`findFile` knobs, `_FindFile.scss`; a tab strip adds its height with one: 472 x 172, the owner's ruling of 2026-12-03) and the Control Strip panel 8.5's 307 wide (`controlPanel.controlStripWidth`; both widths least ones, widened only by a raised UI size's unbreakable line; its contents, not 8.5's, set its height: 307 x 272, the same ruling): each window is sized by its contents while the active package's defaults hold the width knob (`useClassicyPackageLaysWidth`, `ControlPanels/AppearanceManager/useClassicyPackageLaysWidth.internal.ts`), else keeps its fixed width, so System 7's are unchanged; a radio button's label is centered on its circle (`_RadioInput.scss`); the type sizes follow the Fonts tab and the control height the Metrics tab. A Platinum theme saved in theme format 1 or 2 (before the ruling, UI size 14 the default, which every preset held) at that old default 14 reads as the new default 12, and keeps any other UI size, the user's choice, which every release drew whole (`withClassicyFormat3UiSize`, `ClassicyThemeFormat.internal.ts`, format 3). Titles, menus and dialog text draw Charcoal 12 (`--chrome-text-font-size`, the UI size itself, whole, so it follows the Fonts tab, H-R25) in Platinum's one-pixel strike `"Charcoal 12"`, and a floating window's title Geneva 10 bold (`--ui-font-chrome-small`, `--chrome-text-small-font-size`, round(uiSize × 5/6)) in `"Geneva 10"`: Mac OS 8.5's own fonts from its install CD (Charcoal's sfnt hinted by FreeType's classic interpreter at its 'hdmx' advances, "w" from 8.1's captures; Geneva's NFNT 7227; bold as QuickDraw's smear), equal to 8.1's and 8.5's captures pixel for pixel, each strike's line the Mac's (Charcoal 12's 16 rows: ascent 12, descent 2, line gap 2, so `line-height: normal` is 16 in Chromium and Firefox alike, Firefox taking 1.2 em for a font with no leading) (`packages/appearance/platinum/bin/pixel-strike.py`, `platinumPixelStrikes.test.ts`; `--ui-font-chrome`, 1-bit, the title on whole CSS pixels at a whole device pixel ratio, whole device pixels at any other, `--classicy-title-snap`, and in a layer of its own, `will-change: transform`, since Chromium draws text in an opaque layer with subpixel color fringes; a dialog's contents are one such layer and redefine `--ui-font`/`--ui-font-size` as the chrome's, an alert's informative text the small face) unless the theme turns on Mac OS 8.5's "Smooth all fonts on screen" (Fonts tab, offered only while a package with `fontSmoothing: true` draws, Platinum; `typography.smoothFonts`/`smoothFontsSize`, `ClassicyDesktopChangeFontSmoothing`, `ClassicyFontSmoothing.ts`; off by default, threshold 12); a title too long is condensed a pixel an advance, then truncated (8.5, `classicyWindowTitleCondensed`). The proxy icon is 8.5's, drawn only for a window that represents an item (`icon`; control panels and Calculator pass none), its 16-pixel small image (Platinum registers 8.5's System file small icons for the disk, the Trash and the Extensions folder, the folder's from HIGOS8, the Applications folder's cut from 8.5's list view and the Control Strip Modules folder's derived once from its 32-pixel icon, so no proxy is a 32-pixel icon scaled), a volume's hidden while inactive (`iconVolume`). Inactive windows are 8.1's and 8.5's flat frame (#555555 border and shadow, no bevel, stripes or boxes, title #777777, scroll bars an empty #EEEEEE track between #555555 lines drawn as background layers under transparent borders, so no corner blends; contents undimmed; the base sheet draws no inactive look, the grip's and a framed window's gray each package's), laid on both captures by `windowChrome.css.test.ts`. The Finder's header strip is 8.5's (`platinum-window-header`). The menu bar is 8.5's, pixel for pixel (`_MenuBar.scss`, `windowChrome.css.test.ts`): twenty rows (the band, the control size and `menuBar.bandBorders` border widths, or the titles' line and four rows at a raised UI size, is the height windows keep clear of), the screen's rounded corners over its ends, the titles' boxes abutting from x 9, each pen `menuBar.titleInset` (6) into its box and the next `menuBar.titleGap` (13) after its advance (File 37-71, pen 43; Edit 72-108), the Apple menu's 12 × 15 apple at its own size, centered in a small icon's 16-pixel cell in the box 9-36 (any other image there, a notification's icon, scaled down into the cell, so no title moves), an open title's box its highlight over rows 0 to 18 (#6666CC, #333399, #000088), the Application menu's included, and its pull-down hanging from the bar's black row under the box's left column. A modal dialog box's title bar is `--window-title-bar-rows`, its face #DDDDDD (`--color-system-02`), its frame HIGOS8 Figure 3-2's (Figure 3-3's when fixed); a group box's title in a dialog is backed by the dialog's face; push buttons and the default ring are 8.1's rows; a focus ring is drawn for the keyboard's focus only (`:focus-visible`; programmatic focus passes `focusVisible` from the last input, `classicyProgrammaticFocusOptions`). A floating window (`windowType="utility"`) is 8.5's (`platinum-windoid`): a one-pixel bevel with face-colored far corners and no ring of face, a bar a control box tall, raised dots (the white pixel the registered `windowUtilityTexture` art laid as the cell's tile, the cell `--window-utility-dot-cell`, three border widths, the #777777 shade the theme's; whole dots only), the contents' groove #999999 and white, a row taller above and below the boxes with a title (`classicyWindowUtilityTitled` on the root, which `utilityTitle` adds); dragged or resized, every window draws the dotted outline alone. Details: `docs/AGENT-REFERENCE.md` §4.1, "Platinum's window chrome".

Platinum's sorted-column stripe (HIGOS8 Figs. 2-24 and 2-43, `--color-system-02`, `_Table.scss`) draws in the Finder's list view and a `ClassicyFileBrowser` in list display only; a generic `ClassicyTable` keeps one face.

A package's optional `iconDimming` (`ClassicyIconDimming.ts`; three surfaces: `hiddenApp`, a hidden application's icon in the Application menu, `disabledItem`, a tree row's that cannot be chosen, and `disabledControl`, a disabled bevel or toolbar button's image) declares how it dims an icon per pixel (`blend`, with an optional `depth: 16` to blend on QuickDraw's 16-bit components, `bits`, `palette`; `variants: { bw: { hiddenApp: null } }` for none under a variant; for `disabledControl` also an `emboss` of two theme colors, `ClassicyThemeColorTarget`s read from the active theme, DrawState's DSS_DISABLED, which only Windows 98 declares), and the core draws the result on a canvas as a `data:` URL, the `<img>` carrying `classicyIconDimmedImage` so the stylesheet's dimming (written as `:not(.classicyIconDimmedImage)`) stands down. That stylesheet rule is the fallback: no rule, the image not ready, or an icon a canvas cannot read: a cross-origin icon served without CORS fails to load for the canvas (icons load with `crossOrigin = "anonymous"`; one that loads but taints it is refused alike), a browser limit, logged once per source at `warn`, and a failed load is drawn again on the next request. System 7 declares 7.5.5's rule (halfway to white, 4 bits, the 8-bit system palette); Platinum declares Mac OS 8.5's at true color (halfway to white on 16-bit components, `depth: 16`: black to #7F7F7F; its fallback opacity 0.42 puts black there on the menu's #DDDDDD); neither declares a `disabledControl` one. `docs/AGENT-REFERENCE.md` §8, "Icon dimming".

#### App display overrides (`apps` on a package)

A package's optional `apps: Record<appId, { name?, icon?, description? }>` (`ClassicyAppIdentityOverride`, validated by `ClassicyAppIdentityOverrideSchema`) shows any app, bundled or host, by another name, icon or desktop-icon balloon copy; the package beats the `ClassicyApp` `name`/`icon` props for display, the props stay the internal identity, and Platinum declares none. Display only: ids, action types (`ClassicyApp${name}OpenFile`/`CloseFile` keep the internal name; bundled apps use literal types), routing, records (`loadApp` refreshes `apps[id].name/icon` from code, though a host `defaultState` seed wins for a first session; parade entries carry a `followsAppIcon` flag, never the override), persisted state (pinned by `ClassicyAppIdentityPersistence.test.tsx`) and analytics (the pageview app segment, paths, the About box's and desktop icons' `track` payloads) never take it; Quit stays "Quit" (under a taskbar the window menu bar titles the app's `${appId}_quit` item "Exit", `withClassicyExitItem`), but window titles reach GA verbatim and a window's `track` payload carries its `icon` prop. Read it with `useClassicyAppIdentity(appId, fallback)` / `useClassicyAppIdentityOverrides()` in components and `resolveClassicyAppIdentity(appId, fallback, packageId?)` / `classicyAppIdentityFrom` elsewhere (`src/Appearance/ClassicyAppIdentity.ts`): **store-free**, like `useClassicyAppearanceLayout.ts`, so reducers may import it; lookups use `Object.hasOwn`. Desktop icons resolve it only for `kind === "app_shortcut"` (drives share `Finder.app`); an app shortcut's balloon is the stored `desktopIconBalloonHelp`, else the package's `description`, else the manifest's, else the kind's stock copy, titled with the name shown. Menu helpers (`appSwitcherAppsFrom`, `withClassicyAppIdentityMenuItems`, `withClassicyAppIdentityAboutItem`) live in `ClassicyAppSwitcherUtils.ts`; stored About titles keep `About ${internal name}`, and the window menu bar retitles only the `${appId}_about` item titled that way, except under a taskbar (`layout.taskbar`), where it moves the app's About (found as the screen bar finds it) to the end of the Help menu it ends with, always titled "About <display name>" (access key A). Under a taskbar the window bar also shapes the app's menus as Windows' (`withClassicyWindowsFileMenu`, shell addendum B1): no Special menu (id ending `_special` or titled "Special"; its items are in the Start menu), File ending with a divider and Exit (the Quit item, id ending `_quit` or titled "Quit", retitled and moved), or Close for a File with no Quit (its Close Window retitled). Its Help (access key H) has no Show/Hide Balloons toggle (`classicyWindowSystemHelpItems`), and the headless screen bar then claims no ⌥H either; Start ▸ Settings keeps the toggle. A title the keyboard tracks (ALT, F10) is drawn sunken with its text a pixel down and right (ReactOS's `MENU_DrawMenuItem`), and an inactive window's available titles are GrayText, unembossed (Windows 98 SE measured). Help is one menu in every package (`ClassicyHelpMenu.internal.ts`): the screen bar merges a focused app's own top-level Help menus into its `help-menu`, after the system's and the registered (`useClassicyHelpMenu`) items, dropping an app item that repeats the balloon toggle, and chords keep their scopes (the app's raw `appMenu`; the Apple menu, system Help and registered items). A Control Strip module with an `appId` takes the app's display name only when it is overridden (`classicyControlStripModuleLabel`). The derived Applications, Extensions and Control Strip Modules folders key entries by **display name** (`classicyDerivedAppEntryNames`, `ClassicyDerivedAppEntrySource`): static entries are never overwritten (only an untouched `_placeholder` gives way), and an app that cannot take its name falls back to its own name, then `"<own name> (<id>)"`, numbered `"… 2"`, warning once; `_derived` entries are stripped from every snapshot and the localStorage write, so a switch never changes persisted bytes; a display name holding `fs.separator` is never a key, in Control Strip Modules too. Display names are 1–64 chars with no surrounding spaces, leading `_`, `:`, control, bidi or invisible characters, checked by code point (tags, Hangul fillers and variation selectors refused, VS16 after an emoji allowed); registration stores a frozen copy of the validated `apps`. Every asset `url()` an emitter writes, in src or a workspace package's source, is quoted, `url("…")`, as `isClassicyAssetSource` assumes (`ClassicyQuotedUrl.repo.test.ts`). The Storybook-only `renamed` package (`storybook/.storybook/RenamedPackage.ts`, `RenamedByPackage` story) is the proof. Details: `docs/AGENT-REFERENCE.md` §8, "App display overrides".

A package's optional `desktopIcons: { trash?: { name?, description? }, startupDisk?: { name?, icon?, description? } }` (`ClassicyDesktopIconOverrides`, `ClassicyDesktopIconOverridesSchema`, the same display-name rules, stored as a frozen copy) shows the desktop's own icons otherwise, display only, as `apps` does (Windows 98's Recycle Bin and My Computer): `ClassicyDesktopIcon` applies it to a `kind: "trash"` icon and to a `drive` icon with its `startupDisk` prop, which `ClassicyDesktop` sets on the first drive's icon (`classicyStartupDisk`, read through the file-system accessor only while the active package declares `startupDisk`); the label, image, alt text, mask, balloon copy (in place of the kind's stock copy) and type-select follow it, a `label` still wins, and records, paths, analytics and persisted state keep their own names. Absent, as under Platinum and System 7, nothing changes. Read it with `useClassicyDesktopIconIdentity(icon, fallback)` / `resolveClassicyDesktopIconIdentity` (`ClassicyAppIdentity.ts`, store-free). While the active package declares `startupDisk` (`classicyFinderShowsMyComputer`, `Finder/FinderShellFolders.ts`), opening that icon (double-click, Enter, the desktop's File ▸ Open: `classicyIsMyComputerIcon`) dispatches `ClassicyAppFinderOpenShellFolder { folder: "myComputer" }`, and its menu is My Computer's (`classicyMyComputerContextMenu`: Open, then Properties, which opens About This Computer). Finder draws My Computer and Control Panel as windows that stand for no path (`FinderShellFolderWindow.tsx`, ids `finder_my_computer`/`finder_control_panel`, `FinderShellFolderIds.ts`): My Computer lists the root drives (each opens its own window) and Control Panel; Control Panel lists Start ▸ Settings ▸ Control Panel's entries (`classicyControlPanelMenuItems`). Finder's `shellFolders` is session state: `sanitizeStateForPersistence` drops it and the windows' records, and the reducer ignores the open action without the override. Details: `docs/AGENT-REFERENCE.md` §8, "Desktop icon overrides".

### Vocabulary and cascade

- **State classes** are bare and sit beside the root: `.classicyButton.pressed`, `.classicyWindow.active`, never `classicyButtonPressed` and never `data-state` (none is emitted). The 16 states (`active inactive disabled selected pressed focused hover collapsed open dragging error default checked mixed expanded fits`) are generated from `src/Appearance/vocabulary/ClassicyVocabulary.json` by `node bin/generate-vocabulary.ts` (run by `generate-barrels`; CI runs `--check` for freshness) into `ClassicyVocabulary.ts` (`CLASSICY_STATE`, `classicyStateClasses`, `CLASSICY_COMPONENT`, `CLASSICY_PART_ATTRIBUTE`) and `_vocabulary.scss` (`$classicy-states`, `classicy-state()`, which errors at compile time on an unknown name). Emit states with `classicyStateClasses({ … })`; write single-state base rules as `:where(.root).state` so they keep the root rule's specificity. The generator rejects a state that collides with a root or part class; a coverage test (`ClassicyVocabulary.test.ts`) requires every `classicy[A-Z]…` token in the string/template literals and object-literal keys of src `.ts`/`.tsx` and each workspace package's `packages/appearance/<id>/src` (savers, tests and stories excepted) to be a declared root, part or extra class — non-class tokens go in its `NOT_CLASSES` allowlist with a reason, and a class built as `` `classicyX${…}` `` needs a `TEMPLATE_FAMILIES` entry, whose suffixes the test reads from the type union (or SCSS palette) the template interpolates, each declared.
- **Part attributes**: `data-classicy-control` (`close|zoom|collapse`, window control boxes), `data-classicy-role` (`default|cancel|other`, alert buttons), `data-classicy-part` (`apple|app|help|switcher|switcher-grip|extensions|clock`, menu-bar clusters, `switcher-grip` the Application menu title's grip; `window-menu-bar`, the root of a window's own menu bar; `modifier-control|option|shift|command`, `ClassicyKbd`'s modifier glyph spans; `access-key`, an access key's character in a menu title, item, control label, push button or tab (only under a package's `layout.menu.accessKeys`); `scrollbar`, `scroll-arrow-start|end`, `scroll-track`, `scroll-thumb`, `scroll-corner`, `scroll-drag-outline`, `scroll-accessory-start|end`, `ClassicyScrollArea`'s parts; `list-check`, a `ClassicyListBox` check list's check box (`checkboxes`), hidden by the base sheet, drawn by Windows 98; `taskbar-start`, `taskbar-quick-launch`, `taskbar-tasks-gripper`, `taskbar-pager`, `taskbar-tasks`, `taskbar-tray`, `taskbar-sizer` and `start-menu-banner`, the Windows shell's taskbar and Start menu parts; `selection-marquee`, the selection rectangle; `zoom-rect`, each zoom rectangle; `drag-outline`, `grow-outline`, `grow-outline-content`, `grow-outline-grow-box`, a window's drag outline and grow image), `data-classicy-selection` (`all|tail`, on a `ClassicyInput`'s `<input>` while it is `selected`: the selection runs to the end of the text from its first character, or from a later one).
- **Passthrough**: every exported component with a DOM root merges `className` (appended after root and state classes) and `style` (spread after its own) onto its outermost element, so consumer `style` keys win over the component's own, component custom properties included — except window geometry and `zIndex`, which the window and icon states own (`ClassicyWindow` keeps its geometry and drops `zIndex`; `ClassicyIcon`/`ClassicyDesktopIcon` drop `zIndex`, and a `left`/`top` there overrides the drag position). Components with no root of their own (`ClassicyApp` and the bundled apps on it, the providers, controllers, and fragment renderers such as `QuickTimeSeekBar`) take neither — the full list is in `docs/AGENT-REFERENCE.md` §4.0.1; `ClassicyPassthrough.test.tsx` and `ClassicyPassthrough.more.test.tsx` hold one row per component that does.
- **Cascade**: component CSS compiles into `@layer classicy.base` (see the Cascade layers note under Build Notes for the plugin and host rules); there is no `!important` in src SCSS or a workspace package's (test-enforced by `ClassicyCascade.repo.test.ts`), so a state rule must follow the base rule it overrides. Public contract: `docs/AGENT-REFERENCE.md` §4.0.1.

## Build Notes

- Uses **mise** for tool version management (`mise.toml`) — Node 24, ffmpeg 8.0.1
- ffmpeg is **built from source** on macOS and Linux (prebuilt binaries were inconsistent and missing codecs). `mise install` runs `bin/ffmpeg-deps.sh` via a `preinstall` hook, which installs the required development libraries with `brew` or `apt-get` — on Linux that means an **automatic `sudo` prompt** the first time. The script is a fast no-op once the libraries are present. Run `bin/ffmpeg-deps.sh --check` to see what's missing without installing. Its package lists must stay in sync with `ASDF_FFMPEG_ENABLE` in `mise.toml`; it must stay executable (mise runs hooks via `sh`, so the `#!/bin/bash` shebang is what provides bash semantics). Non-apt Linux distros are reported, not automated. CI deliberately still uses the distro `ffmpeg` package.
- `pnpm build:source` runs `generate-barrels` first — barrelsby auto-generates all `index.ts` barrel files. Don't manually edit barrel files.
- `package.json` `sideEffects` lists `src/SystemFolder/ClassicyBundledApps.internal.ts` and every module it imports, so Storybook's production preview keeps their `registerApp` calls; `storybook/.storybook/PreviewAppManifests.test.ts` fails when a new bundled app's module is not listed.
- Audio sprites generated via audiosprite from the `packages/appearance/platinum/src/assets/sounds/` directories (`bin/make_audio_sprites.sh`'s default; the core ships no sprites), then, in a second run of the same script, from System 7's WAV sources in `packages/appearance/system7/src/assets/sounds/system7/sprites/`, and in a third from Windows 98's (`packages/appearance/windows98/src/assets/sounds/windows98/sprites/`, the Windows 98 SE CD's own WAVs, one per sprite id, a sound two ids play copied under each). Each pack is encoded as ogg and m4a only (the script's default format list, and System 7's and Windows 98's `ogg,m4a` in `build:audio`): Howler plays the first file in `src` the browser can, ogg in Chrome, Edge and Firefox, m4a in Safari, so the mp3 and ac3 that 3.5 also shipped were never reached and went in plan 0019-fb7 (`platinum.ts`/`system7.ts` import exactly the two, and pin the JSON's `src` to them). audiosprite is a pinned devDependency run from `node_modules/.bin` (never `npx`, no network at build time). Rebuilding unchanged sources leaves the sprites byte-identical: an `ffmpeg` shim adds `-fflags +bitexact -map_metadata -1` to audiosprite's encode call (ffmpeg otherwise writes a random Ogg stream serial), and `<name>.sprites.sha256` (a hash of the pack's source files in `sprites/` (Platinum's mp3s, System 7's and Windows 98's WAVs), the script, the audiosprite version and the encode formats and loops, not ffmpeg's) makes `build:audio` skip an up-to-date pack, so a distro ffmpeg and mise's never rewrite each other's committed bytes; `CLASSICY_AUDIO_FORCE=1` encodes anyway. The script exports `LC_ALL=C`, because the stamp hashes the sources in glob order and a glob lists them in the locale's collation order (en_US.UTF-8 put `ClassicyTabClickDown.mp3` before `ClassicyTabClick.mp3`), so a stamp is the same on every machine. `CLASSICY_AUDIO_RESTAMP=1` encodes nothing: it rewrites the stamp of each pack whose outputs all exist from the current inputs, for a change that leaves the sprites as they are but changes the hash (the script, the format list); a pack missing an output is named and left alone, and the run fails. It wins over `CLASSICY_AUDIO_FORCE`.
- Library outputs to `dist/` as `classicy.es.js` and the UMD bundle under two names, byte for byte the same file (4.0.0): `classicy.umd.cjs` for Node's `require()` (`main`, the exports map's `require` under `node`) and `classicy.umd.js` for `<script>` tags and CDNs (`unpkg`, `jsdelivr`; jsDelivr serves a `.cjs` file as `application/node` with `nosniff`, which a `<script>` tag refuses); each Appearance Package ships `<name>.umd.cjs` and `<name>.umd.js` the same way. There is no CommonJS loader
- **Server rendering** (story 0223-a0y): every package's bundles load in Node with no DOM, on Node 20.19 and 22.12 through 26 (`import` from 20.18 too). The exports map's `"."` is `{ import: { types: <d.ts>, default: <es.js> }, require: { types: <d.cts>, node: <name>.umd.cjs, default: null } }` (null: a browser bundle that `require()`s fails at its build, in esbuild and webpack, instead of bundling the UMD bundle as an ES module that throws when it runs): in these `"type": "module"` packages Node reads a `.js` file as an ES module, so `classicyUmdCommonJsPlugin(umdFile, packageName)` (`bin/classicyUmdCommonJs.ts`) copies the written UMD bundle, byte for byte, to its `.cjs` name (`writeBundle`), which Node runs as CommonJS (stack traces name it with its own lines and columns; both names share the `.umd.js.map`), and gives the bundle, as a Rollup banner, its Node guard (`classicyUmdNodeGuard`, an IIFE expression statement): run as CommonJS under Node that cannot `require()` an ES module (no `process.getBuiltinModule`, or `process.features.require_module` not true while `module` is Node's own, never in Jest's sandbox, whose transform loads `react-player`; never in a browser), it throws a message naming the package and the floor before the UMD wrapper requires anything, so `require()` needs Node 20.19, 22.12 or later (`CLASSICY_UMD_NODE_FLOOR`; nodejs/node#55085), since the core requires the ES-only `react-player` (22.12.x and 23 before 23.5 print Node's own `ExperimentalWarning` for it, 22.12 only from a path outside `node_modules`, so the gate warns there); CDN script tags use the `.umd.js`, and browser bundles `import`. `classicyUmdNodeUrlPlugin` (`bin/classicyUmdNodeUrl.ts`) rewrites Rollup's `require("url")` (import.meta.url and asset URLs in UMD output) into a same-length call of a function it declares inside the UMD factory, before its closing `}));` (`process.getBuiltinModule("node:url")`, Node 20.16/22.3+), so no UMD bundle requires a Node built-in (the packages' invariant 1 allows only the core and React) or declares anything at its top level (no global on a `<script>` page; `findClassicyUmdTopLevelDeclarations`, core invariant 19 and the packages' 11). dts's `afterBuild` writes each `.d.ts` again as a `.d.cts` twin, relative specifiers `.cjs` (`classicyCommonJsDeclarationsWriter`, `bin/classicyCommonJsDeclarations.ts`; core invariant 8 and the packages' 7 check every twin), the `require` types for CommonJS TypeScript hosts. `classicyNodeEntryPlugin` (`bin/classicyNodeEntry.ts`) resolves `decode-named-character-reference` (through `@mdxeditor/editor` → micromark) to its Node entry, not its `browser` one, which ran `document.createElement` at load (Storybook's `viteFinal` registers it too, so its static build decodes as hosts do; its dev server's esbuild pre-bundle is out of the plugin's reach; `ClassicyRichTextEditor.entities.test.tsx` and the `NamedCharacterReferences` story check the decoding). On the server (and while the client hydrates) `ClassicyDesktop` renders an empty `classicyDesktop` shell with the host's `className`/`style` (`useClassicyClientRender`, `Desktop/useClassicyClientRender.internal.ts`, a `useSyncExternalStore` whose server snapshot is `false`), and the desktop draws right after hydration; a `createRoot` render draws it at once; lone components render in full (`ClassicyLoneComponents.ssr.test.tsx`). Without a `window` the provider builds no analytics instance (its queue `setInterval` is never cleared), `seedClassicySoundState` no Howl, and the store's persistence subscriber schedules no write: guard on `typeof window`, never `typeof localStorage`, which from Node 25 reads Node's own accessor (it throws on 25.2, returns an object without `setItem` on 25.5, warns on 26). Core invariant 19 and the packages' invariant 11 import each ES bundle and `require()` each `.umd.cjs` in child Nodes (`bin/classicyNodeImport.ts`, `classicyNodeImportChild.mjs`, plain JS so Node 22 strips no types and warns), once with `window`, `document`, `navigator`, `localStorage` and the rest deleted and once with Node's own globals but `localStorage`/`sessionStorage` accessors that fail on any read, failing on a throw, a throwing load-time task, a process warning or any console output within 750 ms (`CLASSICY_NODE_IMPORT_SETTLE_MS`, which the packages' fixture tests set to 0, beside `bin/classicyNodeImportFixture.ts`'s stand-in modules), and check that the `.umd.cjs` is the `.umd.js` byte for byte and the bundle's first statement is its own package's Node guard (`findClassicyUmdCommonJsProblems`), that `main`, `unpkg`, `jsdelivr` and the `require` entry name the right name (`findClassicyUmdManifestProblems`), and that the UMD bundle requires no Node built-in. `verify:host-types` type-checks a CommonJS host too (`host.cts`: `node16-cjs`, `node16-cjs-lib-check`, `nodenext-cjs`) and runs the packed packages in Node (`CLASSICY_HOST_RUNTIME`: by `import`, by `require()`, and both in one process, which gets two libraries), after checking that npm's (`npm pack --dry-run`) and pnpm's tarballs carry both UMD names, one file byte for byte, which the packed manifests name. `ClassicyDesktop.ssr.test.tsx` (node environment, a throwing `localStorage` accessor included) and `ClassicyDesktop.hydration.test.tsx` hold the render side. The core's ES entry starts with `"use client";` (story 0224-siu; `classicyUseClientPlugin`, `bin/classicyUseClient.ts`, a Rollup banner, which keeps the source map right; core invariant 20), so a Next.js App Router server component imports and renders Classicy's components with no wrapper; the UMD bundle and the lazy chunks carry none, and neither do the Appearance Packages (the packages' invariant 12, `findClassicyNoUseClientProblems`): a package registers itself when it runs, so a host imports it from a client module, and a server component's import of it fails the host's build, where a marked package would build and never run in the browser (Next.js 16.4.6, Turbopack and webpack). `classicyBundleSpecifiers` skips a leading directive prologue and comments before reading a bundle's static imports, and core invariant 1 fails when the scan reads no `react` import from `classicy.es.js` (static) or `classicy.umd.js` (`require`), so a head it cannot parse never passes unread. Bare Rollup hosts see one `MODULE_LEVEL_DIRECTIVE` warning for the directive (documented, with its `onwarn` filter); Vite, esbuild and webpack print none. Contract: `docs/AGENT-REFERENCE.md` §1, "Which format to use", "Server rendering" and "Next.js (App Router)".
- **One build and one dist check per package**: `build:source` builds the core (`vite.config.ts`, entry `src/index.ts`) and runs its `verify:dist` (`bin/check-dist-imports.mjs`), then runs `pnpm --filter @classicy/appearance-platinum build`: Platinum's own `vite build` (`packages/appearance/platinum/vite.config.ts`; ES and UMD bundles with `@classicy/classicy` and React external, `dist/types` from `vite-plugin-dts` over `tsconfig.build.json`, which resolves `@classicy/classicy` through the workspace link to the core's built declarations, so the core builds first) and its `verify:dist` (`packages/appearance/platinum/bin/verify-dist.mjs`). The core's check requires that its dist holds no workspace package's file, as a file or inlined (invariant 5: whole-file base64 match, `findClassicyCorePackageFiles` in `bin/classicyDistAssets.ts`, which now also covers the saver images under `src/screenSavers`), that no bundle carries a `@layer classicy.package` block (invariant 7), and that no `classicySaver*` keyframe or class is in the core's dist (invariant 14, `findClassicySaverMarkers`); its old invariant 12 moved to Platinum. It also holds the plan 0019-fb7 gates: `dist/types` has no `.d.ts.map` (part of invariant 8, below), every map keeps Classicy's own text only (invariant 16, below), the pdf.js worker ships deflated (invariant 17, below), and `classicy.es.js` and `classicy.umd.js` each embed `assets/img/ui/earth.webp` (the About box's Earth picture, icon key `classicy.bg`, the core's only WebP, lossless with the ICC profile its PNG's gAMA and cHRM stood for) as exactly one `data:image/webp` URI, byte for byte the file, so `VitePluginImageTools` never re-encoded it (invariant 18). Platinum's check holds the rest: the bundles import the core rather than carry it (React is external too; zod is carried on purpose, as the core carries it, and stays in `dependencies` for the declarations), `dist/assets` holds exactly its fonts, art (SVG and WebP), cursors (PNG), wallpapers (WebP), screen saver art (`src/screenSavers/*/*.webp`) and two sprites (ogg and m4a), each byte-identical to its source (a PNG or JPG art or wallpaper fails unless `PLATINUM_ORIGINAL_FORMAT_EXCEPTIONS` names it: only `art/alias.png`, whose translucent pixels Chromium draws one level darker from a WebP), nothing but the halftone mask is inlined (System 7's check allows its seven masks, below), every `new URL("assets/…")` names a file and every file is referenced, the package block and its byte-identical `classicy-platinum.css`, the charset rule, the font stylesheet, production JSX (invariant 8: the savers are its first JSX, so its build sets `NODE_ENV=production` like the core's), and `dist/types/index.d.ts` with no test, build-script or JSON declaration and every relative specifier carrying its `.js` (the package is `"type": "module"`, so a `node16`/`nodenext` host resolves no other; dts's `beforeWriteFile` adds them with `bin/classicyDeclarationSpecifiers.ts`) and no `.d.ts.map` (invariant 7), and maps that keep Classicy's own text only (invariant 10, the core's 16). `PlatinumOneRegistry.test.ts` builds Platinum with `--mode bundle-test`, which skips the declarations. System 7 then builds the same way (`pnpm --filter @classicy/appearance-system7 build`, `packages/appearance/system7/vite.config.ts`), and its `bin/verify-dist.mjs` holds Platinum's invariants for its own files (the saver art under Platinum's `src/screenSavers/` included; its art, icons and wallpapers WebP, its cursors PNG, with no format exception), except that nothing but its seven masks may be inlined: the dither checker (`art/dither-checker.svg`), the title bar's stripes and the windoid's drag-bar dots in both variants (`art/{color,bw}/window-stripes.webp` and `window-utility-texture.webp`), and the 1-bit open Apple and Help titles' inversion masks (`art/bw/apple-menu.webp`, `art/bw/help-button.webp`), the six WebPs typed `image/webp`, each byte for byte its file; and that `dist/types` may declare or reference nothing of Platinum's. Windows 98 builds last (`pnpm --filter @classicy/appearance-windows98 build`, `packages/appearance/windows98/vite.config.ts`, its `bin/verify-dist.mjs`): its `dist/assets` holds exactly its fonts (`src/assets/fonts/*.woff2`; the faces' readme and license files ship in the tarball beside them, `files`, never in `dist`), its package icon (`windows98.svg`), its art and icons (WebP, `src/assets/art` and `src/assets/icons`), its cursors (PNG, `src/assets/cursors`), its wallpapers and pattern tiles (WebP, `src/assets/wallpapers`), its savers' art (`src/screenSavers/*/*.webp`: 3D Pipes' texture) and its two sprites (ogg and m4a), each byte for byte its file, nothing inlined, zod carried as Platinum carries it (in `dependencies`), the font stylesheet (`classicy-windows98.fonts.css`, the runtime's rules for `WINDOWS98_FONT_FACES`, `windows98Fonts.internal.ts`) beside `classicy-windows98.css`, the bundles and `dist/types`, and its declarations reference nothing of Platinum's or System 7's.
- **Styles ship inside the JS** (#303): `injectCssPlugin` (`vite.config.ts`) appends `bin/classicyStyleInjector.ts`'s code to both of the core's entry bundles, which inserts `classicy.css` as `<style id="classicy-styles">` at the top of `<head>` on first import (once; skipped without a `document`). `dist/classicy.css` is still emitted for strict-CSP hosts. A package's look and fonts are not part of it: each package's `?inline` stylesheet ships as a string in that package's bundles, injected at runtime by the package registry, and Platinum's fonts are `.woff2` files under `packages/appearance/platinum/src/assets/fonts/`, registered by `registerClassicyFonts` as `<style id="classicy-fonts-platinum">` pointing at Platinum's emitted `dist/assets/*.woff2`. A strict CSP blocks both elements, so the package's build emits them as files too, with `classicyPackageStylesheetsPlugin` (`bin/classicyPackageStylesheets.ts`): `dist/classicy-<name>.css` from the stylesheet module's final code (Platinum: `classicy-platinum.css`, starting with the layer order) and `dist/classicy-<id>.fonts.css`, the same `@font-face` rules, unlayered, from the same face list (`platinumFonts.internal.ts`) and rule writer (`ClassicyFontFaceCss.internal.ts`) the runtime uses (`bin/classicyFontStylesheet.ts`), each `url()` the font's emitted file relative to dist. Strict-CSP hosts link `@classicy/classicy/dist/classicy.css`, then `@classicy/appearance-platinum/classicy-platinum.css` and `@classicy/appearance-platinum/classicy-platinum.fonts.css` (both packages' `exports`), in that order; System 7 ships `classicy-system7.css` and `classicy-system7.fonts.css` the same way, and Windows 98 `classicy-windows98.css` and `classicy-windows98.fonts.css`. The dotted name keeps the fonts file out of the `classicy-<name>.css` namespace, which belongs to package stylesheets. 4.0 removed the `@classicy/classicy/fonts` no-op entry (`dist/fonts.js`, `fonts.d.ts`, its export and `sideEffects` entry; `verify:dist` invariant 4 keeps them gone); the 2.x `@classicy/classicy/appearance/platinum` shim and `./appearance/platinum/scss/*` export are gone (Platinum's package exports `.` and `./scss/*`). Every `dist/*.css` of each package must be ASCII only or open with `@charset "UTF-8";` (core invariant 9, Platinum's and System 7's invariant 5, `bin/classicyDistCharset.ts`; a linked stylesheet served without an HTTP charset otherwise takes a non-UTF-8 page's encoding); every package's Vite config keeps them ASCII with `esbuild.charset: "ascii"`, so package glyph `content` is written as escapes.
- **Cascade layers**: `classicyCssLayerPlugin` (`bin/`, registered in `vite.config.ts`, Storybook's `viteFinal` and the example's live-source dev server) wraps every compiled `<repo>/src/**/*.scss`, `?inline` included, in `@layer classicy.base { … }` (one block per file; on the dev server each is also preceded by `CLASSICY_LAYER_ORDER`, `@layer classicy.base, classicy.package, classicy.user;`), except a stylesheet that already is exactly one block of another declared layer: an Appearance Package's `?inline` sheet, one `@layer classicy.package { … }` block, which wrapped would sink to `classicy.base.classicy.package`, under every base rule; its `transformIndexHtml` prepends `<style id="classicy-layer-order">` to every HTML page Vite serves or builds (Storybook's iframe, the example dev server), and the injected stylesheet and `dist/classicy.css` (`prependLayerOrder`, after Vite's hoisted `@charset`) start with the statement. Because it comes first in `<head>`, unlayered host CSS **and every host layer** (Tailwind v4 preflight in `@layer base`, say) beat all of `classicy.*`, `classicy.user` included; hosts override in `classicy.user` or unlayered, and keep resets beneath Classicy in the reserved sublayer `classicy.base.host`, which Classicy never declares. For Tailwind v4 that means **replacing** `@import "tailwindcss";` with its granular form, `@layer theme, base, components, utilities;` plus `theme.css layer(theme)`, `preflight.css layer(classicy.base.host)` and `utilities.css layer(utilities)` (an extra preflight import beside the shorthand still loads a copy into `base`). Contract in `docs/AGENT-REFERENCE.md` §1. New Classicy styles must be `.scss` under `src/` (a plain `.css` would sit unlayered and beat them all), and a component SCSS must never contain a CSS `@import`: it is invalid inside the layer block. `verify:dist` fails if either artifact loses the order statement, holds anything but `@layer classicy.base` blocks after it (invariant 10, `bin/classicyBaseCss.ts`), or if a plain `.css` file under `src/` or a package's `packages/appearance/<id>/src/` holds a rule (invariant 11; the empty `src/index.css` passes). The runtime `@font-face` `<style>` that `registerClassicyFonts` writes stays unlayered (layers do not affect `@font-face`).
- **Package assets emit as files**: lib mode inlines every asset regardless of `assetsInlineLimit`, so `noInlineAppearanceAssetsPlugin` (`bin/classicyNoInlineAssets.ts`, used by every library build with its default rule) appends the per-import `?no-inline` opt-out to every asset import that resolves under `src/Appearance/` or `packages/appearance/`, and `assetFileNames` puts those files in `dist/assets/`. Platinum's sound sprites, wallpapers, and the art and cursors that left the core's icon tree live in `packages/appearance/platinum/src/assets/` (the core's `assets/` keeps only what the core reads, and its orphans); Platinum's build emits them, its art and its fonts as files in its own `dist/assets/`, and the core's build reaches none of them (its dist has no `assets/` folder). The one deliberate exception is the `halftone` art, imported `?inline` (`art/platinumArt.ts`, ruling E17): it is Platinum's only mask, and a `data:` mask needs no CORS fetch; `halftone.svg` is still emitted with the rest of the art. System 7's exceptions are likewise its masks, the seven above, imported `?inline` (`assets/system7Assets.ts`).
- **Breaking change for Vite consumers**: because package assets are files referenced by `new URL("assets/…", import.meta.url)`, a consumer's Vite dev server must not pre-bundle any of the packages (the pre-bundle in `node_modules/.vite/deps/` rewrites those URLs, so fonts, art, wallpapers and sprites return the SPA fallback). Consumers set `optimizeDeps: { exclude: ["@classicy/classicy", "@classicy/appearance-platinum"] }` (plus `@classicy/appearance-system7` and `@classicy/appearance-windows98` when they load them), as `example/vite.config.ts` does (`ClassicyPackageExports.test.ts`); any CommonJS dependency classicy pulls in may then need to go in `optimizeDeps.include`. Bundlers that handle `new URL(…, import.meta.url)` (a Vite production build, webpack 5, Rollup with a URL plugin) need no setting; with any other (plain esbuild, Rollup without such a plugin) the consumer copies each package's `dist/assets/` (Platinum's, and System 7's and Windows 98's when loaded) next to the bundle, and the core's `dist/sample.mp4` too (the Movie Player's sample movie, imported `?no-inline` by `MoviePlayer.tsx` and referenced as `new URL("sample.mp4", import.meta.url)`, the one asset the core emits as a file). The pdf.js worker asks nothing of a host (it is embedded, below). Documented in `docs/AGENT-REFERENCE.md` §1, `docs/HOSTING.md` and the README's Vite snippet, alongside `@classicy/classicy/fonts` (a no-op in 3.x, removed in 4.0) and 2.x's `dist/fonts.css` being removed. Package assets also ship exactly as authored: no package's build has an image plugin, and each `verify:dist` fails on any file in its `dist/assets/` that differs from its source or has none (an optimizer's re-encoded copy); the core's `VitePluginImageTools` takes `excludes: CLASSICY_IMAGE_TOOLS_EXCLUDES` (`bin/classicyImageTools.ts`: `src/Appearance/` and `packages/appearance/`).
- **Raster art is WebP** (plan 0019-fb7 Part 5): Platinum's art and wallpapers, System 7's art, icons and wallpapers, Windows 98's art, icons and wallpapers, and the core's `assets/img/ui/earth.webp` are WebP, lossless with `exact` (the color under fully transparent pixels kept), written by `bin/classicyWebp.ts`: libwebp compiled to WebAssembly (`@jsquash/webp`, pinned exactly at `1.5.0`; sources decoded with `pngjs` and `jpeg-js`, all root devDependencies), so a source gives the same bytes on any machine. A PNG with gAMA and cHRM and no sRGB chunk, which browsers color-manage (Platinum's `art/sad-mac.png`, `earth.png`), got the ICC profile those chunks stand for (`classicyIccFromPngChunks`, muxed as VP8X plus ICCP). Only the photos (`CLASSICY_WEBP_PHOTOS`) may go lossy, at 45 dB PSNR or more over white and over black and only when smaller than lossless: Platinum's `default.jpg` did (`default_photo.webp`, quality 90), `earth` did not. Cursors stay PNG (the format every browser takes for a CSS `cursor`), and so does Platinum's `art/alias.png` (`CLASSICY_WEBP_KEEP_ORIGINAL`: Chromium draws its translucent pixels one level darker from a WebP). `bin/convert-images-to-webp.ts` did the one-time conversion; `bin/check-webp-in-browsers.ts --browser chromium|firefox` compares each WebP with its original as that browser draws them, each browser its own reference (Firefox launched with color management mode 2; a control exits 2 when management is off); System 7's exporters (`bin/export-assets.mjs`, `bin/export-pixel-art.mjs`) write WebP through `bin/classicyWebp.ts`, cursors as PNG. Nothing under `src/` imports these tools.
- **Source maps keep Classicy's own text** (plan 0019-fb7 Part 1): `classicySourceMapTextPlugin` (`bin/classicySourceMapText.ts`), the last plugin in the three library builds' configs (not Storybook's or the example's), sets `sourcesContent` to `null` for every third-party source (a path through `node_modules/`, the deflated pdf.js worker's module included) and every embedded asset (by extension, `CLASSICY_MAP_ASSET_EXTENSIONS`, or a module whose text starts `export default "data:`; a query alone makes nothing an asset, so a package's `.scss?inline` keeps its text) and lists each vendor source in `x_google_ignoreList`. `sources`, `names` and `mappings` stay, so stack traces and DevTools still name the vendor file and line, and every `src/` source (the core's, a package's, Platinum's savers as System 7 bundles them) keeps its text. The gate (`findClassicySourceMapTextProblems`, core invariant 16, the packages' invariant 10) classifies with the same rules, so a `src/` module that is an asset only by its text fails it loudly: add its extension to the list.
- **No declaration maps** (plan 0019-fb7 Part 4): each library build's `dts()` call passes `compilerOptions: { declarationMap: false }`; the root `tsconfig.json` keeps `declarationMap: true` for the editor. A `.d.ts.map` pointed at `.ts` files no tarball holds except the core's `src/Appearance`, so a host loses only Go to Source Definition into those. Core invariant 8 and the packages' invariant 7 fail on any `.d.ts.map` in `dist/types`.
- **The pdf.js worker ships deflated** (plan 0019-fb7 Part 2): the PDF viewer lazily loads pdfjs-dist's **legacy** build (`pdfjs-dist/legacy/build/pdf.mjs`, `PDFViewerDocument.tsx`; the modern build calls `Map.prototype.getOrInsertComputed` natively, which the oldest supported browsers (Chrome 120, Safari 16.2, Firefox 113) lack, so every release from 0.71.6 through 3.5.0, every 3.x release among them, all bundling pdfjs-dist 6.2.108's modern build, drew "Couldn't render this page." for every page there (0.70.3 to 0.71.5 bundled 6.1.200, whose modern build calls it natively too; before 0.70.3 the host supplied pdf.js); the types still come from `pdfjs-dist`) beside `ClassicyPdfWorkerSource.internal.ts`, which imports the legacy worker (`legacy/build/pdf.worker.min.mjs`) as `?classicy-deflate` (`classicyDeflateAssetPlugin`, `bin/classicyDeflateAsset.ts`: the default export is `CLASSICY_DEFLATE_MARK` then the base64 of the file raw-deflated at level 9) and, when the first PDF opens, rebuilds the same `data:text/javascript;base64,` URI the old `?url` import inlined, with fflate's `inflateSync`, as `GlobalWorkerOptions.workerSrc`. pdf.js then takes its old path (a `blob:` module worker importing the `data:` URI, its main-thread fallback included) and fetches nothing, so PDFs still open on `file:`, CDN and custom-scheme hosts, and a CSP that admitted the viewer still does. In the ES build pdf.js and the worker source are two lazy chunks (`pdf-*.js`, `ClassicyPdfWorkerSource.internal-*.js`), so a host that never opens a PDF loads neither; the UMD bundle carries both inline. Neither chunk imports the entry: the worker source imports only fflate and the deflated worker and returns `{ ok, src }` or `{ ok: false, problem, error? }`, keeping only a rebuilt URI, and `PDFViewerDocument` logs (a chunk importing `classicyLog` would name the entry as `./classicy.es.js`, so a host serving it under another URL would load a second library, or none). The viewer logs each document-load, page-load and page-render failure through `classicyLog` (`PDFViewer`, the error as a detail), never a canceled render. pdf.js's legacy build installs core-js polyfills on the page's built-in prototypes (`Map`, `Set`, `WeakMap`, `Iterator`, `Uint8Array.prototype.toBase64` and others) where a method is missing or nonconforming, when the first PDF opens, in both builds: the UMD bundle carries pdf.js inline but deferred (`classicyDeferredModulePlugin`, `bin/classicyDeferredModule.ts`, moves its body into a `__classicyDeferred()` export that `classicyDeferredExports`, `PDFViewer/ClassicyDeferredExports.internal.ts`, calls on the first document; the plugin refuses a pdf.js whose shape it cannot wrap), since its top level (`new DOMMatrix()`) throws without a DOM. A failed chunk load is not kept (the next document imports again). The plugin is registered wherever `src/` compiles: the core's build, the three vitest configs (each also lists `CLASSICY_DEFLATE_ID_RE` in `test.server.deps.inline`: vitest runs a `node_modules` file in Node, past every plugin, unless inlined), Storybook's `viteFinal` and the example's live-source dev server. `fflate` and `pdfjs-dist` are devDependencies the core bundles (`MUST_BE_BUNDLED`, invariant 2). Invariant 17: no `dist/*.js` holds a `data:text/javascript` URI with a payload, `classicy.umd.js` carries exactly one deflated payload, the ES chunks other than `classicy.es.js` exactly one between them and `classicy.es.js` none, and each inflates to the installed legacy worker byte for byte (the modern worker is named when found); `classicy.umd.js` and each ES chunk carrying pdf.js's API (getDocument's argument-check text) carry its legacy build, known by core-js's `Map.prototype.getOrInsertComputed` polyfill call (`target: "Map"` … `getOrInsertComputed: function`, keys and a string no minifier renames), at least one ES chunk carrying it; and no `dist/*.js` but `classicy.es.js` imports `classicy.es.js` (static, re-export or `import()`).
- **Published SCSS**: the core's `files` ships `src/Appearance` for the `./scss/*` (vocabulary) export, the host docs (`docs/AGENT-REFERENCE.md`, `BUILDING-APPS.md`, `HOSTING.md`, `UPGRADING.md` and `RELEASE-NOTES-4.0.md`; a relative link in one names only a shipped file, else a GitHub URL, pinned by `ClassicyPackageExports.test.ts`) and nothing under `packages/`; Platinum's SCSS is its own package's `./scss/*` (it ships `src/styles`, its tests kept out by `src/styles/.npmignore`; `PlatinumPackageExports.test.ts` packs it with both packers and checks that pnpm's packed manifest peer-depends on `@classicy/classicy` at `^<version>`, with no `workspace:` range). System 7's SCSS is its package's `./scss/*` the same way (`src/styles`; `scss/system7` ships compiled and is not for host compilation, since it loads Platinum's saver stylesheet index, which neither tarball holds). Platinum's sheets reach the vocabulary as `pkg:@classicy/classicy/scss/*`, so every build and test that compiles them passes Sass's `NodePackageImporter`. The core's tests and `__tests__` helpers are kept out by `src/Appearance/.npmignore`, which npm and pnpm both honor. A `!` pattern in `files` would not do: npm 11 honors it, but pnpm 10 ignores it and packs every test. `ClassicyPackageExports.test.ts` asserts on what both packers really pack (`npm pack --dry-run --json`, `pnpm pack --dry-run --json`). The core's type declarations leave out tests, `__tests__` helpers and stories too: `vite-plugin-dts` takes `exclude: CLASSICY_DTS_EXCLUDE` (`bin/classicyDistTypes.ts`), and `verify:dist` fails if `dist/types` holds a declaration for one. Their relative specifiers carry `.js`, as Platinum's do (dts's `beforeWriteFile`, `bin/classicyDeclarationSpecifiers.ts`, which skips comments and other strings; `verify:dist` invariant 8 fails on one without), and `build:source` ends with `pnpm verify:host-types` (`bin/check-host-types.ts`): it packs the core, Platinum and System 7 with pnpm and type-checks a host file against them under `bundler`, `node16` and `nodenext` with `skipLibCheck` and under `bundler` without it, the host holding only the packed manifests' dependencies and peers (an `@types/…` package only when declared), and fails on any package a packed declaration imports that its manifest does not declare (0151-0cc, 0153-k0e).
- **`resources/` location**: the Apple Human Interface Guidelines and reference art live in `packages/appearance/platinum/resources/`, beside Platinum's source, because they are Platinum's references. It is never published (not in the package's `files`), and never scanned by the SCSS gates. Windows 98's reference, Microsoft's _Windows Interface Guidelines_ (1995), lives the same way in `packages/appearance/windows98/resources/` (cited as WIG by chapter, topic and printed page; its audit is `docs/plans/windows-guidelines-audit.md`).
- **Lint gates' scan roots**: the pixel-literal gate, the literal-color sweep and `ClassicyAppearance.varCoverage.test.ts` share `classicyScssSourceRoots` (`bin/classicyScssSource.ts`): `src/` plus every workspace Appearance Package's `packages/appearance/<id>/src/`. A new package's source is scanned without any gate edit.
- All styling uses SCSS files co-located with components — no Tailwind or inline styles for layout/presentation
- **Stale `index.lock`**: an empty `index.lock` (mode 600, no holder) in the main checkout or in `.git/worktrees/<name>/` is left by a `git status` that was SIGKILLed mid-scan: the clued plugin's hook relay runs `git status --porcelain --untracked-files=all` after every Bash call under a 2 s `exec.CommandContext` timeout (umask 077, hence mode 600). Clear it with `bin/git-clear-stale-lock.sh [--dry-run] [--min-age SECONDS] [DIR]`, never a bare `rm`: it removes the checkout's own lock only when it is a regular file, empty, at least 60 s old, held open by no process, and no git process runs in that git dir (exit 2 otherwise; Linux only, it reads `/proc`). Story 0094-h7m.

@.claude/wiz-claude.md
