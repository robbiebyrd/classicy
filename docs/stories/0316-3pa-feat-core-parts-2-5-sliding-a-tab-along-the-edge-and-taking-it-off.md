---
id: 0316-3pa
title: 'Core parts 2.5: Sliding a tab along the edge and taking it off'
purpose: A dragged tab slides along the desktop's bottom edge, and above 32 pixels it comes off the edge as a window when its app allows it.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:06:38.393Z"
updated: "2026-12-29T06:06:38.393Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 50
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
  stories:
    - ["0314-kz9", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.5"]]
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
  "6":
    status: pending
---

# Core parts 2.5: Sliding a tab along the edge and taking it off

## Problem Statement

A move carries a window anywhere inside the drag's bounds. A pop-up window's move has two outcomes: a slide that changes only its left, and a tear-off that tells the app, through `onPopupChange`, to make it a window again.

This story is section 2.5 of implementation plan `0028-rsw` ("Sliding a tab along the edge and taking it off"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A tab could not be moved along the edge, and a pop-up window could never become a window again by hand.

## Steps

### 1: Write the failing tests

`ClassicyWindowPopup.test.ts`: `it("slides near the bottom edge and comes off above it")`: with `desktopBottom` 600, `classicyPopupMove([300, 590], 600, true)` and `([300, 568], 600, true)` are `"slide"`, `([300, 567], 600, true)` is `"free"` and `([300, 567], 600, false)` is `"slide"`. The full text is Step 1 of plan `0028-rsw`, section 2.5.

### 2: Run them and see them fail

Expected: FAIL, `ClassicyWindowPopup.internal.ts` does not exist. The full text is Step 2 of plan `0028-rsw`, section 2.5. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 3: Write the two functions and the slide

Write the file. The full text is Step 3 of plan `0028-rsw`, section 2.5.

### 4: Free the window at the release

In `endMoveGesture`, a pop-up window let go free with the pointer inside the drag's bounds calls `onPopupChange(false)`, calls `setCollapse(false)` if the record is collapsed, and returns the free place; let go outside the bounds it returns the origin's left with the stored top and calls nothing. The full text is Step 4 of plan `0028-rsw`, section 2.5.

### 5: Run the tests

Expected: PASS, with every other test of the folder; `ClassicyWindow.dragBounds.test.tsx` passes unchanged. The full text is Step 5 of plan `0028-rsw`, section 2.5. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 6: Commit

Message: `feat(window): a pop-up window's tab slides along the edge and comes off it`. The full text is Step 6 of plan `0028-rsw`, section 2.5. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
- [ ] A dragged tab slides along the desktop's bottom edge, and above 32 pixels it comes off the edge as a window when its app allows it.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.5 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts` - New: The two decisions of a pop-up window's move: slide or come off, and dock.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log
