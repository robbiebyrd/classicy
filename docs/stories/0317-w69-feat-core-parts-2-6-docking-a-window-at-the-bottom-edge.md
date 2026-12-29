---
id: 0317-w69
title: 'Core parts 2.6: Docking a window at the bottom edge'
purpose: A document window let go at the desktop's bottom edge docks as a pop-up window, closed to its tab, and the drag's outline shows the tab there.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:40.220Z"
updated: "2026-12-29T17:02:08.866Z"
started: "2026-12-29T16:10:35.117Z"
completed: "2026-12-29T17:02:08.866Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 51
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
  stories:
    - ["0316-3pa", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.6"]]
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
  "5":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 2.6: Docking a window at the bottom edge

## Problem Statement

Mac OS 8.5 docks a window let go with the pointer within 20 pixels of the screen's bottom, measured (the owner's ruling of 2026-12-29: as 8.5). For a window whose app passes `onPopupChange`, under a package that draws pop-up windows, that release has to dock the window, and the outline has to be a pop-up window's while the pointer is there.

This story is section 2.6 of implementation plan `0028-rsw` ("Docking a window at the bottom edge"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The only way to make a pop-up window would be an app's own command, where Mac OS 8 also docks a window dragged to the bottom of the screen.

## Steps

### 1: Write the failing tests

In `ClassicyWindow.popup.test.tsx`, with `windowType="document"`, the record at `[110, 110]`, the desktop stubbed 800 by 600 and the rects stubbed as in 2.5 (the window drawn at its stored place; its `.classicyWindowIcon` and `.classicyWindowTitleText` stubbed to span 120 pixels together, and its `.classicyWindowTitle` 19 high). The full text is Step 1 of plan `0028-rsw`, section 2.6.

### 2: Run them and see them fail

Expected: FAIL: the release at (400, 585) stores `[360, 575]` and calls nothing. The full text is Step 2 of plan `0028-rsw`, section 2.6. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 3: Dock at the release and draw the outline

One predicate in the component, `docksHere(point)`: `kind === "document"`, not `modal`, `layout.window.popup === true`, `onPopupChange` passed, and `classicyPopupInDockBand(point, bounds)`. The full text is Step 3 of plan `0028-rsw`, section 2.6.

### 4: Run the tests

Expected: PASS, with every other test of the folder; `ClassicyWindowDragFeedback.test.tsx` and `ClassicyWindow.dragBounds.test.tsx` pass unchanged. The full text is Step 4 of plan `0028-rsw`, section 2.6. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 5: Commit

Message: `feat(window): a window let go at the desktop's bottom edge docks as a pop-up window`. The full text is Step 5 of plan `0028-rsw`, section 2.6. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
- [x] A document window let go within 20 pixels of the desktop's bottom docks as a pop-up window, closed to its tab, centered on the pointer, and the drag's outline is a pop-up window's there.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.6 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log

### 2026-12-29T17:02:06.634Z - Built docking at the desktop's bottom edge in ClassicyWindow (commit aafbd1cee7): a document window with onPopupChange, under a package with window.popup, let go with the pointer in the last 20 px docks closed, centered on the pointer, top kept, tab held on the desktop; the drag outline in the band is a pop-up window's. Tests: 14 failed first, then 106 passed in the section's file and 1261 in the Window folder. Measured in the example app (1280 x 900): window at pointer y 879, docked from 880; at scale 1.5 the band starts at screen y 870; let go at x 700 a 435-wide window stores left 483, at x 12 it stores -7 with its tab at -2. Deviations: one test drag starts at (380, 579) because a 1 px drag is a click; a pointer under the desktop counts as on its last row for the feedback; the live window follows through the whole band; the stored left is rounded; tests use the real store. Known difference: 8.5's outline in the band is 22 pixels wider than the tab it lands as, and 3 above the dragged window's top; the outline here has the tab's own width (icon to title's end) and the window's top.
