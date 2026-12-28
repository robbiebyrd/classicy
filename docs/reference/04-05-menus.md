[Reference index](../AGENT-REFERENCE.md) · §4.5

### 4.5 Menus

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyMenu` | `name` *, `menuItems` *, `open?` (whether the list is shown; a submenu's item passes it; omitted, shown on mount: a root menu), `orientation?` (`"horizontal" \| "vertical"`, a root menu's: its items are a menu bar's titles or a menu's items, to the keyboard and the pointer; default `"vertical"` under a `startActive` provider, else `"horizontal"`; a submenu is always vertical), `onOpenItemChange?(itemId \| null)` (the id of the item whose menu opens, `null` when it closes; the menu bar draws an open title's own icon with it), `menuBar?` (the list is a menu bar, its items titles, as both menu bars pass: a dimmed title still pulls down its menu to show its dimmed items, HIGOS7 1995 p. 54; a dimmed item of any other list ignores clicks) | renders a menu list; a root menu takes press-drag-release, and the keyboard as the package's `layout.menu.keys` says (Return alone under Platinum and System 7, Windows' keys under Windows 98), for its whole tree ("Menu keyboard and press tracking" below); items support submenus via `menuChildren`. (4.0 removed the ignored `isSubmenu` prop.) A shown list taller than the screen below it is capped so that its border box, padding and border included, ends 4 px above the screen's bottom (the bottom of its bounds: what shows of its desktop, "Where menus open" below; the pop-up menus' `POPUP_MENU_VIEWPORT_MARGIN`, unless a host that sits its menu flush on that edge provides another through the internal `ClassicyMenuScrollMarginContext`, which its submenus read too: only `ClassicyBevelButtonPopup`'s `menuScrollMargin` does, and only the Windows shell passes it) (the cap is a `max-height`, so the list's padding and border, read from its computed style, come off the room; placed on every render, so it follows a host that moves the menu after it mounts, such as a contextual menu flipping up or a bevel button's pop-up; its full height is read from its last laid-out row while uncapped) and scrolls as Mac OS menus do (HIG7 p.78): `classicyMenuListScrolls` (its rows, dividers and balloon anchors keep their height, `flex-shrink: 0`, and a row is as tall as its content unless its package sizes it), no scroll bar, the pop-up menu's indicators (`menu-scroll-up`/`-down`) over its first and last rows, a row per repeat while the pointer rests on one. The cap keeps at least 64 px of rows; a cap that holds all of the rows is no cap. An item's submenu in such a list opens fixed beside the item (the scrolling list would clip it), and a scroll closes it. The list clips its own frame-shadow pseudo-elements, so while capped `ClassicyMenu` renders an `aria-hidden` sibling over the list's box, `.classicyMenuScrollShadow`, absolute in their wrapper (the list's containing block) at the list's offset from the wrapper's padding box, fractions kept, so it moves with the list; on it each package draws its frame's shadow as it draws the frame's own (Platinum's `platinum-menu-frame-shadow` mixin, gap included; System 7's two strips), its transparent border the frame's so its padding edge is the list's, and Platinum lays its inner bevel there too (`platinum-menu-frame-bevel()`, the frame's layers less its face), over the rows, which scroll over the list's padding. That is the bevel-on-sibling contract: a package whose frame has a bevel draws it on `.classicyMenuScrollShadow` (the only surface over the rows), not on the list, so a row scrolled over the list's padding never shows through it. New items with the same number of rows keep the cap and the scroll position; another number measures a capped list again and restores its scroll position, which is forgotten once the list fits. A submenu's wrapper is nudged onto the pixel grid (under half a pixel across): a `position: relative` wrapper by `left`, any other (absolute, or fixed beside its item) by equal and opposite margins, each added in a `calc()` to the value the wrapper carries (a host's `style`, a fixed wrapper's place), which the nudge never replaces; its natural place is read with each nudge put back to that value, and a menu nudges its own wrapper and then its open descendants' in tree order, so a parent moves before its submenu; the contextual menu, a bevel button's pop-up and a pop-up menu's list are placed on whole pixels, and a pop-up's placement measures its room from the rounded edge it is placed by (an aligned pop-up slid back above the screen's bottom margin rounds its top down, so a fractional height never carries it into the margin) |
| `ClassicyMenuProvider` | `children` *, `onClose?`, `startActive?`, `idleTimeoutMs?` (default: the active package's `layout.menuBar.idleTimeoutMs`, else `15000`) | menu interaction state; an open menu closes after `idleTimeoutMs` of inactivity (`0` disables the timeout). `startActive` makes its root `ClassicyMenu` a pop-up (vertical) menu to the keyboard and the pointer; without it the root is a menu bar |
| `useClassicyMenuIdleTimeout()` | → `number` | the idle time-out a provider given no `idleTimeoutMs` uses: the active package's `layout.menuBar.idleTimeoutMs` (Windows 98: `0`, never), else `CLASSICY_MENU_DEFAULT_IDLE_TIMEOUT_MS` (15000, HIGOS8 p.92); re-renders on a package switch. The screen and window menu bars need no prop: their providers read it |
| `ClassicyContextualMenuTarget` | `menuItems` *, `children` | attach a right-click menu to any element. Under the package's `layout.keyboard.contextMenuKey` (Windows 98) Shift+F10 and the Application key open it too, from a focused element inside it ("Menu keyboard and press tracking" below) |
| `ClassicyContextualMenu` | `name` *, `position` *, `menuItems` *, `onClose?`, `flipLeftTo?`, `focusFirstItem?`, `keyboard?`, `anchor?` | low-level; usually not used directly. Placed as below ("Where menus open"), inside what shows of its desktop: at `position` where it fits, else flipped left with its right side at `flipLeftTo` (default `position[0]`, the point; a menu bar extension passes its item's right side) and up when it would pass the bottom, then pinned. Opened from below the bounds' bottom (a point in the Windows shell's taskbar band, where the bounds end: the taskbar's, the clock's, a tray icon's and a window button's menus), it is pinned flush on the band's top edge and its scroll cap keeps no margin there (`ClassicyMenuScrollMarginContext` 0, as the band's own pop-ups' `menuScrollMargin`), so a menu that fits is drawn whole; a point inside the bounds, every point on a desktop with no taskbar, keeps the pop-up menus' 4 px, as before (plan 0020-w98 E1). `focusFirstItem` focuses its first item once placed and gives the focus back, on unmount, to the element that had it; `keyboard` makes it take the keyboard while open (a capture-phase document listener: the up and down arrows walk its items, dimmed ones included, wrapping, from the focused one or, with none, Down from the first and Up from the last; ESC calls `onClose`; neither reaches anything else; every other key passes, so ENTER chooses the focused item) and drops its idle timeout. Both default to `false`. `anchor` (an `Element`) is the element it was opened from: a press on it is not a press outside the menu, so it is left to its owner (a menu opened by a press needs it, since its outside-press listener is in place before that press reaches the document) `onClose` runs on a selection, a click outside, Escape (a level at a time: an open submenu first) or the idle time-out |
| `useClassicyContextualMenu()` | → `{ showContextMenu(items, [x, y], options?), hideContextMenu() }` | imperative API. `options` (`ClassicyContextualMenuOptions`, every key optional; none opens the menu as always): `helpItem` (default: the package's `layout.contextMenu.helpItem`, else `true`; `false` leaves the leading Help item out), `placement` (default: the package's `layout.contextMenu.placement`, else `"click"`: 1 px below and right of the point; `"corner"`: the menu's top-left at the point), `focusFirstItem`, `keyboard`, `anchor` (`ClassicyContextualMenu`'s, above). The Windows shell's window pop-up menu opens with `helpItem: false` and `keyboard: true`, from the title bar's icon with it as the `anchor`. Under a package whose layout says `contextMenu.openOn: "release"` (§8, "Layout declarations"; Windows 98) a `showContextMenu` made while button 2 (or, as a macOS host raises `contextmenu` for it, a Control-press of button 1) is down is held, and the menu opens at that button's `mouseup`, heard on the document in the capture phase; a newer call replaces the held one, and a lost pointer stream or `hideContextMenu` drops it. A Windows host raises `contextmenu` at the release, so the menu opens at once there; under other packages it opens at the call, at the press on macOS and Linux hosts (Mac OS 8's Control-press) |
| `ClassicyDesktopMenuBar` | `className?`, `style?`, `placement? ("screen"\|"window")` | rendered by `ClassicyDesktop`; reads its menus from the store. It draws one Help menu (`help-menu`, the last standard menu) in every package: the system's items (About Balloon Help…, Show/Hide Balloons ⌥H), then, each after a divider, the focused app's registered items (`useClassicyHelpMenu`) and the items of the focused window's own top-level Help menus, which are merged in and not drawn as a second "Help" title (a top-level item with `menuChildren` whose `part` is `"help"`, whose id ends with `_help` or whose title is `"Help"`); the app's About is hoisted into the Apple menu first, and an app item whose `event` is `"ClassicyDesktopSetBalloonHelp"` is dropped, since the system Help has the toggle (HIGOS8 Ch.4 "Help menus", pp.91–92, Figure 4-2; HIG7 "The Help Menu", p.125). Chords keep their scopes: the app scope claims the raw `appMenu`'s, Help's included, and the system scope the Apple menu's, the system Help items' and the registered items'. `placement` defaults to the active package's `layout.menuBar.placement`; `"window"` renders nothing (the bar still runs the keyboard-equivalent dispatcher). The prop affects only this bar: windows draw a `ClassicyWindowMenuBar` when the package layout says `window`, whatever the prop says. So `placement="window"` under Platinum leaves no menus on screen (keyboard equivalents still fire), and `placement="screen"` under a window-placement package draws the screen bar and every window's bar (§8, "Layout declarations") |
| `ClassicyWindowMenuBar` | `appId` *, `windowId` *, `menuItems` *, `className?`, `style?` | a window's own menu bar, rendered by `ClassicyWindow` under its title bar when the package layout's placement is `"window"`; usually not used directly. Under a taskbar (`layout.taskbar`) it ends with a Help menu (`` `${appId}_${windowId}_help-menu` ``, `data-classicy-part="help"`; §8, "Window menu bars"). There the Help menu's system part is `classicyWindowSystemHelpItems`: the screen bar's items without the Show/Hide Balloons toggle (no ⌥H: Windows 98's ToolTips always show, WIG Ch.12 p.276; Start ▸ Settings keeps it), Help Topics (`help-topics`, H) in place of About Balloon Help… under `help.topicWindow` "winhelp", What's This? (`help-whats-this`, W, ⇧F1 drawn) after it under `balloonHelp.contextHelp` "whatsThis", starting the mode over the bar's window; without the keys About Balloon Help… alone; About <display name> last, access key A. The menus before it are `withClassicyWindowsFileMenu`'s: no Special menu (an `appMenu` menu whose id ends `_special` or titled "Special"; its items live in the Start menu and on the Trash's menu), and the File menu (id ending `_file` or titled "File") ending with a divider and Exit, its Quit item (id ending `_quit` or titled "Quit") retitled (access key X) and moved there, or, with no Quit, with Close, its Close Window item (titled so, or id ending `_closew`) retitled (C); a Quit elsewhere reads Exit in place (`withClassicyExitItem`). Root carries `data-classicy-part="window-menu-bar"`; the window root carries `classicyWindowWithMenuBar` while it draws one |
| `useClassicyMenuCloseOnOutsideMouseDown(ref)` | `ref` * (`RefObject<HTMLElement \| null>`) | call inside a `ClassicyMenuProvider`: while its menu bar is active (a title was clicked open), a mouse-down outside `ref`'s element closes the provider's menus. Both menu bars use it; a null ref closes nothing |
| `ClassicyMenuBarExtension` | `id` *, `order?`, `icon?`, `title?`, `menuItems?`, `onClick?` | add a right-side menu bar item (like the clock). Its menu hangs from the item's left side, or, where that would pass the desktop's right edge, with its right side under the item's right side, as a title's pull-down does ("Where menus open"). It portals into `#classicyDesktopMenuExtensions`: the screen bar's region, or, under a package whose layout declares `taskbar`, the taskbar's status area's (`classicyTaskbarTrayExtensions`, beside the notification icons), where its menu, kept to the menu bounds that end at the taskbar's band, is pinned upward above the taskbar and takes the keyboard (the arrows walk it, ESC closes it, no idle close), and the item is a status indicator (WIG Ch.10 "Status Notification", pp.212–213): its `title` is a tooltip after 500 ms whatever Balloon Help says, put away by a press, button 2 opens its menu at the pointer as a pop-up menu (no Help item; nothing without a menu), and a pointer press takes no focus; there it is an icon alone (WIG Ch.10 p.211, a graphic; shell addendum B16): its `icon` at 16 px, or, without one, the active package's generic application icon (`ClassicyIcons.system.files.application`, drawn as the package's image for that key: Windows 98's shell32 #3), its `title` the button's name and tooltip, and its `children` (which may hold text) not drawn; under the screen bar its button carries its class and `aria-label` alone and draws its `children` (else its `icon`), as before; it renders nothing where neither is drawn (window placement with no taskbar), and looks the region up again whenever the layout's placement or its taskbar's presence changes |

**Menu keyboard and press tracking** (WIG Ch.7, pp.97-98, 101, 104-106,
109; HIGOS8 "Sticky Menus", p.92; the Windows 98 audit's 7.1, 7.5 to 7.9
and 7.12). A root `ClassicyMenu` (one rendered with no `open`) owns a
register of its lists and items (`ClassicyMenuTree.internal.ts`) and
handles, for its whole tree, keys that reach it and presses on it. The
press tracking, the submenu time-outs and the idle time-out are every
package's (the last two only as the package's layout declares them);
everything the keyboard does is Windows' and only under the package's
`layout.menu.keys` `"windows"` (Windows 98), its access keys also only
under `layout.menu.accessKeys` and the context-menu keys only under
`layout.keyboard.contextMenuKey` (§8, "Layout declarations"). Mac OS 8's
and System 7's menus had no keyboard navigation, access keys or menu key
(HIGOS8 "Sticky Menus" (p.92), "Contextual Menus" (pp.93-95)), so under
Platinum and System 7, which declare none of the three, a menu takes
Return alone, choosing the focused item as a click does, as it always has;
a pop-up bevel button's menu keeps its own Up/Down walk and Escape
(`ClassicyBevelButtonPopup`), the root list never carries `focused`,
nothing is drawn for an `accessKey`, and Alt, F10, Shift+F10 and the
Application key are left to the browser. Under `"windows"`:

- Roving focus: every item is a `tabIndex={-1}` `<li>`; the keyboard moves
  focus between them (`:focus-visible` is the package's drawing: Windows 98
  draws its Hilight band). A root's items are a menu
  bar's titles (`orientation` `"horizontal"`, the default under a provider
  without `startActive`) or a menu's items (`"vertical"`, the default under
  a `startActive` one: contextual menus, pop-up bevel buttons' menus).
- Up and Down move through a list, wrapping and passing over dividers and,
  unless the package's `layout.menu.disabledItems` is `"browse"` (Windows
  98), dimmed items; on a closed title either opens its menu on the first
  item (Windows selects the first: Wine's `MENU_ShowSubPopup`); on a title
  whose menu is open (opened by a click, focus left on the title) Down
  enters it at its first item, Up at its last. Right opens a submenu on its
  first item, or, on a title or on a leaf of a bar's menu, moves to the next
  title (wrapping), opening its menu on the first item when a menu was open
  on the bar; Left closes a submenu back to its item, or moves to the
  previous title the same way. Home and End go to a list's ends; Return and
  Space do what a click does (a closed submenu opens on its first item; an
  open one closes every menu, as a second click does; a leaf is chosen);
  a letter or digit that is an item's access key acts on it (below);
  any other printable character jumps to the next item, wrapping, whose
  title (else image alt text) starts with it, case-insensitively. Moving off
  an item with an open submenu closes that submenu. Keys with Control or
  Command, and Alt with anything but an access key, are left to their
  owners (the keyboard-equivalent dispatcher).
- Access keys (only under the package's `layout.menu.accessKeys`:
  `ClassicyMenuItem.accessKey` under `"explicit"`, and the automatic pick
  too under `"auto"`, Windows 98; resolved per list, an explicit key
  reserved first, `ClassicyAccessKeys.internal.tsx`):
  typed in a list, Alt held or not (a Windows user keeps Alt down through
  Alt+F, X), the one item holding the key is chosen as Return chooses it (a
  submenu or a title's menu opens on its first item, a leaf runs; a dimmed
  one is only tracked, and only where the package browses dimmed items);
  items sharing it are moved between, from the current one, wrapping, none
  chosen (WIG Ch.4 "Access Keys", p.27). With the bar keyboard-active (a
  title focused, after F10 or Alt alone), a title's key opens its menu.
  Outside the menus, Alt and a title's key (`useClassicyMenuBarAccessKeys`,
  a window `keydown`) opens that title's menu on its first item, and Alt
  pressed and released alone, nothing else pressed between, brings focus to
  the bar's first title and back (closing an open menu), as F10 does (WIG
  Appendix B, Table B.2: "ALT Activate or inactivate menu bar mode"), both
  only on a bar whose titles have access keys and, for a window's bar,
  while its window is active. Alt and a title's key wins over a menu
  item's Option (⌥) keyboard equivalent of the same chord (the remaining
  chapters' audit's 4.14; WIG Ch.4 "Shortcut Keys" (p.27): "avoid ALT+key
  combinations, because they conflict with access keys"): the bar's
  listener runs in the capture phase on `window`, ahead of the
  menu-shortcut dispatcher's `document` listener, and `preventDefault`s
  the key it takes, so the dispatcher, which skips a prevented event, runs
  no ⌥ item for it; a ⌥ chord no title holds still runs its item (⌥W
  Close Window stays bound: Windows' own Ctrl+F4 is the browser's). Left
  alone when focus is in a modal window (`.classicyWindowModal`) the bar
  is not in, in a menu (a bar's title or an open menu: it takes its own
  keys), while a menu on Windows' keyboard is shown (it takes the keys
  typed, `isClassicyMenuShown`), and, on a Mac, Alt and a key in a text
  entry (where Option types a character). A bar without access keys, so
  every bar under Platinum and System 7, leaves Alt to the browser and
  every ⌥ chord to the dispatcher.
- Escape closes one level: a submenu back to its item; a bar's menu back
  to its title, which keeps focus ("leaves its menu title highlighted"); a
  title with nothing open deactivates the bar, focus going back where it
  was before the keyboard (or a title's press) brought it into the menus; a
  pop-up menu closes (its provider's `onClose`), focus going back the same
  way. F10 (no modifier) brings focus to a menu bar's first title, and back
  again: the screen bar, or a window's own bar while its window is active
  (`ClassicyWindowActiveContext`). Alt alone does the same on a bar whose
  titles have access keys (above); elsewhere it is not claimed (browsers
  keep it: Firefox shows its own menu bar). Escape closing an open
  contextual menu is this level's too: under any other layout a contextual
  menu closes as a Mac OS sticky menu does, on a click outside, a choice
  or the idle time-out.
- A root whose menu is shown while focus is outside it (a contextual menu
  opened by the pointer leaves focus on what was clicked; a pop-up bevel
  button's opened by a click, on the button) takes Escape (one level), Up
  and Down (into the deepest shown list, at its first or last item) and an
  access key of the deepest shown list (a key no item holds passes on, so
  typing continues where no item has keys) from the document, in the
  capture phase, before the focused element or a dialog around it sees
  them.
- Focus is given back where it was when the menus close (a selection, a
  close) only after the keyboard has moved it in the menus, so a menu used
  with the pointer alone leaves focus as it always did; a pop-up menu
  unmounting with the keyboard's focus in it gives focus back before its
  items leave the document.
- One item is tracked at a time: while the keyboard last moved the
  tracking, the root list carries the `focused` state (§4.0.1) until the
  pointer moves (a `mousemove` with travel; the browser's re-dispatch over
  content that moved under a resting pointer keeps it), and the keyboard
  picks up from the item under the pointer when the pointer moved last.
  Meanwhile no item carries `hover` (below), so the keyboard's row and the
  pointer's are never both drawn.

Every package, keyboard or not:

- The tracked row: while a menu is shown, the item whose own row the
  pointer is over (enabled or dimmed; not a divider, a list's padding, a
  submenu's list between its rows, its scroll indicators, or a menu bar's
  title, which Mac OS 8 highlights only while open) carries the `hover`
  state (§4.0.1), and only it in the tree. The root list's delegated
  `mouseover` publishes it (the same event that keeps the keyboard's
  pick-up item) to a per-tree store (`ClassicyMenuTrackedItem.internal.ts`)
  each item reads with `useSyncExternalStore`, so a move re-renders the
  item it left and the item it reached, never the whole menu. It comes off
  when the pointer leaves the item or the root list, when the menus close,
  and while the keyboard tracks (`focused`, above). A package draws the
  pointer's row from it instead of CSS `:hover` (Platinum's `_Menu.scss`
  and its bevel pop-up's rules in `_BevelButton.scss`; a test,
  `menuHover.css.test.ts`, fails on any `.classicyMenuItem` `:hover` in its
  sheet); System 7's and Windows 98's sheets keep their `:hover` rules.
- Press-drag-release (`useClassicyMenuPress.internal.ts`; Mac OS 8's
  menus open on the press and choose on the release, HIGOS8 "Sticky Menus"
  (p.92), as Windows' do, WIG Ch.7 (p.97)): a press on a
  menu bar title opens its menu at once (a click no longer has to end
  first), the pointer tracks the items while the button is held (another
  title it crosses opens, as hovering an active bar does); released over an
  enabled item with no submenu, other than the one pressed, that item is
  chosen (`click()`), whatever the press began on (a title, or an item of a
  menu already open); released over the pressed title (a quick click) or
  anywhere else in the tree's menus (a dimmed item, a divider, an item with
  a submenu, another title), a menu the press opened stays open (sticky),
  the click that ends the press swallowed; released off every menu, it
  closes. A press that opened nothing (on an open title, on an item of an
  open menu) released over the item it began on is left to the click, as
  before: a second click on an open title still closes it. A lost pointer
  stream ends the press, closing a menu it opened. A pop-up root's items are
  not titles: a press there opens nothing.
- Submenu time-outs: with the package's `layout.menu.submenuDelayMs`
  (Windows 98: 400, `SPI_GETMENUSHOWDELAY`), a submenu waits that long
  under a resting pointer before it opens, a leave first cancels it, and an
  open one closes that long after the pointer rests on another item of its
  list, unless the pointer comes back to the open item or its submenu
  first (a diagonal drag), and a pop-up menu's submenus open on hover too.
  Absent (Platinum, System 7): a hovered submenu of an active menu opens at
  once and stays open until another opens or the menus close, and a pop-up
  menu's open on a click. Either way a dimmed item's submenu never opens,
  on hover, a click or a key (a dimmed bar title still pulls down its menu,
  HIGOS7 1995 p. 54). Menu bar titles switch at once either way, and a
  click, Return or an arrow key opens an enabled item's submenu at once.
- The idle time-out: every `ClassicyMenuProvider` given no `idleTimeoutMs`
  reads the package's `layout.menuBar.idleTimeoutMs`
  (`useClassicyMenuIdleTimeout`; absent, 15 s; Windows 98: `0`, never).
- Shift+F10 and the Application key, only under the package's
  `layout.keyboard.contextMenuKey` (Windows 98;
  `useClassicyContextMenuKey.internal.ts`, mounted by
  `ClassicyContextualMenuProvider`), send the focused element a
  `contextmenu` of its own, at the center of its visible box (as Windows
  places an edit control's keyboard pop-up menu: Wine's `edit.c`), which
  every target a right-click reaches resolves innermost first: a
  `ClassicyContextualMenuTarget`, a window's `contextMenu` (from a focused
  element in it), a focused desktop icon's, the desktop's (the desktop
  itself focused). With focus on the page or on the desktop itself (which a
  click inside a window focuses), it goes to where the pointer last went
  down in the desktop, at that point. Keys outside `#classicyDesktop`, a key
  a handler took (`defaultPrevented`) and auto-repeats are left alone; the
  browser's own `contextmenu` for the key (Chrome on Windows fires it on the
  Menu key's keyup) is swallowed for half a second. The menu is the focused
  selection's (the remaining chapters' audit's 4.17, 11.4 and B.6; WIG Ch.4
  "Shortcut Keys", p.28; App. B Tables B.2 and B.3: "the pop-up menu for the
  selected item"; `classicyContextMenuKeySelectionTarget`): in a file view
  (`.classicyFileBrowserFill`) the focused item when it is selected, else
  the view's first selected icon or row, so its `itemContextMenu` answers
  wherever in the view focus is; on the desktop (its root, or a desktop icon
  outside any window, focus on the page included unless the pointer last
  went down in a window) the focused icon when it is selected, else the
  first selected icon; each at the center of the item's icon
  (`classicyContextMenuKeyItemPoint`, kept in the viewport: Explorer's
  LVIR_ICON center, as ReactOS's `CDefView::OnContextMenu` has it, the
  audit's review over L4-H2's lower left). With nothing
  selected there, and in a text field (an icon's rename field included,
  which opens its own menu at its center, Wine's `EDIT_WM_ContextMenu`), the
  element itself. A `contextmenu` the browser raises with no pointer
  position (`isClassicyKeyboardContextMenuEvent`: both coordinates 0 and
  `button` 0 or `detail` 0, the key reaching the page as that event alone)
  is taken (`classicyRedirectKeyboardContextMenu`) and sent the same way.
- Under the package's `layout.balloonHelp.contextHelp` `"whatsThis"`
  (Windows 98) the provider also mounts F1 and Shift+F1
  (`useClassicyContextHelpKeys`) and What's This?'s pop-up, and a
  right-click (or Shift+F10) on a described control in a window that opens
  no menu of its own (nothing called `showContextMenu` for the event) opens
  a menu holding "What's This?" alone, with no Help item (WinHelp's
  HELP_CONTEXTMENU, WIG Ch.12 Figure 12.4; §4.8).
- `ClassicyBevelButtonPopup`'s own Up/Down walk and its document Escape
  listener skip a key the menu already took (`defaultPrevented`): under
  `layout.menu.keys` `"windows"` the menu walks its items (passing dimmed
  ones, as the pop-up did) and closes it; under any other they are the
  pop-up's, as before.
- Under the package's `layout.menu.itemHelp` `"statusBar"` (Windows 98;
  WIG Ch.12 "Status Bar Messages", pp.276-277, Figure 12.7) an item's
  `balloon` draws no balloon; while the item is highlighted (the pointer
  over its own row, or the keyboard's focus) its help is the menus' status
  text (`Menu/ClassicyMenuStatusText.internal.ts`, store-free and
  page-wide: `useClassicyMenuStatusText()` is `null` while no menu giving
  it is shown, else the highlighted item's `balloon.content`, its
  `disabledContent` while it is disabled, or `""`). A root menu marks
  itself while its tree shows (`markClassicyMenuStatusShown`), so the text
  runs from the menu's opening (a bar's title already pointed at gives its
  own) to its closing; `ClassicyMenuStatusContext` (`false` provided by
  `ClassicyBevelButtonPopup` outside any window: the Start menu, the tray,
  the Control Strip) turns it off for a tree. A `ClassicyPlacard` given
  `menuStatus` in the active window shows the text in place of its
  children (MenuHelp's simple mode); no bundled window has one, so the
  capability shows in the `Appearance/Windows 98/ToolTips` story (WordPad's
  messages from the Windows 98 SE CD's wordpad.exe).

**The bar under a modal** (`ClassicyModalMenus.ts`; Mac OS 8.1 observed on
Infinite Mac, HIGOS7 1995 pp. 54, 187-192, Figures 6-11 and 6-15). While a
modal window or alert is up (`classicyModalWindowOf`: the most recently
focused open modal window of an open, shown app, whose scrim blocks the
desktop) every title stays in the bar.

- **Whose menus.** `Desktop.appMenuAppId` (session-only) names the app whose
  menus `Desktop.appMenu` holds; every writer sets it (`focusWindow`,
  `ClassicyWindowMenu`, whose `app: { id }` the window, `ClassicyApp` and
  HyperCard send, the front app when absent, and `ClassicyDesktopFocus`'s
  desktop menu, the Finder's). A modal that publishes no menus of its own
  leaves the bar alone when it holds the front app's menus; otherwise the
  bar takes the front app's most recent open non-modal window's menus, else
  none, and then the app's `windowlessMenu` (published while the app has no
  open document window: a dialog, alert or palette does not count) or, for
  the Finder, the desktop's menu (`ClassicyDesktop` publishes it while the
  Finder has no open non-modal window). So an app launched straight into a
  menuless alert shows its own menus or none, never the previous app's, and
  the Keyboard Shortcuts topic keeps listing the front app's equivalents. A
  modal or extension window whose `appMenu` is empty never publishes it.
- **What is dimmed** (`useClassicyModalMenuState`; the modal's kind travels
  in its record, `fixedModal`, sent with its `ClassicyWindowOpen`, and
  whether it holds an editable text field is recorded by its window in a
  layout effect before that, `ClassicyModalWindowTraits.internal.ts`, so no
  render shows the wrong kind): the app's own menus, every title and item,
  except that with an editable text field in the modal the Edit menu keeps
  its title and its Cut, Copy and Paste (by `⌘X`/`⌘C`/`⌘V` or title) as the
  app set them (8.1's Stickies under its Standard File box: only those
  three); under a **fixed** modal (an alert, or `movable={false}`) also the
  Apple menu and the Application menu, all of them, the Help menu's items
  but Show/Hide Balloons, its title staying (8.1's Empty Trash alert: About
  Help dimmed), and every menu-bar extension (`ClassicyMenuBarExtension`:
  `disabled`, its button disabled, an open menu closed); under a **movable**
  modal only the Apple menu's About item beside the app's own menus (8.1's
  View Options: About This Computer dimmed, the Application and Help menus as
  they were; extensions stay, as the system's Keyboard menu does, p. 187);
  under a **movable alert box** (Mac OS 8.5's Finder alerts, which
  Platinum's `finderAlerts: "finderMovable"` draws; the window's modal trait
  `alert`, recorded from its `classicyAlertMovableWindow` class) the Apple
  menu, all of it, and Help's items but the balloon toggle, as under a fixed
  modal, but the Application menu and the extensions stay enabled, as under
  a movable one (8.5 observed under Page Setup's "no printer" alert: Hide
  Finder and Hide Others enabled, Help Center and Mac OS Help dimmed).
  The clock stays live under both, a click showing the date, as 8.1's does
  under its alert and its View Options; its double-click, Classicy's own
  way to the Date & Time control panel, does nothing under a fixed modal,
  where the Apple menu holding the control panels is dimmed. A dimmed item's
  image or icon (the Apple menu's art, the Application menu's icon, an
  extension's icon, their items') is drawn dimmed (`imageDimmed`: the
  package's `iconDimming.hiddenApp` rule, which is the transform 8.1 applies
  to them; else each package's stylesheet fallback, Platinum's opacity,
  System 7's 1-bit checker). A dimmed title still pulls down (`ClassicyMenu`
  `menuBar`). A dimmed item's keyboard equivalent runs nothing, and the
  dispatcher consumes every claimed chord (`preventDefault`), dimmed or not,
  so the browser's own binding for the keys never runs (8.1's ⌘N did
  nothing under an alert), except a dimmed item's chord that is text
  editing (`isClassicyTextEditingKeyEvent`, `Keyboard/ClassicyTextEditingKey.internal.ts`:
  in an editable text field, Backspace, Delete, an arrow, Home, End or a
  page key with any modifier, Select All, Undo, Redo, Cut, Copy or Paste's
  letter with Control or Command, or on a Mac a Control letter of the text
  system's bindings, Apple's "Mac keyboard shortcuts"), which the field
  keeps: Ctrl+Backspace still deletes a word while the Finder's Move To
  Trash (⌃⌫) is dimmed. When the modal goes, the bar is as it was.
- **Keyboard** (`ClassicyModalMenuFocus.internal.ts`). The keyboard stays
  the modal's, as Mac OS 8.1's menus never take it from a dialog (observed:
  the Finder's Page Setup alert, a dimmed File pulled down and let go,
  Return answers the alert; with the menu down, Return and Escape do
  nothing and the menu stays down). While a modal is up a mouse-down on
  either bar (`useClassicyPressKeepsModalFocus`, on the screen bar's `nav`,
  a window bar's root and the floating layer, a native listener so a
  menu-bar extension's portal is covered) has its default prevented, so
  the browser's focus never leaves the modal while the press still opens a
  menu, chooses an item, pages or drags a guide (its click and handlers
  run); while a bar's menu is down over a modal
  (`useClassicyMenuHoldsKeysOverModal`, the bar's `menuBarActive`) a key
  without Control, Option or Command does nothing (`window`, capture
  phase). Keyboard users reach the bar's enabled items by their keyboard
  equivalents, as on Mac OS. With no modal up a title takes the focus as
  before.
- **Stacking.** While a modal is up the screen bar carries
  `classicyDesktopMenuBarOverModal` (its menu wrapper, the bar's stacking
  box, at z-index 99999 instead of the menus' 5000), over every modal band,
  so its titles pull down over an alert as on Mac OS; Apple Guide's
  floating layer rises to 99998 (`CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX`)
  under any modal, movable or fixed, as 8.1 draws a guide's windows over a
  movable dialog and over an alert and lets the user drag them there; the
  alert band (`classicyWindowRed`) is 99997 and its scrim 99996, and the
  system alerts' empty `classicyDesktopDialogOverlay` takes no pointer. A
  topic opens as 8.1 opens one, small in the lower-left corner of the
  desktop, and an alert near its top (the alert position, or the Finder's
  own place for its alerts), so a guide floating over an alert does not
  hide it at 640×480 or larger. Help's guide items stay
  dimmed under a fixed modal (8.1 dims About Help under its alert), so
  there only a topic already open rises; under a movable one Help ▸
  Keyboard Shortcuts… opens a topic over the dialog. Balloons and the
  startup screen (100000) and the screen saver (100001) stay above.
- **Window placement.** A window's own bar (`ClassicyWindowMenuBar`) dims
  the same way, whichever application owns the window
  (`classicyAppMenusUnderModal`), but it sits in its window (a modal draws
  none), under the modal's scrim, so its titles cannot be pressed while a
  modal is up (one a host draws elsewhere keeps the keyboard the modal's,
  as the screen bar does), as no window behind a modal
  takes a click on Mac OS ("If the user clicks any other window …, the
  system beeps", HIGOS7 p. 188). Mac OS 8.1 and System 7.5 draw one bar at
  the top of the screen, which both shipped packages use
  (`menuBar.placement: "screen"`); window placement is Classicy's own.

Exported from `ClassicyModalMenus.ts` (all store-free but the hook):
`classicyModalWindowOf(applications)` → `ClassicyModalWindow` (`{ appId,
windowId, fixed }`) or `undefined`; `useClassicyModalMenuState()` →
`ClassicyModalMenuState` (`{ fixed, alert?, editsText }`) or `undefined`;
`dimClassicyMenuItems(items)` (every item at every depth `disabled`, an
image or icon `imageDimmed`, dividers kept); and the four menus under a
modal, each `(menu, state)`: `classicyAppMenusUnderModal` (an
application's own menus: all dimmed but Edit's clipboard commands with a
text field; the screen bar passes the front app's, and under window
placement each window's own bar its window's, whichever app owns it), `classicyAppleMenuUnderModal` (all dimmed when fixed or a movable alert,
else only its About), `classicyAppSwitcherMenuUnderModal` (the Application
menu: dimmed when fixed) and `classicyHelpMenuUnderModal` (its items but the
balloon toggle dimmed when fixed or a movable alert). A host drawing a bar of its own composes them as
`ClassicyDesktopMenuBar` does.

**A narrow screen** (Mac OS 8.5, W19; `useClassicyMenuBarFit`,
`Desktop/MenuBar/useClassicyMenuBarFit.internal.ts`). The screen bar's
titles never wrap or shrink by flexing, so the bar stays one row, and when
they would pass its right end its `<nav>` carries the loosest
`data-classicy-menu-bar-fit` at which they fit: `full`; `icon`, the
Application menu's title its icon alone (its name's span,
`.classicyDesktopMenuAppSwitcherName`, hidden; 8.5 observed: Graphing
Calculator at 512 × 384, its titles where the Finder draws them,
`platinum-85-menu-bar-crowded-512x384.png`); `condensed`, the application's
and Help's titles a pixel closer per glyph (QuickDraw's condense style);
`clockless`, the clock hidden, its room given to the menus (a ruling: the
clock is Date & Time's, drawn in the bar's free stretch, while Technote
1142's Menu Manager fits its menus to the screen's width); `truncated`, the
application's longest titles cut short with an ellipsis, longest first and
a short title not at all, each to no less than its own first character and
the ellipsis plus its padding, so every menu stays readable and in reach
(`classicyMenuBarTitleCaps`, the cap on each cut title's
`--classicy-menu-bar-title-max-width`, its text a block so the ellipsis
draws; Technote 1142: "The menu bar is now drawn in condensed-style text,
and long menu titles are truncated if the screen is too narrow"; no stock
8.5 application crowded a 512-pixel bar past `icon`, so the last three
follow its words). Measured on the example's production build with
SimpleText in front, in 10 px steps, the clock reading "1:11 AM" (60 px
wide under Platinum, 65 under System 7; a wider time moves the `full`,
`icon` and `condensed` boundaries up by its extra width, and the browsers
do not agree): under Platinum, Chromium draws `full` down to 430, `icon`
420-360, `condensed` 350-340, `clockless` 330-270 and truncates from 260;
Firefox draws `full` down to 440, `icon` 430-370, `condensed` 360-350,
`clockless` 340-280 and truncates from 270. Under System 7, whose
Application title is its icon already (so `icon` changes nothing),
Chromium draws `full` down to 350, `condensed` at 340, `clockless`
330-260 and truncates from 250; Firefox draws `full` down to 360,
`condensed` 350-340, `clockless` 330-270 and truncates from 260. Where
truncation starts does not depend on the time, since the clock is hidden by
then. With every title at its floor
the bar needs 231 px under Platinum in Chromium, 242 in Firefox, and 236
and 241 under System 7 in Chromium and Firefox, the
least a bar holding SimpleText's menus, the Apple, Help and Application
menus and an extension can be drawn in; on a narrower desktop its right end
is clipped. It is measured again when the bar, a title or a cluster changes
size (while the clock is drawn, its own box reports a tick that changes its
width, so a tick that does not never refits the bar), when titles come or
go, when a title's text changes and, while the clock is hidden at
`clockless` (its box is 0 × 0 and reports nothing), when the clock's text
changes, so a narrower time brings the clock back where it fits again (at
`truncated` no time can: `clockless` overflows there, and `condensed` is
`clockless` with the clock drawn, so its ticks refit nothing); and it is attached again to the `<nav>` a placement change draws
(`useClassicyMenuBarFit(ref, placement)`).

**Where menus open** (System 7.5's Menu Manager, measured: its Help menu at
the bar's right end, `*-menu-help-and-selected-icon.png`, and its
Application menu, `*-appmenu-open.png`; Mac OS 8.1's Application menu
agrees). Every package, no declaration needed:

- The bounds a menu keeps to, on both axes, are what shows of its desktop:
  the desktop's box (`.classicyDesktop`, the nearest around it) where it
  overlaps the viewport. A desktop embedded in a page ends inside the
  viewport; one wider or taller than the window (a host that fixes its
  size, a scrolled page) is cut to it. With no desktop, one not laid out or
  one wholly off screen, the viewport. While a taskbar is mounted (the
  Windows shell, plan 0020-w98), its band comes off the bottom of that box
  (the desktop's, or the viewport's where it stands in) before the overlap
  is taken, so every menu, pop-up menu, combo box list, contextual menu and
  bevel pop-up flips, scrolls or is pinned above the taskbar rather than
  running under it, as Windows keeps a popup menu to the work area (Wine
  `MENU_ShowPopup`); with no taskbar the box is as described above. A menu
  is measured as painted: its list's border box with its outer `box-shadow`
  and any absolutely placed `::before`/`::after` (every package's frame
  shadow), and a scrolling list's `.classicyMenuScrollShadow`.
- A menu bar's pull-down (the screen bar's and a window's own bar's,
  `menuBar.placement: "window"`) hangs where its package hangs it, under its
  title's left side. One that would pass the bounds' right edge there is
  flipped: its list carries `classicySubMenuFlipLeft`, and it hangs with its
  right side under its title's right side. The base sheet places it
  (`ClassicyDesktopMenuBar.scss`: `right: 0`, and the window padding the
  left side's hang pulls out on the left, `margin-right`, on the right); a
  package whose own rule places pull-downs beats the base layer, so it
  places the flipped one too (System 7's `left: 0` does, and its flipped
  rule is `right: 0`, its frame's right edge on its title's). A window's
  own bar keeps to the same bounds: a window does not clip its menus.
- A submenu flips to its parent's left side by the same test
  (`classicySubMenuFlipLeft`, as before, but against the bounds, not
  `window.innerWidth`, and with its shadow). One that passes an edge on
  both sides goes back to the side it passes by less and is pinned from
  there; a pull-down stays flipped, as the Menu Manager hangs it.
- Down, a shown list taller than the room below it is capped at the
  bounds' bottom and scrolls (the `ClassicyMenu` row), so a desktop's own
  `overflow: hidden` never cuts a pull-down or a submenu off.
- A menu that, placed or flipped, still passes an edge (one wider than the
  room left of its title's right side, one under a title off the bounds'
  left edge, one whose 64 px scroll floor still runs past a short
  desktop's bottom) is pinned inside the bounds: its wrapper is moved across
  and down by equal and opposite inline margins (the box moves whole
  whichever edge its list hangs from; no transform, which would become the
  containing block of a fixed submenu), its left side and top winning when
  it is larger than the bounds. The pixel-grid nudge adds to those margins.
  A capped list's shadow is drawn on `.classicyMenuScrollShadow` (its own
  pseudo-elements are hidden while it scrolls), which `ClassicyMenu`
  renders in the cap's own commit, so the measure that pins it counts the
  shadow.
- The floor: a menu never scrolls to fewer than 64 px of rows. It is a
  chosen constant, `MENU_MIN_SCROLL_HEIGHT` (`ClassicyMenu.tsx`) and
  `POPUP_MENU_MIN_HEIGHT` (`ClassicyPopUpMenuPlacement.ts`), both 64, kept
  so a scrolling menu holds more than its two indicators; what follows is a
  limit only because it is kept. Where a pull-down's floor no longer fits
  below its menu bar (bounds under about 90 px under both packages: the
  bar, the floor, the list's frame and shadow and the 4 px margin), it is
  pinned up over the bar's bottom rows and still shows whole. Where the
  bounds are shorter than the floor itself with its frame and shadow
  (about 70 px), no menu (a pull-down, a submenu, a contextual menu, a
  bevel button's menu, a pop-up or combo box list) can show whole: it is
  pinned with its top at the bounds' top and its bottom cut.
  `bin/check-menus-on-desktop.ts --embed 600x60+200+150` shows it: every
  menu it reports past those bounds starts at their top.
- Contextual menus, menu bar extensions' pull-downs, pop-up menus, combo
  box lists and pop-up bevel buttons' surfaces keep to the same bounds on
  both axes. Across, by the same rule: at their point or under their
  control's left side where they fit, else with their right side at the
  point or under the control's right side, then pinned. Down, each by its
  own rule against the bounds' top and bottom instead of the viewport's: a
  contextual menu below the point, else above it, then pinned; a pop-up's
  aligned or grow placement and a combo box's list
  (`classicyPopUpMenuPlacement` is given the control's place from the
  bounds' top and their height; its 4 px margin holds the list's padding
  and shadow, so a list slid to the bounds' bottom ends its frame 2 px
  above it and its shadow on it; a combo box's list hangs clear of its
  field, so its room below is measured from the field's bottom and above
  from its top), and a list whose 64 px floor still
  passes the bounds (no room for it on either side of its control in a
  very short desktop) is pinned inside once placed
  (`classicyMenuListPinTop`); a bevel pop-up below or beside its
  button, flipping when there is no room, then pinned
  (`classicyBevelPopupPlacement`'s optional sixth argument `bounds`,
  `{ left, top, right, bottom, inkLeft?, inkTop?, inkRight?, inkBottom? }`:
  the box and the shadow's reach past each side; without it, it keeps to
  the viewport as before). Each is placed on whole pixels that keep it
  inside (`classicyMenuWholePixel`), and is as wide as its items wherever
  it is placed (`width: max-content` on `.classicyContextMenuWrapper`,
  `.classicyPopUpMenuList` and a bevel button's menu, so a fixed surface
  near the right edge is not shrunk to the room left, which wrapped its
  items). A pop-up menu's list is its button's width at least: the
  component names that width on the list, inline, as
  `--classicy-pop-up-menu-button-width`, and the base sheet makes it the
  list's `min-width`, so an Appearance Package can set a least width of
  its own from it. Platinum, for one, takes two control sizes and two
  border widths off, so its open menu ends where the indicator starts and
  leaves it showing, drawn held (a pressed face under white arrows) while
  the menu is open; a menu whose items are wider still covers it. A combo
  box's list names no such width and keeps an inline `min-width`.
- Every pull-down (screen or window bar) and every submenu is as wide as
  its widest item too (`width: max-content` on `.classicySubMenu` and
  `.classicyContextSubMenu`), as Mac OS sizes a menu: an absolute list with
  no width of its own shrank to the room its title's wrapper left it (CSS
  2.1 §10.3.7), so a long item wrapped, in the Application menu under a
  short front application's name ("Date and Time Manager") and in the Apple
  menu on a 640-pixel desktop, which held it only at its `min-width`. The
  Apple menu and its submenus have no `min-width` of their own (it was a
  fifth of the viewport, wider than their items on a wide screen). The
  Application menu hangs left of its title's right side (`left: auto`).
  No item wraps; the placement above keeps the wider menu inside the
  bounds.
- Measured in layout effects, each re-render before paint, so no frame
  shows a menu outside the bounds; again each time it opens, and when its
  desktop changes size while it is open: the outermost open menu (a menu
  bar's pull-down, a contextual menu's root) watches the desktop (a
  `ResizeObserver`, `flushSync`, so the re-placed menu paints in the same
  frame), and each submenu is measured again after the menu it sits in is
  placed (`ClassicyMenuPlacementEpoch`), so it never keeps a place taken
  beside its parent's old one. Pop-up menus, combo boxes and bevel pop-ups
  close on a window resize instead, as before. A capped (scrolling) menu
  keeps its cap, which its top sets, and its fixed scroll indicators follow
  it across (measured after every render while capped; a combo box's after
  typing re-places it).

`node bin/check-menus-on-desktop.ts --port <n> [--browser chromium|firefox]
[--embed WxH+L+T] [storyId ...]` opens, in a served static Storybook's
stories (by default System 7 and Platinum stories with menu bars, submenus,
a scrolling pull-down, pop-ups, a combo box, bevel pop-ups and contextual
menus), every first-level menu-bar menu and its first submenu, its first
pop-up menu, combo box and pop-up bevel button moved to the desktop's
bottom-right corner, and the contextual menu at that corner, and fails when
one passes its bounds on either axis, or when an item of a pull-down, a
submenu or a contextual menu runs onto a second line. In a desktop story
it then opens Date and Time Manager and Calculator from the Apple menu,
where it lists them, and every menu-bar menu again, so the Application
menu holds a long name under a short front application's. `--embed` puts the desktop in a W x H box at
(L, T) of the viewport, as a host page embeds it.

`node bin/check-list-view-marquee.ts --port <n> [--browser chromium|firefox]`
drags a selection rectangle in the `FileBrowser` list-view story, under
Platinum and System 7, from below the last row and from beside a name, and
fails unless the rectangle draws and every row it crosses is selected (a
press below the rows lands on the list's own box in a browser; jsdom lays
nothing out). Firefox needs a Playwright that has it (`$PARITY_PLAYWRIGHT`).

`ClassicyMenuItem.link` is analytics only: it is reported with the item's
analytics event, and choosing the item does not navigate. Open a URL with
`onClickFunc` or `event: "ClassicyDesktopOpenUrl"` (§13).

Contextual-menu resolution is target-based, innermost wins:
wrapped control > window `contextMenu` > app `contextMenu` > desktop default
(empty desktop only). Components with custom right-click behavior call
`e.preventDefault()`; every menu layer checks `e.defaultPrevented`.

Keyboard shortcut helpers: `parseKeyboardShortcut`, `formatKeyboardShortcut`,
`keyboardShortcutModifiers` (the set modifiers, in canonical order:
`"Ctrl+Cmd+S"` → `["control", "command"]`), `shortcutMatchesEvent`,
`findMenuItemByShortcut`, `runMenuItemAction`, `useKeyboardEquivalents`,
`useFocusTrap`, `useClassicyShortcutDispatcher`. The one modifier table is
`CLASSICY_MODIFIER_GLYPHS` (`{ control: "⌃", option: "⌥", shift: "⇧",
command: "⌘" }`), keyed by `ClassicyModifierName` and ordered by
`CLASSICY_MODIFIER_ORDER`; every helper and `ClassicyKbd` reads it. Windows'
spelling (`layout.menu.shortcutSpelling` `"names"`) has its own:
`CLASSICY_MODIFIER_KEY_NAMES` (`{ control: "Ctrl", option: "Alt", shift:
"Shift", command: "Win" }`), `classicyKeycapName(key)` (⌫ → `Backspace`,
⌦ → `Del`, `ArrowUp` → `Up`, `Escape` → `Esc`, `Return` → `Enter`, `f5`
→ `F5`, `s` → `S`) and `formatKeyboardShortcutNames(raw, { commandIsCtrl? })`
(`"⌃⇧S"` → `"Ctrl+Shift+S"`; `"⇧⌘Z"` → `"Shift+Win+Z"`, or
`"Ctrl+Shift+Z"` with `commandIsCtrl`), the names
`formatKeyboardShortcut`'s glyphs stand for, from
`classicyShortcutModifierNames(raw, { commandIsCtrl? })`;
`classicyCommandSpelledCtrl({ layout?, nativeShortcut?, mac? })` says
whether ⌘ is spelled `Ctrl` (the package's `layout.keyboard.command`
`"ctrl"`, or a native chord off a Mac). Which key a ⌘ equivalent answers
to is the package's `layout.keyboard.command` (§8), read store-free at call
time by `shortcutMatchesEvent`, `canonicalChordsFromEvent` and
`keyboardShortcutFromEvent` (so the dispatcher, which calls them, follows
with no change): `classicyCommandIsCtrl(layout?)` reads it and
`classicyCommandKeyHeld(e, layout?)` is the test for code matching a ⌘
chord by hand (`useKeyboardEquivalents`' and the keyboard-equivalent
dialog's Command-period, HyperCard's editor): Command or Control by
default, Control without the Windows key (`metaKey`) under `"ctrl"`.
Under the package's `layout.dialog.flushInput` (Windows 98; WIG Ch.10
"Message Notification", p.212; the audit's 10.20; §8)
`useKeyboardEquivalents` takes no key pressed before its dialog showed: it
ignores every auto-repeated keydown, and every keydown stamped before the
hook mounted until a key comes up or a new key goes down, so a Return held
from the command that raised an alert never dismisses it. Absent, any
keydown counts. In every package it leaves a key typed on a pop-up whose
list is open (`[aria-haspopup][aria-expanded="true"]`) to the list: Escape
closes the list, not the dialog.
The user's own shortcuts (the package's `layout.keyboard.editableShortcuts`,
Windows 98; the audit's 4.15; §8): a bundled menu builder resolves each
item's chord with `useClassicyMenuItemShortcuts()` (a resolver
`(itemId, chord) => chord`, stable while nothing changes) or
`useClassicyMenuItemShortcut(itemId, chord)`
(`Menu/useClassicyMenuItemShortcut.ts`), which return the chord stored for
the stable shortcut id in `System.Manager.Desktop.shortcutOverrides` while
the key is on, else `chord`. The store-free helpers are in
`Menu/ClassicyMenuShortcutOverrides.ts`: `classicyEditableShortcuts(layout?)`,
`isClassicyShortcutOverrideId(id)`, `classicyShortcutOverrideChord(shortcut)`
(the canonical chord, or `""` without Command, Control, Option or a
function key), `classicyShortcutFromChord(chord)` (`"control+o"` → `"⌃O"`),
`validClassicyShortcutOverrides(value)` and
`resolveClassicyMenuItemShortcut(overrides, itemId, chord)`.
