---
id: 0316-3pa
title: 'Core parts 2.5: Sliding a tab along the edge and taking it off'
purpose: A dragged tab slides along the desktop's bottom edge, and above 32 pixels it comes off the edge as a window when its app allows it.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T06:06:38.393Z"
updated: "2026-12-29T15:31:16.833Z"
started: "2026-12-29T15:31:16.832Z"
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 2.5: Sliding a tab along the edge and taking it off

## Problem Statement

A move carries a window anywhere inside the drag's bounds. A pop-up window's move has more outcomes, those of Mac OS 8.5 (the owner's ruling of 2026-12-29: match 8.5): a closed tab slides along the edge, a tab lifted docks the window open at that height, and at its full height the window comes off and tells the app, through `onPopupChange`, to make it a window again.

This story is section 2.5 of implementation plan `0028-rsw` ("Sliding a tab along the edge and taking it off"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A tab could not be moved along the edge, and a pop-up window could never become a window again by hand.

## Steps

### 1: Write the failing tests

`ClassicyWindowPopup.test.ts` pins the decisions to the numbers measured in Mac OS 8.5, `ClassicyWindow.popup.test.tsx` the window's moves and `ClassicyWindowOutline.test.ts` the outline's tab. The full text is Step 1 of plan `0028-rsw`, section 2.5.

### 2: Run them and see them fail

Expected: FAIL, `ClassicyWindowPopup.internal.ts` does not exist. The full text is Step 2 of plan `0028-rsw`, section 2.5. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 3: Write the decisions and the outline's tab

Write `ClassicyWindowPopup.internal.ts`, and give the outline a second part, `drag-outline-tab`. The full text is Step 3 of plan `0028-rsw`, section 2.5.

### 4: Follow the pointer and end the move

`armMoveGesture` keeps where the tab is, closed and at the full height; `followDrag` draws what the decision says and `endMoveGesture` carries it out. The full text is Step 4 of plan `0028-rsw`, section 2.5.

### 5: Run the tests

Expected: PASS, with every other test of the folder; `ClassicyWindow.dragBounds.test.tsx` passes unchanged. The full text is Step 5 of plan `0028-rsw`, section 2.5. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance`

### 6: Commit

Message: `feat(window): a pop-up window's tab slides along the edge and comes off it`. The full text is Step 6 of plan `0028-rsw`, section 2.5. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowOutline.test.ts
- [ ] A tab is dragged as in Mac OS 8.5: a closed one slides along the desktop's bottom edge, a lifted one docks its window open at that height, and at its full height the window comes off the edge when its app allows it.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.5 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts` - New: The decisions of a pop-up window's move.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowOutline.ts` - Changed: The outline of a pop-up window's tab.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The part `drag-outline-tab`, with the generated files.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindowOutline.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log
