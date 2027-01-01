---
id: 0315-3l5
title: 'Core parts 2.4: Resizing a pop-up window from its top corners'
purpose: An open pop-up window has a grow box in each top corner, and a resize starts from the corner that was pressed.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:06:36.461Z"
updated: "2026-12-29T16:11:21.439Z"
started: "2026-12-29T14:56:13.065Z"
completed: "2026-12-29T16:11:21.439Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 49
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.scss
      - src/Appearance/vocabulary/ClassicyVocabulary.json
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
  stories:
    - ["0313-nph", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.4"]]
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

# Core parts 2.4: Resizing a pop-up window from its top corners

## Problem Statement

A window has one grow box, at the corner its package names. A pop-up window's bottom edge is the desktop's, so it grows from its two top corners, and the resize has to know which was pressed.

This story is section 2.4 of implementation plan `0028-rsw` ("Resizing a pop-up window from its top corners"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A pop-up window could not be resized, or would resize from a corner that is off the screen.

## Steps

### 1: Write the failing tests

In `ClassicyWindow.popup.test.tsx`, with the harness of `ClassicyWindow.dragBounds.test.tsx`'s describe `in another corner, on an embedded desktop`, whose rect stub reads the element's inline style (for a pop-up window it gives a top of the desktop's height less the drawn height). The full text is Step 1 of plan `0028-rsw`, section 2.4.

### 2: Run them and see them fail

Expected: FAIL: the root holds one grow box, with no corner attribute. The full text is Step 2 of plan `0028-rsw`, section 2.4. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

### 3: Render the two grow boxes and resize from the pressed one

Where the root renders its one grow box, `kind === "popup"` renders two under the same conditions, each with its `data-classicy-corner` and `onMouseDown={(e) => startResizeWindow(e, corner)}`. The full text is Step 3 of plan `0028-rsw`, section 2.4. Command: `node bin/generate-vocabulary.ts --check`

### 4: Run the tests

Expected: PASS, with every other test of the folder; `ClassicyWindow.resizeSize.test.tsx` and `ClassicyWindow.resizer.test.ts` pass unchanged. The full text is Step 4 of plan `0028-rsw`, section 2.4. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 5: Commit

Message: `feat(window): a pop-up window resizes from its two top corners`. The full text is Step 5 of plan `0028-rsw`, section 2.4. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts src/Appearance/vocabulary`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
- [x] An open pop-up window has a grow box in each top corner, and a resize starts from the corner that was pressed.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.4 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts` - Tests

## Work Log

### 2026-12-29T16:11:20.384Z - Built section 2.4 in commit 108b8b598: an open pop-up window has a grow box in each top corner (data-classicy-corner top-left and top-right) and resizes from the one pressed, without a jump, keeping its stored top. Tests failed first (14 failed, 44 passed), then 59 passed; window folder and vocabulary 1490 passed; tsc and Biome clean. Browser, Platinum: grow boxes 21 x 21, 20 px below the window's top; top right by (40, -30) took 425 x 300 to 465 x 330 at left 400, top left by (-40, -30) took it to 505 x 360 at left 360, stored top 77 throughout. Deviations: the left is held again after the new width is laid out (it was drawn at 765 where 965 was stored); classicyWindowSmallestSize, a file outside the section's list, treats a grow box with a corner attribute as a top one (a low window grew 1 px per press); the cursor rules leave out the pop-up class so the grabbing cursor still wins; the test file's desktop and store set-up became shared helpers. After review: Review fixes, commit 0ea0e7049: a pop-up window's height cap leaves out the shadow under the desktop's edge (pulled to the menu bar on 1280 x 900 it stores 874 and is drawn at 874 plus 6 of frame, no scroll bars under whenCapped; before, 874 against 873), its smallest width holds both grow boxes side by side (34 px of content under Platinum, before 17), and the grow image test checks the pressed corner. Validation 91 passed; Window folder 1240 passed.
