[Reference index](../AGENT-REFERENCE.md) · §3

## 3. Building an App

### ClassicyApp (app container)

```tsx
<ClassicyApp
    id="TV.app"                      // unique app id (".app" suffix is convention)
    name="TV"
    icon={AppIcons.demo.app}
    defaultWindow="main"             // window id to open on launch
    showDesktopIcon={false}          // default true — desktop icon on/off
    showInApplicationsFolder={true}  // default true — listing in the derived Applications folder
    showInQuickLaunch                // default false — a Quick Launch button (Windows 98's taskbar)
    desktopIconBalloonHelp="Double-click to watch TV."
    contextMenu={[{ id: 'about', title: 'About TV…' }]}
>
    {/* ClassicyWindow children */}
</ClassicyApp>
```

Full props:

| Prop | Type | Default | Notes |
|---|---|---|---|
| `id` | `string` | — | **required** |
| `name` | `string` | — | **required**. The app's **internal** name, and its display name unless the active Appearance Package overrides it (§8, "App display overrides"). It keys `ClassicyApp${name}OpenFile`/`CloseFile` and every store record, so it never changes with the package |
| `icon` | `string` | — | **required** (URL/data URI). The app's own icon, stored on its records; a package's `apps[id].icon` is shown in its place but never stored |
| `defaultWindow` | `string` | — | window id opened on launch |
| `restoreWindowFocus` | `boolean` | `true` | when the app is focused with no window focused, raise its most recent window (else `defaultWindow`); Finder turns it off so the desktop stays active |
| `showDesktopIcon` | `boolean` | `true` | ignored for extensions (they never get icons) |
| `showInApplicationsFolder` | `boolean` | `true` | independent of `showDesktopIcon` |
| `showInQuickLaunch` | `boolean` | `false` | a button for the app on the Windows shell's Quick Launch toolbar while it is mounted (plan 0020-w98 E1): a runtime mark (`ClassicyQuickLaunchApps.internal.ts`), stored nowhere, read only by the taskbar, which only a layout with `taskbar` (Windows 98) mounts; ignored for extensions |
| `desktopIconBalloonHelp` | `string \| ClassicyIconBalloonHelp` | — | stored on the icon record as given; an untitled balloon is titled at render with the name the icon shows. Omitted, the icon shows the package's `apps[id].description`, else the manifest `description`, resolved at render |
| `addSystemMenu` | `boolean` | — | contribute to the system menu |
| `extension` | `boolean` | — | background app: no windows UI affordances, no icons |
| `globalShortcuts` | `{ shortcut, event, eventData?, title? }[]` | — | honored only for extensions |
| `windowlessMenu` | `ClassicyMenuItem[]` (memoize) | — | the menus shown while the app is the front application with **no open document window** (not `ClassicyWindow`'s `appMenu`: a document window, About included, keeps it out; a dialog, an alert or a palette does not, so these are the bar's under them, dimmed under a modal); under `menuBar.placement: "window"` only its chords act |
| `onReopen` | `() => void` | — | called when the app, already running with **no open window record**, is opened again by a plain `ClassicyAppOpen` (its icon, the Apple menu, Recent Applications), its launch over: Finder 8's reopen application Apple event (Apple Technote TN1102, "Mac OS 8", https://developer.apple.com/library/archive/technotes/tn/tn1102.html, "If no windows are open in the application, the action taken should be similar to what happens when the open application ('oapp') Apple event is received after the application is launched"). Show a window as on launch (SimpleText opens an untitled one, as Mac OS 8.1's did); never called for a document open (the generic queue's `forOwnWindow` open included), during the app's launch, or while any window, a palette or dialog included, is open. `openApp` counts the request in `apps[id].reopened` (session state, cleared by a quit, so a run counts from 1 again); `ClassicyApp` answers a count that changes while it is mounted, recording every value it sees, the cleared one included |
| `bootIcon` | `boolean \| string` | — | show in the boot icon parade (string = custom icon); an `extension` parades already, and `false` keeps it out (Mac OS 8.5's Application Switcher shows no icon there) |
| `debug` | `boolean` | `false` | |
| `handlesFileTypes` | `ClassicyFileSystemEntryFileType[]` | — | register as a file-type handler |
| `handlesOwnFiles` | `boolean` | `false` | draw your own windows for the queued `data.openFiles` (else `ClassicyApp` draws one plain window per path). Give a document's window the id `` `${id}_file_${path}` `` (`classicyDocumentWindowId`) and dispatch `` `ClassicyApp${name}CloseFile` `` with the path when it closes (§11, "Recent Items": the window-id convention) |
| `contextMenu` | `ClassicyMenuItem[]` | — | app-level right-click menu |
| `quitMenuItem` | `boolean \| { keyboardShortcut?: string \| false }` | `true` | the automatic File ▸ Quit (`ClassicyAppQuitMenu.ts`): `ClassicyApp` provides `ClassicyAppQuitMenuContext`, and each of its non-modal windows' `appMenu` (`useClassicyAppQuitMenu` in `ClassicyWindow`, so the screen bar, the window's own bar, focus dispatches and chords all see it) and its `windowlessMenu` end the first File menu (`isClassicyAppFileMenu`: an id ending `_file` or titled "File") with a divider (trailing dividers give way) and the item, or lead with `{ id: `${id}_file`, title: "File" }` holding it alone; menus that already hold a Quit item (`hasClassicyAppQuitItem`: a leaf whose id ends `_quit` or titled "Quit", at any depth) are returned unchanged, a window's undefined or empty `appMenu` (and an empty `windowlessMenu`) stays as it is (an empty one draws no window bar), and a modal's is left as given. The item is `quitMenuItemHelper(id, name, icon, ak(""))` (id `${id}_quit`, quitting through `requestClassicyAppQuit`), its chord `useClassicyMenuItemShortcuts()(`${id}_quit`, chord)`: the app's `keyboardShortcut` (`false`: none) in every package, else ⌥Q (`CLASSICY_APP_QUIT_SHORTCUT`), none under `layout.menu.quitShortcut: "none"` (Windows 98, whose window bar retitles it Exit, access key X, at File's end, `withClassicyWindowsFileMenu`). `false` adds none (the Finder passes it); `extension` apps never get one. The bundled apps whose Quit was ⌥Q at File's end after a divider (Calculator, the control panels, Find File; Windows 98's Find: All Files passes `false`) and SimpleText (`{ keyboardShortcut: false }`) rely on it; Movie Player, Picture Viewer, Web Viewer, PDF Viewer and HyperCard keep their own (no divider before it) |

Menu/lifecycle hooks for app authors: `useClassicyWindowClose`,
`useClassicyAboutMenu`, `useClassicyHelpMenu`, `useClassicyEditMenu`, plus
menu-item helpers `quitAppHelper`, `quitMenuItemHelper`,
`closeWindowMenuItemHelper`, `closeAllWindowsMenuItemHelper`.
`quitMenuItemHelper(appId, appName, appIcon, accessKey?)` returns `{ id:
`${appId}_quit`, title: "Quit", accessKey?, onClickFunc }`, whose
`onClickFunc` (a click, and its chord through `runMenuItemAction`) calls
`requestClassicyAppQuit(appId)`, so the app's quit guard runs; it carries no
`event`/`eventData` (before 4.0 it dispatched `ClassicyAppClose`, skipping
the guard). `appName` and `appIcon` are unused, kept for the signature.

**Quitting with unsaved work** (`ClassicyAppQuit.ts`): `ClassicyAppClose`
(and `quitAppHelper`'s action) quits at once and discards whatever the app
has not saved. To quit the way an app's own File > Quit does, asking first,
call `requestClassicyAppQuit(appId)`: it runs the app's quit guard and
dispatches `ClassicyAppClose` only when the guard resolves `true`. It resolves
whether the app quit and never rejects: a guard that throws or rejects is a
refusal (the app keeps running) and is logged through `classicyLog`
(`ClassicyAppQuit`, `error`). A second request for the same app while one is
asking joins it, but only while the guard it waits on is still the app's;
requests for other apps never wait on it. **A guard must always settle**
(resolve once the user answers, or at once with nothing to ask): one that
never does holds every later request for its app until it is replaced or
unregistered, which releases the app, so the next request asks afresh. An
app with unsaved work registers its guard from an effect,
`registerClassicyAppQuitGuard(appId, () => boolean | Promise<boolean>)`
(returns the unregister); the automatic Quit item and `quitMenuItemHelper`'s
already quit through `requestClassicyAppQuit`.
SimpleText's guard asks to save each unsaved document, HyperCard's each
unsaved stack.
`ClassicyAppIdContext` provides the current app id to descendants.

`useClassicyHelpMenu(appId, items)` (`items` memoized) publishes `items` as
`Desktop.helpMenu[appId]` (`ClassicyDesktopHelpMenuAdd`, removed on unmount by
`ClassicyDesktopHelpMenuRemove`). The one Help menu shows them for the
focused app after the system's items and a divider: the screen bar's
`help-menu` in every package, and, under a taskbar, the Help menu at the end
of each of the app's window bars. They are never hoisted into the Apple menu,
and their chords are claimed in the system scope, as before. A top-level
Help menu in an app's `appMenu` merges into the same menu after them (§4.5,
`ClassicyDesktopMenuBar`), so both ways of publishing help end in one menu.

Text your app draws that names the app (a window title, a proxy icon, an
"Open … Control Panel" item) reads `useClassicyAppIdentity(id, { name, icon })`
(§8, "App display overrides"), never the `name` prop directly; action types,
paths, record lookups and analytics keep the prop.

### App manifest registration — `registerApp`

If your app needs custom state or actions, register a manifest **at module
load** (side-effect import, before rendering):

```ts
import { registerApp } from '@classicy/classicy'
import { z } from 'zod'

export const TVDataSchema = z.looseObject({
    channel: z.number().optional().describe('Currently tuned channel.'),
    muted: z.boolean().optional().describe('Whether TV audio is muted.'),
})
export type TVData = z.infer<typeof TVDataSchema>

registerApp({
    id: 'TV.app',
    description: 'Watches television.',
    prefix: 'ClassicyAppTV',          // action-type prefix routed to `handler`
    handler: tvEventHandler,          // (ds: ClassicyStore, action) => ClassicyStore
    actions: {
        ClassicyAppTVTune: {
            description: 'Tune to a channel.',
            params: z.object({ channel: z.number().int().min(2).max(99) }),
            scriptable: true,         // expose to HyperCard stack scripts (see §6)
        },
    },
    state: TVDataSchema,
})
```

Rules (enforced/warned by the kernel):

- `prefix` and `handler` must be provided **together**; supplying only one
  registers no routing and warns in dev.
- `state` MUST be a `z.looseObject` — the kernel writes undeclared keys (e.g.
  `openFiles` queues) into `apps[id].data`. Top-level fields should be
  `.optional()` (data is empty before the first action). `.describe()` text
  powers balloon help via `describeAppState`.
- Re-registering the same `id` merges **additively**: new prefix+handler pairs
  append (duplicate prefix is a no-op), `actions` merge first-wins, the first
  `state` schema wins (a different second schema warns).
- `scriptable: true` auto-adds the action type to the untrusted allowlist and
  validates script-authored args against `params` before dispatch.
- `controlPanel: true` marks the app a control panel, not an application:
  Recent Applications never lists it (§11, "Recent Items"). Any registration
  of the id that says so makes it one; the bundled control panels (Appearance,
  Sound, Date & Time, Screen Saver, Control Strip, Apple Menu Options) do.
  Drive Setup is an application on the Mac, and stays one.
- Dev builds validate `apps[id].data` against the schema after each routed
  action — **warn-only**, never rejects.
- **Opening files from Finder.** Declare `<prefix>OpenFile` (e.g.
  `ClassicyAppTVOpenFile`) in `actions` and Finder's open-with reaches your
  reducer's own case with `{ app: { id }, path }`
  (`routeClassicyAppOpenFile`, `ClassicyAppOpenFileRouting.ts`), reduced by the
  kernel under the trust Finder's own action arrived with. (The dev-mode state
  check above runs for the action that reached Finder, not for the routed
  open.) Without that declaration, or when the kernel would route the type
  elsewhere (another app's earlier, shorter prefix, or a built-in route such
  as `ClassicyDesktop*`), the generic handler queues the path on
  `data.openFiles` and opens the app, as before. Every hand-off Finder makes
  for an open (the routed open, its own generic open, the legacy QuickTime
  document, a URL shortcut's `ClassicyDesktopOpenUrl`) clears the same trust
  check a dispatch of that type would (§6).
- **Handlers get the trust.** The kernel always passes a plugin handler the
  trust it reduced the action under, as the third `AppEventHandler` argument,
  normalized to `"trusted"` or `"untrusted"` (a garbage value arrives as
  `"untrusted"`; `dispatchToPlugin` passes `"trusted"`). A handler that
  reduces a further action on the action's behalf must forward it: pass the
  value it received, or `classicyActionTrustOf(trust)` when the handler may
  be called directly without one, since the reducer's own `"trusted"` default
  would upgrade a missing trust. A handler that never forwards may declare
  only `(ds, action)`.
- **Documents File ▸ New makes** (`creates`, optional; WIG Ch.10 "Supporting
  Creation", pp.199-200, the ShellNew entry): `{ fileType, typeName,
  extension?, data? }[]`, each validated by `ClassicyAppCreatesEntrySchema`
  (`fileType` the made file's `_type`; `typeName` 1–40 characters, title
  case, no surrounding spaces and none of `\ / : * ? " < > |`; `extension` 1–8
  letters or digits, without its dot; `data` the new file's `_data`) and
  dropped with a warning when it fails. Under `layout.finder.commands`
  "windows", Finder's and the desktop's New ▸ list Folder, a separator,
  then every mounted app's types by name (`listClassicyCreatableFileTypes`),
  each making "New <typeName>[.extension]", numbered "(2)"… on a clash, and
  starting its name's edit. Re-registering adds the types not listed yet
  (first wins, by `fileType` and `typeName`). SimpleText declares `{
  fileType: "text_file", typeName: "Text Document", extension: "txt" }`
  (Windows 98's New ▸ Text Document); a package without the key lists none.
- **Verbs on its files' menus** (`verbs`, optional; WIG Ch.10 "Registering
  Commands", pp.200-201, a type's Shell verbs): `{ id, title, action,
  accessKey? }[]`, each validated by `ClassicyAppVerbEntrySchema` (`id` a
  language-independent name, a letter then up to 31 letters, digits, `_` or
  `-`, unique within the app; `title` 1–40 characters, no surrounding
  spaces; `action` an action type the app's own reducer handles; `accessKey`
  one letter or digit of the title) and dropped with a warning when it
  fails. Under `layout.finder.commands` "windows", Finder lists the verbs of
  the app `fileTypeHandlers` names for an item's type, while that app is
  mounted, after Open on the item's menu (in a folder window and on a
  desktop file), and runs one by dispatching `{ type: action, app: { id },
  path }`, trusted, for each selected item of a type that app handles; the
  app's reducer does the rest (opening its window, if it needs one). None
  for a folder or drive. Re-registering adds the verbs whose `id` is not
  listed yet (first wins). No bundled app declares one (Classicy has no
  printing, the WIG's example verb); a package without the key lists none.

Open-with exports (`ClassicyAppOpenFileRouting.ts`, `ClassicyAppManager.ts`):

| Function | Signature | Use |
|---|---|---|
| `routeClassicyAppOpenFile` | `(ds, { id, name }, path, trust) => ClassicyStore` | open `path` in an app from inside a reducer; `trust` is required, and a missing one (untyped caller) counts as untrusted |
| `resolveClassicyAppOpenFileType` | `(appId) => string \| undefined` | the declared `<prefix>OpenFile` the kernel routes to `appId`'s own prefix, or `undefined` for the generic path |
| `classicyGenericOpenFileType` | `(name) => string` | `` `ClassicyApp${name}OpenFile` ``, verbatim from the internal record name (K-D9) |
| `findAppEventHandlerPrefix` | `(actionType) => string \| undefined` | the plugin prefix the kernel routes a type to; `undefined` when none matches or a built-in route takes it |

Read-side helpers:

| Function | Signature | Use |
|---|---|---|
| `getAppManifest` | `(appId) => ClassicyAppManifest \| undefined` | |
| `listAppManifests` | `() => ClassicyAppManifest[]` | |
| `listScriptableActions` | `() => ClassicyScriptableAction[]` | actions exposed to stack scripts |
| `describeAppAction` | `(appId, type) => { title, content } \| undefined` | balloon-ready copy |
| `describeAppState` | `(appId, "dot.path") => { title, content } \| undefined` | field docs from `.describe()` |
| `parseAppData<T>` | `(appId, raw) => T \| undefined` | typed guard for `apps[id].data`; `undefined` on failure — use `parseAppData<TVData>(id, raw) ?? {}` |
| `listClassicyCreatableFileTypes` | `(appIds?: ReadonlySet<string>) => ClassicyCreatableFileType[]` | every registered app's `creates` entries (or only `appIds`'), with their `appId`, sorted by type name without case, a type name two apps declare listed once (the first registered's) |
| `listClassicyAppVerbs` | `(appId) => ClassicyAppVerbEntry[]` | the verbs `appId` registered (`verbs`), in registration order, each frozen; empty when it registered none |

`registerApp` is the only registration. 4.0 removed
`registerAppEventHandler(prefix, handler)` (pass `prefix` and `handler` to
`registerApp`) and `registerClassicyUntrustedActionAllowlist(type)` (declare
the type in `actions` with `scriptable: true`; a host's reviewed effect with
no reducer of its own is a manifest with `actions` alone). The routing table
and the allowlist they wrote are internal. Every removal, with its
replacement: `docs/RELEASE-NOTES-4.0.md, "Removed deprecated APIs"`.
