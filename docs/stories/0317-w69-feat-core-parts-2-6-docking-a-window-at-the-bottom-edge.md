---
id: 0317-w69
title: 'Core parts 2.6: Docking a window at the bottom edge'
purpose: A document window let go at the desktop's bottom edge docks as a pop-up window, closed to its tab, and the drag's outline shows the tab there.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:06:40.220Z"
updated: "2026-12-29T06:48:01.305Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
---

# Core parts 2.6: Docking a window at the bottom edge

## Problem Statement

A release in the 4-pixel band at the bottom of the drag's bounds moves nothing today. For a window whose app passes `onPopupChange`, under a package that draws pop-up windows, that release has to dock the window, and the outline has to show the tab's shape while the pointer is there.

This story is section 2.6 of implementation plan `0028-rsw` ("Docking a window at the bottom edge"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The only way to make a pop-up window would be an app's own command, where Mac OS 8 also docks a window dragged to the bottom of the screen.

## Steps

### 1: Write the failing tests

In `ClassicyWindow.popup.test.tsx`, with `windowType="document"`, the record at `[110, 110]`, the desktop stubbed 800 by 600 and the rects stubbed as in 2.5 (the window drawn at its stored place; its `.classicyWindowIcon` and `.classicyWindowTitleText` stubbed to span 120 pixels together, and its `.classicyWindowTitle` 19 high). The full text is Step 1 of plan `0028-rsw`, section 2.6.

### 2: Run them and see them fail

Expected: FAIL: the release at (400, 598) stores `[110, 110]` and the outline is hidden there. The full text is Step 2 of plan `0028-rsw`, section 2.6. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 3: Dock at the release and draw the tab's outline

One predicate in the component, `docksHere(point)`: `kind === "document"`, not `modal`, `layout.window.popup === true`, `onPopupChange` passed, and `classicyPopupDocks(point, gesture.bounds)`. The full text is Step 3 of plan `0028-rsw`, section 2.6.

### 4: Run the tests

Expected: PASS, with every other test of the folder; `ClassicyWindowDragFeedback.test.tsx` and `ClassicyWindow.dragBounds.test.tsx` pass unchanged. The full text is Step 4 of plan `0028-rsw`, section 2.6. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 5: Commit

Message: `feat(window): a window let go at the desktop's bottom edge docks as a pop-up window`. The full text is Step 5 of plan `0028-rsw`, section 2.6. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
- [ ] A document window let go at the desktop's bottom edge docks as a pop-up window, closed to its tab, and the drag's outline shows the tab there.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.6 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log
