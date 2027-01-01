---
id: 0338-xs4
title: 'Core parts 8.4: The converter: the alternate zoom box'
purpose: The converter draws a scheme's alternate zoom boxes on a zoom box that has a direction.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:07:13.585Z"
updated: "2026-12-31T05:50:53.318Z"
started: "2026-12-29T21:47:27.943Z"
completed: "2026-12-29T22:42:08.775Z"
tags:
  - kaleidoscope
  - core-parts
  - converter
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 72
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/zoomBoxes.ts
      - packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/test/fixtureReport.test.ts
  stories:
    - ["0333-shw", "depends"]
    - ["0335-ili", "depends"]
  plans:
    - ["0028-rsw", "included", ["8.4"]]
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

# Core parts 8.4: The converter: the alternate zoom box

## Problem Statement

Plan `0026-dxy` does not read the alternate zoom box widgets. With section 7.1 built, their four cells have an attribute to be drawn under.

This story is section 8.4 of implementation plan `0028-rsw` ("The converter: the alternate zoom box"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A window that zooms one way would show the scheme's plain zoom box in a converted package that has art for it.

## Steps

### 1: Write the failing tests

`zoomBoxes.test.ts`, on the fixture, which has none of the three pictures, and on a source given a 2 by 2 picture of four cells of the fixture's widget size under the id -14329, each cell one flat color, as plan `0026-dxy`'s section 6.3 gives a source its alternate check box forms. The full text is Step 1 of plan `0028-rsw`, section 8.4.

### 2: Run them and see them fail

Expected: FAIL, `zoomBoxes.ts` does not exist. The full text is Step 2 of plan `0028-rsw`, section 8.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/zoomBoxes.test.ts`

### 3: Convert the cells

Write the rows and the converter: cut the four cells with `crop` and write each with `spriteDeclarations` and `rule`. The full text is Step 3 of plan `0028-rsw`, section 8.4.

### 4: Show it on the host page and check it

The host's page of windows takes `&zoom=vertical|horizontal`, which sets `zoomMode` on its document and utility windows. The full text is Step 4 of plan `0028-rsw`, section 8.4. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --scheme .work/schemes/1138/scheme.rsrc --part window.zoom-alternate --keep`

### 5: Run the package's tests

Expected: PASS, both vitest projects. The full text is Step 5 of plan `0028-rsw`, section 8.4. Command: `pnpm --filter @classicy/kaleidoscope-converter run test`

### 6: Commit

Message: `feat(kaleidoscope-converter): the alternate zoom box`. The full text is Step 6 of plan `0028-rsw`, section 8.4. Command: `git add packages/kaleidoscope-converter/src/parts/zoomBoxes.ts packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/zoomBoxes.test.ts test/fixtureReport.test.ts
- [x] The converter draws a scheme's alternate zoom boxes on a zoom box that has a direction.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 8.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/zoomBoxes.ts` - New: The converter's alternate zoom boxes.
- `packages/kaleidoscope-converter/src/parts/zoomBoxes.test.ts` - New: The tests of section 8.4.
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: The converter's list of parts.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - Changed: The Reference scheme's pinned report.

## Work Log

### 2026-12-29T22:42:10.359Z - Built the converter's alternate zoom box in commit 863a88f654: part window.zoom-alternate (-14329 document, -14297 utility, -14289 side-titled, else -14297), left column for a vertical zoom, right for a horizontal one, pressed cells below, active windows only. Measured on 1138: three 16x16 pictures, cells 8x8, left cells with the line across; its document window's zoom box is 8x9. Browser check on 1138: 12 shots, 64 pixels each, 0 different; side-titled states not compared (8.1 not merged). Package tests: 699 and 16 passed. Deviations: the fixtureReport assertion is in convert.test.ts; checkPixels.ts was also changed; an extra rule clears the box at rest while pressed; a small reset covers windows that keep Platinum's frame.

### 2026-12-31T05:50:53.318Z - 2026-12-31: the owner ruled that the columns of the alternate zoom art are switched: the right column is the vertical zoom's, the left the horizontal's (the plan had left = vertical). apple-lisa's art and Scriptoscope's reading of Kaleidoscope's window code agree; 1138 has its art the other way around, so its boxes show the other direction's line; Kaleidoscope itself was not run. Commit 466be7327, test changed first. The page draws every zoom box of 1138 (17 results) and apple-lisa (5 results) with 0 pixels different in Chromium.
