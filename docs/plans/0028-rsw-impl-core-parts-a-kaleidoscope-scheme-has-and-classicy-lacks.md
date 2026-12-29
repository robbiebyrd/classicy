---
id: 0028-rsw
title: 'Core parts a Kaleidoscope scheme has and Classicy lacks: implementation'
type: impl
status: pending
priority: "3"
effort: XL
created: "2026-12-29T06:04:25.596Z"
updated: "2026-12-29T06:42:56.065Z"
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

**The zoom box (phase 7).** The title bar writes `data-classicy-zoom-mode` on the zoom box's wrapper. Platinum's two glyphs are one line each across the whole box, placed with the full glyph's inset counted from the far edge (3 pixels before the line and 5 after, where the full glyph has 5 and 3), so they need no new number.

**The converter (phase 8).** Plan `0026-dxy` builds `@classicy/kaleidoscope-converter` with a table of parts in which these five are rows that report "not converted" or forms that report "unused". Phase 8 gives each row its conversion with that plan's own tools (the frame model, the strip and the sprite) and changes its pinned report. The Reference scheme has neither new window type and no alternate zoom picture, so those conversions are tested on synthetic samples and checked in a browser on the example scheme `1138`, which has all of them; the pop-up window, the small bars and the pair of arrows have no reference drawing in Scriptoscope and are reported `unchecked`. It runs after the sections of plan `0026-dxy` it names are built; phases 1 to 7 and 9.1 do not wait for that plan.

**Names.** Props: `windowType` gains `"popup"`; `onPopupChange`, `titleBarSide`, `scrollBarSize` on `ClassicyWindow`; `smallBars` on `ClassicyScrollArea`; `zoomMode` on the title bar. Classes: `classicyWindowPopup`, `classicyWindowUtilitySide`, `classicyWindowSmallScrollBars`, `classicyWindowFullScrollBars`, `classicyScrollAreaSmall`, `classicyDesktopDoubleArrows`, `classicyScrollBarArrowStartTwin`, `classicyScrollBarArrowEndTwin`. Parts: `scroll-arrow-start-twin`, `scroll-arrow-end-twin`. Attributes: `data-classicy-corner` (`top-left`, `top-right`) on a pop-up window's two grow boxes, `data-classicy-zoom-mode` (`horizontal`, `vertical`). Store: `scrollArrows` and `ClassicyDesktopSetScrollArrows`; the Finder's `folderPopups` and `ClassicyAppFinderSetFolderPopup`. Platinum's knobs: `scrollbar.smallSize`, `scrollbar.smallThumbGripWidth`, `scrollbar.smallThumbGripHeight`.

**Where this plan differs from the design.** (1) The design says a freed pop-up window whose app does not change its kind goes back where the move found it. The core cannot know at the release what the app will do, so this plan stores the freed place then: such a window stays on the bottom edge at the pointer's left, open. (2) The Mac OS 8.5 capture scene is added to `packages/appearance/system7/bin/capture-references.mjs`, the one capture script of the repository, which holds Mac OS 8.5's scenes already. No file of System 7's or Windows 98's sources, sheets or layouts changes. (3) The design cites Figure 5-8 of the guidelines for the two one-direction zoom boxes. In the repository's copy of the 1997 edition that figure has its caption and its labels and no picture; the picture is Figure 2 of the 1996 draft, which lies beside it in Platinum's `resources/`, and section 7.2 measures that.

**What can run side by side.** After 1.1, five tracks are independent: the pop-up window (1.2, phase 2, phase 3), phase 4, phase 5, phase 6 and phase 7. They meet in a few files (`ClassicyWindow.tsx` and `.scss`, the vocabulary's input, `platinum.json`, the pins of Platinum's layout in `ClassicyPlatinum.test.ts` and `ClassicyDesktop.layout.test.tsx`, `docs/reference/04-01-windows.md`, `04-components.md`, `08-02` and `08-03`), each in a place of its own. Run one after another on one branch they never conflict; run on branches of their own they merge with small conflicts, where both sides are kept.

**Tech Stack:** TypeScript, React and SCSS in the core and in Platinum; zod for the layout schema; vitest with Testing Library under jsdom for every test that always runs; Sass's `compileString` in the sheet tests, as the existing ones use it; Biome; Storybook. The Mac OS 8.5 captures come from the repository's capture script (Playwright driving an emulator on the web). Figure 2 of the guidelines' 1996 draft is taken from its PDF with poppler's `pdfimages`. Phase 8 uses the stack of plan `0026-dxy`. No dependency is added.

## Constraints

- Work in a new worktree, never in the main checkout `~/classicy`: `git worktree add ~/classicy/.worktrees/core-parts -b feat/core-parts origin/main`, then `pnpm install` there. Do not switch, pull or commit in the main checkout. Every command of this plan runs from the worktree's root.
- Before each commit, `git branch --show-current` prints the branch the section is built on and `git diff --cached --stat` lists only that section's files. A commit message is the step's message followed by the session's `Co-Authored-By` line.
- Pushing: on 2026-12-29 the owner allowed a build's agents to push the feature branch and open one draft pull request for this plan, so that CI checks the work. The question was put about a build run by the planning session, so whoever builds confirms it once with the owner before the first push. Never a forced push, never a push to `main`, never a merge: the owner merges.
- Move a section to `in_progress` when it starts and to `complete` when its validation passes, with the mind-palace tools, and move its story with it (Next Steps says which story is a section's). Never edit a plan or a story as a file.
- The spec is design `0027-oi2`. Where this plan differs from it, Architecture says so and why.
- A layout key that is absent keeps what the core does without it. `packages/appearance/system7/src` and `packages/appearance/windows98/src` do not change, and neither package's layout, theme or sheet. The one file under either package this plan changes is the shared capture script `packages/appearance/system7/bin/capture-references.mjs` (1.2).
- Phase 8 changes `packages/kaleidoscope-converter`, which plan `0026-dxy` builds. Start a section of phase 8 only when the sections of that plan it consumes are complete in the branch it is built on. Phases 1 to 7 and 9.1 need nothing from that plan.
- The repository's hard rules hold for every line: no bare pixel literal and no literal color in SCSS (a theme knob, a `--window-*` variable or a `--color-*` token); no `!important`, and a state rule follows the base rule it overrides; library code logs through `classicyLog`; assets are read at render; a keyboard equivalent uses Control or Option, never Command (the two new View menu commands have none).
- Generated files are never edited by hand: the barrel `index.ts` files and the vocabulary's two outputs (`ClassicyVocabulary.ts`, `_vocabulary.scss`). `ClassicyVocabulary.json` is the generator's input and is edited: a section that adds a class, a part or an attribute lists it there in the same commit. The two outputs hold only the states and the components' root classes, so no section of this plan changes them, and `node bin/generate-vocabulary.ts --check` still exits 0.
- A test asserts the exact value this plan gives (a size, a class, a position, a title). If the code or a capture gives another value, say so in the section's story and correct the test to the measured value; never loosen an equality into a range.
- Platinum's look comes from Mac OS 8.5: a capture in `resources/screenshots/mac-os-8.5/` or a figure of the guidelines, with a row in `EVIDENCE.md` for each value read from one. A value that is this plan's assumption (the small thumb's grip) gets a comment that says so and no row.
- Platinum's layout is pinned whole in three tests: two in `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` and `publishes the layout on the desktop root` in `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`; `FinderOpenWith.look.test.ts` pins its `scrollBar` group besides. A section that adds a key to Platinum's layout (3.3, 4.3, 5.2, 6.3) changes every one of them in its commit.
- A new key in Platinum's `defaults.measurements` is counted in five places, all changed in the same commit: `PLATINUM_KNOB_COUNT` with the regenerated `ClassicyAppearance.themeVars.baseline.json`; the count and the `LOOK_ONLY` list of `ClassicyCoreTheme.test.ts`; the counts and `WORDS` of `ClassicyAppearanceDocs.repo.test.ts`; and the counts and tables of `docs/reference/08-07-css-custom-properties.md` and `docs/architecture/theming.md`. No key is added to the five families Platinum shares with the core's floor. Prefer a `calc()` of variables that exist; only 5.2 adds keys.
- A new partial of Platinum's sheet is included from the mixin of the component it belongs to, not from `platinum.scss`: Storybook's `mirrored.scss` and the converter's `inherited.scss` repeat that file's list and are pinned to it.
- `pnpm test` makes no network request. Only the capture run of 1.2 reaches the network. What a tool extracts from the guidelines' PDF goes to a new empty folder outside the repository, and only the one figure is copied in.
- Browser checks, Storybook and the capture run go one at a time, under `nice -n 15`. Stop only the servers the step itself started. Screenshots go under `.playwright-mcp/`.
- Format with `pnpm exec biome check --write` on the code paths a section touched; never run `pnpm lint:fix` on the whole repository. Biome does not read Markdown: a step that changes only documents runs the documentation tests and no Biome.
- American English in code, comments and documents: color, behavior, gray. In documents a feature of the framework is not described as one operating system's; Mac OS 8 is named as where a behavior comes from, and a package by name only for what it alone draws.
- Review focus: a state saved before this change (no `scrollArrows`, windows recorded as `"document"`) loads and draws as before. Pinned in 6.1 by `reads a state saved before the choice from Smart Scrolling` and in 2.1 by `writes the kind of a window that registers again`.
- Review focus: the person switches to a package without `window.popup` while a pop-up window is docked, and back. It is a document window at its stored place, then docked again. Pinned in 2.1 by `is a document window under a package without the key` and in 2.5 by `slides along the bottom edge`, which keeps the stored top.
- Review focus: a drag let go outside the desktop, or in the docking band beyond the desktop's width, neither frees nor docks. Pinned in 2.5 by `stays docked when let go outside the drag's bounds` and `docks at the bottom of the drag's bounds`.
- Review focus: a desktop narrower than a pop-up window, or lower than it. The window is held at the left edge and capped under the menu bar; the stored size is untouched. Pinned in 2.2 by `is held inside the desktop's width` and `keeps its top under the menu bar`.
- Review focus: a stored arrow layout the active package does not draw, and a stored value that is no layout at all. The package's first layout is drawn and the choice is kept. Pinned in 6.1 by `draws the package's first layout otherwise` and `reads a name it does not know as unset`, and in 6.2 by `does not mark it when the package does not draw the pair`.

## Files

| File | Change | Responsibility |
|---|---|---|
| `src/Appearance/ClassicyAppearanceDefaults.ts` | modify | The leaf module of defaults: the names of the three arrow layouts, which the schema reads at load. |
| `src/Appearance/ClassicyAppearancePackage.ts` | modify | The layout type: the four optional keys and the names of the three arrow layouts. |
| `src/Appearance/ClassicyAppearancePackageSchema.ts` | modify | The layout's schema: the four keys and their bad values. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png` | create | A Mac OS 8.5 reference capture, taken in section 1.2. |
| `packages/appearance/system7/bin/capture-references.mjs` | modify | The repository's capture script: the Mac OS 8.5 scene of the pop-up window. |
| `packages/appearance/platinum/resources/README.md` | modify | The capture index: rows for the five captures and for the draft's Figure 2. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts` | create | The three window kinds and the effective kind under a layout. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` | modify | The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts` | modify | The registry entry's kind, widened. |
| `src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts` | modify | The store record's window kind, widened. |
| `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarTasks.internal.tsx` | modify | The taskbar's question whether a window is secondary: its kind parameter, widened. |
| `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx` | modify | The window reducer: a window that registers again writes its kind. |
| `src/Appearance/vocabulary/ClassicyVocabulary.json` | modify | The vocabulary's input: each class, part and attribute this plan adds. |
| `src/index.ts` | modify | The package's barrel, generated. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` | modify | The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts` | create | The two decisions of a pop-up window's move: slide or come off, and dock. |
| `docs/reference/04-01-windows.md` | modify | The window's new props and the parts "Pop-up windows" and the side bar. |
| `docs/reference/08-03-layout-declarations.md` | modify | The four layout keys. |
| `docs/reference/04-components.md` | modify | The bar's twin arrows and their order; the part attributes `data-classicy-corner` and `data-classicy-zoom-mode`. |
| `docs/architecture/windows.md` | modify | How the pop-up window and the side bar work. |
| `docs/architecture/theming.md` | modify | The part attributes and Platinum's knob counts. |
| `docs/BUILDING-APPS.md` | modify | The pop-up window and small bars for an app's author. |
| `docs/AGENT-REFERENCE.md` | modify | Named parts cited for the first time. |
| `src/SystemFolder/Finder/Finder.folderPopups.test.ts` | create | The tests of section 3.1. |
| `src/SystemFolder/Finder/FinderContext.tsx` | modify | The Finder's data, reducer and manifest: the pop-up folders, and a pop-up folder's window expanded when the folder is opened. |
| `src/SystemFolder/Finder/Finder.popupWindow.test.tsx` | create | The tests of section 3.2. |
| `src/SystemFolder/Finder/Finder.tsx` | modify | The folder window's kind and the two View menu commands. |
| `docs/architecture/finder-and-files.md` | modify | The Finder's pop-up folders. |
| `docs/reference/02-store-dispatch-events.md` | modify | The two scroll arrow actions and the Finder's pop-up folder action. |
| `packages/appearance/platinum/src/styles/components/_WindowPopup.scss` | create | Platinum's pop-up window. |
| `packages/appearance/platinum/src/styles/popupWindow.css.test.ts` | create | The tests of section 3.3. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx` | create | Stories of the pop-up window. |
| `packages/appearance/platinum/src/platinum.json` | modify | Platinum's layout keys and its small bar knobs. |
| `packages/appearance/platinum/src/styles/components/_Window.scss` | modify | The document rules kept off a pop-up window, the pop-up partial included at the end of the window's mixin, the side bar's rules, the zoom glyph rules. |
| `packages/appearance/platinum/src/styles/windowChrome.css.test.ts` | modify | Its tests follow the change of section 3.3. |
| `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` | modify | Its tests follow the change of section 3.3. |
| `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx` | modify | Its tests follow the change of section 3.3. |
| `packages/appearance/platinum/EVIDENCE.md` | modify | Rows for the pop-up window's measurements and the two zoom glyphs. |
| `packages/appearance/platinum/AGENTS.md` | modify | The package's guide: the four parts it draws. |
| `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts` | modify | The cascade guard's list of ties that never meet: the side bar's in, the palette's out. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts` | create | The side bar's class name and the question the measures ask. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts` | modify | The smallest size of a side-titled window. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts` | modify | The title bar's depth: none for a side bar. |
| `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts` | modify | The content rectangle's fallback beside a side bar. |
| `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherPalette.internal.tsx` | modify | The palette passes its bar's side to the window. |
| `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss` | modify | The palette's sheet, without the side bar's layout. |
| `packages/appearance/platinum/src/styles/components/_ApplicationSwitcher.scss` | modify | The palette's own rules, without the side bar's. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx` | modify | Stories of the side-titled utility window and of the zoom directions. |
| `docs/reference/04-12-application-switcher.md` | modify | The horizontal palette as a side-titled window. |
| `docs/reference/08-02-appearance-packages.md` | modify | The classes and attributes a package may draw. |
| `docs/architecture/desktop-and-shell.md` | modify | The horizontal palette's bar, down the side only under a package with the key. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts` | create | The context that carries small bars down. |
| `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx` | modify | The scroll area: `smallBars`, its class, and the twin arrows. |
| `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts` | create | The tests of section 5.2. |
| `packages/appearance/platinum/src/styles/components/_ScrollArea.scss` | modify | The small bar's rule. |
| `src/SystemFolder/Finder/FinderOpenWith.look.test.ts` | modify | Its tests follow the change of section 5.2. |
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.test.ts` | modify | Its tests follow the change of section 5.2. |
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json` | modify | The pinned list of Platinum's theme variables, regenerated with the three small bar knobs. |
| `src/Appearance/ClassicyCoreTheme.test.ts` | modify | Its tests follow the change of section 5.2. |
| `src/Appearance/ClassicyAppearanceDocs.repo.test.ts` | modify | Its tests follow the change of section 5.2. |
| `bin/multiplier-allowlist.json` | modify | The pixel check's list of multiplier sites: the small arrow's stripe unit. |
| `docs/reference/08-07-css-custom-properties.md` | modify | Platinum's knob tables and counts, with the three small bar knobs. |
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
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.stories.tsx` | modify | The control panel's stories, on the Themes tab's new props. |
| `docs/reference/08-06-appearance-manager-tabs.md` | modify | The Themes tab's scroll arrow menu. |
| `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx` | modify | The title bar: the zoom direction attribute. |
| `packages/appearance/platinum/resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png` | create | Figure 2 of the 1996 draft of the Mac OS 8 Human Interface Guidelines: the horizontal and vertical zoom boxes. |
| `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts` | create | The tests of section 7.2. |
| `packages/appearance/platinum/src/styles/_mixins.scss` | modify | The two zoom glyph functions. |
| `packages/appearance/platinum/src/styles/platinum.css.test.ts` | modify | Its tests follow the change of section 7.2. |
| `packages/kaleidoscope-converter/src/parts.ts` | modify | The converter's part table: the two window rows get their kinds, and a part's result may carry layout keys. |
| `packages/kaleidoscope-converter/src/sample.ts` | modify | The converter's window sampling: the side types and the pop-up family, a cell's code, the dimension a collapsed type gives up. |
| `packages/kaleidoscope-converter/src/models/frame.ts` | modify | The converter's frame model: a widget pinned to the top or the bottom. |
| `packages/kaleidoscope-converter/src/models/drawFrame.ts` | modify | The converter's frame drawing: a frame of no content width. |
| `packages/kaleidoscope-converter/src/check.ts` | modify | The converter's frame check: a collapsed type that gives up its width. |
| `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` | modify | The converter's synthetic frames: widgets, a cell's code, the dimension that collapses. |
| `packages/kaleidoscope-converter/src/emit/frameCss.ts` | modify | The converter's frame rules: a kind titled down the left. |
| `packages/kaleidoscope-converter/src/parts/windows.ts` | modify | The converter's windows: the two new kinds. |
| `packages/kaleidoscope-converter/scripts/host/main.tsx` | modify | The converter's browser check page: the five parts. |
| `packages/kaleidoscope-converter/scripts/findLeaks.ts` | modify | The leak finder, on a scheme given by file. |
| `packages/kaleidoscope-converter/src/parts/popupWindow.ts` | create | The converter's pop-up window: the tab and the two corners. |
| `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts` | create | The tests of section 8.2. |
| `packages/kaleidoscope-converter/scripts/checkPixels.ts` | modify | The pixel check: the pop-up window's frame with its tab masked. |
| `packages/kaleidoscope-converter/test/fixtureReport.test.ts` | modify | The Reference scheme's pinned report. |
| `packages/kaleidoscope-converter/src/convert.ts` | modify | The conversion: the parts' layout keys merged for the package. |
| `packages/kaleidoscope-converter/src/models/strip.ts` | modify | The converter's strip: two squares at each end of a double-headed one. |
| `packages/kaleidoscope-converter/src/parts/scrollBars.ts` | modify | The converter's scroll bars: the small forms and the pair of arrows. |
| `packages/kaleidoscope-converter/src/emit/packageFiles.ts` | modify | A converted package's registration: a part's layout merged in. |
| `packages/kaleidoscope-converter/test/registration/registers.test.ts` | modify | Its tests follow the change of section 8.3. |
| `packages/kaleidoscope-converter/src/parts/zoomBoxes.ts` | create | The converter's alternate zoom boxes. |
| `packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts` | create | The tests of section 8.4. |
| `packages/kaleidoscope-converter/src/parts/index.ts` | modify | The converter's list of parts. |
| `packages/kaleidoscope-converter/README.md` | modify | The converter's README: what is not converted, and the five parts that now are. |
| `packages/kaleidoscope-converter/AGENTS.md` | modify | The converter's guide. |
| `docs/APPEARANCE-PACKAGES.md` | modify | The five parts a converted package draws. |
| `docs/RELEASE-NOTES-4.8.md` | modify | The release notes. |
| `docs/UPGRADING.md` | modify | The link to the release notes, by its GitHub URL, and their row in the table of releases. |
| `docs/README.md` | modify | The list of release notes. |

## Phase 1: The layout keys and Mac OS 8.5's pop-up window

### 1.1: The four layout keys

**Files:**
- Modify: `src/Appearance/ClassicyAppearanceDefaults.ts`
- Modify: `src/Appearance/ClassicyAppearancePackage.ts`
- Modify: `src/Appearance/ClassicyAppearancePackageSchema.ts`
- Test: `src/Appearance/ClassicyAppearancePackageSchema.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: In `ClassicyAppearanceDefaults.ts`, the leaf module that has no runtime import, re-exported from `ClassicyAppearancePackage.ts` as `CLASSICY_PATTERN_ORIGIN_COMPONENTS` is: `export const CLASSICY_SCROLL_ARROWS = ["single", "together", "double"] as const` and `export type ClassicyScrollArrows = (typeof CLASSICY_SCROLL_ARROWS)[number]`. `ClassicyAppearanceLayout["window"]` gains `popup?: boolean` and `sideTitleBar?: boolean`; the `scrollBar` group gains `small?: boolean` and `arrows?: readonly ClassicyScrollArrows[]`. Absent, each key leaves the core doing what it does before this plan. No shipped package sets a key in this section: each part's own Platinum section sets its key.

- [ ] **Step 1: Write the failing tests** — In `ClassicyAppearancePackageSchema.test.ts`, in the describe that holds the table `window.%s takes %j and refuses %j` and its helpers `shell` and `issues`. Add two rows to that table: `["popup", [false, true], ["yes", 1, null]]` and `["sideTitleBar", [false, true], ["left", 0, null]]`. Add `it("takes scrollBar.small and refuses another value")`: `shell({ scrollBar: { small: true } })` and the same with `false` parse and keep the key; `"small"` and `1` each give one issue whose path is `["scrollBar", "small"]`. Add `it("takes a list of arrow layouts and refuses a bad one")`: `["single"]`, `["together", "single"]`, `["single", "double"]` and `["together", "single", "double"]` parse and come back in the same order; `[]`, `["single", "single"]`, `["both"]` and `"single"` each fail, and every issue's path starts with `["scrollBar", "arrows"]`. Add `it("exports the three arrow layouts in order")`: `CLASSICY_SCROLL_ARROWS` equals `["single", "together", "double"]`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL. The layout schema is a plain object that drops a key it does not know, so a good value does not come back and a bad one raises no issue; `CLASSICY_SCROLL_ARROWS` is not exported. — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts`
- [ ] **Step 3: Add the keys to the type and the schema** — In the type, each key gets a doc comment of the kind its neighbors have: what a package that sets it draws, and that an absent key keeps what the core does without it. In the schema's `window` object add `popup: z.boolean().optional()` and `sideTitleBar: z.boolean().optional()`; in its `scrollBar` object add `small: z.boolean().optional()` and `arrows`, an optional array of `z.enum(CLASSICY_SCROLL_ARROWS)` with at least one entry and a refinement that no name is there twice. The schema still ends in `satisfies z.ZodType<ClassicyAppearanceLayout>`. Define `CLASSICY_SCROLL_ARROWS` and `ClassicyScrollArrows` in `ClassicyAppearanceDefaults.ts`, re-export both from `ClassicyAppearancePackage.ts` in the export list that holds `CLASSICY_PATTERN_ORIGIN_COMPONENTS`, and import the value into the schema from `./ClassicyAppearanceDefaults`: the registry imports the schema and the package module reaches the registry, so a value the schema reads at load from the package module may not exist yet.
- [ ] **Step 4: Run the tests and the type check** — Expected: PASS, the new tests and every test the file already had, among them `the shipped layouts` parsing to themselves; `ClassicyAppearanceDefaults.test.ts` still finds no runtime import in the leaf; `tsc` prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/Appearance/ClassicyAppearanceDefaults.test.ts && pnpm exec tsc --noEmit -p .`
- [ ] **Step 5: Commit** — Message: `feat(appearance): layout keys for pop-up windows, side title bars, small scroll bars and arrow layouts`. — `git add src/Appearance/ClassicyAppearancePackage.ts src/Appearance/ClassicyAppearancePackageSchema.ts src/Appearance/ClassicyAppearancePackageSchema.test.ts src/Appearance/ClassicyAppearanceDefaults.ts`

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

- [ ] **Step 1: Add the scene** — In `capture-references.mjs` add a scene named `popup` to the Mac OS 8.5 scenes, written as the scene `switcher` is (a list of steps: `seek`, `shot`, a held key, a tap), and a group of its own, `["popup"]`, at the end of `GROUPS_85`, so it runs on its own boot. Its steps: start as that file's scenes that need a Finder window start, with `...quitStickies85` and `...dbl85(...HD_85)`, so the Macintosh HD window is open and active (a group begins on the bare desktop the boot leaves, with Stickies' notes up); take the View menu held down with `heldPress85(VIEW_85, 10, "platinum-85-view-menu")`; choose the pop-up window command with `menu85(VIEW_85, <y>)`, its row read from that capture between `VIEW_AS_LIST_85` (60) and `VIEW_ARRANGE_85` (136), and take `platinum-85-popup-window-open`; click the desktop and take `platinum-85-popup-window-closed`; click the tab, drag it up by 150 pixels and let go, so the window is a window again; press its title bar, drag to y 478 and take `platinum-85-popup-window-drag` with the button held; let go and take `platinum-85-popup-window-dropped`. Work out each pointer position with the script's `serve` mode, as the script's header describes, with a scratch folder outside the repository as its output folder (on this disk `serve` also writes its startup captures there).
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
- Modify: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarTasks.internal.tsx`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/index.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.collapseAll.test.tsx`
- Test: `src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyAppearanceLayout["window"].popup` from 1.1.
- Produces: In `ClassicyWindowKind.ts`: `export const CLASSICY_WINDOW_TYPES = ["document", "utility", "popup"] as const`; `export type ClassicyWindowType = (typeof CLASSICY_WINDOW_TYPES)[number]`; `export const isClassicyWindowType = (value: unknown): value is ClassicyWindowType`; `export function classicyWindowKind(windowType: ClassicyWindowType | undefined, layout: { window: { popup?: boolean } }): ClassicyWindowType`, which gives `"popup"` only for `"popup"` under `layout.window.popup === true`, `"utility"` for `"utility"`, and `"document"` for everything else. `ClassicyWindowProps["windowType"]`, the open action's window type (both places), `ClassicyStoreSystemAppWindow["windowType"]`, the registry entry's kind and the taskbar's `isSecondary` parameter are `ClassicyWindowType`. Inside `ClassicyWindow`, `const kind = classicyWindowKind(modal && windowType === "popup" ? "document" : windowType, layout)` is what every later read uses (a modal window is never a pop-up window); the root has the class `classicyWindowPopup` in place of `classicyWindowDocument` for `kind === "popup"`; the record's kind is `kind`: the open action names `windowType: kind`, and the window sends it again when its kind changes while it is open. The vocabulary's `Window` has the part `Popup`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindowKind.test.ts`: `it("is a pop-up window only under a package that draws one")`: `classicyWindowKind("popup", { window: { popup: true } })` is `"popup"`; with `{ window: {} }` and with `{ window: { popup: false } }` it is `"document"`; `classicyWindowKind("utility", { window: { popup: true } })` is `"utility"`; `classicyWindowKind(undefined, { window: { popup: true } })` is `"document"`. `it("knows the three kinds")`: `isClassicyWindowType` is true for each of the three names and false for `"tab"`, `undefined` and `1`. `ClassicyWindow.popup.test.tsx`, a new file with the store and dispatch mocks of `ClassicyWindow.utility.test.tsx` and the active package's layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (a package registered for the test, its layout `CLASSICY_DEFAULT_APPEARANCE_LAYOUT` with `window.popup: true` added): `it("is a document window under a package without the key")`: with `windowType="popup"` under the default layout the root has `classicyWindowDocument` and not `classicyWindowPopup`, and the `ClassicyWindowOpen` action's `window.windowType` is `"document"`. `it("has the pop-up class under a package with the key")`: the root has `classicyWindowPopup` and not `classicyWindowDocument`, and the action carries `"popup"`. `it("ignores the pop-up kind on a modal window")`: with `windowType="popup"` and `modal` under the layout with the key, the root has no `classicyWindowPopup`. `it("registers again when its kind changes")`: rendered again with `windowType="document"`, a second `ClassicyWindowOpen` carries `window.windowType: "document"` although the mocked record still says `"popup"`; rendered again with the same props, no further `ClassicyWindowOpen`. `it("does not reopen a closed window when its kind changes")`: with the record `closed: true`, the same change of the prop sends no `ClassicyWindowOpen`; rendered again with the record `closed: false`, it sends one that carries `"document"`. In `ClassicyWindow.collapseAll.test.tsx`, which runs on the real store, under a package registered with the key: `it("leaves a pop-up window alone when every window collapses")`: with this app's document window and a second window whose record's `windowType` is `"popup"`, an Option-click on the document window's collapse box collapses the document window and leaves the pop-up window's `collapsed` as it was. In `ClassicyWindowEventHandler.test.ts`: `it("writes the kind of a window that registers again")`: on a state whose record has `windowType: "document"`, `ClassicyWindowOpen` with `window.windowType: "popup"` leaves the record with `"popup"` and its `focused` as it was; with `window.windowType: "tab"` the record keeps `"document"`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `ClassicyWindowKind.ts` does not exist. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts`
- [ ] **Step 3: Add the kind** — Write `ClassicyWindowKind.ts`. Replace the union `"document" | "utility"` with `ClassicyWindowType` in the props, in the reducer's local type for the open action's window, in the store record and in the registry entry; and in the parameter type of the taskbar's `isSecondary` (`ClassicyTaskbarTasks.internal.tsx`), which is given the registry entry and the record. Run `pnpm exec tsc --noEmit -p .` and widen whatever else it names; `ClassicyAppHelpers.ts` needs no change, since it picks the record's own type. No comparison changes: every one of them asks whether a window is `"utility"`, so a pop-up window counts as a document window in the primary window, the window to restore, the taskbar's tasks and the close succession. In `ClassicyWindow.tsx` compute `kind` once, after `layout` is read, and read it wherever the component read `windowType`, the root's class included; the analytics field `windowType: type` is another prop's and stays. Then add `"Popup"` to `Window`'s parts in `ClassicyVocabulary.json`, in the list's order, and run the generators: the command writes the barrel `src/index.ts`, which now exports `ClassicyWindowKind.ts`, and leaves the vocabulary's two generated files as they were (they hold the states and the components' root classes only); never edit a generated file by hand. — `pnpm generate-barrels`
- [ ] **Step 4: Keep the record's kind in step** — In the reducer's `ClassicyWindowOpen`, the branch for a record that exists writes `windowType` with the flags when the action's value passes `isClassicyWindowType`. In `ClassicyWindow.tsx`, the registering send and a second send share one payload, which names `windowType: kind` after `...ws`, beside `collapsable`, `modal` and `fixedModal`: once a record exists `ws` carries the record's kind, so the spread alone would send the old one. An effect sends `ClassicyWindowOpen` again when `kind` differs from the last kind sent, kept in a ref. It sends nothing on the first render, nothing when `kind` is unchanged and nothing while `ws.closed` is true, because the reducer's branch for an existing record reopens a closed window; a window closed at the change sends when it is next open. In `collapseOrExpandAll`, a record whose `windowType` is `"popup"` is skipped, after the check for a closed one.
- [ ] **Step 5: Run the tests and the type check** — Expected: PASS; `tsc` prints nothing; the generator's check exits 0. The existing test that pins the root's class string for a document window passes unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts src/SystemFolder/SystemResources/Taskbar src/Appearance/vocabulary && pnpm exec tsc --noEmit -p . && node bin/generate-vocabulary.ts --check`
- [ ] **Step 6: Commit** — Message: `feat(window): the pop-up window kind`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts src/Appearance/vocabulary src/index.ts src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarTasks.internal.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.collapseAll.test.tsx`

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
- Produces: A pop-up window's root is drawn with `bottom: 0` and `top: auto`; its left is the stored left held inside `[0, desktop width - window width]`; its `max-height` keeps its top under the menu bar, and it has no `max-width`. Its title bar has no control box and its root no frame edge. The core's sheet lets presses through the root and the bar, and takes them on `.classicyWindowTitle`, the tab, and on an open window's contents. No code writes a `top` on a pop-up window's element.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, under the layout with the key, the record at position `[110, 110]` and size `[350, 200]`, the desktop's box stubbed 800 by 600 as `ClassicyWindow.dragBounds.test.tsx` stubs it. `it("rests on the desktop's bottom edge")`: the root's inline `bottom` is `0px`, its `top` is `auto` and its `left` is `110px`. `it("is held inside the desktop's width")`: with the stored left 700 the inline `left` is `450px`; with the stored left -40 it is `0px`; with the desktop 300 wide it is `0px`. `it("keeps its top under the menu bar")`: the inline `max-height` is `calc(100% - <the menu bar's height>px - <the frame's reach>px)`, with the menu bar height the test's theme gives and the frame's reach as the folder's existing cap tests read it (0 under jsdom), and the inline `max-width` is `none`. `it("has no frame edge to drag")`: the root holds no `.classicyWindowFrameEdge`. `it("stays on the bottom edge after it is placed")`: mounted with no record, so that the placement layout effect runs, the root's inline `top` is still `auto`. `it("draws no box in its bar")`: with `closable`, `zoomable` and `collapsable` left at their defaults, the title bar holds no `[data-classicy-control]`. `it("places a document window as before")`: with `windowType="document"` the root's inline `top` is `110px` and it has no inline `bottom`. `ClassicyWindow.popup.scss.test.ts`, which compiles `ClassicyWindow.scss` as `ClassicyWindow.resizer.test.ts` does: `it("lets presses through all but the tab and the contents")`: `.classicyWindow.classicyWindowPopup` declares `pointer-events: none`; `.classicyWindow.classicyWindowPopup > .classicyWindowTitleBar` declares `pointer-events: none`; the rule for `.classicyWindowTitle` under that bar declares `pointer-events: auto` and `flex: 0 1 auto`; and the rule for the root's other direct children, `.classicyWindow.classicyWindowPopup:not(.collapsed) > :not(.classicyWindowTitleBar)`, declares `pointer-events: auto`. `it("keeps a closed pop-up window's contents out of reach")`: no rule gives `pointer-events: auto` to a child of `.classicyWindowPopup.collapsed` other than the tab. Name each selector as the compiled sheet writes it: the helper matches a selector's whole text.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the root has an inline `top` of `110px`, the bar has three boxes, and the sheet has no rule for the class. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`
- [ ] **Step 3: Place the window** — In the `ws` memo, where `holdClassicyWindowPosition` holds a window in the pointer's reach, a pop-up window's position is instead `[Math.max(0, Math.min(left, desktop.width - width)), top]`, with the desktop box and the window width that memo already reads: the stored top passes through untouched. In `windowStyle`, for `kind === "popup"`: `top: "auto"`, `bottom: 0`, and in place of the two caps `maxHeight: calc(100% - ${menuBarHeight}px - ${frameReach[1]}px)`, with the `menuBarHeight` and the `frameReach` the component already holds (the root is a content box, and the existing caps take the frame off the same way), and `maxWidth: "none"`, also while a resize is under way: a pop-up window wider than the desktop is cut at the right, as the design says. The room that `scrollable="whenCapped"` measures counts the same height, not the stored top. The placement layout effect does not write `el.style.top` for a pop-up window, and neither does any other code: React does not rewrite a style that stays `"auto"`, so a top written on the element would take the window off the edge for good. A closed pop-up window drops its inline height as any shaded window does.
- [ ] **Step 4: Empty the bar and write the rules** — For `kind === "popup"` the title bar gets no `onClose`, `onZoom`, `onZoomKeys`, `onCollapse`, `onHelp` and `onTitleDoubleClick`, and `false` for the three `Disabled` props. The four frame edges are not rendered for `kind === "popup"`: each starts a move, and only the tab moves a pop-up window. In `ClassicyWindow.scss`, after the utility window's rules: the four rules the tests name, each selector starting `.classicyWindow.classicyWindowPopup`. The root lets presses through, open or closed, because a press on the bar's empty part lands on the bar's parent, the root, which has handlers of its own; an open window's contents take presses back, and a closed one's keep the `none` the collapsed rule gives them. The rules hold no size and no color.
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

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, under the layout with the key. `it("opens a closed pop-up window at a click on its tab")`: with the record `collapsed: true`, a `mouseDown` and a `mouseUp` on `.classicyWindowTitle` with no move between dispatch one `ClassicyWindowExpand` for the window. `it("closes an open one at a click on its tab")`: with `collapsed: false` and the window focused in the front app, the same press dispatches one `ClassicyWindowCollapse`. `it("opens and closes whatever collapsable says")`: the same two with `collapsable={false}`. `it("does not toggle after a drag of the tab")`: `mouseDown` at (150, 590), a `mouseMove` to (170, 590) and a `mouseUp` there dispatch neither action. `it("does not toggle at a press of another button")`: a `mouseDown` and a `mouseUp` with `button: 2`, and a pair with `ctrlKey`, dispatch neither action. `it("does nothing more at a double click")`: with `doubleClickTitleToCollapse: true` in the mocked store, a `dblclick` event alone on the tab dispatches neither action. `it("closes when it is no longer in front")`: rendered open, focused and in the front app, then rendered again with the record's `focused: false`, it dispatches one `ClassicyWindowCollapse`; the same when the app's `focused` turns false instead. `it("closes one found open and not in front")`: mounted with `collapsed: false` and `focused: false`, it dispatches one `ClassicyWindowCollapse`. `it("does not close a window that has no record yet")`: mounted with no record in the mocked store, it dispatches `ClassicyWindowOpen` and no `ClassicyWindowCollapse`; with a record that is `closed: true`, open and not focused, it dispatches no `ClassicyWindowCollapse` either. `it("opens a new pop-up window open")`: on the real store, as `ClassicyWindow.collapseAll.test.tsx` runs, a new pop-up window mounted in the front app ends with `collapsed: false`. `it("stays open while it is in front")`: mounted open and focused in the front app, it dispatches none. `it("leaves a document window open when it loses the front")`: the same change of focus on `windowType="document"` dispatches no `ClassicyWindowCollapse`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: a click on the title dispatches neither action, and losing the front collapses nothing. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- [ ] **Step 3: Toggle on a click of the tab** — A ref, `tabPressRef`, is set in `onTitleMouseDown` for `kind === "popup"`, only for `e.button === 0` without `ctrlKey` (the handler runs for every button), and cleared in both release paths (`stopChangeWindow` and the document's release handler). In `stopChangeWindow`, after `wasDragging` and `wasResizing` are read: when the ref was set, neither is true and the event's target is inside `.classicyWindowTitle`, call `setCollapse(!ws.collapsed)`. `setActive()` runs before it there, so the focus and the opening reach the store in one pass.
- [ ] **Step 4: Close when it leaves the front** — An effect on `kind`, `ws.collapsed`, `ws.focused` and the app's front state (the value the root's `classicyWindowActiveApp` class is drawn from): when `kind === "popup"`, the window has a record that is not closed (`currentWindow` is defined: until the open reaches the store, `ws` is a made-up state that says "open and not focused", and acting on it would close every new pop-up window), the window is not collapsed, a move of it is not under way, and it is not the focused window of the front app, call `setCollapse(true)`.
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the folder. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 6: Commit** — Message: `feat(window): a pop-up window opens and closes by its tab and closes when it leaves the front`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 2.4: Resizing a pop-up window from its top corners

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

**Depends on:** 2.2

**Interfaces:**
- Consumes: `computeClassicyWindowResize(corner, ...)`, which already takes `"top-left"` and `"top-right"`.
- Produces: An open, resizable pop-up window renders two `div.classicyWindowResizer`, with `data-classicy-corner="top-left"` and `"top-right"`, and none at the package's `growBoxCorner`. `startResizeWindow(e, corner?)` keeps the pressed corner in `resizeCornerRef`, which the resize and its outline read in place of `layout.window.growBoxCorner`; without the argument the ref holds the package's corner, so every other window resizes as before. A pop-up window's resize keeps the offset of the press, so the first move does not jump; it stores `[left, the record's top]`; and it writes no `top` on the element.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, with the harness of `ClassicyWindow.dragBounds.test.tsx`'s describe `in another corner, on an embedded desktop`, whose rect stub reads the element's inline style (for a pop-up window it gives a top of the desktop's height less the drawn height). `it("has a grow box in each top corner")`: the root holds exactly two `.classicyWindowResizer`, one with each `data-classicy-corner`. `it("has none while closed")`: with `collapsed: true` it holds none. `it("grows from the top right corner")`: a press inside the top-right grow box (below the bar, where it is drawn), a move of (40, -30) and a release store a size 40 wider and 30 taller than the record's and the position `[110, 110]`. `it("grows from the top left corner")`: a move of (-40, -30) from inside the top-left grow box stores a size 40 wider and 30 taller and the position `[70, 110]`: the left follows and the stored top is kept. `it("does not jump at the first move")`: a press inside a grow box and a move of (0, 0) leave the drawn size as it was. `it("stays on the bottom edge while it is resized")`: during the move and after the release the root's inline `top` is `auto`. `it("keeps a document window's one grow box")`: with `windowType="document"` the root holds one `.classicyWindowResizer` with no `data-classicy-corner`. In `ClassicyWindow.popup.scss.test.ts`: `it("puts the two grow boxes in the top corners")`: a rule for `.classicyWindow.classicyWindowPopup > .classicyWindowResizer[data-classicy-corner="top-left"]` declares `left: 0`, `right: auto` and `bottom: auto`, and the one for `top-right` declares `right: 0`, `left: auto` and `bottom: auto`; each declares a `top`. `it("keeps the package's resize cursor")`: each corner's cursor is declared in a rule of its own whose corner attribute is inside `:where()`, with the image layer of the grow box's base rule first and the keyword `nwse-resize` (top left) or `nesw-resize` (top right) last. `it("draws each grip's edges toward the content")`: the `::before` of the top-left grow box draws its right and bottom edges, and the top-right one's its left and bottom edges.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the root holds one grow box, with no corner attribute. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`
- [ ] **Step 3: Render the two grow boxes and resize from the pressed one** — Where the root renders its one grow box, `kind === "popup"` renders two under the same conditions, each with its `data-classicy-corner` and `onMouseDown={(e) => startResizeWindow(e, corner)}`. `startResizeWindow` sets `resizeCornerRef.current = corner ?? layout.window.growBoxCorner`; `applyResize` and the call of `startClassicyWindowOutline(el, "grow", ...)` read the ref. Three things are a pop-up window's alone. Its grow boxes are drawn below the window's outer corner, by the title bar's height, and `computeClassicyWindowResize` puts that corner at the pointer: so `startResizeWindow` keeps the offset between the press and the point that gives the drawn size, and `applyResize` takes it off the pointer, which makes a press that has not moved give the drawn size. Both the start and the release of its resize store `[left, the record's top]`, not the drawn top: the stored top is kept for the day the window is freed. And `applyResize` does not write `el.style.top` for it. In the sheet, the two rules follow the grow box's own rules and are at least as specific as the most specific of them (the hard rule: no `!important`): `top: var(--window-title-bar-height)`, the cursors in a rule apart, as the test gives them, so the base rule's cursor image stays and the cursor of a resize under way (`.classicyWindowResizing .classicyWindowResizer`) still wins; and each corner's `::before` edges on its content side. Then add `"data-classicy-corner": ["top-left", "top-right"]` to `attributes` in `ClassicyVocabulary.json`; the generator's check still exits 0, since the two generated files hold the states and the components' root classes only. — `node bin/generate-vocabulary.ts --check`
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
- Produces: In `ClassicyWindowPopup.internal.ts`: `export const CLASSICY_POPUP_TEAR_OFF = 32`; `export function classicyPopupMove(pointer: readonly [number, number], desktopBottom: number, canFree: boolean): "slide" | "free"`, which is `"free"` when `canFree` and `pointer[1] < desktopBottom - CLASSICY_POPUP_TEAR_OFF`, else `"slide"`; `export function classicyPopupDocks(pointer: readonly [number, number], bounds: ClassicyWindowDragBounds): boolean`, true when `pointer[1] >= bounds.bottom` and `pointer[0]` lies in the desktop's own width, `[bounds.left - CLASSICY_WINDOW_DRAG_INSET, bounds.right + CLASSICY_WINDOW_DRAG_INSET)`. `ClassicyWindowProps` gains `onPopupChange?: (popup: boolean) => void`. A pop-up window's move stores `[the pointer's left, the stored top]` while it slides, and, let go free, stores the place the drag gives, opens the window if it was closed and calls `onPopupChange(false)`. While a live move is free the window is drawn at the pointer's place, off the edge. A move that loses its pointer stores `[the last left, the stored top]`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindowPopup.test.ts`: `it("slides near the bottom edge and comes off above it")`: with `desktopBottom` 600, `classicyPopupMove([300, 590], 600, true)` and `([300, 568], 600, true)` are `"slide"`, `([300, 567], 600, true)` is `"free"` and `([300, 567], 600, false)` is `"slide"`. `it("docks at the bottom of the drag's bounds")`: with bounds `{ left: 4, top: 24, right: 796, bottom: 596 }`, `classicyPopupDocks` is true for `[300, 596]`, `[300, 700]` and `[799, 598]`, and false for `[300, 595]`, `[-10, 598]` and `[800, 598]`. In `ClassicyWindow.popup.test.tsx`, with the desktop stubbed 800 by 600 and the window's rect stubbed at its docked place as `ClassicyWindow.dragBounds.test.tsx` stubs rects, the record at `[110, 110]`: `it("slides along the bottom edge")`: a press on the tab at (150, 590), a move to (250, 585) and a release there end in `ClassicyWindowMove` with `position: [210, 110]` and `moving: false`, and `onPopupChange` is not called. `it("comes off above the band when its app allows it")`: the same press, a move to (250, 250) and a release there call `onPopupChange(false)` once and store `[210, 60]`: the window is 200 tall on a desktop of 600 and so drawn at a top of 400, the grab is 190 below that, and 250 less 190 is 60. (A release at y 300 would give 110, which is the stored top and would prove nothing.) `it("opens a closed tab that comes off")`: the same with `collapsed: true` also dispatches `ClassicyWindowExpand`. `it("only slides without the handler")`: without `onPopupChange`, the release at (250, 250) stores `[210, 110]`. `it("keeps the stored top when the pointer is lost")`: a move to (250, 250) that ends with no release point, as `ClassicyWindow.dragBounds.test.tsx` ends a move whose pointer stream is lost, stores `[210, 110]` and does not call `onPopupChange`. `it("follows the pointer once it is free, under live feedback")`: under live feedback, during the move at (250, 250) the root's inline `top` is `60px` and its `bottom` is `auto`; moved back to (250, 585) the inline `top` is `auto` and the `bottom` `0px` again. `it("stays docked when let go outside the drag's bounds")`: with the handler, a release at (250, 2), above the menu bar, does not call it and stores `[110, 110]`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `ClassicyWindowPopup.internal.ts` does not exist. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- [ ] **Step 3: Write the two functions and the slide** — Write the file. In `armMoveGesture`, a pop-up window's `origin` is its drawn place (the pressed rect less the containing block's origin), since its stored top is not drawn. `draggedPosition` and `endMoveGesture` ask `classicyPopupMove` first, with the desktop's bottom the gesture's bounds give (`bounds.bottom + CLASSICY_WINDOW_DRAG_INSET`) and `canFree` whether `onPopupChange` was passed. Sliding, the place stored is `[(pointer x - grab x) / scale, the stored top]`, inside the bounds or not, and the feedback is that left at the drawn top: the outline is placed there, never hidden, and a live drag moves the docked window. Free, both are what `classicyDraggedWindowPosition` gives. `armMoveGesture` also keeps the record's stored top in the gesture. A state, `popupFree`, is true while a pop-up window's move is free (set where the move asks `classicyPopupMove`, cleared at the release): while it is true `windowStyle` draws `top: ws.position[1]` and `bottom: "auto"`, so under live feedback, where the record's place follows the pointer, the freed window follows it too; back in the band the record gets `[left, the stored top]` again and the window is drawn on the edge.
- [ ] **Step 4: Free the window at the release** — In `endMoveGesture`, a pop-up window let go free with the pointer inside the drag's bounds calls `onPopupChange(false)`, calls `setCollapse(false)` if the record is collapsed, and returns the free place; let go outside the bounds it returns the origin's left with the stored top and calls nothing. With no release point (a lost pointer stream) a pop-up window's gesture returns `[the last left, the stored top]` and calls nothing: `gesture.last` may hold a free place, which must not be stored for a window that stays a pop-up window. `endMoveGesture` is the one function both release paths call, so the rule is written once.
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
- Produces: A document window (not modal) whose app passed `onPopupChange`, under a layout with `window.popup`, let go where `classicyPopupDocks` is true: stores `[(pointer x - grab x) / scale, the origin's top]`, calls `onPopupChange(true)`, and `setCollapse(true)` unless the record is collapsed already. While the pointer is there under outline feedback, the outline is the tab's rectangle on the desktop's bottom edge. Every other window, and every window under a layout without the key, ends a drag as before.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindow.popup.test.tsx`, with `windowType="document"`, the record at `[110, 110]`, the desktop stubbed 800 by 600 and the rects stubbed as in 2.5 (the window drawn at its stored place; its `.classicyWindowIcon` and `.classicyWindowTitleText` stubbed to span 120 pixels together, and its `.classicyWindowTitle` 19 high). `it("docks a window let go at the bottom edge")`: under the layout with the key and with `onPopupChange`, a press on the title at (150, 120), a move to (400, 598) and a release there call `onPopupChange(true)` once, end in `ClassicyWindowMove` with `position: [360, 110]` and dispatch `ClassicyWindowCollapse`. `it("clears the zoom of a window that docks")`: with the record `zoomed: true`, the same drag dispatches `ClassicyWindowZoom` with `zoomed: false` and then `ClassicyWindowCollapse`, the two actions `setCollapse(true)` sends for an open, zoomed window. `it("does not collapse a window that is collapsed already")`: with the record `collapsed: true`, the same drag calls `onPopupChange(true)` and dispatches neither `ClassicyWindowCollapse` nor `ClassicyWindowExpand`. `it("does not dock without the handler")`: the same drag without `onPopupChange` stores `[110, 110]` and collapses nothing. `it("does not dock under a package without the key")`: with the handler under the default layout, the same. `it("does not dock a modal window")`: with `modal`, the same. `it("draws the tab's outline in the docking band")`: under outline feedback, observed as `ClassicyWindow.dragBounds.test.tsx` observes it in its describe `under the outline feedback` (`ClassicyWindowDragFeedbackContext` set to `"outline"`, the part `[data-classicy-part="drag-outline"]`, the window inside `#classicyDesktop`, the real store: with a mocked store `ws.dragging` never turns true), the move to (400, 598) places the outline at `[360, 600 - 19]` with the size `[120, 19]`, and a move back to (400, 300) places the window's own outline again.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the release at (400, 598) stores `[110, 110]` and the outline is hidden there. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`
- [ ] **Step 3: Dock at the release and draw the tab's outline** — One predicate in the component, `docksHere(point)`: `kind === "document"`, not `modal`, `layout.window.popup === true`, `onPopupChange` passed, and `classicyPopupDocks(point, gesture.bounds)`. In `endMoveGesture` it gives the place Produces names and makes the two calls, `setCollapse(true)` only when the record is not collapsed already (for a collapsed window it would expand it, clear its zoom and collapse it again). In `followDrag` it places the outline at the tab's rectangle. Left: `(pointer x - grab x) / scale`. Top: `(gesture.bounds.bottom + CLASSICY_WINDOW_DRAG_INSET - the containing block's origin y) / gesture.scale - the tab's height`, since the gesture's bounds are viewport pixels and the outline counts from the containing block in layout pixels (keep that origin in the gesture). Width: from the left of `.classicyWindowIcon`, or of `.classicyWindowTitleText` when there is no icon, to the right of `.classicyWindowTitleText`, since `.classicyWindowTitle` itself grows to the bar's width on a document window. Height: the title area's. All are read, in layout pixels, when the move is armed; under live feedback nothing is drawn there, and the release docks all the same.
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the folder; `ClassicyWindowDragFeedback.test.tsx` and `ClassicyWindow.dragBounds.test.tsx` pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 5: Commit** — Message: `feat(window): a window let go at the desktop's bottom edge docks as a pop-up window`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 2.7: The pop-up window in the reference and the architecture notes

**Files:**
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/04-components.md`
- Modify: `docs/architecture/windows.md`
- Modify: `docs/architecture/theming.md`
- Modify: `docs/BUILDING-APPS.md`
- Modify: `docs/AGENT-REFERENCE.md`

**Depends on:** 2.4, 2.6

**Interfaces:**
- Consumes: The class `classicyWindowPopup` from 2.1 and the attribute `data-classicy-corner` from 2.4.
- Produces: The reference describes `windowType`'s third value, `onPopupChange`, the pop-up window's place, tab, opening, closing, resizing, sliding, freeing and docking, and the `window.popup` key. `docs/architecture/windows.md` holds how it works.

- [ ] **Step 1: Write the reference** — In `04-01-windows.md`: the `windowType` row gains `"popup"` with one sentence and a link to a new part, "Pop-up windows", placed after "Floating windows"; `onPopupChange` gets a row. The new part says, in this order: what the kind is and that a package without `window.popup` draws a document window; where it is drawn and what is stored; the tab; opening and closing, and that it closes when it leaves the front, which includes another window of its own app, a palette among them, taking the focus; the two grow boxes and `data-classicy-corner`; sliding, the 32 pixels and coming off; docking and the band; what an app writes to let a person free and dock its window (a state of its own for the kind, changed in `onPopupChange`). In `08-03-layout-declarations.md` add the row for `window.popup`. In `04-components.md`, under "Part attributes": a row for `data-classicy-corner`, and the count in that part's lead sentence ("one of four attributes") brought up to date; `docs/architecture/theming.md` has a part on the part attributes too, which gains the attribute. The class `classicyWindowPopup` is described in the new part. In `docs/AGENT-REFERENCE.md`'s Named parts add a row for "Pop-up windows" if a document cites it by name. In `docs/BUILDING-APPS.md`, where it lists the window kinds, add the pop-up window in one sentence with a link to the part. Write for a package-neutral reader: the feature is the framework's, and Mac OS 8 is named only as where the behavior comes from.
- [ ] **Step 2: Write the architecture note** — In `docs/architecture/windows.md` add a part "Pop-up Windows" after the part on window drags: the effective kind and why the record holds it; why the window is placed by `bottom` and its stored top is kept; that closed is `collapsed`; the click on the tab and the rule that closes it; `endMoveGesture` as the one place where a move slides, frees or docks; the two constants and where they are.
- [ ] **Step 3: Run the documentation checks** — Expected: PASS, every test that reads the documents: the structure guard, the knob tables and the counts. Biome is not run here: it does not read Markdown. — `pnpm exec vitest run src/Appearance src/__tests__/classicyDocsText.test.ts`
- [ ] **Step 4: Commit** — Message: `docs(window): the pop-up window in the reference and the architecture notes`. — `git add docs/reference/04-01-windows.md docs/reference/08-03-layout-declarations.md docs/architecture/windows.md docs/BUILDING-APPS.md docs/AGENT-REFERENCE.md docs/reference/04-components.md docs/architecture/theming.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Phase 3: The Finder's pop-up windows and Platinum's look

### 3.1: The Finder's stored pop-up folders

**Files:**
- Create: `src/SystemFolder/Finder/Finder.folderPopups.test.ts`
- Modify: `src/SystemFolder/Finder/FinderContext.tsx`
- Test: `src/SystemFolder/Finder/Finder.folderPopups.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `FinderData` gains `folderPopups?: Record<string, true>`, described in its schema as the paths whose windows are pop-up windows. The Finder's reducer takes `{ type: "ClassicyAppFinderSetFolderPopup", path: string, popup: boolean }`: `true` adds the path, `false` removes it, and an action with no `path` or a `popup` that is not a boolean changes nothing. `ClassicyAppFinderPathsMoved` carries a path's entry to its new path, and the entries of the paths under it, as it carries `folderViews`. Opening a folder that is in the map (`ClassicyAppFinderOpenFolder`, `ClassicyAppFinderOpenFolders`, `ClassicyAppFinderRevealItem`) sets `collapsed: false` on its window's record, closed or not. The Finder's manifest lists the new action.

- [ ] **Step 1: Write the failing tests** — `Finder.folderPopups.test.ts`, against the Finder's reducer as `ClassicyFinderEventHandler.test.ts` calls it. `it("adds and removes a pop-up folder")`: `ClassicyAppFinderSetFolderPopup` with `path: "Macintosh HD:Documents"` and `popup: true` leaves `folderPopups` equal to `{ "Macintosh HD:Documents": true }`; the same path with `popup: false` leaves it `{}`. `it("ignores a bad action")`: no `path`, `popup: "yes"` and `popup` missing each leave the data equal to what it was (`toEqual`: the handler ends by copying the data, so it is never the same object) and the `folderPopups` map the same object (`toBe`). `it("carries a pop-up folder to its new path")`: with `Macintosh HD:Documents` and `Macintosh HD:Documents:Notes` both in the map, `ClassicyAppFinderPathsMoved` for the first to `Macintosh HD:Papers`, written as that file's existing test of a moved folder view writes it, leaves the map with `Macintosh HD:Papers` and `Macintosh HD:Papers:Notes` and neither old path. `it("accepts the map in the Finder's data schema")`: the schema parses data with `folderPopups: { "a:b": true }` and refuses `{ "a:b": false }`. `it("opens a closed pop-up folder's window when the folder is opened")`: with the path in the map and the window's record both `closed` and `collapsed` (what Close All Windows leaves of a closed tab), `ClassicyAppFinderOpenFolder` leaves the record `collapsed: false`; so do `ClassicyAppFinderOpenFolders` and `ClassicyAppFinderRevealItem`. `it("leaves a collapsed window of another folder as it was")`: a path that is not in the map keeps `collapsed: true`, as the existing test of a closed, collapsed record in `ClassicyFinderEventHandler.test.ts` pins. Use the path separator the existing tests use.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the reducer has no case for the action, the move does not carry the map, the schema accepts `{ "a:b": false }` (it is a loose object, which keeps a key it does not know), and opening the folder leaves its record collapsed. The half that parses `{ "a:b": true }` passes already. — `pnpm exec vitest run src/SystemFolder/Finder/Finder.folderPopups.test.ts`
- [ ] **Step 3: Add the map, the action and the carry** — In `FinderContext.tsx`: the schema entry beside `folderViews` (`z.record(z.string(), z.literal(true)).optional()` with its description); the reducer case beside `ClassicyAppFinderSetFolderView`, which builds a new map without the path for `false`; and in `ClassicyAppFinderPathsMoved` the same rewrite of keys that `folderViews` gets. In `ClassicyAppFinderOpenFolder`, `ClassicyAppFinderOpenFolders` and `ClassicyAppFinderRevealItem`: when the path opened is in `folderPopups` and its window has a record, set `collapsed: false` on it with the `updateAppWindow` call `bringFinderWindowForward` makes, whether the record is closed or not (`ClassicyWindowOpen` clears `closed` when the window mounts, not `collapsed`). In the manifest's `actions`, beside `ClassicyAppFinderSetFolderView`: an entry for `ClassicyAppFinderSetFolderPopup` with a description and `params: z.object({ path: z.string().describe(...), popup: z.boolean().describe(...) })`, not scriptable, as its neighbor is; and name the pop-up folders in the description of `ClassicyAppFinderPathsMoved`.
- [ ] **Step 4: Run the Finder's tests** — Expected: PASS, the new file and every existing one. — `pnpm exec vitest run src/SystemFolder/Finder`
- [ ] **Step 5: Commit** — Message: `feat(finder): the folders whose windows are pop-up windows`. — `git add src/SystemFolder/Finder/FinderContext.tsx src/SystemFolder/Finder/Finder.folderPopups.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/Finder/Finder.folderPopups.test.ts src/SystemFolder/Finder/ClassicyFinderEventHandler.test.ts`

### 3.2: The Finder's windows and its View menu

**Files:**
- Create: `src/SystemFolder/Finder/Finder.popupWindow.test.tsx`
- Modify: `src/SystemFolder/Finder/Finder.tsx`
- Modify: `docs/architecture/finder-and-files.md`
- Modify: `docs/reference/02-store-dispatch-events.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Test: `src/SystemFolder/Finder/Finder.popupWindow.test.tsx`
- Test: `src/SystemFolder/Finder/Finder.menus.test.tsx`

**Depends on:** 2.6, 3.1

**Interfaces:**
- Consumes: `windowType="popup"` and `onPopupChange` from phase 2; `folderPopups` and its action from 3.1; `useClassicyAppearanceLayout()`, which `FinderWindow` calls inline today.
- Produces: A folder window passes `windowType="popup"` when its path is in `folderPopups`, and always passes `onPopupChange`, which dispatches `ClassicyAppFinderSetFolderPopup`. Under a layout with `window.popup`, and not under the Windows commands, the View menu reads "View as Icons", "View as List", a divider, "View as Window", "View as Pop-up Window", a divider, "Reset Column Positions"; the two new items have the ids `<appId>_<path>_view_as_window` and `<appId>_<path>_view_as_popup`, the mark `"bullet"`, and no keyboard equivalent. Opening a pop-up folder expands its window through the reducer of 3.1; `openFolder` does not change.

- [ ] **Step 1: Write the failing tests** — `Finder.popupWindow.test.tsx`, rendered as `Finder.folderView.test.tsx` renders the Finder with one folder open: on the real store, with the real `ClassicyWindow` wrapped by a mock (`vi.importActual`) that keeps each window's props by its `id`. Set the layout with the key by `activateTestWindowsKeysPackage({ window: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window, popup: true }, finder: undefined, menu: undefined, keyboard: undefined })`, as `keeps System 7's too` in `Finder.menus.test.tsx` sets System 7's layout: that helper's own base has the Windows commands. Put `folderPopups` back after each test. `it("opens a pop-up folder's window as a pop-up window")`: with the folder's path in `folderPopups` under the layout with the key, its window's root has `classicyWindowPopup`; under the default layout it has `classicyWindowDocument`. `it("stores the kind a drag asks for")`: after `act(() => props.onPopupChange(true))` on the kept props of the folder's window, the store's `apps["Finder.app"].data.folderPopups` equals `{ [path]: true }`; after `onPopupChange(false)` it has no such key. Assert what the store holds, not what was dispatched: this harness has no dispatch spy. In `Finder.menus.test.tsx`, beside the test that pins the View menu's titles: `it("offers the window and the pop-up window under a package that draws one")`: under the layout with the key the titles are `["View as Icons", "View as List", "—", "View as Window", "View as Pop-up Window", "—", "Reset Column Positions"]`, written with the divider as that file writes it; "View as Window" is checked for a folder that is not in the map and "View as Pop-up Window" for one that is; after each item's `onClickFunc` the store's `folderPopups` has lost or gained the path. `it("offers neither under a package without the key")`: the titles are the four that file pins today. The existing test `keeps Platinum's File and View menus, with no white-space menu` runs under the default layout and still passes; rename it `keeps the Mac File and View menus under a package without window.popup, with no white-space menu`, since Platinum itself gains the two items in 3.3. `it("offers neither under the Windows commands")`: with the helper's own Windows commands and `window: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window, popup: true }` together, no item is titled "View as Pop-up Window".
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the window is a document window and the menu has four entries. — `pnpm exec vitest run src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx`
- [ ] **Step 3: Pass the kind and add the two commands** — In `Finder.tsx`: a callback `setFolderPopup(path, popup)` beside `setFolderView`; in `FinderWindow`, `const drawsPopups = useClassicyAppearanceLayout().window.popup === true` and the props `popup` and `setFolderPopup` in `FinderWindowProps`; the folder window's `windowType` and `onPopupChange`; in the View menu's Mac branch, after "View as List", the divider and the two items when `drawsPopups`, built as the two view items are, with the three new values in the menu memo's dependencies. `openFolder` does not change: the reducer of 3.1 expands a pop-up folder's window. The wording is this plan's default: if section 1.2 found other casing in Mac OS 8.5's menu (its answer 1), use the capture's casing after "View " and correct the two tests.
- [ ] **Step 4: Run the Finder's tests** — Expected: PASS, the new tests and every existing one, with the existing View menu pins unchanged. — `pnpm exec vitest run src/SystemFolder/Finder`
- [ ] **Step 5: Write the architecture part and the reference rows** — In `docs/architecture/finder-and-files.md` add a part "Pop-up Folders" after "Finder Icon View Selection": the map and its action, the carry on a move, the two commands and when the menu holds them, that opening a folder opens its closed pop-up window, and what is not there: tabs are not lined up, and a dragged icon does not open a closed tab (design `0027-oi2`, "Out of scope"). In `docs/reference/02-store-dispatch-events.md`, a row for `ClassicyAppFinderSetFolderPopup { path, popup }` in the Finder's action table. In `docs/reference/08-03-layout-declarations.md`, the `finder.commands` row says that under `window.popup` the Mac View menu also holds View as Window and View as Pop-up Window. Expected: the documentation checks pass. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 6: Commit** — Message: `feat(finder): View as Window and View as Pop-up Window`. — `git add src/SystemFolder/Finder/Finder.tsx src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx docs/architecture/finder-and-files.md docs/reference/02-store-dispatch-events.md docs/reference/08-03-layout-declarations.md`

**Validation:** `pnpm exec vitest run src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx`

### 3.3: Platinum's pop-up window

**Files:**
- Create: `packages/appearance/platinum/src/styles/components/_WindowPopup.scss`
- Create: `packages/appearance/platinum/src/styles/popupWindow.css.test.ts`
- Create: `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/styles/components/_Window.scss`
- Modify: `packages/appearance/platinum/src/styles/windowChrome.css.test.ts`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`
- Modify: `packages/appearance/platinum/EVIDENCE.md`
- Modify: `packages/appearance/platinum/AGENTS.md`
- Test: `packages/appearance/platinum/src/styles/popupWindow.css.test.ts`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`

**Depends on:** 1.2, 2.4, 2.6

**Interfaces:**
- Consumes: The captures and the four answers of 1.2; the classes and the attribute of phase 2.
- Produces: Platinum's layout has `window.popup: true`. Its sheet draws `.classicyWindow.classicyWindowPopup` from the Mac OS 8.5 captures: the tab, the frame, the two corner handles, the closed tab and the inactive forms. Its document-window rules leave the class out. `EVIDENCE.md` has a row for each measured value, each pinned.

- [ ] **Step 1: Write the failing tests** — In `ClassicyPlatinum.test.ts`, each test that pins the whole layout gains `popup: true` in its `window` object, with a comment naming the capture; so does `it("publishes the layout on the desktop root")` in the core's `ClassicyDesktop.layout.test.tsx`, which pins Platinum's layout too. In `windowChrome.css.test.ts`, the three `DOC` selectors that spell the document-only rule gain `:not(.classicyWindowPopup)`: that file finds a rule by its selector's whole text. `popupWindow.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does, with its own copies of the helpers of that file it needs (they are not exported), and reads capture pixels as that file's tests of the palette do: `it("keeps the document frame off a pop-up window")`: the document-only rule's selector ends in `:not(.classicyWindowPopup)`, and a later rule on `.classicyWindow.classicyWindowPopup` sets the `background` of the title's three bands to `none` (the bands and the stripes are drawn on every window, outside the document-only rule). `it("draws no window around the strip beside the tab")`: the pop-up window's root rule clears `border`, `background` and `box-shadow` and both corner pseudo-elements; the frame is drawn on the contents. `it("draws the tab from the capture")`: the tab's height, its frame's line and its fill equal the values read from `platinum-85-popup-window-open.png` at the places the capture index gives. `it("draws the frame from the capture")`: each line of the frame, from the outside in. `it("draws a handle in each top corner")`: the two grow boxes' size and art. `it("draws a closed pop-up window as its tab")`: `.classicyWindowPopup.collapsed` shows the bar alone, from `platinum-85-popup-window-closed.png`. `it("places the tab where the capture has it")`: the tab's offset from the window's left edge (answer 3 of 1.2). Each test names the capture file it read its value from.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the layout has no `popup` key and the sheet has no rule for the class. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/popupWindow.css.test.ts src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Set the key and draw the window** — In `platinum.json`'s layout add `"popup": true` to `window`. In `_Window.scss`, the document-only selector gains `:not(.classicyWindowPopup)`. Write `_WindowPopup.scss` as a mixin, `windowPopup`, which `_Window.scss` uses and includes as the last line of its own `window` mixin. So `platinum.scss` does not change, and neither do the two sheets that must carry Platinum's whole look, Storybook's `mirrored.scss` (pinned by `MirroredPackage.test.ts`) and the converter's `inherited.scss` of plan `0026-dxy`: each includes `Window.window`. Platinum's base rule paints the root as a window (border, face, shadow, the two corner pseudo-elements), over the strip beside the tab as well: clear them on the pop-up window's root and draw the frame on its contents. The document-only rule also set what a pop-up window now lacks: give it its own bar height, `padding-top`, both chrome-height variables and its collapsed height. Write the inactive form with `.classicyWindow` repeated, so that it has at least the four classes of the window's own inactive rule and follows it. Then: the frame with the package's existing frame mixin where the capture shows the same lines; the tab on `.classicyWindowTitle` with the window's title font and the proxy icon; the tab's place on the bar with a margin or `justify-content`, as the capture has it; the two handles on the two `[data-classicy-corner]` grow boxes; the closed and the inactive forms. Every size is a theme knob or a `--window-*` variable and every color a `--color-*` token or a palette function of the package (the hard rules): derive a value the capture gives with `calc()` from the variables that exist (`--window-border-size`, `--window-control-size`, the `--control-bevel-*` sizes, `--window-title-bar-rows`); only if none fits, add a key to `defaults.measurements` under the constraint on Platinum's measurements, and add the pinned files it names to this section's commit.
- [ ] **Step 4: Record the evidence** — In `EVIDENCE.md` add a row for each value the tests pin, under the windows table: Element, Theme `all`, Value, Status `Measured`, Pinned (a pin of a form `src/__tests__/evidenceTable.ts` reads: `layout:path=value`, `scss:<file>:<text>` or a knob's `path=value`), and the capture's file name as Source. Raise the status table's `Measured` count by the rows added. In `AGENTS.md`, one bullet under Rules on the pop-up window and its captures.
- [ ] **Step 5: Add the story** — `ClassicyWindowPopup.stories.tsx`, beside the window's stories and in their form: an open pop-up window, a closed one, and one that can be freed and docked (its story keeps the kind in state and passes `onPopupChange`). Each story's description says what it shows and that a package without `window.popup` draws a document window.
- [ ] **Step 6: Run the package's tests, the core's pins and the type checks** — Expected: PASS, with `PlatinumEvidence.test.ts`, `platinum.css.test.ts` and `pixelLiterals.test.ts` unchanged; the core's tests that pin Platinum's layout, its variables and the story descriptions pass; the pixel check, which scans the new partial where the package's own test does not, prints no finding; `tsc` and the story type check print nothing. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance src/SystemFolder/ControlPanels/AppearanceManager src/SystemFolder/SystemResources/Desktop src/SystemFolder/Finder src/__tests__ storybook/.storybook && node bin/check-pixel-literals.ts && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck`
- [ ] **Step 7: Compare with the capture in a browser** — Start Storybook's dev server on a free port, open the open and the closed story under Platinum at 1x in Chromium started with the pixel-parity flags the repository's parity scripts use, and crop the window and the capture to the same box: the frame's lines, the tab and the handles match pixel for pixel but for the title's glyphs and the icon. Stop only the server this step started. Write the result, and any pixel that differs with its reason, in the story's work log. — `nice -n 15 pnpm storybook`
- [ ] **Step 8: Commit** — Message: `feat(platinum): Mac OS 8.5's pop-up window`. — `git add packages/appearance/platinum/src/styles/components/_WindowPopup.scss packages/appearance/platinum/src/styles/components/_Window.scss packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles/popupWindow.css.test.ts packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/EVIDENCE.md packages/appearance/platinum/AGENTS.md src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx packages/appearance/platinum/src/styles/windowChrome.css.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/popupWindow.css.test.ts src/ClassicyPlatinum.test.ts src/PlatinumEvidence.test.ts`

## Phase 4: The side-titled utility window

### 4.1: The side title bar

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyAppearanceLayout["window"].sideTitleBar` from 1.1.
- Produces: `ClassicyWindowProps` gains `titleBarSide?: "top" | "left"`, default `"top"`. Inside the component, `const sideBar = windowType === "utility" && !modal && titleBarSide === "left" && layout.window.sideTitleBar === true`. With `sideBar` the root has the class `classicyWindowUtilitySide` and never `classicyWindowUtilityTitled`, and the title bar is given `utilityTitle={false}`. The window's sheet holds the layout of `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide` and of its collapsed state. A collapsed side-titled window keeps its inline height and gives up its inline width. A side-titled window does not support `header`. The vocabulary's `Window` has the part `UtilitySide`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindow.sideTitleBar.test.tsx`, a new file with the mocks of `ClassicyWindow.utility.test.tsx` and the layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (the default layout with `window.sideTitleBar: true` added; import Platinum's sound pack as that file does, and look for a modal window in `document`, not in the render's container: it is portaled). `it("has the side class under a package with the key")`: with `windowType="utility"` and `titleBarSide="left"` the root has `classicyWindowUtility` and `classicyWindowUtilitySide`. `it("keeps its bar on top under a package without the key")`: the same props under the default layout give no `classicyWindowUtilitySide`. `it("keeps its bar on top by default")`: without the prop, and with `titleBarSide="top"`, no such class under the layout with the key. `it("ignores the side on a document window and on a modal one")`: `windowType="document"` with `titleBarSide="left"`, and `windowType="utility"` with `modal`, each have no such class. `it("draws no title text down the side")`: with `title="Tools"` and `utilityTitle`, the bar holds no `.classicyWindowTitleText`, the bar has no `classicyWindowTitleBarUtilityTitle` and the root no `classicyWindowUtilityTitled`; the same window with `titleBarSide="top"` has all three. `it("keeps its height and gives up its width when collapsed")`: a collapsed side-titled window with the size `[300, 200]` has the inline `height` `200px`, no inline `width` and the inline `min-width` `0px`; the same window with its bar on top has the inline `width` `300px` and no inline `height`. `it("still names the window")`: the root's accessible name is the same with either side. `ClassicyWindow.sideTitleBar.scss.test.ts`, which compiles `ClassicyWindow.scss` as `ClassicyWindow.resizer.test.ts` does. `it("lays a side-titled window out as a row")`: the rule for `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide` declares `display: flex`, `flex-direction: row` and `align-items: stretch`. `it("stands the bar on end")`: its `> .classicyWindowTitleBar` declares `flex-direction: column`, `width: var(--window-utility-title-bar-height)`, `height: auto`, `padding-bottom: 0` and `padding-right: var(--window-border-size)`. `it("stacks the drag area between the boxes")`: its `.classicyWindowTitle` declares `flex-direction: column` and `min-height: var(--window-control-size)`. `it("lets the content fill the rest")`: its `> .classicyWindowContents` declares `height: auto`, `flex: 1 1 auto` and `min-width: 0`. `it("keeps a collapsed side-titled window's height and takes its width")`: `.classicyWindowUtilitySide.collapsed` declares `height: auto` and its `> .classicyWindowContents` declares `max-width: 0`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the root never has the class and the sheet has no rule for it. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`
- [ ] **Step 3: Add the prop and the class** — The prop with its doc comment (what it is, that only a utility window reads it, and that a package without `window.sideTitleBar` draws the bar on top). `sideBar` is computed once, after `layout` is read. The root's class list gains `classicyWindowUtilitySide: sideBar`, and the condition of `classicyWindowUtilityTitled` gains `!sideBar`. The title bar's `utilityTitle` prop is `false` under `sideBar`. In `windowStyle`, with `sideBar && shaded`: no `width`, `minWidth: 0`, and `height` and `minHeight` as when the window is open (a shaded window keeps its width and drops its height today, which is the reverse of what a side bar needs); add `sideBar` to the memo's dependencies. The prop's doc comment also says that a side-titled window does not support `header`: a header is a direct child of the root and would stand as a column beside the content.
- [ ] **Step 4: Write the rules and list the class** — In `ClassicyWindow.scss`, after the utility window's rules: the declarations `ClassicyApplicationSwitcher.scss` has under `.classicyWindow.classicyWindowUtility.classicyApplicationSwitcherHorizontal` and under that selector's collapsed state, copied with their comments under the new selector. Every value is copied as it stands, so no size and no color is new, but for one declaration: `> .classicyWindowContents` also gets `flex: 1 1 auto` and `min-width: 0`, since the palette's window has no set width and a window that has one would leave its content at the content's own width. The switcher's own rules stay where they are until 4.3. Then add `"UtilitySide"` to `Window`'s parts in `ClassicyVocabulary.json`, in the list's order; the generator's check still exits 0, since the two generated files hold the states and the components' root classes only. In `ClassicyCascade.repo.test.ts`, add to `TIES_THAT_NEVER_MEET` the four ties of `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide > .classicyWindowContents` with the window menu bar's four selectors, beside the four that name `HORIZONTAL`, with the reason that a utility window draws no window menu bar: the guard compares the core's sheets with each other and fails on a tie it does not list. — `node bin/generate-vocabulary.ts --check`
- [ ] **Step 5: Run the tests** — Expected: PASS, the new files, every other test of the folder and the vocabulary's tests; the generator's check exits 0. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && node bin/generate-vocabulary.ts --check`
- [ ] **Step 6: Commit** — Message: `feat(window): a utility window with its title bar down the left side`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`

### 4.2: The measures of a side-titled window

**Files:**
- Create: `src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx`

**Depends on:** 4.1

**Interfaces:**
- Consumes: The class `classicyWindowUtilitySide` from 4.1.
- Produces: In `ClassicyWindowSideTitleBar.internal.ts`: `export const CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS = "classicyWindowUtilitySide"` and `export const hasClassicySideTitleBar = (el: Element): boolean`, true when the element has that class. `classicyWindowSmallestSize`, `classicyWindowTitleBarDepth` and the fallback of `classicyWindowContentRect` each ask it of the window they are given; their signatures do not change. `ClassicyWindow.tsx` keeps the class as a literal, and a test holds the two equal.

- [ ] **Step 1: Write the failing tests** — Each in the describe and with the rect stubs its file already has, on a window element that has the class; `windowWith` in `ClassicyWindowSmallestSize.test.ts` builds only a bar across the top, so build the side bar's stub with that file's `at` and `part`. In `ClassicyWindow.sideTitleBar.test.tsx`: `it("names the class the measures look for")`: the side class on the root equals `CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS`. In `ClassicyWindowSmallestSize.test.ts`: `it("stacks a side bar's boxes for the height and adds the grow box to the bar's width")`: the window's rect is 200 by 60 at the origin with a frame of 1 on every side, the bar's rect is `[0, 0]` 10 by 60, the close box `[0, 0]` 10 by 10, the zoom box `[0, 38]` 10 by 10, the collapse box `[0, 49]` 10 by 10 and the grow box `[185, 45]` 15 by 15; with `chrome` `[2, 2]` the result is `[23, 30]` (width 10 + 15 less 2, height 10 + 22 less 2). `it("counts the frame beside a side bar with no grow box")`: the same without a grow box gives `[9, 30]`. `it("measures a top-titled window as before")`: the first stub of that file, without the class, gives what its existing test expects. In `ClassicyWindowTitleBarDepth.test.ts`: `it("is nothing for a bar down the side")`: a bar 10 by 60 at the window's top left corner gives 0 with the class, and 60 without it. In `ClassicyZoomRects.test.ts`, beside the test of the fallback: `it("starts right of a side bar when no content part is drawn")`: with the window's rect `[100, 100]` 200 by 60, `clientLeft` and `clientTop` 1, `clientWidth` 198, `clientHeight` 58, and the bar's rect ending at `right: 111`, the content's rectangle is `{ left: 111, top: 101, width: 188, height: 58 }`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the smallest size is counted across the top, the depth is 60, and the content's rectangle starts at the window's left. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`
- [ ] **Step 3: Teach the three measures the side** — Write the new file. `classicyWindowSmallestSize`, for a side-titled window: the boxes are split by the side of `.classicyWindowTitle` they lie on, or by the window's vertical center when the bar has no title area (those above give `topEnd`, the lowest bottom less the window's top; those below give `bottomEnd`, the window's bottom less the highest top, which starts at the bottom frame when no box is below): a split by the center alone miscounts a box at the smallest height itself; the height is the greater of `topEnd + bottomEnd` and the grow box's reach from the bottom edge; the width is the bar's right edge less the window's left, plus the grow box's reach from the right edge, or the right frame when there is no grow box. `classicyWindowTitleBarDepth` returns 0. The fallback of `classicyWindowContentRect` takes the bar's right edge as the content's left when it lies inside the window's inner box, with the top at the inner top and the width what is left. Update each function's doc comment. `ClassicyWindow.tsx` keeps the class as a literal in its class list: the guard of classes that occur together (`classicyClassCooccurrence.ts`) resolves a name only within its own module, so an imported constant would hide the class from it.
- [ ] **Step 4: Run the tests** — Expected: PASS, the three files and every other test of the folder. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window`
- [ ] **Step 5: Commit** — Message: `feat(window): a side-titled window's smallest size, title bar depth and content rectangle`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`

### 4.3: The palette and Platinum on the general bar

**Files:**
- Modify: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherPalette.internal.tsx`
- Modify: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/styles/components/_ApplicationSwitcher.scss`
- Modify: `packages/appearance/platinum/src/styles/components/_Window.scss`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`
- Test: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss.test.ts`
- Test: `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.test.tsx`
- Test: `packages/appearance/platinum/src/styles/windowChrome.css.test.ts`
- Test: `packages/appearance/platinum/src/styles/platinum.css.test.ts`
- Test: `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts`

**Depends on:** 4.2

**Interfaces:**
- Consumes: `titleBarSide` and the class from 4.1; the measures of 4.2.
- Produces: The Application Switcher's palette passes `titleBarSide={horizontal ? "left" : "top"}`. Its sheet holds no layout of a side bar: only the rules that are the palette's own. Platinum's layout has `window.sideTitleBar: true`, and its rules for the bar down the side are on `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide`, with the values they had on the palette. Under a package without the key the horizontal palette has its bar on top.

- [ ] **Step 1: Change the tests first** — In `ClassicyPlatinum.test.ts`, each test that pins the whole layout gains `sideTitleBar: true` in its `window` object, and so does `it("publishes the layout on the desktop root")` in the core's `ClassicyDesktop.layout.test.tsx`. In `ClassicyApplicationSwitcher.scss.test.ts`: `it("keeps a collapsed horizontal palette's height and shows its side bar alone")` reads its declarations from the compiled `ClassicyWindow.scss` under `.classicyWindowUtilitySide.collapsed`, and a new `it("holds no side bar layout of its own")` finds in the compiled switcher sheet no rule whose selector holds `.classicyWindowTitleBar` and that declares `flex-direction`. In `ClassicyApplicationSwitcher.test.tsx`, which imports Platinum and so runs under its layout: `it("puts its bar down the side in its horizontal form")` sets no layout: the horizontal palette's root has `classicyWindowUtilitySide` and `classicyApplicationSwitcherHorizontal`; the vertical one has neither. `it("keeps its bar on top under a package without the key")` registers a test package that has a palette and no `window.sideTitleBar` and switches to it, as the describe `under a package with no palette (System 7.5)` registers its own: the horizontal palette has `classicyApplicationSwitcherHorizontal` and no `classicyWindowUtilitySide`. In Platinum's `windowChrome.css.test.ts`, every test that reads the horizontal palette's bar (among them `it("draws the horizontal palette's bar ten columns wide, its collapse glyph turned down it (M33, M34)")`) finds its rule by `.classicyWindowUtilitySide` in place of `.classicyApplicationSwitcherHorizontal` and asserts the same declarations as before; a new `it("draws any side-titled utility window as the palette's")` finds that rule's selector free of `classicyApplicationSwitcher`. Two more there, for what Platinum's windoid sets on the contents: the side class's `> .classicyWindowContents` declares `height: auto`, and collapsed it declares `margin: 0` and `border: 0`. In `platinum.css.test.ts`: `keeps a horizontal palette's height when collapsed…` works out the winning rule from a list of the window's classes, which gains `classicyWindowUtilitySide`; `collapses only a vertical palette to its bar` does not change; and a new `it("keeps the side bar's rules above the palette's own windoid rules")` asserts that the side rule's specificity is higher than that of `.classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette > .classicyWindowTitleBar`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the palette's root lacks the class, the switcher's sheet still lays the bar out, and Platinum's rules are still on the palette's class. — `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher && pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/windowChrome.css.test.ts src/styles/platinum.css.test.ts src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Move the palette onto the prop** — In the palette, pass `titleBarSide`. In `ClassicyApplicationSwitcher.scss`, delete the rules that 4.1 copied to the window's sheet and keep the ones that are the palette's own (its list, its buttons, its sizes). Leave the call of `useClassicyPaletteLines` as it is: its `horizontal` is the direction of the line of buttons, not the bar's side, and it measures the chrome from the drawn rectangles, so a bar on top already counts none across.
- [ ] **Step 4: Move Platinum's rules onto the class** — In `platinum.json`'s layout add `"sideTitleBar": true` to `window`. In `_ApplicationSwitcher.scss`, the rules on the horizontal palette's title bar and on its collapsed state (the bar's width and place, the boxes' margins, the drag area's band, the collapse glyph turned with `$down: true`) move to `_Window.scss`, after the utility window's rules, under `.classicyWindow.classicyWindowUtility.classicyWindowUtilitySide.classicyWindowUtilitySide` (the class twice: the rules keep the five-class specificity they have on the palette today, and so still beat the palette's own windoid rules, which have four and come later in the sheet), each value as it stands; their comment and its measurements move with them. The palette's file keeps what is the palette's only. Two rules are new, because Platinum's windoid sets the contents' height, margin and border and only the palette undid them: the side class's `> .classicyWindowContents { height: auto }` and, collapsed, `> .classicyWindowContents { margin: 0; border: 0 }`.
- [ ] **Step 5: Follow the cascade guard** — In `ClassicyCascade.repo.test.ts`, delete `HORIZONTAL` and its four entries of `TIES_THAT_NEVER_MEET`: the switcher's rule they named is gone, and the guard fails on a listed tie that no longer exists. The four that 4.1 added stay. No row of `EVIDENCE.md` pins a selector of the palette's side bar, so that file does not change.
- [ ] **Step 6: Run the tests of every package** — Expected: PASS everywhere. The last command prints nothing: no file of System 7 or Windows 98 changed. Windows 98's rules that undid the palette's side bar stay: they still match, since the palette keeps `classicyApplicationSwitcherHorizontal`, and restate what a bar on top has. — `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx src/Appearance/vocabulary storybook/.storybook && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && git status --short packages/appearance/system7/src packages/appearance/windows98/src`
- [ ] **Step 7: Commit** — Message: `refactor(switcher): the horizontal palette is a side-titled utility window`. — `git add src/SystemFolder/Extensions/ApplicationSwitcher packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles packages/appearance/platinum/src/ClassicyPlatinum.test.ts src/Appearance/vocabulary/ClassicyCascade.repo.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`

**Validation:** `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher && pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/windowChrome.css.test.ts src/ClassicyPlatinum.test.ts src/PlatinumEvidence.test.ts`

### 4.4: The side title bar in the documents and Storybook

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/04-12-application-switcher.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/architecture/windows.md`
- Modify: `docs/architecture/desktop-and-shell.md`
- Modify: `packages/appearance/platinum/AGENTS.md`

**Depends on:** 4.3

**Interfaces:**
- Consumes: The prop, the class and the key of 4.1 to 4.3.
- Produces: A story `UtilitySideTitleBar` beside the utility window's stories. The reference has the prop, the key and the class; the architecture notes say how the measures learn the side.

- [ ] **Step 1: Add the story** — In `ClassicyWindow.stories.tsx`, after the story `Utility` and in its form, without its `zoomable={false}`: a utility window with `titleBarSide="left"`, a close box, a zoom box and a collapse box, and content of a few controls. Its description says what it shows, that a collapsed one keeps its height, and that a package without `window.sideTitleBar` draws the bar on top.
- [ ] **Step 2: Write the reference** — In `04-01-windows.md`: a row for `titleBarSide` in the props table, and in "Floating windows" a paragraph on the side bar: no title text, the boxes' order down the bar, the collapsed form, that it does not support `header`, and what a package without the key draws. In `04-12-application-switcher.md`, where it describes the horizontal palette: it is a side-titled utility window, with a link to that paragraph; where that file says the horizontal palette's bar runs down the left side, it now says that it does under a package with `window.sideTitleBar`, and runs across the top without it. In `08-03-layout-declarations.md` the row for `window.sideTitleBar`. In `08-02-appearance-packages.md`, where it lists a window's classes, `classicyWindowUtilitySide`. Write package-neutral: the feature is the framework's.
- [ ] **Step 3: Write the architecture note and the package guide** — In `docs/architecture/windows.md`, in the part on utility windows: where the layout lives (the window's sheet, not the switcher's), `hasClassicySideTitleBar` and the three measures that ask it. In `docs/architecture/desktop-and-shell.md`, the two places that say the horizontal palette's bar runs down the left side gain the same condition as the reference. In Platinum's `AGENTS.md`: its side bar rules are on the class, not on the palette.
- [ ] **Step 4: Run the checks** — Expected: PASS; the story type check prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`
- [ ] **Step 5: Commit** — Message: `docs(window): the side-titled utility window`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx docs/reference/04-01-windows.md docs/reference/04-12-application-switcher.md docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/architecture/windows.md packages/appearance/platinum/AGENTS.md docs/architecture/desktop-and-shell.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

## Phase 5: Small scroll bars

### 5.1: Small scroll bars in the core

**Files:**
- Create: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss`
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyAppearanceLayout["scrollBar"].small` from 1.1.
- Produces: In `ClassicyScrollBarSize.internal.ts`: `export const ClassicySmallScrollBarsContext = createContext<boolean>(false)`. `ClassicyWindowProps` gains `scrollBarSize?: "normal" | "small"`; `ClassicyScrollAreaProps` gains `smallBars?: boolean`. Under a layout with `scrollBar.small === true`: a window is small when `scrollBarSize === "small"`, or when it is unset and the window is a utility window; a small window's root has `classicyWindowSmallScrollBars`; a utility window with `scrollBarSize="normal"` has `classicyWindowFullScrollBars`; a window provides its answer to the context around its content. A scroll area is small when `smallBars === true` or the context says so; a small one has the root class `classicyScrollAreaSmall` and provides `true` to what it holds. Under a layout without the key no class is added and the context is `false`. The core's rule that narrows a utility window's bars leaves `.classicyWindowFullScrollBars` out. The vocabulary has `Window`'s parts `SmallScrollBars` and `FullScrollBars` and `ScrollArea`'s part `Small`.

- [ ] **Step 1: Write the failing tests** — `ClassicyWindow.smallBars.test.tsx`, with the mocks of `ClassicyWindow.utility.test.tsx` and the layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (the default layout with `scrollBar.small: true` added). `it("is small by default for a utility window")`: the root has `classicyWindowSmallScrollBars` and not `classicyWindowFullScrollBars`. `it("is normal by default for a document window")`: neither class. `it("is small for a document window that asks")`: with `scrollBarSize="small"`, the first class. `it("keeps a utility window's normal bars when its app asks")`: with `windowType="utility"` and `scrollBarSize="normal"`, the root has `classicyWindowFullScrollBars` and not the first. `it("adds no class under a package without the key")`: under the default layout a utility window, one with `"small"` and one with `"normal"` have neither class. `it("makes the scroll areas inside it small")`: in a small window, the window's own scroll area and a `ClassicyScrollArea` among its children both have `classicyScrollAreaSmall`; in a normal window neither has. `it("gives a window inside a small one its own answer")`: a document window rendered among a small window's children, and a modal one opened from it, have normal bars: their scroll areas have no `classicyScrollAreaSmall`. `ClassicyScrollArea.smallBars.test.tsx`, with the layout set the same way. `it("is small when it asks")`: `<ClassicyScrollArea smallBars>` has the root class; under the default layout it has not. `it("is normal outside any window")`: without the prop, no class. `it("passes small to a scroll area inside it")`: one nested in a small one has the class without asking. `it("cannot ask for normal inside a small one")`: nested with `smallBars={false}`, it still has the class. In `ClassicyWindow.resizer.test.ts`: `it("tracks a windoid's narrower gutter without a size override")` reads its rule by the new selector, `.classicyWindowUtility:where(:not(.classicyWindowFullScrollBars))`, and keeps its two expectations (once the two declarations move, the old selector has no block of its own in the compiled sheet: it had no other declaration). Beside it, `it("leaves a utility window that keeps normal bars out of the narrowing")`: in the compiled sheet, every rule that sets `--window-scrollbar-size` on a selector holding `.classicyWindowUtility` also holds `:not(.classicyWindowFullScrollBars)`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: neither prop exists and no class is added. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`
- [ ] **Step 3: Add the props, the context and the classes** — Write the context's file. In `ClassicyWindow.tsx`: the prop with its doc comment (unset means small for a utility window; a package without `scrollBar.small` ignores it), the two root classes, and the provider around both branches of the window's contents (the modal branch renders a plain `div` with no provider today), inside the window's root element: it must not be the outermost element, since a hidden app's modal is cloned with `cloneElement(windowContent, { style })`. A modal window is portaled, and without a provider of its own it would inherit the answer of the window it was opened from. In `ClassicyScrollArea.tsx`: the prop with its doc comment (it can ask for small and cannot ask for normal), the root class, and the provider around its children. The layout comes from the `useClassicyAppearanceLayout()` call each component already makes.
- [ ] **Step 4: Change the core's rule and list the classes** — In `ClassicyWindow.scss`, the two declarations that narrow a utility window's bars (`--window-scrollbar-size` and `--window-scrollbar-arrow-size`) move from the utility window's rule into a rule of their own, `.classicyWindowUtility:where(:not(.classicyWindowFullScrollBars))`, placed directly after the rule they came from; the `:where()` keeps the one-class specificity the two declarations have today, so a host's own rule outranks them as before. The utility rule's nested rules stay; it has no other declaration of its own. Then add the three parts to `ClassicyVocabulary.json` (`SmallScrollBars` and `FullScrollBars` to `Window`, `Small` to `ScrollArea`), each in its list's order; the generator's check still exits 0, since the two generated files hold the states and the components' root classes only. — `node bin/generate-vocabulary.ts --check`
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the two folders and of the vocabulary; the existing test of the windoid's narrower gutter passes with its two expectations unchanged, on the new selector. System 7's and Windows 98's sheet tests pass unchanged: a utility window under them never has either class. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/ScrollArea src/Appearance/vocabulary && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`
- [ ] **Step 6: Commit** — Message: `feat(scroll-area): small scroll bars for utility windows and on request`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`

### 5.2: Platinum's small bars

**Files:**
- Create: `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/styles/components/_ScrollArea.scss`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.test.ts`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json`
- Modify: `src/Appearance/ClassicyCoreTheme.test.ts`
- Modify: `src/Appearance/ClassicyAppearanceDocs.repo.test.ts`
- Modify: `bin/multiplier-allowlist.json`
- Modify: `docs/architecture/theming.md`
- Modify: `docs/reference/08-07-css-custom-properties.md`
- Modify: `packages/appearance/platinum/AGENTS.md`
- Test: `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Test: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`

**Depends on:** 5.1

**Interfaces:**
- Consumes: The two classes that mark a small window and a small scroll area, from 5.1.
- Produces: Platinum's layout has `scrollBar.small: true`. Its theme has three more knobs in the family `scrollbar`: `smallSize` (default 11, the CSS variable `--scrollbar-small-size`), `smallThumbGripWidth` (default 5) and `smallThumbGripHeight` (default 6). One rule, on `.classicyWindow.classicyWindowSmallScrollBars` and `.classicyScrollArea.classicyScrollAreaSmall`, sets `--window-scrollbar-size`, `--window-scrollbar-arrow-size` and the two grip variables to the small values, so the rules of the normal bar draw the small one.

- [ ] **Step 1: Write the failing tests** — In `ClassicyPlatinum.test.ts`, each test that pins the whole layout gains `small: true` in its `scrollBar` object, and `it("labels the knobs for what they size")`, which pins `knobs.scrollbar` whole, gains the three knobs with their labels, ranges and defaults. `FinderOpenWith.look.test.ts`, which pins Platinum's `scrollBar` group, and `it("publishes the layout on the desktop root")` in the core's `ClassicyDesktop.layout.test.tsx` gain the same key. The pins of Platinum's measurements follow (the constraint on them lists all): `PLATINUM_KNOB_COUNT` is 254 in `ClassicyAppearance.test.ts`; `ClassicyCoreTheme.test.ts` counts 254 documented knobs and has the three in `LOOK_ONLY`, in the reference table's order (its 203 stays: the three are not on the core floor); `ClassicyAppearanceDocs.repo.test.ts` expects `[39, 254, 33, 203, 51]` and has `51: "fifty-one"` in `WORDS`. `smallScrollBars.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does. `it("draws a small window's bars at the small thickness")`: a rule whose selector list holds `.classicyWindow.classicyWindowSmallScrollBars` declares `--window-scrollbar-size: var(--scrollbar-small-size)` and `--window-scrollbar-arrow-size: calc(var(--scrollbar-small-size) / 4)`. `it("draws a small scroll area's bars the same")`: the same rule's selector list holds `.classicyScrollArea.classicyScrollAreaSmall`. `it("gives the small thumb its own grip")`: that rule declares `--scrollbar-thumb-grip-width: var(--scrollbar-small-thumb-grip-width)` and `--scrollbar-thumb-grip-height: var(--scrollbar-small-thumb-grip-height)`. `it("declares the three knobs")`: the package's `knobs.scrollbar` has `smallSize` with the default 11, `smallThumbGripWidth` with 5 and `smallThumbGripHeight` with 6, and the theme's `measurements.scrollbar` has the same three values. `it("has no second set of bar rules")`: the compiled sheet has no rule that draws an arrow, a track or a thumb on a selector holding either small class.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the layout has no `small` key and the sheet no rule for either class. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/smallScrollBars.css.test.ts src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Add the knobs, the key and the rule** — In `platinum.json`: `"small": true` in the layout's `scrollBar`; the three values in `defaults.measurements.scrollbar` (no scheme lists that family); and the three knobs beside `thumbGripWidth`, each with a label in that knob's style, the smallest value 3 for the grips and 7 for the size, the largest 32. In `_ScrollArea.scss`, inside the mixin `scrollArea` and after the normal bar's rules: the one rule the tests name, with a comment that gives its sources (Apple's AppearanceSample draws a utility window's scroll bars 11 pixels thick; the grip's 5 by 6 is a proportion of the normal 7 by 8, since no picture of Mac OS 8.5's small bar was found) and says that a utility window's bars so grow from the core's 7 pixels to 11. No row goes into `EVIDENCE.md`: the file lists what a capture or the guidelines show, and this is neither. The arrow's `calc(var(--scrollbar-small-size) / 4)` is a multiplier site: add `packages/appearance/platinum/src/styles/components/_ScrollArea.scss` to `bin/multiplier-allowlist.json` with `count: 1` and its reason (the arrow glyph's stripe unit, a quarter of the bar).
- [ ] **Step 4: Bring the knob pins and the documents up to date** — Regenerate `ClassicyAppearance.themeVars.baseline.json` by the recipe in the comment above `PLATINUM_KNOB_COUNT` (a throwaway vitest file, deleted afterward), and add the three variables to that comment. In `docs/reference/08-07-css-custom-properties.md`: the counts in "Package knob families" and wherever that file repeats them (254 keys; 203 of the 254 structural; fifty-one Platinum's alone; the count of knobs with an Options control and the count that only Platinum's own partials read, each three more, with the three named); three rows in the `scrollbar` table (Structural `no`, read by `_ScrollArea.scss`); and, where it counts the multiplier sites and their files, one more of each with the file's bullet. In `docs/architecture/theming.md`, the same counts in its paragraph on Platinum's knob families. Expected: PASS, and the pixel check prints no finding. — `pnpm exec vitest run src/Appearance src/SystemFolder/ControlPanels/AppearanceManager && node bin/check-pixel-literals.ts`
- [ ] **Step 5: Run every package's tests** — Expected: PASS, the pins of the layout and of the knobs included. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx src/Appearance src/SystemFolder/ControlPanels/AppearanceManager`
- [ ] **Step 6: Look at it in a browser** — Run the example app, open HyperCard and its Tools palette under Platinum, and make the palette's content overflow (or open the story of 5.3 once it is there): the bars are 11 pixels thick, the arrows and the thumb are whole, and the grow box is as wide as the bar. Write what was seen in the story's work log; stop only the server this step started. — `nice -n 15 pnpm preview`
- [ ] **Step 7: Commit** — Message: `feat(platinum): small scroll bars, 11 pixels thick`. — `git add packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles/components/_ScrollArea.scss packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/AGENTS.md src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.test.ts src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json src/Appearance/ClassicyCoreTheme.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts bin/multiplier-allowlist.json docs/architecture/theming.md docs/reference/08-07-css-custom-properties.md`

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
- [ ] **Step 2: Write the reference and the notes** — In `04-01-windows.md` the row for `scrollBarSize`; in `04-04-labels-grouping-display.md`, `smallBars?` in the props cell of the `ClassicyScrollArea` row (its props are listed in one cell); in `08-03-layout-declarations.md` the row for `scrollBar.small`, and its sentence on what Platinum declares ("Platinum declares only `slider` and `scrollBar.listFitsBars`") brought up to date with Platinum's layout; in `08-02-appearance-packages.md` the three classes and what a package sets on them (`--window-scrollbar-size` and `--window-scrollbar-arrow-size`). In `docs/architecture/controls.md`, under "Scroll Bars", a paragraph "Small bars": the context, who is small, the class a refusing utility window gets and why the core's narrowing rule leaves it out. In `docs/BUILDING-APPS.md`, where it describes utility windows, one sentence with a link. Package-neutral wording.
- [ ] **Step 3: Run the checks** — Expected: PASS; the story type check prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`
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
- Test: `src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `ClassicyScrollArrows`, `CLASSICY_SCROLL_ARROWS` and `ClassicyAppearanceLayout["scrollBar"].arrows` from 1.1.
- Produces: The store's `System.Manager.Appearance` gains `scrollArrows?: ClassicyScrollArrows`. The action `{ type: "ClassicyDesktopSetScrollArrows", arrows }` sets it and sets `smartScrolling` to `arrows !== "single"`; `ClassicyDesktopSetSmartScrolling` also sets `scrollArrows` to `"together"` or `"single"`. In `ClassicyActionPredicates.ts`: `export function hasScrollArrows(m: Msg): m is Msg & { arrows: ClassicyScrollArrows }`. In `ClassicyScrollArrows.ts`: `export function classicyScrollArrowsChoice(appearance: { scrollArrows?: unknown; smartScrolling?: boolean }): ClassicyScrollArrows`, the stored name when it is one of the three, else `"together"` when `smartScrolling !== false`, else `"single"`; and `export function resolveClassicyScrollArrows(appearance: { scrollArrows?: unknown; smartScrolling?: boolean }, layout: { scrollBar?: { arrows?: readonly ClassicyScrollArrows[] } }): ClassicyScrollArrows`, the choice when the package's list (`["single"]` when absent) has it, else the list's first entry. Both are exported from the package's index.

- [ ] **Step 1: Write the failing tests** — `ClassicyScrollArrows.test.ts`. `it("reads the stored choice")`: `classicyScrollArrowsChoice({ scrollArrows: "double", smartScrolling: true })` is `"double"`. `it("reads a state saved before the choice from Smart Scrolling")`: `{ smartScrolling: true }` and `{}` give `"together"`, `{ smartScrolling: false }` gives `"single"`. `it("reads a name it does not know as unset")`: `{ scrollArrows: "both", smartScrolling: false }` gives `"single"`. `it("draws the choice when the package has it")`: with the layout `{ scrollBar: { arrows: ["together", "single"] } }`, `resolveClassicyScrollArrows` gives `"together"` for a stored `"together"` and `"single"` for a stored `"single"`. `it("draws the package's first layout otherwise")`: the same layout with a stored `"double"` gives `"together"`; `{ scrollBar: { arrows: ["single", "double"] } }` with a stored `"together"` gives `"single"`. `it("draws one arrow at each end under a package without the key")`: `{ scrollBar: {} }` and `{}` give `"single"` for each of the three choices. `ClassicyDesktopManager.scrollArrows.test.ts`, written as `ClassicyDesktopManager.smartScrolling.test.ts` is. `it("sets the choice and keeps Smart Scrolling in step")`: `ClassicyDesktopSetScrollArrows` with `"double"` leaves `scrollArrows: "double"` and `smartScrolling: true`; with `"single"`, `"single"` and `false`; with `"together"`, `"together"` and `true`. `it("ignores a bad choice")`: `arrows: "both"`, `arrows: 1` and a missing `arrows` each leave the state as it was. In `ClassicyDesktopManager.smartScrolling.test.ts`: `it("keeps the choice in step")`: `ClassicyDesktopSetSmartScrolling` with `false` leaves `scrollArrows: "single"`, and with `true`, `"together"`. In `ClassicyActionPredicates.test.ts`, beside the tests of `hasSmartScrolling`: `hasScrollArrows` is true for each of the three names and false for `"both"`, `1` and a missing key. In `ClassicyActionTrust.test.ts`, in `it("guards ClassicyDesktop* and ClassicyWindow* by prefix")`: `expect(isActionTrustGuarded("ClassicyDesktopSetScrollArrows")).toBe(true)`, which passes at once, because the guard is by prefix.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `ClassicyScrollArrows.ts` does not exist and the reducer has no case for the action. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts`
- [ ] **Step 3: Add the field, the predicate and the action** — The field in `ClassicyAppearance.ts` beside `smartScrolling`, with a doc comment of the same kind (a global preference, not a theme's; absent in a state saved before it, when `smartScrolling` decides). The predicate beside `hasSmartScrolling`. In the desktop reducer, the new case beside `ClassicyDesktopSetSmartScrolling`, guarded by the predicate, and one more line in the old case. The default state gains no `scrollArrows`: an absent one is read from `smartScrolling`, which keeps every saved state and every fixture of one as it is.
- [ ] **Step 4: Write the two functions and export them** — `ClassicyScrollArrows.ts` holds no React. Run the barrel generator so that `src/index.ts` exports the file; never edit a barrel by hand. — `pnpm generate-barrels`
- [ ] **Step 5: Run the tests and the type check** — Expected: PASS; `tsc` prints nothing. The persisted-state fixtures pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/SystemFolder/ControlPanels/AppManager src/SystemFolder/ControlPanels/AppearanceManager && pnpm exec tsc --noEmit -p .`
- [ ] **Step 6: Commit** — Message: `feat(desktop): a scroll arrow preference of three layouts`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts src/index.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts`

### 6.2: A pair of scroll arrows at each end

**Files:**
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx`
- Modify: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx`
- Test: `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx`
- Test: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`

**Depends on:** 6.1

**Interfaces:**
- Consumes: `resolveClassicyScrollArrows` from 6.1.
- Produces: The desktop's root has the class `classicyDesktopDoubleArrows` when the layout drawn is `"double"`; `classicyDesktopSplitArrows` stays as it is, from `smartScrolling === false`. Under `"double"` each scroll bar renders two more arrows: `div.classicyScrollBarArrow.classicyScrollBarArrowStartTwin` with `data-classicy-part="scroll-arrow-start-twin"` and `div.classicyScrollBarArrow.classicyScrollBarArrowEndTwin` with `data-classicy-part="scroll-arrow-end-twin"`. The core orders them by their part attribute, `order: 12` (the end twin, after the start arrow) and `order: 28` (the start twin, before the end arrow). A twin scrolls as its arrow does and carries the same `pressed` and `disabled` states. Under the other two layouts neither is rendered. The vocabulary has the two parts, the two classes and `Desktop`'s part `DoubleArrows`.

- [ ] **Step 1: Write the failing tests** — `ClassicyScrollArea.doubleArrows.test.tsx`, with the geometry stubs of `ClassicyScrollArea.test.tsx`. That file mocks no store: set `scrollArrows: "double"` on the real store with `useAppManager.setState` and put `DefaultAppManagerState` back after each test, and set the layout (`scrollBar.arrows: ["single", "double"]`) with `resetClassicyAppearancePackagesForTests()` and `registerClassicyAppearancePackage(...)`, as that file does. `it("draws four arrows on a bar")`: the vertical bar holds one of each of the four parts, and in the document's order they are start, end twin, track, start twin, end. `it("draws two under the other layouts")`: with a stored `"single"`, and with a stored `"double"` under a layout without the key, the bar holds no twin. `it("scrolls back with the start arrow's twin")`: with `scrollTop` first set to 400 (at 0 a backward press has nowhere to go), a press on `scroll-arrow-start-twin` leaves it 384, and one on `scroll-arrow-end-twin`, from 400 again, leaves it 416. `it("presses a twin with its arrow")`: while the start arrow is held, it and its twin both have `pressed`, and the end arrow and its twin have not. `it("dims a twin with its arrow")`: at the top of the travel the start arrow and its twin have `disabled`. `it("repeats while a twin is held")`: holding a twin scrolls again after the repeat's delay, as holding an arrow does. In `ClassicyScrollArea.test.tsx`, `it("declares its parts and the fits and disabled states")` passes with the two new parts in the vocabulary. `ClassicyDesktop.scrollArrows.test.tsx`, rendered as the desktop's existing class tests render it. `it("marks the desktop when a pair is drawn at each end")`: with a stored `"double"` under a layout that offers it, the root has `classicyDesktopDoubleArrows` and not `classicyDesktopSplitArrows`. `it("does not mark it when the package does not draw the pair")`: a stored `"double"` under `["together", "single"]` gives neither class. `it("keeps the split class from Smart Scrolling")`: a stored `"single"` gives `classicyDesktopSplitArrows` and not the double class. A sheet test in the first file, which compiles `ClassicyScrollArea.scss`: the rule for `[data-classicy-part="scroll-arrow-end-twin"]` declares `order: 12` and the one for `[data-classicy-part="scroll-arrow-start-twin"]` declares `order: 28`, on the part attribute as the core orders the bar's other parts.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: a bar holds two arrows whatever is stored, and the desktop has no such class. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`
- [ ] **Step 3: Render the twins** — In `ClassicyScrollBar`, read the layout drawn once: select the store's two fields through `useAppManager` with optional chaining at every level (`s.System?.Manager?.Appearance?.scrollArrows` and the same for `smartScrolling`), since the component reads no store today and many tests draw bars under a mocked store that has no `Appearance`; then call `resolveClassicyScrollArrows({ scrollArrows, smartScrolling }, layout)` with the layout the component already reads. Under `"double"`, render the end twin directly after the start arrow and the start twin directly before the end arrow, each with its arrow's handler (`pressArrow(e, -1)` for the start twin, `pressArrow(e, 1)` for the end twin) and its arrow's state classes. The pressed part is keyed by direction already, so a twin is pressed with its arrow with no new state. In `ClassicyScrollArea.scss`, the two `order` rules beside the arrows' own, on the part attribute as those are, with the comment on what a package may reorder extended to the twins; a twin's box is the arrow's (the rule on `.classicyScrollBarArrow` sizes all four).
- [ ] **Step 4: Mark the desktop and list the parts** — In `ClassicyDesktop.tsx`, where `classicyDesktopSplitArrows` is added: `classicyDesktopDoubleArrows` when `resolveClassicyScrollArrows` gives `"double"`, from the whole `Appearance` slice and the layout the desktop already reads. In `ClassicyVocabulary.json`: `ArrowEndTwin` and `ArrowStartTwin` in `ScrollBar`'s parts, `DoubleArrows` in `Desktop`'s, and `scroll-arrow-start-twin` and `scroll-arrow-end-twin` in the `data-classicy-part` list after `scroll-arrow-end`; the generator's check still exits 0, since the two generated files hold the states and the components' root classes only. — `node bin/generate-vocabulary.ts --check`
- [ ] **Step 5: Run the tests** — Expected: PASS, with every other test of the two folders, of the window's and the Finder's (their tests draw bars under mocked stores) and of the vocabulary; every existing test of a bar with two arrows passes unchanged. Each package's sheet tests pass unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/SystemFolder/SystemResources/Window src/SystemFolder/Finder src/Appearance/vocabulary && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`
- [ ] **Step 6: Commit** — Message: `feat(scroll-area): a pair of arrows at each end of a scroll bar`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`

### 6.3: The Themes tab's choice and Platinum's two layouts

**Files:**
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.tsx`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.stories.tsx`
- Modify: `packages/appearance/platinum/src/platinum.json`
- Modify: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Modify: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`
- Test: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Test: `src/SystemFolder/Finder/FinderOpenWith.look.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: `classicyScrollArrowsChoice`, `resolveClassicyScrollArrows` and the action of 6.1.
- Produces: The Themes tab's hook takes `scrollArrows: ClassicyScrollArrows` (the layout drawn), `scrollArrowLayouts: readonly ClassicyScrollArrows[]` (the active package's list) and `setScrollArrows: (arrows: ClassicyScrollArrows) => void` in place of `smartScrolling` and `toggleSmartScrolling`. With two or more layouts it draws a `ClassicyPopUpMenu` with the id `appearance_scroll_arrows` and the label `Scroll arrows:`, whose options are the package's layouts in the package's order, titled `One at each end` (`single`), `Both at one end (Smart Scrolling)` (`together`) and `Both at each end` (`double`). With fewer it draws nothing there. Platinum's layout has `scrollBar.arrows: ["together", "single"]`.

- [ ] **Step 1: Change the tests first** — In `ClassicyAppearanceManager.Themes.test.tsx`, replace the describe of the Smart Scrolling check box and keep its `it("is titled 'Themes'")`; change `baseProps` to the new props and remove the helper `smartScrollingBox`; rewrite `it("sits directly after the Smart Scrolling checkbox")` as sitting directly after the scroll arrow menu; and drop `toggleSmartScrolling` from the double-click test's props. The pop-up menu is a button with the role `combobox`, not a `select`, and its options exist only while it is open: read them as `shows the current scale and sets a new one as a number` reads its own, by clicking the combobox and then finding `role="option"`. `it("lists the package's layouts in its order")`: with `scrollArrowLayouts` `["together", "single"]`, the opened menu labeled `Scroll arrows:` has the two options `Both at one end (Smart Scrolling)` and `One at each end`, in that order. `it("shows the layout drawn")`: with `scrollArrows: "single"`, `getByRole("combobox", { name: "Scroll arrows:" })` has the text `One at each end`. `it("stores the layout chosen")`: choosing `One at each end` calls `setScrollArrows("single")` once. `it("offers the third layout when the package has it")`: with `["single", "double"]` the options are `One at each end` and `Both at each end`. `it("shows no choice under a package with one layout")`: with `["single"]` no control is labeled `Scroll arrows:`. `it("has no Smart Scrolling check box")`: no checkbox is named like `/Smart Scrolling/`. In `ClassicyPlatinum.test.ts` each pin of the whole layout gains `arrows: ["together", "single"]` in `scrollBar`, and `FinderOpenWith.look.test.ts` and `it("publishes the layout on the desktop root")` in `ClassicyDesktop.layout.test.tsx` the same.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the tab draws the check box and Platinum's layout has no `arrows`. — `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx && pnpm --filter @classicy/appearance-platinum exec vitest run src/ClassicyPlatinum.test.ts`
- [ ] **Step 3: Draw the menu and wire it** — In the Themes tab, the pop-up menu where the check box was, built as the tab's other pop-up menus are; its `onChangeFunc` passes the chosen value to `setScrollArrows` when it is one of the three names. In `ClassicyAppearanceManager.tsx`, where `smartScrolling` and its toggle were read and passed: read the `Appearance` slice's two fields and the active package's layout, pass `resolveClassicyScrollArrows(...)`, the list (`layout.scrollBar.arrows ?? ["single"]`) and a callback that dispatches `ClassicyDesktopSetScrollArrows`. In `platinum.json`'s layout add `"arrows": ["together", "single"]` to `scrollBar`. Platinum's sheet does not change: its two layouts are the ones it draws today, from `classicyDesktopSplitArrows`.
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the Appearance control panel; `ClassicyAppearanceManager.stories.tsx`, which passes the old props to the tab's hook, is changed to the new ones, and so is any other caller the type check names. — `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck`
- [ ] **Step 5: Commit** — Message: `feat(appearance): choose the scroll arrow layout on the Themes tab`. — `git add src/SystemFolder/ControlPanels/AppearanceManager packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/ClassicyPlatinum.test.ts src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`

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
- [ ] **Step 2: Write the reference and the notes** — In `04-components.md`, where it gives the bar's parts and their `order` values: the two twins, 12 and 28, and when they are rendered. In `08-03-layout-declarations.md`: the row for `scrollBar.arrows`, its sentence on what Platinum declares brought up to date, and in the sentence that says which parts exist never changes "except through the `scrollBar` group", name the twins. In `08-06-appearance-manager-tabs.md`, the Themes row: the scroll arrow menu in place of the scrolling check box, and when it is not shown. In `08-02-appearance-packages.md`, which names neither desktop class today (`classicyDesktopSplitArrows` is in `04-components.md` only): both classes, with what a package draws under each, and that the split class follows `smartScrolling` and not the layout drawn, so a package that draws `together` with no class lists `together` first. In `02-store-dispatch-events.md`, in the desktop's action table: a row for each of the two actions (`ClassicyDesktopSetSmartScrolling` has none today). In `docs/architecture/controls.md`, under "Scroll Bars": the preference and the old boolean kept in step, the function, and why a twin needs no state of its own. If the search of the documents for `ClassicyDesktopSetSmartScrolling` finds it elsewhere, add the new action there too.
- [ ] **Step 3: Run the checks** — Expected: PASS; the story type check prints nothing. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`
- [ ] **Step 4: Commit** — Message: `docs(scroll-area): the three arrow layouts`. — `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx docs/reference docs/architecture/controls.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

## Phase 7: The zoom box's direction

### 7.1: The zoom direction on the zoom box

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`

**Depends on:** none

**Interfaces:**
- Produces: `ClassicyWindowTitleBarProps` gains `zoomMode?: "full" | "horizontal" | "vertical"`, default `"full"`. With `"horizontal"` or `"vertical"` the zoom box's wrapper, `[data-classicy-control="zoom"]`, has `data-classicy-zoom-mode` with that value; with `"full"` it has no such attribute. `ClassicyWindow` passes its own `zoomMode`, and `"full"` under a layout whose `window.zoom` is `"maximize"`. The vocabulary's attributes have `data-classicy-zoom-mode` with the values `horizontal` and `vertical`.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindowTitleBar.test.tsx`: `it("marks a zoom box that zooms one way")`: with `onZoom` and `zoomMode="vertical"` the wrapper `[data-classicy-control="zoom"]` has `data-classicy-zoom-mode="vertical"`; with `"horizontal"`, that value. `it("leaves a full zoom box unmarked")`: with `zoomMode="full"` and without the prop, the wrapper has no such attribute. In `ClassicyWindow.titlebar.test.tsx`: `it("passes its zoom direction to the zoom box")`: a window with `zoomMode="horizontal"` has the attribute with that value on its zoom box. `it("leaves it out under a package whose zoom maximizes")`: the same window under a layout with `window.zoom: "maximize"`, set with that file's own `registerTestTaskbarPackage(TEST_MAXIMIZE_LAYOUT, TEST_MAXIMIZE_PACKAGE_ID)`, has no such attribute.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the title bar has no such prop and writes no such attribute. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`
- [ ] **Step 3: Add the prop and pass it** — In the title bar: the prop with its doc comment, and the attribute on the zoom box's wrapper, left out for `"full"`. In `ClassicyWindow.tsx`, the title bar gets `zoomMode={maximizes ? "full" : zoomMode}`, with the value the component already holds for a maximizing layout. In `ClassicyVocabulary.json`, add `"data-classicy-zoom-mode": ["horizontal", "vertical"]` to `attributes`, after `data-classicy-control`; the generator's check still exits 0: the two generated files do not change, and the title bar writes the attribute's name as a literal. — `node bin/generate-vocabulary.ts --check`
- [ ] **Step 4: Run the tests** — Expected: PASS, with every other test of the folder and of the vocabulary. The test that counts the `data-classicy-control` elements passes unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && node bin/generate-vocabulary.ts --check`
- [ ] **Step 5: Commit** — Message: `feat(window): a zoom box says which way it zooms`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx src/Appearance/vocabulary`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`

### 7.2: Platinum's two one-direction zoom glyphs

**Files:**
- Create: `packages/appearance/platinum/resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png`
- Create: `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts`
- Modify: `packages/appearance/platinum/src/styles/_mixins.scss`
- Modify: `packages/appearance/platinum/src/styles/components/_Window.scss`
- Modify: `packages/appearance/platinum/src/styles/platinum.css.test.ts`
- Modify: `packages/appearance/platinum/resources/README.md`
- Modify: `packages/appearance/platinum/EVIDENCE.md`
- Modify: `packages/appearance/platinum/AGENTS.md`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`
- Modify: `docs/reference/04-01-windows.md`
- Modify: `docs/reference/04-components.md`
- Test: `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts`

**Depends on:** 7.1

**Interfaces:**
- Consumes: The attribute of 7.1; `platinum-zoom-glyph($inset)` and `classicy-px-rect`.
- Produces: In `_mixins.scss`: `@function platinum-zoom-glyph-vertical($inset)`, one layer, `classicy-px-rect(platinum-gray("2"), 0, calc(100% - #{$inset}), 100%, $px)` (a line across the whole box), and `@function platinum-zoom-glyph-horizontal($inset)`, `classicy-px-rect(platinum-gray("2"), calc(100% - #{$inset}), 0, $px, 100%)` (a line down the whole box). The inset counts from the far edge: a percentage position is taken of the box less the line, so in a document window's 9-pixel interior (9 - 1) - 5 = 3 pixels lie before the line and 5 after, and in a utility window's 6-pixel one (6 - 1) - 3 = 2 and 3. Platinum draws them on `[data-classicy-zoom-mode="vertical"]` and `[data-classicy-zoom-mode="horizontal"]`, in a document window's box and in a utility window's, with the inset each box's full glyph uses. Figure 2 of the 1996 draft of the Mac OS 8 Human Interface Guidelines, "Horizontal and vertical zoom boxes", is in `resources/screenshots/higos8/`, indexed, and cited by two rows of `EVIDENCE.md`. `ClassicyWindow.stories.tsx` has a story `VerticalZoom` beside `HorizontalZoom`.

- [ ] **Step 1: Extract the figure** — The picture of the two one-direction zoom boxes is Figure 2, "Horizontal and vertical zoom boxes", on page 7 of the 1996 draft, `resources/Apple_HIGOS8_1996_Guidelines.pdf`: one image of 177 by 21 pixels that shows the standard, the vertical and the horizontal zoom box, each plain and pressed. The 1997 edition's Figure 5-8 has its caption and its two labels on page 105 and no picture. Extract page 7's image into a new empty folder outside the repository with `pdfimages -png -f 7 -l 7` and copy it to `resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png`, the folder's name form for a figure of the draft. Add its row to the figures' table in `resources/README.md`, in the form of Figure 5-7's row: where each box lies in the image, that each line has the color of the box's frame (`#2D2D2D` in this image, as the PDF renders it), runs the whole interior and has 3 pixels before it and 5 after, where the standard box's two lines have 5 before them and 3 after, and that the 1997 edition's Figure 5-8 has no picture. Expected: the list names one image of 177 by 21 on page 7. — `pdfimages -list -f 7 -l 7 packages/appearance/platinum/resources/Apple_HIGOS8_1996_Guidelines.pdf`
- [ ] **Step 2: Write the failing tests** — `zoomGlyphs.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does and has a small reader of its own for a rule's glyph layers, one that resolves a position of the form `calc(100% - <inset>)` against the box less the line (the other file's helpers are not exported, and they place only keywords, plain percentages and lengths). `it("draws a vertical zoom as one line across the box")`: the rule for a document window's zoom box under `[data-classicy-zoom-mode="vertical"]` has one glyph layer, at x 0 and y `calc(100% - var(--window-control-box-glyph-inset))`, as wide as the box and one pixel high. `it("draws a horizontal zoom as one line down the box")`: under `"horizontal"`, one layer at x `calc(100% - var(--window-control-box-glyph-inset))` and y 0, one pixel wide and as high as the box. `it("puts the line 3 pixels in, with 5 after it, in a document window's box")`: with the box's interior 9 and the inset 5 the theme derives at a control size of 12, the position resolves to (9 - 1) - 5 = 3: 3 pixels lie before the line and 5 after, as in the figure. `it("puts it 2 pixels in, with 3 after it, in a utility window's box")`: the same rules on a utility window read `--window-utility-control-box-glyph-inset`, and in the 6-pixel interior, with the inset 3, the offset is (6 - 1) - 3 = 2 and the rest 3, as the Mac OS 8.1 capture `platinum-81-about-help-floating-window.png` has its vertical zoom box. `it("keeps the full glyph for a box with no direction")`: the zoom box's rule without the attribute has the two layers it has today. `it("changes the face and not the glyph when pressed")`: under each direction, the `:active` rule changes the face art and has the same glyph layer. `it("does not turn the glyphs on a side bar")`: no rule with `.classicyWindowUtilitySide` sets a zoom glyph.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL: the sheet has no rule for the attribute. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/zoomGlyphs.css.test.ts`
- [ ] **Step 4: Write the two functions and the rules** — In `_mixins.scss`, the two functions after `platinum-zoom-glyph`, with a comment that cites the draft's Figure 2 and says each uses the full glyph's inset, counted from the far edge: no new number. In `platinum.css.test.ts`, `declare only the renamed mixins` pins the ordered list of what `_mixins.scss` declares: add `"function platinum-zoom-glyph-vertical"` and `"function platinum-zoom-glyph-horizontal"` after `"function platinum-zoom-glyph"`. In `_Window.scss`, after the document window's zoom box rule: the two attribute rules, each passing its glyph to `platinum-window-control-box` as the full one is passed; in the utility window's mixin, the same two with the utility inset and the utility face art.
- [ ] **Step 5: Record the evidence and document it** — In `EVIDENCE.md`, two rows under the windows table: "Zoom box, vertical zoom" and "Zoom box, horizontal zoom", Theme `all`, the value "one line across" and "one line down" with the offsets, Status `Documented`, Pinned `scss:_mixins.scss:@function platinum-zoom-glyph-vertical($inset)` and the same for `-horizontal` (a bare file name is not a pin that `evidenceTable.ts` reads), Source the figure's file and, for the vertical row, also the Mac OS 8.1 capture `platinum-81-about-help-floating-window.png`, whose utility window has a vertical zoom box. Raise the status table's `Documented` count by two. In Platinum's `AGENTS.md`, one sentence under the window's controls. In `04-01-windows.md`, the `zoomMode` row of the window's props says that the zoom box carries `data-classicy-zoom-mode` and that a package may draw each direction's box, and `ClassicyWindowTitleBar`'s own props table gains a `zoomMode` row. In `04-components.md`, a `data-classicy-zoom-mode` row after `data-classicy-control`. In `ClassicyWindow.stories.tsx`, which has `HorizontalZoom` only, add a story `VerticalZoom` in its form with `zoomMode="vertical"`; both say in their descriptions what the box shows under Platinum and that the other packages draw one zoom box.
- [ ] **Step 6: Run the tests and the checks** — Expected: PASS; the story type check prints nothing. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`
- [ ] **Step 7: Compare with the figure in a browser** — Open `HorizontalZoom` and `VerticalZoom` under Platinum at 1x in Chromium started with the pixel-parity flags, and crop each zoom box: the line is where the figure has it, 3 pixels in with 5 after it. Write the result in the story's work log; stop only the server this step started. — `nice -n 15 pnpm storybook`
- [ ] **Step 8: Commit** — Message: `feat(platinum): the zoom boxes of a window that zooms one way`. — `git add packages/appearance/platinum/resources/README.md packages/appearance/platinum/src/styles/_mixins.scss packages/appearance/platinum/src/styles/components/_Window.scss packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts packages/appearance/platinum/EVIDENCE.md packages/appearance/platinum/AGENTS.md src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx docs/reference/04-01-windows.md packages/appearance/platinum/resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png packages/appearance/platinum/src/styles/platinum.css.test.ts docs/reference/04-components.md`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/zoomGlyphs.css.test.ts src/PlatinumEvidence.test.ts`

## Phase 8: The converter's five parts

### 8.1: The converter: the side-titled utility window

**Files:**
- Modify: `packages/kaleidoscope-converter/src/parts.ts`
- Modify: `packages/kaleidoscope-converter/src/sample.ts`
- Modify: `packages/kaleidoscope-converter/src/models/frame.ts`
- Modify: `packages/kaleidoscope-converter/src/models/drawFrame.ts`
- Modify: `packages/kaleidoscope-converter/src/check.ts`
- Modify: `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts`
- Modify: `packages/kaleidoscope-converter/src/emit/frameCss.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/scripts/findLeaks.ts`
- Test: `packages/kaleidoscope-converter/src/parts.test.ts`
- Test: `packages/kaleidoscope-converter/src/sample.test.ts`
- Test: `packages/kaleidoscope-converter/src/models/frame.test.ts`
- Test: `packages/kaleidoscope-converter/src/models/drawFrame.test.ts`
- Test: `packages/kaleidoscope-converter/src/check.test.ts`
- Test: `packages/kaleidoscope-converter/src/emit/frameCss.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`

**Depends on:** 4.3

**Interfaces:**
- Consumes: From plan `0026-dxy`: `WindowRow`, `WINDOW_ROWS` and `WindowKind` (4.1, 3.6); `sampleWindow` and `FrameSamples` (3.1); the frame model with `Widget`, `fitFrameState` and `syntheticSamples` (3.2); `drawFrameState` and `checkFrameState` (3.4); `frameRules` (3.6); `convertWindows` (4.3); the test helper `withAddedWindowType` (4.1); the browser check `scripts/checkPixels.ts --scheme <file> --part <name>` (5.1) and the leak finder (5.2); `check:schemes --only <name>`, which puts an example scheme in `.work/schemes/<name>/` (8.1). From this plan: the class `classicyWindowUtilitySide` and its collapsed form (4.1). From Scriptoscope: the window types `side-floating-utility-window` and `collapsed-side-utility`, and the option `sideTitle` of `composeWindowChrome`.
- Produces: `WindowKind` gains `titleSide?: "top" | "left"`, absent meaning `"top"`. The row `window.utility-side` of `WINDOW_ROWS` has `windowType: "side-floating-utility-window"`, `collapsedType: "collapsed-side-utility"` and `kind: { selector: ".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide", titleBar: true, titleSide: "left" }`. The rows of the two top-titled utility windows gain `:not(.classicyWindowUtilitySide)` in their selectors, so their rules do not reach a side-titled window. `Widget` gains `pinnedY: "start" | "end"` and `fromBottom: number`. `FrameSamples` gains `collapses: "height" | "width"`, which is `"width"` for `collapsed-side-utility` alone. For the two side types `sampleWindow` passes `sideTitle: true`, composes the collapsed one with the content width 0 at the height asked for, and takes the pressed strip -14290, else -14298. `checkFrameState` draws a collapsed frame with the same dimension at 0, and `drawFrameState`, given no content width, draws the left and right sides over the full height. `frameRules` writes a left-titled kind with the title bar as a clear column over the left side. `scripts/findLeaks.ts` takes `--scheme <file>`. A scheme that has the type gets the part as `exact` or `approximate`; one that lacks it, the Reference scheme among them, keeps `not-converted` with the reason `the scheme has no art for it`.

- [ ] **Step 1: Read what Scriptoscope draws** — The Reference scheme has neither side type (its eight window types are the document window, the three modal kinds, the two alerts' and the titled utility window's), so nothing here can be read from the fixture. Fetch the example scheme `1138`, which has both, and read on it what `sampleWindow` returns for `side-floating-utility-window` and `collapsed-side-utility` once it passes `sideTitle: true`: the insets (the spike read left 13, top 5, right 5, bottom 5, and collapsed 13, 5, 0, 5), the widgets' rectangles at two heights, and that every side is a plain side with no title group. In Scriptoscope only a side that runs across takes the titled path, so a side-titled window has no title group on any side. Write the numbers in this section's story with the mind-palace work log tool. Expected: the scheme matches its locked SHA-256 and converts. — `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only 1138`
- [ ] **Step 2: Write the failing tests** — No test reads `1138`: an example scheme is never copied into the tests. In `parts.test.ts`, change `lists the nine window rows in the table's order`: only `window.popup` has `kind: null`; and `it("keeps the top-titled utility rules off a side-titled window")`: the selectors of `window.utility-titled` and `window.utility-untitled` hold `:not(.classicyWindowUtilitySide)` (asserted on the rows, since the fixture has no untitled utility window and so no rules for it). In `sample.test.ts`, with Scriptoscope's `composeWindowChrome` observed as that file observes it: `it("samples a side type with its bar down the side")`: for both side types the options hold `sideTitle: true`; the collapsed type is composed with the content width 0 and the height asked for; the pressed strip is the element -14290 when the scheme has it and -14298 when it does not. In `frame.test.ts`, on `syntheticSamples` of a frame with the insets Step 1 read and one widget near the bar's top and one near its bottom (the spec of `syntheticFrame.ts` gains a list of widgets, each placed from the top or from the bottom, and the dimension that collapses): `it("pins a widget to the bottom when it follows the height")`: the first has `pinnedY: "start"`, the second `pinnedY: "end"` and its `fromBottom`; every side has `title: null`. In `drawFrame.test.ts`: `it("draws a frame of no content width as its sides at full height")`: at the content width 0 the drawing is the left inset plus the right inset wide, as high as the content asked for plus the top and bottom insets, and equals the synthetic sample. In `check.test.ts`: `it("checks a frame that collapses in width at the width 0")`: for samples with `collapses: "width"`, `checkFrameState` composes and draws each check size with the width 0 and its height, and is `exact` on the synthetic sample. In `frameCss.test.ts`, on that model: `it("writes a side-titled kind with its bar down the left")`: every selector starts with the scope and the kind's selector; the window has `padding: <top>px <right>px <bottom>px 0`; the title bar has `width` and `min-width` of the left inset, `height: auto`, `min-height: 0`, `padding: 0`, `left: 0`, `top: 0` and top and bottom margins of minus the top and the bottom inset, and no picture; the contents have `margin: 0`, `border: 0` and `height: auto`; a widget pinned to the start has `top` and one pinned to the end has `bottom`, each with `left`, `width` and `height` from its rectangle. `it("draws the collapsed side-titled window from its own type")`: the collapsed rules come from the collapsed type's model and sit under `.collapsed`; the width declared is the left inset plus the right inset, and no collapsed height is declared. In `convert.test.ts`: the test of plan `0026-dxy`'s 4.3 that expects `Classicy has no such window` keeps its half on a source given `popup-window` and loses its half on the side type; and `it("converts the side-titled utility window")`: on `withAddedWindowType(withAddedWindowType(source, "side-floating-utility-window", "dialog"), "collapsed-side-utility", "dialog")`, the report's `window.utility-side` is `exact` or `approximate` and the sheet holds rules under the kind's selector; on the fixture itself it is `not-converted` with the reason `the scheme has no art for it`.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL: the row's `kind` is `null`, `Widget` has no `pinnedY`, and `sampleWindow` passes no `sideTitle`. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/sample.test.ts src/models/frame.test.ts src/models/drawFrame.test.ts src/check.test.ts src/emit/frameCss.test.ts src/convert.test.ts`
- [ ] **Step 4: Sample and model the side types** — In `sample.ts`: for a type whose name is one of the two side types, pass `sideTitle: true`; compose the collapsed one with the content width 0 and the height asked for (under `sideTitle` Scriptoscope zeroes the width, not the height); take the pressed strip from the element -14290, and from -14298 when the scheme has none. In `frame.ts`: a widget whose top changes between two samples of different heights is pinned to the end, with `fromBottom` the distance from its bottom to the frame's bottom; every other widget is `pinnedY: "start"`. The samples say which dimension a collapsed type gives up (`collapses`), and `check.ts` draws with that dimension at 0. `drawFrame.ts` changes only if its new test shows that a frame of no content width is not already drawn as its sides at full height.
- [ ] **Step 5: Convert the kind** — Give the row its kind and add `:not(.classicyWindowUtilitySide)` to the two top-titled utility kinds' selectors. The left side is a plain side: `fitFrameState` gives it as `left`, with `title: null` on the top, so plan `0026-dxy`'s sections 3.2 to 3.5 are used unchanged and no axis is exchanged. In `frameCss.ts`, for `titleSide: "left"`: the frame is drawn on the window's `::before` and `::after` as for any kind whose top has no title; the title bar is a clear column over the left side, with the sizes the test names, each of which replaces a size the core or Platinum sets on the same element; a control box is placed from the top or from the bottom by its `pinnedY`. The core lays the bar out as a column (this plan's 4.1), so the rules place and size the parts and never change `flex-direction`. Collapsed, the rules come from the collapsed type's model. A model that does not fit falls back as section 3.5 of that plan says, and the part is then `approximate`.
- [ ] **Step 6: Clear what Platinum still paints** — `findLeaks.ts` opens the fixture's package only: give it `--scheme <file>`, which converts that scheme for the page as `checkPixels.ts --scheme` does. Run it on `1138` for the part and move every property it lists into the kind's reset, until it lists none that the kind's own rules do not set, as plan `0026-dxy`'s section 5.2 does for its kinds. Expected: an empty list. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --scheme .work/schemes/1138/scheme.rsrc --part window.utility-side`
- [ ] **Step 7: Check it in the browser** — In `scripts/host/main.tsx`, the page of windows gains a utility window with `titleBarSide="left"`, open and collapsed, each with its `data-check`. Expected: 0 different pixels against Scriptoscope's drawing when the part is reported `exact`. One browser at a time. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --scheme .work/schemes/1138/scheme.rsrc --part window.utility-side`
- [ ] **Step 8: Run the package's tests** — Expected: PASS, both vitest projects. — `pnpm --filter @classicy/kaleidoscope-converter run test`
- [ ] **Step 9: Commit** — Message: `feat(kaleidoscope-converter): the side-titled utility window`. — `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/parts.test.ts packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/sample.test.ts packages/kaleidoscope-converter/src/models/frame.ts packages/kaleidoscope-converter/src/models/frame.test.ts packages/kaleidoscope-converter/src/models/drawFrame.ts packages/kaleidoscope-converter/src/models/drawFrame.test.ts packages/kaleidoscope-converter/src/check.ts packages/kaleidoscope-converter/src/check.test.ts packages/kaleidoscope-converter/src/testing/syntheticFrame.ts packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/emit/frameCss.test.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/scripts/findLeaks.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/sample.test.ts src/models/frame.test.ts src/models/drawFrame.test.ts src/check.test.ts src/emit/frameCss.test.ts src/convert.test.ts`

### 8.2: The converter: the pop-up window

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/popupWindow.ts`
- Create: `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts`
- Modify: `packages/kaleidoscope-converter/src/parts.ts`
- Modify: `packages/kaleidoscope-converter/src/sample.ts`
- Modify: `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/scripts/checkPixels.ts`
- Modify: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts.test.ts`
- Test: `packages/kaleidoscope-converter/src/sample.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`
- Test: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Depends on:** 2.7, 3.3, 8.1

**Interfaces:**
- Consumes: From plan `0026-dxy`: the same interfaces as 8.1; `Cell`, `Run`, `Fill` and `classifyCells` (3.1, 3.2); `UNCHECKED_REASON` (4.1). From 8.1: `findLeaks.ts --scheme`. From this plan: `.classicyWindowPopup`, its tab (`.classicyWindowTitle`) and its two grow boxes with `data-classicy-corner` (2.2, 2.4). From Scriptoscope: the window family 63, `popup-window`, and the option `popupFamily` of `composeWindowChrome`. It draws the tab at one width only (a 13-pixel plate 10 pixels in from the content's left edge, whatever the title), it never draws a closed pop-up window, and its `popupRawBlits` is not exported.
- Produces: `Cell` gains `code: number`, copied from the placement. The row `window.popup` has `windowType: "popup-window"`, `collapsedType: null` and `kind: { selector: ".classicyWindow.classicyWindowPopup", titleBar: true }`; no row has `kind: null` any more. For `popup-window`, `sampleWindow` passes `popupFamily: true`. In `popupWindow.ts`: `export interface PopupTab { left: number; height: number; capBefore: Run | null; plate: Fill; capAfter: Run | null }`, the plate filled over the title's width as a `TitleGroup`'s is; `export function popupTabOf(samples: FrameSamples): PopupTab | null`, the tab read from the top side's cells, or `null` when the top has no cell of code 5; and `export function popupRules(model: WindowModel, tabs: { active: PopupTab | null; inactive: PopupTab | null }, source: SchemeSource, scope: string, art: ArtStore): Rules`. On a scheme that has the type, the part `window.popup` is `approximate` when its sides or its bottom do not fit, as for any kind, and otherwise `unchecked` with `UNCHECKED_REASON`, because Scriptoscope draws the tab at one width and never closed; `window.popup.grow-box` is a part of its own, reported by `popupRules`. On a scheme without the type, the Reference scheme among them, both are `not-converted` with the reason `the scheme has no art for it`.

- [ ] **Step 1: Read what Scriptoscope draws** — On `1138` (fetched in 8.1; the fixture has no pop-up window): what `sampleWindow` returns for `popup-window` once it passes `popupFamily: true` (the spike read the insets left 4, top 28, right 4, bottom 4); which cells of the top side make the tab, the plate being the cell of code 5 and the caps the fixed cells directly before and after it; that the cells with the edge `popup` are not the tab but the two corner pictures, drawn where the type's `parts["part-5"].rect` (top left) and `parts["part-6"].rect` (top right) say; and the tab's active and inactive art. A request to collapse a pop-up window keeps it open in Scriptoscope, so there is no closed drawing to sample. Write what was found in this section's story; the tests pin the numbers on synthetic samples. Expected: the scheme converts. — `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only 1138`
- [ ] **Step 2: Write the failing tests** — `popupWindow.test.ts`, on `syntheticSamples` of a frame whose top side has a fixed cell, a cell of code 5 and a fixed cell, then a fill, as Step 1 found them (a cell of the synthetic spec gains an optional `code`), and, for the corner pictures, on a source given the type by `withAddedWindowType(source, "popup-window", "dialog", ...)` with the two part rectangles set. `it("finds the tab on the top edge")`: `popupTabOf` gives the left, the height, the two caps and the plate; with no cell of code 5 it gives `null`. `it("draws the tab as wide as its title")`: the rules give `.classicyWindowTitleText` under the kind the two caps as side padding and the plate as a fill over its content box, and `.classicyWindowTitle` the tab's height and a left margin equal to the tab's left; no rule gives the tab a width. `it("draws the top edge once")`: the top's fill after the tab is on the title bar's `::after` with `flex: 1 1 0`, and the frame's own rules draw no top side. `it("draws an inactive tab from its own art")`: under `:not(.active)` the tab's layers are the inactive tab's. `it("draws the scheme's two corner pictures on the two grow boxes")`: the rule for `.classicyWindowResizer[data-classicy-corner="top-left"]` has the picture cut at `part-5`'s rectangle, its `width` and `height`, `top: <top inset>px` and `left: <left inset>px`, and `content: none` on its `::before`; `"top-right"` has `part-6`'s with `right: <right inset>px`. `it("draws a closed pop-up window as its tab")`: under `.collapsed` the window's `height` and `--window-collapsed-height` are the top inset, `padding-bottom` is 0, its `::before` and `::after` have `content: none`, and the title bar's `::after` draws nothing. `it("keeps Platinum's tab when the scheme's cannot be read")`: with `tabs` both `null`, no rule names the tab, and the part is `approximate` with a reason that says so. In `parts.test.ts`: no row has `kind: null`. In `sample.test.ts`: `it("samples a pop-up window as its family")`: the options hold `popupFamily: true`. In `convert.test.ts`: remove the test that expected `Classicy has no such window` (no row can give that reason now); `it("converts the pop-up window")`: on `withAddedWindowType(source, "popup-window", "dialog")`, whose top has no cell of code 5, `window.popup` is `approximate` with the reason that the tab could not be read, and its frame's rules are in the sheet; on the fixture it is `not-converted` with the reason `the scheme has no art for it`. In `fixtureReport.test.ts`, the exact `not-converted` list gains `window.popup.grow-box`.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, `popupWindow.ts` does not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/parts.test.ts src/sample.test.ts src/convert.test.ts test/fixtureReport.test.ts`
- [ ] **Step 4: Sample the tab and convert the kind** — In `sample.ts`: `Cell` keeps the placement's code; `popup-window` is composed with `popupFamily: true`. Give the row its kind, remove `| null` from `WindowRow.kind` and the branch of `convertWindows` that reported `Classicy has no such window`. For this row `convertWindows` also calls `sampleWindow` for `active` and `inactive` and gives each to `popupTabOf`, since `fitWindow` returns a model and not its samples. `popupRules` passes `frameRules` a model whose top side is empty, and draws the top itself: the tab on the title area, and the top's fill and trailing run on the title bar's `::after`, from the tab's end to the right edge. It cuts the two corner pictures from the state's template at the type's own rectangles, writes both grow boxes, and reports `window.popup.grow-box` as `exact`, the pictures being copied whole. A scheme whose tab cannot be read keeps Platinum's inherited tab, and `window.popup` is then `approximate` with that reason.
- [ ] **Step 5: Clear what Platinum still paints** — Run the leak finder on `1138` for the part and move what it lists into the kind's reset, as in 8.1. Expected: an empty list. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --scheme .work/schemes/1138/scheme.rsrc --part window.popup`
- [ ] **Step 6: Check it in the browser** — The host page gains an open pop-up window and a closed one. In `checkPixels.ts`, for this part: compare the frame with Scriptoscope's drawing with the tab's rectangle masked in both, and the tab with the model's own drawing at the page's title width. Expected: 0 different pixels in both. The closed form is looked at by eye beside the open one, and what was seen goes in the story's work log. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --scheme .work/schemes/1138/scheme.rsrc --part window.popup --keep`
- [ ] **Step 7: Run the package's tests** — Expected: PASS, both vitest projects. — `pnpm --filter @classicy/kaleidoscope-converter run test`
- [ ] **Step 8: Commit** — Message: `feat(kaleidoscope-converter): the pop-up window`. — `git add packages/kaleidoscope-converter/src/parts/popupWindow.ts packages/kaleidoscope-converter/src/parts/popupWindow.test.ts packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/parts.test.ts packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/sample.test.ts packages/kaleidoscope-converter/src/testing/syntheticFrame.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/scripts/checkPixels.ts packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/parts.test.ts src/sample.test.ts src/convert.test.ts test/fixtureReport.test.ts`

### 8.3: The converter: small bars and a pair of arrows at each end

**Files:**
- Modify: `packages/kaleidoscope-converter/src/parts.ts`
- Modify: `packages/kaleidoscope-converter/src/convert.ts`
- Modify: `packages/kaleidoscope-converter/src/models/strip.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/scrollBars.ts`
- Modify: `packages/kaleidoscope-converter/src/emit/packageFiles.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Modify: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Modify: `packages/kaleidoscope-converter/test/registration/registers.test.ts`
- Test: `packages/kaleidoscope-converter/src/models/strip.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/scrollBars.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`
- Test: `packages/kaleidoscope-converter/src/emit/packageFiles.test.ts`
- Test: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`
- Test: `packages/kaleidoscope-converter/test/registration/registers.test.ts`

**Depends on:** 5.2, 6.2, 6.3

**Interfaces:**
- Consumes: From plan `0026-dxy`: `SCROLL_BAR_ROWS`, `convertScrollBars`, `stripFromArt` and `KEEP_BOX` (6.1, 6.4), whose rows list the small forms, the double-headed forms and the ghost forms as unused; `Converted`, `convertSource` and `UNCHECKED_REASON` (4.1, 4.3); `PackageInput` and the registration that `packageFiles.ts` writes (4.2); the registration test (4.5). From this plan: the classes `classicyScrollAreaSmall` and `classicyWindowSmallScrollBars` (5.1), the twins and `classicyDesktopDoubleArrows` (6.2), and the layout keys `scrollBar.small` and `scrollBar.arrows` (1.1). Scriptoscope's `composeScrollbar` draws a 16-pixel bar with one arrow at each end only, so neither new part has a reference drawing.
- Produces: In `src/parts.ts`: `export interface LayoutOverrides { scrollBar?: { small?: boolean; arrows?: readonly ("single" | "together" | "double")[] } }`, and `Converted` gains `layout?: LayoutOverrides`. `convertSource` merges the parts' layouts, group by group, into a new `PackageInput.layout`, and `packageFiles.ts` registers `scrollBar: { ...<Platinum's>, ...<the overrides> }`. `stripFromArt` takes a count of squares per end, 1 by default and 2 for a double-headed strip. A scheme with the small forms has `small: true`, the part `scroll-bar.small`, its rules under `${scope} .classicyScrollAreaSmall`, and `--window-scrollbar-size` and `--window-scrollbar-arrow-size` set to the small art's thickness on `.classicyWindowSmallScrollBars` and `.classicyScrollAreaSmall`; its normal bars' selectors are guarded by `:not(.classicyScrollAreaSmall *)` in place of `:not(.classicyWindowUtility *)`. A scheme without them has `small: false` and keeps the guard it had. `arrows` is `["single", "double"]`. Under `.classicyDesktopDoubleArrows` the twins are drawn by the part `scroll-bar.double`: from the double-headed forms when the scheme has them, else with the single arrows' pictures; where bars stay Platinum's, the twins have `display: none`. Both new parts are `unchecked` with `UNCHECKED_REASON`. A scheme whose normal bars are `not-converted` gives no `layout`.

- [ ] **Step 1: Write the failing tests** — The ids, from Scriptoscope's scroll bar notes and the fixture's resource map. Small strips: horizontal -8270 to -8267, vertical -8262 to -8259 (in the order inactive, nothing to scroll, normal, pressed). Small thumbs: vertical -8252 and -8251, horizontal -8250 and -8249 (normal, pressed). Small double-headed strips: horizontal -8265 to -8263, vertical -8257 to -8255. The normal double-headed strips are the ids plan `0026-dxy`'s rows list as unused. The fixture has all of these, the small ones 11 pixels thick, and no inactive double-headed strip (-8284, -8276, -8266, -8258): that state takes the single inactive strip. The ghosts -8272, -8271, -8254 and -8253 stay unused. In `strip.test.ts`: `it("cuts two squares at each end of a double-headed strip")`: with a count of 2, a strip of 65 by 16 gives two ends of 32 by 16, each two squares, and a track 1 wide; with the default, 33 by 16 gives two 16 by 16 ends as before. In `scrollBars.test.ts`, on the fixture and on a source without the small forms (`withoutElements`), replacing plan `0026-dxy`'s `lists the double-headed, the small and the ghost forms as unused` and `leaves a utility window's bars alone`. `it("draws the small bars under the small class")`: every selector of `scroll-bar.small` holds `.classicyScrollAreaSmall`, the bar's thickness is 11 and the thumb's fixed length is the small thumb's. `it("sets the small thickness where the core reads it")`: a rule on `${scope} .classicyWindowSmallScrollBars` and `${scope} .classicyScrollAreaSmall` declares `--window-scrollbar-size: 11px` and `--window-scrollbar-arrow-size: 11px`. `it("resets what Platinum paints on a small bar")`: `scroll-bar.small` has its own reset, `KEEP_BOX` on the track, the thumb and the arrows, and Platinum's thumb grip cleared. `it("keeps the normal bars off a small scroll area")`: every selector of the two normal parts holds `:not(.classicyScrollAreaSmall *)` and none holds `.classicyWindowUtility`. `it("leaves a utility window's bars alone without small art")`: on the source without the forms, `layout.scrollBar.small` is `false`, the guard is `:not(.classicyWindowUtility *)`, `scroll-bar.small` is `not-converted` with the reason `the scheme has no art for it`, and under `.classicyDesktopDoubleArrows .classicyWindowUtility` both twins have `display: none`. `it("offers one arrow or a pair at each end")`: `layout.scrollBar.arrows` equals `["single", "double"]` on both sources. `it("draws the pair from the double-headed forms")`: under `.classicyDesktopDoubleArrows`, the four arrows of a bar take the double-headed strip's four squares, each with its pressed form, and under `.classicyDesktopDoubleArrows .classicyScrollAreaSmall` the small double-headed strip's. `it("draws the single arrows twice without them")`: on a source without the double-headed forms, `scroll-arrow-start-twin` has the start arrow's picture and `scroll-arrow-end-twin` the end arrow's. `it("lists only the ghost forms as unused")`. `it("gives no layout when the bars are not converted")`: on a source without the normal strips, the result has no `layout`. `it("reports both new parts as unchecked")`. In `convert.test.ts`: `it("carries the parts' layout to the package")`: the fixture's `PackageInput.layout` is `{ scrollBar: { small: true, arrows: ["single", "double"] } }`. In `packageFiles.test.ts`: `it("registers the scheme's scroll bar layout over Platinum's")`: the written registration's `layout.scrollBar` has the converted `small` and `arrows` and keeps Platinum's other keys; with no `layout` it is Platinum's own. In `test/registration/registers.test.ts`, `keeps Platinum's layout and adds the resize key` excepts the two keys a scheme sets: `scrollBar.small`, which is `true` as Platinum's is, and `scrollBar.arrows`, which is `["single", "double"]` where Platinum's is `["together", "single"]`. In `fixtureReport.test.ts`, the exact `unchecked` list gains `scroll-bar.small` and `scroll-bar.double`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the small and the double-headed forms are reported unused and the result has no `layout`. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/strip.test.ts src/parts/scrollBars.test.ts src/convert.test.ts src/emit/packageFiles.test.ts test/fixtureReport.test.ts`
- [ ] **Step 3: Convert the small bars and the pair** — In `strip.ts`, the count of squares per end. In `scrollBars.ts`: move the small ids from the `unused` map of `scroll-bar.small` to its `forms`, and the double-headed ids to the `forms` of a new row `scroll-bar.double`, the small double-headed among them; build the small strips with the helpers the normal ones use; choose the guard by whether the scheme has the small forms; write the twins' rules under `.classicyDesktopDoubleArrows`, with `order: 12` and `order: 28` left to the core, and hide the twins where the bars stay Platinum's, which draws none. In `parts.ts`, `convert.ts` and `packageFiles.ts`, the layout as Produces has it. A size is declared only where the normal bar's rules declare one (plan `0026-dxy`'s sizes rule).
- [ ] **Step 4: Check it in the browser** — The host's controls page gains a utility window whose content overflows, and a switch that dispatches `ClassicyDesktopSetScrollArrows` with `"double"`; each new state has its `data-check`. Run the leak finder for the two parts and move what it lists into their resets. Expected: 0 pixels different between the page and each model's own drawing, which is all the check has for an `unchecked` part; keep the shots (`--keep`) for the owner, since no reference vouches for how these parts look. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part scroll-bar.small --part scroll-bar.double --keep`
- [ ] **Step 5: Run the package's tests** — Expected: PASS, both vitest projects: the registration project converts the fixture anew and reads the layout it registers. — `pnpm --filter @classicy/kaleidoscope-converter run test`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope-converter): small scroll bars and a pair of arrows at each end`. — `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/src/models/strip.ts packages/kaleidoscope-converter/src/models/strip.test.ts packages/kaleidoscope-converter/src/parts/scrollBars.ts packages/kaleidoscope-converter/src/parts/scrollBars.test.ts packages/kaleidoscope-converter/src/emit/packageFiles.ts packages/kaleidoscope-converter/src/emit/packageFiles.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts packages/kaleidoscope-converter/test/registration/registers.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter run test`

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
- Consumes: From plan `0026-dxy`: `ElementRow`, `formsOf`, `ConvertPart` and `PARTS` (4.1); `crop` (2.3); `spriteDeclarations` and `rule` of `src/emit/controlCss.ts` (6.1). From this plan: `data-classicy-zoom-mode` on `[data-classicy-control="zoom"]` (7.1); the side-titled kind (8.1).
- Produces: `export const ZOOM_BOX_ROWS: readonly ElementRow[]`, one row `window.zoom-alternate` with the forms `document: -14329`, `utility: -14297` and `side: -14289`, and `export const convertZoomBoxes: ConvertPart`, added to `PARTS` after the windows. Each picture is four cells of the widget's size: the left column is the box of a vertical zoom and the right the box of a horizontal one, with the pressed form under each. The box at rest is drawn only in an active window, as Kaleidoscope draws it. A side-titled window takes -14289, else -14297. A scheme with the picture has the part `exact`; one without it gives no rule and `not-converted` with the reason `the scheme has no art for it`, and a zoom box with a direction then keeps the scheme's plain zoom box, or Platinum's two glyphs under a scheme with Kaleidoscope's built-in frame, which gets no window rules.

- [ ] **Step 1: Write the failing tests** — `zoomBoxes.test.ts`, on the fixture, which has none of the three pictures, and on a source given a 2 by 2 picture of four cells of the fixture's widget size under the id -14329, each cell one flat color, as plan `0026-dxy`'s section 6.3 gives a source its alternate check box forms. `it("draws the left column for a vertical zoom and the right for a horizontal one")`: under the document kinds with `.active`, `[data-classicy-control="zoom"][data-classicy-zoom-mode="vertical"] .classicyWindowZoomBox` has the top left cell, and the `:active` rule of that `[data-classicy-control]` wrapper the bottom left; `"horizontal"` has the top right and the bottom right. `it("draws it only in an active window")`: no rule at rest lacks `.active`. `it("draws a utility window's from its own picture")`: with -14297 given, the same under the top-titled utility kinds; with -14289, under `.classicyWindowUtilitySide`. `it("falls back to the utility picture on a side-titled window")`: with -14297 and no -14289, the side-titled kind takes -14297's cells. `it("leaves a box with a direction to the plain zoom box without the picture")`: on the fixture no rule names `data-classicy-zoom-mode` and `window.zoom-alternate` is `not-converted` with the reason `the scheme has no art for it`. `it("is exact when the scheme has the picture")`: a sprite needs no check. In `fixtureReport.test.ts`, the exact `not-converted` list gains `window.zoom-alternate`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `zoomBoxes.ts` does not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/zoomBoxes.test.ts`
- [ ] **Step 3: Convert the cells** — Write the rows and the converter: cut the four cells with `crop` and write each with `spriteDeclarations` and `rule`. The plain zoom box's pressed art is on the `:active` rule of the `[data-classicy-control]` wrapper, so the pressed cell replaces it there, with a selector at least as specific. The column order follows Figure 2 of the 1996 draft of the guidelines (the vertical zoom box is the one with the line across) and the picture in `1138`, whose left cells have the line across. Scriptoscope's own decode of Kaleidoscope's window code reads the columns the other way; say so in a comment, since a later reader will meet that decode.
- [ ] **Step 4: Show it on the host page and check it** — The host's page of windows takes `&zoom=vertical|horizontal`, which sets `zoomMode` on its document and utility windows. Run the check on `1138`, which has the three pictures. Expected: each box shows its cell whole, 0 pixels different from the model's own drawing. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --scheme .work/schemes/1138/scheme.rsrc --part window.zoom-alternate --keep`
- [ ] **Step 5: Run the package's tests** — Expected: PASS, both vitest projects. — `pnpm --filter @classicy/kaleidoscope-converter run test`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope-converter): the alternate zoom box`. — `git add packages/kaleidoscope-converter/src/parts/zoomBoxes.ts packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/zoomBoxes.test.ts test/fixtureReport.test.ts`

### 8.5: The converter: the example schemes and the documents

**Files:**
- Modify: `packages/kaleidoscope-converter/README.md`
- Modify: `packages/kaleidoscope-converter/AGENTS.md`
- Modify: `docs/APPEARANCE-PACKAGES.md`

**Depends on:** 8.2, 8.3, 8.4

**Interfaces:**
- Consumes: The four conversions of 8.1 to 8.4; plan `0026-dxy`'s `check:schemes` (8.1), `scripts/convert.ts <file> --report` (4.4) and its documents (8.4).
- Produces: The statuses of the six new parts on each of the 18 example schemes, kept for the pull request. The converter's README and guide list the five core parts as converted, with what each needs from the scheme and what a scheme without it gets.

- [ ] **Step 1: Convert the 18 example schemes** — Expected: each scheme matches its locked SHA-256 and converts without a throw. `check:schemes` prints only the count of parts per status, so read each scheme's statuses of `window.utility-side`, `window.popup`, `window.popup.grow-box`, `scroll-bar.small`, `scroll-bar.double` and `window.zoom-alternate` with `node scripts/convert.ts .work/schemes/<name>/<file> --report`, and keep the table for the pull request. Look at `1138`'s kept shots of 8.4: the box of a window with `zoomMode="vertical"` shows the line across. That checks the picture's column order, not what Kaleidoscope itself drew. If it shows the line down, exchange the columns in `zoomBoxes.ts` and its test, tell the owner, and commit that change apart, as a fix of 8.4. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts`
- [ ] **Step 2: Write the documents** — In the package's README: change the passage on what is not converted, which no longer names the two windows, the small bars, the double-headed arrows or the alternate zoom box, and add after it a list of the five parts, each with what it needs from the scheme and one sentence on what a scheme without the art gets (Platinum's part, or the scheme's plain part); say that the pop-up window, the small bars and the pair of arrows are unchecked, and why. In its `AGENTS.md`: the row and file of each part, that a converted package offers the arrow layouts `single` and `double`, and that the new window types are tested on synthetic samples and checked on `1138`, since the Reference scheme has neither. In `docs/APPEARANCE-PACKAGES.md`, where it describes converted packages, one sentence on the five parts.
- [ ] **Step 3: Run the checks** — Expected: PASS. Biome reads the package's code; it does not read Markdown. — `pnpm --filter @classicy/kaleidoscope-converter run test && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check packages/kaleidoscope-converter`
- [ ] **Step 4: Commit** — Message: `docs(kaleidoscope-converter): the five parts it now converts`. — `git add packages/kaleidoscope-converter/README.md packages/kaleidoscope-converter/AGENTS.md docs/APPEARANCE-PACKAGES.md`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter run test && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Phase 9: Release notes, verification and delivery

### 9.1: The release notes and the upgrade guide

**Files:**
- Modify: `docs/RELEASE-NOTES-4.8.md`
- Modify: `docs/UPGRADING.md`
- Modify: `docs/README.md`
- Modify: `docs/AGENT-REFERENCE.md`

**Depends on:** 2.7, 3.2, 3.3, 4.4, 5.3, 6.4, 7.2

**Interfaces:**
- Consumes: Every part of phases 1 to 7.
- Produces: The release notes of the minor release this lands in name each addition and the one thing a host can see change without asking for it. `docs/AGENT-REFERENCE.md`'s Named parts has a row for each part of the reference this plan named for the first time.

- [ ] **Step 1: Write the release notes** — In `docs/RELEASE-NOTES-4.8.md` (plan `0026-dxy`'s section 8.4 creates it; if this plan lands first, create it in the form of `docs/RELEASE-NOTES-4.0.md`, link it from `docs/UPGRADING.md` by its GitHub URL, as the rows for 3.x are linked, with a row in that file's table of every release with notes, and add it to the list of release notes in `docs/README.md`; a relative link to a file the package does not ship fails `ClassicyPackageExports.test.ts`): a part "Windows and scroll bars" with one paragraph each for the pop-up window and the Finder's two commands, the side-titled utility window, small scroll bars, the three arrow layouts and the zoom box's direction; the four layout keys, each with what a package that does not set it draws; and "What changes without asking": `windowType`'s type has a third value, which a host that switches over it exhaustively sees at compile time; under Platinum a utility window's scroll bars are 11 pixels thick where they were 7; the Themes tab has a scroll arrow menu under Platinum and no Smart Scrolling check box under any package; `smartScrolling` and its action still work; a saved state loads unchanged.
- [ ] **Step 2: Add the named parts** — Run the documentation guard: where it says that a citation names a part with no row in `docs/AGENT-REFERENCE.md`'s Named parts, add the row. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 3: Run the checks** — Expected: PASS. Biome is not run here: it does not read Markdown. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyPackageExports.test.ts`
- [ ] **Step 4: Commit** — Message: `docs: release notes for pop-up windows, side title bars, small scroll bars, arrow layouts and zoom directions`. — `git add docs/RELEASE-NOTES-4.8.md docs/UPGRADING.md docs/AGENT-REFERENCE.md docs/README.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 9.2: Verification and delivery

**Depends on:** 9.1

**Interfaces:**
- Consumes: The whole branch.
- Produces: The five CI checks pass; the three shipped packages' own tests pass; System 7's and Windows 98's sources are unchanged; each part was looked at under Platinum beside its reference; the pull request's description is drafted.

- [ ] **Step 1: Run CI's five checks** — Expected: each exits 0. — `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`
- [ ] **Step 2: Run the packages' own tests and builds** — Expected: PASS, and each package's `verify:dist` passes. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && pnpm --filter @classicy/appearance-platinum build && pnpm --filter @classicy/appearance-system7 build && pnpm --filter @classicy/appearance-windows98 build`
- [ ] **Step 3: Confirm the other two packages are unchanged** — Expected: no output. The three dots compare with the branch point: every release on `main` changes both packages' manifests, which a plain comparison with `origin/main` would show. The one file under a package of theirs that this plan changes is the shared capture script, `packages/appearance/system7/bin/capture-references.mjs`, which holds Mac OS 8.5's scenes too. — `git diff --stat origin/main...HEAD -- packages/appearance/system7/src packages/appearance/windows98/src packages/appearance/system7/package.json packages/appearance/windows98/package.json`
- [ ] **Step 4: Look at each part under Platinum** — With the example app running, one browser, under Platinum: a Finder folder made a pop-up window from the View menu, closed by a click on the desktop, opened by its tab, slid along the edge, dragged off and dropped back; the Application Switcher's palette in its horizontal form, collapsed and expanded; HyperCard's Tools palette with content that overflows (11-pixel bars); the Themes tab's scroll arrow menu, both layouts; a window with `zoomMode="vertical"` from Storybook. Then switch to System 7 and to Windows 98: the folder is a document window, the View menu has no new item, the Themes tab has no arrow menu, and nothing else differs from `main`. Write what was seen, with a screenshot of each under `.playwright-mcp/`, in this section's story. Stop only the server this step started. — `nice -n 15 pnpm preview`
- [ ] **Step 5: Run the parity checks that exist for the parts touched** — Follow `bin/parity/README.md`, which needs a served static Storybook and a set to compare with. Build and serve Storybook at the branch point and shoot the window and scroll area stories under Platinum into a "before" folder: `pnpm parity:shoot --base-url http://127.0.0.1:<port> --filter '<the window and scroll area story ids>' --out .playwright-mcp/parity/core-parts/before`. Do the same on the branch into `.playwright-mcp/parity/core-parts/after`, then compare the two with the same filter. Expected: only utility windows' scroll bars and grow boxes differ, and the stories this plan added are reported as missing from the "before" set. Stop only the servers this step started. — `nice -n 15 pnpm parity:compare .playwright-mcp/parity/core-parts/before .playwright-mcp/parity/core-parts/after`
- [ ] **Step 6: Draft the pull request** — Write the description to a file outside the repository: what each phase added, the assumptions listed in this plan's Residual risk with what the build found for each (the tab's place, the tear-off distance, the menu's wording, the small grip, the cell order of the alternate zoom box), every place where a test was corrected to a measured value, and the captures added. Pushing follows the constraint on it: the owner's answer of 2026-12-29 allows a draft pull request, confirmed once before the first push. Never merge and never force a push.

**Validation:** `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm test`

## Acceptance Criteria

- [ ] CI's five checks pass on the branch: `pnpm lint`, `pnpm exec tsc --noEmit -p .`, `pnpm storybook:typecheck`, `pnpm test`, and `pnpm build:source && pnpm --filter classicy-example build`.
- [ ] The three shipped layouts parse to themselves. Platinum's layout holds `window.popup: true`, `window.sideTitleBar: true`, `scrollBar.small: true` and `scrollBar.arrows: ["together", "single"]`; System 7's and Windows 98's hold none of the four.
- [ ] `git diff --stat origin/main...HEAD -- packages/appearance/system7/src packages/appearance/windows98/src` prints nothing, and both packages' own tests pass unchanged.
- [ ] Under Platinum a Finder folder becomes a pop-up window from the View menu and from a drop at the desktop's bottom edge, closes to its tab when it leaves the front, opens at a click on its tab, slides along the edge, resizes from its two top corners, and comes off the edge when its tab is dragged up.
- [ ] Under a package without `window.popup` the same folder is a document window and the View menu has no new item; under the Windows commands it has none either.
- [ ] A utility window with `titleBarSide="left"` has its bar down the left under Platinum and on top under the other two packages; collapsed, it keeps its height and gives up its width. The Application Switcher's horizontal palette draws as it did before, pixel for pixel, through the general rules.
- [ ] Under Platinum a utility window's scroll bars are 11 pixels thick, a window or a scroll area that asks for small bars gets them, and a utility window that asks for normal bars keeps them. Under the other two packages no scroll bar changes.
- [ ] `scrollArrows` and `smartScrolling` stay in step through both actions; a saved state without `scrollArrows` loads unchanged; under a layout that lists `double` a bar has four arrows and each twin scrolls, presses and dims with its arrow.
- [ ] The Themes tab shows the scroll arrow menu under Platinum, with its two layouts, and no control for it under System 7 and Windows 98.
- [ ] A window with `zoomMode` `horizontal` or `vertical` carries the attribute on its zoom box, except under a package whose zoom maximizes; Platinum draws the two glyphs of Figure 2 of the guidelines' 1996 draft.
- [ ] Every class, part and attribute this plan adds is in the vocabulary's input, `ClassicyVocabulary.json`, and `node bin/generate-vocabulary.ts --check` exits 0 with the two generated files unchanged.
- [ ] `EVIDENCE.md` has a row for each value read from a capture or a figure, `PlatinumEvidence.test.ts` passes, and the capture index lists the five new captures and the draft's Figure 2.
- [ ] The reference, the architecture notes, Platinum's guide, the release notes and Storybook describe each part, and the documentation guard passes.
- [ ] After phase 8 the converter converts the two windows, the small bars, the pair of arrows and the alternate zoom box for a scheme that has their art. On the Reference scheme, which has neither window type and no alternate zoom picture, `window.utility-side`, `window.popup`, `window.popup.grow-box` and `window.zoom-alternate` are `not-converted` and `scroll-bar.small` and `scroll-bar.double` are `unchecked`, as its pinned report says. The example scheme `1138` shows the two windows and the zoom boxes in the browser check, and the 18 example schemes convert without a throw.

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
| Testing: the converter's parts on synthetic samples and the fixture, and in a browser on the example scheme `1138` | 8.1 to 8.4 |

**Placeholder scan:** Every step was read for "TBD", "TODO", "as appropriate", "handle edge cases", "similar to" and for a step with no checkable result: none found. Three kinds of step tell the implementer to read a fact before writing a rule, and each says where the fact is and what to do with each outcome: the Mac OS 8.5 captures (1.2, whose four answers 3.2 and 3.3 use, each with this plan's default); what Scriptoscope draws for the two window types on the example scheme `1138` (8.1 and 8.2, Step 1); and where the documents name an existing action or prop (3.2, 6.4), found by search. A handful of steps say "the tests that read the horizontal palette's bar" where one test is named and its neighbors are found by the class they read. On 2026-12-29 five readers compared the plan with the code, one group of phases each; their 129 findings are applied in the sections.
**Residual risk:** Twelve risks remain, most of them assumptions of the design that the build can settle.

- **The pop-up window's look waits for captures.** Platinum's tab, frame and corner handles (3.3) are measured from Mac OS 8.5 captures that section 1.2 takes through an emulator on the web. If the site cannot be reached, 3.3 waits and everything else goes on: the core's pop-up window works with a package's own look or with none.
- **Three behaviors are assumptions.** Where the tab sits on its window and what sets its width; the 32 pixels at which a dragged tab comes off the edge; whether a window docked by a drop is open or closed (this plan closes it). Section 1.2's captures answer the first and the third, and the sections that use them say what to change. The 32 pixels have no source.
- **The menu's wording.** "View as Window" and "View as Pop-up Window" follow the casing of "View as Icons"; the capture of Mac OS 8.5's View menu (1.2) settles it, and 3.2 says to follow the capture.
- **A freed window whose app ignores `onPopupChange`.** It stays on the bottom edge at the pointer's left, where the design said it goes back. Architecture says why.
- **Small bars have no picture.** The 11 pixels come from Apple's sample code and Kaleidoscope's reference; the small thumb's grip, 5 by 6, is a proportion. No shipped Mac OS 8.5 software with small bars was found, so `EVIDENCE.md` gets no row.
- **A utility window's bars change under Platinum.** They grow from 7 pixels to 11, and the grow box with them. A host whose palette was laid out around 7-pixel bars sees it; the release notes say so.
- **Platinum offers two layouts.** Mac OS 8.5's panel offered two, so Platinum lists `together` and `single`. Offering the third takes the word in its layout and rules in its sheet for the two extra arrows (their glyphs, dividers and pressed forms, and the order of its start arrow, which its sheet sets itself); the core renders the twins already.
- **The zoom glyphs rest on a figure, not a Mac OS 8.5 capture.** The owner's ruling asked for a capture; no Mac OS 8.5 capture of a window that zooms one way was found. Figure 2 of the guidelines' 1996 draft stands in for it (the 1997 edition's Figure 5-8 has no picture in the repository's copy), and the Mac OS 8.1 capture `platinum-81-about-help-floating-window.png` shows a utility window's vertical zoom box with the line 2 pixels in and 3 after, which is what 7.2 draws.
- **Three of the converter's parts have no reference drawing.** Scriptoscope draws a pop-up window's tab at one width and never closed, and its scroll bar draws neither the small nor the double-headed forms: `window.popup`, `scroll-bar.small` and `scroll-bar.double` are converted and reported `unchecked`, and their kept shots go to the owner.
- **The two new window types are not in the committed test scheme.** The Reference scheme has neither, and no alternate zoom picture, so those conversions are tested on synthetic samples and seen only on the fetched scheme `1138`. A test source made from the fixture's dialog art has never been sampled under `sideTitle` or `popupFamily`: if Scriptoscope refuses it, the change function of `withAddedWindowType` takes the fields that Step 1 of 8.1 and 8.2 reads from `1138`. Scriptoscope's own decode reads the alternate zoom box's columns the other way from this plan, which follows the draft's Figure 2 and the picture in `1138`.
- **The plan was checked against the code, not run.** Five readers compared every section with the repository on 2026-12-29 and their findings are applied; nothing was built. The sizes of a side-titled kind's rules (8.1) and of Platinum's pop-up window (3.3) are worked out on paper, and a harness no reader opened can still be off. A step that does not fit the code is corrected in the section's story, by the constraint on exact values.
- **Kaleidoscope's legal note.** Its two scheme documents say the `wnd#` and `cinf` structures may not be interpreted by other software without written consent. The converter reads schemes through Scriptoscope; whether the note matters for it is the owner's call, and this plan does not decide it.

## Next Steps

1. To start: read design `0027-oi2`, then Constraints and Architecture, then section 1.1. Run in the plan's order on one branch, or run the five tracks Architecture names side by side after 1.1, each on a branch of its own cut from `feat/core-parts`, and merge them one at a time.
2. No section waits for the owner. The owner ruled on the six open questions of the design on 2026-12-29; the assumptions that remain are in Residual risk, each with the section that settles it.
3. Phase 8 waits for plan `0026-dxy`: build it on a branch that holds that plan's converter, after its sections 2.3, 3.1 to 3.6, 4.1 to 4.5, 5.1 to 5.3, 6.1, 6.3, 6.4, 7.3, 8.1 and 8.4 are complete.
4. Each section has a story, created on 2026-12-29: `0310-ihs` (section 1.1) to `0341-54q` (section 9.2), in the plan's order. A story is titled "Core parts N.M: ...", tagged `kaleidoscope` and `core-parts`, linked to its section and depending on the stories of the sections its section depends on. Move a story and its section together as work goes on. A section added later gets a story the same way.
5. Owner: release this as a minor version; rename `docs/RELEASE-NOTES-4.8.md` if the minor released is another.
6. Owner: confirm once, before the first push, that the build may push `feat/core-parts` and open a draft pull request (the answer of 2026-12-29 was given for a build by the planning session).
7. Owner: decide whether Platinum should offer the third arrow layout (the word in its layout and the sheet rules for the two extra arrows), and whether Kaleidoscope's legal note matters for the converter.
8. After the merge: System 7's and Windows 98's own look for a part, should the owner want one, is a design of its own; this plan leaves both packages as they are.
9. Out of scope here and left for later designs: opening a closed pop-up window under a dragged icon, lining tabs up, the two pop-up window sounds, small forms of other controls, and a title bar on the right or the bottom.
