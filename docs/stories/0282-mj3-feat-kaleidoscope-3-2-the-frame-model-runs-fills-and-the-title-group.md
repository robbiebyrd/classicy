---
id: 0282-mj3
title: 'Kaleidoscope 3.2: The frame model: runs, fills and the title group'
purpose: A window frame is described by a model of runs, fills and a title group that CSS can draw at any size.
type: feat
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T03:59:27.220Z"
updated: "2026-12-29T16:51:01.715Z"
started: "2026-12-29T16:51:01.715Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 16
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/models/frame.ts
      - packages/kaleidoscope-converter/src/testing/syntheticFrame.ts
      - packages/kaleidoscope-converter/src/models/frame.test.ts
  stories:
    - ["0281-d1a", "depends"]
  plans:
    - ["0026-dxy", "included", ["3.2"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 3.2: The frame model: runs, fills and the title group

## Problem Statement

Scriptoscope draws a frame on a canvas at one size; a converted package must draw it with CSS at every size. `fitFrameState` turns the samples of section 3.1 into a model: for each side a lead run, a trail run and fills (solid, tiled, tiled from the end or stretched), and the title group of the title bar.

This story is section 3.2 of implementation plan `0026-dxy` ("The frame model: runs, fills and the title group"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** No window frame could be written as CSS.

## Steps

### 1: Write the synthetic frame builder and its own test

`syntheticSamples` lays the cells of each side out as Kaleidoscope does for the simple case: lead cells from the start, trail cells from the end, the title group centered over the free space with a half pixel floored, each grow cell filled by its `mode`. The full text is Step 1 of plan `0026-dxy`, section 3.2.

### 2: Write the failing model tests

One `it` per case, each on `syntheticSamples`. The full text is Step 2 of plan `0026-dxy`, section 3.2.

### 3: Run them and see them fail

Expected: FAIL, `fitFrameState` is not exported. The full text is Step 3 of plan `0026-dxy`, section 3.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 4: Implement classification and fill detection

A cell is `absent` (dropped) when its length is 0 in `a` and `b`; `plate` when its length differs between `a` and `wide` and not between `a` and `b`; `grow` when it differs between `a` and `b`; `lead` when its start is the same in `a` and `b`; `trail` when its distance from the side's end is the same; else `float`. The full text is Step 4 of plan `0026-dxy`, section 3.2.

### 5: Implement `fitFrameState`

Per side: strip the leading `lead` cells and the trailing `trail` cells; the rest is the middle. The full text is Step 5 of plan `0026-dxy`, section 3.2.

### 6: Run them and see them pass

Expected: PASS, every test in the file. The full text is Step 6 of plan `0026-dxy`, section 3.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 7: Commit

Message: `feat(kaleidoscope): fit a frame model to sampled windows`. The full text is Step 7 of plan `0026-dxy`, section 3.2. Command: `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/testing`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts
- [ ] A window frame is described by a model of runs, fills and a title group that CSS can draw at any size.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 3.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/models/frame.ts` - New: Stage 4 for windows: runs, fills, the title group, `fitWindow`
- `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` - New: Draws a frame in memory for the model tests
- `packages/kaleidoscope-converter/src/models/frame.test.ts` - Tests

## Work Log
