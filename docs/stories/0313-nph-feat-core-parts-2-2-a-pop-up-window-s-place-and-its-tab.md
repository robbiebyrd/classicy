---
id: 0313-nph
title: 'Core parts 2.2: A pop-up window''s place and its tab'
purpose: A pop-up window rests on the desktop's bottom edge, inside its width and under the menu bar, with no boxes in its bar and its title area as a tab that takes presses.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T06:06:33.691Z"
updated: "2026-12-29T13:54:43.146Z"
started: "2026-12-29T13:54:43.146Z"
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

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
- [ ] A pop-up window rests on the desktop's bottom edge, inside its width and under the menu bar, with no boxes in its bar and its title area as a tab that takes presses.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.2 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts` - Tests

## Work Log
