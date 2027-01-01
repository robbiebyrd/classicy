---
id: 0316-3pa
title: 'Core parts 2.5: Sliding a tab along the edge and taking it off'
purpose: A dragged tab slides along the desktop's bottom edge, and above 32 pixels it comes off the edge as a window when its app allows it.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:38.393Z"
updated: "2026-12-29T16:50:29.612Z"
started: "2026-12-29T15:31:16.832Z"
completed: "2026-12-29T16:50:29.612Z"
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
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
  "5":
    status: complete
  "6":
    status: complete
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

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowOutline.test.ts
- [x] A tab is dragged as in Mac OS 8.5: a closed one slides along the desktop's bottom edge, a lifted one docks its window open at that height, and at its full height the window comes off the edge when its app allows it.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.5 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal.ts` - New: The decisions of a pop-up window's move.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowOutline.ts` - Changed: The outline of a pop-up window's tab.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The part `drag-outline-tab`, with the generated files.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindowOutline.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log

### 2026-12-29T16:50:27.152Z - Built the drag of a pop-up window's tab (slide, lift, lower, come free, dock again) with ClassicyWindowPopup.internal.ts, the outline part drag-outline-tab and the prop onPopupChange; commit ad7f4270325a66b3048a5edb0c5485f543ebc480. Tests: 26 failed first, then 104 pass; Window folder with src/Appearance 3772 pass. Measured in the example app at 1280 x 900 with a 425 x 300 window: a slide by 60 moves left 300 to 360; at the right edge the tab's right is 1276 and the stored left 1149, drawn at 845 when open; a lift by 150 gives a content height of 164, lowered by 40 gives 124, reopened 300; freed at (545, 380) with onPopupChange(false) once; outline and live feedback agree. Corrected 2.3's test 'waits for the end of a move to close': an open tab dragged across closes at the release, so the test now ends with a lost pointer. Known difference: 8.5 frees the window 2 pixels left of and 3 below the docked one so that its contents do not move; the core keeps the grab instead, because the document window's frame is not known until its app has changed the kind. Deviations: ClassicyWindowOutline.scss also changed; a closed window's left is held by its tab and an open one's by its width, during a move too, and the lift is drawn at the held open left; Escape now removes the drag outline for every window; a freed window's size caps count from the desktop's top left; the pointer's hold at the foot is never above the press; the capped check counts the docked height; a press with another button or Control moves no tab; extra tests, three of them written after the code. After review: 2.5 review fixes, commit 224b371203: a closed pop-up window keeps its header in the page, not displayed, so the full height measured at the press counts it (example app, height auto: open tab top 802, free at 800, before 822). The outline's `drag-outline-tab` part is made only when a tab is first given, so it is absent, not hidden, before that. Tests added for the open left held on the desktop, the hold during a move, the freed window's size caps, the smallest and greatest heights and the scroll positions in the measurement, the pointer held at the foot, and the capped check of a lowered window; each fails without its code. The placard adds no height (it is absolutely positioned), so nothing was changed for it.
