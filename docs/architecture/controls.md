# Controls

Balloon Help, schema-driven forms, split views and Classicy's own scroll bars.

Read this when you touch one of those controls or a scrolling area.

### Balloon Help

`ClassicyBalloonHelp` is a Mac OS 8-style tooltip component. Wrap any element with it to show a speech-bubble tooltip after a delay:

```tsx
<ClassicyBalloonHelp content="Click to open" title="Open File" position="top-left">
  <ClassicyButton>Open</ClassicyButton>
</ClassicyBalloonHelp>
```

- `position`: one of `top-left | top-center | top-right | bottom-left | bottom-center | bottom-right` (default `top-left`)
- `delay`: hover delay in ms before balloon appears (default `600`)
- Rendered via a React portal into `#classicyDesktop` so it is never clipped by parent overflow
- The wrapper is `position: relative; display: inline-block`. If that would break your layout (e.g. an absolutely positioned element), use the `useClassicyBalloonHelp(ref, config, options?)` hook instead — it returns `{ handlers, balloon }` to spread onto an element you already own, adding no DOM. `ClassicyDesktopIcon` does this. `options.force` shows it even while balloon help is off (a tooltip: the taskbar's cut-short window titles).
- Globally disabled by `System.Manager.Desktop.disableBalloonHelp` (Zustand store). Toggle with event `ClassicyDesktopSetBalloonHelp` — e.g. `dispatch({ type: 'ClassicyDesktopSetBalloonHelp', disableBalloonHelp: true })`
- Placement is the active package's `layout.balloonHelp.placement`: `anchor` (default; Platinum, System 7) as above; `pointer` (Windows 98's ToolTip) opens once the pointer rests on the anchor for the delay, at the pointer (`classicyBalloonHelpPointerBelow`, the package offsetting it under the cursor; above the anchor, `classicyBalloonHelpPointerAbove`, at the desktop's bottom; moved left at its right edge), no tail, hidden by a press until the pointer leaves. The hook follows the pointer with listeners on the anchor element itself, so `handlers` keeps its keys and never overrides the anchor's own mouse handlers (`resolveBalloonPointerPlacement`).

### Schema-Driven Forms

`ClassicySchemaForm` (`SystemResources/SchemaForm/`) renders a nested zod object; the Screen Saver options and the Appearance Manager's Options tab both use it. The Appearance Manager has eight tabs (Themes, Packages, Options, Desktop, Colors, Fonts, Metrics, Sound); measurements write through `ClassicyDesktopChangeMetric` (`metricKey` or `{ family, key }`), everything else through `ClassicyDesktopChangeAppearanceOption { path, value }`. The Themes tab's Interface scale pop-up writes the whole-interface scale factor (`System.Manager.Desktop.uiScale`, 1–1.5, default 1) through `ClassicyDesktopChangeUiScale`; the desktop root (`#classicyDesktop`) is drawn at that CSS `zoom` so everything grows together, and it is published as `--classicy-ui-scale`. Window dragging divides pointer travel by the scale so it still tracks the pointer (`classicyActiveUiScale`, `Desktop/ClassicyUiScale.ts`); #365.

### Split Views

`ClassicySplitView` (`src/SystemFolder/SystemResources/SplitView/`) is a
resizable container splitting two or three content areas along one axis:

```tsx
<ClassicySplitView direction="horizontal" defaultSizes={[30, 70]} onResizeCommit={saveSizes}>
  <Sidebar />
  <Content />
</ClassicySplitView>
```

- `direction` (`"horizontal"` default = side-by-side), `minPaneSize` (px,
  default 48), `defaultSizes` (percentages, normalized to 100; equal split
  when the length doesn't match the pane count).
- Max **3 panes** per component (extras dropped with a dev warning) — nest a
  split view inside a pane to combine directions.
- Sizes are uncontrolled after mount. `onResize` fires per drag step;
  `onResizeCommit` fires once per gesture (mouse release, a lost pointer
  stream, or arrow-key release) — persist there and feed the saved sizes
  back as `defaultSizes`.
- The divider follows the ARIA window-splitter pattern (`role="separator"`,
  focusable, arrow keys nudge by 1%) and uses the same document-level drag
  listener idiom as `ClassicyWindow`; it carries `dragging` while it moves
  (Windows 98 draws the halftone split bar). Pure resize math is exported as
  `computeSplitViewSizes` for tests.
- `splittable` (two panes; WIG Ch.6 "Splitting Windows", HIG7 pp.170-172):
  dragging the divider to either end of the view (within its thickness,
  `classicySplitViewClosingPane`) or double-clicking it (the smaller pane)
  closes that pane, kept mounted with `collapsed`; the other pane keeps its
  bar along the split (`always`) with a split box (`classicySplitViewSplitBox`,
  in the bar's `barAccessories`) at the closed pane's end, dragged out to
  reopen, double-clicked to reopen where the split last was.
  `defaultClosed`, `onSplitChange(closed | null)`. `commandsRef`'s `split()`
  is the WIG's Split command (a closed split opens in the middle; the
  divider takes focus, arrows move it, Enter sets, Escape restores),
  `removeSplit()`, `isSplit()`. No bundled app splits a view: stories only.

### Scroll Bars

Classicy draws its own scroll bars: `ClassicyScrollArea`
(`src/SystemFolder/SystemResources/ScrollArea/`) keeps a native scroller (the
viewport, `overflow: auto`, its own bars hidden by `scrollbar-width: none` and
`::-webkit-scrollbar`) and draws each bar beside it as `data-classicy-part`
parts the package styles (`scrollbar` > `scroll-arrow-start`, `scroll-track`,
`scroll-arrow-end`, `scroll-thumb`; `scroll-corner`), so a package draws them
in every browser (Firefox now shows Platinum's full bars).

- States: `inactive` (root, bars, corner) from `ClassicyWindowActiveContext`
  (`ClassicyWindow` provides it) or the `inactive` prop (`ClassicyTree`, an
  unscrolled `ClassicyTable` and `ClassicyIcon` emit it on their roots from
  the same context, a list box's and a scrolling table's root being a scroll
  area's; only Windows 98 reads it there); `fits` on a bar whose
  axis has nothing to scroll (no thumb); `pressed` on a held arrow or track;
  `dragging` on the thumb; `disabled` on an arrow at the end of its travel
  (`classicyScrollAxisEnds`: the start arrow while the axis is scrolled to 0,
  the end arrow while it is at its maximum, within a pixel, both while the
  axis fits), from the measurement that sets `fits` and the thumb, so on
  every scroll; WIG Ch.6 "Scroll Arrows" (p.87) asks the application to
  disable that arrow, Windows 98 embosses it, and Platinum and System 7 read
  it not at all (a press there scrolls nothing, as before).
- Arrow layouts: the person's choice is
  `System.Manager.Appearance.scrollArrows` (`single`, `together`, `double`),
  beside the older boolean `smartScrolling`. Each of the two actions
  (`ClassicyDesktopSetScrollArrows`, `ClassicyDesktopSetSmartScrolling`)
  writes both fields, so a host that reads the boolean keeps working:
  `smartScrolling` is `false` for `single` only. The default state has no
  `scrollArrows`, and neither has a state saved before the preference;
  `classicyScrollArrowsChoice` (`ClassicyScrollArrows.ts`) then reads the
  boolean, as it does for a stored name it does not know and where the two
  fields disagree. A version from before the preference changes the boolean
  alone (a rollback, or desktop state sync with one), so the boolean is the
  later answer; it can say no more than `single` or not, so off is `single`
  and on, beside a stored `single`, is `together`. The rule is applied where
  the choice is read, not where a state is loaded, so it holds however the
  state arrives, and nothing is written back: the next choice made puts the
  fields in step. A host's `defaultState` that names `scrollArrows` alone is
  no such state: it gets the `smartScrolling` that goes with it as it is
  applied (`withForkedSeedTheme`), or the default `true` would overrule a
  seeded `single`. Read the choice with this function, never the field alone.
  `resolveClassicyScrollArrows(appearance, layout)` gives the layout drawn:
  the choice when the package's `layout.scrollBar.arrows` lists it, else the
  list's first, `single` without the key. It never writes the store, so a
  choice one package lacks is back under the next that has it. `together` and
  `single` differ in the package's CSS alone, by `classicyDesktopSplitArrows`
  on the desktop's root, which follows the choice (there while it is
  `single`) and not the layout drawn. Under `double` the root has
  `classicyDesktopDoubleArrows`, and each bar renders `scroll-arrow-end-twin`
  and `scroll-arrow-start-twin` between its arrows and its track. A twin needs no state of its own: a bar holds
  which direction is pressed (`start`, `end` or the track) and which ends the
  axis has reached, not which element was pressed, so an arrow and its twin
  read the same two answers and are `pressed` and `disabled` together. The
  twins shorten the track, and the other two layouts start it at different
  places; the bar reads the choice from the store itself, so any change of the
  layout drawn or of that class has its scroll area measure again.
- Behavior: arrows scroll `lineStep` and repeat while held, the track pages
  toward the pointer until the thumb reaches it (both through
  `useClassicyPressRepeat`, `LittleArrows/useClassicyPressRepeat.internal.ts`,
  which the little arrows share; while the track is held and paging it
  carries `--classicy-scroll-page-start` and `--classicy-scroll-page-length`,
  the stretch between the thumb and the arrow on the pointer's side, from
  the track's start, removed when the thumb reaches the pointer or the hold
  ends, so a package may draw that side alone, as Windows 98's inverts it;
  Platinum and System 7 read neither), the thumb drags proportionally, live, or
  on release when the package's `layout.scrollBar.thumbDrag` is `"onRelease"`
  (System 7: the thumb stays put, a `scroll-drag-outline` part follows the
  pointer and snaps back past the theme's `--scroll-bar-snap-back`, else the
  bar's thickness times `layout.scrollBar.snapBackScale` across and along;
  keys and wheel wait, Escape cancels); `layout.scrollBar.liveSnapBack`
  (Windows 98, with `snapBackScale` 8 across, 2 along, Wine's
  `point_in_scroll_rect`) snaps a live drag back the same way, the content
  returning to where the drag began until the pointer comes back; a lost pointer
  stream (`onClassicyPointerStreamLost`) ends each (an on-release drag
  scrolling nothing). Content changes are measured once a frame (rAF).
  `barAccessories` puts controls in a bar past its arrows
  (`scroll-accessory-start`/`-end` parts; a split box). The viewport is
  registered (`ClassicyScrollViewportRegistry.internal.ts`, a `WeakMap`) so
  a file drag can auto-scroll it.
  Bars are
  `aria-hidden` and never focusable; a focusable root scrolls its viewport for
  the paging keys its own handler leaves.
- Geometry follows Chromium's (`computeClassicyScrollThumb`,
  `computeClassicyScrollBars` in `ClassicyScrollAreaMetrics.ts`; the thumb's
  `min-`/`max-height` or `-width` in the package's sheet, px lengths only,
  bound its length, so equal limits make a fixed box), and each bar is nudged
  onto the device-pixel grid (`--classicy-scroll-snap-x|y`), so Platinum's
  parts (`platinum-scroll-bar-parts`, `_scrollbars.scss`, sharing the native
  mixins' declarations) draw the old native bars pixel for pixel.
  The viewport inherits the root's background color (an opaque scroller, as
  the browser rasterizes text over); an inset bevel the old scroller drew
  moves to the viewport (`classicyListBoxViewport`, …).
- Policies `vertical`/`horizontal` (`auto`/`always`/`never`), `pairBars`,
  `scrollable={false}` (clips), `renderViewport` (a `<textarea>` as the
  viewport: `ClassicyTextEditor`). Windows pass `always`/`never` from the
  area's `onOverflowChange` (both bars or none), and `always` when their
  `fitsScrollBars` prop says so (default: the package's
  `layout.scrollBar.fitsBars` for a resizable, non-utility window; Picture
  Viewer and HyperCard's card pass `false`, and Movie Player's window is
  `scrollable={false}`, never drawing bars); list boxes and
  Standard File's list keep their vertical bar too
  (`useClassicyFitsBarPolicy`), by `layout.scrollBar.listFitsBars`, else
  `fitsBars` (Platinum keeps a list's bar alone, as 8.1's List Manager
  lists do). Adopted
  by windows, list boxes, tables (`scrollable={false}` in the Finder list
  view, whose window scrolls), text editors, split-view panes, the Assistant,
  file dialogs, Drive Setup, the color picker, the PDF viewer, HyperCard
  locked fields and About This Computer. Menus have no bars: a long pop-up,
  combo box or pull-down list scrolls by indicators over its first and last
  rows (`useClassicyMenuScrollArrows`, `Menu/`, given each list's row
  selector and layer; parts `menu-scroll-up` and `menu-scroll-down`), as
  HIG7 p.78 has it. The geometry is measured on open, placement and new rows;
  a scroll reads only the extents.
- View state: `initialScroll` (`[scrollLeft, scrollTop]`, read at mount,
  finite and non-negative) is tried on each measurement until the viewport
  reaches it, the user scrolls, presses or types in the area, or two seconds
  pass, so a list still filling is restored; `onScrollSettled` reports the
  offsets 200 ms after the last scroll event when they changed (never the
  offsets put back), and once more on unmount while due.
- Small bars, only under a package with `layout.scrollBar.small`: a
  `ClassicyWindow` is small when its `scrollBarSize` says so, or when it is a
  utility window whose app says nothing; a `ClassicyScrollArea` when it has
  `smallBars` or when `ClassicySmallScrollBarsContext`
  (`ClassicyScrollBarSize.internal.ts`) is `true` around it. Each provides its
  own answer to its contents, so an area inside a small one is small without
  asking, and none can ask for normal bars there. A window provides its
  answer afresh, `false` included, modal or not, so a window opened from a
  small one takes nothing from its context, and its provider is around all it
  draws, the header and the placard included. The sizes still reach a normal
  window drawn in the page inside a small one, as a non-modal window among its
  children is: it and the areas in it have no small class, but they inherit
  the variables set on the small window's root, so their bars are drawn small,
  under `scrollBarSize="normal"` too. A modal is portaled to the desktop's
  root, so a normal one has normal bars. The answer is written as a
  class (`classicyWindowSmallScrollBars`, `classicyScrollAreaSmall`), and the
  package sets `--window-scrollbar-size` and `--window-scrollbar-arrow-size`
  on it: the core adds no variable and no size. The core also narrows a
  utility window's bars itself, to the window's padding and border
  (`.classicyWindowUtility`, `ClassicyWindow.scss`), by setting the same two
  variables on the window's root; a package without the key gets that, or
  undoes it in its own sheet, as Windows 98 does with `inherit`. A utility
  window whose app asked for normal bars is marked
  `classicyWindowFullScrollBars`, and the narrowing rule leaves it out with
  `:where(:not(.classicyWindowFullScrollBars))`: with nothing set on its root
  it inherits the theme's normal values from the desktop, so no package has to
  put them back. The `:where()` keeps the rule at one class, so a host's or a
  package's own rule still outranks it.
