---
id: 0333-shw
title: 'Core parts 7.1: The zoom direction on the zoom box'
purpose: A zoom box says which way its window zooms, with an attribute a package can draw from; it says nothing for a full zoom or where the zoom maximizes.
type: feat
status: pending
priority: "3"
effort: S
created: "2026-12-29T06:07:03.926Z"
updated: "2026-12-29T06:07:03.926Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 67
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/Appearance/vocabulary/ClassicyVocabulary.json
      - src/Appearance/vocabulary/ClassicyVocabulary.ts
      - src/Appearance/vocabulary/_vocabulary.scss
      - src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx
  plans:
    - ["0028-rsw", "included", ["7.1"]]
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

# Core parts 7.1: The zoom direction on the zoom box

## Problem Statement

`zoomMode` reaches only the function that works out the zoomed rectangle. No class and no attribute tells a package that a window zooms in one direction.

This story is section 7.1 of implementation plan `0028-rsw` ("The zoom direction on the zoom box"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** Platinum cannot draw Mac OS 8's two one-direction zoom boxes, and a scheme's alternate zoom box art has nothing to be converted onto.

## Steps

### 1: Write the failing tests

In `ClassicyWindowTitleBar.test.tsx`: `it("marks a zoom box that zooms one way")`: with `onZoom` and `zoomMode="vertical"` the wrapper `[data-classicy-control="zoom"]` has `data-classicy-zoom-mode="vertical"`; with `"horizontal"`, that value. The full text is Step 1 of plan `0028-rsw`, section 7.1.

### 2: Run them and see them fail

Expected: FAIL: the title bar has no such prop and writes no such attribute. The full text is Step 2 of plan `0028-rsw`, section 7.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx`

### 3: Add the prop and pass it

In the title bar: the prop with its doc comment, and the attribute on the zoom box's wrapper, left out for `"full"`. The full text is Step 3 of plan `0028-rsw`, section 7.1. Command: `node bin/generate-vocabulary.ts`

### 4: Run the tests

Expected: PASS, with every other test of the folder and of the vocabulary. The full text is Step 4 of plan `0028-rsw`, section 7.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && node bin/generate-vocabulary.ts --check`

### 5: Commit

Message: `feat(window): a zoom box says which way it zooms`. The full text is Step 5 of plan `0028-rsw`, section 7.1. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx src/Appearance/vocabulary`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx
- [ ] A zoom box says which way its window zooms, with an attribute a package can draw from; it says nothing for a full zoom or where the zoom maximizes.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 7.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.tsx` - Changed: The title bar: the zoom direction attribute.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/Appearance/vocabulary/ClassicyVocabulary.ts` - Changed: Generated from the input; never edited by hand.
- `src/Appearance/vocabulary/_vocabulary.scss` - Changed: Generated from the input; never edited by hand.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.titlebar.test.tsx` - Tests

## Work Log
