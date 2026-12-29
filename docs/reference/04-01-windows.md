[Reference index](../AGENT-REFERENCE.md) · §4.1

### 4.1 Windows

**`ClassicyWindow`** — a full Platinum window, registered with the window
manager. Must be a descendant of `ClassicyApp`.

| Prop | Type | Default |
|---|---|---|
| `id` * | `string` | — |
| `appId` * | `string` | — |
| `title` | `string` | `""` |
| `icon` / `hideIcon` | `string` / `boolean` | none / `false` (a proxy icon only for a window that represents an item: a folder, disk or document, Mac OS 8.5's) |
| `closable` / `zoomable` / `collapsable` / `resizable` / `scrollable` | `boolean` | all `true`. `resizable={false}` draws no grow box and marks the root `classicyWindowNoResize` (a window that cannot be sized, which Windows 98 frames as a dialog, WIG Ch.6 "Window Frames"; Platinum and System 7 read it not at all), as `scrollable={false}` marks it `classicyWindowNoScroll`. The collapse box shades the window (WindowShade), or, under `layout.window.collapse: "minimize"`, is Minimize (below; a `modal` or utility window draws none there). The zoom box toggles the standard state, or, under `layout.window.zoom: "maximize"`, is Maximize and Restore (below; a utility window draws none there). The frame's edges move the window, or, under `layout.window.frameEdges: "resize"`, size a resizable window from any edge and corner and do nothing on a non-resizable one (below) |
| `fitsScrollBars` | `boolean` | the package's `layout.scrollBar.fitsBars` for a resizable, non-utility window, else `false`: keep both bars (`fits`) while the content fits |
| `scrollBarSize` | `"normal" \| "small"` | `"small"` for a utility window, else `"normal"`: how thick the scroll bars are, the window's own and those of every `ClassicyScrollArea` inside it, its `header` and `placard` included. Read only under a package with `layout.scrollBar.small` (§8, "Layout declarations"): the root of a window with small bars gets `classicyWindowSmallScrollBars`, and that of a utility window asking for `"normal"` gets `classicyWindowFullScrollBars`. Under any other package it does nothing: a utility window's bars are the core's narrow ones, or what the package's stylesheet makes of them (Windows 98 keeps them at the normal size) |
| `taskbarButton` | `boolean` | `true`: whether the Windows taskbar gives the window a button (WIG Ch.10 "Taskbar Window Buttons", p.211; Ch.8 p.145: secondary windows have none; shell addendum B13). Read only by the taskbar's membership, which only a layout with `taskbar` mounts, so it changes nothing under another package; a modal or a palette has no button whatever it says. Finder Preferences and About This Computer pass `false` |
| `modal` | `boolean` | `false` (under `layout.dialog.caption: "titled"` a modal's caption is always titled, has a Close box and moves it: "Dialog and message box captions", below) |
| `movable` | `boolean` | `true` (modal only; ignored under `layout.dialog.caption: "titled"`, where every modal moves) |
| `onCaptionClose` | `() => void` | — (read only on a `modal` that is not `closable`, under `layout.dialog.caption: "titled"`: what its caption's Close box, the window pop-up menu's Close, ALT+F4 and the icon's double-click run; without it the Close box is drawn unavailable) |
| `defaultWindow` | `boolean` | `false` |
| `initialSize` / `minimumSize` | `[w, h]`, each `number \| "\${number}%"` | `[350, 0]` / `[300, 0]` (0 = auto) |
| `initialPosition` | `[x, y]` — x: `number \| "left" \| "center" \| "right"`, y: `number \| "top" \| "center" \| "bottom" \| "alert" \| "finderAlert" \| "standardFile" \| { bottom: number }`. Every symbolic value is resolved in the room on the desktop the window opens in (`classicyWindowRoom`, `ClassicyWindowRoom.internal.ts`: the desktop's box, `classicyDesktopBox` in `Desktop/ClassicyDesktopBox.internal.ts`, cut only where the user can never scroll it into view: the browser window's edge on an axis the page cannot scroll (the viewport's overflow `hidden` or `clip`), and the padding box of an ancestor that clips without scrolling; measured from where the desktop's corner sits; so an embedded desktop places its windows inside itself, one below the fold of a page that scrolls in its whole box however the page is scrolled, and a larger one on a page that hides its overflow in the part that shows), as is the clamp that keeps a window on screen; `resolvePosition` and `clampWindowPositionToViewport` take the room as their `viewport` argument. Three tops are Mac OS's own places, each on whole pixels and counting the menu bar as it is drawn (its painted underside, `classicyScreenMenuBarUnderside`, the measurement window drags count: 20 rows in 8.1 and 8.5 and under both packages, Platinum's bar drawn as 8.1's and 8.5's, a white row, the face, a #999999 row and its black line; not the 30 px band windows keep clear of): `"alert"`, the alert position, which places the window's structure, its frame and the shadow it paints right and below (`classicyWindowStructureShadow`: 1 px under Platinum, none under System 7): `x = floor((W - w - s) / 2)`, `y = bar + floor((H - bar - h - s) / 5)` (`CLASSICY_ALERT_POSITION_DIVISOR`; HIGOS7 p. 150, and Mac OS 8.1's Dialog Manager: Stickies' 366 × 129 alert at (136, 86), (232, 114) and (328, 143) on 640×480, 832×624 and 1024×768; a fixed modal, `type="error"` or `movable={false}`, takes it for a `"center"` y); `"standardFile"`, where 8.1 and System 7.5.3 open the Standard File box (across as an alert; the bar, then a fifth of the whole height beside the frame, rounded: 8.1's 356 × 223 box at (141, 71) on 640×480 and (237, 100) on 832×624, 7.5.3's 360 × 227 one at (140, 71)); `"finderAlert"`, where the 8.1 Finder opens its own alerts, which is not the alert position (its 374 × 104 frame centered, rounded, at y 87, 123 and 159 on 640×480, 832×624 and 1024×768: `(H - h - 28) / 4`, rounded down, `CLASSICY_FINDER_ALERT_POSITION_DIVISOR`/`_INSET`; a window with a title bar `t` rows deep, `classicyWindowTitleBarDepth`, Mac OS 8.5's movable Finder alert, places its content there and rises by `t`: `max(bar, floor((H - (h - t) - 28) / 4) - t)`, 8.5's 374 × 125 window at (133, 66), (229, 102) and (325, 138)). `{ bottom: n }` puts the window's bottom edge `n` px above the room's, its top on a whole pixel (a window sized by its content, such as Apple Guide's, is placed by the height it turns out to have). A window at a symbolic position is placed before it is first drawn: measured in a layout effect where its width does not depend on its left edge (at the room's left edge for a symbolic left: a box sized by its content is only as wide as the room right of its left edge) and drawn there, once; it is placed again as its content resizes, until the user moves it, and never while it is collapsed (it rolls up in place) | `[110, 110]` |
| `windowType` | `"document" \| "utility" \| "popup"` | `"document"`. `"popup"` rests on the desktop's bottom edge behind a tab, under a package that draws pop-up windows (["Pop-up windows"](#pop-up-windows), below) |
| `onPopupChange` | `(popup: boolean) => void` | — (no drag changes the window's kind): called when a drag takes a pop-up window off the bottom edge (`false`) or docks a document window there (`true`), under a package that draws pop-up windows; the app answers by changing `windowType` (["Pop-up windows"](#pop-up-windows), below) |
| `zoomMode` | `"full" \| "horizontal" \| "vertical"` | `"full"` (ignored under `layout.window.zoom: "maximize"`). The zoom box's wrapper carries `data-classicy-zoom-mode` with `"horizontal"` or `"vertical"` (none for `"full"`), so a package may draw each direction's box: Platinum does, the other packages draw one zoom box |
| `headerVariant` | `"standard" \| "list" \| "status"` | `"standard"` (`"status"`: the header is the window's status bar, WIG Ch.7 p.96, drawn after the contents, `classicyWindowHeaderStatus` with `role="status"`, its children the parts, `classicyWindowStatusPart`; the base sheet keeps it in the flow, a package draws it. Finder's folder windows pass it under `layout.finder.commands` "windows" with Explorer's three parts, `FinderStatusBar.ts`: shell32's "n object(s)", "n object(s) (plus n hidden)" or "n object(s) selected" (from the browser's `onSelectionChange`), the selection's files' size else the folder's own files' (StrFormatByteSize, `classicyFormatByteSize`; folders count nothing), and the zone "My Computer"; under `mac` and absent the header is the Finder's, as before) |
| `header` / `placard` | `ReactNode` | — |
| `appMenu` / `contextMenu` | `ClassicyMenuItem[]` | — (under `layout.window.systemMenu` a right-click on the title bar shows the window pop-up menu instead; `contextMenu` keeps the body, "The window pop-up (system) menu", below) |
| `alwaysOnTop` / `contentFrame` / `dimContents` | `boolean` | `false` / `false` / `true` (`dimContents` only picks the inactive contents' class, `classicyWindowContentsDimmed` or `…NotDimmed`; neither shipped package fades either, as Mac OS 8.1, 8.5 and System 7.5 draw an inactive window's contents as they are) |
| `utilityTitle` | `boolean` | `false`: a utility window draws `title` in its drag region, between two bands of the windoid's texture, with no proxy icon (the bar gets `classicyWindowTitleBarUtilityTitle` and the window's root `classicyWindowUtilityTitled`, so a package may give that bar a height of its own and the collapsed window with it; Platinum draws its dots on both bands and the bar a row taller above and below its boxes), as the Application Switcher's palette does (§4.12) |
| `titleBarSide` | `"top" \| "left"` | `"top"`: the side a utility window's title bar runs along. `"left"` puts it down the left side, with no title text, under a package whose layout has `window.sideTitleBar`; under any other, and on a document or `modal` window, the bar is on top (["Platinum's window chrome"](#platinums-window-chrome-mac-os-85-else-81), "Floating windows") |
| `onZoomBox` | `(keys: { option, shift }) => boolean` | — : replaces what the zoom box does (it no longer zooms); called with the Option and Shift keys held at the press, and returns whether the window now draws larger, the `zoomed` of the `zoom` event the package hears (its zoom sound). The palette sets its options this way |
| `analyticsPath` / `analyticsExclude` | `string` / `boolean` | derived / `false` (see §9) |
| `onCloseFunc` | `(id: string) => void` | — |
| `onBeforeClose` | `(id: string) => boolean \| Promise<boolean>` | — (close always proceeds) |
| `idealSize` | `[w, h]`, each `number \| "\${number}%"` | — (zoom fits the content; ignored under `layout.window.zoom: "maximize"`) |
| `hidden` | `boolean` | `false` |
| `growable` | `boolean` | `false` |
| `type` | `"default" \| "error"` | `"default"` |
| `playAlertSound` | `boolean` (an error modal's alert sound on open) | `true` |
| `backgroundColor` | `string` | — |
| `initialFocusRef` | `RefObject<HTMLElement \| null>` | — (nothing focused) |
| `zoomIconPath` | `string` (a folder's or drive's path) | — (closes with no zoom) |
| `clickThrough` | `string` (a CSS selector) | — : the elements of the contents whose first click, while the window is not the active one, also acts (below, "The first click"); Finder passes its icon views' icons |
| `contextHelp` | `boolean` | `false` (only a modal that is not an alert offers the "?" box) |

`initialFocusRef` names the element that takes keyboard focus when the
window *becomes* the focused window (the store's `focused` flag turning true
while open, collapsed or not — not on every render, so of several restored
windows only the focused one takes it) and has no focus of its own to take
back: its first activation, or after it was closed and opened again (below,
"Dragging, the desktop's box and the keyboard"). It is skipped when focus is
already inside the window (an input the user clicked keeps it), re-applied
on a title-bar press in the already-focused window, and focused with
`preventScroll`. For a `modal` window it is the focus trap's initial target
instead. Finder passes its list view's list box, or its icon view's icons'
holder (via `ClassicyFileBrowser`'s `focusTargetRef` / `ClassicyTable`'s
`containerRef`), so the arrow keys, Return and Select All work as soon as a
folder opens or its window comes to the front; Explorer's Properties
sheet and Taskbar Properties pass their selected tab, as a property sheet
starts there, so ENTER and ESC reach OK and Cancel at once.

`contextHelp` makes a modeless window offer context-sensitive Help as a
dialog does: under a package whose layout says `balloonHelp.contextHelp`
"whatsThis" (Windows 98) it draws the "?" caption box while its content
holds a described control (WIG Ch.8 "Property Sheets", p.145: Explorer's
Properties and Taskbar Properties pass it, their check boxes described for
What's This? alone by `useClassicyWhatsThisHelp`, so no ToolTip shows on
hover). Absent, only a modal that is not an alert offers it; under any other
package nothing changes.

#### Dragging, the desktop's box and the keyboard

Three rules of the core's, measured on Mac OS 8.1 and System 7.5.3 (Infinite
Mac; Note Pad's window on the 640 × 480 screen, the menu bar 20 high). They
are behavior, not look: every package has them. A package that draws pop-up
windows adds one exception to the first, at the desktop's bottom edge, which
is given under its table.

**A drag follows the Window Manager's `DragWindow`**
(`Window/ClassicyWindowDrag.internal.ts`). Its bounds rectangle is "four
pixels in from the menu bar and from the other edges of the screen" (Inside
Macintosh: Macintosh Toolbox Essentials, Window Manager), and the rule is
the pointer's, never the window's:

| The pointer | The window |
| --- | --- |
| inside the bounds: the desktop four pixels in from each edge and from the menu bar's underside as drawn (`classicyWindowDragBounds`, `CLASSICY_WINDOW_DRAG_INSET`, `classicyScreenMenuBarUnderside`) | goes where it is taken, past any edge and under the menu bar. 8.1: pressed 10 down its title bar and let go at y 470, Note Pad's top was at 460, its title bar the only part on the screen; let go at y 24, its top was at 14, six rows under the menu bar; dragged up by its bottom frame edge, all of it but that edge was above the screen |
| outside them: within four pixels of an edge, in the menu bar, or off the desktop (a Mac's pointer cannot leave its screen; a page's leaves the desktop for the rest of the page and the browser's frame) | is back where the drag found it (8.1's outline is gone), and a release there moves nothing. 8.1 moved the window for a release at x 4 and 635 and y 24 and 475, and left it for one at x 3 and 636 and y 23 and 476 |

The exception is the bottom edge under a package whose layout sets
`window.popup` (Platinum is one). There a document window whose app passes
`onPopupChange`, as the Finder does for every folder, docks as a pop-up
window when it is let go with the pointer in the desktop's last 20 pixels,
the last four of them and below the desktop included. The outline, where one
is drawn, is not hidden there: it shows the window docked. A pop-up window's
own tab is followed to the bottom edge in the same way. The sides and the
menu bar keep the rule for both. See ["Pop-up windows"](#pop-up-windows).

- **What a drag draws** is the package's `layout.window.dragFeedback`
  (`useClassicyWindowDragFeedback`; a host's `ClassicyDesktop`
  `windowDragFeedback` wins, and a package that declares nothing gets
  `"live"`). Under `"outline"` (Platinum and System 7) the window stays
  drawn where it is for the whole gesture, contents and all, and its store
  position changes only at the release; the outline of its structure region
  (its border box and outer shadow, `measureClassicyWindowOutline`) follows
  the pointer from the first move past the threshold, drawn while the
  pointer is inside the bounds and gone outside them, as 8.1 and 8.5 draw it
  (8.1: Note Pad held at (70, 470) still drawn at (29, 29), its outline at
  the pointer, `platinum-81-window-drag-outline-bottom.png`; 8.5's pen,
  `platinum-85-window-drag-outline.png`). It is `data-classicy-part="drag-outline"`
  (`classicyDragOutline`), in a `classicyWindowOutlines` layer the core
  appends to the window's desktop (`startClassicyWindowOutline`,
  `Window/ClassicyWindowOutline.ts`; no stacking context, z-index 400: over
  every window, the floating layer and the Control Strip, under the menu
  bar, as the Window Manager drew in the desktop less the bar), carrying the
  desktop's corner as `--classicy-pattern-origin-x`/`-y`; the package draws
  it (Platinum: Mac OS 8.5's band two pixels wide of the 50% checker in XOR,
  `dragOutline.width`; System 7: one pixel). Under `"live"` the window itself
  follows (the package's `.dragging` rule), so "the outline is gone" is the
  window back at its place. A move or a resize captures the press's pointer
  (`setPointerCapture` on the element pressed, its pointerdown's id), since
  under the outline the window stays put and the pointer crosses whatever
  lies below it: a frame there (a web view's iframe, in the window or
  another) would take its moves and its release. A resize under `"outline"` keeps the window's
  size until the release while GrowWindow's grow image follows the pointer:
  `grow-outline` (the new frame with its shadow), and side by side inside it
  `grow-outline-content` (the content region) and `grow-outline-grow-box`
  (the grow box at the content's corner), the root carrying their places as
  `--classicy-grow-outline-content-left|top|width|height` and
  `--classicy-grow-outline-box-width|height`; Platinum draws 8.5's frame and
  content region notched around the grow box (`platinum-85-window-grow-image.png`),
  System 7 the frame, the line under the title bar and the scroll bars'
  lines (HIG7 Figure 5-26), one pixel each (`growOutline.width`). Under
  `"live"` the window is resized as the pointer goes (`.classicyWindowResizing`).
- A real mouse move with no button down while a press is followed is the
  release the page never heard (let go over the browser's frame or another
  window; Firefox reports a pointer past the viewport that way), and is
  taken as the release, at its point (`isClassicyPressReleaseMissed`;
  trusted events only, since a scripted event's `buttons` says nothing). A
  resize ends the same way. A lost pointer stream (the window blurs, a
  `pointercancel`, the page hidden) ends the move where it last put the
  window.
- The top bound is four pixels under the screen menu bar the desktop draws:
  `classicyScreenMenuBarUnderside(el, fallback)`
  (`Desktop/ClassicyDesktopBox.internal.ts`) reads the bar's painted
  underside, its outer `box-shadow` included, from the desktop's top. That
  is not always `--menu-bar-height`, the band a window opens and zooms clear
  of: under Platinum the band is 30 px (2.5 × the control size) while the
  bar is drawn 21 rows high, so the bounds start at 25, four rows under it,
  as 8.1's start at 24 under its 20-row bar. The band stands in where no bar
  is drawn (none mounted or laid out; the `window` placement, whose band is
  0). System 7's band is its bar (20).
- **The first click.** A primary press in the contents of a document window
  that is not the active one (not focused, or its application not in front)
  only brings it forward, at the press (`useClassicyWindowFirstClick`,
  `Window/ClassicyWindowFirstClick.internal.ts`): the contents hear none of
  its pointer and mouse events, its default is prevented (no caret placed,
  no focus moved, no selection or drag started), so the window's keyboard
  focus comes back where it was, and the page around hears it as a press on
  the window's root (the mouse events are dispatched again there, so a menu
  open elsewhere closes on it and the application's container takes its
  click). The take ends with the press: a task after its release, wherever
  it is let go (a press let go outside the window has no click, and the
  next release over the window, a drop, is heard), or at its pointer's
  `pointercancel`; a click with no press behind it (`detail` 0: Space or
  Enter on a button, a script's `click()`) always acts. HIG7 p.139: "the
  click activates the window, but makes no other changes"; Mac OS 8.1 and 8.5 both kept Note Pad's insertion point at the
  end after a click in its text, and the key typed next went there
  (`platinum-85-first-click-*.png`). Left alone: the window's title bar
  (which drags on that first press, the window coming forward at the press,
  8.5's g0), its frame edges and its own menu bar; the elements its
  `clickThrough` selector names (Finder's icon views pass their icons: the
  first click on an icon selects it, 8.1 and 8.5,
  `platinum-85-first-click-icon.png`); a right, middle or Control press (the
  contextual-menu click); floating, utility and modal windows. The grow box
  is the active window's only (Inside Macintosh's FindWindow: `inGrow`, "in
  size box (active window only)"), so a first press on it only activates.
- A press and release with no travel (a click in the window, a press on
  its title bar that goes nowhere) is no move: the window's record keeps
  its own place. A window the desktop holds back while it is smaller is
  drawn somewhere else than it is stored, so a click in it stores nothing
  new, and it returns to its place when the desktop grows. A resize stores
  the place the window is drawn at.
- The grow box goes no further than the desktop: the pointer a resize
  follows is held to the desktop's box, its last pixel included
  (`classicyPointWithinDesktop(point, box)`, the box read once at the
  press), as a Mac's pointer stops at the screen's edge, and the size stops
  where the window's size caps do (`computeClassicyWindowResize`'s
  `limit`, §8): the frame's shadow three pixels (`--window-zoom-margin`;
  none under the Windows shell) in from the work area's right and bottom
  (the desktop's, less a taskbar's band on those edges), so
  a resize to the corner is drawn at the size it stores. A window whose
  frame already ends past that (a drag left it there) is never made smaller
  by a pointer that grows it. Past the corner the window keeps (the anchor) the size on
  that axis is its smallest, never the distance the other way. The
  smallest is the least size the window can be used at
  (`classicyWindowSmallestSize(el, chrome)`,
  `Window/ClassicyWindowSmallestSize.internal.ts`, measured off the drawn
  window at the press: its title bar, and its own menu bar, whole above
  its grow box, and the title bar's boxes clear of one another), on every
  corner and both axes, as 8.1's GrowWindow keeps the outline at its
  sizeRect minimum and HIG7 p.155 asks (never leave a window where it
  cannot be used): SimpleText's window taken past its top-left corner is
  311.6 × 49.6 under Platinum and 302 × 35 under System 7, its title bar
  whole and its grow box under it. A resizable window is drawn at least
  that size too (its `min-width`/`min-height`, beside its own
  `minimumSize`), so a size stored smaller draws usable.
- Where a stored position is drawn: `holdClassicyWindowPosition(position,
  frameSize, menuBarHeight, desktopSize, menuBarUnderside?)` keeps it as stored
  wherever a drag could have left it (some point of the window's frame
  within the bounds, `isClassicyWindowWithinDragReach`), so a window left
  hanging past an edge is there after a reload. Only one out of the
  pointer's reach (the desktop shrank, or a larger one saved it) is brought
  back by `clampWindowPositionToViewport(position, size, menuBarHeight?,
  viewport?)` (#248: wholly into view when it fits, by the frame's measured
  size, since an auto dimension is stored as 0), which also places a window
  that opens; `resolvePosition(pos, size, menuBarHeight?, centering?,
  viewport?)` and it take the desktop's size as `viewport` (default: the
  viewport's). The reach is judged by the drag's own bounds
  (`menuBarUnderside`, default `menuBarHeight`); a window brought back is
  placed below the band.

**The desktop is its contents' containing block and never scrolls**
(`ClassicyDesktop.scss`, `Desktop/ClassicyDesktopBox.internal.ts`).
`.classicyDesktop` is `position: relative; overflow: hidden`: a window left
past an edge, or below a desktop that shrank, is cut at the desktop's edge
and extends neither the desktop's scrollable area nor the page's, for a
full-page desktop and an embedded one alike. It is a held scroll container
on purpose: the browser's scroll into view of a control it cuts off (a
`focus()`, a Tab into a window left past an embedded desktop's bottom, a
`scrollIntoView`, a find) stops at the desktop instead of scrolling the
host's page, and `ClassicyDesktop` puts its root back at its origin in the
same frame (`holdClassicyDesktopOrigin`, its `onScroll`). With `overflow:
clip` the desktop was no scroll container, and those scrolls went on to a
host page taller than the viewport. Classicy's own reveals of a row (a list
view's cursor, a Finder reveal) scroll only the row's own scrollers,
innermost first, by the least that shows it, its scroll margin outside it
and inside their scroll padding, never the desktop or the page
(`scrollClassicyIntoViewWithin(el, scroller?)`,
`ScrollArea/ClassicyScrollIntoView.internal.ts`; never
`Element.scrollIntoView`, which scrolls the page too). The scroll margin is
how a row keeps clear of a sticky part of its scroller: the Finder's list
rows carry the column header's height as their `scroll-margin-top` while the
header is drawn in the list's own scroller (`layout.fileBrowser
.listColumnTitles` `"inList"`, which marks the list's container
`classicyFileBrowserViewTableHeaderInList`), so Up Arrow, Home and a reveal
stop with the row below the header, and the list view's reveal scrolls the
item's row, which carries it. With the titles above the list (System 7's
`"aboveList"`) no header is in the scroller and the rows carry no margin:
Up Arrow onto a row the list shows whole scrolls nothing. A box that clips
(`overflow: hidden` or `clip`) is passed over, not scrolled. The one
exception: a pop-up menu's and a combo box's list (`ClassicyPopUpMenu`,
`ClassicyComboBox`) keep `scrollIntoView({ block: "nearest" })` for their
active row, since each is a fixed-position portal placed inside the
desktop's bounds and the viewport, which the call does not move; their
scroll padding keeps the row clear of the scroll indicators. So:

- A window's and a desktop icon's `left`/`top` count from the desktop's
  corner, not the viewport's. Code that turns a pointer position or a
  bounding rectangle into one subtracts `classicyContainingBlockOrigin(el)`
  (the offset parent's padding-box corner); the window's move, resize and
  zoom and the desktop icon's drag do, so a desktop embedded anywhere in its
  page moves them by the pointer's travel.
- The desktop's box is `classicyDesktopBox(el?)` (`{ left, top, width,
  height }` in viewport coordinates: the nearest `.classicyDesktop`'s
  padding box, a host's border on it left out, or `#classicyDesktop`'s; the
  viewport's with no desktop or one not laid out), never
  `window.innerWidth`/`innerHeight`: the drag's bounds, the grow box's
  limit and a window's placement read it. The screen menu bar's drawn
  underside, from the desktop's top, is
  `classicyScreenMenuBarUnderside(el, fallback)` (below). Both names and
  meanings are stable: other code that needs the desktop's bounds or the
  bar it draws reads them, not the DOM.
- A reducer never reads the DOM, so the icon grid (`createGrid`,
  `classicyDesktopIconGridPosition`, run by Clean Up and
  `ClassicyDesktopIconAdd` inside the store's `set()`) reads
  `classicyPublishedDesktopSize()`: the size `ClassicyDesktop` published for
  its root (`useClassicyDesktopSizePublisher(desktopRef)`, in a layout effect
  when it mounts, before the passive effects that add its icons, and again
  whenever it resizes; `publishClassicyDesktopSize(el | null)` publishes or
  withdraws one by hand), else the viewport's. So an embedded desktop's
  icons are laid out inside it, by every dispatcher.
- A window with no record is placed again once its
  element is in the page, before it registers, so one that mounts with an
  embedded desktop (open at boot) opens in the desktop's box, not the
  viewport's that stood in on the first render.
- Nothing is left where it cannot be reached, since no scroll leads there.
  When the desktop resizes (`useClassicyDesktopResizeEpoch(elOrRef)`, a
  number that changes then; one shared `ResizeObserver` per desktop,
  `onClassicyDesktopResize`), a window out of the pointer's reach is held
  again (above) and a desktop icon none of which shows is drawn at the
  nearest place wholly inside (`holdClassicyDesktopIconLocation`; an icon
  still showing in part stays put). Both keep their stored places, so they
  are back where they were when the desktop grows again: a drag stores the
  place it leaves them at, a click stores nothing (above), and a press on a
  held icon draws it where it is held until the pointer moves it (the press
  is measured from the held box, so the drag starts under the pointer).

**The keyboard is the active window's**
(`Window/ClassicyWindowKeyboardFocus.internal.ts`). On 8.1, text typed into
Note Pad, the Finder brought forward from the Application menu (a key typed
then went to the Finder), Note Pad brought forward again from the menu or by
a click on its title bar: the next key went into its text where the
insertion point had been (8.5: the same after Command-Tab). In a page the
keys go to the element with the DOM focus, so a window:

- remembers the element of its contents that last had the DOM focus (never
  a box of its title bar or its own menu bar, which take the focus only for
  the keyboard's sake: a box is a Tab stop, but a press on it, like one on
  the title area, the frame or the grow box, moves no focus, so after a
  click on the zoom box the next key still goes into the text, as on 8.1),
  and, for a contenteditable host (SimpleText's Markdown, MDXEditor), the
  range its selection had when it lost the focus: a `focus()` alone puts a
  contenteditable's insertion point at its start in Chromium (and where the
  browser last had it in Firefox), so the range is put back after it;
- gives the focus up when it stops being the active window while the focus
  is still inside it (a click on another window's title bar and a switch by
  the palette or the chord move no DOM focus; a click on the desktop
  focuses the desktop's root, `tabIndex` −1, which takes it), so no key
  reaches a window behind;
- takes it back when it is the active window again, open and its
  application shown: a switch (the Application menu, the palette, the
  chord), a click on its title bar, the window in front of it or a dialog
  over it closing, its application shown again. With nothing remembered,
  or the remembered element gone, disabled or in a part the window hides
  (a tab panel not shown, an `inert` part), the focus goes to
  `initialFocusRef`, else nowhere;
- keeps it while it is collapsed (8.1: "d" typed into Note Pad while it was
  collapsed was in its text when it was expanded): a collapsed window's
  contents are clipped by its box (`overflow: clip`, which makes no scroll
  container, so a key typed into a field below the clip never scrolls the
  window's box and its title bar; the rule follows `.classicyWindowNoScroll`'s
  `overflow: hidden`, so it holds for a window with `scrollable={false}`
  too) and unpainted (`opacity: 0`, `pointer-events: none`), never
  `visibility: hidden`, which takes the focus from a field in them. They
  stay in the Tab order and the accessibility tree, as they stay in the
  window;
- takes it back, while it is the active one, when a press in it lands on
  nothing that takes the focus (a label, blank contents, a disabled
  control: the browser gives the focus to the desktop's root or the page)
  and is let go (the press's own `pointerup`, and, for a primary press,
  again at its click, which a touch's focus change comes before; a
  disabled control hears no `mousedown` or `mouseup`), unless the press
  selected text. The check is that press's alone: a right or middle press
  (no click) ends it at its release, a cancelled press at its
  `pointercancel`, another pointer's release or click is not its, and a
  primary press released with no click ends it at the next press anywhere,
  so a later press on the host page outside the desktop never hands the
  keyboard back to the window. "Selected text" is the press's doing too: the
  selection as the press found it is kept, and only an uncollapsed one the
  press made skips the take-back, so a word left selected in a rich-text
  document (the press on a label cannot change it: window contents are
  `user-select: none`) does not leave the keys on the desktop. 8.1's Find File kept "ab" typed into its name field
  through a click on its blank contents and one on its "Find items" label
  ("abcd"); only a click in another field moves the insertion point. The
  press's default is never prevented, so text selection works.

A menu never has the keyboard either (8.1: with a menu pulled down, and
after it is let go, the insertion point is still in the window): the press
on a menu title or item moves the DOM focus to it or the page, so when the
menus a press opened close, by a command, a second press on the open title
or a press elsewhere, the active window takes its focus back
(`useClassicyMenuKeyboardReturn(open, barRef)`,
`Menu/ClassicyMenuKeyboardReturn.internal.ts`, calling
`restoreClassicyActiveWindowKeyboardFocus()`). Every menu surface does it:
the screen menu bar, the contextual menu (`ClassicyContextualMenuProvider`,
a window's, an app's or a target's), a menu-bar extension's pull-down, a
window's own menu bar (the `window` placement: a focus on the window's own
menus does not count as the window's) and a Control Strip module's pop-up
(`ClassicyBevelButton`'s `onPopupOpenChange`). A title opened with Return
while it has the focus keeps it, and a focus that ended anywhere but on the
bar or the page is left alone.

The menu bar and the Control Strip never have the keyboard either (8.1:
Note Pad kept its insertion point after a click on the clock and after its
Sound module was held and let go): a press on the screen bar anywhere but a
menu title or item (the clock, which still toggles on its click, the empty
stretch, an extension's button) and any press on the strip (a module, the
tab, a scroll arrow, a disabled one included, which hands its press to the
strip under it, and the collapse box) moves no DOM focus
(`keepClassicyKeyboardOnPress`, their `mousedown`; an extension's item
takes it itself, since it is portaled into the bar from outside the bar's
React tree). A field on either surface (an `input`, `textarea`, `select` or
contenteditable in its own elements) still takes the focus from a press,
and a module's pop-up and an extension's pull-down are portals of their
own, whose controls take it as anywhere else. The keyboard stops among
them keep the keyboard's own way: Tab reaches a Control Strip module, the
tab, the collapse box, a scroll arrow while it is enabled (a disabled one
is no Tab stop) and an extension's button, and their keys work. The
menu bar's titles (`tabIndex` −1), the clock (no `tabIndex`) and the empty
stretch (no element of its own) are no Tab stops.

It never takes the focus from something already inside it, nor while a
modal window is up (`isClassicyModalWindowUp`; the modal's focus trap has
the keyboard). A modal keeps its focus trap; a floating extension window
(Apple Guide's, the Application Switcher's palette) neither remembers nor
gives up, since it is active beside the front application's window.
Collapsing and expanding a window change nothing of its keyboard: a focus
on its collapse box (a key just pressed it) stays there.

With the focus back in a text field, typing is typing
again: an Option chord typed into a text field is text entry by design, so
⌥Q after switching back to SimpleText goes to its text, as after a click in
it, and does not quit; click outside the text (or use the File menu) for
the command.

`onBeforeClose` is a close veto. It runs before every close that goes through
the window (the close box, Escape or ⌘-period on a modal, and, under
`layout.window.systemMenu`, the window pop-up menu's Close, ALT+F4 and a
double-click on the title bar's icon), ahead of
`onCloseFunc`, the close sound and the `ClassicyWindowClose` dispatch. Return
or resolve `false` to keep the window open; a promise is awaited, so it can
show a "Save changes before closing?" alert first. `idealSize` is the
content-box size of the zoomed ("standard") state for `zoomMode="full"`
(HIGOS8 p.104), clamped to the desktop; without it the zoom fits the content.
Its percentages count from the room a full zoom fills (below), so
`["100%", "100%"]` is the screen-filling standard state, for a window whose
contents fill it (a text editor, which a content fit would leave at its
size): SimpleText's document windows pass it, as Mac OS 8.5's SimpleText
zooms to fill the screen.
The room a zoom fills, and the corner it is placed at, is the Window
Manager's default standard state, "the entire gray region on the main
screen, minus a three-pixel border on all sides" (Inside Macintosh:
Macintosh Toolbox Essentials, "The Window State Data Record"): the window's
own desktop (`classicyDesktopBox`) under its menu bar as drawn
(`classicyScreenMenuBarUnderside`; the `--menu-bar-height` band where none
is drawn), less `--window-zoom-margin` (three frame lines, 3 px) on every
side, the window's drop shadow counted (`classicyWindowShadowReach`), as
Mac OS 8.5's Note Pad zoomed to (3,23)-(635,475) with its shadow at 636 and
476 (`platinum-85-window-zoomed.png`). A zoom that fits its content keeps
its fitted size inside that room, placed at its corner; a one-axis zoom
(`horizontal`, `vertical`) fills that axis of it. A window's inline size
caps keep its frame and drop shadow (`classicyWindowFrameReach`, measured
off the window as drawn, again whenever the theme, the package, the
window's activation or its kind changes) the cap margin clear of the
desktop's right and bottom edges, from where the window is:
`max-height` is `100% - <band>px - <top>px - <reach>px - <margin>` and
`max-width` `100% - <band>px - <left>px - <reach>px - <margin>`, `<band>`
being a taskbar's band on the bottom or the right edge (the term left out
with none there), so they count to the work area as the placement does, the
margin being
`--window-zoom-margin` (none under a layout whose `window.zoom` is
`"maximize"`, the Windows shell, which sizes a window to the screen's
edge), with no floor but the window's minimum size (`min-width`,
`min-height`). A move never squashes a window (Mac OS 8's DragWindow
resizes none): from a move's start (a title-bar drag, the keyboard's
Move) the caps count from the highest and leftmost place the window has
had since, so it may be dragged past the desktop's right or bottom edge at
its size; that holds on an axis until the desktop shrinks along it, and
until the window closes (a window drawn again after a reload counts from
its place). A resize in progress lifts the caps, since its own limits keep
it in, and starts from the size the window is drawn at. A window opens
where its caps draw it whole: its placement fits its frame, measured
uncapped, to the room (the work area below the band less its shadow and
the cap margin, both margins across, so a window wider than the desktop is
centered at the room's width) and clamps the place with its shadow and the
margin counted, a numeric place included, once, as it first opens. So a
zoom is drawn at the size it stores (a fill ends three pixels from the
bottom with its shadow), a window opened anywhere, or left taller or wider
than a desktop that shrank, shows its frame and grow box on the desktop,
and a resize (`computeClassicyWindowResize`'s `limit`) stops where the caps
do, so it too is drawn as stored. `bin/check-window-caps.ts` checks it in a browser,
under Windows 98 against the taskbar's top.
`scrollable="whenCapped"` makes a window that does not scroll at its size
scroll only while its caps draw it smaller than its size (on either axis,
its minimum counted): its root and contents carry `classicyWindowNoScroll`
and its viewport `classicyScrollAreaViewportClipped` otherwise, so it
renders exactly as `scrollable={false}` at its size. While it is capped,
its contents' inner box (`classicyWindowContentsInner`) takes the size it
has at the window's size as an inline minimum (measured as how much smaller
than the window's content box it is, while no scroll bar is drawn), so the
contents keep their layout and scroll rather than reflow. The minimum is
held only while the window is `"whenCapped"` and capped: a window
re-rendered with another `scrollable` drops it and what it measured. About
This Computer uses it.
`hidden` registers the window closed, to be opened later with
`ClassicyWindowOpen`; only the first registration reads it, after which the
store record's `closed` flag wins. `growable` stretches the content area to the
window's full height instead of sizing it to its content. `type="error"` on a
`modal` window makes a fixed alert: it cannot be dragged, beeps when it opens,
and stacks in the red error band above other modals. `movable={false}` on a
`modal` window makes a fixed modal that is not an alert (HIGOS8 p.60's
non-movable modal dialog box; System 7's Standard File, Print, Page Setup):
it cannot be dragged, but it does not beep when it opens, draws the ordinary
modal scrim and stacks in the modal-front band with the other dialogs. An error
modal is fixed whatever `movable` says, and `movable` does nothing on a
non-modal window (a development build logs a `Window` warning, once per
window). The name is the HIG's: a modal is a "movable modal dialog
box" unless it says otherwise, and `ClassicyAlert`'s `movable` reads the same
way (an alert is fixed unless `movable`). Both fixed kinds carry
`classicyWindowModalFixed` on the root (a fixed modal dialog box, which in
System 7 has no title bar, HIG p.190); a movable modal does not, so a package
can drop the title bar of the fixed one only. Both packages drop it for a
`movable={false}` modal: Platinum draws HIGOS8's figure 3-3 (p.60), no title
bar (the drag affordance of a movable modal, p.59) and the items on one
placard-like face inside the window's frame, with no line across the top and
the figure's two rings right inside the border
(`.classicyWindowModalFixed`). Platinum's fixed alert has no title bar
either (HIGOS8 p.62, Figure 3-5, and Mac OS 8.1's Finder alerts): its
contents draw the alert's red rings (`ClassicyAlert`, §4.6). With no title
bar, such a modal has no close or collapse box to show, so pass
`closable={false}` (Escape then beeps) and `collapsable={false}`, and
dismiss it with its own buttons. Under a layout
whose `dialog.caption` is `"titled"` (Windows 98) no modal is fixed: neither
kind carries `classicyWindowModalFixed`, and both move by their caption
(below).

**Application-modal dialogs** (`layout.dialog.modality: "application"`, the
shell addendum's B18; WIG Ch.10 "Message Notification", p.212, "Modeless
Interaction", p.214; Ch.8 "Modeless vs. Modal", p.147). Windows 98 disables
a dialog's owner, not the screen (MB_APPLMODAL): such a modal draws no
`classicyWindowModalScrim`, and `useClassicyApplicationModal`
(`Window/ClassicyWindowModality.internal.ts`) marks every other modeless
window of its app (the window registry's entries, re-read as windows
register, each found by its DOM id `${appId}_${windowId}`) `inert`, counted
per element so the last of two stacked dialogs clears it, and listens for
`mousedown` in the capture phase: a press inside an owner window, or one a
browser hands past the inert window to the desktop, a desktop icon or a
window stacked below it at that point (`classicyApplicationModalBlocks`), is
swallowed, beeps (`ClassicySoundPlayError`), focuses the dialog's window and
gives the focus back to the dialog's control focused last (else its first).
Other apps' windows, the desktop, the taskbar and its Start menu (CTRL+ESC
too) stay usable, and while its app is not focused the dialog drops out of
the modal-front band (`classicyWindowModalFront`), so the focused app's
windows come in front of it; the owner's task button stays pressed under it.
An alert of `type="error"` keeps the scrim, and so does a dialog under
`ClassicyWindowModalOwnerContext` `"system"`, which the desktop provides
around `Desktop.errorDialog`, Empty Trash and Reset PRAM and the shell
around Shut Down and Log Off (system modal, above the taskbar); the shell's
Run is under `"taskbar"` (explorer.exe's own window), so it takes no scrim
and disables no app's window. The context is internal: a host's modal is
always its app's. Under any other layout every modal draws its scrim, as
before, and nothing is made inert.

**Dialog and message box captions** (`layout.dialog.caption: "titled"`, the
Windows shell, plan 0020-w98 §6; WIG Ch.8 "Appearance and Behavior", p.145,
Figure 8.1; "Message Boxes", p.164; "Message Box Types", p.166, Figure 8.17).
Only a `modal` window changes; every other window is captioned as always,
and under every other layout a modal is too (`onCaptionClose` read nowhere):
- **Title.** A modal with an empty `title` shows its app's display name
  (`useClassicyAppIdentity`: a package's `apps` override, else the app
  record's name, else the `appId` less `.app`), as a message box's title
  names its context; the root's `aria-label` and the window registry's
  `title` follow it. The desktop's alerts read "Finder". `ClassicyAboutWindow`
  passes "About <name>", as Windows' `ShellAbout` captions its box.
- **Close box.** The caption always draws one: a `closable` modal closes as
  before; a non-closable one runs its `onCaptionClose`; with neither the box
  is drawn unavailable (`ClassicyWindowTitleBar`'s `closeDisabled`: the
  `disabled` state, `aria-disabled="true"`, out of the tab order, no
  handler), as Windows grays the Close of a message box with no Cancel
  (ReactOS's `MessageBoxProc` removes `SC_CLOSE`; Wine's
  `draw_close_button` grays the box for a missing or grayed `SC_CLOSE`, and
  its press does nothing). The window pop-up menu's Close is enabled, and
  the registry's `close` command (ALT+F4, the icon's double-click) runs,
  exactly when the box would close the dialog, so ALT+F4 on a Yes/No alert
  does nothing.
- **Movable.** Every modal moves by its caption (WIG p.145), an alert of
  `type="error"` and a `movable={false}` modal included: neither carries
  `classicyWindowModalFixed`, the drag and the keyboard Move are allowed,
  and the pop-up menu's Move is enabled. An alert keeps its red band
  (`classicyWindowRed`, which Windows 98 draws as any caption) and its beep.
- **The bundled dialogs** pass `onCaptionClose`, each the path its own
  button runs: `ClassicyAlert` presses its `cancel`-role button, else its
  only button (a help button aside), else none, so a Yes/No question's box
  is unavailable (and so while that button is disabled), as `MessageBox`
  maps Close to IDCANCEL, else, with OK alone, to IDOK; `ClassicyFileDialog`
  runs `onCancelFunc` (unavailable without it); `ClassicyInputDialog` and
  `ClassicyKeyboardEquivalentDialog` their Cancel; `ClassicyAboutWindow`
  clicks its own OK button (`.click()` on a ref), so `hideFunc` still gets a
  real click event; `HyperCardDialog` an ask's Cancel (the empty answer), an
  answer's Cancel button, else its only button.
- **Escape is unchanged.** Each dialog's own keyboard equivalents take
  Escape first, as before; a non-closable modal with no Escape of its own
  still beeps, whatever `onCaptionClose` says.

A modal's inner area (`.classicyWindowContentsModalInner`) carries
`classicyWindowContentsSelfPadded` while its content root lays itself out
from the window's edge, padding its own root: `ClassicyAlert`,
`ClassicyInputDialog`, `ClassicyKeyboardEquivalentDialog` and
`ClassicyForm layout="dialog"`. They say so through a context: content calls
`useClassicyWindowSelfPadding(enabled?, rootRef?)`, or a component that
renders the window itself wraps the content it passes in
`<ClassicyWindowSelfPadding rootRef={…}>` (no DOM of its own). With
`rootRef`, the element that pads itself, the claim holds only while that
element is the window's content root, a direct child of its inner area
(`.classicyWindowContentsInner`), the element the old `:has(> …)` matched:
nested deeper among other content, or rendered through a portal, it does not
claim and the window keeps the package's inset. The four dialogs pass their
root. Without `rootRef` the window cannot tell where the claimant is, so the
claim covers its whole content wherever in the tree (portals included) the
caller renders; claim that way only from the content root. Only the nearest
window is marked, only while it is modal, and only while a claimant is
mounted. A package that insets dialog items itself skips those (System 7
does, below); Platinum does not read the class. A host's own self-padding
dialog content claims it the same way.

A scrollable window draws its scroll bars only while its content overflows
(or it has a `placard`, which lives in the bottom gutter), and then draws both
bars, as Mac OS 8 does — the non-scrolling axis shows an empty track (`fits`)
so the grow box keeps its corner. `fitsScrollBars` keeps both bars drawn
always, each in the `fits` state while its axis has nothing to scroll. It
defaults to the package's `layout.scrollBar.fitsBars` (`"shown"` under
System 7, HIG p.160) for a document window, one with a size box
(`resizable`) that is not a utility window, else `false`. A window whose
content is not a document passes `false`: the bundled Movie Player, Picture
Viewer and HyperCard card windows do. Which bars the window needs comes
from its `ClassicyScrollArea`'s `onOverflowChange`; the window observes
nothing itself. Its contents are a `ClassicyScrollArea`
(§4.4): the bars are Classicy's own, drawn by the Appearance Package, and
`inactive` while the window is. Content that fills the window and scrolls itself (a
full-window `<textarea>`, `ClassicySplitView` panes, a pan surface) must pass
`scrollable={false}`, or its inner scrolling counts as overflow and the window
shows a second set of bars beside the inner ones.

The grow box sits in the corner the active Appearance Package's
`layout.window.growBoxCorner` names (Platinum: bottom-right), and a resize
drag keeps the opposite corner fixed (`computeClassicyWindowResize`); with
`layout.menuBar.placement: "window"` a window with an `appMenu` draws it in
its own menu bar under the title bar. See §8, "Layout declarations".

#### Platinum's window chrome (Mac OS 8.5, else 8.1)

Platinum draws its windows as Mac OS 8.5 does where 8.5 has the part, else
as 8.1 does (the two differ only where noted), pixel for pixel (references:
8.1 and 8.5 on Infinite Mac and HIGOS8's figures,
`packages/appearance/platinum/resources/screenshots/mac-os-8.1/`,
`mac-os-8.5/` and `higos8/`; `styles/windowChrome.css.test.ts` lays the
compiled sheet on each reference's box and compares the pixels).

- **Drop shadow.** One border width of black along the right and bottom of
  every window, starting two widths in from the top and from the left
  (`platinum-window-drop-shadow($color)`, three solid layers; #555555 for
  an inactive window). Raised parts that are no window (a table's column
  titles, the split view's divider, a placard's menu, the startup panel)
  keep a line from one width in (`platinum-raised-box-shadow`,
  `platinum-raised-border`).
- **Frame.** The ring between a document window's border and its contents
  is whole pixels, 8.1's four, along the sides and the bottom: Platinum
  sets `--window-frame-inset` to `--window-frame-inset-whole` on
  `.classicyWindow`, so the ring, the grow box, the placard bar and a
  modal's title bar all take it. The bevel is white and #999999 with its two
  far corners the face; the contents' border sits in a groove, #999999 and
  white, its top right and bottom left corners the face
  (`platinum-contents-groove`; 8.1 drew the bottom left one white). Its
  `layout.window.centering` is `"wholePixel"` (as is the Storybook
  `mirrored` package's): a centered window lands on whole pixels, a
  content-sized one (an alert, a dialog, a palette) is rounded up to a
  whole CSS pixel that is also a whole device pixel at a whole or
  half-whole device pixel ratio (at 2x Firefox drew a half-CSS-pixel
  edge's ring a device row thin), to the next whole CSS pixel alone at any
  other (a 90% or 110% zoom, where no ring can be whole), the fraction added
  to its contents' bottom or right padding, never as a minimum, so the
  window still shrinks and grows with its contents (the Appearance
  Manager's height follows its tab), and dropped from
  an axis once the window takes a size of its own (a resize or a zoom), and
  every window is shifted onto the device grid under a
  container at a fractional page offset (`useClassicyWholePixelWindow`), so
  its rings and shadow are crisp in Chromium and Firefox at 1x and 2x
  (`bin/check-dialog-rings.ts --port <n>`, on a served static Storybook,
  checks the movable dialog box, the movable note, the input dialog and the
  Application Switcher's palette in both browsers at both scales: whole
  boxes, no CSS pixel of the frame drawn in two colors at 2x, 20-row push
  buttons, the same size in both browsers).
- **Document windows** (HIGOS8 p.104, Figure 5-6; the Finder windows). The
  window has no `padding-top`, and its title bar, border-box, fills
  `--window-title-bar-rows` from the border: twenty at the default metrics
  (the bevel's row and two of face above the stripes and boxes, the stripes
  on rows 4 to 15, four of face, the groove's row 20, the contents' black
  line on row 21), more when the Metrics tab's control size grows
  (`max(titleBarHeight + borderSize, controlSize + 8 × borderSize,
  --ui-font-line-height + 4 × borderSize)`: three rows, the boxes' band,
  four of face and the groove's; or, when the Fonts tab's UI size makes the
  title's line taller, that line and four rows, chrome-round6), so neither a
  box nor the title is ever cut. The contents fill what the bar leaves, their lines included
  (Platinum's `--window-contents-chrome-height`), so the ring under them is
  8.1's four rows (white, two of face, the bevel's #999999). Collapsed,
  the window is the bar between the border's two lines, 22 rows.
  `ClassicyWindowFrame` draws a document window's chrome: the same bar, the
  bevel with its face-colored corners, the drop shadow, and its body in the
  ring and groove, its height a whole device pixel.
- **Control boxes** (8.1's and 8.5's Finder windows, identical; HIGOS8
  Figure 5-7). Each a control size square with a #888888 line along its
  top and left and a white one beyond its right and bottom (13 pixels at
  8.1's control size of 12), the #222222 frame (eleven) a pixel in, and
  inside it the registered face (`windowDither`: a white top left pixel,
  #CCCCCC along the top row and left column, a stepped diagonal ramp
  #999999 to #FFFFFF two diagonals a step, #888888 along the right column
  and bottom row; pressed, `windowControlBoxPressed`, Figure 5-7's pressed
  box), the zoom glyph's and the collapse glyph's lines the frame's #222222
  (`platinum-window-control-box`, `platinum-zoom-glyph`,
  `platinum-collapse-glyph`, at `--window-control-box-glyph-inset`). The
  zoom box of a window that zooms one way has one line instead, across the
  whole box for `zoomMode="vertical"` and down it for `"horizontal"`, three
  pixels in with five after it, and two with three after it in a floating
  window (Figure 2 of the guidelines' 1996 draft;
  `platinum-zoom-glyph-vertical`, `platinum-zoom-glyph-horizontal`). The
  close box's line is four pixels from the border, the zoom box spans R-32
  to R-20 and the collapse box R-16 to R-4.
- **Stripes and title.** A title bar's bands are ridges, a white row over a
  #777777 one, a pixel a row; each white row ends a pixel left of the dark
  row under it. The art (`windowStripes`, `windowStripesRed`) is one ridge
  laid as a tile two border widths square, never stretched, under two
  one-pixel columns of the bar's face that end the rows
  (`platinum-title-bar-stripes($tone, $ground, $face)`). A band's first
  column is five pixels after the border or the box's white line and its
  last five before the next box; beside a title it stops three pixels
  before the title's box and starts two after (`platinum-title-bar-bands`).
  The title is centered on the bar, not between its boxes (the band on the
  side with fewer boxes takes the difference,
  `--classicy-title-bar-lead`/`-trail` from the title bar), as 8.1 centers
  it on the window, and drawn in Charcoal 12 (`--chrome-text-font-size`,
  round(uiSize): Platinum's UI size is 12 since the owner's ruling of
  2026-11-25, Mac OS 8.x's metrics, following the Fonts tab): while
  the theme does not smooth fonts (8.5's "Smooth all fonts on screen", off
  by default; the Fonts tab, `typography.smoothFonts` and
  `smoothFontsSize`, `ClassicyFontSmoothing.ts`), in Platinum's one-pixel
  strike `"Charcoal 12"` (`--ui-font-chrome`), 1-bit, its caps on bar rows
  6 to 14, on whole CSS pixels at a whole device pixel ratio, whole device pixels at any other (`--classicy-title-snap`), in a layer of
  its own (`will-change: transform`: in the window's opaque layer Chromium
  draws text with subpixel fringes, in a transparent one grayscale). A title too
  long for the bar is drawn condensed, each advance a pixel tighter, and
  truncated with an ellipsis (8.5; `classicyWindowTitleCondensed`). Menus'
  text, and a modal window's contents (`--ui-font` and `--ui-font-size`
  redefined there as the chrome's, the contents a layer of their own: an
  alert's message, push buttons, labels), take the same face and size; an
  alert's informative text and a floating window's title take the small
  chrome face, 8.5's small system font, Geneva 10 (`--ui-font-chrome-small`
  at `--chrome-text-small-font-size`, round(uiSize × 5/6); the title in
  bold). The strikes are Mac OS 8.5's own fonts from its install CD
  (Charcoal's sfnt hinted by FreeType's classic interpreter at its 'hdmx'
  advances, but for "w", from 8.1's captures; Geneva's NFNT 7227, and NFNT
  15197 for the 9-pixel strike `"Geneva 9"`, 8.5's revision with a V-shaped
  "y" and plain "i" and "l", which the small chrome stack names at 9 pixels
  (UI size 11, the one size whose round(uiSize × 5/6) is 9; UI size 10
  names `"Geneva 8"`, which no package registers); bold as
  QuickDraw smears it), rebuilt by
  `packages/appearance/platinum/bin/pixel-strike.py` and pinned against
  8.1's and 8.5's captures by `platinumPixelStrikes.test.ts`. The Fonts
  tab's smoothing option is offered only while a package whose
  registration says `fontSmoothing: true` draws (Platinum).
- **Proxy icon** (8.5; 8.1 draws none). Only for a window that represents
  an item (`icon`: Finder's folder, disk and Trash windows; no control
  panel or Calculator window): the item's own small image, never its
  32-pixel icon scaled (Platinum registers Mac OS 8.5's System file small
  icons for the disk and the Trash, `disk-small.webp`,
  `trash-empty-small.webp`, `trash-full-small.webp`, and HIGOS8's folder;
  and for the special folders a stored icon names: the Extensions
  folder's 'ics8' -3973, the Applications folder's cut from 8.5's list
  view, the Control Strip Modules folder's derived once from its 32-pixel
  icon, `applications-small.webp`, `extensions-small.webp`,
  `control-strip-small.webp`),
  sixteen pixels square, on bar rows 3 to 18, four pixels after the left band's dark row
  and three before the title's box, centered with the title. Inactive, a
  folder's is drawn half way to white, each channel (c + 255) / 2; a disk's
  (`iconVolume`, `classicyWindowIconVolume`) is not drawn, the title keeping
  its place.
- **Header strip** (the Finder's item count, `header`; 8.5's Finder
  windows): inside the contents' black frame and groove, rows 21 black, 22
  white, 23 to 40 #DDDDDD, 41 #AAAAAA, 42 black (the contents' top line),
  the bevel's top right and bottom left corners the face
  (`platinum-window-header`); a list view's strip has no bottom line, the
  column titles following its bevel.
- **Inactive windows** (8.1 and 8.5): a #555555 border and drop shadow, the
  bar and the ring flat #DDDDDD with no bevel, stripes or boxes, the
  contents' #555555 line with no groove, the title #777777 (8.5's; 8.1's
  #6E6E6E), the header strip flat #EEEEEE (8.5's) between #555555 lines,
  the scroll bars empty #EEEEEE tracks between #555555 lines (each part's
  borders transparent over background layers from its border box, so no
  border corner blends two colors), the grow box flat, the placard bar
  faded (the package's rule; the base sheet's moved there); the contents
  are not dimmed. The base sheet draws no inactive look: the grip's
  #808080 edges and a `contentFrame`'s #808080 frame are each package's
  too (Platinum's and System 7's sheets). `windowChrome.css.test.ts`
  lays these rules on 8.5's and 8.1's inactive Finder windows.
- **Modal dialog boxes.** The title bar is `--window-title-bar-rows`, its
  parts three rows down. The face is #DDDDDD (`--color-system-02`). A
  movable box draws HIGOS8 Figure 3-2's frame: the bar beveled white and
  #999999, and two rings around the contents, #DDDDDD and #555555, then
  white and #999999; a fixed one Figure 3-3's (the outer ring's light side
  #BBBBBB). An alert box's red frame replaces both (§4.6). A group box's
  title in a dialog is backed by the dialog's face. A push button's bevel
  is 8.1's (the face then white along the top and left, #AAAAAA then
  #777777 along the bottom and right), the default ring #DDDDDD and
  #AAAAAA along its top and left, #777777 and #AAAAAA along its bottom and
  right, inside the black; a disabled push button keeps its own #DDDDDD
  face, its frame and title #888888 (HIGOS8 Figure 2-3). A push button's
  title has its capitals in the middle of the button's height, in a window
  and a dialog alike: at 20 rows they take rows 5 to 13, as 8.5's do (the
  odd row under them), and a screen of two device pixels to the pixel
  draws eleven of its rows above them and eleven below. The line is cut to
  the capitals (`text-box`) where the browser has it and the title is text
  alone; elsewhere the whole line stays. A focus ring is
  drawn only for the keyboard's focus (`:focus-visible`; a dialog opened by
  the mouse draws none).
- **Floating windows** (`windowType="utility"`; 8.5's floating windows,
  8.1's About Help and HIGOS8 Figure 5-4 but for three colors):
  `platinum-windoid`, a black line and a one-pixel bevel with no ring of
  face, its top right and bottom left corners the face (8.1's top right is
  white), a bar a control box tall (`window.utilityTitleBarHeight`, 10)
  with the boxes against its ends (10-pixel footprints, an 8-pixel #222222
  frame around a six-pixel face, `windowUtilityControlBox`, pressed
  `windowUtilityControlBoxPressed`) and three rows of raised dots between
  them (white, then #777777 down and to the right, 8.5's; 8.1 drew
  #555555; whole dots only), and the contents' border in a #999999 and
  white groove (8.1's light side #EEEEEE). Each dot's white pixel is the
  registered `windowUtilityTexture` art laid as the cell's tile, the cell
  three border widths square (`--window-utility-dot-cell`, never the
  theme's texture knobs); its shade is the theme's. With a title
  (`utilityTitle`) the bar is a row taller above and below the boxes, as
  Mac OS 8.5's Application Switcher draws it, the title in the small font,
  bold. Dragged or resized, every window draws the dotted outline alone.

  A utility window's title bar may run down its left side instead
  (`titleBarSide="left"`), under any package whose layout sets
  `window.sideTitleBar` (§8, "Layout declarations"). The window's root then
  has the class `classicyWindowUtilitySide`. From the top the bar holds the
  close box, the drag region, the zoom box and the collapse box, with the
  contents beside it. It draws no title text: `utilityTitle`, and a layout's
  `window.utilityTitle`, are ignored, and `title` still names the window to
  assistive technology. Collapsed, the window keeps the height it has open
  and gives up its width, so the bar alone is left, its three boxes in
  reach. The smallest size of a resizable one holds the whole bar, with the
  grow box beside it. A side-titled window does not support `header`, which
  would stand as a column beside the contents. Under a package without the
  key the prop changes nothing: the bar is on top, the class is absent, and
  the window collapses to its bar where a utility window collapses at all
  (`window.collapse: "shade"`; under `"minimize"`, Windows 98's, it has no
  collapse box and does not collapse). The form is that of Mac OS 8.5's
  Application Switcher set to run across (§4.12), and Platinum draws the bar
  as 8.5 does: ten columns wide, the boxes against its ends, the dots
  between them, and the collapse box's two lines running down the box
  (`platinum-85-switcher-horizontal.png`).
- **Menu bar.** Mac OS 8.5's, pixel for pixel (`_MenuBar.scss`; 8.1's is
  the same but for two corner pixels): twenty rows, the face between a
  raised bevel, white along its top row and left column, #999999 along its
  row 18 and right column, then one black row; the screen's rounded
  corners over its ends (8.5's pixels, background layers); its height is
  the band windows keep clear of (the control size and
  `menuBar.bandBorders` border widths, 20 at the default metrics, or the
  titles' line, `--ui-font-line-height`, and four border rows when a raised
  UI size makes that taller), so the
  bar drawn, the drag's top bound and the opening and zoom floors are one.
  The titles' boxes abut from `menu.firstTitleLeft` (9), each a
  full-height box with its pen `menuBar.titleInset` (6) in and the next
  title's pen `menuBar.titleGap` (13) after its Charcoal 12 advance, so a
  box is 6, the advance and 7, and the strides are the titles' widths and
  13 (File 35, Edit 37, View 44, Special 59; pens 43, 78, 115, 159, 218,
  Mac OS 8.5's: `platinum-85-finder-menu-bar.png`), the caps on rows 5 to
  13; `_MenuBar.scss` is the one placement of the bar's titles. The Apple
  title is a small icon's cell (`menu.imageSize`, 16) with 6 either side
  (`menuBar.appleTitleStart`/`-End`), its box 9 to 36, the apple
  (`appleMenu`, 8.1's and 8.5's 12 × 15 pixels at their own size) centered
  across it and at its top, on columns 17 to 28 and rows 2 to 16, any
  other image there (a notification's icon) scaled down into the cell, so
  nothing after it moves; File's box 37 to 71. An open title's box is its highlight, over rows 0
  to 18 (#6666CC on row 0, #333399, #000088 on row 18: the theme's
  `--color-theme-04` to `-06`; `platinum-85-file-title-open.png`), its text
  white, the Application menu's title too, and its pull-down hangs from the
  bar's black row, the menu frame's top border, its left border under the
  box's left column (flipped, its right border under the box's right).

- **Control panels at their 8.x captures** (chrome rounds 4 and 5). Date &
  Time is 8.5's, at least (`controlPanel.dateTimeWidth`, wider only when a
  raised UI size's unbreakable line is; its Menu Bar Clock buttons
  `controlPanel.dateTimeClockIndent` past the heading, right of the Help
  button, as 8.5's). The Help button is 8.5's: 21 × 20 (`control.height`
  tall), #666666 and #333333 outside, then the face and #777777, then white
  and #999999, the face #CCCCCC, and 8.5's question mark in a circle (system
  art `helpButton`, 15 × 14); held down, #111111/#444444, #444444/#BBBBBB,
  #666666/#999999 on #888888 with `helpButtonPressed` (read as
  `--classicy-art-help-button-pressed`, Platinum only;
  `85-help-button-pressed.png`). Mac OS Easy Open is laid from 8.1's 388 ×
  154 (`easyOpen` knobs): its items flow on a grid whose tracks are 8.1's
  distances at least and grow with their contents, so a raised UI size
  pushes the items after a grown one along, the window taking them; the
  group keeps 8.1's insets (its rows as far from its right frame as its
  boxes from its left) and the right column 8.1's 12 pixels from it. Its
  labels draw in the Geneva 10 strike on whole-pixel lines (Platinum's
  Geneva 9 strike is 8.5's revision, and Easy Open is 8.1's alone), whose longest label
  widens the group past 8.1's 177 to 191 and the window to 402 × 154: at
  the UI size 12 the translation line, the group, its check boxes and the
  version are at 8.1's places, and the right column (its check box and
  Delete Preferences…) starts 14 pixels right of 8.1's 206, at 220 (x
  from the corner the tests model 8.1's capture from, its content area's,
  one pixel left of `.classicyWindowContents`' frame).
  `controlPanels85.css.test.ts` pins those places and the grid structure
  they rest on (display, the wrapper's `display: contents`, each item's
  cell, the alignments, the right column's flex column).
  Text lines that follow the UI size use `--ui-font-line-height`
  (max(`control.staticTextHeight`, ceil(uiSize × 1.25)): 16 at 12, the
  Appearance Manager's labels and its tabs' lines two more, Easy Open's
  dialog text, `ClassicyOutput`; Platinum's list rows and menu rows take
  it as their floor, 18 and 16/18 at 12). At a raised UI size nothing
  clips or overlaps (chrome-round6, `ClassicyRaisedUiSize.test.ts`,
  `controlPanels85.css.test.ts`): Date & Time's boxes start their first
  line a border width under the title's line (`round(--control-group-legend-overhang)`
  past the frame, 8.5's seven rows at 12; for a browser without `round()`,
  max(the seven, the unrounded overhang), also 7 at 12), its "Time
  server: …" line, which clips its name with an ellipsis along its inline
  axis alone (`overflow-x: clip`, `ClassicyDateAndTimeManager.scss`, so no
  package cuts its glyphs' tops), is a whole line 1.2 of its size in
  Platinum (12 at 12, `_DateAndTime.scss`), so its glyphs' ink stays
  inside it, its date and time fields draw
  their digits at the UI size (Platinum) and the time fields are
  max(the control row, the text's line) tall (18 at 12), a tab is at least its label's size and padding tall
  and padded by its label's size at its sides (the knobs at 12), and the
  Appearance Manager's theme file buttons wrap. Find File is 8.1's 472 ×
  142 with no search source (`findFile.width`, `findFile.locationWidth`,
  8.1's raised content panel; with one, the tab strip adds its height:
  472 × 172, the owner's ruling of 2026-12-03). The
  Control Strip panel is 8.5's 307 wide (`controlPanel.controlStripWidth`; Find File's and its widths are least ones, widened only by a raised UI size's unbreakable line);
  its contents are Classicy's (8.5's held a hot key and the strip's font
  instead), so its height is theirs: 307 × 272 (the same ruling). A window whose package sets such a
  width knob in its defaults is sized by its contents
  (`useClassicyPackageLaysWidth(family, key)`,
  `ControlPanels/AppearanceManager/useClassicyPackageLaysWidth.internal.ts`),
  else it keeps its fixed width (System 7's Find File 460, Control Strip
  360). A radio button's label is centered on its circle (`_RadioInput.scss`).
  `styles/controlPanels85.css.test.ts` lays the rules from the compiled
  sheet against the captures: Easy Open's grid at UI sizes 12 to 24 (8.1's
  places at 12, no overlap and nothing outside the content at every size),
  Find File's 114-row content, Date & Time's width, clock rows and bottom
  margin, the radio centering, the Appearance Manager's lines and the Help
  button's rings, raster for raster against `85-date-time.png` and
  `85-help-button-pressed.png`; `ClassicyControlStripManager.width.test.tsx`
  holds the Control Strip window's width under Platinum (its contents') and
  System 7 (360).

#### Pop-up windows

A pop-up window rests on the desktop's bottom edge behind a tab that opens
and closes it, as a folder's window can in Mac OS 8. Its drags follow those
measured in Mac OS 8.5's Finder. Every length below is in the desktop's own
pixels.

- **The kind.** `windowType="popup"` asks for one. The active package draws
  it if its layout sets `window.popup` (§8, "Layout declarations"); the
  window's root then has the class `classicyWindowPopup` in place of
  `classicyWindowDocument`. Under a package without the key, and on a
  `modal`, the window is a document window in every respect. The window's
  record says which of the two is drawn, and follows a change of the prop or
  of the package while the window is open. A window closed to its tab at such
  a change is a collapsed document window, which a double click on its title
  bar opens. Where that would do nothing (`collapsable={false}`, or the
  desktop's `doubleClickTitleToCollapse` preference off) the change opens the
  window. To the lists that read the record
  a pop-up window is a document window, except that collapsing or expanding
  every window at once (Option-click on a collapse box) passes it by.
- **Its place.** The window's bottom edge is the desktop's, open or closed,
  so it stays there when the desktop is resized. It is drawn at its stored
  left, held so that the whole window lies on the desktop while it is open,
  and its tab does while it is closed; one wider than the desktop starts at
  the left edge and is cut on the right. Its height is the stored height,
  held so that its top stays under the menu bar. The stored top is kept but
  not drawn: it is where the window goes when its app, or a package without
  the key, makes it a document window again.
- **The tab.** The title bar has no close, zoom, collapse or help box,
  whatever `closable`, `zoomable` and `collapsable` say, and lets a press
  through to what is behind it. The title area in it
  (`classicyWindowTitle`), with the icon and the title, is the tab: as wide
  as its content, and the only part of the bar that takes a press. The
  package's stylesheet says where on the window it sits.
- **Opening and closing.** A click on the tab opens a closed window, which
  also comes to the front, and closes an open one. A double click does no
  more than its first click: what the tab leaves under the pointer does not
  get the second press. Closed is the window's
  ordinary `collapsed`: the record's flag, the `collapsed` class, and the
  events `ClassicyWindowCollapse` and `ClassicyWindowExpand`. A new pop-up
  window opens open. An open one closes by itself when it leaves the front:
  at a click on the desktop, a switch to another app, or another window of
  its own app taking the focus, a dialog or a palette among them. The same
  rule closes one that is open and not in front when the page loads, or that
  an app expands while it is not the focused window, so focus it as well.
- **Resizing.** An open, `resizable` window has two grow boxes
  (`classicyWindowResizer`), one at each top corner of its content and none
  at the package's usual corner. Each says which it is in
  `data-classicy-corner` (`top-left` or `top-right`), which a package reads
  to place and draw it. The opposite side and the bottom edge stay where
  they are. Under Platinum a `header` holds both boxes. Without one, the
  window's vertical scroll bar starts below the right box; a `"status"`
  header is under the contents, so there the box lies over the bar's top.
- **Sliding a closed tab.** A closed tab dragged sideways slides along the
  bottom edge, however high the pointer goes, and stays closed where it is
  let go, held on the desktop.
- **Lifting the tab.** Dragged up or down, a closed tab lifts instead: let
  go, the window is open, still docked, with its tab at that height. The
  first way the pointer goes, 7 pixels across or 6 up or down, decides which
  of the two it is; less than either is a click. An open window's tab has no
  such tolerance and does not slide: it lifts or lowers the window from the
  first pixel, and moved sideways alone it closes as at a click. The height
  lasts until the window closes, and the next click opens it at its full
  height; or until it is resized, which makes the height drawn the window's
  own. Lowered as far as its closed place, the window closes. Let go in the menu
  bar or within four pixels of the desktop's sides, a tab has not moved, and
  the press counts as a click.
- **Coming off the edge.** A tab lifted to the place it has with the window
  open at its full height takes the window off the edge, if its app passes
  `onPopupChange`. From there it is a document window at the pointer, for
  the rest of the drag; let go, its new place is stored and
  `onPopupChange(false)` is called. Taken back to the dock band (below)
  before it is let go, it is a pop-up window again and nothing is called.
  Without the handler the window stops at its full height.
- **Docking.** A document window whose app passes `onPopupChange`, under a
  package with the key, docks when it is let go with the pointer in the last
  20 pixels of the desktop, the dock band; a `modal` never does.
  `onPopupChange(true)` is called and the window closes to its tab. It is
  centered on the pointer and then held so that its tab lies on the desktop;
  it keeps the top it had before the drag. Let go within four pixels of the
  desktop's sides it does not dock: as in any drag, a release there moves
  nothing. While the pointer is in the band the outline feedback draws a
  pop-up window's outline: its body (`drag-outline`) with its tab on it
  (`drag-outline-tab`) or, where no body fits under the tab, the tab alone as
  `drag-outline`.

`windowType="popup"` alone gives a window that is always a pop-up window. To
let a person free it and dock it, keep the kind in a state of your own and
change it in `onPopupChange`; Classicy asks for the change and does not make
it:

```tsx
const [popup, setPopup] = useState(true)

<ClassicyWindow
  id="notes"
  appId={appId}
  title="Notes"
  windowType={popup ? 'popup' : 'document'}
  onPopupChange={setPopup}
>
```

The kind is the app's to save: a state like this one starts over with the
page, while the window's place, its size and whether it is closed are kept
with the desktop. A handler that does not change `windowType` leaves a docked
window a collapsed document window, and a freed one on the edge.

#### Zoom rectangles

A window opened from an icon zooms out of it, and a folder's window zooms
back to its icon when it closes, with the Finder's outline rectangles
(story 0230-n6c; `Window/ClassicyZoomRects.ts`). Measured in Infinite Mac
(Mac OS 8.1 and System 7.5, every frame read off the emulator's canvas at
the display's rate; the captures cited are in
`packages/appearance/platinum/resources/screenshots/zoom-rects/`, never
published) and documented by the Drag Manager's `ZoomRects` (Apple's
patent US5754178, which reproduces the Drag Manager reference: "gray
dithered rectangles incrementally toward the destination rectangle", at
most one step per tick, `kZoomAccelerate` making each step larger than the
last):

- **The path.** From the icon's box (step 0: the icon's image, not its
  label) to the window's (step `steps`), step k lies
  `(growth^k − 1) / (growth^steps − 1)` of the way
  (`classicyZoomFraction`), each step `growth` times the one before; both
  Finders measured lay 11 steps of 1.4. Rectangles are whole pixels
  (`computeClassicyZoomRects`).
- **Opening** draws steps `firstStep` … `steps − 1`, then erases them all a
  tick after the last, when the window is drawn. It ends at the window's
  whole box, its frame, title bar and drop shadow (`classicyWindowZoomRect`:
  the border box with its outer `box-shadow`), where Mac OS 8.5's Finder's
  ends: opening Macintosh HD, its six rectangles head to (7,25)-(423,271),
  the frame (7,25)-(422,270) with its shadow, the box its close starts from
  (`mac-os-8.5/open-from-desktop/`, `mac-os-8.5/close-to-desktop-icon/`;
  the window-core track's round 3). 8.1's ended at the content area instead
  (`classicyWindowContentRect`: the union of its own menu bar, header,
  contents with their scroll bars, and placard, inside the frame and below
  the title bar; `[45,89,421,249)` for a window whose frame was
  `[40,68,427,255)`, `mac-os-8.1/open-from-window/`). Mac OS
  8.1 (Platinum, `firstStep` 5) draws the six steps nearest the window and
  keeps them all (`trail` 0): 100 ms at 60 Hz. System 7.5 (`firstStep` 0,
  `trail` 4) draws all 11, erasing each four steps after it is drawn: 183 ms
  (widths 39, 43, 47, 55, 64, 75, 95, 119, 156, 205, 275, the last six
  8.1's, `system-7.5/open-from-window/`).
  Until then the window is laid out but transparent
  (`classicyWindowZoomHidden`: `opacity: 0`), as the Finder drew it after its
  rectangles; it is in the store, focused and given the keyboard as soon as
  it opens, and it takes the pointer: a click made during the zoom (a third
  click after the double-click) lands on the new window, never on the
  window or desktop under it, as the Mac queued it for the window drawn
  next. The hidden state sets only the opacity, so a floating window (§11,
  drawn in the floating layer with an inline `pointer-events: auto`) zoomed
  this way takes the pointer too; no icon opens one today.
- **Pacing.** The first rectangle is drawn at once, with the window's box
  known (in the window's layout effect), and the display frame that shows it
  starts the clock. Each later frame (`requestAnimationFrame`) draws the next
  step once its tick is due (`1000 / rate` ms after the one before, within a
  quarter of a tick), never more than one a frame, as `ZoomRects` drew one a
  tick: one a frame at 60 Hz, one every other frame at 120 Hz, and a frame
  the page is late to draw delays the rest without skipping or bunching any.
  A page with no display frames paces by a timer at `1000 / rate` ms; a
  hidden page draws no zoom.
- **Closing** (a window with `zoomIconPath`) draws the same steps the other
  way, `steps` … `firstStep + 1`, from the window's whole box (its frame,
  title bar and shadow, `classicyWindowZoomRect`, read as it goes) toward
  the icon, after the window is gone (8.5: first (7,25)-(423,271); 8.1: widths 387,
  286, 213, 161, 124, 98 from the frame `[40,68,427,255)`,
  `mac-os-8.1/close-to-window-icon/`, and the same steps to a desktop icon,
  `mac-os-8.1/close-to-desktop-icon/`; 7.5 the same way with its trail of
  four, `system-7.5/close-to-window-icon/`). The icon is the one
  for `zoomIconPath`, else the nearest enclosing folder's or drive's that
  shows (`findClassicyZoomIcon`; 8.1 zoomed a window whose parent window was
  closed to the disk's icon, `mac-os-8.1/close-after-parent/`): a desktop
  icon, an icon in an icon view or a row of a list view, counted only where
  its window shows it (not scrolled out of its window's box); one covered by
  another window counts (8.1 zoomed to an icon under a Stickies note,
  `mac-os-8.1/close-to-covered-icon/`). None found, no zoom. It runs a tick
  after the window leaves the DOM, and only when the window's record is
  `closed` then (not for a window unmounting open, StrictMode's phantom
  detach, or a folder renamed under a new id).
- **Close All** (File ▸ Close All Windows in a Finder window) closes every
  folder window at once and zooms back only the window it was chosen from
  (else the focused one); the others close with no zoom
  (`skipClassicyWindowCloseZoom`, internal). Measured: 8.1's Option-click on
  a close box erased all three windows in one frame and drew one zoom, the
  clicked window's, back to its disk icon (`mac-os-8.1/close-all/`).
- **The open zoom ends early** when the window closes, unmounts or opens
  again during it: its rectangles go and the window is no longer hidden; an
  effect torn down and run again at once (StrictMode) starts the same zoom
  over.
- **Menu opens zoom too.** Mac OS 8.1's File ▸ Open (⌘O) on a selected icon
  and its contextual Open zoomed from the icon exactly as a double-click
  (`mac-os-8.1/file-open/`, `mac-os-8.1/contextual-open/`). Classicy's one
  menu open of an icon, the Trash's contextual Open, records the Trash
  icon's origin the same way.
- **Launching** an application from its icon (a desktop app shortcut, or a
  document or application opened from a Finder window or the desktop) zooms
  from the icon to the whole desktop, only when the open started the
  application (8.1: opening a document in SimpleText while it ran drew none,
  `mac-os-8.1/launch/` and `mac-os-8.1/document-in-running-app/`;
  `withClassicyLaunchZoom`, `ClassicyLaunchZoom.ts`, compares the open apps
  before and after the dispatch). The started application's windows that
  open while it runs wait for it (hidden the same way) and are drawn when it
  ends, as 8.1 drew SimpleText's window after its zoom; they open without a
  zoom of their own. Quitting draws none (`mac-os-8.1/quit/`).
- **Not zoomed:** a folder whose window is already open (it comes to the
  front, expanded if collapsed: `ClassicyAppFinderOpenFolder`; 7.5 drew none,
  `system-7.5/reopen-open-folder/`, and neither did 8.1, from a desktop icon
  or an icon in a window, observed on Infinite Mac in the feature-review
  integration), a window opened by
  anything but an icon (a restored session, a direct
  `ClassicyAppFinderOpenFolder` with no source), a package that has not opted
  in, and a user who prefers reduced motion (`prefers-reduced-motion:
  reduce`: no rectangles, the window drawn at once).

**The open path carries the source.** An icon that opens a window passes its
zoom origin, `ClassicyZoomOrigin` (`{ rect, desktop }`: its image's box in
viewport pixels and the `.classicyDesktop` it is on, `classicyZoomOriginOf`),
on the open path: `ClassicyIcon`'s `onClickFunc(origin)`,
`ClassicyFileBrowser`'s `dirOnClickFunc(path, origin)` and
`fileOnClickFunc(path, origin)` (from the icon view's icon, or the list
view's row, found by its path, `classicyZoomOriginForPath`), and
`ClassicyDesktopIcon`'s `onOpenFilePath(path, origin)`, by the mouse and by
the keyboard (Enter on an icon, Return in a list), and only when there is
one (a call without it keeps its old arguments). Whoever opens the window
records it for the window just before the open dispatch:
`noteClassicyWindowZoomSource(appId, windowId, origin)` (Finder's
`openFolder`, the desktop's folder and drive icons, the Trash's contextual
Open, for a window not open yet). The window takes it
(`takeClassicyWindowZoomSource`, once, within `CLASSICY_ZOOM_SOURCE_TTL_MS`,
1 s) when it becomes open, mounting open or going from closed to open, in a
layout effect, so it never shows before its rectangles. Nothing goes in the
store: no action, record or persisted byte changes. A host app opening its
own window from its own icon does the same:

```ts
noteClassicyWindowZoomSource("Notes.app", "note-1", classicyZoomOriginOf(iconEl));
dispatch({ type: "ClassicyAppOpen", app: { id: "Notes.app", name: "Notes", icon } });
```

`playClassicyZoomRects({ desktop, icon, window, direction, settings?, onEnd? })`
draws one (null when it draws nothing; else `{ durationMs, cancel }`), and
`playClassicyLaunchZoom(origin, appIds?)` the launch.

**The package opts in and draws the look.** The rectangles are drawn in a
layer the core appends to the desktop (`classicyZoomRects`, `aria-hidden`:
absolute, covering the desktop, no stacking context), outside React, one
element per rectangle (`classicyZoomRect`, part
`data-classicy-part="zoom-rect"`, base `z-index` 1000: over windows, the
menu bar, the Control Strip and contextual menus, as `ZoomRects` drew on the
whole screen; under open pull-down menus), each carrying the desktop's
corner from its own as `--classicy-pattern-origin-x` / `-y`. The core draws
no look, so the zoom is opt-in: a package that wants it sets its themes'
`zoomRects.enabled` to 1 (a package's own knob, not on the core floor; the
core reads it with a fallback of 0, `readClassicyZoomRectsSettings`) **and**
draws the part in its stylesheet. A package that sets neither (a host's own
package written before this release, Storybook's probe) has no zoom: no
rectangles and no hidden window. The opt-in follows the drawing package
(story 0235-xgi, §8, "A theme drawn under another package"): a theme that
carries its own package's `enabled: 1` draws no zoom under a package that
has not opted in, and only a theme's own edit (0, say) overrides the
drawing package's value. Platinum and System 7 opt in and draw it in
`_ZoomRects.scss`: Platinum Mac OS 8.1's two-pixel frame
(`mac-os-8.1/style/`), System 7 the 7.5 Finder's one-pixel frame
(`system-7.5/style/`, four kept at a time), both the 50% checker in XOR
laid from the desktop
(`mix-blend-mode: difference`, the selection rectangle's pen:
`platinum-xor-checker-frame` in Platinum's `_mixins.scss`, System 7's
`xor-checker-frame` in `_checkerFrame.scss`), sized by the knobs
`zoomRects.width` and `zoomRects.tileSize` (on the core floor at Platinum's
values, so a theme of another package drawn under Platinum still sizes
them). The path and pace are the
structural `zoomRects` knobs the core reads from the desktop: `steps`,
`growthPercent` (each step's length over the last's: 140, the growth of
1.4), `firstStep`, `trail` (rectangles kept; 0 keeps all) and `rate` (steps
per second), whole numbers like every knob, on the core floor at Mac OS
8.1's values (11, 140, 5, 0, 60), System 7 overriding `firstStep` 0 and
`trail` 4 (§8, "Package knob families").

**Not measured.** The emulator's pace equals a real Mac's as far as the
Finder waits on ticks: one rectangle came each 1/60 s frame in both systems,
as the Drag Manager's one step per tick says, so the 100 ms (8.1) and 183
ms (7.5) are taken as the real pace on any machine fast enough to draw a
step a tick. The Finder's own icon box was a few pixels larger than the icon
(7.5's first rectangle, 39 × 34 around a 32 × 32 icon); Classicy starts from
the icon image's box. 8.1's desktop icons started their zoom from a box
offset from where the icon was drawn (Infinite Mac lays the disks out for
its screen size; `mac-os-8.1/open-from-desktop/`); Classicy starts from the
icon. 8.1 drew no zoom from an already-open folder's icon, as 7.5 drew
none (the window only came forward).

A window keeps to the work area: below the menu bar's band and, while a
taskbar is mounted (the Windows shell, plan 0020-w98), above the taskbar's
band, the taskbar's own measured height. Its opening size (a percentage
height is a share of the room between the two bands), its opening position
(`"center"` centers within that room, `"bottom"` sits on the taskbar), the
clamp that keeps it on screen (re-applied on every render, so a window
drawn before the taskbar measured itself is moved above it at once), the
zoom's standard state and a grow-box drag (stopped at the taskbar's top)
all leave the band out. The exported `resolveSize(size, menuBarHeight?,
bottomBand?)`, `resolvePosition(pos, size, menuBarHeight?, centering?,
bottomBand?)` and `clampWindowPositionToViewport(position, size,
menuBarHeight?, bottomBand?)` take it as an optional last argument, default
0; with no taskbar the window passes 0, so every other package's numbers
are unchanged. Under a layout with a taskbar each mounted window also
re-clamps on a desktop resize (the shell addendum's B14; WIG Ch.10 "Plug
and Play Support", p.213): a `ResizeObserver` on `#classicyDesktop` (the
viewport's `resize` without one) runs the release clamp over the record's
stored position and size and dispatches `ClassicyWindowMove` only when that
moves the window; a maximized window re-applies its work-area rect instead,
and a window being moved or sized, by the pointer or the keyboard, is left
to its gesture. Without a taskbar nothing is observed.

**Minimize** (`layout.window.collapse: "minimize"`, the Windows shell, plan
0020-w98 §5; WIG Ch.6 "Minimizing Windows" and "Restoring Windows", p.85).
The collapse box, named "Minimize" (`ClassicyWindowTitleBar`'s `labels`),
still writes the store's `collapsed` flag, so a window minimized under one
package is shaded under another, but the window is not shaded: it leaves the
screen and keeps its taskbar button. Its root carries
`classicyWindowMinimized` (base rule `display: none`) and none of
WindowShade's drawing (no `collapsed` state, its size and every part kept,
its whole tree mounted, so its children keep their state); it is not
re-centered or measured while hidden. Only a primary window minimizes: a
`modal` or utility window has no taskbar button to come back from, so it
draws no collapse box, its title's double-click does nothing, the reducer
refuses its `ClassicyWindowCollapse` (collapse-all and a host's dispatch
included), and a stored `collapsed` (from a package that shades) is drawn
expanded and kept. A palette is hidden with its app (it carries
`classicyWindowMinimized` too) while its app has an open primary window and
every one is minimized (WIG Ch.8, p.145); an app with palettes only keeps
them. The box's click does not bubble (a click reaching the window's root or
its `ClassicyApp` would activate, and so restore, the window it just
minimized), and a minimize keeps `zoomed`, so a maximized window comes back
maximized. When the focused window minimizes, focus passes to the next window
down, never a minimized one (`classicyVisibleSuccession`), and so it does when
the app's last shown primary window minimizes while one of its palettes holds
the focus, the palette going with it: the app's own front
primary window that is on screen (Classicy draws the focused app's windows
above the others), else the front such window of any other open app that is
not hidden, Finder and extensions included, by `zOrder`, which is a focus
timestamp across apps; else the desktop (Finder focused with no window, its
menus the bar's). `ClassicyWindowClose` and a modal's `ClassicyWindowDestroy`
pass focus on the same way under the flag, so neither restores a minimized
window nor leaves an app focused with no window. Focusing a minimized window
restores it (`focusWindow` clears `collapsed`), as its taskbar button does
and as activating its app (`focusApp`, its last-accessed window) does.
Option-click minimizes every primary window with a box, and expand-all
restores them. Under every other layout (`"shade"`, the default) the box
shades, its click bubbles, a collapse clears `zoomed` and keeps the focus,
a close promotes the app's highest-`zOrder` open sibling (shaded or not), and
focusing a window never touches `collapsed`.

**Maximize and restore** (`layout.window.zoom: "maximize"`, the Windows
shell, plan 0020-w98 §5; WIG Ch.6 "Maximizing Windows" and "Restoring
Windows", pp.84–85). The zoom box, named "Maximize", and "Restore" while the
window is maximized (`ClassicyWindowTitleBar`'s `labels`), still writes the
store's `zoomed` flag, but the window takes the work area, not the standard
state: its content box is the desktop less the menu bar's band (0 under
window placement) and the taskbar's, and its frame lies just outside it
(`classicyMaximizedWindowRect`, below), as Windows grows a maximized
window's rect by its frame, so the caption meets the screen's top and sides
(the desktop's `overflow: hidden` clips the frame; the taskbar covers its
bottom). `zoomMode` and `idealSize` are ignored: Windows has one maximized
state. The zoom carries the rect the window had (`ClassicyWindowZoom`'s
`restore`, its outer left/top and content size), which the reducer stores on
the record as `restoreRect` and deletes when the window un-zooms, whatever
un-zooms it; it is persisted, so Restore survives a reload. While maximized
the root carries `classicyWindowMaximized` (base rule `max-height: none`, so
the height reserve, `--window-max-height-reserve`, does not stop it short of
the taskbar) beside `expanded`; the window is not clamped on screen (its
frame is off it by design), its caption's drag is refused (dragging a
maximized window does nothing in Windows 95/98), its frame edges and grow
box are not drawn, and it is not re-centered as its content resizes; it
takes the work area again on mount (a reload, a package switch: the record
says zoomed, its geometry may be another package's standard state), when it
comes back from a minimize, when the menu bar's or the taskbar's band changes
and when the desktop resizes (a `ResizeObserver` on `#classicyDesktop`, the
viewport's `resize` without one). Restore returns it to the rect this mount
remembers, else the record's `restoreRect` (read under every package, and
only when both pairs are finite numbers), else the rect the window opened
at. A minimize keeps the zoom (`window.collapse: "minimize"`), so it comes
back maximized (Restore, its taskbar button or the window pop-up menu's
Maximize, which a window minimized while maximized offers, Windows
clearing WS_MAXIMIZE as it minimizes); a window maximized while minimized
stores the work area's size once it is drawn again. Minimize and Maximize
come as a pair under the flag: a primary window with one of the two boxes
draws the other unavailable (`ClassicyWindowTitleBar`'s `zoomDisabled` or
`collapseDisabled`: `disabled`, `aria-disabled`, no handler), as Windows
95/98 draws both whenever a window has either, the one it lacks grayed
(Wine's `NC_DrawCaption`: "In win95 the two buttons are always there"; the
Calculator's grayed Maximize); WIG Ch.6 "Title Bar Buttons" (p.80) would
leave an unsupported button out, and the OS as shipped wins. A window with
neither box draws neither. Only a primary window maximizes: a utility window has no
Maximize button (WIG Ch.8 "Palette Windows", p.164, Figure 8.16: Close
alone), so under the flag it draws no zoom box, the registry publishes
`zoomable: false` and refuses `maximize`, and a zoom stored by another
package is drawn as it is, unmaximized; a modal draws no zoom box under any
layout. Under every other layout (`"standard"`, the default) the zoom box
toggles the standard state, the window is clamped and moves and sizes as
always, no `restore` is sent, and only a record that already holds a
`restoreRect` (a window maximized under Windows 98, then the package
switched) is un-zoomed to it; its root never carries
`classicyWindowMaximized`.

The pure `classicyMaximizedWindowRect({ width, height, top, bottomBand,
chrome })` (`ClassicyWindowMaximize.ts`, exported) returns `{ position, size }`:
`position` is `[−chrome.left, top − chrome.top]` and `size` is `[width,
height − top − bottomBand]` (never below 0), for a desktop `width` × `height`,
the menu bar's band `top`, the taskbar's `bottomBand` and the window's
`chrome`, the padding plus border of each side, which
`classicyWindowChromeEdges(el)` measures off the window's computed style
(`{ left, top, right, bottom }`; `classicyWindowChromeSize` is each axis's
sum).

**The caption's double-click** (`layout.window.titleDoubleClick`). Under
`"collapse"` (the default) it collapses the window while the desktop's
`doubleClickTitleToCollapse` preference is on, as always. Under `"zoom"`
(Windows 95/98 as shipped: Wine's `NC_HandleNCLButtonDblClk` sends
`SC_MAXIMIZE` or `SC_RESTORE` when the window has a Maximize box) it runs the
zoom box's toggle on a window that draws one, whatever the preference says
(it stays stored, and applies again under another package), and does nothing
on a window that cannot zoom (`zoomable={false}`, a palette under maximize)
or on a modal's caption: it never falls back to a collapse.

**Frame-edge sizing** (`layout.window.frameEdges: "resize"`, the Windows
shell, plan 0020-w98 §5; WIG Ch.6 "Sizing Borders", p.83). Under `"move"`
(the default) the four frame edges (`classicyWindowFrameEdge-top|right|bottom|left`,
`--window-padding-size` thick) move the window, as the title bar does.
Under `"resize"` a resizable window drawn at its size (not maximized,
shaded or minimized) has a sizing border instead: its root carries
`classicyWindowSizingBorder`, a press on an edge sizes the window from that
edge, and eight corner arms (`classicyWindowFrameCorner
classicyWindowFrameCorner-<corner>-<arm>`, corners `top-left`, `top-right`,
`bottom-left`, `bottom-right`; arm `h` along the top or bottom edge, `v`
along the side) size both edges of their corner. Windows sizes from the
whole frame and nothing inside it, and a corner reaches `SM_CXSIZE` past the
inside of the frame along both of its edges (Wine's `NC_HandleNCHitTest`), so
under the sizing border the base sheet makes each edge and arm the frame's
width, `--window-frame-inset` (4 px under Windows 98, `SM_CXFRAME`), and each
arm `--window-frame-inset` + `--window-title-bar-height` long (22 px), above
the edges and below the grow box; the edges show the registry's `resizeUd`
and `resizeLr` cursors, the arms `resizeNwse` and `resizeNesw`, each falling
back to `ns-resize`, `ew-resize`, `nwse-resize` and `nesw-resize`. A press
(button 1) activates the window ("the action of sizing the window
implicitly makes it active"), takes the pointer's capture, so the edge
keeps its cursor however far the pointer outruns it, and runs the grow
box's gesture (the store's `resizing`, the inline width and height, the
release, a lost pointer stream ending it where it is): the named edges
follow the pointer's travel (`computeClassicyWindowEdgeResize`, §8) and the
others stay, each moving edge stopping at the menu bar's underside or the
screen's left, at the work area's right and bottom (the viewport's right,
the taskbar's top), at `minimumSize`, and at the room the window's size
caps give it, less its frame, shadow and cap margin: for a right or bottom
edge, which leaves the place where it is, the room right of and below
where the caps count from (its place, or where a move began), to the work
area; for a left or top edge, which moves the place, the room from the
band (the viewport floor). The caps are lifted while it sizes, so the
stored size is the drawn one and the release clamp never moves a window
just sized. A non-resizable window's edges (a fixed border, WIG
Ch.6 "Window Frames", p.76, modals included) neither move nor size it, and
it carries no sizing border; a maximized window draws no edges or arms. Under
every other layout the edges move the window as always and no window
carries `classicyWindowSizingBorder` or draws a corner arm.

**Keyboard Move and Size** (the window registry's `move` and `size`
commands, below, which the Windows 98 shell's window pop-up menu runs; plan
0020-w98 §5; WIG Ch.6 "Moving Windows" and "Sizing Borders", p.83:
"the user can move the window with the keyboard interface by using arrow
keys and pressing the ENTER key"; Windows' `SC_MOVE`/`SC_SIZE` tracking
loop, Wine's `WINPOS_SysCommandSizeMove`, ReactOS's `DefWndDoSizeMove`).
Under every package, each command activates the window and starts a mode
that lasts until ENTER, a button-1 release or a lost pointer stream ends it
where it is, or ESC puts the window back where it started. While it lasts,
capture-phase listeners on the document hold every key press and mouse
button (`ClassicyWindowKeyboardMove.internal.ts`, internal), so menu
shortcuts, dialog keys (a modal's ESC included) and the controls under the
pointer see none of them, and the click that ends a mode presses nothing;
a key's release still reaches the page, as Windows' loop dispatches
`WM_KEYUP`. Only one mode runs on the page at a time. Each arrow moves 8 px
(`CLASSICY_WINDOW_KEYBOARD_STEP`, Wine's step), and the mouse, button held
or not, moves by its travel since its first move (the browser cannot put
the pointer on the caption, as Windows does).
- **Move** (refused for a fixed modal, a maximized window under
  `window.zoom: "maximize"`, a minimized one under `window.collapse:
  "minimize"`, or a palette hidden with its app; a shaded window moves):
  the store's `moving` is set, so the root carries `dragging` and the
  package draws its drag band, as a title-bar drag does. An arrow stops at
  the screen's edges and the menu bar's underside (the arrow back moves at
  once), and the end goes through the release clamp
  (`clampWindowPositionToViewport`).
- **Size** (refused for a window that is not `resizable`, or is maximized,
  shaded, minimized or hidden with its app): the store's `resizing` is set,
  so the root carries `classicyWindowResizing`. The first arrow picks its
  edge (Up the top, Down the bottom, Left the left, Right the right) and
  moves nothing; an arrow across the chosen edge adds its own, making a
  corner (Windows as shipped; Wine's and ReactOS's loops keep the one edge),
  and moves nothing either; every other arrow moves the chosen edges 8 px.
  Before an arrow has, the mouse picks the sizing-border edge or corner it
  crosses (the pointer clamped to the window's rect, as Windows hit-tests
  it: `--window-frame-inset` thick, a corner reaching
  `--window-title-bar-height` past the frame's inside), then sizes it by
  its travel. The edges move through `computeClassicyWindowEdgeResize`
  (§8), stopping where a frame-edge drag stops (the menu bar's underside,
  the screen's left, the work area's right and bottom, `minimumSize`, the
  height `max-height` draws at most). The end stores the size and position
  drawn and, under a layout without `window.zoom: "maximize"`, leaves a
  zoom's standard state as a grow-box resize does; ESC keeps it.

A mode ends where it is before the window carries out any other command,
when it unmounts, and when another path (a host's dispatch) closes,
minimizes or maximizes it, hides it with its app or, sizing, shades it (a
maximized window's rect then wins). Its Window events are the drags'
(`dragStart`, a `change` for each step that moves something, one
`dragEnd`), each detail carrying `input: "keyboard"` and the `dragEnd`'s
`canceled` (true for ESC). Analytics: `track("move")` or `track("resize")`
when it starts.

**The window pop-up (system) menu** (`layout.window.systemMenu: true`, the
Windows shell, plan 0020-w98 §5; WIG Ch.6 "Title Bars", "Title Bar Icons"
and "Title Bar Buttons", pp.76–80; Ch.7 "The Window Pop-up Menu", p.102;
Ch.8, pp.145 and 164; the audit's 6.2, 6.3, 7.10 and 8.7). The menu is the
desktop's one contextual menu, opened with no Help item (a Windows pop-up
menu has none) and taking the keyboard while open (the up and down arrows
walk it, ESC closes it; `useClassicyContextualMenu`, §4.5), and its items
are `classicyWindowSystemMenuItems`'s (below), each running the registry
command of its name, so a box's sounds, analytics, veto and geometry are
the same from the menu:
- **Where it opens.** A right-click anywhere in the window's own title bar,
  its icon and boxes included (Wine's `NC_HandleNCRButtonDown`: the window
  menu on the caption and the system button alike, the OS as shipped over
  p.78's icon menu, since a Classicy window's icon stands for no object),
  at the pointer (1 px below and right of it, as every right-click menu);
  a right-click in the body resolves the window's or its app's
  `contextMenu` as always. A press (button 1) on the title bar's icon,
  which then arms no move, and ALT+SPACE drop it from the caption's
  bottom-left corner exactly, where Wine's `NC_GetSysPopupPos` puts the
  system menu (the system button's square at the caption's left: the
  plan's "the icon's bottom-left" is 2 px in and 1 px up from it), the
  latter with its first item focused; a held press chooses the item it is
  released over, as Windows tracks a menu with the button down, and a press
  while any contextual menu is open (this one included) only closes it, as
  Windows' menu loop eats that click. A window button's right-click on the
  taskbar opens it at the pointer (the registry's `systemMenu` with `at`).
  The window is activated first, unless it is off the screen (minimized,
  or a palette hidden with its app), whose menu opens without restoring it.
- **Items.** A primary window: Restore, Move, Size, Minimize, Maximize, a
  separator, Close; a modal: Move, a separator, Close; a palette
  (`windowType="utility"`): Move, Size, a separator, Close. Enabled as
  Windows enables them (Wine's `MENU_InitSysMenuPopup`): Restore while the
  window is collapsed (minimized, or shaded under a layout that shades) or
  zoomed (maximized under `window.zoom: "maximize"`); Move for a window
  that moves (not a fixed modal), not zoomed and on the screen (a shaded
  window still moves by its title bar; Windows grays Move only while
  maximized, and a minimized window here has nothing on the screen to
  move); Size for a resizable window neither collapsed nor zoomed; Minimize
  with a collapse box and not collapsed; Maximize with a zoom box and not
  zoomed on the screen (a window minimized while maximized offers it beside
  Restore: Windows clears WS_MAXIMIZE as it minimizes, and either brings it
  back maximized); Close when the Close box would close the window (`closable`, or,
  under `dialog.caption: "titled"`, a modal's `onCaptionClose`). Close is the default item (`isDefault`, the
  `default` state, which Windows 98 draws bold; Wine's `SetMenuDefaultItem(…,
  SC_CLOSE)`) and shows ALT+F4 (`"⌥F4"`, drawn in the menu's glyph
  spelling). Item ids are `${appId}_${windowId}_system_<command>`. Each
  carries user.exe's access key (`CLASSICY_WINDOW_SYSTEM_MENU_ACCESS_KEYS`:
  **R**estore, **M**ove, **S**ize, Mi**n**imize, Ma**x**imize, **C**lose;
  audit 4.12, shell addendum B7), typed in the open menu under
  `layout.menu.accessKeys` and `menu.keys: "windows"`. Move and
  Size start the keyboard modes (above).
- **The icon's double-click** closes the window through the Close box's
  path, its `onBeforeClose` veto included, and nothing when it cannot close
  (Wine's `NC_HandleNCLButtonDblClk`: SC_CLOSE for HTSYSMENU, unless Close is
  grayed); the press that ends its first click opens no menu, the
  double-click hides the one the first opened, and it never reaches the
  caption's own double-click.
- **ALT+SPACE and ALT+F4** (WIG App. B, Table B.2, p.358): `ClassicyDesktop`
  binds them on the document only under the flag
  (`useClassicyWindowShellKeys`, internal), for the focused window (the
  focused app's focused, open window, a modal included). ALT+SPACE runs the
  window's `systemMenu` command with no point and prevents the key's
  default when the menu opens, in a text field too (macOS gives Option+Space
  as a non-breaking space; this differs on purpose from the shortcut
  dispatcher, which leaves Option-only chords to a text field); a held
  key's repeats open nothing more. ALT+F4 runs its `close` command, so a
  window that cannot close stays open (Windows ignores ALT+F4 when Close is
  unavailable) and a veto holds, closes any open contextual menu with it,
  and prevents the key's default whenever a window is focused; with none it
  does nothing. Both skip an event already `defaultPrevented` (a menu
  shortcut, a keyboard mode). Windows takes both keys before a page on a
  Windows host (ALT+F4 closes the browser), so they reach Classicy where
  the browser lets them through: macOS delivers them as Option chords.
- **ALT+F6 and ALT+SHIFT+F6** (WIG App. B, Table B.2, p.358, "Switch to the
  next window (modeless-compatible)"; shell addendum B20): under a layout
  with `taskbar` (Windows 98), not keyed on this flag, the same hook
  (`useClassicyWindowShellKeys(systemMenu, { switchWindows })`) activates
  the focused app's next or previous window through its `activate` command:
  of its open, unminimized, non-modal windows, palettes included, in
  ascending `zOrder` (then id), the one after (or before) the focused one,
  wrapping (`classicyWindowShellSwitchTarget`); nothing while a modal is
  focused or with no other window. The key's default is prevented whenever
  an app is focused. Without a taskbar it is not bound.
- Analytics: each opening tracks `contextMenu` with `show: true` (a title
  bar right-click once, as before); no pageview, since the menu is no
  window. Under every other layout a title bar right-click resolves as
  anywhere in the window, the icon is inert (`ClassicyWindowTitleBar` gets
  no icon handler, and its press is the title bar's, a drag), the
  `systemMenu` command reports `false`, and no key is bound.

The pure `classicyWindowSystemMenuItems(state, handlers)`
(`ClassicyWindowSystemMenu.ts`, exported) builds that menu: `state` is
`{ appId, windowId, kind: "document" | "modal" | "utility", minimized,
maximized, offScreen, movable, resizable, minimizable, maximizable,
closable }` (`ClassicyWindowSystemMenuState`; `minimized` is collapsed,
`offScreen` not drawn), `handlers` one function per command
(`ClassicyWindowSystemMenuHandlers`: `restore`, `move`, `size`, `minimize`,
`maximize`, `close`), and it returns the `ClassicyMenuItem[]` above, with
`CLASSICY_WINDOW_SYSTEM_MENU_TITLES` as titles and
`CLASSICY_WINDOW_SYSTEM_MENU_CLOSE_SHORTCUT` (`"⌥F4"`) on Close;
`classicyWindowSystemMenuItemId(appId, windowId, command)` and
`classicyWindowSystemMenuItemIdPrefix(appId, windowId)` spell the ids.

Each mounted window, modals included, also registers in the core's window
registry (`ClassicyWindowRegistry.internal.ts`, internal: not exported), for
a surface that lists windows or acts on one, such as the Windows 98 shell's
taskbar (plan 0020-w98). Its entry holds what the store record does not:
`appId`, `windowId`, `title` (the caption's: under `dialog.caption:
"titled"` an untitled modal's is its app's display name), the resolved
`icon`, `modal`, `windowType`, `closable` (whether its Close closes it:
`closable`, or, under `dialog.caption: "titled"`, a modal's
`onCaptionClose`), `zoomable` (whether it draws a zoom box: `false` for a modal or
utility window under `window.zoom: "maximize"`), `collapsable` (whether it draws a collapse box:
`false` for a modal or utility window under `window.collapse: "minimize"`),
`resizable` and `movable` (`false` for a fixed modal), and `run(command)`, which carries a command out through the
path the window's own box or click takes, so its sounds, analytics, the
`onBeforeClose` veto and the zoom geometry are unchanged: `activate` focuses
it; `minimize` collapses it (`false` without a collapse box, which a modal
or utility window lacks under `window.collapse: "minimize"`, or when already
collapsed); `restore` expands a collapsed window (a minimized one comes back
as it was, maximized included), else un-zooms a zoomed one, then focuses it
(`false` when it is neither; a modal's or palette's ignored collapse under
minimize, or its ignored zoom under maximize, is neither); `maximize` zooms
it (maximizes it under `window.zoom: "maximize"`), then
focuses it (`false` without a zoom box, on a modal, or when already zoomed,
except that a window minimized while maximized, under `window.collapse:
"minimize"`, comes back maximized, as Windows' SC_MAXIMIZE shows it);
`close` runs the close box's path, veto included, or, for a non-closable
modal under `dialog.caption: "titled"`, its `onCaptionClose` (`false` when
it has neither); `move` and `size` start the keyboard Move and Size modes
(above; `false` where a mode is refused, while one is already in effect on
the page, or during a pointer drag of the window), and any other command
ends the window's mode where it is first. `systemMenu` opens the window
pop-up menu (below), at `at` when given (a taskbar button's right-click),
else dropped from the caption with its first item selected, as ALT+SPACE
opens it; it reports `false` under a layout without `window.systemMenu`, and
for a window off the screen (minimized, or a palette hidden with its app)
given no point. `place` (`{ type: "place", position, size?, maximized? }`,
plan 0020-w98 E1: the taskbar's Cascade Windows, Tile Windows and their
Undo, Windows' `CascadeWindows`, `TileWindows` and `SetWindowPlacement`)
moves the window to `position` (its outer top-left, the record's
`position`, rounded) and, when it is resizable, gives its content `size`
(never below `minimumSize`, nor larger than its size caps let CSS draw it
at the new place, so the stored size is the drawn one), with no activation and no sound; a maximized
window is restored first, its zoom cleared and the rect it remembered
dropped (the zoom event carries `cause: "resize"`), and with `maximized:
true` a window that can maximize takes the work area afterwards, the rect
given being the one its Restore returns to (stored as `restoreRect`); it
reports `false` for a window not drawn (minimized, shaded, its app hidden,
or a palette hidden with its app), a fixed modal, and one in a keyboard
mode or a pointer drag. The entry's `geometry()` reads, when asked, where a
drawn window is: `rect` (the record's `position` and the content size it is
drawn at), `restoreRect` (while maximized, the rect its Restore returns it
to: this mount's, else `restoreRect`, else the rect it opened at; otherwise
`rect`), `maximized`, `chrome` (each axis's frame padding and border,
summed) and `minimumSize`; `undefined` while it is not drawn. Every command reports `false` while the window is closed. The entry is updated in place when a
published value changes (the window keeps its place in the list) and removed
on unmount; a StrictMode phantom cleanup's stale token removes nothing.
Registering adds no DOM, no attribute and no store field, under every
package.

**`ClassicyWindowFrame`** — presentational chrome only (no store coupling;
usable pre-boot): `title?`, `children` *, `className?`, `width?`. It draws the
window's own title bar (`ClassicyWindowTitleBar`, always focused, with no
control boxes or icon) over its body, inset by the window's frame ring and
ruled off from the body; the `classicyWindowFrameTitleBar` and
`classicyWindowFrameTitleText` classes are gone (see "Migrating to Appearance
Packages", §5).

**`ClassicyWindowTitleBar`** — the title bar both chromes draw, so an
Appearance Package skins one title bar. Presentational: it reads no store and
dispatches nothing; `ClassicyWindow` passes its own handlers in. It merges
`className` and `style` onto its root (`.classicyWindowTitleBar`).

| Prop | Type | Notes |
|---|---|---|
| `title` * | `string` | `""` draws one title-less center band (`classicyWindowTitleCenter`) |
| `icon` / `hideIcon` | `string` / `boolean` | the proxy icon before the title (document variant) |
| `variant` | `"document" \| "utility"` | default `"document"` (side bands around the title); `"utility"` draws the windoid's center band and no title text, unless `utilityTitle` |
| `modal` | `boolean` | adds `classicyWindowTitleBarModal`; never a zoom box |
| `onClose` / `onZoom` | `() => void` | each draws its box (a `data-classicy-control` wrapper) and is called, with no arguments, by a click, Enter or Space |
| `onZoomKeys` | `(keys: ClassicyZoomBoxKeys) => void` | draws the zoom box like `onZoom` and is called instead of it, with `{ option, shift }` held at the click, Enter or Space |
| `zoomMode` | `"full" \| "horizontal" \| "vertical"` | default `"full"`: which way the zoom box zooms its window, for a package to draw. `"horizontal"` and `"vertical"` write `data-classicy-zoom-mode` with that value on the box's wrapper; `"full"` writes no attribute. It changes only what is drawn: `onZoom` does the zooming. `ClassicyWindow` passes its own `zoomMode`, and `"full"` under `layout.window.zoom: "maximize"` |
| `utilityTitle` | `boolean` | the `"utility"` variant draws `title` between its two bands (no proxy icon), the bar marked `classicyWindowTitleBarUtilityTitle` |
| `closeDisabled` | `boolean` | draws the close box unavailable, `onClose` given or not: the `disabled` state, `aria-disabled="true"`, `tabIndex` -1 and no handler (its click, Enter and Space do nothing). `ClassicyWindow` passes it under `layout.dialog.caption: "titled"` for a modal that cannot close (no `closable`, no `onCaptionClose`), as Windows grays an unavailable Close; Windows 98 draws it embossed and unpressable, and Platinum and System 7, which never get it, would draw it as their close box. Without it the box renders as before |
| `zoomDisabled` / `collapseDisabled` | `boolean` | draws the zoom (not on a modal bar) or collapse box unavailable, its handler given or not, as `closeDisabled` draws the close box. `ClassicyWindow` passes one under `layout.window.zoom: "maximize"` for a primary window that has the other box alone, Windows 95/98's Minimize and Maximize pair (Wine's `NC_DrawCaption`); Windows 98 draws it embossed and unpressable. Without them the boxes render as before |
| `onCollapse` | `(e: MouseEvent<HTMLDivElement>) => void` | draws the collapse box; called by its click |
| `onCollapseKey` | `() => void` | Enter or Space on the collapse box; without it those keys click the box |
| `onHelp` | `() => void` | draws the help box, Windows' "?" caption button (a dialog's What's This? button, WIG Ch.8 "Appearance and Behavior", p.145; Ch.12 "Context-Sensitive Help", p.273): `.classicyWindowHelpBox` in a `data-classicy-control="help"` wrapper, last in the DOM (a package places it with `order`; Windows 98 just left of Close), named `"Help"` (`labels.help`), called with no arguments by its click, Enter or Space, named in a tooltip under `buttonTooltips`. Its wrapper also carries `data-classicy-whats-this` (`CLASSICY_WHATS_THIS_COMMAND_ATTRIBUTE`), so a press on it passes through the What's This? mode and its second click ends it. `ClassicyWindow` passes it under `balloonHelp.contextHelp` "whatsThis" (Windows 98) for a `modal` that is not an alert (no `ClassicyWindowAlertTypeContext`: a message box has no "?" button) while its content holds a described control (`classicyHasHelpAnchorWithin`, checked after each commit), starting the mode over the window (`startClassicyWhatsThis`), and likewise for a modeless window given its `contextHelp` prop (a property sheet); every other window and layout gets none. Without it no box is drawn |
| `onTitleMouseDown` / `onTitleDoubleClick` | handlers | on the title area, the drag handle |
| `onIconMouseDown` / `onIconDoubleClick` | `(e: MouseEvent<HTMLDivElement>) => void` | on the proxy icon (`.classicyWindowIcon`), before the title area hears the event (a double-click handler calls `e.stopPropagation()` to keep it from `onTitleDoubleClick`). Without them the icon is inert, and its element carries its class alone. `ClassicyWindow` passes them under `layout.window.systemMenu`: the press opens the window pop-up menu, the double-click closes the window (WIG Ch.6 "Title Bar Icons", p.78) |
| `labels` | `{ close?, zoom?, collapse?, help? }` (`ClassicyWindowTitleBarLabels`) | the boxes' accessible names, each defaulting to `"Close"`, `"Zoom"`, `"Collapse"`, `"Help"`; `ClassicyWindow` names the collapse box `"Minimize"` under `layout.window.collapse: "minimize"`, and the zoom box `"Maximize"`, `"Restore"` while maximized, under `layout.window.zoom: "maximize"` (WIG Ch.6 "Title Bar Buttons", p.80; "Maximizing Windows", p.84) |
| `utilityTitle` | `boolean` | a `"utility"` bar draws its title too: `.classicyWindowTitleText` (no icon, no side bands) before the `.classicyWindowTitleCenter` band. `ClassicyWindow` passes it under `layout.window.utilityTitle: true` (Windows 98: a tool window's small caption carries its title). Without it, or with an empty `title`, a utility bar renders as before; a document bar ignores it |
| `buttonTooltips` | `boolean` | each box names itself (its label) in a tooltip once the pointer has rested on it 500 ms (Windows' automatic delay, Wine's `TTDT_AUTOMATIC`), whatever Balloon Help says (`useClassicyBalloonHelp`'s `force`), below the box, `aria-describedby` pointing at it while shown; a press on the box hides it until the pointer comes back. `ClassicyWindow` passes it under `layout.window.captionTooltips: true`. Without it no box runs the balloon hook, and the boxes render as before |
| `className` / `style` | passthrough | onto the root |

The structure is two SCSS mixins in `Window/ClassicyWindowTitleBar.scss`
(`classicy-window-title-bar`, `classicy-window-title-bar-active`) that
`ClassicyWindow.scss` and `ClassicyWindowFrame.scss` include under their own
roots, so the title bar's selectors are `.classicyWindow .classicyWindowTitleBar …`
or `.classicyWindowFrame .classicyWindowTitleBar …`. Rendered on its own,
outside a `ClassicyWindow` or `ClassicyWindowFrame`, the title bar is
unstyled. Platinum draws the stripes with `platinum-title-bar-stripes` and
places the bands with `platinum-title-bar-bands` (§4.1, "Platinum's window
chrome"; §5, "System art"). The control boxes are `role="button"` elements named
`"Close"`, `"Zoom"` and `"Collapse"` (`aria-label`), unless `labels` names
them otherwise.
