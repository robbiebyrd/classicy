---
id: 0299-gfu
title: 'Kaleidoscope 6.5: Sliders and progress bars'
purpose: Sliders and progress bars take the scheme's art, with the inactive progress bar.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:51.176Z"
updated: "2026-12-29T21:39:57.319Z"
started: "2026-12-29T19:18:23.014Z"
completed: "2026-12-29T21:39:55.435Z"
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

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts
- [x] Sliders and progress bars take the scheme's art, with the inactive progress bar.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/sliders.ts` - New: The six sliders
- `packages/kaleidoscope-converter/src/parts/progress.ts` - New: Progress bars, determinate and indeterminate
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/sliders.test.ts` - Tests
- `packages/kaleidoscope-converter/src/parts/progress.test.ts` - Tests

## Work Log

### 2026-12-29T21:39:57.319Z - 6.5 built: src/parts/sliders.ts (six sliders) and src/parts/progress.ts (progress, progress.indeterminate), both in PARTS; commits 9908e083e9 (parts and tests) and 14c7ed5dd7 (host page). Fixture: all eight parts exact, 0 different (sliders at 120 and 201; bars at 160 and 233, values 0 and 1, active and inactive, every step). Measured: thumb 15 along by 16 across, channel 8, rise 4, tick 1 by 4; bar 14 high, inset 3, fill tile 216 active and 6 inactive; indeterminate 8 steps in 1 s, inactive 2 steps in 0.25 s. checkPixels.ts for the eight parts: 0 different in Chromium and Firefox 1555, thumb on the channel at 0, 0.5 and 1. The startup bar lies in the package's scope and keeps 160 by 12 (probed with injected markup). Deviations: input 16 thick instead of Platinum's 19; vertical thumb box set to 16 by 15; channel ends stretched, not tiled; nondirectional sliders use the down or right ticks; pressed-track art not drawn; inset is the smaller of opposite sides over several lengths; bar height rule leaves out the startup bar; frame's middle row repeated for other bar heights, unchecked; both-states test mocks one composed pixel; host sliders 175 and 135 long with minimum, maximum and ghost states, and slider sizes set by the host until 7.1. After review: Review fixes for 6.5 in 05d96b989c: the sliders' pressed track is drawn under a press and on a highlighted slider, with or without a ghost; the input is channel + 2 x max(rise, 16 - channel - rise) thick (fixture 16, beos-r503 and 1984 slider.down 23), so the thumb is clear of the ticks; thumbRise is no longer compared between sliders; a progress frame that no one picture fits is drawn without its center, with the track on it (crayon-os 5021 to 0 different). Also fixed: Firefox drew the thumb one pixel off on odd channels. Deviations: the track lies on the frame, not under it, as Kaleidoscope draws it; sliceLayers added to src/emit/controlCss.ts. Page against model in Chromium and Firefox on five schemes: 0 different, but for 8 pixels of a pressed vertical windows-31 slider with a ghost (the core's rounding, not changed). checkPixels.ts on the fixture ran out of time (rc 124) with 0 different until then. Tests 46 passed, package 388 passed, tsc clean.
