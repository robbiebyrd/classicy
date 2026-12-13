# Apps

Writing an app: `ClassicyApp`, manifests, icon surfaces and alias badges, and the Recent Items the kernel records.

Read this when you add or change an app, its manifest, its icons, or how it opens documents and quits.

### Creating Apps

Full narrative guide: [`docs/BUILDING-APPS.md`](../BUILDING-APPS.md). Flat API
dump: [`docs/AGENT-REFERENCE.md`](../AGENT-REFERENCE.md).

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
