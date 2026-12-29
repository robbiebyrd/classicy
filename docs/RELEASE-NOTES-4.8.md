# Release notes: 4.8

4.8.0 is a minor release. It adds pop-up windows, utility windows titled
down the left side, small scroll bars, a choice of scroll arrow layouts, and
a zoom box that shows which way it zooms. An app asks for a part with a
prop, and an Appearance Package declares with a layout key that it draws it.
Platinum draws them, except the pair of arrows at each end of a bar; System 7
and Windows 98 draw what they drew. A few things look or behave differently
in a host that changes nothing: read
[What changes without asking](#what-changes-without-asking) before you
upgrade.

## Windows and scroll bars

**Pop-up windows.** A `ClassicyWindow` with `windowType="popup"` rests on the
desktop's bottom edge behind a tab that holds its icon and title. A click on
the tab opens or closes it, and it closes by itself when it leaves the front.
A closed tab dragged sideways slides along the edge; dragged up, it opens the
window as high as it is lifted. With `onPopupChange` an app lets a drag change
the window's kind: a tab lifted to the window's full height takes the window
off the edge (the callback gets `false`), and a document window let go with
the pointer in the desktop's last 20 pixels docks there, closed to its tab
(`true`). The app answers by changing `windowType`. The Finder does this for
its own windows, and its View menu has two new commands, View as Window and
View as Pop-up Window. The choice is saved for each folder (`folderPopups` in
the Finder's data, set by `ClassicyAppFinderSetFolderPopup`). See
[AGENT-REFERENCE §4.1, "Pop-up windows"](reference/04-01-windows.md#pop-up-windows).

**Utility windows titled down the left side.** `titleBarSide="left"` puts a
utility window's title bar down its left side: the close box at the top, the
zoom and collapse boxes at the bottom, and no title text. Collapsed, the
window keeps its height and gives up its width, so the bar alone is left. The
Application Switcher's horizontal palette is now such a window, and looks
under Platinum as it did. See
[AGENT-REFERENCE §4.1, "Platinum's window chrome"](reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81),
"Floating windows".

**Small scroll bars.** `scrollBarSize="small"` on a `ClassicyWindow`, or
`smallBars` on a `ClassicyScrollArea`, draws thinner scroll bars there and in
every scroll area inside. A utility window has them unless it asks for
`scrollBarSize="normal"`. Platinum's are 11 pixels thick, beside 17 for its
normal bars, and three theme knobs set their size (`scrollbar.smallSize`,
`scrollbar.smallThumbGripWidth` and `scrollbar.smallThumbGripHeight`). See
[AGENT-REFERENCE §8, "Small scroll bars"](reference/08-02-appearance-packages.md#appearance-packages).

**Three scroll arrow layouts.** A scroll bar has one arrow at each end
(`"single"`), both at one end (`"together"`), or a pair at each end
(`"double"`). The person's choice is
`System.Manager.Appearance.scrollArrows`, set by
`ClassicyDesktopSetScrollArrows` or in the Appearance control panel's Themes
tab. The active package draws the choice when it has that layout, and its own
first layout otherwise, keeping the choice for a package that has it.
Platinum has the first two; no shipped package draws `"double"`. See
[AGENT-REFERENCE §8, "Scroll arrow layouts"](reference/08-02-appearance-packages.md#appearance-packages).

**The zoom box shows its direction.** The zoom box of a window with
`zoomMode="horizontal"` or `"vertical"` carries that value in
`data-classicy-zoom-mode`, for a package to draw. Platinum draws one line in
the box, down it for a horizontal zoom and across it for a vertical one. How
the window zooms has not changed. The attribute needs no layout key; it is
left out for a full zoom, and under a package whose zoom box maximizes
(`layout.window.zoom: "maximize"`, as Windows 98's does).

### The four layout keys

A package that draws one of these parts says so in its `layout`. Each key is
optional, and System 7 and Windows 98 set none of them
([AGENT-REFERENCE §8, "Layout declarations"](reference/08-03-layout-declarations.md#layout-declarations)).

| Key | Platinum's | What a package that does not set it draws |
|---|---|---|
| `window.popup` | `true` | No pop-up window: one that asks to be a pop-up window is a document window, no drag docks a window, and the Finder's View menu has no new command |
| `window.sideTitleBar` | `true` | A utility window's title bar on top, whichever side the window asks for |
| `scrollBar.small` | `true` | No small bars: `scrollBarSize` and `smallBars` do nothing, and a utility window's bars stay as they were: as thick as the window's padding and border, or what the package's own sheet makes of them |
| `scrollBar.arrows` | `["together", "single"]` | One layout, `"single"`, with nothing to choose in the Themes tab |

## What changes without asking

**In code**, under every package:

- **`windowType` has a third value.** Its type is
  `"document" | "utility" | "popup"`, on `ClassicyWindow` and on a window's
  record in the store. A host that switches over it exhaustively sees a
  compile error until it handles `"popup"`, which it can treat as
  `"document"`.
- **`useThemesTab` takes other options.** A host that builds the Themes tab
  itself passes `scrollArrows`, `scrollArrowLayouts` and `setScrollArrows`
  where it passed `smartScrolling` and `toggleSmartScrolling`
  ([AGENT-REFERENCE §8, "Appearance Manager tabs"](reference/08-06-appearance-manager-tabs.md)).

**On the screen**, under Platinum:

- **A utility window's scroll bars are 11 pixels thick, where they were 7**,
  and its grow box grows with them. Check a palette that was laid out around
  the thinner bars. A theme whose `scrollbar.smallSize` is 7 has the old
  thickness; `scrollBarSize="normal"` gives a window the normal bars.
- **The Finder's windows can become pop-up windows.** Their View menu has the
  two new commands, and one let go with the pointer in the desktop's last 20
  pixels docks there, closed to its tab, where it used to stay where it was
  dropped. Your own windows do not dock unless you pass `onPopupChange`.
- **The Themes tab has a "Scroll arrows:" menu** in place of the Smart
  Scrolling check box, with the same two choices.
- **The Options tab has three more scroll bar settings**, for the small bars.
- **A window that already sets `zoomMode` to one direction** has the new zoom
  box.

**On the screen**, under every package:

- **The zoom box no longer enlarges a window by the interface scale.** With
  the interface scale above 100%, zooming a window to fit its contents made it
  larger than they are, by that scale. It now fits them at every scale.

**On the screen**, under the other packages:

- **The Themes tab has no Smart Scrolling check box.** System 7 and Windows
  98 always draw one arrow at each end of a bar, so it changed nothing there.
- **A package of your own that draws the Application Switcher's horizontal
  palette** has that palette's title bar on top until it sets
  `window.sideTitleBar` and draws the bar on `classicyWindowUtilitySide`.
- **A package of your own that puts both arrows at one end** offers no choice
  in the Themes tab until it lists its layouts in `scrollBar.arrows`,
  `"together"` first.

**What stays the same:**

- `System.Manager.Appearance.smartScrolling` and its action,
  `ClassicyDesktopSetSmartScrolling`, still work. Each of the two actions
  writes both fields, and `smartScrolling` is `false` for `"single"` only.
- A saved desktop loads unchanged. One with no `scrollArrows`, or one an
  earlier version has written since, is read from its `smartScrolling`, and
  one with no `folderPopups` has document windows for every folder.
