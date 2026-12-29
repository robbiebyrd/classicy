[Reference index](../AGENT-REFERENCE.md) · §2

## 2. Core Concepts: Store, Dispatch, Events

Classicy has one global Zustand store (`ClassicyStore`) and one event reducer.
Everything — windows, apps, desktop icons, themes, date/time — is driven by
dispatching `{ type: string, ...payload }` actions.

### Reading state

```tsx
import { useAppManager } from '@classicy/classicy'

// ALWAYS use a selector — subscribing to the whole store causes excess re-renders.
const app = useAppManager((s) => s.System.Manager.Applications.apps['MyApp.app'])
```

Store shape (top level):

```ts
interface ClassicyStore {
    System: {
        Manager: {
            Desktop:      // icons, menus, selectBox, disableBalloonHelp, fsVersion, ...
            Sound:        // volume, labels, disabled[]
            Applications: // apps: Record<appId, app>, fileTypeHandlers, focusedAppId
            Appearance:   // availableThemes, customThemes, activeTheme, alertSound, alertVolume
            DateAndTime:  // dateTime, timeZoneOffset, display flags, bounds
            Boot:         // paradeIcons
            Keyboard:     // app/system/global shortcut registries
        }
    }
}
```

Note: the app slice is `System.Manager.Applications` (not `.App`). Each app is
`{ id, name, icon, windows, open, focused?, data?: Record<string, unknown>, ... }` —
`data` is your app's private state bag, written by your event handler. An
extension's record also carries `extension: true` and, when its `ClassicyApp`
passes `bootIcon={false}`, `noBootParade: true` (the startup screen leaves it
out of the parade; `ClassicyAppLoad` sets or clears it on every mount, so it
is never stale).

`windows` is a `Record<windowId, ClassicyStoreSystemAppWindow>` (exported alias
`ClassicyStoreSystemAppWindows`; each entry's `id` equals its key). Read and
write it through the helpers in `ClassicyAppWindows.ts`, all exported from
`@classicy/classicy`. Read helpers accept `undefined` for a missing app:

```ts
getAppWindow(app, id): ClassicyStoreSystemAppWindow | undefined
listAppWindows(app): ClassicyStoreSystemAppWindow[]        // fresh array, insertion order
hasAppWindow(app, id): boolean
countAppWindows(app): number
setAppWindow(app, window): void                            // upsert by window.id; mutates
removeAppWindow(app, id): boolean                          // mutates
updateAppWindow(app, id, patch | ((w) => void)): window | undefined   // mutates
mostRecentAppWindow(windows): window | undefined           // highest zOrder, first on ties
normalizeClassicyAppWindows(value: unknown): ClassicyStoreSystemAppWindows
migrateClassicyState(state): ClassicyStore                 // idempotent, copy-on-write
```

Never branch on list position: integer-like ids (`"2"`) are enumerated first.

#### Upgrading from 0.x

`windows` was an array in 0.x. Replace `app.windows.find((w) => w.id === id)`
with `getAppWindow(app, id)`, iteration with `listAppWindows(app)`,
`.length` with `countAppWindows(app)`, and `push`/`filter`/`map` writes with
`setAppWindow`/`removeAppWindow`/`updateAppWindow`. Saved state needs no
action: on load, `migrateClassicyState` converts every `windows` array into a
record keyed by `id` (entries without a non-empty string id are dropped; on a
duplicate id the later entry wins; anything else becomes `{}`). The same pass
runs on `mergeClassicyState` results, so a 0.x-shaped `defaultState` still
works. There is no array compatibility shim at runtime: hand-built state set
directly with `useAppManager.setState` must use the record.

### Dispatching

```tsx
import { useAppManagerDispatch } from '@classicy/classicy'

const dispatch = useAppManagerDispatch()
dispatch({ type: 'ClassicyAppOpen', app: { id: 'MyApp.app', name: 'My App', icon } })
```

`dispatch(action, trust?)` routes the action through
`classicyDesktopStateEventReducer` inside an immer `produce`. The optional
second argument is `"trusted"` (default) or `"untrusted"` (see §6).

The same `dispatch` function is also exported at module level (the hook just
returns it) — use the bare import in non-React code such as module-scope
registration, file-system adapters, or engine callbacks.

### Event routing (by `type` prefix, in this exact order)

1. Trust gate — untrusted actions that fail the gate are rejected before any handler runs.
2. `ClassicyWindow*` → window operations (focus, move, resize, collapse, zoom)
3. `ClassicyDesktopIcon*` → icon add/selection/interaction
4. `ClassicyDesktopRecentItems*` → Recent Items (Apple Menu Options; §11, "Recent Items")
5. `ClassicyDesktop*` → desktop (menus, themes, backgrounds, balloon help toggle)
6. `ClassicyBootParadeIcon*` → boot parade
7. `ClassicyManagerDateTime*` → date/time manager
8. `ClassicyShortcut*` → keyboard shortcut registry
9. **Registered plugin handlers** — first registered prefix that matches wins
   (insertion order, NOT longest-match; register more specific prefixes first)
10. `ClassicyApp*` → generic app lifecycle (open, close, focus, activate)
11. Otherwise: dev-mode "Unhandled action type" warning.

Add `debug: true` to any action to get a `console.group` dump of before/after
state (non-production only).

Common built-in actions:

| Action | Payload | Effect |
|---|---|---|
| `ClassicyAppOpen` | `{ app: { id, name, icon } }` | Open an app (`openApp`, plainly): launch it, or bring a running one forward, its windows as they were when one is open (a closed one left closed, as Mac OS 8.1's Process Manager activates a running application), reopening them when none is |
| `ClassicyAppLoad` | `{ app: { id, name, icon }, contextMenu?, extension?, bootParade? }` | Register or refresh an app's record (`ClassicyApp` sends it on mount; `name`, `icon`, `contextMenu` and the extension flags are code-derived, refreshed on every load). `bootParade: false` on an extension (`ClassicyApp`'s `bootIcon={false}`) sets the record's `noBootParade`, which keeps it out of the startup parade; a load without it clears the field, and a non-extension never takes it |
| `ClassicyAppClose` | `{ app: { id } }` | Close an app |
| `ClassicyAppFocus` | `{ app: { id } }` | Focus an app (and show it, when hidden) |
| `ClassicyAppHide` | `{ app: { id } }` | Hide an open app (the Application menu's Hide <app>, HIG7 p.127): `apps[id].hidden` (session state: `sanitizeStateForPersistence` drops it, so a reload shows every app; `closeApp` clears it), its `ClassicyApp` container `hidden`, its windows mounted, a portaled modal and its scrim `display: none`; any focus (`focusApp`, `focusWindow`, a window opening, the desktop focusing the Finder: `markAppFocused`) shows it; the next shown app (the most recently focused, Finder last) takes the menu bar. No-op for the Finder (the desktop is never hidden, #366), an extension, a closed app or the last shown app |
| `ClassicyAppHideOthers` | `{ app: { id } }` | Hide every other open app (Hide Others); `id` takes the menu bar |
| `ClassicyAppRequestAttention` | `{ app: { id }, window?: { id } }` | Under the Windows shell (a layout with `taskbar`), the app asks for the user's attention (WIG Ch.10 "Message Notification", p.212; Windows' `FlashWindowEx` with `FLASHW_TRAY`): its window `window.id` when that is an open primary window, else its front (highest-`zOrder`) open primary window, a minimized one included, gets the session-only `attention` flag, so its taskbar button flashes (`classicyTaskbarTaskAttention`) until the app is activated (any focus of the app clears every window's flag; a closed window's is cleared; `sanitizeStateForPersistence` strips it). A no-op for the focused app, a closed app, an app with no primary window, and under every package without a taskbar. Not on the untrusted allowlist. `ClassicyWindowOpen` raises it itself for a modal opened in the background (its `background`) |
| `ClassicyAppShowAll` | `{}` | Show every hidden app (Show All) |
| `ClassicyAppRememberFileDialogFolder` | `{ app: { id }, volumeId: string, path: string[] }` | Where the app's file dialog was left (`ClassicyFileDialog` dispatches it as it closes): `apps[id].session.fileDialog`. Session state: kept when the app quits, dropped by `sanitizeStateForPersistence`; a malformed payload or an app not loaded changes nothing |
| `ClassicyAppRememberTab` | `{ app: { id }, tabs: string, index: number }` | The tab a strip last showed (`useClassicySessionTab`): `apps[id].session.tabs[tabs]`, a whole number from 0. Session state, as above |
| `ClassicyWindowOpen` | `{ app: { id }, window: { id, size, minimumSize, position?, autoPosition?, menuBar?, windowType?, collapsable?, modal?, background? } }` | Register (or reopen) a window. A new window opens at `position` as given, `[0, 0]` included. With no `position`, or with `autoPosition: true`, it is cascaded instead: `[30 + 10·n, 30 + 10·n]`, n being the app's window count. An existing window keeps its stored position. `ClassicyWindow` always passes a position (its `initialPosition`, default `[110, 110]`), so it never cascades. `background: true` on a `modal` (which `ClassicyWindow` sends under the Windows shell for a modal an inactive app opens while the user is not interacting with the page, `classicyModalOpensInBackground`) opens it without focus and raises `ClassicyAppRequestAttention` for its app instead, when that succeeds (the shell, an app other than the focused one, a primary window with a button to flash); otherwise it opens focused as always |
| `ClassicyWindowFocus` | `{ app: { id }, window: { id } }` | Focus a window. A window of an app that is not open (`apps[id].open` false: not running, its windows not drawn) is never focused and its app never takes the focus: the request changes nothing (`focusWindow`, `markAppFocused`), as a Mac OS application that is not running has no windows and a background one should not "take control from the user by placing an alert box on the screen" (HIGOS7 1995, Appendix C, p. 352). Launched later, the window mounts and takes the focus as any new window does |
| `ClassicyWindowSetScroll` | `{ app: { id }, window: { id }, scroll?: [number, number], caret?: number }` | Record a window's view state on its record (`scroll`, its scroll area's `[scrollLeft, scrollTop]`; `caret`, a document's caret offset), only under a package's `layout.window.restoreViewState` (§8; Windows 98) and only finite, non-negative values (the caret a whole number); otherwise a no-op, so Platinum's and System 7's records never gain the fields. Kept by `sanitizeStateForPersistence`; on the guarded `ClassicyWindow*` floor. Dispatched by `useClassicyWindowViewState`'s callbacks |
| `ClassicyAppFinderOpenFolder` | `{ path, focus? }` | Open a Finder window on a folder or disk; a window already open comes to the front, expanded if collapsed, with no zoom (Mac OS 8.1's Finder, double-clicking the icon of a folder whose window is open); with `focus: true` the Finder also comes to the front for a window not open yet (what `openClassicyFileSystemPath` sends, so a folder opened from another app is seen) |
| `ClassicyAppFinderOpenFile` | `{ file, path }` | Open an item the Finder's way: a folder or a disk in its Finder window, in front; a document in the application registered for its type (`routeClassicyAppOpenFile`); a document no application opens (the Finder is every type's handler until an application registers one) goes to Mac OS Easy Open, as 8.1 with its defaults: the application remembered for the document's kind (`<type>|<creator>`, `classicyEasyOpenKind`; `Finder.app` `data.openWithChoices`, persisted) opens it while it is offered, unless "Always show dialog box" (`data.openWithAlwaysAsk`); else the one application offered (mounted, `classicyFinderOpenWithOffered`) opens it at once while "Auto pick if only 1 choice" (`data.openWithAutoPick`, default on); an untrusted open that may not reach that application asks instead. Otherwise it brings the Finder forward with Easy Open's dialog (`data.openWith { path, kind, selected? }`, session only; `selected`, the remembered application, comes up selected, Open enabled): the caution icon, "Could not find the application program that created the document named “…” ." (8.1 sets a space before the period), "To open the document, select an alternate program, with or without translation:", the applications that open documents (mounted, by display name: an own declared `<prefix>OpenFile`, or registered file types, `handlesFileTypes`; never the Finder; `classicyFinderCanOpenWith`), "Show only recommended choices" checked and dimmed, and Cancel / Open (Open the default, dimmed until a choice, its ring in grays; Return, a double-click or typing a name work as in the list, Down Arrow with nothing selected selects the first application and Up Arrow nothing, Tab and Shift-Tab select the first application and keep the keyboard in the list; Escape cancels; Open brings the application chosen forward with the document's window; answered once). All its text is in the system font (`--ui-font-size`). Its window, `finderOpenWithWindow`, is a fixed modal opened at `"center"`, so it takes the shared alert and dialog placement; each package draws it: Platinum as 8.1 does (`resources/screenshots/easy-open/`), 437 px wide with its frame (`dialog.openWithWidth`), white, in black with a light bevel at the top and left, a two-pixel dark one at the right and bottom and a one-pixel shadow (`_EasyOpen.scss`). With no application to offer, Easy Open's own stop alert (8.1 with Easy Open on, `resources/screenshots/easy-open/81-easy-open-no-application-alert.png`): in the same white box (`finderOpenWithAlertWindow`, Platinum 380 px with its frame, `dialog.openWithAlertWidth`), the stop icon, "The document “…” could not be opened, because the application program that created it could not be found." and, in the same system font, "Could not find a translation extension with appropriate translators.", OK (the default; Return). With "Automatic document translation" off (`data.openWithTranslation: false`), the Finder's own stop alert instead, its first sentence alone (`data.openWith.finderAlert`). Use `openClassicyFileSystemPath` |
| `ClassicyAppFinderOpenWith` | `{ path, app: { id } }` | The Easy Open dialog's Open: opens the document in that application through `routeClassicyAppOpenFile`, under this action's trust (the dialog dispatches it trusted: the user's choice), remembers the choice for the document's kind (`data.openWithChoices`) and closes the dialog; an application that opens no documents, or the Finder, is refused with a logged warning |
| `ClassicyAppFinderSetEasyOpenOption` | `{ option: "translation" \| "alwaysAsk" \| "autoPick", value: boolean }` | The Mac OS Easy Open control panel's Automatic document translation (`data.openWithTranslation`, default on), Always show dialog box (`data.openWithAlwaysAsk`, off) and Auto pick if only 1 choice (`data.openWithAutoPick`, on); persisted. Any other option or a value that is not a boolean is ignored |
| `ClassicyAppFinderDeleteEasyOpenPreferences` | `{}` | Its Delete Preferences…: forgets every remembered choice (`data.openWithChoices`), so each kind asks again |
| `ClassicyAppFinderSetFolderPopup` | `{ path, popup: boolean }` | Makes a folder's window a pop-up window (`true`), docked at the desktop's bottom edge, or a document window again (`false`): the folder window's View ▸ View as Pop-up Window and View as Window, and what it sends when a drag docks it or takes it off (`Finder.app` `data.folderPopups[path]`, persisted; follows the folder through `PathsMoved`, sent in the same turn as the move, and is removed when the folder is deleted for good). Drawn only under a package whose layout sets `window.popup`; under any other the choice is kept and the window is a document window. A missing path or a `popup` that is not a boolean is ignored. Opening a pop-up folder opens its closed tab, except through `ClassicyAppFinderOpenFolders` for a folder that is open already |
| `ClassicyAppFinderSetFolderColumns` | `{ path, order?, widths? }` | A folder window's list columns as the user left them, Mac OS 8.5's per-window layout (`Finder.app` `data.folderColumns[path]`, persisted, validated by `FinderFolderColumnsSchema`; follows the folder through `PathsMoved`); the window sends it when a column resize or move ends and hands it back to its `ClassicyFileBrowser` as `listColumnLayout`. Under a package with 8.5's list knobs (Platinum: `fileBrowserList.nameColumnWidth` and its siblings, §8) the list is 8.5's: Name 215, Date Modified and Date Created 178 (no narrower than 83), Size 66, the last column taking the rest, the headers but Name movable, and each date in the longest of 8.5's forms that fits its column (`formatFinderClockDateForm`, `pickFinderDateForm`) |
| `ClassicyAppFinderResetFolderColumns` | `{ path }` | View ▸ Reset Column Positions (always in the folder window's View menu, dimmed in icon view, after 8.5's movable caution alert, "Are you sure you want to reset the column order and width settings of the window “…” to the original layout?", Cancel and Reset, Reset the default): forgets the window's layout, so it shows the default order and widths |
| `ClassicyAppFinderOpenWithCancel` | `{}` | The Easy Open dialog's Cancel: closes it, opening nothing; the Finder stays in front |
| `ClassicyAppFinderRevealItem` | `{ path }` | Find File's Open Enclosing Folder: the Finder comes to the front with the item selected, in its folder's window (opened or focused; `Finder.app` `data.reveal { path, seq }`, session only, which that window's `ClassicyFileBrowser` applies as its `reveal`), or, for an item mirrored on the desktop (`classicy-desktop-item:<path>`), its desktop icon selected and no window. Use `revealClassicyFileSystemPath`, which refuses invisible places first (§11, "Find File") |
| `ClassicyAppFinderRevealDone` | `{ seq }` | Sent by the folder's Finder window once its browser has selected the revealed item: forgets `data.reveal` when its `seq` matches, so the reveal is never applied again (closing that folder's window, `ClassicyAppFinderCloseFolder`, forgets it too) |
| `ClassicyAppFindFileShowFind` | `{ findWindow?: boolean }` | Launch Find File, or bring it to the front with its windows in their own order, the Find window reopened only when none is open (the Finder's File ▸ Find…, ⌥F); `findWindow: true` brings the Find window itself forward, reopened if closed (Find File's own File ▸ Find…) |
| `ClassicyDesktopChangeTheme` | `{ activeTheme: "<themeId>" }` | Switch theme (the active package's loaded built-ins, then its defaults and presets, then custom themes, then other packages' built-ins) |
| `ClassicyDesktopChangeAppearancePackage` | `{ packageId: string }` | Switch the active Appearance Package (`System.Manager.Appearance.packageId`, persisted, default `"platinum"`); activates a copy of the package's default theme unless the active theme already belongs to it (`theme.package`). An unregistered id is a logged no-op; untrusted dispatches never reach it (`ClassicyDesktop*` floor) |
| `ClassicyDesktopChangeColor` | `{ colorKey, index?, color }` or `{ family, key, color }` | Set one theme color, or one of the active package's own colors (forks a built-in into "Custom"; see §8, "Package color families") |
| `ClassicyDesktopChangeMetric` | `{ metricKey, value }` or `{ family, key, value }` | Set one core layout metric, or one knob of the active package (forks a built-in into "Custom"; see §8) |
| `ClassicyDesktopChangeAppearanceOption` | `{ path, value }` | Set one other theme value by allowlisted dotted path, e.g. `"sound.pack"` (forks a built-in into "Custom"; see §8) |
| `ClassicyDesktopChangeFont` | `{ fontType, font }` or `{ family, font }` | Set a core typography family (`ui`, `body`, `header`, `mono`, `digital`, `uiSmall`, `appleGuideBody`), or the stack of a package font the active theme holds (`typography.families`; forks a built-in into "Custom"; see §8, "Package font families") |
| `ClassicyDesktopChangeFontSize` | `{ fontType, fontSize }` or `{ family, fontSize }` | Set a core typography size, or a package font's size, 8–72 px (refused with a warning otherwise) |
| `ClassicyDesktopLoadThemes` | `{ availableThemes: ClassicyTheme[] }` | Replace the theme list. Each entry is validated against `ClassicyThemeSchema` like an import (`readClassicyLoadedThemes`; see §8 "Theme files"): missing metric groups are filled, a missing `package` becomes `"platinum"`, undeclared keys are stripped and a registered wallpaper is held by its filename. An invalid entry (a font size outside 8–72, a bad color, an unsafe `backgroundImage`, a non-object) is dropped with a `ClassicyDesktopManager` warning naming its id or index and its first issue; if no entry is valid, the list is left unchanged (one more warning). A theme for an unregistered package is kept |
| `ClassicyDesktopImportTheme` | `{ theme: ClassicyTheme }` | Add a (schema-validated) theme to `customThemes` with a fresh id and activate it. A theme whose `package` is not registered (Platinum included: no package counts as installed until it registers) is refused with a `ClassicyAppearance` warning and `Desktop.errorDialog` `{ title: "Appearance", message }` (see §8 "Theme files") |
| `ClassicyDesktopChangeBackground` | `{ backgroundImage }` | Set wallpaper; a registered wallpaper (its filename, `<package>\|<file>` or its source) is stored by filename when it is the theme's package's, or Platinum's and the theme's package has no file of that name, else as `<package>\|<file>` (`portableClassicyWallpaper(value, theme.package)`; never decided by the active package). A relative or unknown value renders no image; the Desktop tab's Picture field accepts only absolute http(s) URLs (`isClassicyBackgroundPictureUrl`) |
| `ClassicyDesktopSetBalloonHelp` | `{ disableBalloonHelp: boolean }` | Toggle balloon help globally |
| `ClassicyDesktopSetAppMenuName` | `{ showName: boolean }` | Show the front application's name in the Application menu's title, or its icon alone, for every application (`System.Manager.Desktop.appMenuShowsName`, persisted; absent, shown). The title's grip sets it (§4.12, "The Application menu's title"); a package that draws the title as its icon alone (System 7) draws it so either way |
| `ClassicyDesktopSetDoubleClickTitleToCollapse` | `{ doubleClickTitleToCollapse: boolean }` | Toggle whether double-clicking a window's title bar collapses it (`System.Manager.Desktop.doubleClickTitleToCollapse`, default `true`; the Appearance control panel's checkbox) |
| `ClassicyDesktopSetScrollArrows` | `{ arrows: "single" \| "together" \| "double" }` | Store the person's scroll arrow layout (`System.Manager.Appearance.scrollArrows`, persisted): one arrow at each end of a bar, both at one end, or a pair at each end. It also sets `smartScrolling`, `false` for `"single"` and `true` for the other two. The active package draws the choice when its `layout.scrollBar.arrows` lists it, else its own first layout (§8, "Layout declarations"). Any other value is ignored. The Appearance control panel's "Scroll arrows:" pop-up. A `defaultState` (§1, "ClassicyAppManagerProvider props (root provider)") may name `scrollArrows` alone and gets the `smartScrolling` that goes with it; one that sets both, or code that writes the store itself, keeps the two in step |
| `ClassicyDesktopSetSmartScrolling` | `{ smartScrolling: boolean }` | The older form of the same preference (`System.Manager.Appearance.smartScrolling`, default `true`): `true` also stores `scrollArrows` `"together"`, `false` `"single"`. A saved state with no `scrollArrows` is read from this boolean, and so is one in which the two disagree (an earlier version changed the boolean alone): `false` is `"single"`, `true` beside a stored `"single"` is `"together"`. `classicyScrollArrowsChoice(appearance)` gives the choice. A non-boolean payload is ignored |
| `ClassicyDesktopChangeUiScale` | `{ uiScale: number }` | Set the whole-interface scale factor (`System.Manager.Desktop.uiScale`, a number 1–1.5, default `1`; the desktop root is drawn at this CSS `zoom`, so everything grows together, and it is published as `--classicy-ui-scale`; the Appearance control panel's Interface scale pop-up, #365). Out-of-range or non-number payloads are ignored |
| `ClassicyDesktopChangeAlertSound` | `{ alertSound: string }` | Set the default alert sound (a `ClassicyAlert*` key) |
| `ClassicyDesktopChangeAlertVolume` | `{ alertVolume: number }` | Set the alert level, 0–100 (clamped, rounded; non-finite ignored) |

Helper functions (exported, callable inside custom handlers): `openApp`
(`(ds, id, name, icon, { document?, windows?, forOwnWindow? }?)`: a plain
open of an app running with a window open only brings it forward
(`focusApp`), otherwise it reopens every window the app closed that is
mounted, and of a running app left with no window open counts a reopen for
`ClassicyApp`'s `onReopen`; a document open reopens and fronts only the
document's windows (`${id}_file_${document}`, `classicyDocumentWindowId`,
and `windows`), one already open behind another of the app's windows
included, holds a launch to the same rule, and remembers `document` under
Recent Documents, §11 "Recent Items"; `forOwnWindow`, a plain open made for
a document whose window the kernel cannot name, counts no reopen),
`closeApp` (quit: closes the windows and the documents, `data.openFiles`
and what the app's quit handler closes), `focusApp` (4.0 removed its `activateApp` alias), `deFocusApps`, `focusWindow`,
`loadApp`, `getDefaultAppForFileType`, `pickSuccessorApp`,
`dispatchToPlugin(ds, prefix, action)` (cross-app orchestration without a
direct import; it carries no trust and always reduces as **trusted**, so never
use it for work done on behalf of an untrusted action: reduce that through
`classicyDesktopStateEventReducer(ds, next, trust)` instead). Payload
type-guard predicates (`hasApp`, `hasWindow`, `hasPath`, `hasUrl`, …) are
exported from the action-predicates module.
