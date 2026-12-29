---
id: 0336-r4w
title: 'Core parts 8.2: The converter: the pop-up window'
purpose: 'The converter turns a scheme''s pop-up window into rules for `classicyWindowPopup`: its frame, its tab and its two corner pictures.'
type: feat
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T06:07:08.387Z"
updated: "2026-12-29T22:16:02.590Z"
started: "2026-12-29T22:16:02.590Z"
tags:
  - kaleidoscope
  - core-parts
  - converter
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 70
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/popupWindow.ts
      - packages/kaleidoscope-converter/src/parts/popupWindow.test.ts
      - packages/kaleidoscope-converter/src/parts.ts
      - packages/kaleidoscope-converter/src/sample.ts
      - packages/kaleidoscope-converter/src/parts/windows.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/test/fixtureReport.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
      - packages/kaleidoscope-converter/src/testing/syntheticFrame.ts
      - packages/kaleidoscope-converter/scripts/checkPixels.ts
      - packages/kaleidoscope-converter/src/parts.test.ts
      - packages/kaleidoscope-converter/src/sample.test.ts
      - packages/kaleidoscope-converter/src/models/frame.ts
  stories:
    - ["0318-jgl", "depends"]
    - ["0321-dbv", "depends"]
    - ["0335-ili", "depends"]
  plans:
    - ["0028-rsw", "included", ["8.2"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 8.2: The converter: the pop-up window

## Problem Statement

Plan `0026-dxy` reports `window.popup` as not converted. With phase 2 built, the row needs its kind, the tab has to be read from the top side's cells and drawn as wide as its title, and the scheme's two corner pictures have to go to the two grow boxes. Scriptoscope draws the tab at one width and never closed, so the part is reported unchecked; the Reference scheme has no pop-up window, so the tests use synthetic samples and the browser check uses the example scheme `1138`.

This story is section 8.2 of implementation plan `0028-rsw` ("The converter: the pop-up window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A converted package would draw Platinum's pop-up window among a scheme's own windows.

## Steps

### 1: Read what Scriptoscope draws

On `1138` (fetched in 8.1. The full text is Step 1 of plan `0028-rsw`, section 8.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only 1138`

### 2: Write the failing tests

`popupWindow.test.ts`, on `syntheticSamples` of a frame whose top side is the one of Step 1. The full text is Step 2 of plan `0028-rsw`, section 8.2.

### 3: Run them and see them fail

Expected: FAIL, `popupWindow.ts` does not exist. The full text is Step 3 of plan `0028-rsw`, section 8.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/parts.test.ts src/sample.test.ts src/convert.test.ts test/fixtureReport.test.ts`

### 4: Sample the tab and convert the kind

In `sample.ts`: `Cell` keeps the placement's code; `popup-window` is composed with `popupFamily: true`. The full text is Step 4 of plan `0028-rsw`, section 8.2.

### 5: Clear what Platinum still paints

Run the leak finder on `1138` for the part and move what it lists into the kind's reset, as in 8.1. The full text is Step 5 of plan `0028-rsw`, section 8.2. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --scheme .work/schemes/1138/scheme.rsrc --part window.popup`

### 6: Check it in the browser

The host page gains an open pop-up window and a closed one. The full text is Step 6 of plan `0028-rsw`, section 8.2. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --scheme .work/schemes/1138/scheme.rsrc --part window.popup --keep`

### 7: Run the package's tests

Expected: PASS, both vitest projects. The full text is Step 7 of plan `0028-rsw`, section 8.2. Command: `pnpm --filter @classicy/kaleidoscope-converter run test`

### 8: Commit

Message: `feat(kaleidoscope-converter): the pop-up window`. The full text is Step 8 of plan `0028-rsw`, section 8.2. Command: `git add packages/kaleidoscope-converter/src/parts/popupWindow.ts packages/kaleidoscope-converter/src/parts/popupWindow.test.ts packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/parts.test.ts packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/sample.test.ts packages/kaleidoscope-converter/src/models/frame.ts packages/kaleidoscope-converter/src/testing/syntheticFrame.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/scripts/checkPixels.ts packages/kaleidoscope-converter/test/fixtureReport.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/parts.test.ts src/sample.test.ts src/convert.test.ts test/fixtureReport.test.ts
- [ ] The converter turns a scheme's pop-up window into rules for `classicyWindowPopup`: its frame, its tab and its two corner pictures.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 8.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/popupWindow.ts` - New: The converter's pop-up window: the tab and the two corners.
- `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts` - New: The tests of section 8.2.
- `packages/kaleidoscope-converter/src/parts.ts` - Changed: The converter's part table: the two window rows get their kinds, and a part's result may carry layout keys.
- `packages/kaleidoscope-converter/src/sample.ts` - Changed: The converter's window sampling: the side types and the pop-up family, a cell's code, the dimension a collapsed type gives up.
- `packages/kaleidoscope-converter/src/models/frame.ts` - Changed: The converter's frame model: a widget pinned to the top or the bottom.
- `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` - Changed: The converter's synthetic frames: widgets, a cell's code, the dimension that collapses.
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The converter's windows: the two new kinds.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/scripts/checkPixels.ts` - Changed: The pixel check: the pop-up window's frame with its tab masked.
- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - Changed: The Reference scheme's pinned report.
- `packages/kaleidoscope-converter/src/parts.test.ts` - Tests
- `packages/kaleidoscope-converter/src/sample.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
