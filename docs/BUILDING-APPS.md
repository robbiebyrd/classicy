# Building a Classicy App

This guide teaches you to write an application for a Classicy desktop. It is
written for a person building their first one. You need to know React and
TypeScript; you do not need to know how Classicy works inside.

Sections 1 to 3 get you to a running app: what an app is, the smallest one
that works, and how a real one is laid out on disk. Sections 4 to 19 take
one feature each (windows, menus, files, sound and so on). Each says what
the feature is and when you would use it before it shows the code. Sections
20 and 21 cover testing and a checklist to run before you ship.

This document is the narrative version. When you want every prop and every
export in one flat list, use the
[API reference, `AGENT-REFERENCE.md`](AGENT-REFERENCE.md). It is written
for coding agents, so it is complete rather than gentle; this guide links
into it wherever it holds more detail.

**Starting from nothing?** Run `npm create classicy@latest my-app`. It makes
a Vite, React and TypeScript project with Classicy installed, the looks you
choose, and a starter app in `src/HelloApp/` laid out as this guide
describes.
[create-classicy's README](https://github.com/robbiebyrd/classicy/blob/main/packages/create-classicy/README.md)
lists every option.

**Adding Classicy to an app you already have?** Read
[Hosting Classicy](HOSTING.md) first. It covers installing the packages and
setting up your bundler.

**Contents**

1. [What an app is](#1-what-an-app-is)
2. [Hello, world](#2-hello-world)
3. [The four-file pattern](#3-the-four-file-pattern)
4. [Apps](#4-apps)
5. [Windows](#5-windows)
6. [App State](#6-app-state)
7. [Register an App](#7-register-an-app)
8. [Reducers](#8-reducers)
9. [Menus](#9-menus)
10. [Icons](#10-icons)
11. [Files](#11-files)
12. [Dialogs and alerts](#12-dialogs-and-alerts)
13. [Balloon help](#13-balloon-help)
14. [Sound](#14-sound)
15. [Analytics](#15-analytics)
16. [Extensions](#16-extensions)
17. [Global shortcuts](#17-global-shortcuts)
18. [Control Strip modules](#18-control-strip-modules)
19. [Persistence](#19-persistence)
20. [Testing](#20-testing)
21. [Checklist and known traps](#21-checklist-and-known-traps)

---

## 1. What an app is

To the person using a Classicy desktop, an app is a program: it has an icon
they can open, one or more windows, and menus that appear while it is in
front. Finder, SimpleText and the control panels that ship with Classicy
are all apps, built the same way yours will be.

To Classicy, an app is three things at once, tied together by one id:

| Layer | What it is | Where it lives |
|---|---|---|
| **Component** | A React component that renders `<ClassicyApp>` and some `<ClassicyWindow>` children. This is what you see. | `MyApp.tsx` |
| **Store entry** | The app's record in the store, the one place Classicy keeps what the desktop knows. The record is at `System.Manager.Applications.apps["MyApp.app"]` and holds the window list, open/focus flags, and a free-form `data` bag for your own state. | Zustand store |
| **Manifest** | A `registerApp({ … })` call that tells the rest of the system about the app: its description, its action prefix, its reducer, its actions, and the schema of its `data`. | `MyAppContext.ts` |

You always write the component and the manifest. You write a reducer, the
function that changes your app's `data` in the store, only when the app
needs to keep state that must survive a reload.
[Section 6](#6-app-state) covers the store,
[section 7](#7-register-an-app) the manifest and
[section 8](#8-reducers) reducers.

Your app runs when you render it inside `<Classicy>`, the one root tag,
which draws the desktop:

```tsx
<Classicy>
    <MyApp />
</Classicy>
```

`<Classicy>` is two components in one tag. The outer one is
`<ClassicyAppManagerProvider>`, which holds the store, sound and analytics.
Inside it is `<ClassicyDesktop>`, which draws the desktop. `<Classicy>`
takes both components' props.

The two components are still exported, and nesting them yourself is the same
thing written out. Do that only when something of your own must sit between
them.

`ClassicyDesktop` renders your children after its own parts: the menu bar,
the bundled apps, and the desktop icons. Nothing else is required to make
the app appear. Mounting `<ClassicyApp>` registers the app, adds its desktop
icon, and adds it to the Applications folder.

Two rules apply to that root tag:

> **Import an Appearance Package at your app's entry.** An Appearance
> Package is a look the desktop is drawn in. Three ship with Classicy:
> Platinum (Mac OS 8), System 7 and Windows 98. The core draws no desktop
> without one. With none registered, `ClassicyDesktop` shows a "No
> Appearance Package is loaded" message and mounts none of its children,
> your app included. Import at least one, once, before you render: for
> example, `import '@classicy/appearance-platinum'`. Tests that render a
> desktop need the same import in their setup file.
> [The installation reference](reference/01-installation-and-setup.md) has
> the whole setup.

> **Mount `ClassicyDesktop` eagerly** (`Classicy` always does).
> Do not lazy-load it. A desktop that mounts a tick after
> `ClassicyAppManagerProvider` corrupts the manager's state: early
> dispatches reach a reducer whose state the desktop has not seeded yet,
> and every later dispatch throws.

---

## 2. Hello, world

The smallest app is one component. It needs four things: an id, a name, an
icon, and a window.

```tsx
import { ClassicyApp, ClassicyWindow, ClassicyButton } from '@classicy/classicy'
import appIcon from './my-app.png'

export default function MyApp() {
    return (
        <ClassicyApp id="MyApp.app" name="MyApp" icon={appIcon} defaultWindow="myapp_main">
            <ClassicyWindow
                id="myapp_main"
                appId="MyApp.app"
                title="My App"
                icon={appIcon}
                initialSize={[400, 300]}
                initialPosition={["center", "center"]}
            >
                <ClassicyButton onClickFunc={() => alert('Hi')}>Click me</ClassicyButton>
            </ClassicyWindow>
        </ClassicyApp>
    )
}
```

What each part is for:

- `ClassicyApp` is the app. Its `id` is how code finds it, its `name` is
  what people read, and its `icon` is what they open. `defaultWindow` names
  the app's main window. [Section 4](#4-apps) has every
  prop.
- `ClassicyWindow` is one window. Its `id` must be unique across the whole
  desktop, and `appId` ties it to its app. `initialSize` and
  `initialPosition` say where it first opens.
  [Section 5](#5-windows) has every prop.
- `ClassicyButton` is an ordinary control. Anything you render inside the
  window is its content.

With nothing more written, that app already has:

- a desktop icon and an entry in the Applications folder;
- a window the person can drag and resize, with close, zoom and collapse
  controls (Windows 98 draws them as Close, Maximize and Minimize);
- window sounds and theming, both from the active Appearance Package;
- persistence of its window position across reloads.

An entry in the system menu, which Platinum and System 7 draw as the Apple
menu, is not automatic. Pass `addSystemMenu` for one
([section 4](#4-apps)).

### App id and app name

An app has two names for itself. The id is how code finds it, and the name
is what people read. Both have rules, because Classicy builds other things
from them.

- **The id ends in `.app`.** Every bundled app follows this (`Finder.app`,
  `SimpleText.app`), and a test pins it. One id is special: `"Finder.app"`
  is hard-coded as the menu-bar fallback.
- **The name is the internal name.** It is the app's own name, shown unless
  the active Appearance Package says otherwise. It is also load-bearing,
  because Classicy builds action types from it. (An action type is the
  string that names a change to the store;
  [section 6](#6-app-state) explains them.)
  - Finder builds the generic action type
    `` `ClassicyApp${app.name}OpenFile` `` from the stored name, verbatim,
    to ask your app to open a file. An OpenFile your manifest declares is
    used instead.
  - `ClassicyApp` builds `` `ClassicyApp${name}CloseFile` `` from the prop.

  A name with a space produces an action type with a space in it, which
  will not match your registered prefix. **Prefer a single word for
  `name`.**
- **A package may display another name.** An Appearance Package can show
  your app under another name or icon, by its id (`apps["MyApp.app"]`).
  Windows 98, for example, shows HyperCard as ToolBook. Your action types,
  Finder's OpenFile routing and every store record keep this one; only what
  is drawn changes. You need do nothing for it, unless your app draws its
  own name
  ([section 4, "Display overrides: what your app must do"](#display-overrides-what-your-app-must-do))
  or builds something from a name. The full
  rules are in
  [AGENT-REFERENCE §8, "App display overrides"](reference/08-02-appearance-packages.md#app-display-overrides).

---

## 3. The four-file pattern

An app with state of its own, or more than a window or two, outgrows one
file. Splitting it the same way every time keeps each file to one job. A
non-trivial app is normally four files:

```
src/Applications/MyApp/
├── MyApp.tsx          # component: ClassicyApp + windows + menus
├── MyAppContext.ts    # reducer + zod schemas + registerApp (module side effect)
├── MyApp.module.scss  # styles
└── my-app.png         # icon
```

The component file draws the app. The context file holds everything the
rest of the system needs to know about it: its reducer, the schemas of its
data (written with zod, a validation library) and the `registerApp` call
that is its manifest.

`MyApp.tsx` imports `MyAppContext.ts` for its side effect:

```tsx
import './MyAppContext'   // runs registerApp() at module load
```

One rule comes with the pattern:

**Register the manifest at module load, not at mount.** `registerApp` must
run as a module side effect, which is why the import above has no names:
loading the file is what registers the app. If the module is never pulled
into the import graph, nothing is registered. `dispatchToPlugin` then logs
`No handler registered for prefix`, and every action for the app silently
falls through.

---

## 4. Apps

`ClassicyApp` is the container every app is wrapped in. It draws nothing of
its own. Its job is to tell the desktop that the app exists: it registers
the app, gives it an icon and a place in the Applications folder, and
renders the app's windows (its children) while the app is open.

You use one `ClassicyApp` per app, at the top of the app's component. The
props say what kind of app it is: whether it has a desktop icon, whether it
runs in the background, which files it opens. These are its props:

```ts
interface ClassicyAppProps {
    id: string
    name: string
    icon: string
    defaultWindow?: string
    showDesktopIcon?: boolean
    showInApplicationsFolder?: boolean
    desktopIconBalloonHelp?: string | ClassicyIconBalloonHelp
    addSystemMenu?: boolean
    extension?: boolean
    globalShortcuts?: ClassicyGlobalShortcut[]
    bootIcon?: boolean | string
    debug?: boolean
    handlesFileTypes?: ClassicyFileSystemEntryFileType[]
    handlesOwnFiles?: boolean
    contextMenu?: ClassicyMenuItem[]
    quitMenuItem?: boolean | { keyboardShortcut?: string | false }
    children?: ReactNode
}
```

The table gives what each prop does and what happens when you leave it out.
A dash means there is no default. The
[app reference](reference/03-building-an-app.md) lists every prop,
including the few this guide leaves to later sections.

| Prop | Default | Purpose |
|---|---|---|
| `id` | — | Unique app id. Convention: `MyApp.app`. |
| `name` | — | Internal name, and the display name unless a package overrides it. Classicy builds file-open action types from it, so prefer one word. |
| `icon` | — | Icon URL. Required even for extensions, which never render it. |
| *(display overrides)* | — | Not a prop. An Appearance Package may show your app under another name, icon and description. See the note below. |
| `defaultWindow` | — | The app's main window, by id. It enables focus restore. See the note below. |
| `showDesktopIcon` | `true` | Draw an icon on the desktop. |
| `showInApplicationsFolder` | `true` | List the app in the derived Applications folder. Independent of the above. |
| `desktopIconBalloonHelp` | manifest `description` | The help text shown for the desktop icon. See the note below. |
| `addSystemMenu` | — | Add the app to the system menu. Forced off for extensions. See the note below. |
| `extension` | `false` | Background app: always open, no icon, no focus, no system-menu entry ([section 16](#16-extensions)). |
| `globalShortcuts` | — | Honored **only** when `extension` is set. |
| `bootIcon` | — | Show an icon in the startup parade, the icons drawn while the desktop starts. `true` uses the app icon; a string uses that icon. An `extension` parades already; `false` keeps it out. |
| `debug` | `false` | Render a JSON-tree debugger window over the app's store entry. |
| `handlesFileTypes` | — | File types Finder should route to this app. |
| `handlesOwnFiles` | `false` | Suppress the automatic file windows and render your own. |
| `contextMenu` | — | Right-click menu for every window of this app, unless a window overrides it. |
| `quitMenuItem` | `true` | The automatic File ▸ Quit ([§9, "Quitting"](#quitting)). `false` adds none; `{ keyboardShortcut }` sets its chord in every package (`false`: none). Extensions never get one. |

Children render only when the app is open.

Notes on the table:

- **Display overrides.** An Appearance Package's `apps[id]` may show
  another `name`, `icon` and balloon `description` for your app wherever it
  is drawn. The props stay the internal identity and the default. Text your
  app draws that names the app reads
  `useClassicyAppIdentity(id, { name, icon })`;
  ["Display overrides: what your app must do"](#display-overrides-what-your-app-must-do),
  below, has the details.
- **`defaultWindow`.** When the app is focused but none of its open windows
  is, the most recently focused one is refocused (this window if none has
  been).
- **`desktopIconBalloonHelp`.** A bare string is titled with the name the
  icon shows. Pass it only for copy of your own. Given, it beats a
  package's `description`. Omitted, the icon shows the package's
  `description`, else the manifest's
  ([section 7](#7-register-an-app)), resolved at render.
  [Section 13](#13-balloon-help) explains balloon help.
- **`addSystemMenu`.** The system menu is the desktop's own menu, where
  things that are always at hand are listed. Platinum and System 7 draw it
  as the Apple menu. Windows 98 has no such menu: there, an app with a
  system-menu entry is listed under Start ▸ Settings ▸ Control Panel,
  unless it is in the Applications folder, which Windows 98 shows under
  Start ▸ Programs.

### Three canonical shapes

Most apps are one of three kinds, and each kind is a combination of the
props above. Pick the one that matches what the person using the desktop
should see.

**Standard app**: desktop icon, Applications entry, its own File menu.
This is a program the person opens from its icon, such as SimpleText:

```tsx
<ClassicyApp
    id={appId}
    name={appName}
    icon={appIcon}
    defaultWindow="myapp_main"
    addSystemMenu={false}
>
```

**Control panel**: a system-menu entry and no desktop icon. This is a
small settings window the person reaches from the system menu (the Apple
menu, under Platinum and System 7):

```tsx
<ClassicyApp
    id={APP_ID}
    name={APP_NAME}
    icon={appIcon}
    defaultWindow={WINDOW_ID}
    showDesktopIcon={false}
    addSystemMenu={true}
>
```

**Background extension**: no window, no icon, runs from boot. This is code
that works unseen, such as a bridge, a listener or a poller
([section 16](#16-extensions)):

```tsx
<ClassicyApp id={appId} name={appName} icon={appIcon} extension addSystemMenu={false}>
```

### What mounting does

You rarely need this list. It is here for when you are working out why an
icon or a menu entry did or did not appear. `ClassicyApp` tells the desktop
about the app by dispatching actions, which are messages to the store
([section 6](#6-app-state)). On mount, `ClassicyApp`
dispatches, in order:

1. `ClassicyAppLoad`: creates or refreshes `apps[id]`, storing `contextMenu`
   and refreshing `name` and `icon` from the props (never a package's
   override).
2. `ClassicyDesktopAppMenuAdd` / `…Remove`: per `addSystemMenu`.
3. `ClassicyDesktopIconAdd` with `kind: "app_shortcut"`, or
   `ClassicyDesktopIconRemove` when both icon surfaces are off. The removal
   matters: icons persist to `localStorage`, so a stale icon would otherwise
   survive.
4. `ClassicyBootParadeIconAdd`: when `bootIcon` is set.
5. `ClassicyAppRegisterFileTypes`: when `handlesFileTypes` is set.
6. `ClassicyShortcutRegister` per entry: extensions only.

One thing to watch for: `contextMenu` is deliberately **excluded** from the
effect's dependencies, so an inline array literal does not re-fire the
effect.

### Alias badging

An app's desktop icon is a shortcut to the app, not the app itself, and it
is drawn as one. Every icon `ClassicyApp` registers has kind `app_shortcut`,
so it renders the package's alias badge over its bottom-left corner:
the Mac OS 8 alias arrow under Platinum, the shortcut overlay under Windows
98. Platinum and System 7 also italicize its label, as Mac OS does an
alias's; Windows 98 leaves it upright.

System kinds (`drive`, `trash`, `directory`, `file`, `icon`) get neither.
You have nothing to do for any of this.

### Display overrides: what your app must do

An Appearance Package can show your app under another name, icon and balloon
copy (`apps[id]`). Windows 98, for example, shows SimpleText as Notepad and
HyperCard as ToolBook, so each desktop uses the names its people expect.

The shell does the rest by itself. The desktop icon, the Applications or
Extensions entry, the App Switcher, the system menu, the About box, the
startup parade and a Control Strip module you own with `appId` all follow
the package, with no code in your app.

Your app has work to do only where it draws or builds from its own name:

- **Text that names the app** (a window title that is the app name, a proxy
  icon that is the app icon, an "Open … Control Panel" item) reads the display
  identity:

  ```tsx
  const identity = useClassicyAppIdentity(appId, { name: appName, icon: appIcon })
  <ClassicyWindow title={identity.name} icon={identity.icon} /* … */ />
  ```

  Pass the internal `appName`/`appIcon` everywhere else: `ClassicyApp`,
  `useClassicyAboutMenu`, `quitMenuItemHelper`, `ClassicyAppOpen` payloads.
- **Action types, paths and lookups** never use a displayed name. Write your
  action types as literals (`"ClassicyAppMyAppCloseFile"`), not
  `` `ClassicyApp${appName}CloseFile` ``.
- **Your About item** keeps the id `useClassicyAboutMenu` gives it,
  `${appId}_about`, and a title in the internal name: its plain "About", or
  `` `About ${appName}` `` when you retitle it. Stored menus never hold a
  display name. The menu bars then retitle it when they draw it:
  - A window's own menu bar retitles the item "About <display name>" only
    when it finds `${appId}_about` titled `` `About ${appName}` ``. Another
    id, or other wording, is drawn as stored.
  - The screen menu bar always titles the hoisted copy in the system menu
    "About <display name>". (Hoisting means the menu bar moves your About
    item out of your File menu and into the system menu;
    [section 9](#9-menus) explains it.)

---

## 5. Windows

`ClassicyWindow` draws one window: its title bar and the controls on it,
its scroll bars, and your content inside. The active Appearance Package,
the look the host loaded, decides how each of those is drawn, so the same window looks at home on
every desktop. Classicy also keeps track of the window for you: where it
is, whether it is open, and which window is in front.

Every window belongs to an app, so a `ClassicyWindow` is always a child of a
`ClassicyApp`. An app with nothing to show has none.

The table lists the props most apps set, with what each does when you leave
it out. A dash means there is no default. A few more exist for special
cases; the [windows reference](reference/04-01-windows.md) lists every one,
with each package's behavior in full.

| Prop | Type | Default | Purpose |
|---|---|---|---|
| `id` | `string` | — | Window id, unique **across the whole store**. |
| `appId` | `string` | — | Owning app id. |
| `title` | `string` | `""` | Title-bar text. Sent to analytics verbatim. |
| `icon` | `string` | none | An icon in the title bar. Pass one only for a window that represents an item. See the note below. |
| `hideIcon` | `boolean` | `false` | Hide the title-bar icon. |
| `hidden` | `boolean` | `false` | Render but do not show. |
| `closable` | `boolean` | `true` | Draw the window's close control. |
| `zoomable` | `boolean` | `true` | Draw its zoom control, which Windows 98 draws as Maximize. |
| `collapsable` | `boolean` | `true` | Draw its collapse control. See the note below. |
| `resizable` | `boolean` | `true` | Let the person resize the window. See the note below. |
| `scrollable` | `boolean \| "whenCapped"` | `true` | Give the content region scroll bars. See the note below. |
| `fitsScrollBars` | `boolean` | the package's | Keep both scroll bars drawn while the content fits. The default is the package's `layout.scrollBar.fitsBars` for a resizable document window. Movie Player and Picture Viewer pass `false`. |
| `growable` | `boolean` | — | Let content drive the window size. |
| `modal` | `boolean` | `false` | Modal dialog. Destroyed on unmount, so each open takes focus. |
| `defaultWindow` | `boolean` | `false` | Mark this as the app's default window. |
| `initialSize` | `[dim, dim]` | `[350, 0]` | `number`, `"50%"`, or `0` for auto. |
| `initialPosition` | `[x, y]` | `[110, 110]` | Where the window first opens. See the note below. |
| `minimumSize` | `[dim, dim]` | `[300, 0]` | Resize floor. |
| `header` | `ReactNode` | — | Fixed header strip above the content region. |
| `headerVariant` | `"standard" \| "list"` | `"standard"` | `"list"` drops the header's bottom separator. |
| `placard` | `ReactNode` | — | Status region at the bottom-left, left of the horizontal scroll bar. |
| `appMenu` | `ClassicyMenuItem[]` | — | The menus shown while this window is focused ([section 9](#9-menus)). **Memoize it.** |
| `contextMenu` | `ClassicyMenuItem[]` | app's menu | Right-click menu for this window. |
| `windowType` | `"document" \| "utility" \| "popup"` | `"document"` | `"utility"` makes the window a tool palette, `"popup"` a pop-up window. See the note below. |
| `alwaysOnTop` | `boolean` | `false` | Utility only. Float above every app's windows. |
| `zoomMode` | `"full" \| "horizontal" \| "vertical"` | `"full"` | Which axes the zoom control affects. |
| `contentFrame` | `boolean` | `false` | A 2px frame around the contents, drawn active or inactive. It marks a modeless dialog. |
| `backgroundColor` | `string` | theme | Any CSS color, including `var(--…)`. |
| `dimContents` | `boolean` | `true` | Picks the class an inactive window's contents carry. See the note below. |
| `analyticsPath` | `string` | derived | Override the generated pageview path. |
| `analyticsExclude` | `boolean` | — | Emit no pageview at all. |
| `clickThrough` | `string` (CSS selector) | — | Elements whose first click also acts while the window is inactive. See the note below. |
| `zoomIconPath` | `string` | — | A folder's or drive's path: closing the window zooms back to that icon (["Opening a window from an icon"](#opening-a-window-from-an-icon), below). |
| `taskbarButton` | `boolean` | `true` | Windows 98's taskbar only: `false` gives the window no taskbar button (a secondary window, such as a preferences window). |
| `contextHelp` | `boolean` | `false` | Windows 98 only: draw the title bar's "?" (What's This?) box on a modeless window whose controls are described. |
| `onCaptionClose` | `() => void` | — | Windows 98 only: what the Close box of a `modal` that is not `closable` runs (its Cancel); without it that box is drawn unavailable. |
| `initialFocusRef` | `RefObject<HTMLElement \| null>` | — | Element focused when the window becomes the focused window (unless focus is already inside it), so its keyboard navigation works without a click. A modal's focus trap starts there instead. |
| `onCloseFunc` | `(id) => void` | — | Runs after a close is allowed. |
| `onBeforeClose` | `(id) => boolean \| Promise<boolean>` | — | Close veto. Return `false` to cancel. |
| `type` | `string` | `"default"` | Free-form class hook. |

Notes on the table:

- **`icon`.** Pass one only for a window that represents an item (a folder,
  disk or document); an application's or control panel's window has none.
  Mac OS 8.5 calls this the proxy icon, and draws them this way.
- **`collapsable`.** Collapsing gets a window out of the way without
  closing it. Platinum and System 7 roll the window up into its title bar,
  which Mac OS calls a windowshade. Windows 98 minimizes it to the taskbar.
- **`resizable`.** Platinum and System 7 draw a grow box in the window's
  bottom-right corner for the person to drag. Windows 98 also sizes a
  resizable window from any edge or corner.
- **`scrollable`.** When Classicy gives a window scroll bars it gives both,
  never one alone. Pass `false` when the content scrolls itself, as a
  full-window `<textarea>`, a `ClassicySplitView` or a pan surface does, or
  it gets a second set of bars. `"whenCapped"` gives no scrolling at the
  window's own size, and scroll bars only while the desktop holds the
  window smaller. About This Computer uses it.
- **`initialPosition`.** Each of x and y is a `number`, or a named place:
  `"left"`/`"center"`/`"right"` for x and `"top"`/`"center"`/`"bottom"` for
  y, measured against the desktop the window opens in. y also takes
  `{ bottom: n }` and three places named for dialogs: `"alert"`,
  `"finderAlert"` and `"standardFile"`. The
  [windows reference](reference/04-01-windows.md) says where each one puts
  the window.
- **`windowType`.** A tool palette floats beside the document windows it
  works on. `"utility"` renders a tool-palette crosshatch drag region in
  place of a full title bar; under Windows 98 it is a small caption that
  carries the window's title. Under a package that draws small scroll bars,
  such as Platinum, a palette gets them unless you pass
  `scrollBarSize="normal"` (the [windows reference](reference/04-01-windows.md)
  has the prop).
  `"popup"` docks the window at the desktop's bottom edge behind a tab,
  under a package that draws pop-up windows
  ([AGENT-REFERENCE §4.1, "Pop-up windows"](reference/04-01-windows.md#pop-up-windows)
  also says how to let a person free and dock it).
- **`dimContents`.** It picks which class an inactive window's contents
  carry, `classicyWindowContentsDimmed` or
  `classicyWindowContentsNotDimmed`, for a package to style. No shipped
  package fades inactive contents.
- **`clickThrough`.** Normally the first click in an inactive window only
  brings it forward, and its contents hear nothing. Elements this selector
  matches act on that first click too. Finder passes its icons.

### Sizing idioms

A window's size and place are given as pairs, width then height and x then
y. Each value is a number of pixels, a percentage, or `0` to let the
content decide. These are the combinations you will use most:

```tsx
initialSize={[400, 300]}        // fixed
initialSize={["75%", "75%"]}    // proportional to the viewport
initialSize={["45%", 0]}        // proportional width, height from content
initialSize={[0, 0]}            // both from content (tool palettes);
minimumSize={[0, 0]}            // the two go together
initialPosition={["center", "center"]}
```

A window is never smaller than its `minimumSize`, which is `[300, 0]` when you
leave it out: 300 pixels wide at least. A palette narrower than that needs
`minimumSize={[0, 0]}`, or part of it is empty.

The size and place are only where the window starts. After that, the person
using the desktop decides, and Classicy remembers:

- A window is drawn where it was left, as far as a drag could have put it.
  That includes past an edge of the desktop and under the menu bar. (Mac OS
  8.1 keeps a window where it is let go.) Under a package with a taskbar,
  such as Windows 98, a window also stays above the taskbar.
- A window out of the pointer's reach, saved off the edge of a large screen
  say, is brought back into view on load and whenever the desktop resizes,
  so it comes back on a small one.

### Vetoing a close

Sometimes a window should not close yet: it holds unsaved work, say, and
you want to ask first. `onBeforeClose` lets you stop a close. Return `false`
(or a promise of it) and the window stays open.

The callback may return a promise, so an app can show a save-changes alert
and then decide:

```tsx
<ClassicyWindow
    id={winId}
    appId={appId}
    onBeforeClose={async () => {
        if (!dirty) return true
        return await confirmDiscard()   // your own alert
    }}
>
```

`onBeforeClose` runs before `onCloseFunc`, before the close sound, before
the analytics event, and before the `ClassicyWindowClose` dispatch. None of
those fire when the veto cancels.

### Window order and focus

On any desktop, one window is in front and takes the keyboard: it has the
focus. Classicy keeps the order for you. Windows stack by when they were
last opened or focused, and focus follows the same history, so a dialog an
app shows and hides needs no focus bookkeeping:

- **Opening a window brings it to the front.** That applies to a brand-new
  window and to one reopened after being closed earlier in the session,
  whether it was closed with its close control or by the app no longer
  rendering it. A persisted window re-registering after a page reload does
  not steal focus.
- **Unmounting a window closes it.** A non-modal window the app stops
  rendering (e.g. a Settings dialog's Cancel button) is marked closed,
  exactly as if its close control had been clicked.
- **Closing a window refocuses the one focused before it.** Focus passes to
  the app's most recently focused open window (utility palettes excluded).

To raise a window that is already open but sitting behind others, for example
when its menu command is chosen again, dispatch `ClassicyWindowFocus` for it.
That is safe in the same click that first renders the window.

### Opening a window programmatically

Usually a window opens because your app renders it. To open one from code
instead, for example from a menu command for a window that was closed,
dispatch two actions, open and then focus:

```tsx
dispatch({ type: "ClassicyWindowOpen",  app: { id: appId }, window: { id: windowId } })
dispatch({ type: "ClassicyWindowFocus", app: { id: appId }, window: { id: windowId } })
```

Both are needed. `ClassicyWindowFocus` does not clear a window's `closed`
flag, so focusing a closed window does nothing visible.

### Opening a window from an icon

Some desktops animate a window opening out of the icon the person
double-clicked. Under Platinum and System 7 a window opened from an icon
zooms out of it with Mac OS's zoom rectangles: outlines that grow from the
icon to the window.

For an icon of your own, you pass the icon's place along when you open the
window:

- An icon passes its rectangle on the open path, as a `ClassicyZoomOrigin`.
  You receive it in `ClassicyIcon`'s `onClickFunc(origin)` and in
  `ClassicyFileBrowser`'s `dirOnClickFunc(path, origin)` and
  `fileOnClickFunc(path, origin)`, by mouse or keyboard. `origin` is absent
  when there is none.
- Record it for the window just before you open it. Nothing goes in the
  store:

```tsx
<ClassicyIcon
    appId="Notes.app" name="note-1" icon={noteIcon} label="Note 1"
    onClickFunc={(origin) => {
        if (origin) noteClassicyWindowZoomSource("Notes.app", "note-1", origin)
        dispatch({ type: "ClassicyWindowOpen", app: { id: "Notes.app" }, window: { id: "note-1" } })
    }}
/>
```

`classicyZoomOriginOf(element)` makes an origin from any element of your own.
A window with `zoomIconPath` (a folder's or drive's path) zooms back to that
icon when it closes.
[AGENT-REFERENCE §4.1, "Zoom rectangles"](reference/04-01-windows.md#zoom-rectangles)
has the rest.

### Window ids must be unique per instance

A window's id is its key in the store
([section 6](#6-app-state)), and the store has one
record per id across the whole desktop. If a component that renders a window is itself
rendered more than once, derive the window id from the instance. A shared id
lets two instances collide in the store, and the first to unmount destroys
the other's entry.

```tsx
id={`myapp_rename_${documentId}`}   // not "myapp_rename"
```

---

## 6. App State

Classicy keeps everything the desktop knows in one place, the store: which
apps are open, where their windows are, which one is in front, and each
app's own data. The store is saved between visits, so what is in it
survives a reload ([section 19](#19-persistence)).

Your app works with the store in two ways:

- It **reads** the part it needs with a selector, a small function that
  picks a value out of the store. The component re-renders when that value
  changes.
- It **changes** the store by dispatching an action, an object whose `type`
  says what should happen. A reducer ([section 8](#8-reducers)) receives the
  action and makes the change.

Use the store for state that must survive a reload, or that the desktop or
another app needs to see. Ordinary React state is still right for
everything else, such as which tab of a dialog is showing.

The store is built on Zustand. The app slice is
**`System.Manager.Applications`** (not `.App`, a common slip). Each app's
record there has this shape:

```ts
interface ClassicyStoreSystemApp {
    id: string
    name: string
    icon: string
    windows: ClassicyStoreSystemAppWindows  // Record<windowId, window>
    open: boolean
    data?: Record<string, unknown>     // your app's state lives here
    focused?: boolean
    lastFocusedAt?: number
    lastAccessedWindowId?: string
    extension?: boolean
    debug?: boolean
    appMenu?: ClassicyMenuItem[]
    contextMenu?: ClassicyMenuItem[]
    handlesFileTypes?: ClassicyFileSystemEntryFileType[]
}
```

Most of the record is Classicy's to manage. The field that is yours is
`data`.

### Reading

To read from the store, call `useAppManager` with a selector. Always read
through a selector, and select as little as you can. Selecting the whole app
record makes the component re-render on every window interaction.

These selectors all read the same app. The comment on each says when it is
the right one:

```tsx
// whole record — use only when you genuinely need windows + data + flags
const appState = useAppManager((s) => s.System.Manager.Applications.apps[appId])

// just the data bag
const appData = useAppManager((s) => s.System.Manager.Applications.apps[appId]?.data)

// a boolean — cheapest, and stable across unrelated store writes
const isOpen = useAppManager((s) => s.System.Manager.Applications.apps[appId]?.open ?? false)

// "is running" for an extension, which has no windows
const isRunning = useAppManager((s) => appId in (s.System.Manager.Applications.apps ?? {}))
```

The store holds more than apps. Other useful slices:

```tsx
useAppManager((s) => s.System.Manager.Applications.focusedAppId === appId)
useAppManager((s) => s.System.Manager.DateAndTime.dateTime)
useAppManager((s) => s.System.Manager.Appearance.activeTheme.measurements.window.paddingSize)
useAppManager((s) => s.System.Manager.Desktop.disableBalloonHelp)
```

Outside React, read imperatively with `useAppManager.getState()`.

### Windows

Each app's record lists its windows, and you will sometimes want to ask
about one: is the inspector open, is any window open at all.

`apps[id].windows` is a record keyed by window id
(`ClassicyStoreSystemAppWindows = Record<string, ClassicyStoreSystemAppWindow>`;
each entry's `id` equals its key). Go through the helpers rather than
indexing it yourself. They accept a missing app, so a selector can pass
`apps[appId]` straight in:

```tsx
import { getAppWindow, listAppWindows } from "@classicy/classicy"

// one window's flag — a primitive, so the component re-renders only when it changes
const inspectorOpen = useAppManager((s) =>
    getAppWindow(s.System.Manager.Applications.apps[appId], "myapp_inspector")?.closed === false,
)

// any open window?
const anyOpen = useAppManager((s) =>
    listAppWindows(s.System.Manager.Applications.apps[appId]).some((w) => !w.closed),
)
```

The helpers are:

| Helper | Does |
|---|---|
| `getAppWindow(app, id)` | the window, or `undefined` |
| `listAppWindows(app)` | a fresh array of every window (insertion order) |
| `hasAppWindow(app, id)` | membership |
| `countAppWindows(app)` | number of registered windows, open or closed |
| `setAppWindow(app, window)` | insert or replace by `window.id` (reducers only) |
| `removeAppWindow(app, id)` | delete; returns whether it existed (reducers only) |
| `updateAppWindow(app, id, patch \| (w) => void)` | merge a patch or run a mutator (reducers only) |
| `mostRecentAppWindow(windows)` | highest `zOrder` of a list |

Two things to watch for:

- The write helpers mutate, so call them on the immer draft inside your
  event handler (your reducer).
- Decide on window data (`zOrder`, `default`, `closed`), never on list
  position: JavaScript lists integer-like keys (`"2"`) before all others.

### Dispatching

To change the store, get the dispatch function and call it with an action.
The action's `type` names the change, and its other fields carry the
details:

```tsx
const dispatch = useAppManagerDispatch()
dispatch({ type: "ClassicyAppMyAppSetMode", mode: "grid" })
```

`useAppManagerDispatch()` returns a module-level function, so it is referentially
stable and safe in dependency arrays. Outside React, import `dispatch` directly
from `@classicy/classicy`.

Dispatch takes an optional second argument, the trust level
(`"trusted"` by default). Trust matters only when the action came from
somewhere you do not control, such as a script inside a document. See
[AGENT-REFERENCE §6](reference/06-untrusted-actions.md#6-untrusted-actions-hypercard-script-safety)
for the untrusted-action rules.

### Action creators

An action creator is a function that builds an action for you. Export action
creators next to the reducer. They keep action types in one place and give
the call site a typed signature: the type string is written once, and a
wrong argument is caught when you compile.

```ts
export const myAppSetMode = (mode: string): ActionMessage =>
    ({ type: "ClassicyAppMyAppSetMode", mode })
```

### The one-shot command idiom

Sometimes one app needs to tell another to do something once: a remote
control changing the station on a player, or a deep link opening a
particular item. The obvious way, dispatching an event for the other app to
hear, fails when the receiving app is not mounted yet: nothing hears it.

Write the command into the store instead, where it waits. Put a command
with a monotonic sequence number into `data`, and have the receiver run it
once per new `seq`:

```ts
const nextSeq = (d: Record<string, unknown>) =>
    ((d.command as MyCommand | undefined)?.seq ?? 0) + 1

case "ClassicyAppMyAppTune":
    apps[appId].data = {
        ...appData,
        command: { seq: nextSeq(appData), kind: "tune", station: action.station },
    }
    return ds
```

The sequence number is what makes it one-shot. The receiver remembers the
last `seq` it ran, so re-rendering does not run the command again.

---

## 7. Register an App

A manifest is what your app tells the rest of the system about itself. The
desktop uses it to describe your app's icon. The store uses it to send your
app's actions to your reducer. Tools and scripts use it to find out what
your app can do.

You write it as one `registerApp` call, in the context file from
[section 3](#3-the-four-file-pattern), and it runs when that file loads.
One call declares everything the rest of the system needs to know about the
app:

```ts
registerApp({
    id: "MyApp.app",
    description: "One sentence saying what this app is for.",
    prefix: "ClassicyAppMyApp",
    handler: classicyMyAppEventHandler,
    actions: { /* … */ },
    state: MyAppDataSchema,
})
```

What each field is for:

| Field | Required | Purpose |
|---|---|---|
| `id` | yes | The app id. |
| `description` | yes | Human sentence. Becomes the desktop icon's balloon help by default, and feeds every discovery surface. |
| `prefix` | with `handler` | Action-type prefix routed to `handler`. |
| `handler` | with `prefix` | The reducer. |
| `actions` | no | Per-type `{ description, params?, scriptable? }`. |
| `state` | no | Zod schema of `apps[id].data`. Must be `z.looseObject`. |

Every app needs the first two. An app that keeps state adds `prefix` and
`handler` together, which route its actions to its reducer
([section 8](#8-reducers)). `actions` and `state` describe those actions and
that state, so that others can read them.

One thing to watch for: declaring `prefix` without `handler` (or the
reverse) logs a dev warning and registers **no** routing.

### Description-only manifests

An app with no reducer still registers a manifest. The description is the
balloon help for its desktop icon, the short text a person sees when they
ask what the icon is ([section 13](#13-balloon-help)), and there is no other
place to put it:

```ts
import { registerApp } from '@classicy/classicy'

registerApp({
    id: "MarketWatch.app",
    description: "Follow stock, index and bond markets.",
})
```

### Actions

The `actions` field lists the actions your app accepts, each with a
sentence saying what it does and, when it carries data, the shape of that
data. Nothing breaks if you leave an action out. Listing it is what lets a
tool or a script discover it and check what it sends.

```ts
actions: {
    ClassicyAppMyAppSetMode: {
        description: "Switch between list and grid presentation.",
        params: z.object({
            mode: z.enum(["list", "grid"]).describe("Presentation mode."),
        }),
    },
    ClassicyAppMyAppReset: {
        description: "Return every setting to its default.",
    },
}
```

- `params` is a zod schema for everything except `type`. (zod is the
  validation library Classicy uses to describe data.) It is optional: an
  action with no payload just omits it.
- `.describe()` on each field is what makes the action self-documenting.
- `scriptable: true` exposes the action to HyperCard stack scripts. A stack
  is a document that can carry scripts, and a script is code you did not
  write, so by default it may dispatch almost nothing. `scriptable`
  delegates to the untrusted-action allowlist and can never grant access
  past the kernel's guarded-route floor, the set of actions no script may
  ever dispatch.

### State schema

The `state` field describes your app's `data`: which fields it has and what
each means. Classicy uses it to check your data while you develop, and to
describe your app's state to tools.

```ts
export const MyAppDataSchema = z.looseObject({
    mode: z.enum(["list", "grid"]).optional().describe("Presentation mode."),
    selected: z.array(z.string()).optional().describe("Selected item ids."),
})
export type MyAppData = z.infer<typeof MyAppDataSchema>
```

Two hard rules:

- **`z.looseObject`, never `z.object`.** The kernel writes undeclared keys
  into `data` (the `openFiles` queue, for one), and a strict schema would
  reject legitimate state.
- **Every top-level field `.optional()`.** `data` is legitimately empty before
  the app's first action.

In development, every dispatch runs the owning app's data through its schema and
logs a warning on failure. It is **warn-only**: state is never rejected or rolled
back.

### Reading the registry

Everything you register can be read back. These functions are how the
desktop, a tool or your own code asks what an app is and what it accepts:

```ts
getAppManifest(appId)                    // the merged manifest, or undefined
listAppManifests()                       // every registered manifest
listScriptableActions()                  // every script-exposed action
getScriptableAction(type)
describeAppAction(appId, type)           // → { title, content }, balloon-ready
describeAppState(appId, "settings.skip") // dot-path into the state schema
parseAppData<MyAppData>(appId, raw)      // typed guard; undefined on failure
```

The one you will use most is `parseAppData`. It checks raw `data` against
your schema and hands it back typed, so `parseAppData` replaces hand-rolled
`isMyAppData()` functions:

```ts
const data = parseAppData<MyAppData>(appId, appState?.data) ?? {}
```

### Merging and prefix collisions

You may call `registerApp` more than once for the same app. Re-registering
the same id **merges additively**:

- a new prefix and handler are appended;
- the same prefix twice is a no-op;
- actions merge first-wins;
- the first `state` schema wins.

This is how one app can span two modules.

> **The prefix trap.** Classicy routes an action to exactly one handler: the
> **first registered prefix** that `action.type.startsWith()`. If module A
> registers `ClassicyAppPlaylist` and module B registers
> `ClassicyAppPlaylistEditor`, every `ClassicyAppPlaylistEditor…` action goes to
> A's handler, because A's prefix is a prefix of B's. Registering the same
> prefix twice does not help either: the registry keeps the first and drops the
> second without complaint. Pick prefixes that are not prefixes of each other,
> and add a test:
>
> ```ts
> it("registers no prefix that is a prefix of another", () => {
>     const overlaps = prefixes.flatMap((a) =>
>         prefixes.filter((b) => b !== a && b.startsWith(a)).map((b) => `${a} swallows ${b}`))
>     expect(overlaps).toEqual([])
> })
> ```

When one app spans two modules, only the primary module declares `state`:

```ts
// flightTrackerCommands.ts — secondary module
registerApp({
    id: "FlightTracker.app",
    description: "…",
    prefix: "ClassicyAppFlightRemote",
    handler: flightRemoteHandler,
    actions: { /* … */ },
    // State schema intentionally omitted: flightMapSettings.ts is the primary
    // module and its schema covers this data. First state schema wins.
})
```

`registerApp` is the only registration. 4.0 removed two older functions:

- `registerAppEventHandler`: pass `prefix` and `handler` to `registerApp`.
- `registerClassicyUntrustedActionAllowlist`: declare the action with
  `scriptable: true`.

The [4.0 release notes](RELEASE-NOTES-4.0.md#removed-deprecated-apis) list
everything that release removed.

---

## 8. Reducers

A reducer is the function that changes your app's part of the store. Every
action whose type starts with your manifest's `prefix` is sent to it. You
need one only when your app keeps state in the store; an app with a
description-only manifest has none.

A reducer takes the store and an action and returns the store. It runs
inside Immer, a library that lets you write changes as plain assignments,
so mutate the draft in place.

```ts
import type { ActionMessage, ClassicyStore } from '@classicy/classicy'

export const classicyMyAppEventHandler = (ds: ClassicyStore, action: ActionMessage) => {
    const apps = ds.System.Manager.Applications.apps
    if (!apps[appId]) return ds
    const appData = apps[appId].data ?? {}

    switch (action.type) {
        case "ClassicyAppMyAppSetMode":
            apps[appId].data = { ...appData, mode: action.mode }
            return ds

        case "ClassicyAppMyAppReset":
            apps[appId].data = {}
            return ds

        default:
            return ds
    }
}
```

The reducer above handles two actions. Each `case` changes
`apps[appId].data` and returns the store.

What to watch for:

- **Return `ds` from every branch,** including `default`. A reducer that returns
  nothing wipes the store.
- **Guard on the app existing.** The reducer can run before the component
  mounts. A reducer that must work before mount can call
  `loadApp(ds, id, name, icon)` itself. That is what the bundled Picture
  Viewer does.
- A reducer may write into **another** app's `data`. That is a legitimate way to
  build a cross-app bridge; just omit `state` from that manifest, since the
  handler does not own its own app's data.

### Action routing order

Every action passes through one function,
`classicyDesktopStateEventReducer`, which decides who handles it. You need
this list when an action of yours never reaches your reducer: something
earlier in the order took it. `classicyDesktopStateEventReducer` routes by
prefix, in this order:

1. Trust gate (untrusted actions are filtered here)
2. `ClassicyWindow*`
3. `ClassicyDesktopIcon*`
4. `ClassicyDesktop*`
5. `ClassicyBootParadeIcon*`
6. `ClassicyManagerDateTime*`
7. `ClassicyShortcut*`
8. **First registered plugin prefix** that the type starts with: your reducer
9. The generic `ClassicyApp*` handler (app open/close/focus, and the
   `…OpenFile` / `…CloseFile` fallbacks)
10. A `Unhandled action type` warning

An action type that starts with a prefix higher in the list, such as
`ClassicyWindow` or `ClassicyDesktop`, never reaches your reducer.

---

## 9. Menus

Every app has menus: the lists of commands a person pulls down to work with
it, such as File and Edit. Where they are drawn depends on the Appearance
Package. Platinum and System 7 draw one menu bar across the top of the
screen, which shows the menus of whichever window is in front. Windows 98
draws a menu bar inside each window. You write your menus once, and
Classicy draws them in the right place.

You give a window its menus through its `appMenu` prop, as a list of menu
items. Menu items are **plain data**, not components. Each one is an object
of this shape:

```ts
interface ClassicyMenuItem {
    id: string
    title?: string
    image?: string
    icon?: string
    disabled?: boolean
    checked?: boolean               // renders ✓ in the left gutter
    keyboardShortcut?: string
    nativeShortcut?: boolean        // browser handles it; do not intercept
    titleWidthSamples?: string[]    // reserve width for a title that changes
    link?: string
    event?: string
    eventData?: Record<string, unknown>
    onClickFunc?: () => void
    menuChildren?: ClassicyMenuItem[]
    className?: string
    part?: string                   // rendered as data-classicy-part, for theme packages
    balloon?: { title?: string; content: string; position?: ClassicyBalloonPosition }
}
```

Only `id` is required. The fields you will use most:

- `title` is the text shown, and `disabled` dims the item.
- `onClickFunc` runs when the item is chosen. Or give `event` and
  `eventData`, and choosing the item dispatches that action.
- `menuChildren` makes the item a menu of its own. At the top level that is
  a menu in the bar; lower down it is a submenu.
- `keyboardShortcut` is the key combination that chooses the item without
  opening the menu. Use Control (⌃) or Option (⌥) as the modifier, never
  Command: the browser keeps Command for itself.
- `checked` draws a check mark beside the item, for a setting that is on.

`{ id: "spacer" }` is the separator, the dividing line between groups of
items.

### An app menu

Here is a File menu with an About item, a Save command that is dimmed until
there is something to save, and a Status submenu with a check mark on the
current choice:

```tsx
const appMenu = useMemo(() => [{
    id: `${appId}_file`,
    title: "File",
    menuChildren: [
        { ...aboutMenuItem, title: `About ${appName}` },
        { id: "spacer" },
        {
            id: `${appId}_save`,
            title: "Save",
            keyboardShortcut: "S",
            disabled: !dirty,
            onClickFunc: save,
        },
        {
            id: `${appId}_status`,
            title: "Status",
            menuChildren: [
                { id: "st_draft", title: "Draft", checked: status === "draft",
                  onClickFunc: () => setStatus("draft") },
                { id: "st_pub", title: "Published", checked: status === "published",
                  onClickFunc: () => setStatus("published") },
            ],
        },
    ],
}], [aboutMenuItem, dirty, status])
// ClassicyApp ends this File menu with a divider and Quit (below).

<ClassicyWindow appMenu={appMenu} /* … */ >
```

The menu is rebuilt when `dirty` or `status` changes, which is how Save
dims and the check mark moves. Two rules come with it:

> **Memoize `appMenu`.** `ClassicyWindow` writes it to the store behind a
> structural signature guard. An inline array literal defeats the guard and has
> previously caused render loops. The same applies to `contextMenu` and
> help-menu arrays.

> **Omitting `appMenu` does not clear the menu bar.** The focus reducer falls
> back to the window's stored `menuBar`. A window that should have no app menu
> must pass an explicit empty structure, not nothing.

### Quitting

Quitting closes an app and all its windows. Every app gets a
**File ▸ Quit** item without writing one, titled and placed as the active
package expects.

`ClassicyApp` adds the item to each of its non-modal windows' `appMenu` and
to its `windowlessMenu`. It becomes the last command of the menu titled
File, after a divider. (Classicy finds that menu by an id ending `_file` or
by the title "File".) When the menus have no File menu, it adds a File menu
holding Quit alone, placed first.

The item's id is `${appId}_quit`, so the
shortcut registry, the Keyboard Shortcuts topic and the Keyboard control
panel find it like a bundled app's.

Each package titles the item in its own way:

| Package | Title | Keyboard equivalent | Access key |
|---|---|---|---|
| Platinum, System 7 | Quit | ⌥Q (Classicy's stand-in for ⌘Q, which the browser keeps) | none |
| Windows 98 | Exit (the window bar retitles it, at the end of File) | none (`layout.menu.quitShortcut: "none"`; Alt+F4 closes the window) | X |

You can change what you get:

- **Opting out.** `quitMenuItem={false}` adds nothing; the Finder does, since
  the Finder never quits. Extensions get none.
- **Your own chord.** `quitMenuItem={{ keyboardShortcut: "⌃Q" }}` gives the
  item that chord in every package; `{ keyboardShortcut: false }` gives it
  none anywhere.
- **Your own Quit item.** Menus that already hold a Quit item (an id ending
  `_quit`, or an item titled "Quit", at any depth) are left alone, so an app
  that places Quit elsewhere, or builds it with `quitMenuItemHelper`, keeps
  its own and gets no second one.
- **Modal windows' menus** are left as given, and so is an empty `appMenu`
  (`[]`, a window with no menus) or `windowlessMenu`: give a window at least
  `[{ id: `${appId}_file`, title: "File", menuChildren: [] }]` for a File menu
  holding Quit alone.

**Asking before quitting.** An app with unsaved work should ask before it
goes. The item quits through `requestClassicyAppQuit(appId)`
(`ClassicyAppQuit.ts`), never by dispatching `ClassicyAppClose` itself, and
that function first runs your app's **quit guard** if it has one. Register
the guard from an effect, and have it ask the user:

```tsx
useEffect(
    () =>
        registerClassicyAppQuitGuard(appId, async () => {
            if (!dirty) return true          // nothing to lose: quit
            return await askToSave()         // false keeps the app running
        }),
    [dirty],
)
```

How the guard and the functions around it behave:

- The guard resolves `true` to quit, `false` to keep running (the user chose
  Cancel). One that throws or rejects is a refusal, logged. It must always
  settle: one that never does holds its app's later quit requests until it
  is replaced or unregistered. One guard per app; a later one replaces it,
  and the returned function unregisters it.
- `requestClassicyAppQuit(appId)` runs the guard, then dispatches
  `ClassicyAppClose` only when it lets the app go, and resolves whether it
  quit. Call it from anything of your own that quits (a Quit button, a host
  asking the app to quit).
- `dispatch({ type: "ClassicyAppClose", app: { id } })`, and
  `quitAppHelper`'s action, quit **at once** and skip the guard: use them
  only when nothing can be lost.
- `quitMenuItemHelper(appId, appName, appIcon, accessKey?)` builds the same
  item by hand (id `${appId}_quit`, title Quit, quitting through
  `requestClassicyAppQuit`); add your own `keyboardShortcut`. Before 4.0 it
  dispatched `ClassicyAppClose` and skipped the guard.

SimpleText's guard asks to save each unsaved document, HyperCard's each
unsaved stack.

### Menu helpers

These functions build the standard items for you, so they are titled and
wired the same way in every app:

```ts
quitAppHelper(appId, appName, appIcon)                    // → ActionMessage (quits at once, no guard)
quitMenuItemHelper(appId, appName, appIcon, accessKey?)   // → ClassicyMenuItem (quits through the guard)
closeWindowMenuItemHelper(id, onClickFunc)
closeAllWindowsMenuItemHelper(id, onClickFunc)
```

The two quit helpers differ in one way that matters: only
`quitMenuItemHelper` runs the quit guard described above.

### Menu hooks

These hooks build the menus and behavior that most apps share: an About
item and its window, closing a window, the Help menu and a standard Edit
menu.

```ts
useClassicyAboutMenu(appId, appName, appIcon)  // → { aboutMenuItem, aboutWindow }
useClassicyWindowClose(appId)                  // → (windowId, appCleanupAction) => void
useClassicyHelpMenu(appId, items)              // items MUST be memoized
useClassicyEditMenu(idPrefix)                  // → a standard Edit menu item
```

The rest of this section takes them in turn.

**Help.** `useClassicyHelpMenu` is the way to add help items. They join
the one standard Help menu, after the system's own items such as
Show/Hide Balloons and Keyboard Shortcuts. A top-level "Help" menu in your
`appMenu` is folded into that same menu, after the items you registered, so
the bar never draws two. Prefer the hook.

**Menus with no window open.** `ClassicyApp`'s optional `windowlessMenu`
prop holds the menus shown while the app is the front application with no
open window, for example File ▸ New, Open and Quit. It applies where the
menu bar belongs to the screen, as under Platinum and System 7: there, an
application keeps its menu bar with every window closed. Under a package
that draws menus inside windows, such as Windows 98, there is no bar to
show them in, and only their keyboard shortcuts act.

- It is not `ClassicyWindow`'s `appMenu`. An open document window, About
  included, keeps it out.
- A dialog, an alert or a palette does not keep it out, so these menus are
  the bar's under them (dimmed under a modal).
- Memoize it.

**Opening an app that is already running.** `ClassicyApp`'s `onReopen` prop
is called when the app, running with no window open, is opened again: from
its icon, from the system menu or from Recent Applications. Show a window
as on launch, as SimpleText opens an untitled one. (Mac OS 8's Finder sends
a running application the reopen Apple event for the same purpose.)

**About.** `useClassicyAboutMenu` returns both a menu item and the window
that the item opens. Put the item in your File menu and render
`aboutWindow` as a `ClassicyApp` child:

```tsx
const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(appId, appName, appIcon)
// …
<ClassicyApp /* … */>
    <ClassicyWindow appMenu={appMenu} /* … */>{/* … */}</ClassicyWindow>
    {aboutWindow}
</ClassicyApp>
```

Listing the About item in File is correct in every package, even though it
is not always drawn there. Under a screen menu bar, `ClassicyDesktopMenuBar`
hoists the About entry into the system menu (the Apple menu, under Platinum
and System 7) and strips it from your File menu before rendering. Keep the
item's id, `${appId}_about`: it is how both menu bars find it and title it
with a package's display name
([§4, "Display overrides: what your app must do"](#display-overrides-what-your-app-must-do)).

**Where the Help menu is drawn.** Help has one menu, the system's, in every
package. Put your help commands there with
`useClassicyHelpMenu(appId, items)`, which publishes them for your app
(`Desktop.helpMenu[appId]`). The menu bar shows them while your app is
focused, after the system's own items and a divider.

A top-level Help menu in your `appMenu` is not drawn as a second "Help"
title either. Classicy recognizes one as an item with `menuChildren` that
is titled "Help", has an id ending in `_help`, or has `part: "help"`. Its
items are merged into the system Help menu, after a divider and the
registered items. An item that repeats the balloon toggle
(`event: "ClassicyDesktopSetBalloonHelp"`) is dropped.

Under a package with a taskbar (the Windows 98 shell) there is no screen
menu bar. There, each of your windows' own menu bars ends with that same
Help menu, your About item last in it as "About <your app's name>".

Keyboard equivalents of your Help items stay yours: they fire only while
your app is focused.

### Balloon help on menu items

Balloon help is the short description a person sees when they point at
something and ask what it is ([section 13](#13-balloon-help)). A menu item
can carry one, which is most useful on a dimmed item: it can say why the
command is unavailable.

Menu items are data, so balloon help rides along as the `balloon` field rather
than a `<ClassicyBalloonHelp>` wrapper. Wrappers are for JSX controls.

```ts
{
    id: `${appId}_copy_link`,
    title: "Copy Link",
    disabled: status !== "published",
    balloon: { title: "Copy Link", content: "Publish the document first." },
    onClickFunc: copyLink,
}
```

Layer help onto a helper-built item by spreading it:

```ts
const quitMenuItem = {
    ...quitMenuItemHelper(appId, appName, appIcon),
    balloon: { title: "Quit", content: `Close ${appName}.` },
}
```

### Contextual menus

A contextual menu opens at the pointer when a person right-clicks, and
holds the commands for the thing they clicked. To give an element one, wrap
it in `ClassicyContextualMenuTarget`:

```tsx
<ClassicyContextualMenuTarget menuItems={[{ id: "copy", title: "Copy" }]}>
    <ClassicyButton>Copy</ClassicyButton>
</ClassicyContextualMenuTarget>
```

A window and an app can each have a `contextMenu` too. When several apply,
right-click menus resolve innermost-first:

`ClassicyContextualMenuTarget` → window `contextMenu` → app `contextMenu` →
desktop default (empty desktop only).

Every layer checks `e.defaultPrevented`, so a control with its own right-click
behavior calls `e.preventDefault()` and stays silent. Right-clicking a window
focuses it first, so the menu always tracks focus.

To open a menu at an arbitrary point yourself, for a drop-down of your own
say, render `ClassicyContextualMenu` with the position:

```tsx
<ClassicyContextualMenu
    name="myapp_dropdown"
    position={[x, y]}
    menuItems={items}
    onClose={close}
/>
```

### Menu bar extensions

A menu bar extension is a small item that stays on screen whichever app is
in front, as the clock does. Use one for something a person should always
be able to reach, such as a status indicator with a menu.

Where it is drawn depends on the package. Under a screen menu bar it sits
at the right-hand end of the bar. Under a package with a taskbar, such as
Windows 98, it sits in the taskbar's status area as an icon. This one
shows the app's icon and opens a menu:

```tsx
<ClassicyMenuBarExtension id="myapp_menu" order={1} title={appName} menuItems={items}>
    <img src={appIcon} alt={appName} />
</ClassicyMenuBarExtension>
```

Props: `id`, `order` (default `0`), `icon`, `title`, `menuItems`, `onClick`,
`children`.

---

## 10. Icons

Classicy keeps every icon in one registry, under a dotted path such as
`applications.myApp.app`. Your app adds its icons to the registry and then
asks for them by path. The indirection is what lets an Appearance Package
swap the art: the same path gives a Platinum folder under Platinum and a
Windows 98 folder under Windows 98.

So there are two steps, registering and reading. Register icons **once, at
module scope**, before anything renders. Read them inside a component, at
render:

```tsx
import { registerClassicyIcons, useClassicyAsset } from '@classicy/classicy'
import appIconPng from './my-app.png'

// Registration deep-merges, so this keeps the bundled app icons (and other
// apps' registrations) intact; no spreading of existing namespaces needed.
registerClassicyIcons({
    applications: {
        myApp: { app: appIconPng, doc: docPng },
    },
})

// In a component, read it at render time so it follows the active package:
const appIcon = useClassicyAsset('icons', 'applications.myApp.app') ?? ''
```

Outside a component, read at call time with
`resolveClassicyAsset('icons', 'applications.myApp.app')`. Don't capture an icon
in a module-scope constant; a later registration or appearance-package switch
would not reach it.

Bundled icons are read the same way, by dotted path. (The `ClassicyIcons`
constant is only the tree Platinum ships and misses later registrations, so
do not read from it.)

```ts
useClassicyAsset('icons', 'system.files.document')
useClassicyAsset('icons', 'system.folders.directory')
useClassicyAsset('icons', 'system.drives.disk')
useClassicyAsset('icons', 'system.macos')
```

An Appearance Package can also replace your app's icon by id
(`apps["MyApp.app"].icon`), separately from the icon registry. The two do
different things:

- The registry swaps the art behind a key for every user of that key.
- `apps[id].icon` changes only how your app is shown, wherever its icon is
  drawn. Your `icon` prop stays the app's own icon in the store.

Icons are one kind of art among several. Override the alias-badge artwork
with `registerClassicySystemArt("platinum", { aliasBadge })`. Cursors,
wallpapers, fonts and the rest of the system art register the same way; the
[asset registries reference](reference/05-asset-registries.md) lists them
all.

---

## 11. Files

Classicy has a file system of its own: drives, folders and documents that
live in the browser's storage, not on the person's disk. The person sees it
through the Finder, Classicy's file manager, which Windows 98 shows as
Windows Explorer. Your app can read and write the same files, and can be
the app a document opens in when it is double-clicked.

This section covers both directions: documents arriving at your app, and
your app working with the file system itself.

### Letting Finder open files with your app

When a person double-clicks a document, the Finder looks for an app that
handles its type. To be that app, declare the types you handle:

```tsx
<ClassicyApp
    id={appId}
    name="MyApp"
    icon={appIcon}
    handlesFileTypes={[ClassicyFileSystemEntryFileType.Markdown]}
>
```

When the user opens a matching file, Finder hands it to your app. How it
arrives depends on your manifest:

- If your manifest declares `<prefix>OpenFile` in `actions`
  ([section 7](#7-register-an-app)), your reducer's own case receives
  `{ type, app: { id }, path }`, reduced by the kernel under the trust
  Finder's own action arrived with.
- Otherwise Finder builds `` `ClassicyApp${name}OpenFile` `` and the generic
  handler appends the path to `apps[id].data.openFiles` and opens the app.
  `name` here is always the internal name (the record's), never a package's
  display name
  (["Display overrides: what your app must do"](#display-overrides-what-your-app-must-do)),
  so the type does not change with the Appearance Package.

Your app may also be handed a document of **any** type. When the user opens
a document no application registered its type for, the Finder asks which
application should open it. Platinum and System 7 ask as Mac OS 8.1's Easy
Open did, and Windows 98 shows an Open With dialog.

Under Easy Open the Finder may not ask at all: it opens the document in the application chosen
for that kind of document before, or in the one application offered. (The
Mac OS Easy Open control panel sets which.)

The list of applications offered is every mounted app that declares its
own `<prefix>OpenFile` or has a non-empty `handlesFileTypes`
(`classicyFinderCanOpenWith`). The path chosen there reaches your app the
same way, whatever the document holds. So your open must cope with a
document it cannot read:

- say so in your own alert, with your app in front;
- close any window it opened for the document.

Movie Player, Picture Viewer, PDF Viewer and HyperCard show "The document
“…” could not be opened."

By default `ClassicyApp` then renders one plain window per queued path. To render
your own windows instead, set `handlesOwnFiles` and read the queue:

```tsx
<ClassicyApp id={appId} name="MyApp" icon={appIcon} handlesOwnFiles={true}>
    {openFiles.map((path, idx) => (
        <ClassicyWindow
            key={`${appId}_file_${path}`}
            id={`${appId}_file_${path}`}
            appId={appId}
            title={path.split(":").pop() || path}
            onCloseFunc={() => dispatch({
                type: `ClassicyAppMyAppCloseFile`, app: { id: appId }, path,
            })}
        >
            {/* your renderer */}
        </ClassicyWindow>
    ))}
</ClassicyApp>
```

Keep the `` `${appId}_file_${filePath}` `` id convention. Window ids containing a
filesystem separator (`:` or `/`) collapse to `/file` in analytics, which is what
keeps user file names out of pageview paths.

The convention also feeds the desktop's list of **Recent Documents**, which
is in the Apple menu under Platinum and System 7 and under Start ▸
Documents in Windows 98. Every open through the Finder, the queue or an
Open dialog records the document. Choosing it later reopens your app with
only that document's window (`` `${appId}_file_${path}` ``) brought forward.

So name each document window that way and dispatch your `CloseFile` when it
closes, as above. An app that names its windows otherwise passes them to
`openApp(ds, id, name, icon, { document, windows })` from its reducer
([AGENT-REFERENCE §11, "Recent Items"](reference/11-extension-seams.md#recent-items-apple-menu-options)).

### The file system API

To read or write files from your app, get the file system object with the
`useClassicyFileSystem` hook:

```ts
const fs = useClassicyFileSystem()     // default key "classicyStorage", separator ":"
```

Paths name a drive, then each folder, then the file, with colons between
them: `"Macintosh HD:Documents:Read Me"`. They are written that way under
every Appearance Package.

Every `ClassicyFileSystem` for a storage key shares one live tree. A change
made through any of them is visible at once through all of them, whether it
is your app's `writeFile`, a Finder drag or a Save dialog's New Folder.
`useClassicyFileSystem` re-renders its component with a fresh `fs`
(subscribed via `subscribeClassicyFileSystem`), so anything memoized on `fs`
re-reads the tree. In an event handler that should not re-render on every
change, use `useClassicyFileSystemAccessor()`, which returns a stable
`() => fs`.

These are its methods:

| Method | Purpose |
|---|---|
| `readFile(path)` | Contents, or `undefined`. |
| `writeFile(path, data, metadata?)` | Returns `false` on a rejected path. |
| `mkDir(path)` / `rmDir(path)` | Create / remove a folder. |
| `move(path, toFolderPath, { name?, metadata? })` | Move a file or folder into another folder or drive. See the note below. |
| `setMetadata(path, patch)` | The **only** way to change metadata. Returns `false` if the path does not resolve. |
| `resolve(path)` | The entry. Returns `undefined` on a miss despite its declared type. |
| `statFile(path)` / `statDir(path)` | Async entry info. |
| `size(path)` / `calculateSizeDir(path)` | Async byte counts. |
| `hash(path)` | Content hash. |
| `filterByType(path, types, showInvisible, notCreatedAfter)` | Filtered listing. |
| `countVisibleFiles(path)` / `countInvisibleFilesInDir(path)` | Counts. |
| `formatSize(bytes, measure, decimals)` | Human-readable size. |
| `snapshot()` / `load(json)` / `persist()` | Whole-tree serialization. |
| `flushNow()` / `flushNowAsync()` | Force a write. |
| `buildSnapshot()` / `reconcileWithAdapters()` | Sync-adapter plumbing. |

**`move`.** It can rename the item and patch its metadata in the same
journaled move. It returns `{ ok: true, path }` (the new path) or
`{ ok: false, reason }`. The reasons are `missing`, `not-a-folder`,
`same-folder`, `into-itself`, `locked` (drives, `_system` and read-only
items or folders) and `exists` (a name clash; nothing is replaced).

**Never mutate `fs.fs` or an entry directly.** Every mutation must flow through
these methods, or sync adapters will not see it. `writeFile` and `mkDir` reject
any path containing `__proto__`, `constructor`, or `prototype`.

### Seeding a file system

Seeding decides which drives, folders and files a first-time visitor finds.
You pass the tree to `<Classicy>` as `defaultFileSystem`. In it, a key that
starts with an underscore describes the entry, and any other key is a file
or folder inside it:

```tsx
<Classicy
    defaultFileSystem={{
        "Macintosh HD": {
            _type: "drive",
            _icon: ClassicyIcons.system.drives.disk,
            Documents: {
                _type: "directory",
                "Read Me.txt": { _type: "text_file", _mimeType: "text/plain", _data: "Hi" },
            },
        },
    }}
    defaultFileSystemMode="exclusive"   // or "merge" (default)
>
```

`"merge"` deep-merges onto the library's default tree; `"exclusive"` replaces it.
Both are seed-only: they apply when nothing is stored under
`localStorage["classicyStorage"]`.

A visitor who has been before keeps the tree they left, so changing your
seed does not reach them. For that there is `defaultFileSystemSeedMigrations`,
which applies corrections to a **returning** visitor's persisted tree, after
the library's own (`DefaultFSSeedMigrations`, skipped in `"exclusive"` mode).
Give a migration an `id` to run it only once per visitor, which every `add`
needs: otherwise an entry the visitor deletes comes back on the next boot.

The live tree is a deep copy of the seed, so your `defaultFileSystem` object
(and the library's `DefaultFSContent`) is never changed.

### Mirroring to a backend

By default the file system lives only in this browser. To keep a copy on a
server of yours, so that it survives a cleared browser or follows a person
to another device, register a sync adapter. Classicy calls it as files
change:

```ts
registerClassicyFileSystemAdapter({
    id: 'my-backend',
    onChange: (entry) => {},        // journal mode: every mutation, sequenced
    onSnapshot: (snapshot) => {},   // snapshot mode: debounced tree + sha256
    reconcile: async (local) => ({ action: 'useLocal' }),   // or { action: 'replace', tree }
}, { snapshotDebounceMs: 500 })
```

All methods are optional. Errors always degrade to local-wins. Journal `op`s are
`write`, `mkdir`, `rmdir`, `meta`, `load` and `move` (the old path in `path`, the
new one in `to`; metadata it set in `metadata`, keys it removed in
`unsetMetadata`).

Some folders are derived: Classicy fills Applications, Extensions and
Control Strip Modules from the apps that are mounted. Derived folders are
applied through `applyDerivedTree()` and never journal; their entries are
left out of every snapshot and the localStorage write. Their names can
follow an Appearance Package's display names: an entry never overwrites a
static file of the same name, and takes "<own name> (<id>)" instead
([AGENT-REFERENCE §8, "App display overrides"](reference/08-02-appearance-packages.md#app-display-overrides)).

The desktop state (themes, windows, icons, settings) mirrors the same way, so
a signed-in user's desktop follows them across devices:

```ts
registerClassicyStateAdapter({
    id: 'my-backend',
    onSnapshot: (snapshot) => {},   // debounced saved state + sha256 + seq
    reconcile: async (local, { signal }) => ({ action: 'useLocal' }),   // or { action: 'replace', state }
}, { snapshotDebounceMs: 500, reconcileTimeoutMs: 5000 })
```

What to know about the state adapter:

- The desktop draws nothing until the boot reconcile settles, for at most
  each adapter's `reconcileTimeoutMs`.
- Errors, timeouts and invalid states keep the local state.
- An adapter that reconciles takes no snapshot until a reconcile with it
  succeeds (it is retried), so a failed boot never pushes a device's
  defaults over the account's copy.
- The menu bar clock's minute tick sends nothing.
- `onSnapshot` must throw when it did not store the snapshot.
- Call `reconcileClassicyState()` again when the remote copy may have
  changed (a sign-in), and `flushClassicyState()` to save before signing
  out
  ([AGENT-REFERENCE §7, "Mirroring the desktop state"](reference/07-file-system-and-sync-adapters.md#mirroring-the-desktop-state)).

### Making your content findable: search sources

Every desktop has a way to search for files. Classicy's is the **Find
File** app, which searches the file system by name, kind, dates, size,
label and more. Platinum and System 7 open it from the Finder's File ▸
Find… (⌥F); Windows 98 shows it as Find: All Files, under Start ▸ Find.

To let users find your own content there too (an archive, a catalog, a
remote API), register a **search source**. Find File then gives your source
a tab of its own beside the file search. Under Platinum and System 7 that
is a Search Internet tab, after Mac OS 8.5's Sherlock: the words typed,
your source as a channel with an On box, and Search. Under Windows 98 it is
a fourth page of the Find window.

A source is an id, a name and a `search` function that returns results:

```ts
// At module scope (or in an effect, keeping the returned unregister).
import { dispatch, registerClassicyFindSource } from '@classicy/classicy'

registerClassicyFindSource({
    id: 'tv-archive',
    name: 'TV Archive',
    search: async (words, { signal }) => {
        // Pass `signal` on: a new search, Stop or Quit aborts this one.
        const res = await fetch(`/api/search?q=${encodeURIComponent(words)}`, { signal })
        const hits: { title: string; url: string }[] = await res.json()
        return hits.map((hit) => ({
            name: hit.title,
            kind: 'broadcast',          // the results' Kind column
            open: () => dispatch({
                type: 'ClassicyDesktopOpenUrl',
                url: hit.url,
                disposition: 'browser-new',
            }),
        }))
    },
})
```

- `search` must return a promise. Each source switched on is asked at once,
  and the results window lists each source's results under its name (the
  Site column) as they arrive.
- A source that throws or rejects only loses its own results: the error goes
  to `classicyLog` (`"ClassicyFindFile"`, level `error`), and the other
  sources' results still show. Results without a `name`, a `kind` and an
  `open` function are dropped with a warning.
- Once the search's `signal` aborts, whatever your source returns is
  ignored; stop the work you started (a `fetch` given the signal does). A
  source that has not answered within 30 seconds is given up (its signal
  aborts, a warning is logged); set `timeoutMs` on the source for another
  bound.
- Not on the Internet? Name the tab, the list and the results' column in
  your own words when you register: `registerClassicyFindSource(source, {
  labels: { tab: 'Search Archive', sites: 'Collections', site: 'Collection' } })`.
  Without labels they keep Sherlock's "Search Internet", "Search Sites" and
  "Site"; with several sources, the first registered with labels names them.
  Registering a source again replaces its labels too.
- `open()` runs when the user opens a result: open a window of your app,
  a URL (`ClassicyDesktopOpenUrl`, trusted from your code), or a file
  (`openClassicyFileSystemPath(fs, path, dispatch)`, the Finder's way, which
  also records a Recent Document). It may return a promise; one that
  rejects is logged like a throw.
- Re-registering the same `id` replaces the source; the call returns the
  unregister. `useClassicyFindSources()` lists the sources in a component.
- With no source registered, Find File has no such tab. Every Appearance
  Package shows it once one is.
- Your own files are found by Find File without a source: it searches the
  desktop's file system (`fileSystemStorageKey`). A file whose bytes live
  behind a `_url` is found without a request; its size is read (a HEAD
  request) only when Items Found draws its row or a size row asks, a few at
  a time. Record `_size` on such files to spare the requests. Its contents
  are never fetched for the contents criterion (Option), which reads
  `_data` only, and at most its first 5 MiB (the localStorage quota the
  tree lives in).

The example app registers one (`example/src/Applications/FindSources/`).
Full reference: [AGENT-REFERENCE §11, "Find File and search
sources"](reference/11-extension-seams.md#find-file-and-search-sources).

---

## 12. Dialogs and alerts

Sometimes an app has to stop and ask the person something, or tell them
something they must not miss. Classicy gives you four tools for that, and
this section takes them in turn:

- an alert, for a short message with buttons;
- a notification, for when your app is in the background;
- the standard file dialogs, for choosing and saving files;
- forms, for laying out a dialog of your own.

### Alerts

An alert is a small window that interrupts with a message and waits for an
answer: "Discard changes?", with Cancel and Discard. The active Appearance
Package draws it with the icon for the kind of alert, and plays the alert
sound.

An alert contains **only** an icon, text, and buttons. Anything with a text field
or a control is a window, not an alert.

```tsx
<ClassicyAlert
    id="myapp_confirm"
    appId={appId}
    alertType="caution"          // "note" | "caution" | "stop"
    title="My App"
    label="Discard changes?"
    message="Your edits will be lost."
    buttons={[
        { id: "cancel", label: "Cancel", role: "cancel", onClick: keep },
        { id: "discard", label: "Discard", role: "default", onClick: discard },
    ]}
    defaultButtonId="cancel"
    movable={false}
    onClose={close}
/>
```

`alertType` sets the icon: `"note"` for information, `"caution"` for a
question before something risky, `"stop"` for something that cannot go on.
`label` is the main line and `message` the smaller text under it.

Each button has a role:

- `default`: Return triggers it, and it gets the default button's ring.
- `cancel`: Escape or Command-period triggers it.
- `help`: placed at the far left.
- `normal`: any other button.

Omit `buttons` and a sensible set is generated from `alertType`.
`defaultButtonId={null}` makes no button the default: no ring, Return does
nothing, and the alert rather than a button takes the focus. Use it for a
choice where every answer can lose data (HIG7 p.206).

> **`onClose` fires after *every* button**, in addition to that button's own
> `onClick`. A handler pair that undoes itself is a real failure mode here.

### Notifications: asking for attention from the background

An alert is for the app in front. When your app (or the host behind it)
needs the user while they are elsewhere, post a **notification** instead.
A finished download, a new message and the end of a long job are the usual
cases. (A Mac OS application did the same through the Notification Manager;
see Inside Macintosh: Processes, ch. 5.) It works from anywhere, outside
React included:

```ts
import { classicyNotify, removeClassicyNotification } from '@classicy/classicy'

const id = classicyNotify({
    appId,                                   // your ClassicyApp id
    message: "The download is complete.",    // optional: a note alert with OK
    sound: true,                             // optional: the user's alert sound
    onResponse: () => markSeen(),            // optional: after the user clicks OK
})
```

A notification can do three things, and you choose which: mark your app in
the menu bar, play a sound, and show an alert.

**The mark.** By default the request puts a ◆ beside your app's name in the
Application menu (while your app is in the background; in front it keeps
its ✓). It also blinks your app's icon over the Application menu's own, once
a second (steady for users who prefer reduced motion). That is the
reference's suggested default: no sound and no alert unless you ask.

The mark and the blinking icon belong to a screen menu bar, as Platinum and
System 7 draw. A package with no screen menu bar, such as Windows 98, draws
neither; a `message` or a `sound` still reaches the person there.

**The options.** `mark: false` blinks the icon over the Apple menu instead.
`icon: "/other.png"` or `icon: false` changes or drops the icon, and
`sound: "ClassicyAlertQuack"` names a sprite. The sound plays once at the
alert volume (silent when muted). The alert shows once, one request's at a
time.

**How long it lasts.** The mark and the icon **stay until the request is
removed**. Classicy removes it for you:

- when your app comes to the front, or when the user answers its alert
  while your own app hosts it (pass `removeOnActivate: false` to keep it,
  then call `removeClassicyNotification(id)` yourself);
- when your app quits.

Post one request per occurrence: each is presented separately. Requests are
session state, never persisted; `useClassicyNotifications()` lists them.
HyperCard stacks cannot post them. The
[notifications reference](reference/04-11-notifications.md) has every
field; it is part of [`docs/AGENT-REFERENCE.md`](AGENT-REFERENCE.md).

### File dialogs

A file dialog is the standard window for choosing a file to open or a place
to save one. Use it, not a dialog of your own, so that opening a file works
the way the person expects on that desktop. Each Appearance Package draws
its own: Platinum's is Mac OS 8.5's Navigation Services dialog, for
example.

You tell the dialog which volumes (drives, and the desktop) the person may
browse and which file types to show. It calls you back with what they
chose:

```tsx
const volumes = useMemo(() => [desktopVolume(fs), fileSystemVolume(fs, "Macintosh HD")], [fs])

<ClassicyFileOpenDialog
    id="myapp_open"
    appId={appId}
    open={dialogOpen}
    title="Open"
    volumes={volumes}
    selectionMode="single"        // or "multi"
    fileTypeFilters={[{ label: "Text", types: ["text_file", "markdown"] }]}
    onOpenFunc={handleOpen}
    onCancelFunc={() => setDialogOpen(false)}
/>
```

`volumes` is memoized so the dialog is not rebuilt on every render.
`ClassicyFileSaveDialog` is the matching dialog for saving.

### Forms

`ClassicyForm` lays out a group of controls as a dialog's contents, with
labels lined up and the buttons in a row at the bottom, as each package
spaces them. Use it for a settings window or any window that collects
input and ends in OK and Cancel.

```tsx
<ClassicyForm layout="dialog" onSubmitFunc={submit}>
    <ClassicyInput id="title" labelTitle="Title" labelPosition="left"
                   prefillValue={title} onChangeFunc={(e) => setTitle(e.target.value)} />
    <ClassicyFormButtonRow>
        <ClassicyButton onClickFunc={cancel}>Cancel</ClassicyButton>
        <ClassicyButton buttonType="submit" isDefault disabled={!title}>OK</ClassicyButton>
    </ClassicyFormButtonRow>
</ClassicyForm>
```

In the sample, `ClassicyFormButtonRow` holds the buttons, and the OK button
is marked `isDefault` with `buttonType="submit"`, so pressing Enter submits
the form. `onSubmitFunc` is called on submit. Submitting never navigates.

---

## 13. Balloon help

Balloon help is Classicy's on-screen help: a short description that appears
when the pointer rests on a control. The active Appearance Package decides
how it looks. Platinum and System 7 draw it as Mac OS's Balloon Help, a
balloon with a tail pointing at the control. Windows 98 draws it as a
ToolTip at the pointer.

The person using the desktop turns it on and off. The command is in the
Help menu (Show Balloons and Hide Balloons); under Windows 98 it is under
Start ▸ Settings. It starts switched on.

You write the words once, and every package shows them its own way. To
describe a control, wrap any element in `ClassicyBalloonHelp`:

```tsx
<ClassicyBalloonHelp content="Click to open" title="Open File" position="top-left">
    <ClassicyButton>Open</ClassicyButton>
</ClassicyBalloonHelp>
```

What each prop is for:

- `title` is the heading, usually the control's name.
- `content` is the sentence under it: what the control does.
- `position` is the side of the control a balloon opens on. It is one of
  `top-left | top-center | top-right | bottom-left | bottom-center |
  bottom-right` (default `top-left`). Where there is no room on that side,
  the balloon opens on another. A ToolTip opens at the pointer, wherever
  `position` says.
- `delay` is the hover delay in ms: how long the pointer must rest before
  the help appears. Leave it out to use the package's own timing, or `600`
  where the package sets none.

The balloon renders through a portal into `#classicyDesktop`, so no parent
can clip it.

One thing to watch for: the wrapper is
`position: relative; display: inline-block`. When that breaks the layout,
as it does around an absolutely positioned element, use the hook instead,
which adds no DOM:

```tsx
const { handlers, balloon } = useClassicyBalloonHelp(anchorRef, { content: "…" })
return <div ref={anchorRef} {...handlers}>{children}{balloon}</div>
```

Three more things are worth knowing:

- Your app can switch balloon help itself. Balloon help is globally
  switchable with
  `dispatch({ type: 'ClassicyDesktopSetBalloonHelp', disableBalloonHelp: true })`.
- For the app's desktop icon, do nothing: the manifest `description`
  ([section 7](#7-register-an-app)) is the balloon.
- A menu item takes its help as data
  (["Balloon help on menu items"](#balloon-help-on-menu-items), in section 9).

---

## 14. Sound

A classic desktop makes sounds: a click on a button, a sound when a window
opens, a beep for an alert. Classicy plays them from the sound pack of the
active Appearance Package, so each desktop sounds like itself. The person
sets the volume, and which sounds play, in the Sound control panel
(Windows 98 shows it as Sounds).

Your app can play sounds too. Route sound through the dispatcher, not a raw
`Audio` element. The dispatcher honors the Sound control panel's volume, the
global mute, and the per-sound disable list.

```tsx
import { ClassicySoundActionTypes, useSoundDispatch } from '@classicy/classicy'

const player = useSoundDispatch()
player({ type: ClassicySoundActionTypes.ClassicySoundPlay, sound: "ClassicyBeep" })
```

`sound` is a sprite key from the active sound pack, the name of one sound
in it. Two action types play one:

- `ClassicySoundPlay` is skipped when something is already playing.
- `ClassicySoundPlayInterrupt` stops the current sound first.

For the user's chosen alert sound, use `useClassicyAlertSound()`, which returns a
zero-argument function. You do not need it for an alert: a `ClassicyAlert`
plays a sound by itself. It plays the user's chosen alert sound, else the
sound pack's for its `alertType` when the pack maps them
(`alertTypeSounds`: Windows 98's Chord), else the pack's default.

---

## 15. Analytics

Analytics tells whoever hosts the desktop how it is used: which windows
people open, and which things they do in your app. Classicy sends nothing
by itself. The host switches analytics on by passing `gaMeasurementIds` or
`gtmContainerId` to `<Classicy>`; with neither set, nothing is sent. Your
app reports through one hook, and it works whether or not the host has done
that:

```tsx
const { track, page } = useClassicyAnalytics()
track('document_saved', { size })
```

`track` records something that happened, with a name and any details.
`page` records a view. Both functions are referentially stable and become
silent no-ops without an `AnalyticsProvider`. Event names get the
`eventPrefix` (default `classicy_`); pageview paths do not.

You get window views without writing anything. `ClassicyWindow` emits a
pageview when a window becomes open and when an open window gains focus.
Paths are derived as `/<app>/<window>`. A window id containing `:` or `/`
collapses to `/file` or `/folder`, because those are assumed to be user
data, and a person's file names should not end up in a report.

**That collapse is syntactic.** If your app builds a window id from user or
consumer data with no separator in it, pass `analyticsPath` explicitly: only
the app knows a segment is user data. Build it with the helper so the app
segment stays in sync. To leave a window out altogether, pass
`analyticsExclude`:

```tsx
<ClassicyWindow analyticsPath={classicyWindowPagePath(appId, "document")} />
<ClassicyWindow analyticsExclude />
```

The window **title** is sent verbatim, user file names included. That is a
deliberate trade for readable content reports; the path is what stays clean.

---

## 16. Extensions

Some code belongs to the desktop but has nothing to show: a connection to a
server, a listener for a keyboard shortcut, a job that checks for updates.
In Classicy that code is an extension.

An extension is a background app: always open, no desktop icon, no Applications
entry, no system-menu entry, never focused, usually no window. Use one for a
bridge, a listener, or a poller. You write it as a `ClassicyApp` with the
`extension` prop:

```tsx
<ClassicyApp id="MyBridge.app" name="MyBridge" icon={appIcon} extension addSystemMenu={false}>
    {/* usually nothing, or an alert */}
</ClassicyApp>
```

`icon` is still required even though nothing renders it. Reuse a bundled icon
rather than shipping an asset that is never shown.

Select on a boolean for an extension. The full `apps[appId]` object changes
reference on unrelated window interactions, and an extension has no windows to
care about:

```tsx
const isRunning = useAppManager((s) => appId in (s.System.Manager.Applications.apps ?? {}))
```

An extension is also the only kind of app that can register a global
keyboard shortcut ([section 17](#17-global-shortcuts)), and it can own a
Control Strip module ([section 18](#18-control-strip-modules)).

---

## 17. Global shortcuts

A global keyboard shortcut works whichever app is in front. Use one for a
command a person wants from anywhere on the desktop, such as switching to
the next application. A shortcut that belongs to one app's menu goes on the
menu item instead ([section 9](#9-menus)), and works while that app is in
front.

Global keyboard shortcuts are honored **only** for extensions
([section 16](#16-extensions)). You list them in the extension's
`globalShortcuts` prop. Each names the keys and the
action ([section 6](#6-app-state)) to dispatch when they are pressed:

```tsx
<ClassicyApp
    id="MyBridge.app" name="MyBridge" icon={appIcon} extension
    globalShortcuts={[
        { shortcut: "⌘⇧K", event: "ClassicyAppMyBridgeToggle", eventData: { source: "key" } },
    ]}
>
```

What each part is for:

- `shortcut` is the keys, written as a menu item's `keyboardShortcut` is.
- `event` is the type of the action to dispatch.
- `eventData` holds any other fields of that action.
- `title` says what the shortcut does, in a few words. It is optional, and
  it is shown beside the keys in Help ▸ Keyboard Shortcuts.

Each is canonicalized and registered on mount (first registrant wins) and
unregistered on unmount.

---

## 18. Control Strip modules

The Control Strip is a row of small buttons for things a person changes
often, such as the sound volume. Each button is a module, and pressing it
opens a small menu or panel. Where it is drawn depends on the package.
Platinum and System 7 draw Mac OS's Control Strip, a strip floating at the
edge of the desktop (HIGOS8 Figure 6-15). Under a package with a taskbar, such as
Windows 98, the modules are icons in the taskbar's status area.

Add a module when your app or extension has a setting or a status worth
having always at hand. An app or extension adds a button to the Control
Strip with `registerClassicyControlStripModule`. Call it **once, at module
scope**, next to your `registerApp` call:

```tsx
import {
    classicyControlStripOpenControlPanelItem,
    registerClassicyControlStripModule,
    useAppManager,
    useAppManagerDispatch,
} from '@classicy/classicy'

registerClassicyControlStripModule({
    id: 'com.example.vpn',
    appId: 'MyBridge.app',     // shows only while <ClassicyApp id="MyBridge.app"> is mounted
    label: 'VPN',              // accessible name, and its name in the control panel
    icon: vpnIcon16,           // 16 × 16; or a hook returning one
    fileIcon: vpnIcon32,       // its file in System Folder:Control Strip Modules
    order: 50,                 // lower first; default 100 (after the built-ins)
    menuItems: () => {         // a hook: runs inside the providers
        const connected = useAppManager((s) => s.System.Manager.Applications.apps['MyBridge.app']?.data?.connected === true)
        const dispatch = useAppManagerDispatch()
        return [
            { id: 'vpn-status', title: connected ? 'Connected' : 'Not Connected', disabled: true, className: 'classicyControlStripStatus' },
            { id: 'spacer' },
            { id: 'vpn-toggle', title: connected ? 'Disconnect' : 'Connect', event: 'ClassicyAppMyBridgeToggle', eventData: {} },
            { id: 'spacer' },
            classicyControlStripOpenControlPanelItem(dispatch, 'VPN', { id: 'VPNPanel.app', name: 'VPN', icon: panelIcon }),
        ]
    },
})
```

That module shows a status line, a command that connects or disconnects,
and a command that opens its control panel. How modules behave:

- **A menu or a surface.** `menuItems` (an array, or a hook returning one) pops
  up a menu; a disabled item with class `classicyControlStripStatus` is the
  italic status line. `content` (a component) pops up anything else; the Sound
  module's slider is one. `content` is ignored when `menuItems` is set.
- **Hooks.** Each module renders as its own component, so the function forms of
  `icon` and `menuItems`, and `content`, may call hooks. Keep their hook calls
  unconditional.
- **Ownership.** With an `appId`, the module shows (and its file is listed) only
  while a `ClassicyApp` with that id is mounted. That is runtime presence
  (`useClassicyMountedApps`), not the persisted `apps[id]` record. Without an
  `appId`, it shows while registered.
- **Re-registering.** The same `appId` replaces the module in place; a different
  `appId` is ignored with a warning. `unregisterClassicyControlStripModule(id)`
  removes one. The strip updates live either way.
- **Always shown unless turned off.** Built-in and registered modules always
  show. The host turns one off with
  `<ClassicyDesktop controlStrip={{ disabledModules: [CLASSICY_CONTROL_STRIP_MODULE_IDS.sound] }} />`
  (it is then neither drawn nor offered to the user); the user hides one, or
  reorders them, in the Control Strip control panel.
- **HIG p.125.** A module that belongs to a control panel includes an
  "Open … Control Panel" command (`classicyControlStripOpenControlPanelItem`).
  Name the panel with `useClassicyAppIdentity(panelId, { name, icon }).name`
  inside the `menuItems` hook, as the Screen Saver module does, so a package
  that renames the panel renames the command; keep the internal identity in
  the `app` argument, which is what opens it.
- **Display names.** A module with an `appId` is shown by that app's display
  name (the button's accessible name, the control panel and its file) when an
  Appearance Package renames the app; otherwise, and with no `appId`, by its
  `label`.
- **Anywhere on screen.** Under a package that draws the strip, the user can
  Control-drag the strip's collapse box to dock it on the left or right
  edge at any height. So don't assume it sits at the lower left: a module's
  menu or `content` opens beside the module and flips to whichever side has
  room.
- Every installed module is listed as a read-only file in
  `Macintosh HD:System Folder:Control Strip Modules`.

---

## 19. Persistence

Classicy saves the desktop as the person uses it, in the browser's
`localStorage`. When they come back, their windows are where they left
them and their files are still there. You do nothing to get this, but it
shapes what your app may put in the store
([section 6](#6-app-state)).

The store is written to `localStorage["classicyDesktopState"]`, debounced 500 ms,
on every change. The file system is written to `localStorage["classicyStorage"]`.

Consequences for an app author:

- **Everything under `apps[id].data` must survive a JSON round-trip.** No
  functions, no class instances, no `Date` objects. The same applies to desktop
  icon records.
- **Menu `onClickFunc` handlers do not survive persistence.** That is why
  `loadApp` overwrites `contextMenu` on every remount.
- **Session-only or sensitive data needs stripping.**
  `sanitizeStateForPersistence` is the single place that knows which keys to drop
  before the write. There is no per-app opt-out hook: if your app stores
  ephemeral or private data under `apps[id].data`, that function has to learn
  about it.
- **Persisted state beats `defaultState`.** To reset during development, clear
  `localStorage["classicyDesktopState"]`. The desktop's own Reset PRAM
  command does the same and reloads; it is in the Finder's Special menu,
  and in the Start menu under Windows 98.
- **Old saved state is migrated on load.** `migrateClassicyState` runs on the
  loaded state after it is merged over the defaults, and on every
  `mergeClassicyState` result (so a `defaultState` written for 0.x is
  converted too). It detects old shapes rather than reading a version number,
  so it is idempotent. Today it converts 0.x `windows` arrays into records.

---

## 20. Testing

An app is tested like any React code, with two things particular to
Classicy. Your app registers itself as a side effect of importing its
context file, and its components lean on Classicy's own. The first three
parts below are about unit tests (the examples use vitest); the last is
about tests that drive a real browser.

### Never mock the manifest registry when testing it

A test that checks what your app registered must let the registration
really happen. Import the real library and your context file, then read
the registry:

```ts
// Deliberately NO vi.mock("@classicy/classicy"): these tests exercise the real registry
// that each context module writes into at import time.
import { getAppManifest, listScriptableActions } from '@classicy/classicy'
import './Applications/MyApp/MyAppContext'    // runs registerApp()

it("registers a description", () => {
    expect(getAppManifest("MyApp.app")?.description).toBeTruthy()
})
```

A table-driven test over `[appId, prefixes, action types, hasState]` catches a
renamed action or a dropped schema cheaply. Add the prefix-overlap guard from
[§7](#7-register-an-app).

### Prefer partial mocks

When a component test needs to replace part of Classicy, replace only that
part. A full-replacement `vi.mock("@classicy/classicy")` must stub every
registration side effect the import graph touches (`registerApp`,
`registerClassicyIcons`, `getAppManifest`, `describeAppState`), and it
breaks whenever an import is added. Spread the original instead:

```tsx
vi.mock("@classicy/classicy", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@classicy/classicy")>()),
    useAppManagerDispatch: () => dispatchMock,
    ClassicyWindow: ({ children, id, appMenu, onCloseFunc, title }) => {
        if (appMenu) menus.current = appMenu       // capture the menu for assertions
        if (id && onCloseFunc) closeFns.current[id] = onCloseFunc
        return <div data-testid={`win-${id}`} data-title={title}>{children}</div>
    },
}))
```

That mock keeps everything real except the dispatch function and
`ClassicyWindow`, which it replaces with a plain `div` that records the
menu and the close handler for the test to check.

When a full replacement is unavoidable, the reusable `useAppManager` stub is
`(sel) => sel(fakeStore)`:

```tsx
useAppManager: (sel: (s: unknown) => unknown) =>
    sel({ System: { Manager: { DateAndTime: { dateTimeLocked: false } } } }),
registerApp: () => {},
```

### End-to-end selectors

An end-to-end test drives the desktop in a browser, as a person would. To
find things on screen, Classicy chrome exposes stable hooks: class names,
roles and `data-classicy-control` attributes that do not change with the
Appearance Package. The examples are Playwright's:

```ts
page.locator(".classicyDesktop")
page.getByRole("button", { name: "My App" }).dblclick()   // desktop icon
page.getByRole("application", { name: "My App" })          // a window
expect(win).toHaveClass(/\bactive\b/)                     // vs \binactive\b; bare state classes
page.locator('.classicyWindow.active [data-classicy-control="close"]').click()
```

> ARIA name computation folds every descendant `menuitem`'s text into the
> top-level item's own name, so a substring match on a menu title matches both
> the parent and the child. Use `{ exact: true }`.

jsdom needs `IntersectionObserver`, `ResizeObserver`, and `localStorage` stubs in
the vitest setup file, because Classicy uses all three.

---

## 21. Checklist and known traps

This section gathers the rules from the rest of the guide in one place:
first as a list to run through before you ship, then as a table to search
when something goes wrong.

**Before you ship an app:**

- [ ] The id ends in `.app` and the `name` is a single word.
- [ ] No action type, path or lookup is built from a displayed name; text that names the app reads `useClassicyAppIdentity`.
- [ ] A manifest is registered at module load, with a `description`.
- [ ] The `state` schema is a `z.looseObject` with `.optional()` top-level fields.
- [ ] The action prefix is not a prefix of another registered prefix.
- [ ] `appMenu`, `contextMenu`, and help-menu arrays are memoized.
- [ ] Window ids are unique per instance, not per component.
- [ ] Everything written to `apps[id].data` is JSON-safe.
- [ ] Store reads go through narrow selectors.
- [ ] Ephemeral or private `data` keys are handled in `sanitizeStateForPersistence`.

**Traps, in one place:**

| Symptom | Cause |
|---|---|
| Every dispatch throws after boot | `ClassicyDesktop` was lazy-loaded a tick after the provider. Import it eagerly. |
| `No handler registered for prefix` | The manifest module is not in the import graph. Import it for its side effect. |
| Actions reach the wrong reducer | A registered prefix is a prefix of yours. First match wins. |
| Registering the same prefix twice does nothing | The registry keeps the first and drops the second silently. |
| Render loop when a window mounts | `appMenu` is an inline array literal. Memoize it. |
| The menu bar shows a stale menu | Omitting `appMenu` falls back to the window's stored `menuBar`. |
| A file-open action never reaches the reducer | The app `name` contains a space, so the derived action type does too. |
| Focusing a window does nothing | The window is closed. Dispatch `ClassicyWindowOpen` first. |
| Two windows fight over one store entry | A shared window id across component instances. |
| An icon persists after the app is removed | Icons persist to `localStorage`; turning both icon surfaces off dispatches the removal. |
| State change is ignored after reload | Persisted state beats `defaultState`. Clear `classicyDesktopState`. |
| A desktop icon has no balloon help | The manifest has no `description`. |
| A package's `description` never shows on your desktop icon | You pass `desktopIconBalloonHelp`, which beats it. Omit the prop to use the manifest's description. |
| A package renames your app, but a window title still shows the old name | The window reads the `name` constant. Use `useClassicyAppIdentity(id, { name, icon }).name`. |
| Your window's About item keeps its old title under a renaming package | Its id is not `${appId}_about`, or its title is not `` `About ${appName}` ``. |
| A Control Strip module never appears | Its `appId` app is not mounted, the host lists it in `disabledModules`, or the user hid it in the Control Strip control panel. |
| A Control Strip registration is ignored | Another `appId` already registered that module id. |
| Schema warnings in the console | Dev-only manifest validation. Warn-only: state is never rejected. |
