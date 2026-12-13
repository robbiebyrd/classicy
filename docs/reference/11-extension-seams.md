[Reference index](../AGENT-REFERENCE.md) · §11

## 11. Other Extension Seams

| API | Purpose |
|---|---|
| `registerHyperCardPart` / `registerHyperCardCommand` / `registerHyperCardEffectHandler` / `registerHyperCardStack` / `registerHyperCardSaveProvider` (+ `registerHyperCardPartEditorMeta`, `registerHyperCardCommandEditorMeta`) | Extend HyperCard with custom parts, script commands, effects, preloaded stacks, and save backends |
| `registerAppleGuideTopic(topic: HelpTopic)` | Add help topics to Apple Guide; open one programmatically by dispatching the exported `APPLE_GUIDE_SHOW_TOPIC_EVENT` action type; `getAppleGuideTopic(id, packageId?)` reads back. A topic may name the Appearance Packages its variant is offered under (`packages`, as a screen saver's; absent or empty, every package): several variants share an id, a lookup taking the one offered under the active (or given) package, else the unrestricted one, and re-registering an id replaces only the variant offered under the same packages (Windows 98 words the built-in `ABOUT_BALLOON_HELP_TOPIC_ID` as "Using Help" for itself alone). `book` names the book the Help Topics browser lists it under. `listAppleGuideTopics(packageId?)` lists the topics offered (one per id, in first-registration order), `isAppleGuideTopicRegistered(id)` asks for any variant, `subscribeAppleGuideTopics` hears registrations, and `useAppleGuideTopic(id)` / `useAppleGuideTopics()` follow both the registry and the active package. Under `layout.help.topicWindow` `"winhelp"` (§8) `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` opens the Help Topics browser (`ClassicyHelpTopics`, window `APPLE_GUIDE_HELP_TOPICS_WINDOW_ID`; `ClassicyAppAppleGuideCloseTopics` closes it); without the key it shows the `ABOUT_BALLOON_HELP_TOPIC_ID` topic, `listAppleGuideTopics()` lists them all. A topic's window opens as Mac OS 8.1 opens a guide (Infinite Mac, 640×480 and 1024×768; About Help measured): a windoid (`windowType="utility"`: the thin drag bar with no title, drawn by the package) sized by its content, whose content area is `appleGuide.contentWidth` (341) wide and as tall as the page it shows (Mac OS 8.5: the header, the body fitted to the page's lines and the footer; 8.1's About Help page, six lines, is 146, and 8.1's windoid frame makes that window 349 × 164), so a page never scrolls and turning one grows or shrinks the window upward, its bottom-left corner fixed (8.5's Apple Video Player Guide: 245, 114 and 240 rows), at `windowLeft` (6) from the left of the desktop it opens in, its bottom `windowBottom` (21) above that desktop's bottom (`initialPosition` `[left, { bottom }]`), which at the Control Strip's own place puts it a few pixels under the strip's top as 8.1 draws it (8.1 does not follow a moved strip). Inside, at 8.1's scale: a 23 px header, the body's 12 px text on a 14 px line pitch (a blank line between paragraphs, bullets hanging at the text's margin), a 1 px rule and a 25 px footer holding the pager (the guide's own `appleGuide.pager*` sizes, 58 × 19 by the knobs; the `pager` family is every other pager's); the lines, fills and marks are each package's (`components/_AppleGuide.scss`: Platinum draws 8.1's windoid frame on whole pixels (the bar's boxes kept to its 10 rows), rolled up to its whole drag bar and frame (14 rows, then the shadow), and its frame's rows and columns, the header and footer bands and the 57 × 19 pager pixel for pixel against 8.1's About Help in Chromium and Firefox, but for the text: the disabled arrows as 8.1's 1-bit triangles, each pixel a solid box shadow, since Chromium dithers gradients; the page cell's #555555 corner pixel and the footer band's face-colored corners drawn over their lines; the header's #777777 rule). A page never scrolls: the window grows to it. Write each to the body's line budget, `appleGuidePanelLines(theme)` (the `appleGuide.panelLines` knob, six, the lines of 8.1's About Help page; exported, with `appleGuideListPanels`, from `AppleGuidePanels.tsx`); a topic whose pages follow live state gives `usePages`, a hook returning them, called while its window renders (the reducer then holds only the page's start; the window shows the last page when the list gets shorter), and splits a list with `appleGuideListPanels({ lead, items, empty, lines, last? })` (`AppleGuideListPanelsOptions`: the lead and as many one-line items as fit under it, then a panel's worth each, the topic's last panel keeping two rows for "- End -"; each item is kept to one line by the `appleGuideLine` class it puts on it), as the Keyboard Shortcuts topic does. A topic registered or re-registered while its window is open shows there at once (`subscribeAppleGuideTopics(listener)` is the registry's listener), its pages mounted afresh, so a static topic may replace a live one and the reverse. It reopens where the user left it, as 8.1's does (its record's place, given to the window as numbers); a record saved at the old 700 × 322 is forgotten on load (`migrateClassicyState`) |
| `registerClassicyScreenSaver(def)` | Add screensavers to the idle-activated Screen Saver extension, offered under the Appearance Packages `def.packages` names (see "Screen savers" below) |
| `registerClassicyLogSink(sink)` | Receive Classicy's logs, errors, and crash reports in the host app (see "Logging & diagnostics" below) |
| `ClassicyMenuBarExtension` | Add menu bar items (see §4.5) |
| `registerClassicyRecentItemsSource({ id, kind, list, subscribe? })` | Add a host's own recent items to the Apple menu's Recent Applications or Recent Documents, merged with the remembered ones by time (see "Recent Items" below) |
| `registerClassicyFindSource({ id, name, icon?, search })` | Make a host's own content findable: Find File lists the source as a channel on its Search Internet tab and calls `search(words, { signal })`, a promise of `{ name, kind, icon?, open }` results (see "Find File and search sources" below) |
| `classicyEditCommands`, `ensureEditTracker` | Programmatic Undo/Cut/Copy/Paste/Clear/Select All acting on the last-focused text field (native editing + Clipboard API); this is what `useClassicyEditMenu` uses — call directly from custom menus/toolbars. Under `layout.edit.scope` `"window"` (§8) the last field counts only while its window is active, and a command with no field does nothing |
| `classicyEditCommandsFor(field)`, `classicyEditCanUndo(field)`, `classicyEditFieldState(field)` | The same commands bound to one field whatever has the focus (a text field's own contextual menu, `textField.contextMenu`); whether that field has an edit to undo; what its selection holds (`{ selection, allSelected, text, readOnly, password }`, `selection` `null` where it cannot be read, a number field's) |
| `subscribeEditTargetState`, `getEditTargetStateSnapshot`, `getEditTargetStateServerSnapshot` | `useSyncExternalStore` source for the Edit commands' target, `{ target, selection, text, readOnly, password }`, its identity changing only when a flag does; the selection is watched (`selectionchange`, `select`, a key's release) only while something subscribes. `useClassicyEditMenu`'s Windows form (`edit.menu`) dims its items from it |
| `useFinderFolderSize`, `FinderContext` | Finder integration points |
| `useClassicyCursor()` | Platinum cursor management |
| `mergeClassicyState(base, overrides)`, `DefaultAppManagerState`, `sanitizeStateForPersistence` | Building custom `defaultState` for the provider |
| `wasHydratedFromStorage()`, `startAppManagerPersistence()`, `stopAppManagerPersistence()` | Persistence lifecycle control (tests, SSR, demos) |
| `resetStartupScreenSession()` (+ `hasShownStartupScreenThisSession`, `markStartupScreenShownThisSession`) | The startup screen shows once per browser session; reset in tests/demos |

**Keyboard Shortcuts topic** (`AppleGuideKeyboardShortcuts.tsx`, id `KEYBOARD_SHORTCUTS_TOPIC_ID`, opened by Help ▸ Keyboard Shortcuts). Topics need no API change to be live: a page is a `ReactNode`, so a page that is a component reads the store when it renders. This topic has three such pages: why Control (⌃) and Option (⌥) stand in for Command (the browser keeps ⌘, except the editing commands, which keep the browser's own keys and are listed marked "the browser's own", Ctrl on Windows and Linux); the items of the front application's menus that carry a `keyboardShortcut` (`Desktop.appMenu`, which a modal without menus of its own leaves in place, so the page keeps listing them while a dialog or alert is up; §4.5, "The bar under a modal"); and the system's (the Apple menu's `systemMenu` items, the standard Help menu's own items and extension `globalShortcuts`, listed by their optional `title`, else the extension's name). Titles are entity-decoded. `collectShortcutEntries(items)` is the exported walker.

**The front application** is `frontAppIdOf` (`ClassicyFrontAppId.ts`, store-free) / `useFrontAppId` (`ClassicyFrontApp.ts`): the focused app, except an extension that holds focus with no menu-publishing window, or an app that is not open (a state saved before the focus refused one), when it is the most recently focused open, shown non-extension app (`lastFocusedAt`), else Finder. No path focuses an app that is not open: `markAppFocused` and `focusWindow` leave the focus where it is. An extension window that publishes no menus (Apple Guide's) is a **floating window** (`isFloatingExtensionWindow`): `focusWindow` marks it active (a topic's first open included, before its window registers) but leaves `focusedAppId`, the front app's windows (they stay active), `Desktop.appMenu`, chords and keyboard alone, and `deFocusApps` keeps it active, as floating windows sit "on top of other document windows" of the active app (HIGOS7 p. 145, Figure 5-13). Typing stays with the front app's window: plain typing reaches the front app wherever DOM focus is, the Assistant and a clicked guide button included; only Enter and Space aimed at an interactive control of another window (`isActivationKeyAimedAtOtherWindowControl`) are kept from the front app's listeners, and a key a control consumes (`defaultPrevented`) is skipped by them. Activating an extension that has no document window to restore (`focusApp`: `ClassicyApp`'s container click, `ClassicyAppActivate`, `ClassicyAppFocus`) raises its most recent open window through `focusWindow` (floating, when menuless) and never marks the extension focused, so a click in a floating utility window (the Application Switcher's palette, §4.12) leaves the front app's window focused. A modal window or alert never floats, whichever app owns it: it keeps its modal band and takes the keyboard while the bar stays with the front app (its menus kept and dimmed, as under any modal: §4.5, "The bar under a modal"), and closing a window over it hands focus back to the dialog still open under it (the extension's most recent open modal), else to the extension's own menu window, else to the front application. Floating windows draw in one shared stacking context, the floating layer (`#classicy-floating-layer`, `ClassicyFloatingLayer`: an element of `ClassicyDesktop`'s own tree, so there is one per desktop, it exists before any floating window renders (a topic open at a reload included) and a server render touches no DOM; a full-size, pointer-transparent layer at z-index 356 (`CLASSICY_FLOATING_LAYER_Z_INDEX`): above the palettes and the Control Strip, 355, as Mac OS 8.5 draws its Application Switcher palette dropped over the strip, and under the modal bands and every other system layer, and at 99998 while any modal is up, over the dialog or alert, as 8.1 draws Apple Guide): every extension's floating windows portal into it and stack there by recency with z-indices 1..N (`zOrder` rank), so any number of topics or extensions stack correctly, a click raises the clicked one, and a raise moves no node in the DOM (a move resets scroll offsets, blurs focus and can drop the click in flight). A window rendered with no desktop around it (a story or a test) finds or appends a layer of its own under its root, once. With an extension in front, Hide and Hide Others are dimmed. An extension window that does publish menus is an ordinary window of the front application (the bar, the Application menu's entry and the chord scope all name it). The menu bar, Application menu (its ✓ and the Notification Manager's ◆), chord registration, the dispatcher's app scope, `ClassicyDesktop`'s bar-ownership effect, the window layer, the Notification Manager (which app hosts its alert, and which app "comes forward" to take its requests down, §4.11) and the Application Switcher (the palette's held-down button and where the chord starts, §4.12; its palette is itself a floating window) all read the front app; Hide hands the bar on from it either way.

A **windowless front app keeps its menu bar** (Mac OS): `ClassicyApp`'s optional `windowlessMenu` prop is published to `Desktop.appMenu` while the app is the front application with no open document window (a dialog, alert or palette does not count, so the menus stay the bar's under them, dimmed under a modal; SimpleText: File, Edit and Help; closing its last window opens no other, and it opens a new untitled window on launch and when opened again with no window, its `onReopen`).

**Layer order** (z-index of `.classicyWindow` and the system layers sharing the desktop's stacking context): the desktop's selection rectangle 15 (under every window, §7), background windows 20, front app's inactive windows 150, active document 300, palettes 350, Control Strip 355, **the floating layer 356 (extension windows, stacked 1..N inside it; above the Control Strip, as Mac OS 8.5 draws its Application Switcher palette over the strip: `platinum-85-switcher-over-strip.png`; 99998 while a modal is up)**, modal scrim 360, modal band 370, a window's drag outline and grow image 400 (§4.1), menu bar and raised icons 500, contextual menu 900, zoom rectangles 1000 (§4.1), crash screen 2000, menus and pop-up lists 5000 (the menu bar's 99999 while a modal is up), drag ghost 99000, error scrim 99996, red band 99997, the floating layer over a modal 99998, desktop dialogs' overlay 99999 (it takes no pointer: its alerts portal out of it), balloon help, startup and boot 100000, Screen Saver 100001, QuickTime full screen 999999 (§4.5, "The bar under a modal").

**The standard Help menu** is built by one hook, `useClassicyStandardHelpMenu` (`ClassicyStandardHelpMenu.ts`), for the screen bar and each window's own bar (`ClassicyWindowMenuBar`, window placement). In three groups divided as HIGOS8 Figure 4-2 and HIGOS7 Figure 4-88 divide them: the About item; Show/Hide Balloons (⌥H, `BALLOON_HELP_SHORTCUT`); Keyboard Shortcuts, then the app's `useClassicyHelpMenu` items and the items of any top-level "Help" menu the app publishes in `appMenu` (Finder did; the bar draws one Help menu, and a divider left at an end is trimmed). The About item's wording is the active package's `helpMenu.aboutTitle` (Platinum "About Help", HIGOS8 Figure 4-2; System 7 "About Balloon Help…", HIGOS7 Figure 4-88; absent, "About Balloon Help…"). An extension's `ClassicyGlobalShortcut` takes an optional `title`, which the topic shows.

### Authoring HyperCard stacks

A stack is plain JSON (`HCStack`): `{ name*: string, version?: "1" | "2",
size?: [w, h] (default [512, 342]), variables?: Record<string, string | number>,
backgrounds?: HCBackground[], cards*: HCCard[] (non-empty), stackScript?: HCEventHandlers }`.
Event handler keys (`HC_EVENT_NAMES`): `onOpenStack`, `onCloseStack`,
`onOpenCard`, `onCloseCard`, `onOpenBackground`, `onMouseUp`, `onMouseDown`,
`onIdle` — each an `HCAction[]`, discriminated by `do`: `go, put, add,
subtract, multiply, divide, set, show, hide, beep, play, answer, ask, visual,
wait, if, repeat, openApp` (plus registered plugin commands).

Validate with `validateStack(raw)` →
`{ ok: true, stack } | { ok: false, errors: string[] }`, preload via
`registerHyperCardStack`, and study the exported `HyperCardWelcomeStack` /
`HyperCardBuiltInStacks` as references. Save-provider authors can reuse
`serializeStack`, `stackFileName`, `downloadStack`, or
`registerDownloadSaveProvider()`.

### Screen savers

`ClassicyDesktop` auto-mounts the `ScreenSaver.app` extension: after
`timeoutMinutes` of real-world inactivity (wall clock — independent of the
Date & Time virtual clock) it covers the desktop with the selected
screensaver; any input wakes it (the waking keystroke/click is swallowed).
The core ships no saver: they come with an Appearance Package. Platinum
(`@classicy/appearance-platinum`) registers twelve After Dark-style savers
when imported (ids: `bouncing-ball`, `fade-out`, `fish`, `flying-toasters`,
`globe`, `hard-rain`, `logo`, `messages`, `messages2`, `rainstorm`,
`spotlight`, `warp`), offered under `platinum` and `system7`. System 7
(`@classicy/appearance-system7`) bundles the same registration module, so a
host loading System 7 alone gets them too (§8, "System 7"); both packages
name `defaultScreenSaver: "bouncing-ball"`. Platinum exports their components,
config schemas and options UIs under the names `@classicy/classicy` exported
them by in 3.0 (import them from the Platinum package now). Windows 98
(`@classicy/appearance-windows98`) registers its own seven, offered under
`windows98` only (ids: `3d-pipes`, `blank-screen`, `curves-and-colors`,
`flying-through-space`, `flying-windows`, `mystify-your-mind`,
`scrolling-marquee`; `defaultScreenSaver: "blank-screen"`; §8, "Windows
98"), canvas savers that pause themselves under reduced motion. The "Screen
Saver" control panel (part of `ClassicyControlPanels`) exposes saver choice,
timeout, on/off, and per-saver options.

Register your own at module scope (re-registering an id replaces it,
`packages` included, so Platinum's can be swapped out):

```tsx
import { registerClassicyScreenSaver } from '@classicy/classicy'
import { z } from 'zod'

registerClassicyScreenSaver({
    id: 'matrix',
    name: 'Matrix Rain',
    component: MatrixRain,            // FC<{ config }>: full-viewport visuals
    configSchema: z.looseObject({     // fields drive the auto-generated options form
        columns: z.number().int().min(10).max(80).default(40)
            .describe('Number of falling columns.'),
    }),
    configComponent: MatrixOptions,   // optional custom options UI (FC<{ config, onChange }>)
    transparentBackground: false,     // true = reveal the live desktop (e.g. spotlight effects)
    packages: ['platinum', 'acme'],   // offered under these Appearance Packages; omit = every package
})
```

**Which savers are offered.** Only the active Appearance Package's savers
are listed in the control panel and can run. A saver whose `packages` is
absent or empty is offered under every package; otherwise under the ids it
names. The saver in effect is the stored `selectedSaver` when offered, else
the package's `defaultScreenSaver` (an optional field on the package, naming
one of its savers; an unknown id is warned about once and ignored: the id is
checked when the package registers, so register its savers first, otherwise
a warning is logged though resolution still works, since it reads the
registry live), else the
first offered saver in registration order. The stored choice is never
overwritten, so a package switch and back restores it. With no saver offered
the panel says "This appearance has no screen savers.", Test and the Control
Strip's Sleep Now are disabled and the overlay never activates.
`ClassicyAppScreenSaverSetSaver` and `SetConfig` accept any registered saver,
including one only another package offers. To offer a Platinum saver under
your package too, re-register it with your id added to its `packages`, from the registered
definition (after `import '@classicy/appearance-platinum'`) or from the
exported parts (`ClassicyScreenSaverFish`, `FishConfigSchema`, …):

```tsx
import { getClassicyScreenSaver, registerClassicyScreenSaver } from '@classicy/classicy'
import '@classicy/appearance-platinum'

const fish = getClassicyScreenSaver('fish')
if (fish) registerClassicyScreenSaver({ ...fish, packages: [...(fish.packages ?? []), 'acme'] })
```

Keep the ids it already names (`platinum` and `system7`): a list of only
`['platinum', 'acme']` would stop offering it under System 7. Register it
after both packages' imports, since each package's bundle registers its
built-ins when it loads, replacing an earlier registration of the same id.

Options UI is two-tier: a saver's `configComponent` wins; otherwise a form is
derived from `configSchema` (number → spinner, boolean → checkbox, enum →
pop-up menu, string → input, nested object → titled group, `.describe()`
text as labels), drawn by `ClassicySchemaForm` (§4.4). `onChange`
patches are dispatched as `ClassicyAppScreenSaverSetConfig` and validated
against the schema; saved configs persist in
`apps["ScreenSaver.app"].data.saverConfigs`.

Two behavior changes in the derived form, now that `ClassicySchemaForm`
draws it:

- **Labels of undescribed fields.** A field with `.describe()` is labeled
  with that text, as before. A field without one used to show its raw key
  (`speedSeconds`); it now shows the humanized key ("Speed seconds": split on
  camel-case humps, first letter upper-cased, acronyms kept). The bundled
  savers describe every field and are unchanged; a third-party saver that
  relied on the raw key should add `.describe("…")` to keep its exact text.
- **Number entries are clamped.** A number field sends the value it shows:
  clamped to the field's `.min()`/`.max()` and rounded for `.int()` (typing
  99 in Warp's 3–9 `layers` saves 9, where it used to send 99), and an
  empty entry sends nothing. A field with no `.min()` is floored at 0, the
  spinner's own minimum: a `z.number()` meant to allow negatives now sends 0
  for −5, where it used to send −5 (the spinner showed 0 either way). Give
  such a field a custom `configComponent`.

Commands (all trusted-dispatch; `Activate` is also scriptable from HyperCard
stacks):

| Action | Payload | Effect |
|---|---|---|
| `ClassicyAppScreenSaverActivate` | — | start the saver now (ignored while disabled) |
| `ClassicyAppScreenSaverDeactivate` | — | dismiss it |
| `ClassicyAppScreenSaverSetSaver` | `{ saverId }` | choose a registered saver |
| `ClassicyAppScreenSaverSetTimeout` | `{ minutes }` | idle timeout (clamped 1–240) |
| `ClassicyAppScreenSaverSetEnabled` | `{ enabled }` | master switch (off also dismisses) |
| `ClassicyAppScreenSaverSetConfig` | `{ saverId, config }` | merge validated option values |

Registry read side: `getClassicyScreenSaver(id)`,
`listClassicyScreenSavers()` (name-sorted),
`resolveScreenSaverConfig(saver, saved?)`, and by package:
`isClassicyScreenSaverOffered(saver, packageId)`,
`listClassicyScreenSaversFor(packageId)`,
`resolveClassicyScreenSaverFor(packageId, selectedSaver?)`,
`activeClassicyScreenSaverPackageId(state?)`,
`subscribeClassicyScreenSavers(listener)` and `useClassicyScreenSavers()`
(live). The `active` flag is transient and
never persists — a reload always wakes up.

**Logo saver images.** The `logo` saver bounces one of a registry of images,
chosen in its options pop-up (config `{ logo: <id> }`). The registry, like
the saver, is `@classicy/appearance-platinum`'s; its state lives on
`globalThis`, so the copy System 7's bundle carries shares it. Three ship built in
(`CLASSICY_SCREEN_SAVER_LOGO_IDS`): `berkeley-systems` (the After Dark mark,
default), `classicy` (the Classicy wordmark) and `startup-screen` (the mark
the startup screen shows). Add your own at module scope; the pop-up is live,
and re-registering an id replaces that image in place:

```tsx
import { registerClassicyScreenSaverLogo } from '@classicy/appearance-platinum'
import logo from './acme-logo.png'

registerClassicyScreenSaverLogo({
    id: 'acme',
    name: 'Acme Corp',   // shown in the Logo pop-up
    src: logo,           // URL or data URI (or a () => string read at draw time), drawn on black
    width: 160,          // optional px; omit both to use the natural size,
    height: 60,          // give one to scale with the aspect kept
})
```

Logos list in registration order (built-ins first). Read side:
`getClassicyScreenSaverLogo(id)`, `listClassicyScreenSaverLogos()`,
`resolveClassicyScreenSaverLogo(id)` (unknown → default),
`useClassicyScreenSaverLogos()` (live), `unregisterClassicyScreenSaverLogo(id)`.
A saved config naming a logo that is no longer registered draws the default.

### Recent Items (Apple Menu Options)

The Apple menu lists **Recent Applications** and **Recent Documents**, and the
**Apple Menu Options** control panel (`AppleMenuOptions.app`, in
`ClassicyControlPanels`; `src/SystemFolder/ControlPanels/AppleMenuOptions/`)
turns them on and off and sets how many items each remembers. Story 0226-a6f.
Reference, observed on Infinite Mac (Mac OS 8.1, System 7.5.3, Mac OS 8.5):
the panel's "Recent Items" group, "Remember recently used items" (on),
Documents 10, Applications 10 (each 0–99; 999 typed is stored as 99); the
fields dim and empty while the box is off. A count is set when its field is
left, on Return, or when the panel closes, never per keystroke (a smaller
count forgets the items past it, and "15" typed over "10" passes through
"1"); a field left empty or not a number shows the stored count again.

**Behavior change for every host: the Apple menu is alphabetical.** The
Apple menu's items after the About section are now listed in alphabetical
order (HIG7 p.98, "They appear in alphabetical order in the menu", and all
three observed systems), the two Recent entries among them; before, they
were in the order the apps mounted. A host that wants items kept apart puts
them in their own group: each group a divider (`{ id: "spacer" }`) starts is
sorted on its own, and a system menu with no divider is left as it is.

**Turning Recent Items off** (it is on for every host, and keeps the user's
history in `localStorage` with the rest of the desktop): seed it off in the
provider's `defaultState`, `defaultState={{ System: { Manager: { Desktop: {
recentItems: { enabled: false } } } } }}` (merged over the defaults, so the
counts stay 10; like every seed, applied only when nothing was hydrated from
`localStorage`, so a returning user keeps what they chose), or dispatch
`ClassicyDesktopRecentItemsSetEnabled { enabled: false }` (trusted only),
which also forgets every item. The Apple menu then has no Recent
entries; the control panel stays, and the user can turn it back on.

**What is remembered** (`src/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems.ts`,
store-free, called by the kernel):

- An **application** each time `openApp` opens one that is really there:
  its `ClassicyApp` is mounted (`isClassicyAppMounted`) and the store holds
  its record. So `ClassicyAppOpen` (the Apple menu, the Control Strip, a
  HyperCard script), a desktop icon (`ClassicyDesktopIconOpen`), a Finder
  app shortcut and a document that opens its app all count, while an id
  nothing mounted (a stack script's invention, a removed app's saved record)
  never does, however often it is opened, trusted or not. Only an app the
  user can find, on the desktop or in the Applications folder (it has an
  `app_shortcut` icon record, which `ClassicyApp` registers for either) or
  in the Apple menu (`addSystemMenu`): an app with none of the three (Web
  Viewer, opened only by its pages) is never listed, since chosen on its
  own it would have nothing to show. Never the Finder, an extension, or an
  app whose manifest says `controlPanel: true` (the Mac remembered
  applications; a control panel opened from the Apple menu was not added). It is remembered by its **internal** name; the menu shows the name
  its record holds now, by the active package's display name (§8, "App
  display overrides").
- A **document** each time one is opened, through the one helper
  `recordClassicyRecentDocument(ds, path)`, which remembers a path only when
  it names a file in the desktop's file system (`isClassicyRecentDocumentPath`:
  an entry that is not a folder or disk, read with `peekClassicyFileSystemEntry`,
  which looks at the live tree without building a file system), the one the
  provider's `fileSystemStorageKey` names (default `"classicyStorage"`; §1
  provider props), as the Finder, the apps and the Recent Documents menu all
  read it. So a
  generic-queue `path` that is a URL or a key is queued as before but not
  remembered. The opens that record: the Finder's routing
  (`ClassicyAppFinderOpenFile` → `routeClassicyAppOpenFile`, an app's own
  OpenFile case when its trust permits it; a QuickTime document the Finder
  hands to Movie Player), the generic `ClassicyApp${name}OpenFile` queue
  (`data.openFiles`; SimpleText's File ▸ Open… and HyperCard's Open Stack…
  use it), the apps' own actions (`ClassicyAppPDFViewerOpenFile`,
  `ClassicyAppPictureViewerOpenFile`, `ClassicyAppMoviePlayerOpenFile`, a path
  given to their `OpenDocument`/`OpenDocuments`, never a URL document, and
  `ClassicyAppHyperCardOpenStack` with a `stackSource` path), and the Open
  dialog: `ClassicyFileDialog` (Standard File) dispatches
  `ClassicyDesktopRecentItemsRecordDocument { path }` for each chosen file of
  the Classicy file system before calling `onOpenFunc`. So **a file chosen in
  any app's Open dialog is a recent document**, a host app's
  `ClassicyFileOpenDialog` included, whatever the app then does with it, as
  every file chosen in Standard File was on the Mac. `ClassicyFileInput`
  records nothing: it picks files from the host computer (the browser's own
  picker), which are not in the Classicy file system. A host app that opens
  documents by its own action calls `openApp(ds, id, name, icon, { document:
  path })`, or `recordClassicyRecentDocument(ds, path)`.
- Each use moves the item to the front; one per app or path; the oldest past
  the count is forgotten. `ClassicyAppFinderPathsMoved` moves a document's
  path with it (a moved document, or one in a moved folder), as the Mac's
  aliases followed their originals, **into the Trash too**, and back out on
  Restore. Choosing a document whose original is in the Trash draws the
  Finder's alert, "The alias “<name>” could not be opened, because the
  original item is in the trash.", opens nothing, and keeps the item (Mac OS
  8.1, observed); Restore makes it open again, Empty Trash makes it missing.

**Opening and quitting an app** (`ClassicyAppHelpers.ts`). Mac OS 8.1,
observed on Infinite Mac: a document launching SimpleText shows that
document alone; quitting with a document open and relaunching shows a new
untitled window only.

- `openApp(ds, appId, name, icon, options?)` (§2 helpers) opens an app
  **plainly**. An app already running with a window open only comes forward
  (`focusApp`), its windows as they were and a closed one left closed, as
  Mac OS 8.1's Process Manager activates a running application (the Apple
  menu's Find File leaves a closed Find window closed behind Items Found;
  finder fix round, finding 17). Otherwise it reopens every window it
  closed whose `ClassicyWindow` is mounted (`ClassicyMountedWindows.internal.ts`); a window that is not
  mounted (its app was quit, or the document it showed closed) reopens itself
  if and when it mounts (`ClassicyWindowOpen` on a closed record), so no
  window record ever reads open with nothing on screen. A plain open of an app
  **already running** with no window open afterward is Finder 8's reopen
  (TN1102, https://developer.apple.com/library/archive/technotes/tn/tn1102.html;
  never during its launch or for a document's open): `openApp` counts it
  (`reopened`, session state, cleared by a quit) and `ClassicyApp`'s `onReopen` shows a window as on launch
  (SimpleText: a new untitled window, as Mac OS 8.1's SimpleText did when
  chosen again with every window closed); an app without `onReopen` just
  comes to the front, its `windowlessMenu` in the bar.
- With `options.document` (a path) or `options.windows` (ids), it opens the
  app **for a document**: only the document's windows reopen and come to the
  front (`` `${appId}_file_${document}` ``, which `classicyDocumentWindowId`
  builds, and the ids in `windows`), and every other window the app closed
  stays closed. When this launches the app (it was not open, and its
  `ClassicyApp` is mounted), the windows that mount with the launch are held
  to the same rule (`launchedFor`, `mayClassicyWindowReopen`, read by
  `ClassicyWindowOpen`), except a modal window (a dialog the document's
  opening shows, such as a HyperCard stack's `answer`) and a utility window
  (a palette, such as HyperCard's Tools and Info), which always open: after
  a quit, or on a first launch, a document open shows only that document and
  its dialogs and palettes, never a main window or one the user closed.
  `ClassicyApp` ends the launch once those windows have registered
  (`ClassicyAppLaunchSettled`, `settleAppLaunch`). If none of the windows
  the hold applies to opened (the launch named none the app draws: a host
  showing its documents in a window of its own; a dialog or palette that
  opened does not count), the end **fails open**: every mounted window
  reopens, as on a plain launch, so the app is never left in front with
  nothing on screen but a palette. The end also fronts the window the app last had in
  front when none is. `launching` and `launchedFor` are session state,
  stripped on save.
- `closeApp` (Quit) closes the app's windows and its documents: it empties
  `data.openFiles`, and runs the app's quit handler for documents kept
  elsewhere (`registerClassicyAppQuitHandler`, internal: Web Viewer's
  `openUrls`, HyperCard's `openStacks` and `activeStackId`; a stack's edit
  session stays, and HyperCard's Quit asks about it first; reopened, the
  stack shows its Tools and Info palettes again). So a later launch never
  brings back a document the app had open before it quit. On a plain
  relaunch Movie Player and Picture Viewer load their sample again, as on
  their first launch (the check restarts on every launch, a Quit and a
  relaunch in one tick included); HyperCard shows its empty window;
  SimpleText a new untitled window. **PDF Viewer** opens only documents and
  has no window without one, so a launch that opens none shows its Open
  dialog (a Quit and a relaunch in one tick included: it reads the launch's
  `launching` mark), and so does opening it again while it runs with no
  window (`onReopen`, Finder 8's reopen). With no document (Cancel in that
  dialog, its last document closed, or a saved session that left it open
  with none) it keeps running with no window, its File (Open…, Quit) and
  Help menus in the bar (`windowlessMenu`), as a Mac application with every
  window closed does. (Story 0226-a6f had it quit there, while an app with
  no window had no menu bar to quit it from; re-review 3's N4, done when
  windowless menus arrived.)
- `ClassicyAppClose` is the immediate quit: it discards what the app has
  not saved. `requestClassicyAppQuit(appId)` (§2, "Quitting with unsaved
  work") quits as the app's File > Quit does, asking first.
- **SimpleText asks before it discards text** (Mac OS 8.1's SimpleText,
  observed): closing a window, or quitting (its File > Quit, or
  `requestClassicyAppQuit`), with unsaved text (an untitled window typed in,
  a file edited since it was opened or saved) shows a caution alert, "Save
  changes to the document “<title>” before closing?" (the same words for a
  Quit; a new document is "untitled", as on 8.1), with **Don’t Save**,
  **Cancel** and **Save**, Save the default, in a movable modal dialog box's
  frame (gray, as 8.1 draws it: `ClassicyAlert`'s `dialogBox`). Cancel keeps
  the document, and stops the Quit; Save writes a file (an untitled one
  through the Save dialog, whose Cancel cancels the close; a Save As… chosen
  from the menu meanwhile is a Save As, which also answers the alert). A
  Quit asks about each unsaved document in turn, the front window first,
  closing each as it is answered, as the Mac did; Cancel leaves the rest
  open. Two paths SimpleText cannot ask on: a reload or closing the browser
  tab, where the browser's own confirmation asks instead (SimpleText
  registers a `beforeunload` handler while any document is unsaved), and a
  `ClassicyAppClose` dispatched from code, which quits at once and discards
  unsaved text (a host that wants the alert calls
  `requestClassicyAppQuit("SimpleText.app")`); one dispatched while the
  alert is up answers it Cancel and removes it (a request waiting on it
  resolves `false`), so it never reappears beside a relaunched SimpleText.

**The window-id convention** (a host app's document windows). The kernel
names a document's window `` `${appId}_file_${path}` ``. `ClassicyApp` draws
its own windows for `data.openFiles` under that id (`handlesOwnFiles`
`false`). What a host app does:

1. **Its documents on the generic queue, in windows it draws**
   (`handlesOwnFiles`, as SimpleText and PDF Viewer do): give the window it
   draws for a queued path the id `` `${appId}_file_${path}` ``
   (`classicyDocumentWindowId(appId, path)`), so a document open reopens and
   fronts that window only, and a document launch shows it alone; and
   dispatch `` `ClassicyApp${name}CloseFile` `` with the path when that
   window closes, so the path leaves the queue (the window unmounts, and the
   next open of the document queues it again and the window opens, in
   front).
2. **Its documents opened by its own action** (its reducer calls
   `openApp(ds, id, name, icon, { document: path })`): pass the ids of the
   windows that show the document too, `{ document: path, windows: [id] }`,
   as Movie Player, Picture Viewer (`moviePlayerWindowId`,
   `pictureViewerWindowId`), Web Viewer (`` `${appId}_url_${url}` ``) and
   HyperCard (`hypercard_main`) do. Then a document launch shows those
   windows alone.

A host that does neither still shows its documents. A document already
queued with no `` `${appId}_file_${path}` `` window makes the generic queue
reopen every window the app closed, as a plain open, so a closed window of
its own comes back; and a document launch that opens none of the app's
windows fails open, as above, so its windows open as on a plain launch.

State, persisted with the desktop (`System.Manager.Desktop.recentItems`,
`ClassicyStoreRecentItems`; `defaultClassicyRecentItemsState()` in the
default state; a state saved before it existed gets the defaults by the load
merge; `normalizeClassicyRecentItems` reads any stored shape, and a
`migrateClassicyState` step stores a malformed one normalized on load):

```ts
{ enabled: boolean, counts: { application: number, document: number },
  items: { kind: "application" | "document", appId?, path?, name, at }[] } // newest first
```

Actions (prefix `ClassicyDesktopRecentItems`, routed before `ClassicyDesktop*`,
so on the untrusted floor):

| Action | Payload | Effect |
|---|---|---|
| `ClassicyDesktopRecentItemsSetEnabled` | `{ enabled }` | Off removes both entries from the Apple menu and **forgets every item** (the Mac emptied its Recent folders); on again starts empty |
| `ClassicyDesktopRecentItemsSetCount` | `{ kind, count }` | Clamped to a whole number 0–99; items past it are forgotten |
| `ClassicyDesktopRecentItemsRecordDocument` | `{ path }` | Remember a document opened outside the reducers (the Open dialog), when `path` names a file |
| `ClassicyDesktopRecentItemsForget` | `{ kind, appId \| path }` | Forget one item |
| `ClassicyDesktopRecentItemsMissing` | `{ kind, appId \| path, name? }` | Forget it (when it is remembered) and show the Finder's alert: "The alias “<name>” could not be opened, because the original item could not be found." (Mac OS 8.1's wording, a stop alert with OK) |

**In the Apple menu** (`ClassicyRecentItemsMenu.ts`,
`useClassicyRecentItemsMenuItems`): each entry is drawn with its folder icon
(`system.folders.applications`, the Applications folder's art, which is the
Recent Applications folder's in the Mac OS 8.1 capture; and
`system.folders.recentDocuments`; System 7 shows its generic folder for both)
among the Apple menu's items, sorted as above
(`withClassicyRecentItemsMenuItems`). Its submenu lists the newest items up to
the count, **alphabetically, by name, without icons** (as all three systems
draw them). An empty one is dimmed with no submenu (the Mac opened the empty
folder; Classicy has none). Choosing a document opens it the way the Finder
would (`openClassicyFileSystemPath(fs, path, dispatch)`,
`SystemResources/File/ClassicyFileOpen.ts`: a folder or disk in a Finder
window, anything else through `ClassicyAppFinderOpenFile`; reusable by any
surface that opens a path it holds); choosing an application dispatches
`ClassicyAppOpen` with its record. A document no longer at its path, or an
application no longer mounted, draws the missing-alias alert and is dropped
(the Mac kept a broken alias, but the user could delete it from the Recent
folder; Classicy has none). The Mac's Recent Servers and the panel's Submenus
group are left out: Classicy has no file servers, and its Apple menu no
folders of its own.

**Host items**: `registerClassicyRecentItemsSource({ id, kind, list,
subscribe? })` (`ClassicyRecentItemsSources.ts`; returns the unregister;
registering an `id` again replaces it; `unregisterClassicyRecentItemsSource(id)`)
adds items such as recently viewed pages. `list()` returns `{ name, at (Date
or ms), key?, open?, appId?, path? }[]`, read whenever the menu bar draws; an
item opens by `open()` first (one that throws is logged and changes
nothing), else `path` (through the Finder), else `appId`; it is shown by its
own `name`, even when it names a known app. Its items merge with the
remembered ones **by time** under the same count, and one naming a
remembered document's path (or app id) meets it, the newer use winning;
items of two sources stay apart even when they share a `key`; Classicy never
stores them. One that cannot be opened draws the missing-alias alert, as its
own kind, and forgets nothing remembered. Pass `subscribe(onChange)` to
redraw an open menu when they change. An item with no name, time or opener,
and a `list` that throws, are skipped with one `ClassicyRecentItems` warning
per source.

**Analytics**: every Recent item in the menu carries
`ClassicyMenuItem.analyticsPrivate`, so its `hover`/`selected` payloads hold
only its id (`apple-recent-documents-3`), `disabled`, `event` and
`childrenCount`, never its name, icon or path; the alerts are
`analyticsExclude`. Any host menu item standing for user data can set the flag
too. (A document reopened from the menu opens its window as the Finder would,
and that window's *title* reaches GA as every window title does, §9.)

### Find File and search sources

**Find File** (`FindFile.app`, `src/SystemFolder/FindFile/`, mounted by
`ClassicyDesktop`, always on; story 0227-815) is Mac OS 8.1's: the Finder's
File ▸ Find… (**⌥F**; 8.1's ⌘F, HIG7 Table 4-3) on every Finder File menu,
the desktop's included, and an Apple-menu entry, launch it or bring it to
the front with its windows in their own order, Items Found still in front
when it was and a closed Find window left closed while Items Found is open,
as 8.1's ⌘F and Apple menu did (the Finder's Find…:
`ClassicyAppFindFileShowFind`; the Apple-menu entry: a plain
`ClassicyAppOpen`, which activates a running application as it is,
`openApp`); Find File's own File ▸
Find… brings the Find window itself forward (`findWindow: true`). Reference, observed on
Infinite Mac (Mac OS 8.0 and 8.1, the same Find File; System 7.5.3; and
Sherlock in Mac OS 8.5; HIGOS8 1997 Figure 1-2 draws the window). The
captures cited below are in `packages/appearance/platinum/resources/screenshots/find-file/`
(never published).

- **The Find window** (no title-bar icon, as 8.1's): "Find items [location]
  whose", then rows of [criterion] [operator] [value], More Choices (dimmed
  at ten rows), Fewer Choices (shown with two rows or more) and Find (the
  default; it reads Stop while a search runs, every control dims,
  "Items Found:N" counts what it has found so far beside Stop, and the
  asynchronous arrows spin after "whose" (`ClassicyProgressBar`'s
  `chasingArrows`, HIGOS8 p.53), as 8.1's do,
  `81-contents-searching-count.png`). The location pop-up: on all
  disks, on local disks (the default), on the desktop (the Desktop Folder
  itself and what is in it: 8.1 listed the Desktop Folder too,
  `81-within-2-months-of-09-22-desktop-folder-only.png`), in the Finder
  selection (`selection`, below), then on each disk by name. 8.1's "on
  mounted servers" (dimmed with none mounted) is left out, Classicy having
  no file servers. The pop-up's choices stay out of analytics
  (`analyticsPrivate`: they name the user's disks). It is kept across launches (`data.location`,
  `ClassicyAppFindFileSetLocation`), except the Finder selection, which a
  launch turns to "on all disks" (8.1 relaunched that way with a folder
  still selected); the rows start again as one empty name row.
- **In the Finder selection** (Mac OS 8.1, observed on Infinite Mac in the
  feature-review integration): it searches each folder or disk the Finder
  has selected, the folder itself and everything inside it at any depth,
  and nothing beside it ("games" with Games selected found Games and four
  items in it, not the "Alt Games" a search of the local disks found;
  System 7.5.3's Find File offers the same choice and found the same five,
  so both packages show it); a
  selected disk is searched as "on" that disk is, its Trash items
  included, and the selected Trash as the Trash; a selected file is left
  out (8.1 did not find Scrapbook File beside the Fonts folder), so with
  only files, or nothing, selected the choice is dimmed (the pop-up's
  dimmed item, `ClassicyPopUpMenuOption.disabled`). The selection is read
  when Find is clicked; with no folder left selected then, Find searches
  every disk and the choice becomes "on all disks" (8.1 did both), which
  the pop-up shows as soon as the selection empties. "The Finder
  selection" is the selection of the place the user acted in last, a
  Finder window or the desktop, that still selects something
  (`ClassicyFinderSelection.internal.ts`, `getClassicyFinderSelection`):
  8.1 had one selection, wherever it was made last (a folder opened from
  its window stayed the selection while its new window came forward, and
  Find File searched it), so the place acted in last was always the one
  searched; Classicy, which keeps a selection in each window and one on
  the desktop, takes the place whose selection changed last or that was
  acted in again since: a click on the item already selected
  (`ClassicyFileBrowser`'s `onSelectionTouch`), a window becoming the
  focused one, or a click on the desktop itself or one of its icons (the
  icon already selected and the contextual click included; read from the
  click in the capture phase, never inferred from "the Finder in front
  with no window focused", which is also the passing state while a window
  Find File opens has not mounted) touch it
  (`touchClassicyFinderWindowSelection`,
  `touchClassicyFinderDesktopSelection`), a place selecting nothing being
  passed over. A click on the bare desktop empties the desktop's
  selection only: a window's still-highlighted selection stays the Finder
  selection, where 8.1's one selection emptied (Classicy draws every
  window's selection). Each Finder window publishes its
  `ClassicyFileBrowser`'s `onSelectionChange` (an item that left the
  folder, trashed or moved, drops out of it, in either view), and the
  Finder the desktop's selected icons' paths (an app shortcut is no item),
  session only: never in the store, a snapshot or localStorage, a
  window's going with the window. `classicyFindSelectionFolders(fs,
  paths)` names what a selection searches; `searchClassicyFileSystem`
  takes `location: "selection"` with `selection: paths`. More Choices adds the first criterion no row uses (8.1: name, then
  size, then kind; after a row of size, name).
- **Criteria and operators** (`CLASSICY_FIND_CRITERIA`,
  `ClassicyFindCriteria.ts`; every row must match):

  | Criterion | Operators | Value | Classicy reads |
  |---|---|---|---|
  | name | contains, starts with, ends with, is, is not, doesn't contain | text (case ignored) | the item's name |
  | size | is less than, is greater than | K (128) | files only: a size Classicy holds answers at once (`_data`'s length, a recorded `_size`); any other (compressed `_data`, a `_url` file's HEAD request, `fs.size`) is read only for a file every other row matched, a few at a time, under the search's signal; one that cannot be read is not asked again while Find File runs |
  | kind | is, is not | alias, application, clipping file, control panel, document, extension, folder, font, letter, sound, stationery | `classicyFindKindOf`: a folder or disk is a folder, a shortcut an alias, an app shortcut an application, an extension an extension, audio (or a QuickTime file of format Audio) a sound, any other file a document; Classicy has no clipping files, control panel files, fonts, letters or stationery |
  | label | is, is not | None, Essential, Hot, In Progress, Cool, Personal, Project 1, Project 2 | `_label`, when it is one of the seven, else None |
  | date created, date modified | is, is before, is after, is not, is within 1/2/3 days of, 1/2/3 weeks of, 1/2/3/6 months of | a day (today on Classicy's clock) | `_createdOn` / `_modifiedOn`, by day in the clock's zone; an item without the date matches none. "Is within N of" a day D, as 8.1 measured it (below): N days is D−N through D+N; a week counts 7 days and a month 31 (not calendar months), with one day more before D than after it: N weeks is D−7N−1 through D+7N, N months D−31N−1 through D+31N |
  | version | is, is not | text | `_version` |
  | comments | contain, do not contain | text | `_comments` |
  | lock attribute | is | locked, unlocked | files only: `_readOnly` |
  | folder attribute | is, is not | empty, shared, mounted | folders only: empty is no visible item; none is shared or mounted |
  | file type | is, is not | text | `_type` (`text_file`, `pdf`, …) |
  | creator | is, is not | text | `_creator` |
  | contents (Option) | contain, do not contain | text (case ignored) | files only: their `_data`, inflated when it is gzip + base64url (`compressToBase64`) and read as UTF-8, else read as text (a note that merely begins "H4sI" is text), only for a file every other row matched, a few at a time, under the search's signal; at most its first `CLASSICY_FIND_CONTENTS_LIMIT` (5 MiB: Classicy keeps its tree in localStorage, 5 MiB per origin in every browser, MDN "Storage quotas and eviction criteria", so no plain stored file is longer; a compressed one is inflated chunk by chunk and cut there), the inflation ending as soon as the signal aborts; the read phase yields to the event loop every 8 ms; a `_url` file's contents are never fetched, so it matches neither operator; an empty value matches every file with data |
  | name/icon lock (Option) | is | locked, unlocked | `_nameLocked` |
  | visibility (Option) | is | invisible, visible | `_invisible` |

  The last three are 8.1's hidden criteria: they are listed only when the
  criterion pop-up is opened with Option held (or the row already uses one,
  `81-criteria-popup-option-row-keeps-hidden.png`). Contents is 8.1's
  (`81-contents-operators.png`): it ignored case ("infinite macintosh"
  found the Stickies file, `81-contents-found-case-insensitive.png`), found
  no folder ("do not contain zzq" on a desktop of folders found none,
  `81-contents-do-not-contain-no-folders.png`), refused no empty value and
  matched a file with it (`81-contents-empty-*.png`). 8.1's fourth, custom
  icon, is left out: an entry's `_icon` is how every special folder is
  drawn, so "custom" has no meaning. "Is within N of" was measured on 8.1
  with three folders modified 11/24/26, searched on the desktop: 1 day of
  11/23 and 11/25 found them, of 11/22 and 11/26 did not; 1 week of 12/2
  found them (8 days after) and of 11/16 did not (8 days before); 2 weeks
  of 12/9 found them, of 12/10 and 11/9 did not; 1 month of 12/26 and 10/24
  found them, of 12/27 and 10/23 did not; 2 months of 9/23 and 6 months of
  5/22 found them (62 and 186 days), of 9/22 and 5/21 did not
  (`81-within-*.png`). The other spans follow the same rule. Find refuses, with 8.1's
  caution alert and words, an empty name ("Please enter a name before
  searching."), and kind is folder with a size or a lock row ("You have
  asked to search for items which are folders, but also specified a file
  size. …", "… a lock status. Only files can be locked. …";
  `classicyFindCriteriaProblem`).
- **What is searched** (`searchClassicyFileSystem(fs, { location, criteria,
  signal, timeZoneOffsetMinutes, onProgress?, memory? })`, async, abortable,
  yielding every 250 items; `onProgress(n)` counts the items found so far):
  it checks every row that needs no read first, then reads a size or
  contents only for the items that passed them, at most four reads at once
  across the session, under `signal`; a name search over files behind URLs
  makes no request at all. Results carry a `size` only when a size row read
  it. The live shared tree of the desktop's `fileSystemStorageKey`
  (`useClassicyFileSystem()`), under the disks (and the Trash, its items
  under the disk they came from, `_trashedFrom`), the Desktop Folder, or
  one disk. An invisible item is never found unless a visibility row asks
  for it (8.1 found Desktop DB only that way), but the search looks inside
  invisible folders (8.1 found an item in the Trash). Classicy's Desktop
  Folder is invisible only to keep it out of Finder windows; it counts as
  visible, as the Mac's is. Disks themselves are never results.
- **Items Found** (`FindFile.app_results`, no title-bar icon): one window,
  reused by each search (results replace the last; "No items were found."
  is a note alert and leaves the last results as they were; a search that
  fails is logged and told in a stop alert, "The search could not be
  completed because an unexpected error occurred.", HIG7 pp.196 and 310).
  The list (Name, Size, Kind, Last Modified; sorted by name, the first item
  selected, its name highlighted as the Finder's list view does, the list
  holding the keyboard) over the path pane, the selected item under its
  disk and folders, indented, with icons (double-click one to open it; an
  item in the Trash sits under its disk's Trash, "Macintosh HD › Trash ›
  item", as on 8.1); then "Found N Items" ("Found 1 Item"). The list draws
  only the rows in view (`ClassicyTable`'s `windowed`), reads a file's size
  as its row is drawn (all of them when sorted by size), and draws nothing
  again for a keystroke in the Find window or a write elsewhere in the tree
  (it is memoized; a row whose item draws the same keeps its object): in
  jsdom, 2,000 results opened in 0.8 s instead of 3.1 s, with 60 rows drawn
  instead of 2,000, a keystroke cost 6 ms instead of 580 and an unrelated
  write 22 ms instead of 620. Last Modified shows Classicy's clock, as the
  date rows compare. The View menu sorts by Name, Size, Kind or Date and
  follows a header click, which drops the selection (8.1); the Label menu
  sets the selected file's label (not for a read-only, system or derived
  item). Results follow the live tree: an item that has gone leaves the
  list, and each row is drawn from the item now at its path. Closing Items
  Found leaves the Find window and ends its size reads; closing the last
  window quits Find File, as 8.1 did; a reload closes an Items Found window
  saved open (its results were the session's).
- **Opening and revealing**: Open Item (**⌥O**, double-click, Return) opens a
  result with `openClassicyFileSystemPath`, the Finder's routing under the
  trust of the dispatch (a document is recorded under Recent Documents
  exactly as a Finder open is; a folder comes to the front in its Finder
  window). Open Enclosing Folder (**⌥E**) uses
  `revealClassicyFileSystemPath(fs, path, dispatch)` →
  `"revealed" | "invisible" | "missing"`: the Finder comes to the front with
  the item selected in its folder's window, or on the desktop for an item in
  the Desktop Folder (`ClassicyAppFinderRevealItem`, §2). A reveal is spent
  once shown: the window sends `ClassicyAppFinderRevealDone { seq }`, and
  closing the folder's window forgets it too, so the folder opened again by
  hand selects nothing. An invisible item,
  or one inside an invisible folder (the Trash included), is refused with
  8.1's alert, "Unable to open enclosing folder for “name” because it is
  invisible (or is inside an invisible folder)."
- **Menus**, on both windows: File (About, Find… ⌥F, Close Window ⌥W, More
  Choices ⌥M, Fewer Choices ⌥R, Open Item ⌥O, Open Enclosing Folder ⌥E,
  Quit ⌥Q: 8.1's ⌘ keys on Option, the browser keeping ⌘), Edit (the
  standard text Edit menu), View, Label. 8.1's Print Item, Get Info,
  Sharing… and Preferences (list font, "full descriptions") are left out:
  Classicy has no printing, Get Info or file sharing, and the list draws in
  the theme's font.

**Search sources** (`registerClassicyFindSource`,
`ClassicyFindSources.ts`) make a host's own content findable, after
Sherlock's Search Internet (Mac OS 8.5: "Words", a list of sites each with an
On box, Search). With one or more registered, Find File gains tabs, Find File
and Search Internet (8.5's names; without any, it is 8.1's window, no tabs).
A host whose content is not on the Internet names them in its own words:

```ts
import { registerClassicyFindSource, dispatch } from '@classicy/classicy'

registerClassicyFindSource({
    id: 'my-archive',              // registering an id again replaces it in place
    name: 'The Archive',           // the channel list and the results' Site column
    icon: archiveIcon,             // optional
    search: async (words, { signal }) => {
        const res = await fetch(`/api/search?q=${encodeURIComponent(words)}`, { signal })
        const hits = await res.json()
        return hits.map((hit) => ({
            name: hit.title,           // required
            kind: 'broadcast',         // required: the Kind column
            icon: hit.thumb,           // optional
            open: () => dispatch({ type: 'ClassicyDesktopOpenUrl', url: hit.url, disposition: 'browser-new' }),
        }))
    },
    timeoutMs: 15_000,             // optional: give up after 15 s (default 30 s)
}, {
    // optional: in place of Sherlock's "Search Internet", "Search Sites", "Site"
    labels: { tab: 'Search Archive', sites: 'Collections', site: 'Collection' },
})
```

- `search(query, { signal })` gets the words typed and returns a promise of
  results; each source switched on is asked at once. `signal` aborts when a
  new search starts (Return in the Words field while one runs; a search on
  the Find File tab too), on Stop, when Find File quits, or when the source
  has not settled within its `timeoutMs` (default
  `CLASSICY_FIND_SOURCE_TIMEOUT_MS`, 30 s: Classicy's bound, Sherlock's own
  was not observed): stop work and settle. Whatever a source answers after
  its signal aborted is ignored; a source given up is logged at `warn`
  (outcome `timedOut`). While the sources search, the Find File tab stays
  usable (each tab dims only for its own search).
- Labels: `registerClassicyFindSource(source, { labels })` names the tab,
  the list of sources and the results' site column (`tab`, `sites`, `site`;
  each a single line of 1 to 64 characters, else ignored with a `warn`);
  the first source registered with labels names them, a label left out
  keeping Sherlock's word; registering a source again replaces its labels
  too (without `labels`, it has none). `getClassicyFindSourceLabels()` /
  `useClassicyFindSourceLabels()` read them; `CLASSICY_FIND_SOURCE_LABELS`
  holds Sherlock's.
- Isolation: a source that throws, rejects or resolves with no array gives
  no results and is logged, `classicyLog("error", "ClassicyFindFile",
  'Search source "<id>" failed', { source, error })`; the others are shown.
  Results without a string `name` and `kind` and an `open` function are
  dropped with a `warn`. An aborted search logs nothing.
- Results list each source's in registration order (its own order kept),
  under Name, Kind and Site, then sorted by the list; the path pane shows
  the site, then the result. Open Item calls `open()` through
  `openClassicyFindSourceResult` (a throw, or a returned promise that
  rejects, is logged at `error`); Open Enclosing Folder is dimmed for them.
- `unregisterClassicyFindSource(id)`, `listClassicyFindSources()`,
  `subscribeClassicyFindSources(listener)` and `useClassicyFindSources()`
  read and follow the registry; `searchClassicyFindSources(query, {
  sourceIds?, signal, onResults? })` runs them as Find File does.
- **Both packages show the channels.** System 7.5 had Find File but no
  Sherlock; System 7 shows them anyway (in its own tab look), so a host's
  content stays findable whichever package is drawn. A host without sources
  sees System 7.5's own Find File, which is 8.1's (observed on 7.5.3).
- **Windows 98's Find: All Files** (finder round 5). Under a package whose
  layout says `find.window: "filesOrFolders"` (Windows 98; `ClassicyAppearanceLayout.find`)
  `FindFile` draws `FindFilesOrFolders` (`FindFilesOrFolders.internal.tsx`;
  data and text in `ClassicyFindFilesOrFolders.ts`) instead of the Find and
  Items Found windows, takes no Apple menu entry (`addSystemMenu` off, so
  Start ▸ Settings ▸ Control Panel does not list it) and is mounted under the
  taskbar (`ClassicyDesktop` mounts no Find under a taskbar without the key).
  Its texts and layout are Windows 98 SE's shell32.dll (the CD's
  WIN98_41.CAB): dialog 1062 (tabs, Find Now `i`, Stop `p`, New Search `w`,
  the SysAnimate32 of AVI 151), pages 1066 Name & Location (Named `N`,
  Containing text `C`, Look in `L`, Browse... `B`, Include subfolders `s`),
  1068 Date (All files `A`, Find all files `n` with Modified / Created / Last
  accessed, between `b` … and …, during the previous `s` N month(s), during
  the previous `d` N day(s)) and 1067 Advanced (Of type `t`, All Files and
  Folders first; Size is `S` blank / At least / At most, N KB), strings
  9232-9250 and menu 303; the package places each control at its template's
  dialog units (`components/_FindFiles.scss`), but for Browse... and the Date
  page's range rows, moved up so Classicy's taller fields stay in the page;
  each range's static text dims with its row
  (`bin/check-find-files-geometry.ts --url <example app> [--browser
  chromium|firefox]` checks in a browser that every page's controls lie in
  the tab control, none on another, and that a search finding 400 files
  keeps the list and the status bar in the window, scrolls the list and
  draws only the rows in view). Opened by Start ▸ Find ▸ Files
  or Folders..., the Start button's Find... and F3
  (`useClassicyFindFilesKey(enabled)`, `classicyFindFilesKeyTarget`: the
  focused Finder window's folder; My Computer's window,
  `FIND_FILE_LOOK_IN_MY_COMPUTER`, which Find takes as Look in My Computer;
  any other Finder window (Control Panel, a Properties sheet), Find's
  default; no window, the desktop's; another application in front keeps its
  F3, and while the Finder is in front the browser's find in page never
  opens), all through `ClassicyAppFindFileShowFind { lookIn? }`,
  whose `lookIn` and `lookInSeq` the reducer writes to `data` only under the
  key. The title follows the criteria ("Find: All Files", "Find: Files named
  plan containing text big", "Find: Files of type Text Document"). The
  criteria become Find File's rows (`classicyFindFilesCriteria`): `name`
  `matchesSpec` (`classicyFindNameSpecs`: `;` or `,` apart, quotes keep one
  whole; `classicyFindNameSpecMatches`: a plain name found within the item's
  name, `*` and `?` over the whole name, `*.*` everything), `contents`
  `contain` or `containCase` (Options ▸ Case Sensitive), `dateModified` /
  `dateCreated` `between` (`YYYY-MM-DD..YYYY-MM-DD`, both days; the previous
  N months or days end today on Classicy's clock; Last accessed is dimmed:
  no access date is kept), `fileType` `is` and `size` `atLeast` / `atMost`.
  Look in is a location: `folder:<path>` (`classicyFindFolderLocation`,
  `classicyFindLocationFolder`; the Desktop is its Desktop Folder, a disk its
  root, Browse for Folder's choice or F3's folder), `all` (My Computer) or
  `local` ("Local hard drives (…)"), searched with `subfolders` (Include
  subfolders; `false` searches only the items directly in each place). Results:
  `ClassicyTable` (Name with its 16 px icon, In Folder, Size "n KB" rounded up,
  Type by the package's names, Modified "M/d/yy h:mm AM" on Classicy's
  clock), multiple selection, double-click or Enter opens
  (`openClassicyFileSystemPath`), the status bar (`headerVariant` "status")
  "n file(s) found" and, once a search ends, "Monitoring New Items": the
  search runs again, quietly, whenever the tree changes. While a search
  runs its items are listed as they are found (`searchClassicyFileSystem`'s
  `onResult`, the first listing 250 ms after the first item and each adding
  at most 2,000 items (`createClassicyFindFilesLister`,
  `FindFilesListing.internal.ts`), the rest on the next turns of the event
  loop, as the search's end and Stop list what is left; the table is `windowed`, and the
  window is a column of flex boxes down to the list, which starts at the
  package's least height (Windows 98: 127 px) and takes the room a resize or
  Maximize gives, so the list scrolls inside the window and the status bar
  stays in it however many items are found). A listing costs what its new
  items do, not the list's length (finder round 7): the rows are kept from
  one listing to the next (`createClassicyFindFilesRows`,
  `FindFilesRows.internal.ts`, a row that draws the same keeping its object),
  and the table, given the same rows with new ones after them, makes and
  sorts rows for the new ones alone (below); a search's end, Stop and a
  search run again keep the order the list had (`classicyFindFilesKeepOrder`),
  so none rebuilds the rows. Stop
  keeps them (those not yet listed too), shows their count and no
  "Monitoring New Items", and a later change to the tree runs nothing. The
  table sorts on a header click (its first sorts ascending, its second
  reverses), kept mounted across clicks; each column compares its own
  values, then the names (a collator without numeric order, as Windows 98's
  compare took digits as characters), the whole reversed by a descending
  sort; View ▸ Arrange Icons starts it again from that sort, ascending; a
  header's direction lasts through New Search. The item menu is
  Explorer's: Open (default), the handler's verbs, Open Containing Folder
  (`revealClassicyFileSystemPath`), Cut, Copy, Create Shortcut, Delete
  (Finder's confirmation), Rename (in the row; Enter commits, Escape
  cancels) and Properties; the File menu holds the same without Cut and
  Copy (they are in Edit, and Copy's C is Close's); Edit has Cut, Copy, Select All and Invert
  Selection, View ▸ Arrange Icons the five sorts, Options Case Sensitive.
  Delete, F2, Alt+Enter, Ctrl+X and Ctrl+C act on the selection (Alt+Enter
  and an Alt double-click taken in the capture phase, ahead of the table's
  Enter and double-click, which open). New Search
  asks Windows' "This will clear your current search." when results show.
  Save Search and Save Results are left out: Classicy has no `.fnd`
  documents. The animation's frames are the package's `findAnimation` system
  art (`data-classicy-part="find-animation"`; 23 frames at 7 a second while
  a search runs, still under reduced motion). The registered search sources
  get a fourth page after Advanced, Find File's channels form under the
  sources' `labels.tab` (Search Internet), where Find Now searches them
  (`searchClassicyFindSources`) and lists each result (Name, its site as In
  Folder, its kind as Type; a double-click or Open runs its `open`). Windows
  98's own Find had no such page (its On the Internet... was Internet
  Explorer's): a ruling, so a host's content stays findable.
- Privacy: the words typed (name, text rows, Words) never reach analytics
  (`ClassicyInput`'s `analyticsPrivate`), nor do the location pop-up's
  choices (`ClassicyPopUpMenu`'s `analyticsPrivate`), nor Windows 98
  Find's Named history and Look in folders (`ClassicyComboBox`'s
  `analyticsPrivate`); Find File's window
  titles are fixed. Opening or revealing a result sends the opened window's
  title, as a Finder double-click does (the repo-wide trade-off, CLAUDE.md
  "Analytics").

### Logging & diagnostics

All of Classicy's internal diagnostics flow through one pipeline that hosts
can tap. Register a sink at app entry (capability-based — implement any
subset; re-registering an id replaces it):

```ts
import { registerClassicyLogSink } from '@classicy/classicy'

registerClassicyLogSink({
    id: 'my-telemetry',
    onLog: (entry) => {},               // every entry, all levels
    onError: (entry) => sendToSentry(entry),  // error-level only (also passed to onLog)
    onCrash: (error, componentStack) => {},   // desktop render crashes (Sad Mac)
})
```

`ClassicyLogEntry`: `{ level: "debug" | "info" | "warn" | "error", subsystem,
message, details: unknown[], timestamp }` — `subsystem` matches the bracket
prefix Classicy has always printed (`registerApp`, `ClassicyFileSystem`,
`ClassicyShortcut`, `ScreenSaver`, …).

Delivery rules, chosen deliberately:

- **Sinks receive every entry in production builds too** — that is the point
  of the facility. Only the *console mirror* stays quiet in production for
  `debug`/`info`/`warn`; `error` always prints, so a production console is
  never silent about real failures.
- A throwing sink is isolated (logged to the console, never re-entered
  through the pipeline) and cannot starve other sinks or break Classicy.
- Crash reports (`onCrash`) come from the desktop's error boundary; the Sad
  Mac screen still appears and the boundary keeps its own `console.error`.
- The `debug: true` action-dispatch dumps (`console.group` state diffs)
  remain console-only dev tooling and do not flow through sinks.

Also exported: `unregisterClassicyLogSink(id)`, `getClassicyLogSinks()`, and
`classicyLog(level, subsystem, message, ...details)` — the emitter itself,
usable by consumer apps that want their own diagnostics in the same pipeline
their sinks already collect.
