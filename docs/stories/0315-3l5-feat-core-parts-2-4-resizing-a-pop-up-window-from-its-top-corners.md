---
id: 0315-3l5
title: 'Core parts 2.4: Resizing a pop-up window from its top corners'
purpose: An open pop-up window has a grow box in each top corner, and a resize starts from the corner that was pressed.
type: feat
status: pending
priority: "3"
effort: S
created: "2026-12-29T06:06:36.461Z"
updated: "2026-12-29T06:06:36.461Z"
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
      - src/Appearance/vocabulary/ClassicyVocabulary.ts
      - src/Appearance/vocabulary/_vocabulary.scss
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
  stories:
    - ["0313-nph", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.4"]]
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

# Core parts 2.4: Resizing a pop-up window from its top corners

## Problem Statement

A window has one grow box, at the corner its package names. A pop-up window's bottom edge is the desktop's, so it grows from its two top corners, and the resize has to know which was pressed.

This story is section 2.4 of implementation plan `0028-rsw` ("Resizing a pop-up window from its top corners"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A pop-up window could not be resized, or would resize from a corner that is off the screen.

## Steps

### 1: Write the failing tests

In `ClassicyWindow.popup.test.tsx`, with the stubbed rects of `ClassicyWindow.resizeSize.test.tsx`. The full text is Step 1 of plan `0028-rsw`, section 2.4.

### 2: Run them and see them fail

Expected: FAIL: the root holds one grow box, with no corner attribute. The full text is Step 2 of plan `0028-rsw`, section 2.4. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts`

### 3: Render the two grow boxes and resize from the pressed one

Where the root renders its one grow box, `kind === "popup"` renders two under the same conditions, each with its `data-classicy-corner` and `onMouseDown={(e) => startResizeWindow(e, corner)}`. The full text is Step 3 of plan `0028-rsw`, section 2.4. Command: `node bin/generate-vocabulary.ts`

### 4: Run the tests

Expected: PASS, with every other test of the folder; `ClassicyWindow.resizeSize.test.tsx` and `ClassicyWindow.resizer.test.ts` pass unchanged. The full text is Step 4 of plan `0028-rsw`, section 2.4. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 5: Commit

Message: `feat(window): a pop-up window resizes from its two top corners`. The full text is Step 5 of plan `0028-rsw`, section 2.4. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts src/Appearance/vocabulary`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts
- [ ] An open pop-up window has a grow box in each top corner, and a resize starts from the corner that was pressed.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.4 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/Appearance/vocabulary/ClassicyVocabulary.ts` - Changed: Generated from the input; never edited by hand.
- `src/Appearance/vocabulary/_vocabulary.scss` - Changed: Generated from the input; never edited by hand.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.scss.test.ts` - Tests

## Work Log
