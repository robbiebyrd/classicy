# Release notes: 4.8

4.8.0 is a minor release. It adds pop-up windows, utility windows titled
down the left side, small scroll bars, a choice of scroll arrow layouts, and
a zoom box that shows which way it zooms. An app asks for a part with a
prop, and an Appearance Package declares with a layout key that it draws it.
Platinum draws them, except the pair of arrows at each end of a bar; System 7
and Windows 98 draw what they drew. A few things look or behave differently
in a host that changes nothing: read
[What changes without asking](#what-changes-without-asking) before you
upgrade. [Migration](#migration) has the steps, and says which new parts an
existing app gains from.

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

## Migration

This part is for a host or an app that already uses Classicy. Find what you
have in the table and follow its link. Run each search in your app's folder,
with your own source folder in place of `src`.

| If you have | Then | Needed? |
|---|---|---|
| Code that reads a window's `windowType` | [Handle the third kind of window](#handle-the-third-kind-of-window) | Yes |
| `useThemesTab`, or a test that clicks the Smart Scrolling check box | [Pass the Themes tab its new options](#pass-the-themes-tab-its-new-options) | Yes |
| CSS that sets the thickness of a utility window's scroll bars | [Check your utility windows](#check-your-utility-windows) | Yes, under Platinum |
| A utility window that scrolls, or that a person can resize | [Check your utility windows](#check-your-utility-windows) | Look at it once |
| A narrow list or pane that scrolls inside a document window | [Give narrow panes small bars](#give-narrow-panes-small-bars) | Recommended |
| A utility window that is one row of tools | [Turn a row of tools on its side](#turn-a-row-of-tools-on-its-side) | Recommended |
| A window that should only grow one way when it zooms | [Say which way a window zooms](#say-which-way-a-window-zooms) | Recommended |
| Your own setting for Smart Scrolling | [Offer the scroll arrow layouts](#offer-the-scroll-arrow-layouts) | Recommended |
| A window people open for a moment, many times a day | [Dock a window people open often](#dock-a-window-people-open-often) | If it fits |
| None of these | [What you can leave](#what-you-can-leave) | No |

### What you must do

Three things can break or shift in code that worked before 4.8. Upgrade, run
your type check, then go through them.

#### Handle the third kind of window

Search for every place that reads or compares the kind:

```sh
grep -rn "windowType" src
```

A `<ClassicyWindow windowType="utility">` needs no change. A `switch` that must
cover every kind, or a `Record` over the two old ones, is a compile error. A
comparison with `"document"` still compiles, but misses pop-up windows, and a
person can make one of any folder's window. Treat `"popup"` as a document
window:

```ts
// Before
const documentsBefore = listAppWindows(app).filter(
  (w) => (w.windowType ?? "document") === "document",
);

// After
const documents = listAppWindows(app).filter(
  (w) => w.windowType !== "utility",
);
```

`ClassicyWindowType` names the three kinds, for a type of your own.

#### Pass the Themes tab its new options

Only a host that builds the tab itself calls the hook. The check box's id is
gone too, so search your tests as well as your source:

```sh
grep -rnE "useThemesTab|appearance_smart_scrolling" src
```

Below, `appearance` is `System.Manager.Appearance` from the store, `layout` is
what `useClassicyAppearanceLayout()` returns, and `others` stands for the
options that did not change:

```tsx
// Before
const tabBefore = useThemesTab({
  ...others,
  smartScrolling: appearance.smartScrolling !== false,
  toggleSmartScrolling: (checked: boolean) =>
    dispatch({
      type: "ClassicyDesktopSetSmartScrolling",
      smartScrolling: checked,
    }),
});

// After
const tab = useThemesTab({
  ...others,
  scrollArrows: resolveClassicyScrollArrows(appearance, layout),
  scrollArrowLayouts: layout.scrollBar?.arrows ?? ["single"],
  setScrollArrows: (arrows) =>
    dispatch({ type: "ClassicyDesktopSetScrollArrows", arrows }),
});
```

A test that clicked `appearance_smart_scrolling` chooses from the menu
`appearance_scroll_arrows` instead. Under a package with one layout there is
neither.

#### Check your utility windows

Find them, and any CSS of yours that sizes scroll bars:

```sh
grep -rnE "windowType=.*utility|--window-scrollbar" src
```

A window with `scrollable={false}` and `resizable={false}` changes only if
something inside it scrolls. In the others, under Platinum, each scroll bar
that shows takes 4 more pixels from the contents. Most layouts have room for
that. For one that does not, make the window larger by as much:

```tsx
// Before
<ClassicyWindow
  id="inspector"
  appId={appId}
  title="Inspector"
  windowType="utility"
  initialSize={[320, 240]}
>
  {fields}
</ClassicyWindow>

// After
<ClassicyWindow
  id="inspector"
  appId={appId}
  title="Inspector"
  windowType="utility"
  initialSize={[324, 244]}
>
  {fields}
</ClassicyWindow>
```

A window in a returning visitor's saved desktop keeps the size it has there.

**If your CSS sets `--window-scrollbar-size` on a utility window**, Platinum's
scroll areas in it no longer follow, because they take `--scrollbar-small-size`.
Set both, since a package without small bars still reads the first:

```css
/* Before */
.inspector {
  --window-scrollbar-size: 9px;
}

/* After */
.inspector {
  --window-scrollbar-size: 9px;
  --scrollbar-small-size: 9px;
}
```

### What we recommend

You can upgrade without any of this. Each part shows only under a package that
draws it, and falls back as its last line says, so an app can adopt it whatever
looks its host loads.

#### Give narrow panes small bars

Under Platinum a normal bar takes 17 pixels of a pane and a small one 11. That
is worth having in a list or a detail pane up to about 250 pixels wide. Start
with the panes that use the browser's own scrolling:

```sh
grep -rnE "overflow(-?[xyXY])?: *[\"']?(auto|scroll)" src
```

Expect many matches, and change few. A `ClassicyScrollArea` with `smallBars`
gives such a pane the small size, and bars the active package draws in every
browser. Platinum already draws the browser's own bars, but not in Firefox;
System 7 and Windows 98 leave them to the browser.

```css
/* Before */
.stations {
  flex: 0 0 200px;
  min-height: 0;
  overflow-y: auto;
  padding: 8px;
}

/* After */
.stations {
  flex: 0 0 200px;
  min-height: 0;
}
.stationList {
  padding: 8px;
}
```

```tsx
// Before
<div className="stations" ref={listRef}>
  {rows}
</div>

// After
<ClassicyScrollArea
  className="stations"
  viewportRef={listRef}
  horizontal="never"
  smallBars
>
  <div className="stationList">{rows}</div>
</ClassicyScrollArea>
```

- **Take `overflow` off the class**, and keep what bounds its height. The area
  scrolls inside itself.
- **Move what lays out the contents to an element inside**: `padding`,
  `display`, `gap`, `position: relative`. The class is now on the area's
  frame, not on what scrolls. A `<ul>` that scrolled goes inside whole.
- **Move rules for the pane's children as well** (`.stations > *`,
  `.stations *`). On the frame they would reach the area's own parts, and a
  `flex` or `overflow` there breaks its scrolling.
- **Give `viewportRef` a ref that reads or sets `scrollTop`.** `ref` is the
  frame. `onScroll` stays where it is.
- **Write `overflow-y: scroll` as `vertical="always"`.**

For a small document window that scrolls as a whole, set
`scrollBarSize="small"` on the window. In a utility window you need neither
prop: every `ClassicyScrollArea` there is small already.

*Leave as it is:* a wide pane, a surface you drag on or draw in, and anything
outside the desktop, which no package draws.

*Without small bars* the area has the package's normal bars.

#### Turn a row of tools on its side

A palette that is one row of buttons spends a strip of its height on a title
bar. With the bar down the left side it is shorter, and collapses to a strip as
tall as the row:

```tsx
// Before
<ClassicyWindow
  id="tools"
  appId={appId}
  title="Tools"
  windowType="utility"
  resizable={false}
  scrollable={false}
  initialSize={[0, 0]}
>
  {tools}
</ClassicyWindow>

// After
<ClassicyWindow
  id="tools"
  appId={appId}
  title="Tools"
  windowType="utility"
  titleBarSide="left"
  resizable={false}
  scrollable={false}
  initialSize={[0, 0]}
>
  {tools}
</ClassicyWindow>
```

Let the contents size the window, as `initialSize={[0, 0]}` does here. In a
window of a fixed width the bar takes its 10 pixels (Platinum's) from the
contents. Keep `title`: it still names the window.

*Leave as it is:* a palette of several rows, one whose title a person must
read, and one with a `header`.

*Without side title bars* the bar is on top, as now.

#### Say which way a window zooms

A list with fixed columns gains nothing from more width. If you hold the width
with `idealSize`, or zoom one way in `onZoomBox`, use `zoomMode` instead. It
keeps the width the person chose, and the zoom box shows the direction. Find
the candidates with `grep -rnE "idealSize|onZoomBox" src`.

```tsx
// Before
<ClassicyWindow
  id="log"
  appId={appId}
  title="Log"
  idealSize={[320, "100%"]}
>
  {lines}
</ClassicyWindow>

// After
<ClassicyWindow id="log" appId={appId} title="Log" zoomMode="vertical">
  {lines}
</ClassicyWindow>
```

Use `"horizontal"` for a timeline or a strip. A window that already sets
`zoomMode` needs nothing.

*Without a drawing for it* the window zooms the same way from the usual zoom
box. Under a package whose zoom box maximizes, it fills the desktop.

#### Offer the scroll arrow layouts

A Smart Scrolling switch on your own settings screen still works. But it
changes nothing under a package with one layout, and it cannot choose a pair of
arrows at each end. Find it with `grep -rni "smartScrolling" src`, and offer
what the active package draws:

```tsx
// Before
function SmartScrollingSwitch() {
  const appearance = useAppManager((s) => s.System.Manager.Appearance);
  const dispatch = useAppManagerDispatch();
  return (
    <ClassicyCheckbox
      id="smart_scrolling"
      label="Smart Scrolling"
      checked={appearance.smartScrolling !== false}
      onClickFunc={(checked: boolean) =>
        dispatch({
          type: "ClassicyDesktopSetSmartScrolling",
          smartScrolling: checked,
        })
      }
    />
  );
}

// After
const ARROW_LABELS: Record<ClassicyScrollArrows, string> = {
  single: "One at each end",
  together: "Both at one end",
  double: "Both at each end",
};

function ScrollArrowsMenu() {
  const appearance = useAppManager((s) => s.System.Manager.Appearance);
  const layout = useClassicyAppearanceLayout();
  const dispatch = useAppManagerDispatch();
  const layouts = layout.scrollBar?.arrows ?? [];
  if (layouts.length < 2) return null;
  return (
    <ClassicyPopUpMenu
      id="scroll_arrows"
      label="Scroll arrows:"
      options={layouts.map((value) => ({ value, label: ARROW_LABELS[value] }))}
      selected={resolveClassicyScrollArrows(appearance, layout)}
      onChangeFunc={(e) =>
        dispatch({
          type: "ClassicyDesktopSetScrollArrows",
          arrows: e.currentTarget.value,
        })
      }
    />
  );
}
```

*With one layout* there is nothing to choose, so this menu is not drawn.

#### Dock a window people open often

A pop-up window suits something a person opens, uses and puts away many times:
a folder, a set of bookmarks, a scrapbook. Keep the kind in your own state, so
that a person can also pull the window off the edge and dock it again:

```tsx
// Before
function Bookmarks() {
  return (
    <ClassicyWindow id="bookmarks" appId={appId} title="Bookmarks">
      {bookmarks}
    </ClassicyWindow>
  );
}

// After
function DockableBookmarks() {
  const [popup, setPopup] = useState(true);
  return (
    <ClassicyWindow
      id="bookmarks"
      appId={appId}
      title="Bookmarks"
      windowType={popup ? "popup" : "document"}
      onPopupChange={setPopup}
    >
      {bookmarks}
    </ClassicyWindow>
  );
}
```

Save the kind with your app's own data if it should outlive the page. The tab
has no close box, so give the app a Close Window command.

*Do not use it for:*

- **an app's main window**, or one watched while working elsewhere, such as a
  chat, a player or a monitor: it closes to its tab as soon as another window
  comes to the front;
- **a window that opens dialogs or palettes of its own**, which close it in the
  same way;
- **a message a person must see** until they close it.

*Without pop-up windows* it is a document window, so set `closable`,
`resizable` and `initialPosition` as you would for one.

### What you can leave

Apart from what is listed above, a document window or a `ClassicyScrollArea`
is drawn as it was until you ask for a new part. No button, menu, list, field or
dialog has a new or changed prop, so leave those as they are. A host that
dispatches `ClassicyDesktopSetSmartScrolling`, or sets `smartScrolling` in its
`defaultState`, can go on doing so.
