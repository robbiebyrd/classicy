---
id: 0336-r4w
title: 'Core parts 8.2: The converter: the pop-up window'
purpose: 'The converter turns a scheme''s pop-up window into rules for `classicyWindowPopup`: its frame, its tab and its two corner pictures.'
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T06:07:08.387Z"
updated: "2026-12-30T01:15:42.069Z"
started: "2026-12-29T22:16:02.590Z"
completed: "2026-12-30T01:15:40.032Z"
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
  "7":
    status: complete
  "8":
    status: complete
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

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/parts.test.ts src/sample.test.ts src/convert.test.ts test/fixtureReport.test.ts
- [x] The converter turns a scheme's pop-up window into rules for `classicyWindowPopup`: its frame, its tab and its two corner pictures.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 8.2 gives, and the commit holds only the files this story names.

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

### 2026-12-30T01:15:42.069Z - Built the pop-up window's conversion (popupTabOf, popupRules, popupReports and drawPopupWindow in src/parts/popupWindow.ts), commit c01469f32f. Step 1 on 1138 with Scriptoscope 0.11.0, as the plan says: insets left 4, top 28, right 4, bottom 4; seven top cells (code 1, 6 wide; code 11, length -4; cap 13 at x 2; plate of code 5, 11 wide at x 15; cap 13 at x 26; fill of code 8 from x 39; code 1, 6 wide), the same at another title width; titleRect 13x20 at 14,1; corner pictures 10x10 at the content's top left and 9x10 one pixel inside its right edge; the 15x15 square is not converted; a request to collapse returns the open window. Leak finder: 1 listed at first (the title area's box-sizing, now in the reset), then 0. Pixels in Chromium: tab 21664 compared, frame 132288, grow boxes 4560, closed 21664, 0 different in each. The closed form by eye beside the open one: the tab alone on the desktop's bottom edge, with the frame's 4 rows under it as wide as the tab, and the desktop showing beside it. Against the parent commit's converter only the pop-up window's rules and its two report rows change on 1138, and the Reference scheme's sheet is the same. Deviations: a separate popupReports; fixtureReport's assertions are in convert.test.ts; corner pictures tested on document-window's art; the change in models/frame.ts is in asPageDraws, not in the fit; frameCss.ts and frame.test.ts also touched; the frame takes presses; without a readable tab Platinum's stands on the scheme's frame, drawn 19 rows down (default theme only). After review: Review fix ed049d00a1: the fixed piece between the pop-up window's tab and its first fill is drawn (8 px on beos-r503, 17 px on 1984, both missing before); the report compares the window with its tab against Scriptoscope at the plate's own width; checkPixels.ts compares the top side at the page's title width; the inactive tab and clipsTop are tested. Chromium, window.popup: 0 different pixels on 1138, beos-r503, 1984 and dolphin-som; apple-lisa (approximate) 48 in the frame line. Deviations: PopupTab gains `end`; a cap that starts outside the frame (apple-lisa, 18 px) no longer moves the tab in the model; the check also masks the plate's width in the title's rows. Tests: 754 passed, registration 16 passed.
