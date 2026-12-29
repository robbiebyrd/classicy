[Reference index](../AGENT-REFERENCE.md) · §4

## 4. UI Component Reference

All components are exported from the package root. Shared types used
throughout:

- `ClassicyControlLabelSize = "small" | "medium" | "large"`
- `ClassicyLabelPosition = "above" | "left" | "right" | "below"`
- `ClassicyMenuItem = { id, title?, image?, imageAlt?, icon?, disabled?, checked?, mark?, isDefault?, accessKey?, mark?, description?, keyboardShortcut?, event?, eventData?, confirms?, onClickFunc?, menuChildren?, part?, balloon?, ... }` (`balloon` is `{ title?, content, position?, disabledContent? }`: a balloon beside the item while balloons are on, or, under the package's `layout.menu.itemHelp` `"statusBar"` (Windows 98; WIG Ch.12 "Status Bar Messages", pp.276-277), no balloon and `content` as the menus' status text while the item is highlighted, `disabledContent` in its place while the item is disabled (its reason, "Guidelines for Writing Status Bar Messages", p.278), shown by a `ClassicyPlacard` with `menuStatus` (§4.4, §4.5); `accessKey` is the item's access key, one character, read only under the package's `layout.menu.accessKeys` (Windows 98; under Platinum and System 7, which declare none, it is inert: nothing drawn, named or taken), its first match in the title (the key's own case first) wrapped in `<span data-classicy-part="access-key">` (in one `<span>` holding the whole title, so a flex row keeps its spaces), typed to choose the item or, on a bar's title, with Alt to open its menu ("Menu keyboard and press tracking", §4.5), and announced as the item's `aria-keyshortcuts` (`Alt+F` on a bar's title, `O` in a menu); under the package's `layout.menu.accessKeys` `"auto"` an item without one takes the first free character of its title, `""` opting it out; two items of one menu sharing a key (explicit ones) log a development `"Menu"` warning, once per set (`warnClassicyDuplicateAccessKeys`); the bundled apps' menus give Windows 98's letters through `useClassicyBundledAccessKeys()` (`Keyboard/ClassicyAccessKeys.internal.tsx`: the key while the package declares `layout.menu.accessKeys`, else `undefined`, so Platinum's and System 7's menus carry, draw and store none; File F, Edit E, View V, Help H, Special S; About A, New N, Open… O, Close and Close Window C, Save S, Save As… A, Undo U, Cut t, Copy C, Paste P, Clear l, Select All A, Delete D, Next N, Back B, Format o; Quit `""`, unmarked; WIG Appendix B Table B.5, read against Windows 98 SE's own menus); an empty `menuChildren` is a plain item unless the package's `layout.menu.emptySubmenus` is `"placeholder"`, which gives it a submenu of one dimmed "(Empty)" item, id `<id>_empty`, with no access key; `imageAlt` is the `image`'s alt text, defaulting to `title`, for an item drawn as its image alone, as the menu bar's Apple menu is (`"Apple"`) and its Help menu is when the active package registers the `helpMenuTitle` system art; an item with no `title` carries `imageAlt` as the `title` of its analytics events; `part` renders as the item's `data-classicy-part`, never a DOM `part` attribute; an item with `checked` set, `true`, `false` or `"mixed"`, renders as `role="menuitemcheckbox"` with that `aria-checked`, every other item as `role="menuitem"`, so query checkable items by `menuitemcheckbox`; `mark` (default `"check"`) makes a checkable item an option button with `"bullet"`, one choice of an interdependent group: `role="menuitemradio"` with `aria-checked` `true` or `false` (`"mixed"` reads as unchecked there, ARIA 1.2 allowing it on a check box alone) and its gutter span carrying `classicyMenuItemBullet` beside `classicyMenuItemCheck`, so a package draws the Windows Interface Guidelines' round bullet there (WIG Ch.7 "Types of Menu Items" (p.108), Figure 7.5 "Option Button") while Platinum and System 7, keyed on `.classicyMenuItemCheck.checked`, draw their check mark for either kind; `mark: "diamond"` draws the Notification Manager's ◆ in the mark column of an item that is not checked (§4.11); `isDefault: true` marks the menu's default item, the command a double-click on the selection runs, emitted as the `default` state class on the item's `<li>`, which the WIG draws in bold (Ch.7 "Types of Menu Items" (pp.108–109), Figure 7.5 "Default Item"; Ch.13 "Font and Size" (p.311)) and Platinum and System 7 read not at all. Finder's View as Icons / View as List are a `"bullet"` group, and the Trash icon's Open is its menu's default item; `description` is the item's `aria-description`; `titleClassName` draws the title's text in a `<span>` of that class, which a stylesheet can size or cut apart from the item's image: the Application menu's name, `classicyDesktopMenuAppSwitcherName`; `titleWidthSamples` reserves the widest of several labels, and the Application menu no longer passes it)
- `ClassicyIconBalloonHelp = { title?, content, position?, delay? }`

### 4.0 HTML element ⇄ Classicy component map

Inside a Classicy desktop, always prefer the Platinum-styled component over
the raw HTML element it replaces — the component brings theming (CSS
variables), UI sounds, balloon help, keyboard behavior, and store integration
for free. When you would reach for one of these elements, use the component
instead:

| Instead of raw HTML… | Use | Notes |
|---|---|---|
| `<a>` | `ClassicyLink` | renders a real `<a>`; routes clicks through `ClassicyDesktopOpenUrl` with a `disposition` prop (§13); also takes `event`/`eventData` for internal actions |
| `<button>` | `ClassicyButton` | renders a real `<button>`. Latching/toggle/radio/popup buttons: `ClassicyBevelButton` |
| `<input type="checkbox">` | `ClassicyCheckbox` | button-shaped checkbox: `ClassicyBevelButton mode="toggle"` |
| `<input type="radio">` | `ClassicyRadioInput` | one component renders the whole group |
| `<input>` (text, password, email, url, …) | `ClassicyInput` | the `type` prop passes through to the native `<input>` |
| `<input type="number">` | `ClassicySpinner` | `ClassicyLittleArrows` is the bare stepper without the field |
| `<input type="range">` | `ClassicySlider` | |
| `<input type="file">` | `ClassicyFileInput` | inline control (host files); to pick from the Classicy file system use `ClassicyFileOpenDialog` / `ClassicyFileSaveDialog` |
| `<input type="date">` | `ClassicyDatePicker` | |
| `<input type="time">` | `ClassicyTimePicker` | |
| `<input type="color">` | `ClassicyColorPicker` | swatch control that opens `ClassicyColorPickerDialog` |
| `<textarea>` | `ClassicyTextEditor` | renders a real `<textarea>`; markdown/rich editing: `ClassicyRichTextEditor` |
| `<select>` / `<option>` | `ClassicyPopUpMenu` | ARIA combobox + listbox (no native `<select>` under the hood); single-select |
| `<select multiple>` / `<select size>` | `ClassicyListBox` | Platinum List Manager scrolling list; `selectionMode "single" \| "multi"` with ⌘-toggle / Shift-range |
| `<datalist>` (combobox/autocomplete) | `ClassicyComboBox` | editable field + pop-up arrow; filters as you type (`startsWith` \| `contains` \| off), grouped entries supported, `freeText` off = may only hold an option label |
| `<optgroup>` | `ClassicyPopUpMenu` | pass `{ groupLabel, options }` entries in `options` — titled, non-selectable groups |
| `<form>` | `ClassicyForm` | real `<form>`; navigation always prevented, HIG row/dialog layout; `ClassicyFormButtonRow` is the right-aligned Cancel/OK row |
| `<label>` | `ClassicyControlLabel` | |
| `<fieldset>` / `<legend>` | `ClassicyControlGroup` | renders a real `<fieldset>` + `<legend>` |
| `<hr>` | `ClassicySeparator` | renders a real `<hr>`; also vertical |
| `<table>` (interactive data table) | `ClassicyTable` | Platinum list view: sortable/resizable columns, Mac selection conventions; purely presentational tables can stay raw `<table>` styled with theme variables |
| `<progress>` | `ClassicyProgressBar` | adds indeterminate barber-pole / chasing arrows |
| `<meter>` | `ClassicyMeter` | native gauge semantics (`low`/`high`/`optimum` zones), themed; optional LED `segments` |
| `<output>` | `ClassicyOutput` | renders a real `<output>`; `plain` static text or `inset` result well |
| `<kbd>` | `ClassicyKbd` | renders a real `<kbd>`; takes a `shortcut` string in `parseKeyboardShortcut` syntax; `inline` glyph run (what menu items render) or `keycaps` |
| `<details>` / `<summary>` | `ClassicyDisclosure` | `ClassicyTriangle` is the bare disclosure marker |
| nested `<ul>` / `<li>` (interactive) | `ClassicyTree` | for plain static lists keep raw `<ul>` / `<ol>` |
| `<dialog>` (modal) / `window.alert()` | `ClassicyAlert` | app-specific modal dialogs: `ClassicyWindow modal`; About boxes: `ClassicyAboutWindow` |
| `<dialog>` (non-modal) | `ClassicyWindow` | |
| `<menu>` / the old `contextmenu` attribute | `ClassicyMenu`, `ClassicyContextualMenuTarget` | menu-bar items: `ClassicyMenuBarExtension` |
| `title` attribute (tooltip) | `ClassicyBalloonHelp` | |
| `<video>` / `<audio>` | `QuickTimeVideoEmbed` | `type: "video" \| "audio"` |
| `<img>` (droppable image slot) | `ClassicyImageWell` | plain static images: keep raw `<img>` |
| `<img>` + caption (icon with label) | `ClassicyIcon` / `ClassicyDesktopIcon` | |
| `<nav>` (top-level chrome) | `ClassicyDesktopMenuBar` | mounted automatically by `ClassicyDesktop` |
| a `<div>` with `overflow: auto` (a scrolling region) | `ClassicyScrollArea` | the content scrolls natively; Classicy draws the bars (the package's look, in every browser). A raw scroller still gets the package's native-bar styling where the browser allows it (Platinum: WebKit and Chromium only) |

**Classicy-only components with no HTML counterpart** (the desktop metaphor —
there is no raw element to replace): `ClassicyDesktop`, `ClassicyApp`,
`ClassicyWindowFrame`, `ClassicyTabs` (the ARIA `role="tablist"` pattern),
`ClassicySplitView` (nearest ancestor is the obsolete `<frameset>`),
`ClassicyButtonToolbar` / `ClassicyButtonToolbarGroup` (`role="toolbar"`),
`ClassicyButtonBar` (a `role="radiogroup"` of radio bevel buttons),
`ClassicyPlacard`, `ClassicyPager`, `ClassicyAssistant`,
`ClassicyCrashScreen`, `ClassicyFileBrowser`, `ClassicyBoot` /
`ClassicyStartupScreen`, and the screen savers.

**HTML with no Classicy equivalent** — use the raw element, styled with the
theme CSS variables (§8) so it follows theme changes:

- `<canvas>`, `<svg>`
- `<iframe>` — the Web Viewer is a built-in app, not an embeddable component
- Prose & sectioning: `<h1>`–`<h6>`, `<p>`, `<blockquote>`, `<pre>` / `<code>`, plain `<ul>` / `<ol>`, `<header>` / `<footer>` / `<section>` / `<article>` / `<aside>`

### 4.0.1 Vocabulary: state classes, part attributes, passthrough, layers

The class names and attributes below are the stable contract for styling
Classicy from outside (host CSS, appearance packages, end-to-end tests). They
are generated from `src/Appearance/vocabulary/ClassicyVocabulary.json` into
`ClassicyVocabulary.ts` and `_vocabulary.scss`; never hand-edit those two.

**State classes.** State is one of 16 bare classes set *beside* the
component's root class, never folded into a longer class name and never in a
`data-state` attribute (Classicy emits no `data-state` anywhere):

`active` `inactive` `disabled` `selected` `pressed` `focused` `hover`
`collapsed` `open` `dragging` `error` `default` `checked` `mixed` `expanded`
`fits`

```css
.classicyButton.pressed { … }           /* not .classicyButtonPressed */
.classicyWindow.active { … }            /* .inactive, .collapsed, .dragging, .expanded */
.classicyBevelButton.checked.pressed { … }
```

| Component (root class) | States it sets |
|---|---|
| `ClassicyWindow` (`classicyWindow`; its contents get `collapsed` too) | `active`, `inactive`, `collapsed` (shaded: WindowShade, the store's `collapsed` under every layout but `window.collapse: "minimize"`, where a minimized window carries none and is marked `classicyWindowMinimized` instead, §4.1), `dragging`, `expanded` (zoomed: the store's `zoomed`; the zoom's geometry stays inline, so no base rule reads it. Windows 98 shows Restore in place of Maximize on it, WIG Ch.6 "Maximizing Windows"; Platinum and System 7 read it not at all. Under `window.zoom: "maximize"` a zoomed window is maximized and also carries the part class `classicyWindowMaximized`, §4.1). Under `window.frameEdges: "resize"` a window whose frame sizes it carries the part class `classicyWindowSizingBorder` and draws eight corner arms, `classicyWindowFrameCorner` with `classicyWindowFrameCorner-<corner>-<h\|v>` (§4.1, "Frame-edge sizing"); no other layout emits either |
| `ClassicyWindowTitleBar` (none on its root) | its close box (`classicyWindowCloseBox`): `disabled` while `closeDisabled` draws it unavailable (with `aria-disabled="true"`; under `layout.dialog.caption: "titled"`, a modal that cannot close); its zoom and collapse boxes (`classicyWindowZoomBox`, `classicyWindowCollapseBox`): `disabled` while `zoomDisabled` or `collapseDisabled` draws one unavailable (under `layout.window.zoom: "maximize"`, the box a primary window lacks beside the one it has); only Windows 98 draws them (embossed, never pressed); its help box (`classicyWindowHelpBox`, in a `data-classicy-control="help"` wrapper, drawn only for `onHelp`: Windows' "?" caption button, which only Windows 98 draws) has no state |
| `ClassicyButton` | `default` (`isDefault`), `pressed` (`depressed`) |
| `ClassicyBevelButton` | `checked`, `pressed`, `mixed`, `disabled`, `open` (its menu or panel is showing) |
| `ClassicyCheckbox`, `ClassicyRadioInput` | `checked`, `mixed`, `disabled`, `default` |
| `ClassicyPlacard` | `pressed` (also while its menu is open), `disabled`; each row of its menu (`classicyPlacardMenuItem`): `hover` on the one row the menu tracks, the row the pointer reached or the keyboard focused last (never a pointer row and a focused row at once), which each package draws (Platinum as its menus' tracked row) |
| `ClassicyImageWell` | `selected`, `disabled` |
| `ClassicyIcon` | `selected`, `dragging`, `inactive` (while the window it is drawn in is not the active one, as below) |
| `ClassicyDesktopIcon` | `selected`, `open` (its app is open, or its folder is open in a Finder window), `dragging` |
| `ClassicyControlStrip` | `collapsed`, `dragging` |
| `ClassicyTaskbar` (none on its root) | its Start button (`classicyTaskbarStart`): `open` (the Start menu is open); each window button (`classicyTaskbarTask`): `active` (the active window's, or its app's front window under the app's dialog or palette), `collapsed` (its window is collapsed: minimized under a layout that minimizes), `pressed` (a press held on it), and the part class `classicyTaskbarTaskAttention` while its window asks for attention (`ClassicyAppRequestAttention`; never on the active button); each notification icon (`classicyTaskbarTrayIcon`): `open` (its module's surface is open) |
| `ClassicyMenu` items | `disabled`, `open`, `hover` (the row the menu tracks under the pointer: in a shown menu, a pull-down's, a submenu's, a contextual menu's, a pop-up bevel button's, the one item, enabled or dimmed, whose own row the pointer is over, never a menu bar's title; off when the pointer leaves it or the menus, when they close, and while the keyboard tracks (the root list's `focused`), "Menu keyboard and press tracking", §4.5; Platinum draws its highlight from it, never CSS `:hover`, and reads `:not(.disabled)` so a dimmed row stays plain; System 7 and Windows 98 read it not at all), `default` (the item's `isDefault`: the command a double-click runs, which Windows 98 draws bold, such as the window pop-up menu's Close, §4.1; Platinum and System 7 read it not at all) |
| `ClassicyMenu`'s root list (a menu bar's, a contextual menu's, a pop-up bevel button's: the one `<ul>` straight inside its `.classicyMenuWrapper` that a root menu draws) | `focused` while the keyboard, not the pointer, last moved the tree's tracked item (an arrow key, Home, End, a typed letter, F10), until the pointer moves; only under the package's `layout.menu.keys` `"windows"` (Windows 98: Platinum's and System 7's menus take no keyboard navigation and never carry it); select it as `:where(.classicyMenuWrapper > .focused)`. Windows 98 draws the keyboard's item from `:focus-visible` (the Hilight band); under `focused` an item under a resting pointer drops its hover highlight (Windows 98's rule; the base sheet draws no hover highlight on a menu item), and Windows 98's rule that tracks the pointer's item alone stands down, so one item is tracked at a time. A menu used with the pointer alone never carries it |
| `ClassicyTabs` tab buttons and their wrappers (`classicyTabButtonWrapper`); `ClassicyListBox` options, `ClassicyTree` nodes, `ClassicyTable` rows and sorted column header, Finder list rows, color picker crayons and modes | `selected` (plus `disabled` where an item can be disabled) |
| `ClassicyTree` (`classicyTree`), `ClassicyTable` (`classicyTableContainer`, the Finder's list included), `ClassicyListBox` (`classicyListBox`) | `inactive` while the window it is drawn in is not the active one (`ClassicyWindowActiveContext`, as `ClassicyScrollArea` reads it; outside a window, never): the tree adds it to its root, a table with `scrollable={false}` to its container, and a scrolling table's or a list box's root is its `ClassicyScrollArea`'s, which carries it already. Windows 98 draws a tree's, a list view's and the Finder's selections in ButtonFace under WindowText there, its icons unblended and with no focus rectangle (comctl32's TVS_/LVS_SHOWSELALWAYS; WIG Ch.13 "Highlighting", p.318), and keeps a list box's Hilight (user32's LISTBOX); Platinum and System 7 read it on none of these roots |
| `ClassicyTable` rows (Finder list rows included) | `focused` on the one focus row, the keyboard cursor: the row last clicked or arrowed to while it is listed, else the first selected row, else the first row; carried whether or not the list has focus, so a package rings it under the container's `:focus` (Windows 98's dotted focus rectangle; Platinum and System 7 read it not at all) |
| `ClassicyPopUpMenu` | `open`, `disabled`; while it is open, its label's root (`classicyControlLabelHolder`) and its indicator (`classicyPopUpMenuIndicator`) carry `open` too |
| `ClassicyDisclosure` (its content element) | `open` |
| `ClassicyFileInput` | `error` |
| `ClassicyInput` (the `<input>`) | `selected` (while it has focus and a selection that runs to its text's end, the whole text or its tail; the `<input>` then carries `--classicy-input-selection-start`, the selection's start in px from its text's left edge, its own scrolling included, and `data-classicy-selection` (`all` from the text's first character, `tail` from a later one), and System 7 highlights the line from there to the field's right edge, as TextEdit did: the whole line a pixel left of the text's pen position, a tail from its first character's) |
| `ClassicySlider`, `ClassicyPopUpSlider`, `ClassicyComboBox`, `ClassicyLink`, `ClassicyOutput`, `ClassicyControlLabel`, `ClassicyColorPicker` swatch, `ClassicyLittleArrows` (`classicyLittleArrows`, while both its arrows are) | `disabled` |
| `ClassicyScrollArea` (`classicyScrollArea`; each bar `classicyScrollBar` and the corner too) | `inactive` (the root, bars and corner, while its window is inactive); on a bar, `fits` (its axis has nothing to scroll: no thumb); `pressed` on a held arrow or track, `dragging` on a dragged thumb; `disabled` on an arrow at the end of its travel (the start arrow while the axis is scrolled to 0, the end arrow while it is at its maximum, within a pixel; both while the axis fits), following every scroll: the arrow the Windows Interface Guidelines have an application disable (Ch.6 "Scroll Arrows", p.87), which Windows 98 embosses and Platinum and System 7 read not at all (a press there scrolls nothing, as before) |
| `ClassicySplitView` divider (`classicySplitViewDivider`) and panes (`classicySplitViewPane`) | `dragging` on the divider from a press to its release, and through the Split command's keyboard mode (Windows 98 draws it in the halftone of a moving split bar, WIG Ch.6 Figure 6.12; Platinum and System 7 read it not at all); `collapsed` on a `splittable` view's closed pane, kept mounted and not drawn (`display: none` in the base sheet) |

Not every declared state has a component row above:

- `active` and `inactive` are set by `ClassicyWindow`, from the window
  manager's focus rather than a prop: the focused window (and every modal) is
  `active`, every other open window `inactive`. `ClassicyScrollArea` sets
  `inactive` on its root and bars from the window it is drawn in (through
  `ClassicyWindowActiveContext`), unless its `inactive` prop says otherwise;
  `ClassicyTree`, an unscrolled `ClassicyTable` and `ClassicyIcon` set it on
  their roots from the same context (the table above).
- `hover` is set by `ClassicyMenu` on the row its menu tracks under the
  pointer (the table above), and by no other component: elsewhere Classicy
  styles hover and focus with the `:hover` and `:focus-visible`
  pseudo-classes, and an expanded disclosure or menu is `open`. A package
  or host may add it to another component itself (through `className`),
  knowing Classicy never toggles it there; no base rule reads it. `focused` is set
  by `ClassicyTable` on its one focus row, and `expanded` by `ClassicyWindow`
  while it is zoomed (both above); no base rule reads either, Windows 98
  reads both.

`aria-*` attributes are still emitted alongside (for example `aria-expanded`
on the Control Strip tab and `aria-pressed` where it applies); style the
class, not the ARIA attribute.

From TypeScript, build a state string with `classicyStateClasses`, keyed by
`CLASSICY_STATE` (type `ClassicyState`). It returns the true states in
vocabulary order, so the same input always yields the same string:

```ts
import { CLASSICY_STATE, classicyStateClasses } from '@classicy/classicy'

CLASSICY_STATE.pressed                                  // "pressed"
classicyStateClasses({ pressed: true, active: true })   // "active pressed"
```

`CLASSICY_COMPONENT` (type `ClassicyComponentName`) maps each component name
to its root class (`CLASSICY_COMPONENT.Button === "classicyButton"`,
`CLASSICY_COMPONENT.Tabs === "classicyTabContainer"`).

From SCSS, `@use "@classicy/classicy/scss/vocabulary"` (the `./scss/*` export points at
`src/Appearance/vocabulary/`) and write state selectors through
`classicy-state()`, which returns `.<state>` and fails the Sass compile for any
name not in `$classicy-states`:

```scss
@use "@classicy/classicy/scss/vocabulary" as v;

.classicyButton#{v.classicy-state(pressed)} { … }   // .classicyButton.pressed
.classicyButton#{v.classicy-state(bogus)} { … }     // compile error: "classicy-state: unknown state bogus"
```

Classicy's own single-state rules are written `:where(.classicyButton).pressed`,
so they weigh (0,1,0), the same as the root rule they modify; a size or shape
modifier declared later still wins over them.

Upgrading from the folded class names (`classicyWindowActive`,
`classicyButtonDepressed`, `data-state`, …)? See "Migrating to the shared
vocabulary" in §5 for the full old → new table.

**Part attributes.** Parts that a skin or a test must find without relying
on Classicy's internal class names carry one of these attributes
(`CLASSICY_PART_ATTRIBUTE` holds the names of the control, role, selection
and part ones):

| Attribute | Values | On |
|---|---|---|
| `data-classicy-control` | `close`, `zoom`, `collapse`, `help` | the window title bar's control boxes (`help`: Windows' "?" box, drawn only for `ClassicyWindowTitleBar`'s `onHelp`) |
| `data-classicy-zoom-mode` | `horizontal`, `vertical` | the zoom box's `data-classicy-control="zoom"` wrapper, when the window zooms one way (`zoomMode`, §4.1); absent for a full zoom and under `layout.window.zoom: "maximize"`. Platinum draws each direction's box; System 7 and Windows 98 have no rule for it |
| `data-classicy-role` | `default`, `cancel`, `other` | every `ClassicyAlert` button (the default button, the `role: "cancel"` button, any other including Help) |
| `data-classicy-corner` | `top-left`, `top-right` | the two grow boxes of an open pop-up window (`classicyWindowResizer`), each at a top corner of its content; absent on the one grow box of any other window, whose corner is the package's (§4.1, "Pop-up windows") |
| `data-classicy-drop` | `none`, `move`, `copy`, `link` | the `.classicyDesktop` root while a file drag's outline is shown (`startClassicyFileDrag`, set at run time, under every package): Windows' drop effect under the pointer, `none` while nothing there takes the drop (a window, the menu bar, the Control Strip, a dialog, a target the drag refuses), else what the drop would do, `copy` and `link` only under the package's `layout.transfer.copyModifier` (§8); absent before the drag starts and once it ends, however it ends. No base, Platinum or System 7 rule reads it; Windows 98 draws its pointers from it (the arrow, no-drop, copy, alias) |
| `data-classicy-selection` | `all`, `tail` | a `ClassicyInput`'s `<input>` while it is `selected`: `all` when the selection starts at the text's first character (the whole text), `tail` when it starts at a later one. A tail scrolled so its first character sits at the field's left edge publishes `--classicy-input-selection-start: 0px`, as the whole text does, so this is what tells them apart (System 7 highlights a tail from its first character's pen position, the whole line a pixel left of the text's). Absent while the field is not `selected` |
| `data-classicy-part` | `apple`, `app`, `help`, `switcher`, `switcher-grip`, `extensions`, `clock`, `window-menu-bar`; `modifier-control`, `modifier-option`, `modifier-shift`, `modifier-command`; `access-key`; `scrollbar`, `scroll-arrow-start`, `scroll-track`, `scroll-arrow-end`, `scroll-arrow-start-twin`, `scroll-arrow-end-twin`, `scroll-thumb`, `scroll-corner`, `scroll-drag-outline`, `scroll-accessory-start`, `scroll-accessory-end`; `menu-scroll-up`, `menu-scroll-down`; `taskbar-start`, `taskbar-quick-launch`, `taskbar-tasks-gripper`, `taskbar-tasks`, `taskbar-pager`, `taskbar-tray`; `start-menu-banner`; `list-check`; `selection-marquee`; `zoom-rect`; `drag-outline`, `drag-outline-tab`, `grow-outline`, `grow-outline-content`, `grow-outline-grow-box` | the taskbar's regions (`ClassicyTaskbar`: the Start button, the Quick Launch toolbar, the window buttons' band's gripper (drawn while Quick Launch shows), the window buttons' list, their up/down control (drawn while they take more than one row), the status area, whose menu bar extensions' region is `extensions` and whose clock (`time.classicyTaskbarClock`) is `clock`, as the screen bar's are); the Start menu's banner (`classicyStartMenuBanner`, drawn only under `taskbar.startBanner`); the menu bar's clusters: Apple menu, each app menu title, Help, the application switcher (the Application menu's title) and its grip, the menu-bar extensions and the clock; the root of a window's own menu bar (`ClassicyWindowMenuBar`); each modifier glyph span (`classicyKbdModifier`) a `ClassicyKbd` renders (holding its name and `+` under `layout.menu.shortcutSpelling` `"names"`); the access key's character in a menu title, a menu item, a `ClassicyControlLabel` (and so a check box's or an option button's label), a `ClassicyButton` or a `ClassicyTabs` tab (`accessKey` under `layout.menu.accessKeys`, and the automatic pick under its `"auto"`, tabs excepted; Windows 98 underlines it; never rendered under Platinum or System 7, which declare no access keys); and a `ClassicyScrollArea`'s parts: each bar, its arrow toward the start (up or left) and toward the end, a twin of each while a pair is drawn at each end (below), its track, its thumb, the corner where two bars meet, the outline an on-release thumb drag moves (`layout.scrollBar.thumbDrag`, §8), and the holders of the controls a caller puts inside a bar past its arrows (`barAccessories`: `scroll-accessory-start` before the start arrow, `scroll-accessory-end` after the end one, `classicyScrollBarAccessory` with `…Start`/`…End`, ordered 5 and 35 by the base sheet; a `splittable` split view's split box); and a scrolling pop-up or combo box menu's indicators over its first and last rows (§4.3); and a `ClassicyListBox` check list's check box before each row (`list-check`, `checkboxes`, `aria-hidden`; hidden by the base sheet, drawn by Windows 98); and the selection rectangle a drag from empty space draws on the desktop and in a file browser (`classicySelectionMarquee`; on the desktop also `classicyDesktopSelect`; §7, "Selection rectangle"); and each zoom rectangle a window opening from an icon or closing back to it draws on the desktop (`classicyZoomRect`, in the `classicyZoomRects` layer; §4.1, "Zoom rectangles"); and the outline a window move draws (`drag-outline`, `classicyDragOutline`; a pop-up window's is its body's, with its tab beside it, `drag-outline-tab`, `classicyDragOutlineTab`, and the tab's place on it in `--classicy-drag-outline-tab-left` and `-width`) and the grow image a resize draws (`grow-outline`, `classicyGrowOutline`, with `grow-outline-content` and `grow-outline-grow-box` inside it), in the `classicyWindowOutlines` layer, under the outline feedback (§4.1, "Dragging, the desktop's box and the keyboard") |

```ts
document.querySelector('.classicyWindow.active [data-classicy-control="close"]')
document.querySelector('[data-classicy-role="default"]')
document.querySelector('[data-classicy-part="clock"]')
```

These parts are flex items in explicit `order`, so an Appearance Package
rearranges them with CSS `order` alone; see "Layout declarations" in §8. A
scroll bar's arrows and track are ordered 10, 20 and 30 (an arrow at either
end); Platinum orders the start arrow 25 to group both at the end (Mac OS 8's
Smart Scrolling), and back to 10 under `.classicyDesktopSplitArrows`. While
the arrow layout drawn is `double` (`layout.scrollBar.arrows`, §8, "Layout
declarations"), each bar also has two twins, so that a pair of arrows stands
at each end: `scroll-arrow-end-twin` (`classicyScrollBarArrowEndTwin`),
ordered 12, after the start arrow, and `scroll-arrow-start-twin`
(`classicyScrollBarArrowStartTwin`), ordered 28, before the end arrow. A twin
scrolls as the arrow it is named for, and is `pressed` and `disabled` with
it. Under the other two layouts the twins are not rendered.

**`className` and `style` passthrough.** Every exported component that
renders an element of its own takes `className` and `style` and applies them
to its outermost element (the exceptions, which have none, are listed below).
They are
merged, never replacing anything: `className` is appended after the root and
state classes (`<ClassicyButton className="wide">` renders
`class="classicyButton … wide"`), and `style` is spread after the component's
own inline style, so a consumer key wins over the component's own — custom
properties included — except window geometry and `zIndex`, which the window
and icon states own:

- `ClassicyWindow` keeps its stored geometry over `style`, and drops
  `zIndex` from it (the stacking band belongs to the window manager;
  `ClassicyIcon` and `ClassicyDesktopIcon` drop `zIndex` likewise). The
  dragging, resizing and inactive paint is state-owned: style it through
  `.classicyWindow.dragging` / `.inactive`, not inline.
- Custom properties a component sets on its root (the desktop's theme
  variables, `ClassicyListBox`'s visible-rows count, `ClassicyWindowFrame`'s
  width, the Control Strip's position, an icon's size) are overridden by the
  same key in a consumer `style`, as is any other inline key. On `ClassicyIcon`
  and `ClassicyDesktopIcon` a `left`/`top` in `style` overrides the drag
  position, so the icon stops following its drag.
- The active Appearance Package's decoration (§8, "Package hooks") lands on
  the component's decoration root, the element that carries its state
  classes. Where that is also the passthrough root, the decoration sits
  between the two: its class follows the state classes and comes before the
  consumer's `className` (class order has no effect on the cascade); its
  `style` follows the component's own and loses to the consumer's; its
  `data-*` attributes come before the component's own. Where the decoration
  root is another element, the two never meet, so a consumer `style` cannot
  override a package's: `ClassicyCheckbox` (decoration on
  `input.classicyCheckbox`, passthrough on `.classicyCheckboxHolder`),
  `ClassicySlider` (`input.classicySlider`; `.classicySliderTrackGroup`),
  `ClassicyInput` (`input.classicyInput`; `.classicyInputHolder`),
  `ClassicyPlacard` (`.classicyPlacard`; `.classicyPlacardHolder`),
  `ClassicyComboBox` (`div.classicyComboBox`; `.classicyComboBoxWrapper`),
  `ClassicyRadioInput` and `ClassicyListBox` while a label is shown (the
  control; the label wrapper), `ClassicyMenu` (the list `<ul>`;
  `.classicyMenuWrapper`) and `ClassicyAlert` (`div.classicyAlert`; its
  window). The table in §8 names every decoration root.
- `ClassicyMenu` has two class props. `className` and `style` follow the
  rule above and land on its outermost element, the `.classicyMenuWrapper`
  `<div>`; `navClass` names the list itself, the root `<ul>` that the menu
  frame is drawn on and the items hang from (`classicyDesktopMenu`,
  `classicyContextMenu`). Style or position the list through `navClass`
  (or `.yourWrapper > ul`), not `className`.
- With a label wrapper (`ClassicyMeter`, `ClassicyOutput`,
  `ClassicyProgressBar`, `ClassicyRadioInput`, `ClassicySlider`,
  `ClassicyListBox`), the props land on the wrapper when a label is shown and
  on the control otherwise. Dialog components (`ClassicyAlert`,
  `ClassicyAboutWindow`, the file and input dialogs, `ClassicyEmptyTrashAlert`,
  `AppleGuideWindow`, `ClassicyHelpTopics`, `FinderAboutThisComputer`,
  `FinderPreferences`, `HyperCardDialog`) forward them to their
  `ClassicyWindow`.
- Components whose root changes with their phase apply them to whichever
  root is showing: `ClassicyBootSequence` (the power-on overlay, then the
  default startup screen; a custom `bootScreen` gets neither),
  `PDFViewerDocument` (the loading and error messages, then the viewer),
  `ClassicyDesktop` and `Classicy` (`ClassicyNoAppearancePackage`
  while no Appearance Package is registered, then `#classicyDesktop`) and
  `ClassicyCrashScreen` (only the Sad Mac screen — the boundary has no element
  until a descendant throws). The built-in screen savers (Platinum's) take them through
  `ClassicyScreenSaverProps`; the screen-saver overlay passes none, so they
  matter only to a host rendering a saver itself.
- No passthrough, because there is no root element of their own:
  `ClassicyApp` and every bundled app built on it (`Finder`, `SimpleText`,
  `HyperCard`, `MoviePlayer`, `QuickTimePictureViewer`, `PDFViewer`,
  `WebViewer`, `AppleGuide`, `ClassicyScreenSaver`,
  `ClassicyApplicationSwitcher`, the control panels and
  `ClassicyControlPanels`); the providers (`ClassicyAppManagerProvider`,
  `ClassicySoundManagerProvider`, `ClassicyMenuProvider`,
  `ClassicyContextualMenuProvider`); the controllers that render nothing or
  only transient alerts (`ClassicyOpenUrlController`,
  `DriveSetupController`); and the components that render a run of sibling
  elements into their parent (`QuickTimeSeekBar`, `QuickTimeVolumeControl`,
  `ClassicySchemaForm`, `ClassicyScreenSaverConfigForm`,
  `ClassicyWindowSelfPadding`). Style the elements
  those produce
  (windows, desktop icons, controls) instead.

**Cascade layers.** Every Classicy rule is compiled into `@layer classicy.base`
and ships no `!important` (a test enforces it). The order is declared once,
first in `<head>`:

```css
@layer classicy.base, classicy.package, classicy.user;
```

- Unlayered host CSS, and every host layer declared after this statement
  (all of them, Tailwind's included), beat every `classicy.*` layer whatever
  the specificity.
- An appearance package puts its rules in `classicy.package`, so they beat
  Classicy's base rules whatever the specificity.
- Host overrides placed in `classicy.user` beat base and package, but still
  lose to any later host layer and to unlayered host CSS.

The host-side details (the reserved `classicy.base.host` sublayer for resets
that must yield to Classicy, the granular Tailwind v4 import, CSP linking) are
in §1, Cascade layers.
