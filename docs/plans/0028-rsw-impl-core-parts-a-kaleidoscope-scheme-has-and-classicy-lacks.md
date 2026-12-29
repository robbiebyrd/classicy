---
id: 0028-rsw
title: 'Core parts a Kaleidoscope scheme has and Classicy lacks: implementation'
type: impl
status: pending
priority: "3"
effort: XL
created: "2026-12-29T06:04:25.596Z"
updated: "2026-12-29T06:07:49.439Z"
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
  web:
    issue417: https://github.com/robbiebyrd/classicy/issues/417
  plans:
    - ["0027-oi2", "parent"]
    - ["0026-dxy", "depends"]
progress:
  "1":
    status: pending
  "1.1":
    status: pending
  "1.2":
    status: pending
  "2":
    status: pending
  "2.1":
    status: pending
  "2.2":
    status: pending
  "2.3":
    status: pending
  "2.4":
    status: pending
  "2.5":
    status: pending
  "2.6":
    status: pending
  "2.7":
    status: pending
  "3":
    status: pending
  "3.1":
    status: pending
  "3.2":
    status: pending
  "3.3":
    status: pending
  "4":
    status: pending
  "4.1":
    status: pending
  "4.2":
    status: pending
  "4.3":
    status: pending
  "4.4":
    status: pending
  "5":
    status: pending
  "5.1":
    status: pending
  "5.2":
    status: pending
  "5.3":
    status: pending
  "6":
    status: pending
  "6.1":
    status: pending
  "6.2":
    status: pending
  "6.3":
    status: pending
  "6.4":
    status: pending
  "7":
    status: pending
  "7.1":
    status: pending
  "7.2":
    status: pending
  "8":
    status: pending
  "8.1":
    status: pending
  "8.2":
    status: pending
  "8.3":
    status: pending
  "8.4":
    status: pending
  "8.5":
    status: pending
  "9":
    status: pending
  "9.1":
    status: pending
  "9.2":
    status: pending
---

# Core parts a Kaleidoscope scheme has and Classicy lacks: implementation

## Summary

**Goal:** The core draws the five parts design `0027-oi2` names (the pop-up window, the side-titled utility window, small scroll bars, a pair of scroll arrows at each end of a bar, and a zoom box that shows which way it zooms), Platinum draws each as Mac OS 8.5 did, and the Kaleidoscope converter turns a scheme's art for them into rules.

**Problem:** A Kaleidoscope scheme holds art for five parts the core cannot draw, so plan `0026-dxy`'s converter reports two window types as not converted and three sets of forms as unused. A host under Platinum misses the same parts of Mac OS 8.5: a Finder folder cannot be a pop-up window, a palette's scroll bars are 7 pixels thick where the system drew 11, and a window that zooms one way shows the box of one that zooms both.

**Approach:** Each part is an optional layout key, and the core writes the part's class, attribute or elements only under a package that sets the key, so System 7 and Windows 98 change in nothing. Nine phases: the keys and the Mac OS 8.5 captures; the pop-up window in the core; the Finder's commands and Platinum's look; the side-titled utility window; small scroll bars; arrow layouts; the zoom box; the converter's five parts, after plan `0026-dxy` is built; release notes and verification.

---

# Part 2 — Implementation

**Architecture:** The spec is design `0027-oi2`; read it first. This part says where each piece lives and what the sections share.

**One rule for all five parts.** `ClassicyAppearanceLayout` gains four optional keys (1.1): `window.popup`, `window.sideTitleBar`, `scrollBar.small` and `scrollBar.arrows`. A component adds a part's class or elements only when the active package's layout sets its key, read with the `useClassicyAppearanceLayout()` call the component already makes. A package that sets no key draws what it drew before this plan. The zoom box's direction needs no key: it is an attribute a package may ignore, left out where the zoom maximizes.

**The pop-up window (phases 2 and 3).** `ClassicyWindowKind.ts` gives the effective kind: `"popup"` only for `windowType="popup"` under a package with `window.popup`, else what a document window is. `ClassicyWindow.tsx` computes it once as `kind` and writes it into the store's record, sending `ClassicyWindowOpen` again when it changes, so the record always says what is drawn. No comparison in the core asks whether a window is `"document"`: each asks whether it is `"utility"`, so a pop-up window counts as a document window in every list by kind, and only collapse-all skips it. The window is placed by CSS (`bottom: 0`, `top: auto`), its stored top is kept and not drawn, and closed is the `collapsed` state it already has. Its title area is the tab: the core's sheet lets presses through the bar and takes them on `.classicyWindowTitle`, and a package places and draws it. A press on the tab that ends without a drag opens or closes; an effect closes an open one that is not the focused window of the front app. `ClassicyWindowPopup.internal.ts` holds the two pure decisions of a move: `classicyPopupMove` (slide along the edge, or come off it above 32 pixels when the app passed `onPopupChange`) and `classicyPopupDocks` (a document window let go in the 4-pixel band at the bottom of the drag's bounds). `endMoveGesture` in `ClassicyWindow.tsx` is the one function both release paths call, so sliding, freeing and docking are written once there. The Finder keeps the paths of its pop-up folders in `folderPopups`, beside `folderViews`, and its View menu gains two commands under a package with the key.

**The side-titled utility window (phase 4).** The layout of a bar down the left side exists today in the Application Switcher's sheet, keyed on the palette's class. Phase 4 moves it to the window's sheet under `classicyWindowUtilitySide`, which a utility window with `titleBarSide="left"` gets under a package with `window.sideTitleBar`; the palette then passes the prop and keeps only its own rules. Three measures that assume a bar on top ask `hasClassicySideTitleBar(el)`: the smallest size, the title bar's depth and the fallback of the content's rectangle.

**Small scroll bars (phase 5).** A window is small when its app says so, or when it is a utility window and its app says nothing. `ClassicySmallScrollBarsContext` carries the answer down, so a scroll area inside a small window, or inside a small scroll area, is small without asking. The core adds no theme variable: a package sets `--window-scrollbar-size` and the arrow's size on the two small classes, and every rule that reads them draws the small bar. The core's own rule that narrows a utility window's bars to the frame's width stays for packages without the key, and leaves out a utility window whose app asked for normal bars.

**Arrow layouts (phase 6).** The person's choice is `System.Manager.Appearance.scrollArrows`, kept in step with the older `smartScrolling` in both directions, so a saved state and every host that reads the boolean keep working. `resolveClassicyScrollArrows` gives the layout drawn: the choice when the package's list has it, else the list's first entry. Under `"double"` a bar renders a twin of each arrow; the pressed and the disabled state are kept per direction already, so a twin needs no state of its own. The Themes tab's check box becomes a pop-up menu of the package's layouts.

**The zoom box (phase 7).** The title bar writes `data-classicy-zoom-mode` on the zoom box's wrapper. Platinum's two glyphs are the full glyph's two lines, each drawn across the whole box, so they need no new number.

**The converter (phase 8).** Plan `0026-dxy` builds `@classicy/kaleidoscope-converter` with a table of parts in which these five are rows that report "not converted" or forms that report "unused". Phase 8 gives each row its conversion with that plan's own tools (the frame model, the strip and the sprite) and changes its pinned report. It runs after the sections of plan `0026-dxy` it names are built; phases 1 to 7 and 9.1 do not wait for that plan.

**Names.** Props: `windowType` gains `"popup"`; `onPopupChange`, `titleBarSide`, `scrollBarSize` on `ClassicyWindow`; `smallBars` on `ClassicyScrollArea`; `zoomMode` on the title bar. Classes: `classicyWindowPopup`, `classicyWindowUtilitySide`, `classicyWindowSmallScrollBars`, `classicyWindowFullScrollBars`, `classicyScrollAreaSmall`, `classicyDesktopDoubleArrows`, `classicyScrollBarArrowStartTwin`, `classicyScrollBarArrowEndTwin`. Parts: `scroll-arrow-start-twin`, `scroll-arrow-end-twin`. Attributes: `data-classicy-corner` (`top-left`, `top-right`) on a pop-up window's two grow boxes, `data-classicy-zoom-mode` (`horizontal`, `vertical`). Store: `scrollArrows` and `ClassicyDesktopSetScrollArrows`; the Finder's `folderPopups` and `ClassicyAppFinderSetFolderPopup`. Platinum's knobs: `scrollbar.smallSize`, `scrollbar.smallThumbGripWidth`, `scrollbar.smallThumbGripHeight`.

**Where this plan differs from the design.** (1) The design says a freed pop-up window whose app does not change its kind goes back where the move found it. The core cannot know at the release what the app will do, so this plan stores the freed place then: such a window stays on the bottom edge at the pointer's left, open. (2) The design names three measures for the side bar; this plan also gives the palette's line count the drawn side in place of its orientation (4.3). (3) The Mac OS 8.5 capture scene is added to `packages/appearance/system7/bin/capture-references.mjs`, the one capture script of the repository, which holds Mac OS 8.5's scenes already. No file of System 7's or Windows 98's sources, sheets or layouts changes.

**What can run side by side.** After 1.1, five tracks are independent: the pop-up window (1.2, phase 2, phase 3), phase 4, phase 5, phase 6 and phase 7. They meet in a few files (`ClassicyWindow.tsx` and `.scss`, the vocabulary's input, `platinum.json`, the layout pin of `ClassicyPlatinum.test.ts`, `docs/reference/04-01-windows.md`, `08-02` and `08-03`), each in a place of its own. Run one after another on one branch they never conflict; run on branches of their own they merge with small conflicts, where both sides are kept and the vocabulary's two generated files are written again by the generator.

**Tech Stack:** TypeScript, React and SCSS in the core and in Platinum; zod for the layout schema; vitest with Testing Library under jsdom for every test that always runs; Sass's `compileString` in the sheet tests, as the existing ones use it; Biome; Storybook. The Mac OS 8.5 captures come from the repository's capture script (Playwright driving an emulator on the web). Figure 5-8 is taken from the guidelines' PDF with poppler's `pdfimages` or `pdftoppm`. Phase 8 uses the stack of plan `0026-dxy`. No dependency is added.

## Constraints

- Work in a new worktree, never in the main checkout `~/classicy`: `git worktree add ~/classicy/.worktrees/core-parts -b feat/core-parts origin/main`, then `pnpm install` there. Do not switch, pull or commit in the main checkout. Every command of this plan runs from the worktree's root.
- Before each commit, `git branch --show-current` prints the branch the section is built on and `git diff --cached --stat` lists only that section's files. A commit message is the step's message followed by the session's `Co-Authored-By` line.
- No push, no pull request and no merge until the owner says so; never a forced push; the owner merges.
- Move a section to `in_progress` when it starts and to `complete` when its validation passes, with the mind-palace tools, and move its story with it (Next Steps says which story is a section's). Never edit a plan or a story as a file.
- The spec is design `0027-oi2`. Where this plan differs from it, Architecture says so and why.
- A layout key that is absent keeps what the core does without it. `packages/appearance/system7/src` and `packages/appearance/windows98/src` do not change, and neither package's layout, theme or sheet. The one file under either package this plan changes is the shared capture script `packages/appearance/system7/bin/capture-references.mjs` (1.2).
- Phase 8 changes `packages/kaleidoscope-converter`, which plan `0026-dxy` builds. Start a section of phase 8 only when the sections of that plan it consumes are complete in the branch it is built on. Phases 1 to 7 and 9.1 need nothing from that plan.
- The repository's hard rules hold for every line: no bare pixel literal and no literal color in SCSS (a theme knob, a `--window-*` variable or a `--color-*` token); no `!important`, and a state rule follows the base rule it overrides; library code logs through `classicyLog`; assets are read at render; a keyboard equivalent uses Control or Option, never Command (the two new View menu commands have none).
- Generated files are never edited by hand: the barrel `index.ts` files and the vocabulary's two outputs (`ClassicyVocabulary.ts`, `_vocabulary.scss`). `ClassicyVocabulary.json` is the generator's input and is edited; `node bin/generate-vocabulary.ts` writes the outputs. A section that adds a class, a part or an attribute lists it there in the same commit.
- A test asserts the exact value this plan gives (a size, a class, a position, a title). If the code or a capture gives another value, say so in the section's story and correct the test to the measured value; never loosen an equality into a range.
- Platinum's look comes from Mac OS 8.5: a capture in `resources/screenshots/mac-os-8.5/` or a figure of the guidelines, with a row in `EVIDENCE.md` for each value read from one. A value that is this plan's assumption (the small thumb's grip) gets a comment that says so and no row.
- `pnpm test` makes no network request. Only the capture run of 1.2 reaches the network. What a tool extracts from the guidelines' PDF goes to a new empty folder outside the repository, and only the one figure is copied in.
- Browser checks, Storybook and the capture run go one at a time, under `nice -n 15`. Stop only the servers the step itself started. Screenshots go under `.playwright-mcp/`.
- Format with `pnpm exec biome check --write` on the paths a section touched; never run `pnpm lint:fix` on the whole repository.
- American English in code, comments and documents: color, behavior, gray. In documents a feature of the framework is not described as one operating system's; Mac OS 8 is named as where a behavior comes from, and a package by name only for what it alone draws.
- Review focus: a state saved before this change (no `scrollArrows`, windows recorded as `"document"`) loads and draws as before. Pinned in 6.1 by `reads a state saved before the choice from Smart Scrolling` and in 2.1 by `writes the kind of a window that registers again`.
- Review focus: the person switches to a package without `window.popup` while a pop-up window is docked, and back. It is a document window at its stored place, then docked again. Pinned in 2.1 by `is a document window under a package without the key` and in 2.5 by `slides along the bottom edge`, which keeps the stored top.
- Review focus: a drag let go outside the desktop, or in the docking band beyond the desktop's width, neither frees nor docks. Pinned in 2.5 by `stays docked when let go outside the drag's bounds` and `docks at the bottom of the drag's bounds`.
- Review focus: a desktop narrower than a pop-up window, or lower than it. The window is held at the left edge and capped under the menu bar; the stored size is untouched. Pinned in 2.2 by `is held inside the desktop's width` and `keeps its top under the menu bar`.
- Review focus: a stored arrow layout the active package does not draw, and a stored value that is no layout at all. The package's first layout is drawn and the choice is kept. Pinned in 6.1 by `draws the package's first layout otherwise` and `reads a name it does not know as unset`, and in 6.2 by `does not mark it when the package does not draw the pair`.

## Files

| File | Change | Responsibility |
|---|---|---|
| `src/Appearance/ClassicyAppearancePackage.ts` | modify | The layout type: the four optional keys and the names of the three arrow layouts. |
| `src/Appearance/ClassicyAppearancePackageSchema.ts` | modify | The layout's schema: the four keys and their bad values. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/system7/bin/capture-references.mjs` | modify | The repository's capture script: the Mac OS 8.5 scene of the pop-up window. |
| `packages/appearance/platinum/resources/README.md` | modify | The capture index: rows for the five captures and for Figure 5-8. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts` | create | The three window kinds and the effective kind under a layout. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` | modify | The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts` | modify | The registry entry's kind, widened. |
| `src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts` | modify | The store record's window kind, widened. |
| `src/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers.ts` | modify | Helpers that take a window kind, widened. |
| `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx` | modify | The window reducer: a window that registers again writes its kind. |
| `src/Appearance/vocabulary/ClassicyVocabulary.json` | modify | The vocabulary's input: each class, part and attribute this plan adds. |
| `src/Appearance/vocabulary/ClassicyVocabulary.ts` | modify | Generated from the input; never edited by hand. |
| `src/Appearance/vocabulary/_vocabulary.scss` | modify | Generated from the input; never edited by hand. |
| `src/index.ts` | modify | The package's barrel, generated. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` | modify | The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts` | create | The two decisions of a pop-up window's move: slide or come off, and dock. |
| `docs/reference/04-01-windows.md` | modify | The window's new props and the parts "Pop-up windows" and the side bar. |
| `docs/reference/08-03-layout-declarations.md` | modify | The four layout keys. |
| `docs/reference/08-02-appearance-packages.md` | modify | The classes and attributes a package may draw. |
| `docs/architecture/windows.md` | modify | How the pop-up window and the side bar work. |
| `docs/BUILDING-APPS.md` | modify | The pop-up window and small bars for an app's author. |
| `docs/AGENT-REFERENCE.md` | modify | Named parts cited for the first time. |
| `src/SystemFolder/Finder/Finder.folderPopups.test.ts` | create | The tests of section 3.1. |
| `src/SystemFolder/Finder/FinderContext.tsx` | modify | The Finder's data and reducer: the pop-up folders. |
| `src/SystemFolder/Finder/Finder.popupWindow.test.tsx` | create | The tests of section 3.2. |
| `src/SystemFolder/Finder/Finder.tsx` | modify | The folder window's kind, the two View menu commands, opening a closed pop-up folder. |
| `docs/architecture/finder-and-files.md` | modify | The Finder's pop-up folders. |
| `packages/appearance/platinum/src/styles/components/_WindowPopup.scss` | create | Platinum's pop-up window. |
| `packages/appearance/platinum/src/styles/popupWindow.css.test.ts` | create | The tests of section 3.3. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx` | create | Stories of the pop-up window. |
| `packages/appearance/platinum/src/platinum.json` | modify | Platinum's layout keys and its small bar knobs. |
| `packages/appearance/platinum/src/styles/platinum.scss` | modify | Includes the pop-up window's mixin. |
| `packages/appearance/platinum/src/styles/components/_Window.scss` | modify | The document rules kept off a pop-up window, the side bar's rules, the zoom glyph rules. |
| `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` | modify | Its tests follow the change of section 3.3. |
| `packages/appearance/platinum/EVIDENCE.md` | modify | Rows for the pop-up window's measurements and the two zoom glyphs; the side bar's pins renamed. |
| `packages/appearance/platinum/AGENTS.md` | modify | The package's guide: the four parts it draws. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts` | create | The side bar's class name and the question the measures ask. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts` | modify | The smallest size of a side-titled window. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts` | modify | The title bar's depth: none for a side bar. |
| `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts` | modify | The content rectangle's fallback beside a side bar. |
| `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherPalette.internal.tsx` | modify | The palette passes its bar's side to the window. |
| `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss` | modify | The palette's sheet, without the side bar's layout. |
| `packages/appearance/platinum/src/styles/components/_ApplicationSwitcher.scss` | modify | The palette's own rules, without the side bar's. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx` | modify | Stories of the side-titled utility window and of the zoom directions. |
| `docs/reference/04-12-application-switcher.md` | modify | The horizontal palette as a side-titled window. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts` | create | The context that carries small bars down. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx` | modify | The scroll area: `smallBars`, its class, and the twin arrows. |
| `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts` | create | The tests of section 5.2. |
| `packages/appearance/platinum/src/styles/components/_ScrollArea.scss` | modify | The small bar's rule. |
| `src/SystemFolder/Finder/FinderOpenWith.look.test.ts` | modify | Its tests follow the change of section 5.2. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx` | modify | Stories of small bars and of the pair of arrows. |
| `docs/reference/04-04-labels-grouping-display.md` | modify | The scroll area's `smallBars`. |
| `docs/architecture/controls.md` | modify | How small bars and the arrow layouts work. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts` | create | The person's arrow choice and the layout drawn under a package. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts` | create | The tests of section 6.1. |
| `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts` | create | The tests of section 6.1. |
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts` | modify | The appearance state: the `scrollArrows` preference. |
| `src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts` | modify | The predicate of the scroll arrow action. |
| `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx` | modify | The desktop reducer: the scroll arrow action, and Smart Scrolling kept in step. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss` | modify | The twins' order in a bar. |
| `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx` | modify | The desktop's root class for a pair of arrows at each end. |
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx` | modify | The Themes tab: the scroll arrow menu in place of the check box. |
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.tsx` | modify | The control panel: the menu's wiring. |
| `docs/reference/04-components.md` | modify | The bar's twin arrows and their order. |
| `docs/reference/08-06-appearance-manager-tabs.md` | modify | The Themes tab's scroll arrow menu. |
| `docs/reference/02-store-dispatch-events.md` | modify | The scroll arrow action. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx` | modify | The title bar: the zoom direction attribute. |
| `packages/appearance/platinum/resources/screenshots/higos8/figure-5-8-zoom-boxes.png` | create | Figure 5-8 of the Mac OS 8 Human Interface Guidelines. |
| `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts` | create | The tests of section 7.2. |
| `packages/appearance/platinum/src/styles/_mixins.scss` | modify | The two zoom glyph functions. |
| `packages/kaleidoscope-converter/src/parts.ts` | modify | The converter's part table: the two window rows get their kinds. |
| `packages/kaleidoscope-converter/src/emit/frameCss.ts` | modify | The converter's frame rules: a kind titled down the left. |
| `packages/kaleidoscope-converter/src/parts/windows.ts` | modify | The converter's windows: the two new kinds. |
| `packages/kaleidoscope-converter/scripts/host/main.tsx` | modify | The converter's browser check page: the five parts. |
| `packages/kaleidoscope-converter/test/fixtureReport.test.ts` | modify | The Reference scheme's pinned report. |
| `packages/kaleidoscope-converter/src/parts/popupWindow.ts` | create | The converter's pop-up window: the tab and the two corners. |
| `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts` | create | The tests of section 8.2. |
| `packages/kaleidoscope-converter/src/sample.ts` | modify | The converter's window sampling: the tab's cells kept. |
| `packages/kaleidoscope-converter/src/parts/scrollBars.ts` | modify | The converter's scroll bars: the small forms and the pair of arrows. |
| `packages/kaleidoscope-converter/src/emit/packageFiles.ts` | modify | A converted package's registration: a part's layout merged in. |
| `packages/kaleidoscope-converter/src/parts/zoomBoxes.ts` | create | The converter's alternate zoom boxes. |
| `packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts` | create | The tests of section 8.4. |
| `packages/kaleidoscope-converter/src/parts/index.ts` | modify | The converter's list of parts. |
| `packages/kaleidoscope-converter/README.md` | modify | The converter's table of parts. |
| `packages/kaleidoscope-converter/AGENTS.md` | modify | The converter's guide. |
| `docs/APPEARANCE-PACKAGES.md` | modify | The five parts a converted package draws. |
| `docs/RELEASE-NOTES-4.8.md` | modify | The release notes. |
| `docs/UPGRADING.md` | modify | The link to the release notes. |

## Phase 1: The layout keys and Mac OS 8.5's pop-up window

### 1.1: The four layout keys

**Files:**
- Modify: `src/Appearance/ClassicyAppearancePackage.ts`
- Modify: `src/Appearance/ClassicyAppearancePackageSchema.ts`
- Test: `src/Appearance/ClassicyAppearancePackageSchema.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: In `ClassicyAppearancePackage.ts`: `export const CLASSICY_SCROLL_ARROWS = ["single", "together", "double"] as const` and `export type ClassicyScrollArrows = (typeof CLASSICY_SCROLL_ARROWS)[number]`. `ClassicyAppearanceLayout["window"]` gains `popup?: boolean` and `sideTitleBar?: boolean`; the `scrollBar` group gains `small?: boolean` and `arrows?: readonly ClassicyScrollArrows[]`. Absent, each key leaves the core doing what it does before this plan. No shipped package sets a key in this section: each part's own Platinum section sets its key.

- [ ] **Step 1: Write the failing tests** — In `ClassicyAppearancePackageSchema.test.ts`, in the describe that holds the table `window.%s takes %j and refuses %j` and its helpers `shell` and `issues`. Add two rows to that table: `["popup", [false, true], ["yes", 1, null]]` and `["sideTitleBar", [false, true], ["left", 0, null]]`. Add `it("takes scrollBar.small and refuses another value")`: `shell({ scrollBar: { small: true } })` and the same with `false` parse and keep the key; `"small"` and `1` each give one issue whose path is `["scrollBar", "small"]`. Add `it("takes a list of arrow layouts and refuses a bad one")`: `["single"]`, `["together", "single"]`, `["single", "double"]` and `["together", "single", "double"]` parse and come back in the same order; `[]`, `["single", "single"]`, `["both"]` and `"single"` each fail, and every issue's path starts with `["scrollBar", "arrows"]`. Add `it("exports the three arrow layouts in order")`: `CLASSICY_SCROLL_ARROWS` equals `["single", "together", "double"]`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL. The layout schema is a plain object that drops a key it does not know, so a good value does not come back and a bad one raises no issue; `CLASSICY_SCROLL_ARROWS` is not exported. — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts`
- [ ] **Step 3: Add the keys to the type and the schema** — In the type, each key gets a doc comment of the kind its neighbors have: what a package that sets it draws, and that an absent key keeps what the core does without it. In the schema's `window` object add `popup: z.boolean().optional()` and `sideTitleBar: z.boolean().optional()`; in its `scrollBar` object add `small: z.boolean().optional()` and `arrows`, an optional array of `z.enum(CLASSICY_SCROLL_ARROWS)` with at least one entry and a refinement that no name is there twice. The schema still ends in `satisfies z.ZodType<ClassicyAppearanceLayout>`.
- [ ] **Step 4: Run the tests and the type check** — Expected: PASS, the new tests and every test the file already had, among them `the shipped layouts` parsing to themselves; `tsc` prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts && pnpm exec tsc --noEmit -p .`
- [ ] **Step 5: Commit** — Message: `feat(appearance): layout keys for pop-up windows, side title bars, small scroll bars and arrow layouts`. — `git add src/Appearance/ClassicyAppearancePackage.ts src/Appearance/ClassicyAppearancePackageSchema.ts src/Appearance/ClassicyAppearancePackageSchema.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts`

### 1.2: Mac OS 8.5's pop-up window, captured

**Files:**
- Create: `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png`
- Create: `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png`
- Create: `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png`
- Create: `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png`
- Create: `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png`
- Modify: `packages/appearance/system7/bin/capture-references.mjs`
- Modify: `packages/appearance/platinum/resources/README.md`

**Depends on:** none

**Interfaces:**
- Produces: Five captures of Mac OS 8.5, each with a row in the capture index, and four answers written in this section's story: (1) the exact wording of the two View menu commands; (2) whether a window docked by a drop is open or closed; (3) where the tab sits on its window and what sets its width; (4) the tab's, the frame's and the two corner handles' sizes and colors. Section 3.3 draws from them. Sections 2.2 to 2.6 and 3.2 name a default for (1) to (3), and a later section that finds the capture differs corrects its test to the capture.

- [ ] **Step 1: Add the scene** — In `capture-references.mjs` add a scene named `popup` to the Mac OS 8.5 scenes, written as the scene `switcher` is (a list of steps: `seek`, `shot`, a held key, a tap), and a group of its own, `["popup"]`, at the end of `GROUPS_85`, so it runs on its own boot. Its steps: with the Finder's Macintosh HD window open and active, open the View menu and take `platinum-85-view-menu` with the menu down; choose the pop-up window command and take `platinum-85-popup-window-open`; click the desktop and take `platinum-85-popup-window-closed`; click the tab, drag it up by 150 pixels and let go, so the window is a window again; press its title bar, drag to y 478 and take `platinum-85-popup-window-drag` with the button held; let go and take `platinum-85-popup-window-dropped`. Work out each pointer position with the script's `serve` mode, as the capture index's Mac OS 8.5 section describes.
- [ ] **Step 2: Take the captures** — Expected: five PNG files of 640 by 480 in `mac-os-8.5/`, and no other file of that folder changed. The script drives an emulator on the web: if its site cannot be reached, try once more after ten minutes; if it still cannot, stop this section, say so in its story and go on with phase 2, which does not wait for it. Section 3.3 does. — `nice -n 15 node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/platinum/resources/screenshots --disk "Mac OS 8.5" --scenes popup`
- [ ] **Step 3: Read the captures and index them** — Look at each file (the Read tool shows a PNG; ImageMagick's `convert <file> -crop <w>x<h>+<x>+<y> txt:-` gives the pixels). Add one row for each to the Mac OS 8.5 table of `resources/README.md`, in the style of its rows: what the picture shows, the border box of the window and of the tab in screen coordinates, each line of the frame from the outside in with its color, the tab's fill, the place of its icon and of its title's baseline, and the box and colors of each corner handle. Write the four answers that Produces lists into this section's story with the mind-palace work log tool.
- [ ] **Step 4: Run Platinum's tests** — Expected: PASS. A test of the package that lists the capture folder or the index accepts the five new files and rows; if one names a count, raise it by five. — `pnpm --filter @classicy/appearance-platinum exec vitest run`
- [ ] **Step 5: Commit** — Message: `docs(platinum): Mac OS 8.5 captures of the Finder's pop-up window`. — `git add packages/appearance/system7/bin/capture-references.mjs packages/appearance/platinum/resources/README.md packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run`

## Phase 2: The pop-up window in the core

### 2.1: The pop-up window kind

**Files:**
- Create: `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts`
- Modify: `src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts`
- Modify: `src/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.ts`
- Modify: `src/Appearance/vocabulary/_vocabulary.scss`
- Modify: `src/index.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- Test: `src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyAppearanceLayout["window"].popup` from 1.1.
- Produces: In `ClassicyWindowKind.ts`: `export const CLASSICY_WINDOW_TYPES = ["document", "utility", "popup"] as const`; `export type ClassicyWindowType = (typeof CLASSICY_WINDOW_TYPES)[number]`; `export const isClassicyWindowType = (value: unknown): value is ClassicyWindowType`; `export function classicyWindowKind(windowType: ClassicyWindowType | undefined, layout: { window: { popup?: boolean } }): ClassicyWindowType`, which gives `"popup"` only for `"popup"` under `layout.window.popup === true`, `"utility"` for `"utility"`, and `"document"` for everything else. `ClassicyWindowProps["windowType"]`, the open action's window type (both places), `ClassicyStoreSystemAppWindow["windowType"]` and the registry entry's kind are `ClassicyWindowType`. Inside `ClassicyWindow`, `const kind = classicyWindowKind(modal && windowType === "popup" ? "document" : windowType, layout)` is what every later read uses (a modal window is never a pop-up window); the root has the class `classicyWindowPopup` in place of `classicyWindowDocument` for `kind === "popup"`; the record's kind is `kind`. The vocabulary's `Window` has the part `Popup`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindowKind.test.ts`: `it("is a pop-up window only under a package that draws one")`: `classicyWindowKind("popup", { window: { popup: true } })` is `"popup"`; with `{ window: {} }` and with `{ window: { popup: false } }` it is `"document"`; `classicyWindowKind("utility", { window: { popup: true } })` is `"utility"`; `classicyWindowKind(undefined, { window: { popup: true } })` is `"document"`. `it("knows the three kinds")`: `isClassicyWindowType` is true for each of the three names and false for `"tab"`, `undefined` and `1`. `ClassicyWindow.popup.test.tsx`, a new file with the store and dispatch mocks of `ClassicyWindow.utility.test.tsx` and the active package's layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (a package registered for the test, its layout `CLASSICY_DEFAULT_APPEARANCE_LAYOUT` with `window.popup: true` added): `it("is a document window under a package without the key")`: with `windowType="popup"` under the default layout the root has `classicyWindowDocument` and not `classicyWindowPopup`, and the `ClassicyWindowOpen` action's `window.windowType` is `"document"`. `it("has the pop-up class under a package with the key")`: the root has `classicyWindowPopup` and not `classicyWindowDocument`, and the action carries `"popup"`. `it("ignores the pop-up kind on a modal window")`: with `windowType="popup"` and `modal` under the layout with the key, the root has no `classicyWindowPopup`. `it("registers again when its kind changes")`: rendered again with `windowType="document"`, a second `ClassicyWindowOpen` carries `"document"`; rendered again with the same props, no further `ClassicyWindowOpen`. `it("leaves a pop-up window alone when every window collapses")`: with the store's state holding this app's document window and a second record whose `windowType` is `"popup"`, an Option-click on the document window's collapse box dispatches `ClassicyWindowCollapse` for the document window and none for the pop-up window; give the mocked `useAppManager` a `getState`, as the folder's existing Option-click test does. In `ClassicyWindowEventHandler.test.ts`: `it("writes the kind of a window that registers again")`: on a state whose record has `windowType: "document"`, `ClassicyWindowOpen` with `window.windowType: "popup"` leaves the record with `"popup"` and its `focused` as it was; with `window.windowType: "tab"` the record keeps `"document"`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `ClassicyWindowKind.ts` does not exist. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts`
- [ ] **Step 3: Add the kind** — Write `ClassicyWindowKind.ts`. Replace the union `"document" | "utility"` with `ClassicyWindowType` in the props, in the reducer's local type for the open action's window, in the store record and in the registry entry; run `pnpm exec tsc --noEmit -p .` and widen whatever else it names (the helpers of `ClassicyAppHelpers.ts` that take a `windowType`). No comparison changes: every one of them asks whether a window is `"utility"`, so a pop-up window counts as a document window in the primary window, the window to restore, the taskbar's tasks and the close succession. In `ClassicyWindow.tsx` compute `kind` once, after `layout` is read, and read it wherever the component read `windowType`, the open action and the root's class included. Then add `"Popup"` to `Window`'s parts in `ClassicyVocabulary.json`, in the list's order, and run the generators: the command writes the vocabulary's two generated files and the barrel `src/index.ts`, which now exports `ClassicyWindowKind.ts`; never edit either by hand. — `pnpm generate-barrels`
- [ ] **Step 4: Keep the record's kind in step** — In the reducer's `ClassicyWindowOpen`, the branch for a record that exists writes `windowType` with the flags when the action's value passes `isClassicyWindowType`. In `ClassicyWindow.tsx` an effect sends `ClassicyWindowOpen` again, with the same payload as the first, when `kind` changes after the window registered; it sends nothing on the first render and nothing when `kind` is unchanged. In `collapseOrExpandAll`, a record whose `windowType` is `"popup"` is skipped, after the check for a closed one.
- [ ] **Step 5: Run the tests and the type check** — Expected: PASS; `tsc` prints nothing. The existing test that pins the root's class string for a document window passes unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts src/Appearance/vocabulary && pnpm exec tsc --noEmit -p . && node bin/generate-vocabulary.ts --check`
- [ ] **Step 6: Commit** — Message: `feat(window): the pop-up window kind`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts src/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts src/Appearance/vocabulary src/index.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts`

### 2.2: A pop-up window's place and its tab

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

**Depends on:** 2.1

**Interfaces:**
- Consumes: `kind` from 2.1.
- Produces: A pop-up window's root is drawn with `bottom: 0` and `top: auto`; its left is the stored left held inside `[0, desktop width - window width]`; its `max-height` keeps its top under the menu bar. Its title bar has no control box. The core's sheet lets presses through the bar and takes them on `.classicyWindowTitle`, the tab.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, under the layout with the key, the record at position `[110, 110]` and size `[350, 200]`, the desktop's box stubbed 800 by 600 as `ClassicyWindow.dragBounds.test.tsx` stubs it. `it("rests on the desktop's bottom edge")`: the root's inline `bottom` is `0px`, its `top` is `auto` and its `left` is `110px`. `it("is held inside the desktop's width")`: with the stored left 700 the inline `left` is `450px`; with the stored left -40 it is `0px`; with the desktop 300 wide it is `0px`. `it("keeps its top under the menu bar")`: the inline `max-height` is `calc(100% - <the menu bar's height>px)`, the height the test's theme gives. `it("draws no box in its bar")`: with `closable`, `zoomable` and `collapsable` left at their defaults, the title bar holds no `[data-classicy-control]`. `it("places a document window as before")`: with `windowType="document"` the root's inline `top` is `110px` and it has no inline `bottom`. `ClassicyWindow.popup.scss.test.ts`, which compiles `ClassicyWindow.scss` as `ClassicyWindow.resizer.test.ts` does: `it("lets presses through the bar and takes them on the tab")`: a rule whose selector holds `.classicyWindowPopup` and ends in `> .classicyWindowTitleBar` declares `pointer-events: none`; one that ends in `.classicyWindowTitle` under it declares `pointer-events: auto` and `flex: 0 1 auto`. `it("lets presses through a closed pop-up window but for its tab")`: `.classicyWindowPopup.collapsed` declares `pointer-events: none`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the root has an inline `top` of `110px`, the bar has three boxes, and the sheet has no rule for the class. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`
- [ ] **Step 3: Place the window** — In the `ws` memo, where `holdClassicyWindowPosition` holds a window in the pointer's reach, a pop-up window's position is instead `[Math.max(0, Math.min(left, desktop.width - width)), top]`, with the desktop box and the window width that memo already reads: the stored top passes through untouched. In `windowStyle`, for `kind === "popup"`: `top: "auto"`, `bottom: 0`, and in place of the two caps `maxHeight` as the test gives it, with the `menuBarHeight` the component already holds, and `maxWidth: "100%"`. A closed pop-up window drops its inline height as any shaded window does.
- [ ] **Step 4: Empty the bar and write the rules** — For `kind === "popup"` the title bar gets no `onClose`, `onZoom`, `onZoomKeys`, `onCollapse`, `onHelp` and `onTitleDoubleClick`, and `false` for the three `Disabled` props. In `ClassicyWindow.scss`, after the utility window's rules: the three rules the tests name, on `.classicyWindow.classicyWindowPopup`. They hold no size and no color.
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the folder. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 6: Commit** — Message: `feat(window): a pop-up window rests on the desktop's bottom edge behind its tab`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

### 2.3: Opening and closing a pop-up window

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Depends on:** 2.2

**Interfaces:**
- Consumes: `kind` from 2.1; the bar without boxes from 2.2.
- Produces: A press on a pop-up window's tab that ends on the tab without becoming a drag dispatches `ClassicyWindowExpand` for a closed window and `ClassicyWindowCollapse` for an open one, through `setCollapse`, whatever `collapsable` says. An open pop-up window that is not the focused window of the front app collapses itself.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, under the layout with the key. `it("opens a closed pop-up window at a click on its tab")`: with the record `collapsed: true`, a `mouseDown` and a `mouseUp` on `.classicyWindowTitle` with no move between dispatch one `ClassicyWindowExpand` for the window. `it("closes an open one at a click on its tab")`: with `collapsed: false` and the window focused in the front app, the same press dispatches one `ClassicyWindowCollapse`. `it("opens and closes whatever collapsable says")`: the same two with `collapsable={false}`. `it("does not toggle after a drag of the tab")`: `mouseDown` at (150, 590), a `mouseMove` to (170, 590) and a `mouseUp` there dispatch neither action. `it("does nothing more at a double click")`: with `doubleClickTitleToCollapse: true` in the mocked store, a `dblclick` event alone on the tab dispatches neither action. `it("closes when it is no longer in front")`: rendered open, focused and in the front app, then rendered again with the record's `focused: false`, it dispatches one `ClassicyWindowCollapse`; the same when the app's `focused` turns false instead. `it("closes one found open and not in front")`: mounted with `collapsed: false` and `focused: false`, it dispatches one `ClassicyWindowCollapse`. `it("stays open while it is in front")`: mounted open and focused in the front app, it dispatches none. `it("leaves a document window open when it loses the front")`: the same change of focus on `windowType="document"` dispatches no `ClassicyWindowCollapse`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: a click on the title dispatches neither action, and losing the front collapses nothing. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- [ ] **Step 3: Toggle on a click of the tab** — A ref, `tabPressRef`, is set in `onTitleMouseDown` for `kind === "popup"` and cleared in both release paths (`stopChangeWindow` and the document's release handler). In `stopChangeWindow`, after `wasDragging` and `wasResizing` are read: when the ref was set, neither is true and the event's target is inside `.classicyWindowTitle`, call `setCollapse(!ws.collapsed)`. `setActive()` runs before it there, so the focus and the opening reach the store in one pass.
- [ ] **Step 4: Close when it leaves the front** — An effect on `kind`, `ws.collapsed`, `ws.focused` and the app's front state (the value the root's `classicyWindowActiveApp` class is drawn from): when `kind === "popup"`, the window is not collapsed, a move of it is not under way, and it is not the focused window of the front app, call `setCollapse(true)`.
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the folder. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 6: Commit** — Message: `feat(window): a pop-up window opens and closes by its tab and closes when it leaves the front`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 2.4: Resizing a pop-up window from its top corners

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.ts`
- Modify: `src/Appearance/vocabulary/_vocabulary.scss`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

**Depends on:** 2.2

**Interfaces:**
- Consumes: `computeClassicyWindowResize(corner, ...)`, which already takes `"top-left"` and `"top-right"`.
- Produces: An open, resizable pop-up window renders two `div.classicyWindowResizer`, with `data-classicy-corner="top-left"` and `"top-right"`, and none at the package's `growBoxCorner`. `startResizeWindow(e, corner?)` keeps the pressed corner in `resizeCornerRef`, which the resize and its outline read in place of `layout.window.growBoxCorner`; without the argument the ref holds the package's corner, so every other window resizes as before.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, with the stubbed rects of `ClassicyWindow.resizeSize.test.tsx`. `it("has a grow box in each top corner")`: the root holds exactly two `.classicyWindowResizer`, one with each `data-classicy-corner`. `it("has none while closed")`: with `collapsed: true` it holds none. `it("grows from the top right corner")`: a press on the top-right grow box, a move of (40, -30) and a release store a size 40 wider and 30 taller than the record's and the record's left. `it("grows from the top left corner")`: a move of (-40, -30) from the top-left grow box stores a size 40 wider and 30 taller and a left 40 less. `it("keeps a document window's one grow box")`: with `windowType="document"` the root holds one `.classicyWindowResizer` with no `data-classicy-corner`. In `ClassicyWindow.popup.scss.test.ts`: `it("puts the two grow boxes in the top corners")`: a rule for `.classicyWindowPopup > .classicyWindowResizer[data-classicy-corner="top-left"]` declares `left: 0`, `right: auto` and `bottom: auto`, and the one for `top-right` declares `right: 0`, `left: auto` and `bottom: auto`; each declares a `top` and a `cursor`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the root holds one grow box, with no corner attribute. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`
- [ ] **Step 3: Render the two grow boxes and resize from the pressed one** — Where the root renders its one grow box, `kind === "popup"` renders two under the same conditions, each with its `data-classicy-corner` and `onMouseDown={(e) => startResizeWindow(e, corner)}`. `startResizeWindow` sets `resizeCornerRef.current = corner ?? layout.window.growBoxCorner`; `applyResize` and the call of `startClassicyWindowOutline(el, "grow", ...)` read the ref. In the sheet, the two rules follow the grow box's own rules and are at least as specific as the most specific of them (the hard rule: no `!important`): `top: var(--window-title-bar-height)`, the cursors `nwse-resize` for the top-left and `nesw-resize` for the top-right. Then add `"data-classicy-corner": ["top-left", "top-right"]` to `attributes` in `ClassicyVocabulary.json` and run the generator. — `node bin/generate-vocabulary.ts`
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the folder; `ClassicyWindow.resizeSize.test.tsx` and `ClassicyWindow.resizer.test.ts` pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 5: Commit** — Message: `feat(window): a pop-up window resizes from its two top corners`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

### 2.5: Sliding a tab along the edge and taking it off

**Files:**
- Create: `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Depends on:** 2.3

**Interfaces:**
- Consumes: `ClassicyWindowDragBounds`, `CLASSICY_WINDOW_DRAG_INSET` and `classicyDraggedWindowPosition` from `ClassicyWindowDrag.internal.ts`.
- Produces: In `ClassicyWindowPopup.internal.ts`: `export const CLASSICY_POPUP_TEAR_OFF = 32`; `export function classicyPopupMove(pointer: readonly [number, number], desktopBottom: number, canFree: boolean): "slide" | "free"`, which is `"free"` when `canFree` and `pointer[1] < desktopBottom - CLASSICY_POPUP_TEAR_OFF`, else `"slide"`; `export function classicyPopupDocks(pointer: readonly [number, number], bounds: ClassicyWindowDragBounds): boolean`, true when `pointer[1] >= bounds.bottom` and `pointer[0]` lies in the desktop's own width, `[bounds.left - CLASSICY_WINDOW_DRAG_INSET, bounds.right + CLASSICY_WINDOW_DRAG_INSET)`. `ClassicyWindowProps` gains `onPopupChange?: (popup: boolean) => void`. A pop-up window's move stores `[the pointer's left, the stored top]` while it slides, and, let go free, stores the place the drag gives, opens the window if it was closed and calls `onPopupChange(false)`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindowPopup.test.ts`: `it("slides near the bottom edge and comes off above it")`: with `desktopBottom` 600, `classicyPopupMove([300, 590], 600, true)` and `([300, 568], 600, true)` are `"slide"`, `([300, 567], 600, true)` is `"free"` and `([300, 567], 600, false)` is `"slide"`. `it("docks at the bottom of the drag's bounds")`: with bounds `{ left: 4, top: 24, right: 796, bottom: 596 }`, `classicyPopupDocks` is true for `[300, 596]`, `[300, 700]` and `[799, 598]`, and false for `[300, 595]`, `[-10, 598]` and `[800, 598]`. In `ClassicyWindow.popup.test.tsx`, with the desktop stubbed 800 by 600 and the window's rect stubbed at its docked place as `ClassicyWindow.dragBounds.test.tsx` stubs rects, the record at `[110, 110]`: `it("slides along the bottom edge")`: a press on the tab at (150, 590), a move to (250, 585) and a release there end in `ClassicyWindowMove` with `position: [210, 110]` and `moving: false`, and `onPopupChange` is not called. `it("comes off above the band when its app allows it")`: the same press, a move to (250, 300) and a release there call `onPopupChange(false)` once and store the pointer's place less the grab, `[210, 300 - (590 - the stubbed rect's top)]`. `it("opens a closed tab that comes off")`: the same with `collapsed: true` also dispatches `ClassicyWindowExpand`. `it("only slides without the handler")`: without `onPopupChange`, the release at (250, 300) stores `[210, 110]`. `it("stays docked when let go outside the drag's bounds")`: with the handler, a release at (250, 2), above the menu bar, does not call it and stores `[110, 110]`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `ClassicyWindowPopup.internal.ts` does not exist. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- [ ] **Step 3: Write the two functions and the slide** — Write the file. In `armMoveGesture`, a pop-up window's `origin` is its drawn place (the pressed rect less the containing block's origin), since its stored top is not drawn. `draggedPosition` and `endMoveGesture` ask `classicyPopupMove` first, with the desktop's bottom the gesture's bounds give (`bounds.bottom + CLASSICY_WINDOW_DRAG_INSET`) and `canFree` whether `onPopupChange` was passed. Sliding, the place stored is `[(pointer x - grab x) / scale, the stored top]`, inside the bounds or not, and the feedback is that left at the drawn top: the outline is placed there, never hidden, and a live drag moves the docked window. Free, both are what `classicyDraggedWindowPosition` gives.
- [ ] **Step 4: Free the window at the release** — In `endMoveGesture`, a pop-up window let go free with the pointer inside the drag's bounds calls `onPopupChange(false)`, calls `setCollapse(false)` if the record is collapsed, and returns the free place; let go outside the bounds it returns the origin's left with the stored top and calls nothing. `endMoveGesture` is the one function both release paths call, so the rule is written once.
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the folder; `ClassicyWindow.dragBounds.test.tsx` passes unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 6: Commit** — Message: `feat(window): a pop-up window's tab slides along the edge and comes off it`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 2.6: Docking a window at the bottom edge

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Depends on:** 2.5

**Interfaces:**
- Consumes: `classicyPopupDocks` and `onPopupChange` from 2.5; the outline handle's `place(position, size)`.
- Produces: A document window (not modal) whose app passed `onPopupChange`, under a layout with `window.popup`, let go where `classicyPopupDocks` is true: stores `[(pointer x - grab x) / scale, the origin's top]`, calls `onPopupChange(true)` and `setCollapse(true)`. While the pointer is there under outline feedback, the outline is the tab's rectangle on the desktop's bottom edge. Every other window, and every window under a layout without the key, ends a drag as before.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, with `windowType="document"`, the record at `[110, 110]`, the desktop stubbed 800 by 600 and the rects stubbed as in 2.5 (the window drawn at its stored place, its `.classicyWindowTitle` 120 by 19). `it("docks a window let go at the bottom edge")`: under the layout with the key and with `onPopupChange`, a press on the title at (150, 120), a move to (400, 598) and a release there call `onPopupChange(true)` once, end in `ClassicyWindowMove` with `position: [360, 110]` and dispatch `ClassicyWindowCollapse`. `it("clears the zoom of a window that docks")`: with the record `zoomed: true`, the same drag dispatches what collapsing a zoomed window dispatches today (read the actions `setCollapse(true)` sends for a zoomed window in the collapse tests of the folder, and assert the same ones here). `it("does not dock without the handler")`: the same drag without `onPopupChange` stores `[110, 110]` and collapses nothing. `it("does not dock under a package without the key")`: with the handler under the default layout, the same. `it("does not dock a modal window")`: with `modal`, the same. `it("draws the tab's outline in the docking band")`: under outline feedback, with the outline handle observed as `ClassicyWindowDragFeedback.test.tsx` observes it, the move to (400, 598) places the outline at `[360, 600 - 19]` with the size `[120, 19]`, and a move back to (400, 300) places the window's own outline again.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the release at (400, 598) stores `[110, 110]` and the outline is hidden there. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- [ ] **Step 3: Dock at the release and draw the tab's outline** — One predicate in the component, `docksHere(point)`: `kind === "document"`, not `modal`, `layout.window.popup === true`, `onPopupChange` passed, and `classicyPopupDocks(point, gesture.bounds)`. In `endMoveGesture` it gives the place Produces names and makes the two calls. In `followDrag` it places the outline at `[(pointer x - grab x) / scale, the desktop's bottom - the title area's height]` with the title area's size, both read from the drawn `.classicyWindowTitle` when the move was armed; under live feedback nothing is drawn there, and the release docks all the same.
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the folder; `ClassicyWindowDragFeedback.test.tsx` and `ClassicyWindow.dragBounds.test.tsx` pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 5: Commit** — Message: `feat(window): a window let go at the desktop's bottom edge docks as a pop-up window`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 2.7: The pop-up window in the reference and the architecture notes

**Files:**
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/architecture/windows.md`
- Modify: `docs/BUILDING-APPS.md`
- Modify: `docs/AGENT-REFERENCE.md`

**Depends on:** 2.4, 2.6

**Interfaces:**
- Consumes: The class `classicyWindowPopup` from 2.1 and the attribute `data-classicy-corner` from 2.4.
- Produces: The reference describes `windowType`'s third value, `onPopupChange`, the pop-up window's place, tab, opening, closing, resizing, sliding, freeing and docking, and the `window.popup` key. `docs/architecture/windows.md` holds how it works.

- [ ] **Step 1: Write the reference** — In `04-01-windows.md`: the `windowType` row gains `"popup"` with one sentence and a link to a new part, "Pop-up windows", placed after "Floating windows"; `onPopupChange` gets a row. The new part says, in this order: what the kind is and that a package without `window.popup` draws a document window; where it is drawn and what is stored; the tab; opening and closing, and that it closes when it leaves the front; the two grow boxes and `data-classicy-corner`; sliding, the 32 pixels and coming off; docking and the band; what an app writes to let a person free and dock its window (a state of its own for the kind, changed in `onPopupChange`). In `08-03-layout-declarations.md` add the row for `window.popup`. In `08-02-appearance-packages.md`, where it lists a window's classes, add `classicyWindowPopup` and the attribute `data-classicy-corner`. In `docs/AGENT-REFERENCE.md`'s Named parts add a row for "Pop-up windows" if a document cites it by name. In `docs/BUILDING-APPS.md`, where it lists the window kinds, add the pop-up window in one sentence with a link to the part. Write for a package-neutral reader: the feature is the framework's, and Mac OS 8 is named only as where the behavior comes from.
- [ ] **Step 2: Write the architecture note** — In `docs/architecture/windows.md` add a part "Pop-up Windows" after the part on window drags: the effective kind and why the record holds it; why the window is placed by `bottom` and its stored top is kept; that closed is `collapsed`; the click on the tab and the rule that closes it; `endMoveGesture` as the one place where a move slides, frees or docks; the two constants and where they are.
- [ ] **Step 3: Run the documentation checks** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check docs`
- [ ] **Step 4: Commit** — Message: `docs(window): the pop-up window in the reference and the architecture notes`. — `git add docs/reference/04-01-windows.md docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/architecture/windows.md docs/BUILDING-APPS.md docs/AGENT-REFERENCE.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Phase 3: The Finder's pop-up windows and Platinum's look

### 3.1: The Finder's stored pop-up folders

**Files:**
- Create: `src/SystemFolder/Finder/Finder.folderPopups.test.ts`
- Modify: `src/SystemFolder/Finder/FinderContext.tsx`
- Test: `src/SystemFolder/Finder/Finder.folderPopups.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `FinderData` gains `folderPopups?: Record<string, true>`, described in its schema as the paths whose windows are pop-up windows. The Finder's reducer takes `{ type: "ClassicyAppFinderSetFolderPopup", path: string, popup: boolean }`: `true` adds the path, `false` removes it, and an action with no `path` or a `popup` that is not a boolean changes nothing. `ClassicyAppFinderPathsMoved` carries a path's entry to its new path, and the entries of the paths under it, as it carries `folderViews`.

- [ ] **Step 1: Write the failing tests** — `Finder.folderPopups.test.ts`, against the Finder's reducer as `ClassicyFinderEventHandler.test.ts` calls it. `it("adds and removes a pop-up folder")`: `ClassicyAppFinderSetFolderPopup` with `path: "Macintosh HD:Documents"` and `popup: true` leaves `folderPopups` equal to `{ "Macintosh HD:Documents": true }`; the same path with `popup: false` leaves it `{}`. `it("ignores a bad action")`: no `path`, `popup: "yes"` and `popup` missing each leave the data as it was, by reference. `it("carries a pop-up folder to its new path")`: with `Macintosh HD:Documents` and `Macintosh HD:Documents:Notes` both in the map, `ClassicyAppFinderPathsMoved` for the first to `Macintosh HD:Papers`, written as that file's existing test of a moved folder view writes it, leaves the map with `Macintosh HD:Papers` and `Macintosh HD:Papers:Notes` and neither old path. `it("accepts the map in the Finder's data schema")`: the schema parses data with `folderPopups: { "a:b": true }` and refuses `{ "a:b": false }`. Use the path separator the existing tests use.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the reducer has no case for the action and the schema drops the key. — `pnpm exec vitest run src/SystemFolder/Finder/Finder.folderPopups.test.ts`
- [ ] **Step 3: Add the map, the action and the carry** — In `FinderContext.tsx`: the schema entry beside `folderViews` (`z.record(z.string(), z.literal(true)).optional()` with its description); the reducer case beside `ClassicyAppFinderSetFolderView`, which builds a new map without the path for `false`; and in `ClassicyAppFinderPathsMoved` the same rewrite of keys that `folderViews` gets.
- [ ] **Step 4: Run the Finder's tests** — Expected: PASS, the new file and every existing one. — `pnpm exec vitest run src/SystemFolder/Finder`
- [ ] **Step 5: Commit** — Message: `feat(finder): the folders whose windows are pop-up windows`. — `git add src/SystemFolder/Finder/FinderContext.tsx src/SystemFolder/Finder/Finder.folderPopups.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/Finder/Finder.folderPopups.test.ts src/SystemFolder/Finder/ClassicyFinderEventHandler.test.ts`

### 3.2: The Finder's windows and its View menu

**Files:**
- Create: `src/SystemFolder/Finder/Finder.popupWindow.test.tsx`
- Modify: `src/SystemFolder/Finder/Finder.tsx`
- Modify: `docs/architecture/finder-and-files.md`
- Test: `src/SystemFolder/Finder/Finder.popupWindow.test.tsx`
- Test: `src/SystemFolder/Finder/Finder.menus.test.tsx`

**Depends on:** 2.6, 3.1

**Interfaces:**
- Consumes: `windowType="popup"` and `onPopupChange` from phase 2; `folderPopups` and its action from 3.1; `useClassicyAppearanceLayout()`, which `Finder.tsx` already calls for `windowsCommands`.
- Produces: A folder window passes `windowType="popup"` when its path is in `folderPopups`, and always passes `onPopupChange`, which dispatches `ClassicyAppFinderSetFolderPopup`. Under a layout with `window.popup`, and not under the Windows commands, the View menu reads "View as Icons", "View as List", a divider, "View as Window", "View as Pop-up Window", a divider, "Reset Column Positions"; the two new items have the ids `<appId>_<path>_view_as_window` and `<appId>_<path>_view_as_popup`, the mark `"bullet"`, and no keyboard equivalent. `openFolder` also dispatches `ClassicyWindowExpand` for a folder in the map.

- [ ] **Step 1: Write the failing tests** — `Finder.popupWindow.test.tsx`, rendered as `Finder.folderView.test.tsx` renders the Finder with one folder open, the layout set as in 2.1. `it("opens a pop-up folder's window as a pop-up window")`: with the folder's path in `folderPopups` under the layout with the key, its window's root has `classicyWindowPopup`; under the default layout it has `classicyWindowDocument`. `it("stores the kind a drag asks for")`: calling the window's `onPopupChange(true)` (through a drag to the bottom edge as in 2.6, or through the prop of a mocked `ClassicyWindow`, whichever that file's harness allows) dispatches `{ type: "ClassicyAppFinderSetFolderPopup", path, popup: true }`. `it("opens a closed pop-up folder when the folder is opened")`: opening a folder that is in the map dispatches `ClassicyWindowExpand` for its window after `ClassicyWindowOpen`; opening one that is not in the map dispatches no `ClassicyWindowExpand`. In `Finder.menus.test.tsx`, beside the test that pins the View menu's titles: `it("offers the window and the pop-up window under a package that draws one")`: under the layout with the key the titles are `["View as Icons", "View as List", "—", "View as Window", "View as Pop-up Window", "—", "Reset Column Positions"]`, written with the divider as that file writes it; "View as Window" is checked for a folder that is not in the map and "View as Pop-up Window" for one that is; choosing each dispatches `ClassicyAppFinderSetFolderPopup` with `popup: false` and `popup: true`. `it("offers neither under a package without the key")`: the titles are the four that file pins today. `it("offers neither under the Windows commands")`: with `finder.commands: "windows"` and `window.popup: true` together, no item is titled "View as Pop-up Window".
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the window is a document window and the menu has four entries. — `pnpm exec vitest run src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx`
- [ ] **Step 3: Pass the kind and add the two commands** — In `Finder.tsx`: a callback `setFolderPopup(path, popup)` beside `setFolderView`; the folder window's `windowType` and `onPopupChange`; in the View menu's Mac branch, after "View as List", the divider and the two items when `layout.window.popup === true`, built as the two view items are; in `openFolder`, the extra `ClassicyWindowExpand` in the same handler as the open and the focus, so the three reach the store in one pass. The wording is this plan's default: if section 1.2 found other casing in Mac OS 8.5's menu (its answer 1), use the capture's casing after "View " and correct the two tests.
- [ ] **Step 4: Run the Finder's tests** — Expected: PASS, the new tests and every existing one, with the existing View menu pins unchanged. — `pnpm exec vitest run src/SystemFolder/Finder`
- [ ] **Step 5: Write the architecture part** — In `docs/architecture/finder-and-files.md` add a part "Pop-up Folders" after "Finder Icon View Selection": the map and its action, the carry on a move, the two commands and when the menu holds them, that opening a folder opens its closed pop-up window, and what is not there: tabs are not lined up, and a dragged icon does not open a closed tab (design `0027-oi2`, "Out of scope"). Expected: the documentation checks pass. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check docs/architecture/finder-and-files.md`
- [ ] **Step 6: Commit** — Message: `feat(finder): View as Window and View as Pop-up Window`. — `git add src/SystemFolder/Finder/Finder.tsx src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx docs/architecture/finder-and-files.md`

**Validation:** `pnpm exec vitest run src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx`

### 3.3: Platinum's pop-up window

**Files:**
- Create: `packages/appearance/platinum/src/styles/components/_WindowPopup.scss`
- Create: `packages/appearance/platinum/src/styles/popupWindow.css.test.ts`
- Create: `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/styles/platinum.scss`
- Modify: `packages/appearance/platinum/src/styles/components/_Window.scss`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `packages/appearance/platinum/EVIDENCE.md`
- Modify: `packages/appearance/platinum/AGENTS.md`
- Test: `packages/appearance/platinum/src/styles/popupWindow.css.test.ts`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`

**Depends on:** 1.2, 2.4, 2.6

**Interfaces:**
- Consumes: The captures and the four answers of 1.2; the classes and the attribute of phase 2.
- Produces: Platinum's layout has `window.popup: true`. Its sheet draws `.classicyWindow.classicyWindowPopup` from the Mac OS 8.5 captures: the tab, the frame, the two corner handles, the closed tab and the inactive forms. Its document-window rules leave the class out. `EVIDENCE.md` has a row for each measured value, each pinned.

- [ ] **Step 1: Write the failing tests** — In `ClassicyPlatinum.test.ts`, the test that pins the whole layout gains `popup: true` in its `window` object, with a comment naming the capture. `popupWindow.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does and reads capture pixels as that file's tests of the palette do: `it("keeps the document frame off a pop-up window")`: no rule that draws the document window's title bar bands, stripes or corner squares matches `.classicyWindowPopup`. `it("draws the tab from the capture")`: the tab's height, its frame's line and its fill equal the values read from `platinum-85-popup-window-open.png` at the places the capture index gives. `it("draws the frame from the capture")`: each line of the frame, from the outside in. `it("draws a handle in each top corner")`: the two grow boxes' size and art. `it("draws a closed pop-up window as its tab")`: `.classicyWindowPopup.collapsed` shows the bar alone, from `platinum-85-popup-window-closed.png`. `it("places the tab where the capture has it")`: the tab's offset from the window's left edge (answer 3 of 1.2). Each test names the capture file it read its value from.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the layout has no `popup` key and the sheet has no rule for the class. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/popupWindow.css.test.ts src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Set the key and draw the window** — In `platinum.json`'s layout add `"popup": true` to `window`. In `_Window.scss`, the document-only selector gains `:not(.classicyWindowPopup)`. Write `_WindowPopup.scss` as a mixin included from `platinum.scss` after the window's, the way the other component files are: the frame with the package's existing frame mixin where the capture shows the same lines; the tab on `.classicyWindowTitle` with the window's title font and the proxy icon; the tab's place on the bar with a margin or `justify-content`, as the capture has it; the two handles on the two `[data-classicy-corner]` grow boxes; the closed and the inactive forms. Every size is a theme knob or a `--window-*` variable and every color a `--color-*` token or a palette function of the package (the hard rules): a value the capture gives that no knob holds becomes a knob in `platinum.json`, with its default in the package's measurements, as the knobs beside it are declared.
- [ ] **Step 4: Record the evidence** — In `EVIDENCE.md` add a row for each value the tests pin, under the windows table: Element, Theme `all`, Value, Status `Measured`, the pin, and the capture's file name as Source. Update the status table's count. In `AGENTS.md`, under the package's parts, one paragraph on the pop-up window and its captures.
- [ ] **Step 5: Add the story** — `ClassicyWindowPopup.stories.tsx`, beside the window's stories and in their form: an open pop-up window, a closed one, and one that can be freed and docked (its story keeps the kind in state and passes `onPopupChange`). Each story's description says what it shows and that a package without `window.popup` draws a document window.
- [ ] **Step 6: Run the package's tests and the story type check** — Expected: PASS, with `PlatinumEvidence.test.ts`, `platinum.css.test.ts`, `windowChrome.css.test.ts` and `pixelLiterals.test.ts` unchanged; the story type check prints nothing. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm storybook:typecheck`
- [ ] **Step 7: Compare with the capture in a browser** — Start Storybook's dev server on a free port, open the open and the closed story under Platinum at 1x in Chromium started with the pixel-parity flags the repository's parity scripts use, and crop the window and the capture to the same box: the frame's lines, the tab and the handles match pixel for pixel but for the title's glyphs and the icon. Stop only the server this step started. Write the result, and any pixel that differs with its reason, in the story's work log. — `nice -n 15 pnpm storybook`
- [ ] **Step 8: Commit** — Message: `feat(platinum): Mac OS 8.5's pop-up window`. — `git add packages/appearance/platinum/src/styles/components/_WindowPopup.scss packages/appearance/platinum/src/styles/components/_Window.scss packages/appearance/platinum/src/styles/platinum.scss packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles/popupWindow.css.test.ts packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/EVIDENCE.md packages/appearance/platinum/AGENTS.md src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/popupWindow.css.test.ts src/ClassicyPlatinum.test.ts src/PlatinumEvidence.test.ts`

## Phase 4: The side-titled utility window

### 4.1: The side title bar

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.ts`
- Modify: `src/Appearance/vocabulary/_vocabulary.scss`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyAppearanceLayout["window"].sideTitleBar` from 1.1.
- Produces: `ClassicyWindowProps` gains `titleBarSide?: "top" | "left"`, default `"top"`. Inside the component, `const sideBar = windowType === "utility" && !modal && titleBarSide === "left" && layout.window.sideTitleBar === true`. With `sideBar` the root has the class `classicyWindowUtilitySide` and never `classicyWindowUtilityTitled`, and the title bar is given `utilityTitle={false}`. The window's sheet holds the layout of `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide` and of its collapsed state. The vocabulary's `Window` has the part `UtilitySide`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindow.sideTitleBar.test.tsx`, a new file with the mocks of `ClassicyWindow.utility.test.tsx` and the layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (the default layout with `window.sideTitleBar: true` added). `it("has the side class under a package with the key")`: with `windowType="utility"` and `titleBarSide="left"` the root has `classicyWindowUtility` and `classicyWindowUtilitySide`. `it("keeps its bar on top under a package without the key")`: the same props under the default layout give no `classicyWindowUtilitySide`. `it("keeps its bar on top by default")`: without the prop, and with `titleBarSide="top"`, no such class under the layout with the key. `it("ignores the side on a document window and on a modal one")`: `windowType="document"` with `titleBarSide="left"`, and `windowType="utility"` with `modal`, each have no such class. `it("draws no title text down the side")`: with `title="Tools"` and `utilityTitle`, the bar holds no `.classicyWindowTitleText`, the bar has no `classicyWindowTitleBarUtilityTitle` and the root no `classicyWindowUtilityTitled`; the same window with `titleBarSide="top"` has all three. `it("still names the window")`: the root's accessible name is the same with either side. `ClassicyWindow.sideTitleBar.scss.test.ts`, which compiles `ClassicyWindow.scss` as `ClassicyWindow.resizer.test.ts` does. `it("lays a side-titled window out as a row")`: the rule for `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide` declares `display: flex`, `flex-direction: row` and `align-items: stretch`. `it("stands the bar on end")`: its `> .classicyWindowTitleBar` declares `flex-direction: column`, `width: var(--window-utility-title-bar-height)`, `height: auto`, `padding-bottom: 0` and `padding-right: var(--window-border-size)`. `it("stacks the drag area between the boxes")`: its `.classicyWindowTitle` declares `flex-direction: column` and `min-height: var(--window-control-size)`. `it("lets the content fill the rest")`: its `> .classicyWindowContents` declares `height: auto`. `it("keeps a collapsed side-titled window's height and takes its width")`: `.classicyWindowUtilitySide.collapsed` declares `height: auto` and its `> .classicyWindowContents` declares `max-width: 0`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the root never has the class and the sheet has no rule for it. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`
- [ ] **Step 3: Add the prop and the class** — The prop with its doc comment (what it is, that only a utility window reads it, and that a package without `window.sideTitleBar` draws the bar on top). `sideBar` is computed once, after `layout` is read. The root's class list gains `classicyWindowUtilitySide: sideBar`, and the condition of `classicyWindowUtilityTitled` gains `!sideBar`. The title bar's `utilityTitle` prop is `false` under `sideBar`.
- [ ] **Step 4: Write the rules and list the class** — In `ClassicyWindow.scss`, after the utility window's rules: the declarations `ClassicyApplicationSwitcher.scss` has under `.classicyWindow.classicyWindowUtility.classicyApplicationSwitcherHorizontal` and under that selector's collapsed state, copied with their comments under the new selector. Every value is copied as it stands, so no size and no color is new. The switcher's own rules stay where they are until 4.3. Then add `"UtilitySide"` to `Window`'s parts in `ClassicyVocabulary.json`, in the list's order, and run the generator, which writes the two generated files; never edit them by hand. — `node bin/generate-vocabulary.ts`
- [ ] **Step 5: Run the tests** — Expected: PASS, the new files, every other test of the folder and the vocabulary's tests; the generator's check exits 0. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && node bin/generate-vocabulary.ts --check`
- [ ] **Step 6: Commit** — Message: `feat(window): a utility window with its title bar down the left side`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`

### 4.2: The measures of a side-titled window

**Files:**
- Create: `src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`

**Depends on:** 4.1

**Interfaces:**
- Consumes: The class `classicyWindowUtilitySide` from 4.1.
- Produces: In `ClassicyWindowSideTitleBar.internal.ts`: `export const CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS = "classicyWindowUtilitySide"` and `export const hasClassicySideTitleBar = (el: Element): boolean`, true when the element has that class. `classicyWindowSmallestSize`, `classicyWindowTitleBarDepth` and the fallback of `classicyWindowContentRect` each ask it of the window they are given; their signatures do not change. `ClassicyWindow.tsx` writes the class with the constant.

- [ ] **Step 1: Write the failing tests** — Each in the describe and with the rect stubs its file already has, on a window element that has the class. In `ClassicyWindowSmallestSize.test.ts`: `it("stacks a side bar's boxes for the height and adds the grow box to the bar's width")`: the window's rect is 200 by 60 at the origin with a frame of 1 on every side, the bar's rect is `[0, 0]` 10 by 60, the close box `[0, 0]` 10 by 10, the zoom box `[0, 38]` 10 by 10, the collapse box `[0, 49]` 10 by 10 and the grow box `[185, 45]` 15 by 15; with `chrome` `[2, 2]` the result is `[23, 30]` (width 10 + 15 less 2, height 10 + 22 less 2). `it("counts the frame beside a side bar with no grow box")`: the same without a grow box gives `[9, 30]`. `it("measures a top-titled window as before")`: the first stub of that file, without the class, gives what its existing test expects. In `ClassicyWindowTitleBarDepth.test.ts`: `it("is nothing for a bar down the side")`: a bar 10 by 60 at the window's top left corner gives 0 with the class, and 60 without it. In `ClassicyZoomRects.test.ts`, beside the test of the fallback: `it("starts right of a side bar when no content part is drawn")`: with the window's rect `[100, 100]` 200 by 60, `clientLeft` and `clientTop` 1, `clientWidth` 198, `clientHeight` 58, and the bar's rect ending at `right: 111`, the content's rectangle is `{ left: 111, top: 101, width: 188, height: 58 }`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the smallest size is counted across the top, the depth is 60, and the content's rectangle starts at the window's left. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`
- [ ] **Step 3: Teach the three measures the side** — Write the new file. `classicyWindowSmallestSize`, for a side-titled window: the boxes are split by the window's vertical center, not its horizontal one (those nearer the top give `topEnd`, the lowest bottom less the window's top; those nearer the bottom give `bottomEnd`, the window's bottom less the highest top); the height is the greater of `topEnd + bottomEnd` and the grow box's reach from the bottom edge; the width is the bar's right edge less the window's left, plus the grow box's reach from the right edge, or the right frame when there is no grow box. `classicyWindowTitleBarDepth` returns 0. The fallback of `classicyWindowContentRect` takes the bar's right edge as the content's left when it lies inside the window's inner box, with the top at the inner top and the width what is left. Update each function's doc comment. In `ClassicyWindow.tsx` the class name comes from the constant.
- [ ] **Step 4: Run the tests** — Expected: PASS, the three files and every other test of the folder. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 5: Commit** — Message: `feat(window): a side-titled window's smallest size, title bar depth and content rectangle`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`

### 4.3: The palette and Platinum on the general bar

**Files:**
- Modify: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherPalette.internal.tsx`
- Modify: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/styles/components/_ApplicationSwitcher.scss`
- Modify: `packages/appearance/platinum/src/styles/components/_Window.scss`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `packages/appearance/platinum/EVIDENCE.md`
- Test: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss.test.ts`
- Test: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.test.tsx`
- Test: `packages/appearance/platinum/src/styles/windowChrome.css.test.ts`
- Test: `packages/appearance/platinum/src/styles/platinum.css.test.ts`
- Test: `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts`

**Depends on:** 4.2

**Interfaces:**
- Consumes: `titleBarSide` and the class from 4.1; the measures of 4.2.
- Produces: The Application Switcher's palette passes `titleBarSide={horizontal ? "left" : "top"}`. Its sheet holds no layout of a side bar: only the rules that are the palette's own. Platinum's layout has `window.sideTitleBar: true`, and its rules for the bar down the side are on `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide`, with the values they had on the palette. Under a package without the key the horizontal palette has its bar on top.

- [ ] **Step 1: Change the tests first** — In `ClassicyPlatinum.test.ts`, the test that pins the whole layout gains `sideTitleBar: true` in its `window` object. In `ClassicyApplicationSwitcher.scss.test.ts`: `it("keeps a collapsed horizontal palette's height and shows its side bar alone")` reads its declarations from the compiled `ClassicyWindow.scss` under `.classicyWindowUtilitySide.collapsed`, and a new `it("holds no side bar layout of its own")` finds in the compiled switcher sheet no rule whose selector holds `.classicyWindowTitleBar` and that declares `flex-direction`. In `ClassicyApplicationSwitcher.test.tsx`, with the layout set as in 4.1: `it("puts its bar down the side in its horizontal form")`: the horizontal palette's root has `classicyWindowUtilitySide` and `classicyApplicationSwitcherHorizontal`; the vertical one has neither. `it("keeps its bar on top under a package without the key")`: under the default layout the horizontal palette has `classicyApplicationSwitcherHorizontal` and no `classicyWindowUtilitySide`. In Platinum's `windowChrome.css.test.ts`, every test that reads the horizontal palette's bar (among them `it("draws the horizontal palette's bar ten columns wide, its collapse glyph turned down it")`) finds its rule by `.classicyWindowUtilitySide` in place of `.classicyApplicationSwitcherHorizontal` and asserts the same declarations as before; a new `it("draws any side-titled utility window as the palette's")` finds that rule's selector free of `classicyApplicationSwitcher`. Change `platinum.css.test.ts` the same way where it names the palette's class for the bar.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the palette's root lacks the class, the switcher's sheet still lays the bar out, and Platinum's rules are still on the palette's class. — `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher && pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/windowChrome.css.test.ts src/styles/platinum.css.test.ts src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Move the palette onto the prop** — In the palette, pass `titleBarSide`. In `ClassicyApplicationSwitcher.scss`, delete the rules that 4.1 copied to the window's sheet and keep the ones that are the palette's own (its list, its buttons, its sizes). `useClassicyPaletteLines` takes `horizontal` to count the bar's width as chrome: give it instead whether the side bar is drawn (`horizontal && layout.window.sideTitleBar === true`, the layout read with `useClassicyAppearanceLayout`), so a palette whose bar is on top counts none.
- [ ] **Step 4: Move Platinum's rules onto the class** — In `platinum.json`'s layout add `"sideTitleBar": true` to `window`. In `_ApplicationSwitcher.scss`, the rules on the horizontal palette's title bar and on its collapsed state (the bar's width and place, the boxes' margins, the drag area's band, the collapse glyph turned with `$down: true`) move to `_Window.scss`, after the utility window's rules, under `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide`, each value as it stands; their comment and its measurements move with them. The palette's file keeps what is the palette's only.
- [ ] **Step 5: Follow the cascade guard and the evidence** — `ClassicyCascade.repo.test.ts` pins the selectors that tie between the core's title bar rules and a package's: where it fails, replace the palette's selector in its list with the new one, and change nothing else in it. In `EVIDENCE.md`, a row whose pin names a selector of the palette's side bar names the new selector; its value, status and source do not change.
- [ ] **Step 6: Run the tests of every package** — Expected: PASS everywhere. The last command prints nothing: no file of System 7 or Windows 98 changed. Windows 98's rules that undid the palette's side bar stay and now match nothing. — `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && git status --short packages/appearance/system7/src packages/appearance/windows98/src`
- [ ] **Step 7: Commit** — Message: `refactor(switcher): the horizontal palette is a side-titled utility window`. — `git add src/SystemFolder/Extensions/ApplicationSwitcher packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/EVIDENCE.md src/Appearance/vocabulary/ClassicyCascade.repo.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher && pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/windowChrome.css.test.ts src/ClassicyPlatinum.test.ts src/PlatinumEvidence.test.ts`

### 4.4: The side title bar in the documents and Storybook

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/04-12-application-switcher.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/architecture/windows.md`
- Modify: `packages/appearance/platinum/AGENTS.md`

**Depends on:** 4.3

**Interfaces:**
- Consumes: The prop, the class and the key of 4.1 to 4.3.
- Produces: A story `UtilitySideTitleBar` beside the utility window's stories. The reference has the prop, the key and the class; the architecture notes say how the measures learn the side.

- [ ] **Step 1: Add the story** — In `ClassicyWindow.stories.tsx`, after the story `Utility` and in its form: a utility window with `titleBarSide="left"`, a close box, a zoom box and a collapse box, and content of a few controls. Its description says what it shows, that a collapsed one keeps its height, and that a package without `window.sideTitleBar` draws the bar on top.
- [ ] **Step 2: Write the reference** — In `04-01-windows.md`: a row for `titleBarSide` in the props table, and in "Floating windows" a paragraph on the side bar: no title text, the boxes' order down the bar, the collapsed form, and what a package without the key draws. In `04-12-application-switcher.md`, where it describes the horizontal palette: it is a side-titled utility window, with a link to that paragraph. In `08-03-layout-declarations.md` the row for `window.sideTitleBar`. In `08-02-appearance-packages.md`, where it lists a window's classes, `classicyWindowUtilitySide`. Write package-neutral: the feature is the framework's.
- [ ] **Step 3: Write the architecture note and the package guide** — In `docs/architecture/windows.md`, in the part on utility windows: where the layout lives (the window's sheet, not the switcher's), `hasClassicySideTitleBar` and the three measures that ask it. In Platinum's `AGENTS.md`: its side bar rules are on the class, not on the palette.
- [ ] **Step 4: Run the checks** — Expected: PASS; the story type check prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check docs src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`
- [ ] **Step 5: Commit** — Message: `docs(window): the side-titled utility window`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx docs/reference/04-01-windows.md docs/reference/04-12-application-switcher.md docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/architecture/windows.md packages/appearance/platinum/AGENTS.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

## Phase 5: Small scroll bars

### 5.1: Small scroll bars in the core

**Files:**
- Create: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.ts`
- Modify: `src/Appearance/vocabulary/_vocabulary.scss`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyAppearanceLayout["scrollBar"].small` from 1.1.
- Produces: In `ClassicyScrollBarSize.internal.ts`: `export const ClassicySmallScrollBarsContext = createContext<boolean>(false)`. `ClassicyWindowProps` gains `scrollBarSize?: "normal" | "small"`; `ClassicyScrollAreaProps` gains `smallBars?: boolean`. Under a layout with `scrollBar.small === true`: a window is small when `scrollBarSize === "small"`, or when it is unset and the window is a utility window; a small window's root has `classicyWindowSmallScrollBars`; a utility window with `scrollBarSize="normal"` has `classicyWindowFullScrollBars`; a window provides its answer to the context around its content. A scroll area is small when `smallBars === true` or the context says so; a small one has the root class `classicyScrollAreaSmall` and provides `true` to what it holds. Under a layout without the key no class is added and the context is `false`. The core's rule that narrows a utility window's bars leaves `.classicyWindowFullScrollBars` out. The vocabulary has `Window`'s parts `SmallScrollBars` and `FullScrollBars` and `ScrollArea`'s part `Small`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindow.smallBars.test.tsx`, with the mocks of `ClassicyWindow.utility.test.tsx` and the layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (the default layout with `scrollBar.small: true` added). `it("is small by default for a utility window")`: the root has `classicyWindowSmallScrollBars` and not `classicyWindowFullScrollBars`. `it("is normal by default for a document window")`: neither class. `it("is small for a document window that asks")`: with `scrollBarSize="small"`, the first class. `it("keeps a utility window's normal bars when its app asks")`: with `windowType="utility"` and `scrollBarSize="normal"`, the root has `classicyWindowFullScrollBars` and not the first. `it("adds no class under a package without the key")`: under the default layout a utility window, one with `"small"` and one with `"normal"` have neither class. `it("makes the scroll areas inside it small")`: in a small window, the window's own scroll area and a `ClassicyScrollArea` among its children both have `classicyScrollAreaSmall`; in a normal window neither has. `ClassicyScrollArea.smallBars.test.tsx`, with the layout set the same way. `it("is small when it asks")`: `<ClassicyScrollArea smallBars>` has the root class; under the default layout it has not. `it("is normal outside any window")`: without the prop, no class. `it("passes small to a scroll area inside it")`: one nested in a small one has the class without asking. `it("cannot ask for normal inside a small one")`: nested with `smallBars={false}`, it still has the class. In `ClassicyWindow.resizer.test.ts`, beside `it("tracks a windoid's narrower gutter without a size override")`: `it("leaves a utility window that keeps normal bars out of the narrowing")`: in the compiled sheet, every rule that sets `--window-scrollbar-size` on a selector holding `.classicyWindowUtility` also holds `:not(.classicyWindowFullScrollBars)`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: neither prop exists and no class is added. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`
- [ ] **Step 3: Add the props, the context and the classes** — Write the context's file. In `ClassicyWindow.tsx`: the prop with its doc comment (unset means small for a utility window; a package without `scrollBar.small` ignores it), the two root classes, and the provider around the window's content, inside the providers the window already has. In `ClassicyScrollArea.tsx`: the prop with its doc comment (it can ask for small and cannot ask for normal), the root class, and the provider around its children. The layout comes from the `useClassicyAppearanceLayout()` call each component already makes.
- [ ] **Step 4: Change the core's rule and list the classes** — In `ClassicyWindow.scss`, the two declarations that narrow a utility window's bars (`--window-scrollbar-size` and `--window-scrollbar-arrow-size`) move from the utility window's rule into a rule of their own, on the same selector with `:not(.classicyWindowFullScrollBars)` added, placed directly after the rule they came from; the other declarations of that rule stay. Then add the three parts to `ClassicyVocabulary.json` (`SmallScrollBars` and `FullScrollBars` to `Window`, `Small` to `ScrollArea`), each in its list's order, and run the generator. — `node bin/generate-vocabulary.ts`
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the two folders and of the vocabulary; the existing test of the windoid's narrower gutter passes with its assertion unchanged. System 7's and Windows 98's sheet tests pass unchanged: a utility window under them never has either class. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/ScrollArea src/Appearance/vocabulary && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`
- [ ] **Step 6: Commit** — Message: `feat(scroll-area): small scroll bars for utility windows and on request`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`

### 5.2: Platinum's small bars

**Files:**
- Create: `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/styles/components/_ScrollArea.scss`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`
- Modify: `packages/appearance/platinum/AGENTS.md`
- Test: `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Test: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`

**Depends on:** 5.1

**Interfaces:**
- Consumes: The two classes that mark a small window and a small scroll area, from 5.1.
- Produces: Platinum's layout has `scrollBar.small: true`. Its theme has three more knobs in the family `scrollbar`: `smallSize` (default 11, the CSS variable `--scrollbar-small-size`), `smallThumbGripWidth` (default 5) and `smallThumbGripHeight` (default 6). One rule, on `.classicyWindow.classicyWindowSmallScrollBars` and `.classicyScrollArea.classicyScrollAreaSmall`, sets `--window-scrollbar-size`, `--window-scrollbar-arrow-size` and the two grip variables to the small values, so the rules of the normal bar draw the small one.

- [ ] **Step 1: Write the failing tests** — In `ClassicyPlatinum.test.ts`, the test that pins the whole layout gains `small: true` in its `scrollBar` object; `FinderOpenWith.look.test.ts`, which pins Platinum's `scrollBar` group, gains the same key. `smallScrollBars.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does. `it("draws a small window's bars at the small thickness")`: a rule whose selector list holds `.classicyWindow.classicyWindowSmallScrollBars` declares `--window-scrollbar-size: var(--scrollbar-small-size)` and `--window-scrollbar-arrow-size: calc(var(--scrollbar-small-size) / 4)`. `it("draws a small scroll area's bars the same")`: the same rule's selector list holds `.classicyScrollArea.classicyScrollAreaSmall`. `it("gives the small thumb its own grip")`: that rule declares `--scrollbar-thumb-grip-width: var(--scrollbar-small-thumb-grip-width)` and `--scrollbar-thumb-grip-height: var(--scrollbar-small-thumb-grip-height)`. `it("declares the three knobs")`: the package's `knobs.scrollbar` has `smallSize` with the default 11, `smallThumbGripWidth` with 5 and `smallThumbGripHeight` with 6, and the theme's `measurements.scrollbar` has the same three values. `it("has no second set of bar rules")`: the compiled sheet has no rule that draws an arrow, a track or a thumb on a selector holding either small class.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the layout has no `small` key and the sheet no rule for either class. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/smallScrollBars.css.test.ts src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Add the knobs, the key and the rule** — In `platinum.json`: `"small": true` in the layout's `scrollBar`; the three values in `measurements.scrollbar` of the theme and of every scheme that lists that family; and the three knobs beside `thumbGripWidth`, each with a label in that knob's style, the smallest value 3 for the grips and 7 for the size, the largest 32. In `_ScrollArea.scss`, inside the mixin `scrollArea` and after the normal bar's rules: the one rule the tests name, with a comment that gives its sources (Apple's AppearanceSample draws a utility window's scroll bars 11 pixels thick; the grip's 5 by 6 is a proportion of the normal 7 by 8, since no picture of Mac OS 8.5's small bar was found) and says that a utility window's bars so grow from the core's 7 pixels to 11. No row goes into `EVIDENCE.md`: the file lists what a capture or the guidelines show, and this is neither.
- [ ] **Step 4: Run every package's tests** — Expected: PASS. A core test that reads each package's knobs against the variables its sheet uses accepts the three new ones; if it lists knobs by name, add them. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/Appearance src/SystemFolder/ControlPanels/AppearanceManager`
- [ ] **Step 5: Look at it in a browser** — Run the example app, open HyperCard and its Tools palette under Platinum, and make the palette's content overflow (or open the story of 5.3 once it is there): the bars are 11 pixels thick, the arrows and the thumb are whole, and the grow box is as wide as the bar. Write what was seen in the story's work log; stop only the server this step started. — `nice -n 15 pnpm preview`
- [ ] **Step 6: Commit** — Message: `feat(platinum): small scroll bars, 11 pixels thick`. — `git add packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles/components/_ScrollArea.scss packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/AGENTS.md src/SystemFolder/Finder/FinderOpenWith.look.test.ts`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/smallScrollBars.css.test.ts src/ClassicyPlatinum.test.ts`

### 5.3: Small bars in the documents and Storybook

**Files:**
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/04-04-labels-grouping-display.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/architecture/controls.md`
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 5.2

**Interfaces:**
- Consumes: The props, the classes, the key and Platinum's knobs of 5.1 and 5.2.
- Produces: A story `SmallBars` of the scroll area. The reference has the two props, the key and the three classes; the architecture notes say how small is inherited and what a package writes.

- [ ] **Step 1: Add the story** — In `ClassicyScrollArea.stories.tsx`, in the form of its stories: a scroll area with `smallBars` beside a normal one, both overflowing both ways. Its description says that a utility window's bars are small by default, and that a package without `scrollBar.small` draws the bars it always drew.
- [ ] **Step 2: Write the reference and the notes** — In `04-01-windows.md` the row for `scrollBarSize`; in `04-04-labels-grouping-display.md`, where the scroll area's props are, the row for `smallBars`; in `08-03-layout-declarations.md` the row for `scrollBar.small`; in `08-02-appearance-packages.md` the three classes and what a package sets on them (`--window-scrollbar-size` and `--window-scrollbar-arrow-size`). In `docs/architecture/controls.md`, under "Scroll Bars", a paragraph "Small bars": the context, who is small, the class a refusing utility window gets and why the core's narrowing rule leaves it out. In `docs/BUILDING-APPS.md`, where it describes utility windows, one sentence with a link. Package-neutral wording.
- [ ] **Step 3: Run the checks** — Expected: PASS; the story type check prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check docs src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`
- [ ] **Step 4: Commit** — Message: `docs(scroll-area): small scroll bars`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx docs/reference/04-01-windows.md docs/reference/04-04-labels-grouping-display.md docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/architecture/controls.md docs/BUILDING-APPS.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

## Phase 6: Arrow layouts

### 6.1: The scroll arrow preference and the layout drawn

**Files:**
- Create: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts`
- Create: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts`
- Create: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts`
- Modify: `src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx`
- Modify: `src/index.ts`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts`
- Test: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts`
- Test: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts`
- Test: `src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyScrollArrows`, `CLASSICY_SCROLL_ARROWS` and `ClassicyAppearanceLayout["scrollBar"].arrows` from 1.1.
- Produces: The store's `System.Manager.Appearance` gains `scrollArrows?: ClassicyScrollArrows`. The action `{ type: "ClassicyDesktopSetScrollArrows", arrows }` sets it and sets `smartScrolling` to `arrows !== "single"`; `ClassicyDesktopSetSmartScrolling` also sets `scrollArrows` to `"together"` or `"single"`. In `ClassicyActionPredicates.ts`: `export function hasScrollArrows(m: Msg): m is Msg & { arrows: ClassicyScrollArrows }`. In `ClassicyScrollArrows.ts`: `export function classicyScrollArrowsChoice(appearance: { scrollArrows?: unknown; smartScrolling?: boolean }): ClassicyScrollArrows`, the stored name when it is one of the three, else `"together"` when `smartScrolling !== false`, else `"single"`; and `export function resolveClassicyScrollArrows(appearance: { scrollArrows?: unknown; smartScrolling?: boolean }, layout: { scrollBar?: { arrows?: readonly ClassicyScrollArrows[] } }): ClassicyScrollArrows`, the choice when the package's list (`["single"]` when absent) has it, else the list's first entry. Both are exported from the package's index.

- [ ] **Step 1: Write the failing tests** — `ClassicyScrollArrows.test.ts`. `it("reads the stored choice")`: `classicyScrollArrowsChoice({ scrollArrows: "double", smartScrolling: true })` is `"double"`. `it("reads a state saved before the choice from Smart Scrolling")`: `{ smartScrolling: true }` and `{}` give `"together"`, `{ smartScrolling: false }` gives `"single"`. `it("reads a name it does not know as unset")`: `{ scrollArrows: "both", smartScrolling: false }` gives `"single"`. `it("draws the choice when the package has it")`: with the layout `{ scrollBar: { arrows: ["together", "single"] } }`, `resolveClassicyScrollArrows` gives `"together"` for a stored `"together"` and `"single"` for a stored `"single"`. `it("draws the package's first layout otherwise")`: the same layout with a stored `"double"` gives `"together"`; `{ scrollBar: { arrows: ["single", "double"] } }` with a stored `"together"` gives `"single"`. `it("draws one arrow at each end under a package without the key")`: `{ scrollBar: {} }` and `{}` give `"single"` for each of the three choices. `ClassicyDesktopManager.scrollArrows.test.ts`, written as `ClassicyDesktopManager.smartScrolling.test.ts` is. `it("sets the choice and keeps Smart Scrolling in step")`: `ClassicyDesktopSetScrollArrows` with `"double"` leaves `scrollArrows: "double"` and `smartScrolling: true`; with `"single"`, `"single"` and `false`; with `"together"`, `"together"` and `true`. `it("ignores a bad choice")`: `arrows: "both"`, `arrows: 1` and a missing `arrows` each leave the state as it was. In `ClassicyDesktopManager.smartScrolling.test.ts`: `it("keeps the choice in step")`: `ClassicyDesktopSetSmartScrolling` with `false` leaves `scrollArrows: "single"`, and with `true`, `"together"`. In `ClassicyActionPredicates.test.ts`, beside the tests of `hasSmartScrolling`: `hasScrollArrows` is true for each of the three names and false for `"both"`, `1` and a missing key. Add to the test of the untrusted floor, where it lists guarded desktop actions, that `ClassicyDesktopSetScrollArrows` is refused from an untrusted source.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `ClassicyScrollArrows.ts` does not exist and the reducer has no case for the action. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts`
- [ ] **Step 3: Add the field, the predicate and the action** — The field in `ClassicyAppearance.ts` beside `smartScrolling`, with a doc comment of the same kind (a global preference, not a theme's; absent in a state saved before it, when `smartScrolling` decides). The predicate beside `hasSmartScrolling`. In the desktop reducer, the new case beside `ClassicyDesktopSetSmartScrolling`, guarded by the predicate, and one more line in the old case. The default state gains no `scrollArrows`: an absent one is read from `smartScrolling`, which keeps every saved state and every fixture of one as it is.
- [ ] **Step 4: Write the two functions and export them** — `ClassicyScrollArrows.ts` holds no React. Run the barrel generator so that `src/index.ts` exports the file; never edit a barrel by hand. — `pnpm generate-barrels`
- [ ] **Step 5: Run the tests and the type check** — Expected: PASS; `tsc` prints nothing. The persisted-state fixtures pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/SystemFolder/ControlPanels/AppManager src/SystemFolder/ControlPanels/AppearanceManager && pnpm exec tsc --noEmit -p .`
- [ ] **Step 6: Commit** — Message: `feat(desktop): a scroll arrow preference of three layouts`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts src/index.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts`

### 6.2: A pair of scroll arrows at each end

**Files:**
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx`
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.ts`
- Modify: `src/Appearance/vocabulary/_vocabulary.scss`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx`
- Test: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`

**Depends on:** 6.1

**Interfaces:**
- Consumes: `resolveClassicyScrollArrows` from 6.1.
- Produces: The desktop's root has the class `classicyDesktopDoubleArrows` when the layout drawn is `"double"`; `classicyDesktopSplitArrows` stays as it is, from `smartScrolling === false`. Under `"double"` each scroll bar renders two more arrows: `div.classicyScrollBarArrow.classicyScrollBarArrowStartTwin` with `data-classicy-part="scroll-arrow-start-twin"` and `div.classicyScrollBarArrow.classicyScrollBarArrowEndTwin` with `data-classicy-part="scroll-arrow-end-twin"`. The core orders them `order: 12` (the end twin, after the start arrow) and `order: 28` (the start twin, before the end arrow). A twin scrolls as its arrow does and carries the same `pressed` and `disabled` states. Under the other two layouts neither is rendered. The vocabulary has the two parts, the two classes and `Desktop`'s part `DoubleArrows`.

- [ ] **Step 1: Write the failing tests** — `ClassicyScrollArea.doubleArrows.test.tsx`, with the geometry stubs of `ClassicyScrollArea.test.tsx`, the layout set to `scrollBar.arrows: ["single", "double"]` and the mocked store's `Appearance` holding `scrollArrows: "double"`. `it("draws four arrows on each bar")`: the vertical bar holds one of each of the four parts, and in the document's order they are start, end twin, track, start twin, end. `it("draws two under the other layouts")`: with a stored `"single"`, and with a stored `"double"` under a layout without the key, the bar holds no twin. `it("scrolls back with the start arrow's twin")`: a press on `scroll-arrow-start-twin` scrolls the viewport by `-16`, and one on `scroll-arrow-end-twin` by `16`. `it("presses a twin with its arrow")`: while the start arrow is held, it and its twin both have `pressed`, and the end arrow and its twin have not. `it("dims a twin with its arrow")`: at the top of the travel the start arrow and its twin have `disabled`. `it("repeats while a twin is held")`: holding a twin scrolls again after the repeat's delay, as holding an arrow does. In `ClassicyScrollArea.test.tsx`, `it("declares its parts and the fits and disabled states")` passes with the two new parts in the vocabulary. `ClassicyDesktop.scrollArrows.test.tsx`, rendered as the desktop's existing class tests render it. `it("marks the desktop when a pair is drawn at each end")`: with a stored `"double"` under a layout that offers it, the root has `classicyDesktopDoubleArrows` and not `classicyDesktopSplitArrows`. `it("does not mark it when the package does not draw the pair")`: a stored `"double"` under `["together", "single"]` gives neither class. `it("keeps the split class from Smart Scrolling")`: a stored `"single"` gives `classicyDesktopSplitArrows` and not the double class. A sheet test in the first file, which compiles `ClassicyScrollArea.scss`: `.classicyScrollBarArrowEndTwin` declares `order: 12` and `.classicyScrollBarArrowStartTwin` declares `order: 28`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: a bar holds two arrows whatever is stored, and the desktop has no such class. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`
- [ ] **Step 3: Render the twins** — In `ClassicyScrollBar`, read the layout drawn once (the store's `Appearance` through `useAppManager`, the layout the component already reads, and `resolveClassicyScrollArrows`). Under `"double"`, render the end twin directly after the start arrow and the start twin directly before the end arrow, each with its arrow's handler (`pressArrow(e, -1)` for the start twin, `pressArrow(e, 1)` for the end twin) and its arrow's state classes. The pressed part is keyed by direction already, so a twin is pressed with its arrow with no new state. In `ClassicyScrollArea.scss`, the two `order` rules beside the arrows' own, with the comment on what a package may reorder extended to the twins; a twin's box is the arrow's (the rule on `.classicyScrollBarArrow` sizes all four).
- [ ] **Step 4: Mark the desktop and list the parts** — In `ClassicyDesktop.tsx`, where `classicyDesktopSplitArrows` is added: `classicyDesktopDoubleArrows` when `resolveClassicyScrollArrows` gives `"double"`, from the whole `Appearance` slice and the layout the desktop already reads. In `ClassicyVocabulary.json`: `ArrowEndTwin` and `ArrowStartTwin` in `ScrollBar`'s parts, `DoubleArrows` in `Desktop`'s, and `scroll-arrow-start-twin` and `scroll-arrow-end-twin` in the `data-classicy-part` list after `scroll-arrow-end`; run the generator. — `node bin/generate-vocabulary.ts`
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the two folders and of the vocabulary; every existing test of a bar with two arrows passes unchanged. Each package's sheet tests pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/Appearance/vocabulary && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`
- [ ] **Step 6: Commit** — Message: `feat(scroll-area): a pair of arrows at each end of a scroll bar`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`

### 6.3: The Themes tab's choice and Platinum's two layouts

**Files:**
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.tsx`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`
- Test: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Test: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: `classicyScrollArrowsChoice`, `resolveClassicyScrollArrows` and the action of 6.1.
- Produces: The Themes tab's hook takes `scrollArrows: ClassicyScrollArrows` (the layout drawn), `scrollArrowLayouts: readonly ClassicyScrollArrows[]` (the active package's list) and `setScrollArrows: (arrows: ClassicyScrollArrows) => void` in place of `smartScrolling` and `toggleSmartScrolling`. With two or more layouts it draws a `ClassicyPopUpMenu` with the id `appearance_scroll_arrows` and the label `Scroll arrows:`, whose options are the package's layouts in the package's order, titled `One at each end` (`single`), `Both at one end (Smart Scrolling)` (`together`) and `Both at each end` (`double`). With fewer it draws nothing there. Platinum's layout has `scrollBar.arrows: ["together", "single"]`.

- [ ] **Step 1: Change the tests first** — In `ClassicyAppearanceManager.Themes.test.tsx`, replace the describe of the Smart Scrolling check box. `it("lists the package's layouts in its order")`: with `scrollArrowLayouts` `["together", "single"]`, the menu labeled `Scroll arrows:` has the two options `Both at one end (Smart Scrolling)` and `One at each end`, in that order. `it("shows the layout drawn")`: with `scrollArrows: "single"` the menu's value is `single`. `it("stores the layout chosen")`: choosing `One at each end` calls `setScrollArrows("single")` once. `it("offers the third layout when the package has it")`: with `["single", "double"]` the options are `One at each end` and `Both at each end`. `it("shows no choice under a package with one layout")`: with `["single"]` no control is labeled `Scroll arrows:`. `it("has no Smart Scrolling check box")`: no checkbox is named like `/Smart Scrolling/`. In `ClassicyPlatinum.test.ts` the layout's pin gains `arrows: ["together", "single"]` in `scrollBar`, and `FinderOpenWith.look.test.ts` the same.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the tab draws the check box and Platinum's layout has no `arrows`. — `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx src/SystemFolder/Finder/FinderOpenWith.look.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Draw the menu and wire it** — In the Themes tab, the pop-up menu where the check box was, built as the tab's other pop-up menus are; its `onChangeFunc` passes the chosen value to `setScrollArrows` when it is one of the three names. In `ClassicyAppearanceManager.tsx`, where `smartScrolling` and its toggle were read and passed: read the `Appearance` slice's two fields and the active package's layout, pass `resolveClassicyScrollArrows(...)`, the list (`layout.scrollBar.arrows ?? ["single"]`) and a callback that dispatches `ClassicyDesktopSetScrollArrows`. In `platinum.json`'s layout add `"arrows": ["together", "single"]` to `scrollBar`. Platinum's sheet does not change: its two layouts are the ones it draws today, from `classicyDesktopSplitArrows`.
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the Appearance control panel; a story or test elsewhere that passed `smartScrolling` to the tab's hook is changed to the new props (the type check names each). — `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager src/SystemFolder/Finder/FinderOpenWith.look.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck`
- [ ] **Step 5: Commit** — Message: `feat(appearance): choose the scroll arrow layout on the Themes tab`. — `git add src/SystemFolder/ControlPanels/AppearanceManager packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/ClassicyPlatinum.test.ts src/SystemFolder/Finder/FinderOpenWith.look.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx`

### 6.4: Arrow layouts in the documents and Storybook

**Files:**
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`
- Modify: `docs/reference/04-components.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/08-06-appearance-manager-tabs.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/reference/02-store-dispatch-events.md`
- Modify: `docs/architecture/controls.md`

**Depends on:** 6.2, 6.3

**Interfaces:**
- Consumes: Everything of 6.1 to 6.3.
- Produces: A story `DoubleArrows` of the scroll area. The reference has the preference, its action, the function that gives the layout drawn, the key, the two parts, the desktop's class and the Themes tab's control.

- [ ] **Step 1: Add the story** — In `ClassicyScrollArea.stories.tsx`, beside the story that dispatches `ClassicyDesktopSetSmartScrolling`: one that dispatches `ClassicyDesktopSetScrollArrows` with `"double"`. Its description says that the pair is drawn only by a package whose `scrollBar.arrows` lists `double`, that none of the three shipped packages lists it, and so what the story shows under each.
- [ ] **Step 2: Write the reference and the notes** — In `04-components.md`, where it gives the bar's parts and their `order` values: the two twins, 12 and 28, and when they are rendered. In `08-03-layout-declarations.md`: the row for `scrollBar.arrows`, and in the sentence that says which parts exist never changes "except through the `scrollBar` group", name the twins. In `08-06-appearance-manager-tabs.md`, the Themes row: the scroll arrow menu in place of the scrolling check box, and when it is not shown. In `08-02-appearance-packages.md`: `classicyDesktopDoubleArrows` beside `classicyDesktopSplitArrows`, with what a package draws under each. In `02-store-dispatch-events.md`, where the desktop's actions are listed: `ClassicyDesktopSetScrollArrows`, and that `ClassicyDesktopSetSmartScrolling` keeps working. In `docs/architecture/controls.md`, under "Scroll Bars": the preference and the old boolean kept in step, the function, and why a twin needs no state of its own. If the search of the documents for `ClassicyDesktopSetSmartScrolling` finds it elsewhere, add the new action there too.
- [ ] **Step 3: Run the checks** — Expected: PASS; the story type check prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check docs src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`
- [ ] **Step 4: Commit** — Message: `docs(scroll-area): the three arrow layouts`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx docs/reference docs/architecture/controls.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

## Phase 7: The zoom box's direction

### 7.1: The zoom direction on the zoom box

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.ts`
- Modify: `src/Appearance/vocabulary/_vocabulary.scss`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`

**Depends on:** none

**Interfaces:**
- Produces: `ClassicyWindowTitleBarProps` gains `zoomMode?: "full" | "horizontal" | "vertical"`, default `"full"`. With `"horizontal"` or `"vertical"` the zoom box's wrapper, `[data-classicy-control="zoom"]`, has `data-classicy-zoom-mode` with that value; with `"full"` it has no such attribute. `ClassicyWindow` passes its own `zoomMode`, and `"full"` under a layout whose `window.zoom` is `"maximize"`. The vocabulary's attributes have `data-classicy-zoom-mode` with the values `horizontal` and `vertical`.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindowTitleBar.test.tsx`: `it("marks a zoom box that zooms one way")`: with `onZoom` and `zoomMode="vertical"` the wrapper `[data-classicy-control="zoom"]` has `data-classicy-zoom-mode="vertical"`; with `"horizontal"`, that value. `it("leaves a full zoom box unmarked")`: with `zoomMode="full"` and without the prop, the wrapper has no such attribute. In `ClassicyWindow.titlebar.test.tsx`: `it("passes its zoom direction to the zoom box")`: a window with `zoomMode="horizontal"` has the attribute with that value on its zoom box. `it("leaves it out under a package whose zoom maximizes")`: the same window under a layout with `window.zoom: "maximize"`, set as `ClassicyWindow.hig.test.tsx` sets it, has no such attribute.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the title bar has no such prop and writes no such attribute. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`
- [ ] **Step 3: Add the prop and pass it** — In the title bar: the prop with its doc comment, and the attribute on the zoom box's wrapper, left out for `"full"`. In `ClassicyWindow.tsx`, the title bar gets `zoomMode={maximizes ? "full" : zoomMode}`, with the value the component already holds for a maximizing layout. In `ClassicyVocabulary.json`, add `"data-classicy-zoom-mode": ["horizontal", "vertical"]` to `attributes`, after `data-classicy-control`; run the generator. — `node bin/generate-vocabulary.ts`
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the folder and of the vocabulary. The test that counts the `data-classicy-control` elements passes unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && node bin/generate-vocabulary.ts --check`
- [ ] **Step 5: Commit** — Message: `feat(window): a zoom box says which way it zooms`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`

### 7.2: Platinum's two one-direction zoom glyphs

**Files:**
- Create: `packages/appearance/platinum/resources/screenshots/higos8/figure-5-8-zoom-boxes.png`
- Create: `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts`
- Modify: `packages/appearance/platinum/src/styles/_mixins.scss`
- Modify: `packages/appearance/platinum/src/styles/components/_Window.scss`
- Modify: `packages/appearance/platinum/resources/README.md`
- Modify: `packages/appearance/platinum/EVIDENCE.md`
- Modify: `packages/appearance/platinum/AGENTS.md`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Test: `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts`

**Depends on:** 7.1

**Interfaces:**
- Consumes: The attribute of 7.1; `platinum-zoom-glyph($inset)` and `classicy-px-rect`.
- Produces: In `_mixins.scss`: `@function platinum-zoom-glyph-vertical($inset)`, one layer, `classicy-px-rect(platinum-gray("2"), 0, $inset, 100%, $px)` (a line across the whole box, `$inset` down from the frame's inner top), and `@function platinum-zoom-glyph-horizontal($inset)`, `classicy-px-rect(platinum-gray("2"), $inset, 0, $px, 100%)` (a line down the whole box, `$inset` in from the inner left). Platinum draws them on `[data-classicy-zoom-mode="vertical"]` and `[data-classicy-zoom-mode="horizontal"]`, in a document window's box and in a utility window's, with the inset each box's full glyph uses. Figure 5-8 of the Mac OS 8 Human Interface Guidelines is in `resources/screenshots/higos8/`, indexed, and cited by two rows of `EVIDENCE.md`.

- [ ] **Step 1: Extract the figure** — Find the page of `resources/Apple_HIGOS8_1997_Guidelines.pdf` that has Figure 5-8 (the zoom boxes for a window that zooms one way; it follows Figure 5-7, which is in the folder as `figure-5-7-zoom-box.png`), extract its images into a new empty folder outside the repository, and copy the figure's picture to `resources/screenshots/higos8/figure-5-8-zoom-boxes.png`. Add its row to the figures' table in `resources/README.md`, in the form of Figure 5-7's row. If the page's picture is a vector drawing that the tool does not extract, render that page with `pdftoppm -png -r 144` and crop the figure, and say so in the row. — `pdfimages -list packages/appearance/platinum/resources/Apple_HIGOS8_1997_Guidelines.pdf`
- [ ] **Step 2: Write the failing tests** — `zoomGlyphs.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does and reads a glyph's layers as that file's test of the zoom box does. `it("draws a vertical zoom as one line across the box")`: the rule for a document window's zoom box under `[data-classicy-zoom-mode="vertical"]` has one glyph layer, at x 0 and y `var(--window-control-box-glyph-inset)`, as wide as the box and one pixel high. `it("draws a horizontal zoom as one line down the box")`: under `"horizontal"`, one layer at x `var(--window-control-box-glyph-inset)` and y 0, one pixel wide and as high as the box. `it("puts the line 3 pixels in, with 5 after it, in a document window's box")`: with the box's interior 9 and the inset the theme derives at a control size of 12 (the full glyph's line starts at the same offset), the line's offset is 3 and what follows it is 5. `it("puts it 2 pixels in, with 3 after it, in a utility window's box")`: the same rules on a utility window read `--window-utility-control-box-glyph-inset`, and in the 6-pixel interior the offset is 2 and the rest 3. `it("keeps the full glyph for a box with no direction")`: the zoom box's rule without the attribute has the two layers it has today. `it("changes the face and not the glyph when pressed")`: under each direction, the `:active` rule changes the face art and has the same glyph layer. `it("does not turn the glyphs on a side bar")`: no rule with `.classicyWindowUtilitySide` sets a zoom glyph. The offsets 3 and 2 are what `platinum-zoom-glyph` gives its own line today: if that function's inset is counted from another edge than the test assumes, read the full glyph's line in the same test and assert that the new line sits where that one does.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL: the sheet has no rule for the attribute. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/zoomGlyphs.css.test.ts`
- [ ] **Step 4: Write the two functions and the rules** — In `_mixins.scss`, the two functions after `platinum-zoom-glyph`, with a comment that cites Figure 5-8 and says each is the full glyph's line seen whole: no new number. In `_Window.scss`, after the document window's zoom box rule: the two attribute rules, each passing its glyph to `platinum-window-control-box` as the full one is passed; in the utility window's mixin, the same two with the utility inset and the utility face art.
- [ ] **Step 5: Record the evidence and document it** — In `EVIDENCE.md`, two rows under the windows table: "Zoom box, vertical zoom" and "Zoom box, horizontal zoom", Theme `all`, the value "one line across" and "one line down" with the offsets, Status `Documented`, the pin (the test file), Source the figure's file. Update the status table's count. In Platinum's `AGENTS.md`, one sentence under the window's controls. In `04-01-windows.md`, the `zoomMode` row says that the zoom box carries `data-classicy-zoom-mode` and that a package may draw each direction's box. In `08-02-appearance-packages.md`, the attribute beside `data-classicy-control`. In `ClassicyWindow.stories.tsx`, the stories of the zoom modes say in their descriptions what the box shows under Platinum and that the other packages draw one zoom box.
- [ ] **Step 6: Run the tests and the checks** — Expected: PASS; the story type check prints nothing. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`
- [ ] **Step 7: Compare with the figure in a browser** — Open the two zoom mode stories under Platinum at 1x in Chromium started with the pixel-parity flags, and crop each zoom box: the line is where the figure has it, 3 pixels in with 5 after it. Write the result in the story's work log; stop only the server this step started. — `nice -n 15 pnpm storybook`
- [ ] **Step 8: Commit** — Message: `feat(platinum): the zoom boxes of a window that zooms one way`. — `git add packages/appearance/platinum/resources/screenshots/higos8/figure-5-8-zoom-boxes.png packages/appearance/platinum/resources/README.md packages/appearance/platinum/src/styles/_mixins.scss packages/appearance/platinum/src/styles/components/_Window.scss packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts packages/appearance/platinum/EVIDENCE.md packages/appearance/platinum/AGENTS.md src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx docs/reference/04-01-windows.md docs/reference/08-02-appearance-packages.md`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/zoomGlyphs.css.test.ts src/PlatinumEvidence.test.ts`

## Phase 8: The converter's five parts

### 8.1: The converter: the side-titled utility window

**Files:**
- Modify: `packages/kaleidoscope-converter/src/parts.ts`
- Modify: `packages/kaleidoscope-converter/src/emit/frameCss.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Test: `packages/kaleidoscope-converter/src/emit/frameCss.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`
- Test: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Depends on:** 4.3

**Interfaces:**
- Consumes: From plan `0026-dxy`: `WindowRow`, `WINDOW_ROWS` and `WindowKind` (4.1, 3.6), `sampleWindow` (3.1), the frame model (3.2 to 3.5), `frameRules` (3.6), `growBoxRules` (5.3), the report's pins (7.3) and the browser check (5.1). From this plan: the class `classicyWindowUtilitySide` and its collapsed form (4.1).
- Produces: `WindowKind` gains `titleSide?: "top" | "left"`, absent meaning `"top"`. The row `window.utility-side` of `WINDOW_ROWS` has `windowType: "side-floating-utility-window"`, `collapsedType: "collapsed-side-utility"` and `kind: { selector: ".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide", titleBar: true, titleSide: "left" }`. `frameRules` writes a left-titled kind with the title group down the left edge. The part is reported `exact` or `approximate`, no longer `not-converted`. The rows of the top-titled utility windows gain `:not(.classicyWindowUtilitySide)` in their selectors, so their rules do not reach a side-titled window.

- [ ] **Step 1: Read what Scriptoscope draws** — In the installed `@khawkins98/scriptoscope` (its `dist/types`), read how `composeWindowChrome` draws the two window types and what `sampleWindow` returns for `side-floating-utility-window` on the Reference fixture: the insets (the left one is the bar), the title rectangle, the widgets' rectangles and which cells lie on the left edge. Write the numbers in this section's story with the mind-palace work log tool; the tests below pin them.
- [ ] **Step 2: Write the failing tests** — In `frameCss.test.ts`, on the fixture's model of the type. `it("writes a side-titled kind with its bar down the left")`: every selector starts with the scope and the kind's selector; the title bar's rule has the width of the model's left inset and no `height` from the top inset; each `[data-classicy-control]` wrapper has `top` or `bottom`, `left`, `width` and `height` from its widget's rectangle. `it("draws the collapsed side-titled window from its own type")`: the collapsed rules come from `collapsed-side-utility` and sit under `.collapsed`. `it("keeps the top-titled utility rules off a side-titled window")`: every selector of `window.utility-titled` and `window.utility-untitled` holds `:not(.classicyWindowUtilitySide)`. In `convert.test.ts`: `it("converts the side-titled utility window")`: the report's `window.utility-side` is not `not-converted`, and its rules are in the sheet. In `fixtureReport.test.ts`, the pinned list of `not-converted` parts loses `window.utility-side`, and the part is pinned with the status the fixture gives: `exact`, or `approximate` with its reason and pixel count, as plan `0026-dxy` pins a kind that does not fit.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL: the row's `kind` is `null` and the part is `not-converted`. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts test/fixtureReport.test.ts`
- [ ] **Step 4: Convert the kind** — Give the row its kind. In `frameCss.ts`, a left-titled kind takes the title group from the left edge's cells where a top-titled one takes it from the top's: the runs, fills and the group are fitted as plan `0026-dxy`'s sections 3.2 to 3.5 fit a top edge, with the axes exchanged. A size is declared only where the top-titled rules declare its counterpart (plan `0026-dxy`'s sizes rule). The core lays the bar out as a column (this plan's 4.1), so the rules place and size the parts and never change `flex-direction`. A model that does not fit falls back as section 3.5 of that plan says, and the part is then `approximate`. Add `:not(.classicyWindowUtilitySide)` to the two top-titled utility kinds' selectors.
- [ ] **Step 5: Check it in the browser** — In `scripts/host/main.tsx`, the page of windows gains a utility window with `titleBarSide="left"`, open and collapsed, so the pixel check of plan `0026-dxy`'s section 5.1 compares it with Scriptoscope's drawing. Expected: 0 different pixels for a part reported `exact`. One browser at a time. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter run check:pixels`
- [ ] **Step 6: Run the package's tests** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope-converter): the side-titled utility window`. — `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/emit/frameCss.test.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts test/fixtureReport.test.ts`

### 8.2: The converter: the pop-up window

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/popupWindow.ts`
- Create: `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts`
- Modify: `packages/kaleidoscope-converter/src/parts.ts`
- Modify: `packages/kaleidoscope-converter/src/sample.ts`
- Modify: `packages/kaleidoscope-converter/src/emit/frameCss.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`
- Test: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Depends on:** 2.7, 3.3, 8.1

**Interfaces:**
- Consumes: From plan `0026-dxy`: the same interfaces as 8.1, and `Cell` of 3.1, whose sampling leaves out the cells with the edge `popup` or `widget`. From this plan: `.classicyWindowPopup`, its tab (`.classicyWindowTitle`) and its two grow boxes with `data-classicy-corner` (2.2, 2.4). From Scriptoscope: the window family 63 `popup-window`, its tab data (`pdX`, `pdLen`: the tab's plate starts 10 pixels in from `pdX` and ends 10 before `pdX + pdLen`) and `popupRawBlits(layout)`, whose rectangle lists of types 5 and 6 follow the content's top left and top right corners.
- Produces: The row `window.popup` has `windowType: "popup-window"`, `collapsedType: null` and `kind: { selector: ".classicyWindow.classicyWindowPopup", titleBar: true }`. In `popupWindow.ts`: `export interface PopupTab { left: number; width: number; height: number; art: Image }` and `export function popupTabOf(source: SchemeSource, samples: FrameSamples): PopupTab | null`, the tab's place on the top edge and its picture, or `null` when the scheme's type has no tab cells; and `export function popupRules(model: WindowModel, tab: PopupTab | null, source: SchemeSource, scope: string, art: ArtStore): Rules`. The part `window.popup` is reported with what its open form's check gives; its closed form is the open form's top edge alone and is not checked, and the report's reason says so. The part `window.popup.grow-box` is reported as the other grow boxes are.

- [ ] **Step 1: Read what Scriptoscope draws** — In the installed package's types and on the Reference fixture: whether `composeWindowChrome` draws `popup-window` with its tab (and with which options: the tab's title width, `pdX`, `pdLen`), what `sampleWindow` returns for the type, which cells have the edge `popup`, and what `popupRawBlits` gives for the two corner pictures. A public request to collapse a pop-up window keeps it open in Scriptoscope, so there is no closed drawing to sample. Write what was found in this section's story; the tests pin the numbers.
- [ ] **Step 2: Write the failing tests** — `popupWindow.test.ts`, on the fixture. `it("finds the tab on the top edge")`: `popupTabOf` gives the left, width and height read in Step 1, and a picture of that size. `it("draws the tab as the window's title area")`: the rules give `.classicyWindowTitle` under the kind the tab's picture, its height, and a left margin equal to the tab's left; the title bar itself has no picture. `it("draws the scheme's two corner pictures on the two grow boxes")`: the rule for `.classicyWindowResizer[data-classicy-corner="top-left"]` has the picture of the type 5 list and its size, and `"top-right"` the type 6 list's. `it("draws a closed pop-up window as its tab")`: under `.collapsed` the window keeps the tab's rules and its frame rules for the sides and the bottom are gone. `it("gives no rules for a scheme without the type")`: on a source without `popup-window`, no rule and a `not-converted` report with the reason that the scheme has no such window. In `convert.test.ts`: `it("converts the pop-up window")`. In `fixtureReport.test.ts`, the pinned `not-converted` list loses `window.popup`, and the part is pinned with the status the fixture gives and the reason for its closed form.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, `popupWindow.ts` does not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/convert.test.ts test/fixtureReport.test.ts`
- [ ] **Step 4: Sample the tab and convert the kind** — In `sample.ts`, the file of plan `0026-dxy`'s section 3.1, keep the cells with the edge `popup` in a list of their own, `tabCells`, beside the frame's cells, which stay as they are. `popupTabOf` reads the tab from them. `convertWindows` gives the row to `popupRules`, which calls `frameRules` for the frame of the sides and the bottom and adds the tab's and the corners' rules. A scheme whose tab cannot be read keeps Platinum's inherited tab, and the part is `approximate` with that reason.
- [ ] **Step 5: Check it in the browser** — The host page gains an open pop-up window and a closed one. Expected: 0 different pixels for the open form when the part is `exact`; the closed form is looked at by eye beside the open one, and what was seen goes in the story's work log. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter run check:pixels`
- [ ] **Step 6: Run the package's tests** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope-converter): the pop-up window`. — `git add packages/kaleidoscope-converter/src/parts/popupWindow.ts packages/kaleidoscope-converter/src/parts/popupWindow.test.ts packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/convert.test.ts test/fixtureReport.test.ts`

### 8.3: The converter: small bars and a pair of arrows at each end

**Files:**
- Modify: `packages/kaleidoscope-converter/src/parts/scrollBars.ts`
- Modify: `packages/kaleidoscope-converter/src/emit/packageFiles.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/scrollBars.test.ts`
- Test: `packages/kaleidoscope-converter/src/emit/packageFiles.test.ts`
- Test: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Depends on:** 5.2, 6.2, 6.3

**Interfaces:**
- Consumes: From plan `0026-dxy`: `SCROLL_BAR_ROWS`, `convertScrollBars` and the strip helpers (6.1, 6.4), whose rows list the small forms (ids -8270 to -8249), the double-headed forms and the ghost forms as unused; the registration that `packageFiles.ts` writes (4.2). From this plan: the classes `classicyScrollAreaSmall` and `classicyWindowSmallScrollBars` (5.1), the twins and `classicyDesktopDoubleArrows` (6.2), and the layout keys `scrollBar.small` and `scrollBar.arrows` (1.1).
- Produces: `Converted` results of the scroll bars carry `layout: { scrollBar: { small: boolean; arrows: ["single", "double"] } }`, which `packageFiles.ts` merges into the layout it registers (over Platinum's `small: true` and `arrows: ["together", "single"]`). A scheme with the small forms has `small: true`, the part `scroll-bar.small` converted, its rules under `${scope} .classicyScrollAreaSmall`, and `--window-scrollbar-size` set to the small art's thickness on `.classicyWindowSmallScrollBars` and `.classicyScrollAreaSmall`; its normal bars' selectors are guarded by `:not(.classicyScrollAreaSmall *)` in place of `:not(.classicyWindowUtility *)`. A scheme without them has `small: false` and keeps the guard it had. Under `.classicyDesktopDoubleArrows` the twins are drawn: from the double-headed forms when the scheme has them (the part `scroll-bar.double`), else with the single arrows' pictures.

- [ ] **Step 1: Read the forms** — In the Reference fixture and in Scriptoscope's manifest: which of the small ids and of the double-headed ids the fixture has, the size of each picture, and whether `composeScrollbar` takes an option that draws a small or a double-headed bar. Write it in this section's story. If it draws neither, the two parts have no reference drawing and are `unchecked` with plan `0026-dxy`'s `UNCHECKED_REASON`.
- [ ] **Step 2: Write the failing tests** — In `scrollBars.test.ts`, on the fixture and on a source without the small forms. `it("draws the small bars under the small class")`: every selector of `scroll-bar.small` holds `.classicyScrollAreaSmall`, the bar's thickness is the small art's (11 on the fixture, if Step 1 found it so) and the thumb's fixed length is the small thumb's. `it("sets the small thickness where the core reads it")`: a rule on `${scope} .classicyWindowSmallScrollBars` and `${scope} .classicyScrollAreaSmall` declares `--window-scrollbar-size` and `--window-scrollbar-arrow-size`. `it("keeps the normal bars off a small scroll area")`: every selector of the two normal parts holds `:not(.classicyScrollAreaSmall *)` and none holds `.classicyWindowUtility`. `it("leaves a utility window's bars alone without small art")`: on the source without the forms, `layout.scrollBar.small` is `false`, the guard is `:not(.classicyWindowUtility *)` and `scroll-bar.small` is `not-converted`. `it("offers one arrow or a pair at each end")`: `layout.scrollBar.arrows` equals `["single", "double"]` on both sources. `it("draws the pair from the double-headed forms")`: under `.classicyDesktopDoubleArrows`, the four arrows of a bar take the double-headed strip's four squares, each with its pressed form. `it("draws the single arrows twice without them")`: on a source without the double-headed forms, `scroll-arrow-start-twin` has the start arrow's picture and `scroll-arrow-end-twin` the end arrow's. `it("no longer lists the small and the double-headed forms as unused")`: only the ghost forms remain. In `packageFiles.test.ts`: `it("registers the scheme's scroll bar layout over Platinum's")`: the written registration's `layout.scrollBar` has the converted `small` and `arrows` and keeps Platinum's other keys. In `fixtureReport.test.ts`, the pinned `unused` list loses the small and the double-headed forms, and the two parts are pinned with the status the fixture gives.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL: the small and the double-headed forms are reported unused and the layout has no `arrows`. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts src/emit/packageFiles.test.ts test/fixtureReport.test.ts`
- [ ] **Step 4: Convert the small bars and the pair** — In `scrollBars.ts`: move the small and the double-headed ids from the rows' `unused` maps to `forms` (a row `scroll-bar.double` for the second); build the small strips with the helpers the normal ones use; choose the guard by whether the scheme has the small forms; write the twins' rules under `.classicyDesktopDoubleArrows`, with `order: 12` and `order: 28` left to the core. In `packageFiles.ts`, merge a converter's `layout` into the registered one, group by group. A size is declared only where the normal bar's rules declare one (plan `0026-dxy`'s sizes rule).
- [ ] **Step 5: Check it in the browser** — The host page gains a utility window whose content overflows, and a switch that dispatches `ClassicyDesktopSetScrollArrows` with `"double"`. Expected: the small bars and the four arrows draw the scheme's pictures whole; for a part with a reference drawing, 0 different pixels. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter run check:pixels`
- [ ] **Step 6: Run the package's tests** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope-converter): small scroll bars and a pair of arrows at each end`. — `git add packages/kaleidoscope-converter/src/parts/scrollBars.ts packages/kaleidoscope-converter/src/parts/scrollBars.test.ts packages/kaleidoscope-converter/src/emit/packageFiles.ts packages/kaleidoscope-converter/src/emit/packageFiles.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts src/emit/packageFiles.test.ts test/fixtureReport.test.ts`

### 8.4: The converter: the alternate zoom box

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/zoomBoxes.ts`
- Create: `packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts`
- Test: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Depends on:** 7.1, 8.1

**Interfaces:**
- Consumes: From plan `0026-dxy`: `ElementRow`, `formsOf`, `ConvertPart`, `PARTS` and the sprite helper `placeSprite` (4.1, 6.1). From this plan: `data-classicy-zoom-mode` on `[data-classicy-control="zoom"]` (7.1).
- Produces: `export const ZOOM_BOX_ROWS: readonly ElementRow[]`, one row `window.zoom-alternate` with the forms `document: -14329`, `utility: -14297` and `side: -14289`, and `export const convertZoomBoxes: ConvertPart`, added to `PARTS`. Each picture is four cells of the widget's size: the left column is the box of a vertical zoom and the right the box of a horizontal one, with the pressed form under each. A scheme without the pictures gives no rule and a `not-converted` report, and a zoom box with a direction then keeps the scheme's plain zoom box.

- [ ] **Step 1: Write the failing tests** — `zoomBoxes.test.ts`, on the fixture and on a source given a 2 by 2 picture of four cells of the fixture's widget size under the id -14329, each cell one flat color, as plan `0026-dxy`'s section 6.3 gives a source its alternate check box forms. `it("draws the left column for a vertical zoom and the right for a horizontal one")`: under the document kinds, `[data-classicy-control="zoom"][data-classicy-zoom-mode="vertical"] .classicyWindowZoomBox` has the top left cell and its `:active` rule the bottom left; `"horizontal"` has the top right and the bottom right. `it("draws a utility window's from its own picture")`: with -14297 given, the same under the utility kinds; with -14289, under `.classicyWindowUtilitySide`. `it("leaves a box with a direction to the plain zoom box without the picture")`: on the fixture, if it has none of the three pictures, no rule names `data-classicy-zoom-mode` and `window.zoom-alternate` is `not-converted` with the reason that the scheme has no alternate zoom box. `it("is exact when the scheme has the picture")`: a sprite needs no check. In `fixtureReport.test.ts`, pin the part with what the fixture gives.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `zoomBoxes.ts` does not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/zoomBoxes.test.ts`
- [ ] **Step 3: Convert the cells** — Write the rows and the converter with the sprite helper, and add it to `PARTS` after the windows. The cell order is this plan's reading of the one example scheme that has the picture (`1138`: the line across is on the left): the check of 8.5 looks at that scheme, and if its left cell is the line down, exchange the columns here and in the test.
- [ ] **Step 4: Run the package's tests** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope-converter): the alternate zoom box`. — `git add packages/kaleidoscope-converter/src/parts/zoomBoxes.ts packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/zoomBoxes.test.ts test/fixtureReport.test.ts`

### 8.5: The converter: the example schemes and the documents

**Files:**
- Modify: `packages/kaleidoscope-converter/README.md`
- Modify: `packages/kaleidoscope-converter/AGENTS.md`
- Modify: `docs/APPEARANCE-PACKAGES.md`

**Depends on:** 8.2, 8.3, 8.4

**Interfaces:**
- Consumes: The four conversions of 8.1 to 8.4; plan `0026-dxy`'s `check:schemes` (8.1) and its documents (8.4).
- Produces: The counts of the 18 example schemes with the five parts converted, kept for the pull request. The converter's README and guide list the five parts as converted, with what each needs from the scheme and what a scheme without it gets.

- [ ] **Step 1: Convert the 18 example schemes** — Expected: each scheme matches its locked SHA-256 and converts without a throw. Keep, for each scheme, the status of `window.utility-side`, `window.popup`, `scroll-bar.small`, `scroll-bar.double` and `window.zoom-alternate`. Open the scheme `1138` in the host page and look at its two alternate zoom boxes: the box of a window with `zoomMode="vertical"` shows the line across. If it shows the line down, do what 8.4's third step says. — `pnpm --filter @classicy/kaleidoscope-converter run check:schemes`
- [ ] **Step 2: Write the documents** — In the package's README, the table of parts: the five rows change from "not converted" or "unused" to what the conversion gives, each with one sentence on what a scheme without the art gets (Platinum's part, or the scheme's plain part). In its `AGENTS.md`: the row and file of each part, and that a converted package offers the arrow layouts `single` and `double`. In `docs/APPEARANCE-PACKAGES.md`, where it describes converted packages, one sentence on the five parts.
- [ ] **Step 3: Run the checks** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check packages/kaleidoscope-converter docs/APPEARANCE-PACKAGES.md`
- [ ] **Step 4: Commit** — Message: `docs(kaleidoscope-converter): the five parts it now converts`. — `git add packages/kaleidoscope-converter/README.md packages/kaleidoscope-converter/AGENTS.md docs/APPEARANCE-PACKAGES.md`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Phase 9: Release notes, verification and delivery

### 9.1: The release notes and the upgrade guide

**Files:**
- Modify: `docs/RELEASE-NOTES-4.8.md`
- Modify: `docs/UPGRADING.md`
- Modify: `docs/AGENT-REFERENCE.md`

**Depends on:** 2.7, 3.2, 3.3, 4.4, 5.3, 6.4, 7.2

**Interfaces:**
- Consumes: Every part of phases 1 to 7.
- Produces: The release notes of the minor release this lands in name each addition and the one thing a host can see change without asking for it. `docs/AGENT-REFERENCE.md`'s Named parts has a row for each part of the reference this plan named for the first time.

- [ ] **Step 1: Write the release notes** — In `docs/RELEASE-NOTES-4.8.md` (plan `0026-dxy`'s section 8.4 creates it; if this plan lands first, create it in the form of `docs/RELEASE-NOTES-4.0.md` and link it from `docs/UPGRADING.md`): a part "Windows and scroll bars" with one paragraph each for the pop-up window and the Finder's two commands, the side-titled utility window, small scroll bars, the three arrow layouts and the zoom box's direction; the four layout keys, each with what a package that does not set it draws; and "What changes without asking": `windowType`'s type has a third value, which a host that switches over it exhaustively sees at compile time; under Platinum a utility window's scroll bars are 11 pixels thick where they were 7; the Themes tab has a scroll arrow menu under Platinum and no Smart Scrolling check box under any package; `smartScrolling` and its action still work; a saved state loads unchanged.
- [ ] **Step 2: Add the named parts** — Run the documentation guard: where it says that a citation names a part with no row in `docs/AGENT-REFERENCE.md`'s Named parts, add the row. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 3: Run the checks** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check docs`
- [ ] **Step 4: Commit** — Message: `docs: release notes for pop-up windows, side title bars, small scroll bars, arrow layouts and zoom directions`. — `git add docs/RELEASE-NOTES-4.8.md docs/UPGRADING.md docs/AGENT-REFERENCE.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 9.2: Verification and delivery

**Depends on:** 9.1

**Interfaces:**
- Consumes: The whole branch.
- Produces: The five CI checks pass; the three shipped packages' own tests pass; System 7's and Windows 98's sources are unchanged; each part was looked at under Platinum beside its reference; the pull request's description is drafted.

- [ ] **Step 1: Run CI's five checks** — Expected: each exits 0. — `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`
- [ ] **Step 2: Run the packages' own tests and builds** — Expected: PASS, and each package's `verify:dist` passes. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && pnpm --filter @classicy/appearance-platinum build && pnpm --filter @classicy/appearance-system7 build && pnpm --filter @classicy/appearance-windows98 build`
- [ ] **Step 3: Confirm the other two packages are unchanged** — Expected: no output. The one file under a package of theirs that this plan changes is the shared capture script, `packages/appearance/system7/bin/capture-references.mjs`, which holds Mac OS 8.5's scenes too. — `git diff --stat origin/main -- packages/appearance/system7/src packages/appearance/windows98/src packages/appearance/system7/package.json packages/appearance/windows98/package.json`
- [ ] **Step 4: Look at each part under Platinum** — With the example app running, one browser, under Platinum: a Finder folder made a pop-up window from the View menu, closed by a click on the desktop, opened by its tab, slid along the edge, dragged off and dropped back; the Application Switcher's palette in its horizontal form, collapsed and expanded; HyperCard's Tools palette with content that overflows (11-pixel bars); the Themes tab's scroll arrow menu, both layouts; a window with `zoomMode="vertical"` from Storybook. Then switch to System 7 and to Windows 98: the folder is a document window, the View menu has no new item, the Themes tab has no arrow menu, and nothing else differs from `main`. Write what was seen, with a screenshot of each under `.playwright-mcp/`, in this section's story. Stop only the server this step started. — `nice -n 15 pnpm preview`
- [ ] **Step 5: Run the parity checks that exist for the parts touched** — Follow `bin/parity/README.md`: shoot the window and scroll area stories under Platinum and compare them with the branch point's. Expected: the only differences are the utility window's scroll bars and the stories this plan added. — `nice -n 15 pnpm parity:shoot`
- [ ] **Step 6: Draft the pull request** — Write the description to a file outside the repository: what each phase added, the assumptions listed in this plan's Residual risk with what the build found for each (the tab's place, the tear-off distance, the menu's wording, the small grip, the cell order of the alternate zoom box), every place where a test was corrected to a measured value, and the captures added. No push, no pull request and no merge until the owner says so.

**Validation:** `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm test`

## Acceptance Criteria

- [ ] CI's five checks pass on the branch: `pnpm lint`, `pnpm exec tsc --noEmit -p .`, `pnpm storybook:typecheck`, `pnpm test`, and `pnpm build:source && pnpm --filter classicy-example build`.
- [ ] The three shipped layouts parse to themselves. Platinum's layout holds `window.popup: true`, `window.sideTitleBar: true`, `scrollBar.small: true` and `scrollBar.arrows: ["together", "single"]`; System 7's and Windows 98's hold none of the four.
- [ ] `git diff --stat origin/main -- packages/appearance/system7/src packages/appearance/windows98/src` prints nothing, and both packages' own tests pass unchanged.
- [ ] Under Platinum a Finder folder becomes a pop-up window from the View menu and from a drop at the desktop's bottom edge, closes to its tab when it leaves the front, opens at a click on its tab, slides along the edge, resizes from its two top corners, and comes off the edge when its tab is dragged up.
- [ ] Under a package without `window.popup` the same folder is a document window and the View menu has no new item; under the Windows commands it has none either.
- [ ] A utility window with `titleBarSide="left"` has its bar down the left under Platinum and on top under the other two packages; collapsed, it keeps its height. The Application Switcher's horizontal palette draws as it did before, pixel for pixel, through the general rules.
- [ ] Under Platinum a utility window's scroll bars are 11 pixels thick, a window or a scroll area that asks for small bars gets them, and a utility window that asks for normal bars keeps them. Under the other two packages no scroll bar changes.
- [ ] `scrollArrows` and `smartScrolling` stay in step through both actions; a saved state without `scrollArrows` loads unchanged; under a layout that lists `double` a bar has four arrows and each twin scrolls, presses and dims with its arrow.
- [ ] The Themes tab shows the scroll arrow menu under Platinum, with its two layouts, and no control for it under System 7 and Windows 98.
- [ ] A window with `zoomMode` `horizontal` or `vertical` carries the attribute on its zoom box, except under a package whose zoom maximizes; Platinum draws the two glyphs of Figure 5-8.
- [ ] Every class, part and attribute this plan adds is in the vocabulary, and `node bin/generate-vocabulary.ts --check` exits 0.
- [ ] `EVIDENCE.md` has a row for each value read from a capture or a figure, `PlatinumEvidence.test.ts` passes, and the capture index lists the five new captures and Figure 5-8.
- [ ] The reference, the architecture notes, Platinum's guide, the release notes and Storybook describe each part, and the documentation guard passes.
- [ ] After phase 8 the converter reports `window.utility-side`, `window.popup`, `scroll-bar.small`, `scroll-bar.double` and `window.zoom-alternate` with what each conversion gives, the Reference scheme's pinned report is updated, and the 18 example schemes convert without a throw.

## Self-Review

| Requirement | Delivered by |
|---|---|
| Layout keys and what a missing key means | 1.1 (type, schema, tests of good and bad values); Platinum's four keys in 3.3, 4.3, 5.2 and 6.3 |
| The pop-up window: the effective kind, the record, collapse-all | 2.1 |
| The pop-up window: its place, the bar without boxes, the tab | 2.2 |
| The pop-up window: opening and closing, closing on losing the front | 2.3 |
| The pop-up window: two grow boxes in the top corners | 2.4 |
| The pop-up window: sliding, the 32 pixels, coming off the edge | 2.5 |
| The pop-up window: docking at the bottom band, the tab-shaped outline | 2.6 |
| The Finder's pop-up windows: the map, the action, the carry on a move | 3.1 |
| The Finder's pop-up windows: the window's kind, the two commands, opening a closed one | 3.2 |
| Platinum's pop-up window, from Mac OS 8.5 captures | 1.2 and 3.3 |
| The side-titled utility window: the prop, the class, the core's rules, the collapsed form | 4.1 |
| The side-titled utility window: the three measures | 4.2 |
| The side-titled utility window: the palette on the prop, Platinum's rules on the class | 4.3 |
| Small scroll bars: the props, the context, the classes, the core's rule | 5.1 |
| Small scroll bars: Platinum's knobs and rule | 5.2 |
| Arrow layouts: the preference, both actions, the layout drawn | 6.1 |
| Arrow layouts: the desktop's class and the twins | 6.2 |
| Arrow layouts: the Themes tab's control, Platinum's two layouts | 6.3 |
| The zoom box's direction: the attribute | 7.1 |
| The zoom box's direction: Platinum's two glyphs and their evidence | 7.2 |
| What the other packages draw: nothing new, no file changed | each core section's test under the default layout; 4.3, 5.1 and 6.2 run both packages' tests; 9.2 checks the diff |
| The converter's five parts | 8.1 (side-titled), 8.2 (pop-up window), 8.3 (small bars and the pair of arrows), 8.4 (alternate zoom box), 8.5 (example schemes and documents) |
| Documentation and Storybook | 2.7, 3.2, 3.3, 4.4, 5.3, 6.4, 7.2, 8.5 and 9.1 |
| Error handling: a bad `scrollBar.arrows` fails the schema | 1.1 |
| Error handling: a stored `scrollArrows` that is no layout; a bad action | 6.1 |
| Error handling: a bad `ClassicyAppFinderSetFolderPopup` | 3.1 |
| Error handling: `onPopupChange` called and the kind unchanged | 2.5 and 2.6 store the place whatever the app does; Architecture notes the one difference from the design |
| Error handling: `titleBarSide` on a document or modal window; `windowType="popup"` on a modal one | 4.1 and 2.1 |
| Error handling: an untrusted action | 6.1 (the desktop action is on the guarded floor); 3.1 (the Finder's action is a Finder action, routed as the folder view's) |
| Edge case: a desktop narrower or lower than a pop-up window | 2.2 |
| Edge case: the package changes while a pop-up window is docked | 2.1 and 2.5 |
| Edge case: two tabs at the same place | no code: they overlap, as the design says; 2.7 documents it |
| Edge case: a pop-up window's app opens a dialog | 2.3 |
| Edge case: a zoomed window is docked | 2.6 |
| Edge case: a side-titled window with a title and `utilityTitle` | 4.1 |
| Edge case: a small scroll area inside a normal window | 5.1 |
| Edge case: `double` chosen, then a package that does not draw it | 6.1 and 6.2 |
| Edge case: a bar too short for four arrows | 6.2 (the twins are flex items of the arrow's size; the track shrinks first, as today) |
| Edge case: a zoom direction under a maximizing package | 7.1 |
| Testing: the schema, each part, Platinum's sheet, the unchanged packages | the test steps of 1.1 to 7.2; 9.2 runs everything |
| Testing: browser checks beside the Mac OS 8.5 references | 3.3, 5.2, 7.2 and 9.2 |
| Testing: the converter's parts on the fixture and against Scriptoscope | 8.1 to 8.4 |

**Placeholder scan:** Every step was read for "TBD", "TODO", "as appropriate", "handle edge cases", "similar to" and for a step with no checkable result: none found. Four kinds of step tell the implementer to read a fact before writing a rule, and each says where the fact is and what to do with each outcome: the Mac OS 8.5 captures (1.2, whose four answers 3.2 and 3.3 use, each with this plan's default); the page of the guidelines that holds Figure 5-8 (7.2); what Scriptoscope draws for each of the converter's parts (8.1 to 8.4, Step 1); and where the documents name an existing action or prop (3.2, 6.4), found by search. A handful of steps say "the test that pins the whole layout" or "the tests that read the horizontal palette's bar" where one test is named and its neighbors are found by the class they read.
**Residual risk:** Ten risks remain, most of them assumptions of the design that the build can settle.

- **The pop-up window's look waits for captures.** Platinum's tab, frame and corner handles (3.3) are measured from Mac OS 8.5 captures that section 1.2 takes through an emulator on the web. If the site cannot be reached, 3.3 waits and everything else goes on: the core's pop-up window works with a package's own look or with none.
- **Three behaviors are assumptions.** Where the tab sits on its window and what sets its width; the 32 pixels at which a dragged tab comes off the edge; whether a window docked by a drop is open or closed (this plan closes it). Section 1.2's captures answer the first and the third, and the sections that use them say what to change. The 32 pixels have no source.
- **The menu's wording.** "View as Window" and "View as Pop-up Window" follow the casing of "View as Icons"; the capture of Mac OS 8.5's View menu (1.2) settles it, and 3.2 says to follow the capture.
- **A freed window whose app ignores `onPopupChange`.** It stays on the bottom edge at the pointer's left, where the design said it goes back. Architecture says why.
- **Small bars have no picture.** The 11 pixels come from Apple's sample code and Kaleidoscope's reference; the small thumb's grip, 5 by 6, is a proportion. No shipped Mac OS 8.5 software with small bars was found, so `EVIDENCE.md` gets no row.
- **A utility window's bars change under Platinum.** They grow from 7 pixels to 11, and the grow box with them. A host whose palette was laid out around 7-pixel bars sees it; the release notes say so.
- **Platinum offers two layouts.** Mac OS 8.5's panel offered two, so Platinum lists `together` and `single`. One word in its layout would offer the third; the core draws it already.
- **The zoom glyphs rest on a figure, not a capture.** The owner's ruling asked for a capture; none can exist, since no shipped Mac OS 8.5 window zooms one way. Figure 5-8 of the guidelines stands in for it.
- **The converter's five parts depend on what Scriptoscope draws.** Its pop-up window has no closed drawing, and its scroll bar may draw neither the small nor the double-headed forms: those parts are then converted and reported `unchecked` or `approximate`, each with its reason. The cell order of the alternate zoom box is read from the one example scheme that has the picture.
- **Kaleidoscope's legal note.** Its two scheme documents say the `wnd#` and `cinf` structures may not be interpreted by other software without written consent. The converter reads schemes through Scriptoscope; whether the note matters for it is the owner's call, and this plan does not decide it.

## Next Steps

1. To start: read design `0027-oi2`, then Constraints and Architecture, then section 1.1. Run in the plan's order on one branch, or run the five tracks Architecture names side by side after 1.1, each on a branch of its own cut from `feat/core-parts`, and merge them one at a time.
2. No section waits for the owner. The owner ruled on the six open questions of the design on 2026-12-29; the assumptions that remain are in Residual risk, each with the section that settles it.
3. Phase 8 waits for plan `0026-dxy`: build it on a branch that holds that plan's converter, after its sections 3.1 to 3.6, 4.1 to 4.3, 5.1, 5.3, 6.1, 6.4, 7.3 and 8.1 are complete.
4. Each section has a story, created on 2026-12-29: `0310-ihs` (section 1.1) to `0341-54q` (section 9.2), in the plan's order. A story is titled "Core parts N.M: ...", tagged `kaleidoscope` and `core-parts`, linked to its section and depending on the stories of the sections its section depends on. Move a story and its section together as work goes on. A section added later gets a story the same way.
5. Owner: release this as a minor version; rename `docs/RELEASE-NOTES-4.8.md` if the minor released is another.
6. Owner: decide whether Platinum should offer the third arrow layout (one word in its layout), and whether Kaleidoscope's legal note matters for the converter.
7. After the merge: System 7's and Windows 98's own look for a part, should the owner want one, is a design of its own; this plan leaves both packages as they are.
8. Out of scope here and left for later designs: opening a closed pop-up window under a dragged icon, lining tabs up, the two pop-up window sounds, small forms of other controls, and a title bar on the right or the bottom.
