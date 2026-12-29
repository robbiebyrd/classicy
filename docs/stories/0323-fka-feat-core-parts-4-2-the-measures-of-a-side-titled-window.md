---
id: 0323-fka
title: 'Core parts 4.2: The measures of a side-titled window'
purpose: A side-titled window's smallest size, title bar depth and content rectangle are measured for a bar on the left.
type: feat
status: in_progress
priority: "3"
effort: S
created: "2026-12-29T06:06:48.891Z"
updated: "2026-12-29T13:43:02.362Z"
started: "2026-12-29T13:43:02.362Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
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

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBarDepth.test.ts src/SystemFolder/SystemResources/Window/ClassicyZoomRects.test.ts
- [ ] A side-titled window's smallest size, title bar depth and content rectangle are measured for a bar on the left.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 4.2 gives, and the commit holds only the files this story names.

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
