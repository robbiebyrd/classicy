---
id: 0335-ili
title: 'Core parts 8.1: The converter: the side-titled utility window'
purpose: The converter turns a scheme's side-titled utility window, open and collapsed, into rules for `classicyWindowUtilitySide`.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:07:06.182Z"
updated: "2026-12-29T06:51:28.902Z"
tags:
  - kaleidoscope
  - core-parts
  - converter
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 69
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts.ts
      - packages/kaleidoscope-converter/src/emit/frameCss.ts
      - packages/kaleidoscope-converter/src/parts/windows.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/emit/frameCss.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
      - packages/kaleidoscope-converter/src/sample.ts
      - packages/kaleidoscope-converter/src/models/frame.ts
      - packages/kaleidoscope-converter/src/models/drawFrame.ts
      - packages/kaleidoscope-converter/src/check.ts
      - packages/kaleidoscope-converter/src/testing/syntheticFrame.ts
      - packages/kaleidoscope-converter/scripts/findLeaks.ts
      - packages/kaleidoscope-converter/src/parts.test.ts
      - packages/kaleidoscope-converter/src/sample.test.ts
      - packages/kaleidoscope-converter/src/models/frame.test.ts
      - packages/kaleidoscope-converter/src/models/drawFrame.test.ts
      - packages/kaleidoscope-converter/src/check.test.ts
  stories:
    - ["0324-txw", "depends"]
  plans:
    - ["0028-rsw", "included", ["8.1"]]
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
  "7":
    status: pending
  "8":
    status: pending
  "9":
    status: pending
---

# Core parts 8.1: The converter: the side-titled utility window

## Problem Statement

Plan `0026-dxy` reports `window.utility-side` as not converted, because the core had no window to put it on. With section 4.1 built, the row needs its kind, and the sampling, the frame model and the frame rules need a bar down the left side: a clear column over a plain left side, with boxes pinned to its top or its bottom. The Reference scheme has no such window, so the tests use synthetic samples and the browser check uses the example scheme `1138`.

This story is section 8.1 of implementation plan `0028-rsw` ("The converter: the side-titled utility window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A converted package would draw Platinum's side bar on a scheme's utility window.

## Steps

### 1: Read what Scriptoscope draws

The Reference scheme has neither side type (its eight window types are the document window, the three modal kinds, the two alerts' and the titled utility window's), so nothing here can be read from the fixture. The full text is Step 1 of plan `0028-rsw`, section 8.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only 1138`

### 2: Write the failing tests

No test reads `1138`: an example scheme is never copied into the tests. The full text is Step 2 of plan `0028-rsw`, section 8.1.

### 3: Run them and see them fail

Expected: FAIL: the row's `kind` is `null`, `Widget` has no `pinnedY`, and `sampleWindow` passes no `sideTitle`. The full text is Step 3 of plan `0028-rsw`, section 8.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/sample.test.ts src/models/frame.test.ts src/models/drawFrame.test.ts src/check.test.ts src/emit/frameCss.test.ts src/convert.test.ts`

### 4: Sample and model the side types

In `sample.ts`: for a type whose name is one of the two side types, pass `sideTitle: true`; compose the collapsed one with the content width 0 and the height asked for (under `sideTitle` Scriptoscope zeroes the width, not the height); take the pressed strip from the element -14290, and from -14298 when the scheme has none. The full text is Step 4 of plan `0028-rsw`, section 8.1.

### 5: Convert the kind

Give the row its kind and add `:not(.classicyWindowUtilitySide)` to the two top-titled utility kinds' selectors. The full text is Step 5 of plan `0028-rsw`, section 8.1.

### 6: Clear what Platinum still paints

`findLeaks.ts` opens the fixture's package only: give it `--scheme <file>`, which converts that scheme for the page as `checkPixels.ts --scheme` does. The full text is Step 6 of plan `0028-rsw`, section 8.1. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --scheme .work/schemes/1138/scheme.rsrc --part window.utility-side`

### 7: Check it in the browser

In `scripts/host/main.tsx`, the page of windows gains a utility window with `titleBarSide="left"`, open and collapsed, each with its `data-check`. The full text is Step 7 of plan `0028-rsw`, section 8.1. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --scheme .work/schemes/1138/scheme.rsrc --part window.utility-side`

### 8: Run the package's tests

Expected: PASS, both vitest projects. The full text is Step 8 of plan `0028-rsw`, section 8.1. Command: `pnpm --filter @classicy/kaleidoscope-converter run test`

### 9: Commit

Message: `feat(kaleidoscope-converter): the side-titled utility window`. The full text is Step 9 of plan `0028-rsw`, section 8.1. Command: `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/parts.test.ts packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/sample.test.ts packages/kaleidoscope-converter/src/models/frame.ts packages/kaleidoscope-converter/src/models/frame.test.ts packages/kaleidoscope-converter/src/models/drawFrame.ts packages/kaleidoscope-converter/src/models/drawFrame.test.ts packages/kaleidoscope-converter/src/check.ts packages/kaleidoscope-converter/src/check.test.ts packages/kaleidoscope-converter/src/testing/syntheticFrame.ts packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/emit/frameCss.test.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/scripts/findLeaks.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/sample.test.ts src/models/frame.test.ts src/models/drawFrame.test.ts src/check.test.ts src/emit/frameCss.test.ts src/convert.test.ts
- [ ] The converter turns a scheme's side-titled utility window, open and collapsed, into rules for `classicyWindowUtilitySide`.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 8.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts.ts` - Changed: The converter's part table: the two window rows get their kinds, and a part's result may carry layout keys.
- `packages/kaleidoscope-converter/src/sample.ts` - Changed: The converter's window sampling: the side types and the pop-up family, a cell's code, the dimension a collapsed type gives up.
- `packages/kaleidoscope-converter/src/models/frame.ts` - Changed: The converter's frame model: a widget pinned to the top or the bottom.
- `packages/kaleidoscope-converter/src/models/drawFrame.ts` - Changed: The converter's frame drawing: a frame of no content width.
- `packages/kaleidoscope-converter/src/check.ts` - Changed: The converter's frame check: a collapsed type that gives up its width.
- `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` - Changed: The converter's synthetic frames: widgets, a cell's code, the dimension that collapses.
- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - Changed: The converter's frame rules: a kind titled down the left.
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The converter's windows: the two new kinds.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/scripts/findLeaks.ts` - Changed: The leak finder, on a scheme given by file.
- `packages/kaleidoscope-converter/src/parts.test.ts` - Tests
- `packages/kaleidoscope-converter/src/sample.test.ts` - Tests
- `packages/kaleidoscope-converter/src/models/frame.test.ts` - Tests
- `packages/kaleidoscope-converter/src/models/drawFrame.test.ts` - Tests
- `packages/kaleidoscope-converter/src/check.test.ts` - Tests
- `packages/kaleidoscope-converter/src/emit/frameCss.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
