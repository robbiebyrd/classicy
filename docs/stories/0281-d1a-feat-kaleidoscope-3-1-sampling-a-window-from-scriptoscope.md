---
id: 0281-d1a
title: 'Kaleidoscope 3.1: Sampling a window from Scriptoscope'
purpose: The converter gets Scriptoscope's drawings of a window kind at the sizes the frame model is fitted from.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:26.522Z"
updated: "2026-12-29T16:56:25.777Z"
started: "2026-12-29T16:42:39.866Z"
completed: "2026-12-29T16:56:25.777Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 15
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/sample.ts
      - packages/kaleidoscope-converter/src/sample.test.ts
  stories:
    - ["0278-amq", "depends"]
  plans:
    - ["0026-dxy", "included", ["3.1"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 3.1: Sampling a window from Scriptoscope

## Problem Statement

A frame's model is fitted from what Scriptoscope draws. `sampleWindow` composes a window type in one state at several content sizes, with its template, its cells, its title rect and its widgets, and says when a scheme uses Kaleidoscope's built-in frame or has no such window.

This story is section 3.1 of implementation plan `0026-dxy` ("Sampling a window from Scriptoscope"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The frame model of section 3.2 would have nothing to be fitted from.

## Steps

### 1: Write the failing tests

With the fixture read through `readScheme`. The full text is Step 1 of plan `0026-dxy`, section 3.1.

### 2: Run them and see them fail

Expected: FAIL, `sampleWindow` is not exported. The full text is Step 2 of plan `0026-dxy`, section 3.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/sample.test.ts`

### 3: Implement `sampleWindow`

The template is the asset at `type.chrome[state]`, as a `PixelBuffer`. The full text is Step 3 of plan `0026-dxy`, section 3.1.

### 4: Run them and see them pass

Expected: PASS, every test in the file. The full text is Step 4 of plan `0026-dxy`, section 3.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/sample.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): sample a window frame from Scriptoscope`. The full text is Step 5 of plan `0026-dxy`, section 3.1. Command: `git add packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/sample.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/sample.test.ts
- [x] The converter gets Scriptoscope's drawings of a window kind at the sizes the frame model is fitted from.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 3.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/sample.ts` - New: Stage 3 for windows: Scriptoscope's compositions of one window type
- `packages/kaleidoscope-converter/src/sample.test.ts` - Tests

## Work Log

### 2026-12-29T16:56:25.063Z - Built src/sample.ts (sampleWindow, FRAME_SIZES and the Cell, Composition and FrameSamples types) with 12 tests, commit a9f623c674. Measured on the fixture: the document window has 14 cells, insets 36/8/14/8 (top, right, bottom, left), is 316 by 250 at content 300 by 200, and its title rect is 60 wide, 90 with the wide title; a collapsed document window is 36 high with 8 cells. Deviations: placement lists are compared after widget and popup placements are left out; seven test cases beyond those named, two of them using a mocked compositor result.
