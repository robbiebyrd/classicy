---
id: 0336-r4w
title: 'Core parts 8.2: The converter: the pop-up window'
purpose: 'The converter turns a scheme''s pop-up window into rules for `classicyWindowPopup`: its frame, its tab and its two corner pictures.'
type: feat
status: pending
priority: "3"
effort: L
created: "2026-12-29T06:07:08.387Z"
updated: "2026-12-29T06:07:08.387Z"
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
      - packages/kaleidoscope-converter/src/emit/frameCss.ts
      - packages/kaleidoscope-converter/src/parts/windows.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/test/fixtureReport.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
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
---

# Core parts 8.2: The converter: the pop-up window

## Problem Statement

Plan `0026-dxy` reports `window.popup` as not converted and leaves the tab's cells out of the sampling. With phase 2 built, the row needs its kind, the tab has to be read, and the scheme's two corner pictures have to go to the two grow boxes.

This story is section 8.2 of implementation plan `0028-rsw` ("The converter: the pop-up window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A converted package would draw Platinum's pop-up window among a scheme's own windows.

## Steps

### 1: Read what Scriptoscope draws

In the installed package's types and on the Reference fixture: whether `composeWindowChrome` draws `popup-window` with its tab (and with which options: the tab's title width, `pdX`, `pdLen`), what `sampleWindow` returns for the type, which cells have the edge `popup`, and what `popupRawBlits` gives for the two corner pictures. The full text is Step 1 of plan `0028-rsw`, section 8.2.

### 2: Write the failing tests

`popupWindow.test.ts`, on the fixture. The full text is Step 2 of plan `0028-rsw`, section 8.2.

### 3: Run them and see them fail

Expected: FAIL, `popupWindow.ts` does not exist. The full text is Step 3 of plan `0028-rsw`, section 8.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/convert.test.ts test/fixtureReport.test.ts`

### 4: Sample the tab and convert the kind

In `sample.ts`, the file of plan `0026-dxy`'s section 3.1, keep the cells with the edge `popup` in a list of their own, `tabCells`, beside the frame's cells, which stay as they are. The full text is Step 4 of plan `0028-rsw`, section 8.2.

### 5: Check it in the browser

The host page gains an open pop-up window and a closed one. The full text is Step 5 of plan `0028-rsw`, section 8.2. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter run check:pixels`

### 6: Run the package's tests

Expected: PASS. The full text is Step 6 of plan `0028-rsw`, section 8.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`

### 7: Commit

Message: `feat(kaleidoscope-converter): the pop-up window`. The full text is Step 7 of plan `0028-rsw`, section 8.2. Command: `git add packages/kaleidoscope-converter/src/parts/popupWindow.ts packages/kaleidoscope-converter/src/parts/popupWindow.test.ts packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/popupWindow.test.ts src/convert.test.ts test/fixtureReport.test.ts
- [ ] The converter turns a scheme's pop-up window into rules for `classicyWindowPopup`: its frame, its tab and its two corner pictures.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 8.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/popupWindow.ts` - New: The converter's pop-up window: the tab and the two corners.
- `packages/kaleidoscope-converter/src/parts/popupWindow.test.ts` - New: The tests of section 8.2.
- `packages/kaleidoscope-converter/src/parts.ts` - Changed: The converter's part table: the two window rows get their kinds.
- `packages/kaleidoscope-converter/src/sample.ts` - Changed: The converter's window sampling: the tab's cells kept.
- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - Changed: The converter's frame rules: a kind titled down the left.
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The converter's windows: the two new kinds.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - Changed: The Reference scheme's pinned report.
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
