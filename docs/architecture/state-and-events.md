# State and events

The provider tree, the Zustand store and its reducer, event routing, persistence, the action trust gate, logging and analytics.

Read this when you read or write desktop state, dispatch or route an action, persist something, log, or emit analytics.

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

State persists to localStorage (key: `classicyDesktopState`) via Zustand's `subscribe()` on every state change, 500 ms after the last one, and a host may mirror it to a backend (Desktop State Sync Adapters, [sync-adapters.md](sync-adapters.md)), whose due snapshot is sent at once on the same page leave and hide; `startAppManagerPersistence` also writes a pending save at once on `pagehide` and on `visibilitychange` to hidden (`flushAppManagerPersistence`, which the Windows shell's Restart, Shut Down and Log Off call too), and `stopAppManagerPersistence` removes those listeners. One tab writes at a time: `ClassicyDesktop`'s `sessionLock` (default on; `Session/ClassicySessionLock.ts`, the Web Locks API) gives the first tab the session; the desktop state's and the file system's writers (tree, journal count, seed-migration record, both adapters' deliveries) check `isClassicySessionWritable()`, writes made while the lock's answer is pending land once it is granted, another tab draws `ClassicySessionElsewhere` (Use Here, `takeOverClassicySession()`: over a `BroadcastChannel` the holder acks, writes what is pending (a due desktop state snapshot sent too), refuses if a write fails (`ClassicySessionTakeoverError`, the screen saying so), else stops writing, waits up to 5 s for running adapter calls (both adapters', `settleClassicyAdapterHooks`) and lets go, and the new tab reloads holding it; no ack in 2 s and the lock is taken with `steal`, the old holder then stopping), journal entries made while pending reach `onChange` once granted, and with no Web Locks API, a refused lock request or `sessionLock={false}` (Storybook) every tab writes as before. Tests use `src/__tests__/fakeWebLocks.ts`.

### Directory Structure

- `src/SystemFolder/ControlPanels/` - System-level managers (AppManager, SoundManager, AppearanceManager, DateAndTimeManager)
- `src/SystemFolder/SystemResources/` - Reusable UI components (Window, Button, Input, Menu, BalloonHelp, etc.)
- `src/SystemFolder/Finder/` - Finder app implementation
- `src/SystemFolder/QuickTime/` - Media player apps
- `example/` - Standalone Vite app that consumes the built package for local testing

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
