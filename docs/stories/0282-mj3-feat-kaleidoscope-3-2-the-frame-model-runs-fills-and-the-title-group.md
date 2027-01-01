---
id: 0282-mj3
title: 'Kaleidoscope 3.2: The frame model: runs, fills and the title group'
purpose: A window frame is described by a model of runs, fills and a title group that CSS can draw at any size.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:27.220Z"
updated: "2026-12-29T17:11:23.129Z"
started: "2026-12-29T16:51:01.715Z"
completed: "2026-12-29T17:11:23.129Z"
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

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts
- [x] A window frame is described by a model of runs, fills and a title group that CSS can draw at any size.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 3.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/models/frame.ts` - New: Stage 4 for windows: runs, fills, the title group, `fitWindow`
- `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` - New: Draws a frame in memory for the model tests
- `packages/kaleidoscope-converter/src/models/frame.test.ts` - Tests

## Work Log

### 2026-12-29T17:11:20.473Z - Built the frame model (fitFrameState, classifyCells, fillMode) and the synthetic frame builder, commit 2037f38536; 28 tests pass, seen failing first (module missing). Measured on the Reference scheme: every window type fits in both states with no approximate side; document window lead 78, trail 66, tile-end 8 before and tile 8 after the title, caps 5 and 5, lean -12, bottom 8 / tile 16 / 18, sides solid; titled utility window 58 and 48, lean -10; dialog and alert top 8 / tile 117 / 8 with no title. Deviations: a cap that a wider title moves is float; the fill mode must match in all four samples, not only in a; a one-pixel fill is solid only when its pixels match; a title with no grower after it is approximate; pieces are clipped to their side's strip and fills to its thickness; a control box that follows neither end makes the top side approximate.
