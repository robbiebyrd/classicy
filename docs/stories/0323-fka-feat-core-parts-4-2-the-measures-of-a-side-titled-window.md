---
id: 0323-fka
title: 'Core parts 4.2: The measures of a side-titled window'
purpose: A side-titled window's smallest size, title bar depth and content rectangle are measured for a bar on the left.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:06:48.891Z"
updated: "2026-12-29T15:35:59.696Z"
started: "2026-12-29T13:43:02.362Z"
completed: "2026-12-29T15:35:59.696Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 57
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts
      - src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx
  stories:
    - ["0322-ewi", "depends"]
  plans:
    - ["0028-rsw", "included", ["4.2"]]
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

# Core parts 4.2: The measures of a side-titled window

## Problem Statement

Three measures assume the title bar is on top: the smallest size counts boxes across, the depth is the bar's height, and the content rectangle's fallback starts under the bar.

This story is section 4.2 of implementation plan `0028-rsw` ("The measures of a side-titled window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A side-titled window could be resized smaller than its boxes, an alert placed over it would be offset by the bar's whole height, and a zoom animation would start from the wrong rectangle.

## Steps

### 1: Write the failing tests

Each in the describe and with the rect stubs its file already has, on a window element that has the class; `windowWith` in `ClassicyWindowSmallestSize.test.ts` builds only a bar across the top, so build the side bar's stub with that file's `at` and `part`. The full text is Step 1 of plan `0028-rsw`, section 4.2.

### 2: Run them and see them fail

Expected: FAIL: the smallest size is counted across the top, the depth is 60, and the content's rectangle starts at the window's left. The full text is Step 2 of plan `0028-rsw`, section 4.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts`

### 3: Teach the three measures the side

Write the new file. The full text is Step 3 of plan `0028-rsw`, section 4.2.

### 4: Run the tests

Expected: PASS, the three files and every other test of the folder. The full text is Step 4 of plan `0028-rsw`, section 4.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 5: Commit

Message: `feat(window): a side-titled window's smallest size, title bar depth and content rectangle`. The full text is Step 5 of plan `0028-rsw`, section 4.2. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts
- [x] A side-titled window's smallest size, title bar depth and content rectangle are measured for a bar on the left.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 4.2 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal.ts` - New: The side bar's class name and the question the measures ask.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal.ts` - Changed: The smallest size of a side-titled window.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal.ts` - Changed: The title bar's depth: none for a side bar.
- `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.ts` - Changed: The content rectangle's fallback beside a side bar.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx` - Tests

## Work Log

### 2026-12-29T15:35:58.931Z - Built hasClassicySideTitleBar and taught the smallest size, the title bar depth and the content rectangle's fallback the side bar; commit 17f1dee06. New tests failed first (8 failed | 47 passed, one file unresolved), then validation passed (55 passed). Deviations: ClassicyWindow.tsx gains `sideBar` in the dependencies of the smallest-size effect, since a changed side kept the old minimum; the grow box is measured from its own corner; topEnd starts at the top frame when no box is above; a zero-height title area still splits the boxes; extra tests for these cases. Measured in Chromium under the core sheet alone: minimum 17 x 34 (content box), shrunk window 26.6 x 43.6, bar end and grow box start both at x 513.8. The Window folder run had 4 timeouts of 1151 at load about 40; each passed in a rerun. After review: 4.2 review fix, aef9fdfbb: a side-titled window's smallest height is now its bar's whole column (boxes, gaps, margins, the title area's min-height, frame) in place of the plan's topEnd + bottomEnd, which left the collapse box below the window's edge and fell each time it was measured there. The side bar's boxes have flex-shrink: 0. Measured in Chromium: minimum 17x54 under the core sheet alone (was 17x34) and 21x38 under Platinum (was 21x30), the same open, at the smallest size, and after collapse and expand. Tests added for the column at four heights, a grow box taller than the boxes, and a side bar that is not laid out or reaches the inner right edge.
