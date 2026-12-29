---
id: 0284-tg8
title: 'Kaleidoscope 3.4: Drawing a model and checking it against Scriptoscope'
purpose: A frame model is drawn in memory as the CSS will draw it, and compared with Scriptoscope's drawing at sizes it was not fitted from.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T03:59:30.036Z"
updated: "2026-12-29T17:13:19.205Z"
started: "2026-12-29T17:13:19.205Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 18
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/models/drawFrame.ts
      - packages/kaleidoscope-converter/src/check.ts
      - packages/kaleidoscope-converter/src/models/drawFrame.test.ts
      - packages/kaleidoscope-converter/src/check.test.ts
  stories:
    - ["0283-apb", "depends"]
  plans:
    - ["0026-dxy", "included", ["3.4"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 3.4: Drawing a model and checking it against Scriptoscope

## Problem Statement

A model fitted at a few sizes can be wrong at others. `drawFrameState` draws a model as the emitted CSS will, and `checkFrameState` composes Scriptoscope's drawing at four check sizes, masks the content area and the title text, and counts the pixels that differ.

This story is section 3.4 of implementation plan `0026-dxy` ("Drawing a model and checking it against Scriptoscope"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The report could not say whether a window is exact or approximate.

## Steps

### 1: Write the failing tests

`drawFrame.test.ts`: `it("draws a synthetic frame it was fitted from, at the fitted size")` (0 differing pixels against `samples.a.image` outside the content and title rects) and `it("draws it at a size it was not fitted from")` (0 against `syntheticSamples(spec)` rebuilt at 405 by 300). The full text is Step 1 of plan `0026-dxy`, section 3.4.

### 2: Run them and see them fail

Expected: FAIL, `drawFrameState` is not exported. The full text is Step 2 of plan `0026-dxy`, section 3.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/drawFrame.test.ts src/check.test.ts`

### 3: Implement `drawFrameState` to the rules the CSS follows

These rules are the contract between this function and 3.6, and each is a line of that section's CSS. The full text is Step 3 of plan `0026-dxy`, section 3.4.

### 4: Implement `checkFrameState`

A model whose side has `approximate` set is reported as approximate with that reason whatever the pixel count. The full text is Step 4 of plan `0026-dxy`, section 3.4.

### 5: Run them and see them pass

Expected: PASS, both files. The full text is Step 5 of plan `0026-dxy`, section 3.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/drawFrame.test.ts src/check.test.ts`

### 6: Commit

Message: `feat(kaleidoscope): check a frame model against Scriptoscope`. The full text is Step 6 of plan `0026-dxy`, section 3.4. Command: `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/check.ts packages/kaleidoscope-converter/src/check.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/drawFrame.test.ts src/check.test.ts
- [ ] A frame model is drawn in memory as the CSS will draw it, and compared with Scriptoscope's drawing at sizes it was not fitted from.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 3.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/models/drawFrame.ts` - New: A frame model drawn as the CSS draws it
- `packages/kaleidoscope-converter/src/check.ts` - New: Stage 5: a model's drawing against Scriptoscope's
- `packages/kaleidoscope-converter/src/models/drawFrame.test.ts` - Tests
- `packages/kaleidoscope-converter/src/check.test.ts` - Tests

## Work Log
