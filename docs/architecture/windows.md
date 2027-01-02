# Windows

Window order and focus, placement, drags and resizes, the desktop's box, the keyboard's owner, pop-up windows, and the zoom rectangles.

Read this when you touch `ClassicyWindow`, focus succession, window geometry, a drag, or the zoom animation.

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
- A utility window's title bar runs down its left side where the window asks
  (`titleBarSide="left"`) and the package draws one
  (`layout.window.sideTitleBar`, Platinum): `ClassicyWindow` works that out
  once (`sideBar`) and writes `classicyWindowUtilitySide` on the root. The
  layout is the window's (`ClassicyWindow.scss`, keyed on that class), not
  the Application Switcher's, whose horizontal palette only passes the prop.
  Three measures that count on a bar across the top ask
  `hasClassicySideTitleBar(el)` first
  (`Window/ClassicyWindowSideTitleBar.internal.ts`):
  `classicyWindowSmallestSize` changes its axes' places (its height is the
  bar's whole column, the same at whatever size it is measured, since only
  the title area gives way; its width the bar and the grow box beside it),
  `classicyWindowTitleBarDepth` is 0, and `classicyWindowContentRect`, for
  a window with no content part drawn, starts right of the bar. They read
  the class off the element, so a new measure of a drawn window asks the
  same function, never the prop. The window measures its smallest size
  again when its bar changes sides. Collapsed, a side-titled window keeps
  its inline height and drops its width, which squeezes its contents until
  they wrap at every word and overflow. What is measured then is measured
  with the window laid out open for the moment (`measuredOpen`): the height
  of one sized by its contents (a stored height of 0), read in a layout
  effect and kept (`sideShadedHeight`), and the standard state of a zoom
  from the collapsed bar. Its scroll bars stay as they were open.
- A bounding rect is in the viewport's pixels, drawn at the interface's
  scale; inline sizes, computed styles and an element's `offset`, `client`
  and `scroll` lengths are in the desktop's own. Code that uses one as the
  other divides by `classicyActiveUiScale()`, as `classicyWindowContentSize`
  and `classicyWindowSmallestSize` do; what counts in the viewport
  (`classicyWindowContentRect`) multiplies. The quotient is often not whole, so
  a zoom that fits the contents rounds it up: a fraction less wraps the last
  word or brings scroll bars.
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
  Application menu (`iconDimming`, [theming.md](theming.md)).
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
- **A grow-box resize adds an offset to the pointer's distance** from the
  anchored corner (`computeClassicyWindowResize`'s `fudge`,
  `Window/ClassicyWindowResize.ts`), and the package's
  `layout.window.resizeOffset` says which. `"inset"` (none declared) is
  `--window-resize-inset` on both axes, right for a thin even border;
  where the frame is thicker, the window's first move takes up the
  difference and it jumps. `"grab"` is the press's own offset on each axis,
  the content size less that distance (`computeClassicyWindowGrabOffset`),
  so a pointer that has not moved gives the size back and the corner then
  follows it. That size is the one drawn: the minimum, where a resize past
  it stored a smaller one. The offset is measured once, at the press
  (`startResizeWindow`), from the pointer as the moves have it: in layout
  pixels and held to the desktop's box. The key exists for packages whose
  frame is not a thin even border: one thick on some sides, or different
  from one window kind to the next. Frame-edge and keyboard sizing use
  neither offset.
- **A drag follows `DragWindow`** (`Window/ClassicyWindowDrag.internal.ts`):
  the rule is the pointer's, never the window's. While the pointer is inside
  the bounds (the desktop four pixels in from each edge and from the menu
  bar's underside as drawn, `classicyWindowDragBounds`,
  `classicyScreenMenuBarUnderside`: under Platinum from y 25, not from its
  30 px `--menu-bar-height` band, which stands in only where no bar is
  drawn) the window goes where it is taken,
  past any edge and under the menu bar; with the pointer outside them it is
  back where the drag found it, and a release there moves nothing. The bottom
  edge is the exception under `layout.window.popup`: a document window whose
  app passes `onPopupChange` docks when it is let go in the desktop's last 20
  pixels, the last four and below included (`docksHere`, asked before the
  bounds are), and a pop-up window's tab is followed there too ("Pop-up
  Windows", below). A real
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

### Pop-up Windows

A pop-up window rests on the desktop's bottom edge behind a tab; what a
person and an app see is in `docs/AGENT-REFERENCE.md` §4.1, "Pop-up windows".
The decisions of a drag are pure functions in
`Window/ClassicyWindowPopup.internal.ts`, measured on Mac OS 8.5; the rest is
in `ClassicyWindow`.

- **The effective kind.** `classicyWindowKind(windowType, layout)`
  (`Window/ClassicyWindowKind.ts`) turns the prop into the kind drawn:
  `"utility"` as asked, `"popup"` only under `layout.window.popup`, else
  `"document"`. It does not know of modals: `ClassicyWindow` passes it
  `"document"` in place of a modal's `"popup"`. The component works the kind
  out once, as `kind`; read that and not the prop. The record holds the
  effective kind, since the code that reads records (collapse-all, the
  palettes' rules, the taskbar's buttons) sees neither the prop nor the
  layout. The window therefore registers again (`ClassicyWindowOpen`) when
  `kind` differs from the one it last sent (`sentKindRef`), and the reducer writes a valid `windowType` for a window
  it knows. A closed (not open) window waits until it is next open, because
  the reducer reopens a window that registers. A record that stops being a
  `"popup"` keeps its `collapsed`, but where the window is not `collapsable`
  or `doubleClickTitleToCollapse` is off the reducer clears it: a pop-up
  window closes whatever those say, and as a document window it could be left
  with nothing that opens it.
- **Placed by `bottom`, its stored top kept.** The inline style is
  `top: auto; bottom: 0`, so the window stays on the edge when the desktop is
  resized and no code follows the desktop's height. The record's `top` passes
  through untouched, for the day the kind is a document window's: no gesture
  of a docked window writes one (`resizeStoredPosition`, `recordPosition`).
  Only the left is held, open by the window's width and closed by the tab's
  (`popupLeftHeldByTab`, `classicyPopupHeldLeft`); held by the width, a
  closed tab slid to the right would be pulled back. The height cap
  (`popupMaxHeight`) is the desktop less the menu bar and the frame. It
  leaves the shadow out, which lies under the desktop's edge, and it stays
  during a resize.
- **Closed is `collapsed`.** The flag is already saved, announced by an event
  and drawn as a state class. A second one would repeat all of that and could
  disagree with it. Collapse-all skips a `"popup"` record because of it: there
  the flag does not mean a shaded window. A closed pop-up window keeps its
  `header` in the page, not displayed, for the measurement below.
- **The click on the tab.** Only a plain button-1 press on the title area
  sets `tabPressRef`, and only such a press arms a move. A release with no
  move behind it, on the tab, toggles. A release elsewhere drops the press,
  and so does Escape where the layout has it cancel a gesture. The toggle
  takes the tab from under the pointer, so the rest of a double click is kept
  from the page (`takeClassicyTabDoubleClick`,
  `Window/ClassicyWindowTabDoubleClick.internal.ts`): the browser's `detail`
  says which mouse events those are. A press into an iframe is not heard.
- **The rule that closes it.** An effect on `leftFront` closes an open pop-up
  window that is not the focused window of the front app. It waits for the
  record (before the first `ClassicyWindowOpen` lands, the window's state is
  a stand-in that is open and not focused) and for the end of a move
  (`ws.dragging` runs it again). It has no list of causes: a dialog, a
  palette, another app and a restored page all come through the focus.
- **`endMoveGesture` is where a move ends**, and the one place where it
  slides, lifts, frees or docks. A pop-up window's move goes to
  `endPopupMove`, which carries out what `classicyPopupRelease` returns
  (`toggle`, `slide`, `open`, `closed` or `window`); a document window's that
  `docksHere` accepts goes to `dockWindow`. Both return the position to store
  and call `onPopupChange` themselves. While the pointer moves nothing is
  written to a pop-up window's place in the record: `followPopupDrag` draws
  the outline or, under the live feedback, `popupMoving`. What the drag
  counts from (the tab's box, its closed top, its top at the full height) is
  measured once, at the press; `measurePopupAtFullHeight` draws a closed or
  lowered window at its full height, reads it and puts it back in one pass.
  With no point (the pointer stream lost) nothing changes. A window that
  docks is centered on the pointer first; its tab, whose place on the window
  is the package's, can be held on the desktop only once it is drawn, so a
  layout effect does that (`justDockedRef`).
- **The docked height** a lift leaves is the component's state
  (`dockedHeight`), not the record's: Mac OS 8.5 forgets it when the window
  closes, and a saved one would come back with the page. Null is the full
  height, the record's. It is dropped when the window closes, changes its
  kind or starts a resize, which begins from the height drawn. The minimum
  height does not apply to it.
- **The constants** are in `Window/ClassicyWindowPopup.internal.ts`, each
  measured by stepping the pointer. The captures, `platinum-85-popup-*.png`,
  are in `packages/appearance/platinum/resources/screenshots/mac-os-8.5/`:

  | Constant | Pixels | What it is | Captures |
  | --- | --- | --- | --- |
  | `CLASSICY_POPUP_DOCK_BAND` | 20 | the band at the desktop's bottom that docks, by the pointer and not the grab | `…-drag-window-459`, `…-drag-window-460` (of 480) |
  | `CLASSICY_POPUP_SLIDE_START` | 7 | how far across the pointer goes before a closed tab slides | `…-drag-tab-slide` shows the slide |
  | `CLASSICY_POPUP_LIFT_START` | 6 | how far up or down the pointer goes before a closed tab lifts | `…-drag-tab-lift` shows the lift |
  | `CLASSICY_POPUP_TAB_OVERHANG` | 2 | how far past the desktop's left edge a tab may lie | none kept |

  The place where a lifted tab comes free is no constant: it is the tab's own
  at the window's full height (`…-drag-tab-246` and `-245`). The drag's
  bounds are `DragWindow`'s (above), except that below them the pointer is
  held at their foot instead of sending the window back. When both
  tolerances are passed in one movement the tab lifts, which 8.5 could not be
  seen to decide.
- **The outline has two parts.** `place(position, size, tab)`
  (`Window/ClassicyWindowOutline.ts`) draws the body as `drag-outline` and
  the tab on it as `drag-outline-tab`, a sibling, so a package may mask
  either. The body carries `--classicy-drag-outline-tab-left` and `-width`,
  with which a package leaves out the line between the two. The tab's part is
  made when an outline is first given a tab, so no other window's has it. A
  tab with no body under it is a `drag-outline` alone.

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
