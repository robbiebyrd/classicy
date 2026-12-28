# Menus and keyboard

Pop-up bevel buttons, the menu frame and placement, menu tracking and keys, keyboard equivalents and access keys, and contextual menus.

Read this when you touch a menu, a pop-up, a shortcut, an access key, or a right-click menu.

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
describes it only in words ("beveled edges", "etched" dividers); the layout is matched to the open Control Strip
menu in Figure 6-15 (p.126). The figure prints a lifted palette, so the
colors are read from Mac OS 8.5's screen (`platinum-85-edit-menu.png`). The
frame: 1 px black border, a white and #999999 inner bevel with
face-colored corners, and a 1 px #222222 shadow on the right and bottom
starting 2 px in, drawn by `::before`/`::after` (so the menu list must be
positioned). Dividers are #888888 over white (`platinum-menu-divider`, the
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
