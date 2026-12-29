---
id: 0335-ili
title: 'Core parts 8.1: The converter: the side-titled utility window'
purpose: The converter turns a scheme's side-titled utility window, open and collapsed, into rules for `classicyWindowUtilitySide`.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:07:06.182Z"
updated: "2026-12-29T06:07:06.182Z"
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
      - packages/kaleidoscope-converter/test/fixtureReport.test.ts
      - packages/kaleidoscope-converter/src/emit/frameCss.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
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
---

# Core parts 8.1: The converter: the side-titled utility window

## Problem Statement

Plan `0026-dxy` reports `window.utility-side` as not converted, because the core had no window to put it on. With section 4.1 built, the row needs its kind and the frame rules need a title group down the left edge.

This story is section 8.1 of implementation plan `0028-rsw` ("The converter: the side-titled utility window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A converted package would draw Platinum's side bar on a scheme's utility window.

## Steps

### 1: Read what Scriptoscope draws

In the installed `@khawkins98/scriptoscope` (its `dist/types`), read how `composeWindowChrome` draws the two window types and what `sampleWindow` returns for `side-floating-utility-window` on the Reference fixture: the insets (the left one is the bar), the title rectangle, the widgets' rectangles and which cells lie on the left edge. The full text is Step 1 of plan `0028-rsw`, section 8.1.

### 2: Write the failing tests

In `frameCss.test.ts`, on the fixture's model of the type. The full text is Step 2 of plan `0028-rsw`, section 8.1.

### 3: Run them and see them fail

Expected: FAIL: the row's `kind` is `null` and the part is `not-converted`. The full text is Step 3 of plan `0028-rsw`, section 8.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts test/fixtureReport.test.ts`

### 4: Convert the kind

Give the row its kind. The full text is Step 4 of plan `0028-rsw`, section 8.1.

### 5: Check it in the browser

In `scripts/host/main.tsx`, the page of windows gains a utility window with `titleBarSide="left"`, open and collapsed, so the pixel check of plan `0026-dxy`'s section 5.1 compares it with Scriptoscope's drawing. The full text is Step 5 of plan `0028-rsw`, section 8.1. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter run check:pixels`

### 6: Run the package's tests

Expected: PASS. The full text is Step 6 of plan `0028-rsw`, section 8.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`

### 7: Commit

Message: `feat(kaleidoscope-converter): the side-titled utility window`. The full text is Step 7 of plan `0028-rsw`, section 8.1. Command: `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/emit/frameCss.test.ts packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts test/fixtureReport.test.ts
- [ ] The converter turns a scheme's side-titled utility window, open and collapsed, into rules for `classicyWindowUtilitySide`.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 8.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts.ts` - Changed: The converter's part table: the two window rows get their kinds.
- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - Changed: The converter's frame rules: a kind titled down the left.
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The converter's windows: the two new kinds.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - Changed: The Reference scheme's pinned report.
- `packages/kaleidoscope-converter/src/emit/frameCss.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
