---
id: 0313-nph
title: 'Core parts 2.2: A pop-up window''s place and its tab'
purpose: A pop-up window rests on the desktop's bottom edge, inside its width and under the menu bar, with no boxes in its bar and its title area as a tab that takes presses.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:33.691Z"
updated: "2026-12-29T14:56:52.561Z"
started: "2026-12-29T13:54:43.146Z"
completed: "2026-12-29T14:56:52.561Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 47
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.scss
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
  stories:
    - ["0312-yd1", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.2"]]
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

# Core parts 2.2: A pop-up window's place and its tab

## Problem Statement

A window is placed by its stored left and top and has a title bar with close, zoom and collapse boxes. A pop-up window is drawn from the bottom edge, keeps its stored top without drawing it, and has a tab in place of a bar.

This story is section 2.2 of implementation plan `0028-rsw` ("A pop-up window's place and its tab"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A pop-up window would float where a document window does and show boxes Mac OS 8's has not.

## Steps

### 1: Write the failing tests

In `ClassicyWindow.popup.test.tsx`, under the layout with the key, the record at position `[110, 110]` and size `[350, 200]`, the desktop's box stubbed 800 by 600 as `ClassicyWindow.dragBounds.test.tsx` stubs it. The full text is Step 1 of plan `0028-rsw`, section 2.2.

### 2: Run them and see them fail

Expected: FAIL: the root has an inline `top` of `110px`, the bar has three boxes, and the sheet has no rule for the class. The full text is Step 2 of plan `0028-rsw`, section 2.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

### 3: Place the window

In the `ws` memo, where `holdClassicyWindowPosition` holds a window in the pointer's reach, a pop-up window's position is instead `[Math.max(0, Math.min(left, desktop.width - width)), top]`, with the desktop box and the window width that memo already reads: the stored top passes through untouched. The full text is Step 3 of plan `0028-rsw`, section 2.2.

### 4: Empty the bar and write the rules

For `kind === "popup"` the title bar gets no `onClose`, `onZoom`, `onZoomKeys`, `onCollapse`, `onHelp` and `onTitleDoubleClick`, and `false` for the three `Disabled` props. The full text is Step 4 of plan `0028-rsw`, section 2.2.

### 5: Run the tests

Expected: PASS, with every other test of the folder. The full text is Step 5 of plan `0028-rsw`, section 2.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 6: Commit

Message: `feat(window): a pop-up window rests on the desktop's bottom edge behind its tab`. The full text is Step 6 of plan `0028-rsw`, section 2.2. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
- [x] A pop-up window rests on the desktop's bottom edge, inside its width and under the menu bar, with no boxes in its bar and its title area as a tab that takes presses.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.2 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts` - Tests

## Work Log

### 2026-12-29T14:56:51.445Z - Built section 2.2 in commit 401ac61cf: a pop-up window is drawn `top: auto; bottom: 0`, its left held in [0, desktop width - window width], capped at `calc(100% - menu bar - frame reach)` with no max-width, with no boxes, no title double-click and no frame edges, and with four sheet rules that take presses only on the tab and an open window's contents. The new tests failed first (14 failed, 7 passed), then all 21 passed; the Window folder passes 1152 tests and tsc is clean. Measured in the example app under Platinum: a 435 px wide window with stored left 5000 is drawn at 845 on a 1280 desktop; the cap is `calc(100% - 27px)` (menu bar 20, frame reach 7), which puts the window's top at 21 on a 220 px high desktop; closed it is 22 px high. Deviations: jsdom sums the calc, so the test expects `calc(100% - 20px)`; `top` is also not written by the live resize and the keyboard Size mode; no sizing border or corner arms; no inline pointer-events on a floating pop-up window; five extra tests; the default left range was kept although the 8.5 captures show the 4 px side frame hanging off the screen edge.
