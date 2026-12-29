---
id: 0299-gfu
title: 'Kaleidoscope 6.5: Sliders and progress bars'
purpose: Sliders and progress bars take the scheme's art, with the inactive progress bar.
type: feat
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T03:59:51.176Z"
updated: "2026-12-29T19:18:23.014Z"
started: "2026-12-29T19:18:23.014Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 33
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/sliders.ts
      - packages/kaleidoscope-converter/src/parts/progress.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/parts/sliders.test.ts
      - packages/kaleidoscope-converter/src/parts/progress.test.ts
  stories:
    - ["0298-5og", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.5"]]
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

# Kaleidoscope 6.5: Sliders and progress bars

## Problem Statement

The six slider rows and the two progress rows (determinate and indeterminate) need their converters and their measurements. The inactive progress bar is drawn in an inactive window, as the owner approved on 2026-12-29.

This story is section 6.5 of implementation plan `0026-dxy` ("Sliders and progress bars"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's sliders and progress bars.

## Steps

### 1: Write the failing slider tests

On the fixture. The full text is Step 1 of plan `0026-dxy`, section 6.5.

### 2: Write the failing progress tests

`it("converts the progress bar exactly")`: checked at the lengths 160 and 233 and the values 0 and 1. The full text is Step 2 of plan `0026-dxy`, section 6.5.

### 3: Run them and see them fail

Expected: FAIL, the modules do not exist. The full text is Step 3 of plan `0026-dxy`, section 6.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts`

### 4: Implement the sliders

The track is a nine-slice fitted from compositions made at three lengths with the thumb's cells cleared. The full text is Step 4 of plan `0026-dxy`, section 6.5.

### 5: Implement the progress bars

The frame is fitted from compositions at the value 0; the fill's origin in a composition at the value 1 gives the inset. The full text is Step 5 of plan `0026-dxy`, section 6.5.

### 6: Run the tests and see them pass

Expected: PASS, both files. The full text is Step 6 of plan `0026-dxy`, section 6.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts`

### 7: Show both on the controls page and run the pixel check

As in 6.2. The full text is Step 7 of plan `0026-dxy`, section 6.5. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part slider.horizontal --part slider.vertical --part slider.down --part slider.up --part slider.right --part slider.left --part progress --part progress.indeterminate`

### 8: Commit

Message: `feat(kaleidoscope): sliders and progress bars`. The full text is Step 8 of plan `0026-dxy`, section 6.5. Command: `git add packages/kaleidoscope-converter/src/parts packages/kaleidoscope-converter/scripts/host/main.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts
- [ ] Sliders and progress bars take the scheme's art, with the inactive progress bar.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 6.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/sliders.ts` - New: The six sliders
- `packages/kaleidoscope-converter/src/parts/progress.ts` - New: Progress bars, determinate and indeterminate
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/sliders.test.ts` - Tests
- `packages/kaleidoscope-converter/src/parts/progress.test.ts` - Tests

## Work Log
