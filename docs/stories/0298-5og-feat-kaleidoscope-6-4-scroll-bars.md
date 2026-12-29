---
id: 0298-5og
title: 'Kaleidoscope 6.4: Scroll bars'
purpose: Scroll bars take the scheme's art and thickness.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:49.620Z"
updated: "2026-12-29T20:58:03.681Z"
started: "2026-12-29T18:17:02.582Z"
completed: "2026-12-29T20:58:00.932Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 32
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/scrollBars.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/parts/scrollBars.test.ts
  stories:
    - ["0295-nkc", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.4"]]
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

# Kaleidoscope 6.4: Scroll bars

## Problem Statement

The horizontal and the vertical scroll bar need their converter, which also gives the theme the bar's thickness. The scheme's small forms are reported as unused: the core draws one thickness.

This story is section 6.4 of implementation plan `0026-dxy` ("Scroll bars"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's scroll bars in the scheme's windows.

## Steps

### 1: Write the failing tests

On the fixture. The full text is Step 1 of plan `0026-dxy`, section 6.4.

### 2: Run them and see them fail

Expected: FAIL, `convertScrollBars` is not exported. The full text is Step 2 of plan `0026-dxy`, section 6.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts`

### 3: Implement the bars

A strip is an arrow, the track and the other arrow: its two ends are squares of the bar's thickness. The full text is Step 3 of plan `0026-dxy`, section 6.4.

### 4: Run the tests and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 6.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts`

### 5: Show the part on the host's controls page and run the pixel check

Add each state the rows list to the controls page, with its `data-check`. The full text is Step 5 of plan `0026-dxy`, section 6.4. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part scroll-bar.horizontal --part scroll-bar.vertical`

### 6: Commit

Message: `feat(kaleidoscope): scroll bars`. The full text is Step 6 of plan `0026-dxy`, section 6.4. Command: `git add packages/kaleidoscope-converter/src/parts/scrollBars.ts packages/kaleidoscope-converter/src/parts/scrollBars.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts
- [x] Scroll bars take the scheme's art and thickness.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/scrollBars.ts` - New: Scroll bars
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/scrollBars.test.ts` - Tests

## Work Log

### 2026-12-29T20:58:03.681Z - Built src/parts/scrollBars.ts (SCROLL_BAR_ROWS, convertScrollBars, in PARTS) in 92653feafb and the pixel check states in 345813ee95. Fixture: both bars exact, 0 different pixels in 8 compositions at 120 and 201; scrollbarSize 16, thumb fixed at 23px; the ghost, double-headed and small forms the scheme has are reported as unused. checkPixels in Chromium: 6 states of each bar, 1920 pixels each, 0 different; findLeaks lists 0. Deviations: the fixture's track middle is one pixel, so its fill is solid, and tiling is tested on a changed art; the states are named pressedUp and pressedDown, with no separate thumb state; the host page sets the 16px thickness itself until 7.1; the page rests the thumb one pixel inside Kaleidoscope's place at each end (16 and 81, not 15 and 82, at length 120); a bar without a normal strip or a thumb is not converted. After review: 6.4 review fix, 74f4fe9149: scroll bar art shorter than two arrows and a middle (31 or 32 pixels) was reported exact but drawn with 15-pixel arrows in 16-pixel boxes, up to 150 different pixels in a state; the arrows are now cut as squares from the drawn strip, and the rules, the model and the check share the pieces. Browser check: 0 different in 6 states of both bars for 30, 31, 32 and 33 pixel art; 31 and 32 are exact. Tests now protect the compositions' values and the ids of the unused forms. Section tests 28 passed, package 383 passed, tsc clean. Limit: an even-length short art with two unlike middle columns is reported approximate.
