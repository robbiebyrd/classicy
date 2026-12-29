---
id: 0027-oi2
title: Core parts a Kaleidoscope scheme has and Classicy lacks
type: dsgn
status: pending
priority: "3"
created: "2026-12-29T01:43:14.617Z"
updated: "2026-12-29T15:14:20.717Z"
tags:
  - appearance
  - kaleidoscope
  - windows
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts a Kaleidoscope scheme has and Classicy lacks

## Summary

**Goal:** Classicy draws the parts a Kaleidoscope scheme has art for and the core has no place for today, as features any Appearance Package can use, so that the converter of design 0025-azx can convert them.

**Problem:** A scheme holds art for two window kinds, two more forms of the scroll bar and a second zoom box that Classicy cannot draw. The converter reports them as not converted or unused, and a host sees Platinum's look there, or nothing. The owner approved building them on 2026-12-29.

**Approach:** Each part is a change to the core that an app or a person asks for and that a package may draw. A package says in its layout that it draws a part; a package that says nothing keeps what it draws today. Platinum draws the parts as Mac OS 8.5 does. System 7 and Windows 98 say nothing, so neither changes. One implementation plan builds the parts, the pop-up window first, and its last phase teaches the converter all five.

---

# Part 1 — Design

## Current State

Read on 2026-12-29, on `main` at `e4d8e4074`. What Mac OS 8 does was read the same day from Apple's guidelines and developer documents, from articles of the time and from two published screenshots; "Considerations" names them.

- **Window kinds.** `ClassicyWindow` has `windowType`, `"document"` or `"utility"`, typed in five places: the props, the open action (twice), the window's record in the store and the window registry's entry. The record's kind is written once, when the window registers. No code compares a kind with `"document"`: every list that sorts windows by kind (the primary window, the window to restore, the taskbar's tasks, the close succession, the collapse of all windows) asks whether a window is a utility window. Platinum's document rules select a window that is neither modal nor a utility window, so a new kind class would get the document frame unless a rule leaves it out.
- **Pop-up window.** A scheme has the window type `popup-window` (its art is `-12320`, with a grow box for each top corner). The core has no window docked to an edge of the screen. A window stores its left and its top. A drag that is let go within 4 pixels of the desktop's bottom edge is outside the drag's bounds and moves nothing, as Mac OS 8.1's `DragWindow` does. Both ends of a drag call one function, `endMoveGesture`. The Finder's folder window passes no kind. Its View menu holds "View as Icons", "View as List", a divider and "Reset Column Positions"; a folder's view is stored by path in the Finder's data, and `ClassicyAppFinderPathsMoved` carries each per-folder value to a folder's new path.
- **Mac OS 8's pop-up window.** The View menu has a command for a window and one for a pop-up window, and a window dragged to the bottom of the screen becomes a pop-up window too, the drag showing the shape of a tab. A closed pop-up window is a tab on the screen's bottom edge, with the folder's icon and its name in bold. A click on the tab opens it and a click again closes it; an open one closes by itself at a click on the desktop or a switch to another program. An open one has the tab on its top edge, a thin frame, no title bar and no close, zoom or collapse box; it has no grow box at the bottom right and a resize handle in each top corner. Dragging the tab up off the bottom makes it a window again. A dragged icon held over a closed tab opens it.
- **Side-titled utility window.** A scheme has the window types `side-floating-utility-window` and `collapsed-side-utility`. The core's utility window has its title bar on top. One window already has the bar down its left side: the Application Switcher's horizontal palette. The core's Application Switcher stylesheet makes it, with rules keyed on the palette's own class: the window becomes a row, the bar a column of the utility bar's width, with the close box at its top, the drag area between, and the zoom and collapse boxes at its bottom. Platinum narrows and places that bar from a Mac OS 8.5 capture (ten columns, the collapse box's two lines turned), Windows 98 undoes it with rules of its own, and System 7 never draws the palette. The window's own measures assume a bar on top: the smallest size, the title bar's depth, the fallback for the content's rectangle, and the collapsed size (a height).
- **Small scroll bars.** A scheme has 22 small forms (ids -8270 to -8249), 11 pixels thick against 16. The core draws one thickness, the theme's `window.scrollbarSize` (17 in Platinum, 16 in System 7, 13 to 32 in Windows 98), and it already narrows the bars of a utility window: `.classicyWindowUtility` sets `--window-scrollbar-size` to the window's padding plus its border, 7 pixels under Platinum's numbers. System 7 relies on that rule, Windows 98 undoes it, and Platinum has no rule for it. `ClassicyScrollArea` has no size prop. The scroll area's code reads the drawn bar's thickness, never the variable.
- **Arrow layouts.** Smart Scrolling exists. `System.Manager.Appearance.smartScrolling` is a global preference, on by default, set by `ClassicyDesktopSetSmartScrolling` from a check box on the Appearance control panel's Themes tab. When it is off the desktop's root has the class `classicyDesktopSplitArrows`. Platinum alone draws it: both arrows at the bottom or right end by default, one at each end under that class. System 7 and Windows 98 have no rule for it, so the check box does nothing under them. A bar has two arrows, named by the direction they scroll; the pressed and the disabled state are kept per direction. A scheme's double-headed form (ids -8284 to -8281 and -8276 to -8273) is a pair of arrows at each end. The control panel's Options tab holds a package's numeric knobs only.
- **Zoom box.** A window has `zoomMode`: `"full"`, `"horizontal"` or `"vertical"`. Only the function that works out the zoomed rectangle reads it; it reaches no class and no attribute, and every package draws one glyph. No shipped app passes it. A scheme may have "Alternate Zoom Box Widgets" (id -14329; -14297 for a utility window, -14289 for a side-titled one): four cells of the widget's size, on top a line across the box and a line down it, and under each its pressed form. Of Scriptoscope's 18 example schemes one has them (`1138`).
- **Badges.** The core has one badge, the `aliasBadge` system art. Mac OS 8.5 has four more of the same kind (shared, mounted, locked, script). A file entry records the lock (`_readOnly`) and none of the other three states.
- **What the converter does meanwhile.** Plan 0026-dxy reports the two window types as not converted and the double-headed, small and ghost scroll bar forms as unused, does not read the alternate zoom box, draws one arrow at each end of a bar whatever the preference says, leaves the bars of a utility window to Platinum, and registers the four badge pictures as system art that nothing draws.

## Decisions

- **The side-titled utility window, the pop-up window, small scroll bars, double-headed scroll bars and the alternate zoom box are built.** — The owner's ruling on 2026-12-29, after seeing what each takes.
- **The pop-up window is a window kind any app can ask for, a command in the Finder's View menu, and what a Finder window becomes when it is dragged to the bottom edge of the screen.** — The owner's ruling on 2026-12-29, asked against the kind alone and against the kind with the command: all three, as Mac OS 8 has them.
- **A utility window's scroll bars are small unless its app says otherwise, and any other window or scroll area can ask for small bars.** — The owner's ruling on 2026-12-29, asked against small bars only where an app asks.
- **The core draws three arrow layouts: one arrow at each end, a pair at one end, and a pair at each end. A package says which it draws, and a person chooses among those.** — The owner's ruling on 2026-12-29, asked against the scheme's layout alone and against a layout key with no setting.
- **The person chooses in one control on the Themes tab, which takes the place of the Smart Scrolling check box and is hidden under a package that draws one layout.** — The owner's ruling on 2026-12-29, after the research found that the check box already exists there and that the Options tab holds numeric knobs only; asked against moving the setting to the Options tab and against a second check box. It changes the first ruling's place, not its substance.
- **System 7 and Windows 98 draw their nearest own part.** — The owner's ruling on 2026-12-29, asked against art of their own for each part: a top title bar for a side-titled palette, an ordinary window for a pop-up window, the bars they draw today for small ones, and single arrows. Neither package's files change.
- **The alternate zoom box is the zoom box of a window that zooms in one direction only, and Platinum draws Mac OS 8.5's own two glyphs.** — The owner's ruling on 2026-12-29 was to build on this reading and to draw the glyphs in Platinum if a capture showed them. No shipped Mac OS 8.5 software was found with such a window, so no capture can show them. Apple's guidelines do: Figure 5-8 of the Mac OS 8 Human Interface Guidelines labels a box with one line across "Vertical" and a box with one line down "Horizontal". Assumed: that figure stands in for the capture.
- **One implementation plan builds the five parts, the pop-up window first.** — The owner's ruling on 2026-12-29, asked against one plan for each part and against the smallest part first. Its last phase teaches the converter the five parts and waits for the converter of plan 0026-dxy. The owner allowed several plans the same day if one is not enough; one is enough, since the parts share the layout schema, the reference pages and the last phase.
- **A package says it draws a part with a layout key, and a missing key keeps what the core does today.** — The hard rule on layout flags exists so that no package changes when another gains a key. Here the behavior to keep is today's: no pop-up window, a bar on top, the bars a utility window has now, one arrow layout. Platinum sets the keys, as it already sets `fileDialog.kind` and `scrollBar.listFitsBars` where System 7 has none. This is what makes the ruling on System 7 and Windows 98 hold without a line changed in either.
- **A pop-up window's kind is a prop its app controls, like any kind.** — The app passes `windowType="popup"`, and the core asks the app to change it when a drag docks or frees the window. The Finder stores it by folder, beside the folder's view. The alternative, a docked flag on the window's record, would give a window two sources for its kind.
- **A closed pop-up window is a collapsed window.** — `collapsed` is already stored, saved, announced by an event and carried by a state class. A second flag would repeat all four.
- **A pop-up window's tab sits where its package puts it on the window, and the window stays inside the desktop's width.** — Assumed: the rule by which the Finder places a tab was not found (Kaleidoscope's reference says only that the Finder decides it). A tab at a fixed place on its window needs no new stored value.
- **A pop-up window is docked by its place, not by a stored top.** — The core draws it against the desktop's bottom edge with CSS, so it stays there when the desktop is resized and no code has to follow the desktop's height.
- **The Application Switcher's horizontal palette uses the general side title bar.** — It is the one window that has it today, and Platinum's measured rules for it become the rules for every side-titled window. A second set of rules for the same bar would drift.
- **A side title bar shows no title.** — Kaleidoscope ignores a title section on a side, MacTech's figure of Platinum's eight side-titled windows shows none, and the palette passes none today.
- **Small bars get a class from the core and their thickness from the package.** — The scroll area's code reads the drawn bar, so the thickness is a matter of CSS alone. Platinum's is a knob of its own, 11 pixels. No theme variable is added to the core, so the variables of System 7 and Windows 98 stay as they are, byte for byte.
- **Small is inherited.** — A scroll area inside a small window or a small scroll area is small. A scroll area can ask for small bars and cannot ask for normal ones: only a window can say that its bars are normal, at its root.
- **The arrow choice is one more global preference beside `smartScrolling`, and the two are kept in step.** — A host or a saved state that knows only `smartScrolling` goes on working: off is one arrow at each end, on is the pair at one end. Removing the boolean would break both.
- **The layouts are named `single`, `together` and `double`.** — Apple's own names for the first two are `kThemeScrollBarArrowsSingle` and `kThemeScrollBarArrowsLowerRight`; the control panel calls the second "arrows together"; Kaleidoscope's option is "Scroll Bars have Double Arrows".
- **The two arrows of one direction press and dim together.** — The pressed state is kept per direction today. A scheme's double-headed art has one picture of the whole bar for each direction pressed, so it can show nothing else.
- **Platinum offers `together` and `single`, as Mac OS 8.5's control panel does.** — Mac OS 8.5 can draw a pair at each end, through a setting its panel does not show. Assumed: Platinum follows the panel. Offering the third layout later is one word in Platinum's layout and its rules for the two extra arrows.
- **The zoom box's direction is an attribute on the zoom box, with no layout key.** — A package with no rule for it draws what it draws today. Under a package that maximizes, `zoomMode` is ignored already, and the attribute is left out.
- **A badge is registered, and drawn only where a file entry records its state.** — The owner's ruling on 2026-12-29. Plan 0026-dxy does the registering (its sections 1.8 and 7.2): four system art keys beside `aliasBadge`.
- **The shared, mounted and script badges are not drawn, and this design adds no state for them.** — The owner's ruling on 2026-12-29: a file entry records none of the three, so their pictures stay registered and unused. Assumed: file sharing, mounting and folder scripts are features of their own, and the design of one of them draws its badge.
- **The locked badge is registered only as well, though a file entry records the lock.** — The owner's ruling on 2026-12-29, against my recommendation to draw it on the entries a person or a host locked. So this design draws no badge. Two things are known for the design that later draws it: the core sets `_readOnly` itself on four generated folders and their entries, so that design must say which locks count; and whether Mac OS 8.5's Finder draws a lock badge on a locked file was not checked.
- **A badge that is drawn one day is drawn as the alias badge is: system art laid over a corner of the icon.** — The owner's suggestion on 2026-12-29. Mac OS 8.5 itself keeps the five as badges of one kind.
- **The privilege signs and the user signs are not built.** — The owner's ruling on 2026-12-29: skip them.
- **The nine small signs (sort order, grid, keep arranged, padlocks, arrows, help) are a later update.** — The owner's ruling on 2026-12-29. Story 0266-u86 holds them.

### Rejected alternatives

- **Art of their own for System 7 and Windows 98** — Turned down by the owner: neither system had these parts, and each would need a design of its own.
- **The arrow choice on the Options tab** — The tab holds a package's numeric knobs and says "no options" for a package without any. A core setting there would mix the two and need a new kind of option.
- **A second check box beside Smart Scrolling** — Two check boxes can contradict each other.
- **A docked flag on the window's record in place of a kind** — The record would say "pop-up" while the prop said "document". The Finder would save nothing of its own, but an app could no longer tell from its props what its window is.
- **A new stored flag for an open or closed pop-up window** — `collapsed` already is that flag.
- **A stored place for the tab, apart from the window's** — It would let a tab keep its place while its window is held inside the screen, as the Finder may do. It costs a stored value and a rule nobody could confirm.
- **A theme measurement for the small thickness in the core** — It would add a variable to every package's themes, and to the saved themes of every host, for a part two packages do not draw.
- **A `normal` request on a scroll area** — It could not be kept inside a small window: the thickness is a CSS variable that the window's root sets for everything in it.
- **Extra arrows drawn with a package's pseudo-elements** — A pseudo-element cannot be pressed apart from its arrow, and the core would not know that the arrow is there.
- **Separate pressed states for the two arrows of a direction** — The scheme's art cannot draw it, and nothing was found that says Mac OS did.
- **A layout key for the zoom box's direction** — An attribute no rule reads changes nothing, so there is nothing for a package to switch off.
- **Opening a closed pop-up window under a dragged icon** — Mac OS 8 does it. It belongs to the Finder's drag and drop, which this design does not touch; it is under "Out of scope" with the other parts of Mac OS 8's pop-up window that are left out.

## Design

### Layout keys and what a missing key means

Four optional keys, in the layout schema and its type:

| Key | Values | A package that has it |
|---|---|---|
| `window.popup` | `true` | draws a pop-up window |
| `window.sideTitleBar` | `true` | draws a utility window's title bar down its left side |
| `scrollBar.small` | `true` | draws small scroll bars |
| `scrollBar.arrows` | a list of `"single"`, `"together"`, `"double"`, at least one, none twice | draws those arrow layouts; the first is the one it draws when the person's choice is not in the list |

A missing key is `false`, and a missing list is `["single"]`. Platinum sets all four: `popup: true`, `sideTitleBar: true`, `small: true`, `arrows: ["together", "single"]`. System 7 and Windows 98 set none. A converted package starts from Platinum's layout and sets its own `small` and `arrows` from the scheme's art.

Where the key is missing the core adds no class, renders no extra element and offers no command or control, so a package without it gets the same document as today.

### The pop-up window

**The kind.** `windowType` gains `"popup"`. Under a package with `window.popup` the window is a pop-up window; under any other it is a document window in every respect. The core works out this effective kind once and uses it for the root's class, the record and every rule below. The record's kind is the effective one, and the window registers again when it changes (the app changed the prop, or the person changed the package), so the lists that read the record are never stale. In those lists a pop-up window counts as a document window, except that collapsing or expanding all windows leaves it alone.

**Its place.** The root has the class `classicyWindowPopup` in place of `classicyWindowDocument`. Its bottom edge is the desktop's bottom edge, open or closed; its left is the stored left, held so that the whole window lies inside the desktop's width; its height is the stored height, held so that its top stays under the menu bar. The stored top is kept but not drawn, and is where the window returns when it becomes a document window again.

**The tab.** The title bar has no close, zoom or collapse box and spans the window's width without taking presses. The title area inside it, with the window's icon and title, is the tab: as wide as its content, placed by the package, and the only part of the bar that takes presses. A press on the tab that ends without a drag opens a closed window and closes an open one. A double click does nothing more.

**Open and closed.** Closed is `collapsed`: the window is its tab, on the bottom edge, and the rest of the root takes no presses. An open pop-up window closes when it is no longer the front window of the front app. The same rule closes one that is found open and not in front when the page loads.

**Resizing.** A pop-up window has no grow box at the package's usual corner. It has two, one in each top corner of its content, each resizing from its own corner with the resize the core already has for those corners. The bottom edge does not move.

**Moving.** As Mac OS 8.5 does it, measured on 2026-12-29 (the owner's ruling of that day: match 8.5). A closed tab dragged across slides along the edge and stays closed; dragged up or down it lifts, and let go it is an open window docked with its tab at that height, which lasts until the window closes. An open window's tab does not slide: it lifts or lowers the window. When a lifted tab reaches the height it has with the window open in full, the window comes off as a document window and follows the pointer, if its app passed `onPopupChange`; let go there, the core calls `onPopupChange(false)` and stores the place. Without the handler the window stops at its full height. A tolerance of 7 pixels across and 6 up or down tells a drag of a closed tab from a click; an open one has none.

**Docking.** A document window whose app passed `onPopupChange`, under a package with `window.popup`, docks when its drag is let go with the pointer within 20 pixels of the desktop's bottom: Mac OS 8.5's distance, measured (the owner's ruling of 2026-12-29: about 22 pixels, as 8.5). The core stores the left that centers the window on the pointer, keeps the top, calls `onPopupChange(true)` and closes the window to its tab. Under outline feedback, the outline in that band is a pop-up window's, its tab and its body. A window without the handler, and any window under a package without the key, behaves as today.

**For an app.** `windowType="popup"` alone gives a window that is always a pop-up window. With `onPopupChange(popup: boolean)` the person can free and dock it, and the app answers by changing `windowType`.

### The Finder's pop-up windows

The Finder stores `folderPopups`, the paths whose windows are pop-up windows, beside `folderViews`. `ClassicyAppFinderSetFolderPopup { path, popup }` sets or removes a path, and `ClassicyAppFinderPathsMoved` carries the value as it carries a folder's view. A folder window passes `windowType="popup"` for a path in the map, and always passes `onPopupChange`.

Under a package with `window.popup`, and not under the Windows commands, the View menu gains a divider and two items after "View as List": "View as Window" and "View as Pop-up Window", the current one marked as the views are. Neither has a keyboard equivalent, as in Mac OS 8. The second leaves the window open, docked under its place. Assumed: the wording follows the menu's own "View as Icons"; Apple's spelling was not confirmed, and the capture of the View menu that the plan takes settles the casing.

Opening a folder whose window is a closed pop-up window opens the window. Closing one (File > Close Window) closes the folder, as for any window, and the folder opens as a pop-up window the next time.

### The side-titled utility window

`ClassicyWindow` gains `titleBarSide`, `"top"` or `"left"`, read for a utility window only. With `"left"`, under a package with `window.sideTitleBar`, the root has the class `classicyWindowUtilitySide`, and the title bar shows no title text whatever `utilityTitle` says.

The core's rules for the class are the ones the Application Switcher's stylesheet has today, moved to the window's stylesheet: the window is a row, the bar a column of the utility bar's width with the close box at its top, the drag area between and the zoom and collapse boxes at its bottom, and the content fills the rest. The palette passes `titleBarSide` for its horizontal form and keeps only the rules that are its own.

Collapsed, a side-titled window is its bar: it keeps its height and loses its width, where a top-titled one keeps its width and loses its height.

The window's measures learn the side: the smallest size (the boxes stacked down the bar give the height, the bar and the grow box the width), the title bar's depth above the content (none), and the fallback for the content's rectangle (right of the bar).

Platinum's rules for the palette's bar become its rules for the class. Windows 98's rules that undo the palette's bar stay and now undo nothing, since the class is never there.

### Small scroll bars

`ClassicyWindow` gains `scrollBarSize`, `"normal"` or `"small"`; unset, it is small for a utility window and normal for any other. `ClassicyScrollArea` gains `smallBars`. A scroll area is small when it asks, or when the nearest window or scroll area around it is small.

Under a package with `scrollBar.small`:

- a small window's root has the class `classicyWindowSmallScrollBars`;
- a utility window whose app said `"normal"` has `classicyWindowFullScrollBars`, and the core's rule that narrows a utility window's bars leaves it out;
- a small scroll area's root has `classicyScrollAreaSmall`.

The package sets `--window-scrollbar-size` and the arrow's size on the first and the third class. Under a package without the key no class is added and both props do nothing: a utility window keeps the bars it has today.

Platinum gains the knob `scrollbar.smallSize`, 11 pixels, and draws the small bar with the rules of its normal bar at that thickness. The small thumb's grip has knobs of its own, 5 by 6 pixels against 7 by 8. Assumed: those two numbers are a proportion, not a measurement, since no picture of Mac OS 8.5's small bar was found; the plan looks for one and replaces them if it finds it.

So under Platinum the bars inside a utility window grow from 7 pixels to 11, and its grow box with them.

### Arrow layouts

**The preference.** `System.Manager.Appearance` gains `scrollArrows`, one of the three names. `ClassicyDesktopSetScrollArrows { arrows }` sets it and sets `smartScrolling` to whether it is not `single`. `ClassicyDesktopSetSmartScrolling` goes on working and sets `scrollArrows` to `together` or `single`. A state saved before the change has no `scrollArrows` and is read from `smartScrolling`.

**The layout drawn.** One function gives it: the person's choice when the package's list has it, else the list's first entry.

**The desktop's root.** `classicyDesktopSplitArrows` stays, from `smartScrolling`, as today. `classicyDesktopDoubleArrows` is added when the layout drawn is `double`.

**The bar.** Under `double` each bar has two more arrows: a twin of the start arrow, drawn at the far end before the end arrow, and a twin of the end arrow, drawn at the near end after the start arrow. Each scrolls as its arrow does, and is pressed and disabled with it. They are parts of their own, `scroll-arrow-start-twin` and `scroll-arrow-end-twin`, ordered by the core between the arrows and the track. Under the other two layouts they are not rendered.

**The control.** On the Themes tab a pop-up menu labeled "Scroll arrows:" takes the check box's place. It lists the layouts of the active package: "One at each end", "Both at one end (Smart Scrolling)", "Both at each end". Under a package with fewer than two it is not shown.

Platinum's look does not change: its two layouts are the ones it draws today.

### The zoom box's direction

The title bar gains a `zoomMode` prop. With `"horizontal"` or `"vertical"` the zoom box's wrapper has `data-classicy-zoom-mode` with that value; with `"full"` it has none. `ClassicyWindow` passes its own `zoomMode`, and passes `"full"` under a package whose zoom maximizes.

Platinum draws the two glyphs of Mac OS 8: for a vertical zoom one line across the whole box, for a horizontal zoom one line down it. In the 9-pixel interior of a document window's box the line has 3 pixels before it and 5 after; in the 6-pixel interior of a utility window's box, 2 and 3. That is the full glyph's line seen from the other edge, so both come from the inset the full glyph already uses, and no new number is needed. On a side title bar the glyphs are not turned. The pressed box changes its face, not its glyph, as today.

### What the other packages draw

System 7 and Windows 98 set no key. Under them a pop-up window is a document window and the Finder's View menu has no new item; a side-titled palette has its bar on top; a utility window's bars are what they are today and `smallBars` does nothing; the bars have one arrow at each end and the Themes tab shows no arrow control; a zoom box with a direction is drawn as any zoom box. No file of either package changes. The one thing a person sees change under them is that the Smart Scrolling check box, which did nothing there, is gone.

### The converter's five parts

The last phase of the plan changes `@classicy/kaleidoscope-converter`, after plan 0026-dxy has built it:

- **Pop-up window.** The window type `popup-window` is converted with the frame model of the other kinds, onto `.classicyWindowPopup`: the title group is the tab, and the scheme's two grow boxes go to the two top corners.
- **Side-titled utility window.** The types `side-floating-utility-window` and `collapsed-side-utility` are converted onto `.classicyWindowUtilitySide` and its collapsed state.
- **Small scroll bars.** A scheme with small forms sets `scrollBar.small` and draws them under the two small classes at the art's thickness; a scheme without them sets `small: false` and leaves a utility window's bars to Platinum, as plan 0026-dxy does today.
- **Double arrows.** Every converted package offers `["single", "double"]`. A scheme with double-headed forms draws them; one without draws its single arrows twice at each end, as Kaleidoscope does.
- **Alternate zoom box.** The four cells go to the two directions and their pressed states: the left column for a vertical zoom, the right for a horizontal one. Assumed: one scheme of 18 has the picture, and its left cell is the line across.

The report's rows for these parts change from "not converted" and "unused" to what each conversion gives.

### Documentation and Storybook

The reference gains the props (`windowType`'s third value, `onPopupChange`, `titleBarSide`, `scrollBarSize`, `smallBars`), the four layout keys, the two scroll bar parts, the classes and the attribute, the preference and its action, and the Finder's command. The architecture notes on windows, controls, and the Finder gain how each works. Platinum's guide and its evidence file gain the measured values. Storybook gains a story for each part under Platinum and a note on what the other packages draw.

### Error Handling

- **A package's `scrollBar.arrows` is empty, repeats a name or holds an unknown one:** the layout fails its schema, as any bad layout value does.
- **The stored `scrollArrows` is not one of the three names** (a state edited by hand): it is read as unset, and `smartScrolling` decides.
- **`ClassicyDesktopSetScrollArrows` with a bad or missing `arrows`:** ignored, as the Smart Scrolling action ignores a value that is not a boolean.
- **`ClassicyAppFinderSetFolderPopup` with no path, or a `popup` that is not a boolean:** ignored.
- **`onPopupChange` is called and the app does not change the kind:** the window stays what it was; a docked window slides to the left the pointer gave, and a freed one goes back where the move found it.
- **`titleBarSide` on a document or modal window, or `windowType="popup"` on a modal one:** ignored.
- **An untrusted action:** the new desktop action is on the guarded floor with every `ClassicyDesktop` action. The Finder's new action is routed as `ClassicyAppFinderSetFolderView` is.

### Edge Cases

- **The desktop becomes narrower than a pop-up window, or lower than its height.** The window is held at the desktop's left edge and is cut on the right, and its height is capped under the menu bar; the stored size does not change.
- **The person changes the package while a pop-up window is docked.** Under a package without the key it becomes a document window at its stored left and top; back under Platinum it is docked again, open or closed as its record says.
- **Two pop-up windows with tabs at the same place.** They overlap, the later one in front; the core does not line tabs up.
- **A pop-up window's app opens a dialog.** The pop-up window is no longer in front, so it closes to its tab.
- **A zoomed window is docked.** Docking clears the zoom, as collapsing does.
- **A side-titled window has a title and `utilityTitle`.** No title is drawn; the title still names the window for assistive technology.
- **A small scroll area inside a normal window's content.** Only its own bars, and the bars of what is inside it, are small.
- **The person chose `double` and then picks a package that does not draw it.** The package's first layout is drawn and the menu shows it; the stored choice is kept and comes back with a package that draws it.
- **A bar too short for four arrows.** The track shrinks to nothing first, as it does for two arrows today; nothing else is special.
- **A window with a zoom direction under Windows 98.** The attribute is left out, since the zoom maximizes there.

## Considerations

- **Sources:** Mac OS 8's pop-up window: Apple's Mac Help ("Using pop-up windows", a Mac OS 9 copy), The OS 8 Handbook 1.0, Low End Mac's "Uncluttered Organization" and its two screenshots, Macwelt's two tips, TidBITS of 21 July 1997. Small bars: Apple's AppearanceSample (`UtilityWindow.cp`, 11-pixel rectangles) and Kaleidoscope's K2 Scheme Reference ("11 pixels high/wide instead of the usual 16"). Arrows: Apple's Appearance Manager reference (two layouts), Macworld on Mac OS 8.5 (the third was removed from the panel late), Kaleidoscope 2.0.1's READ ME. Zoom boxes: the Mac OS 8 Human Interface Guidelines, Figures 5-7 and 5-8, which are in Platinum's `resources/`, and MacTech's "Macintosh C", chapter 4, figures 2 and 5, for the pixels. Side title bar: the same MacTech figure 5 and the repository's own capture of the horizontal palette.
- **What was not found:** whether opening an item closes a pop-up window; any shipped Mac OS 8.5 software with small scroll bars or a one-direction zoom box; where a close box sits on a side bar other than in the palette's capture.
- **Compatibility:** Every addition is optional. `windowType`'s type widens, which a host that switches over it exhaustively sees at compile time. The `smartScrolling` field and its action stay. A saved state loads unchanged. The Themes tab loses a check box and gains a menu, which a host's test that looks for the check box sees.
- **Accessibility:** The tab is the window's title area and keeps its role. The extra arrows are inside the bar, which assistive technology does not read today; the scroll area's keyboard scrolling is unchanged. The new menu items and the pop-up menu are ordinary ones.
- **Performance:** No new listener runs while nothing is dragged. A pop-up window is placed by CSS. Two more elements per bar exist only under `double`.
- **Licensing:** Kaleidoscope's two scheme documents carry a note that the `wnd#` and `cinf` structures may not be interpreted by other software without written consent. The converter reads schemes through Scriptoscope; whether that note matters for it is the owner's call, and it is not decided here.

## Testing

Tests that always run (vitest, part of `pnpm test`):

- **Schema.** Each new key's good and bad values; the three shipped layouts still parse to themselves; Platinum's layout holds the four keys and the other two packages' layouts are unchanged.
- **Pop-up window.** The effective kind under a package with and without the key; the root's class and inline place; no boxes in the bar; a click on the tab opens and closes; losing the front closes; the two corner handles resize from their corners; a slide of a closed tab, a lift to a height, coming off at the full height and a refused one; a dock at the bottom band with and without the handler; the record's kind follows the prop; collapse-all leaves it alone.
- **Finder.** The reducer's new action and the carry on a move; the View menu's items under Platinum and their absence under System 7 and under the Windows commands; the window's kind from the map; opening a folder opens its closed pop-up window.
- **Side title bar.** The class under the key and its absence without; no title text; the collapsed size; the three measures; the palette's horizontal form through the general rule, with its existing tests unchanged in what they assert about the drawn bar.
- **Small bars.** The classes for a utility window, a window that asks, a window that refuses, a scroll area that asks and one that inherits; no class under a package without the key.
- **Arrows.** The preference and both actions in step; the function that gives the layout drawn; the root's classes; four arrows under `double` and two otherwise; a twin scrolls, presses and dims with its arrow; the Themes tab's menu and its absence.
- **Zoom box.** The attribute for each mode and its absence under a maximizing package.
- **Platinum's sheet.** The compiled rules for each part, and for the zoom glyphs the line's place in both box sizes.
- **Unchanged packages.** The stylesheet tests of System 7 and Windows 98 pass without an edit to either package.

Checks that need a browser, run on demand as the repository's parity checks are: a capture of each part under Platinum beside its Mac OS 8.5 reference, where one exists.

The converter's five parts are tested as plan 0026-dxy tests its parts: unit tests on the fixture and the pixel check against Scriptoscope's drawing.

## Scope

**In scope:**

- The pop-up window: the kind, its place, tab, opening and closing, resizing, sliding, freeing and docking
- The Finder's two View menu commands and its stored pop-up folders
- The side-titled utility window, and the Application Switcher's palette on it
- Small scroll bars for utility windows and on request
- The three arrow layouts, the preference and the Themes tab's control
- The zoom box's direction attribute and Platinum's two glyphs
- Platinum's look for each part, with the captures and evidence it rests on
- The converter's five parts
- Reference, architecture notes, package guides and Storybook

**Out of scope:**

- Any change to System 7's or Windows 98's files — the owner's ruling
- Opening a closed pop-up window under a dragged icon, and a drop on a closed tab — part of the Finder's drag and drop
- Lining tabs up from left to right, a tab that takes the width of a gap, and a tab that keeps its place while its window moves — the Finder's rule was not found
- Mac OS 8.5's two sounds for a pop-up window opening and closing — the window plays the collapse and expand sounds it has
- A pair of arrows at each end under Platinum — Mac OS 8.5's panel does not offer it
- A scroll box whose size follows the arrow choice — Classicy's scroll box is proportional under every layout
- Small forms of other controls — the scheme has small scroll bars only
- A title bar on the right or the bottom — Mac OS 8 has the left side only
- The four other badges, the privilege and user signs, and the nine small signs — ruled on above; story 0266-u86 holds the small signs

## Open Questions

None. The owner answered the last one on 2026-12-29: the arrow choice is one control on the Themes tab.
