---
id: 0295-nkc
title: 'Kaleidoscope 6.1: The nine-slice, the strip and the sprite'
purpose: 'Three models draw controls: the nine-slice, the strip and the sprite, each with its drawing, its check and its CSS.'
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:47.188Z"
updated: "2026-12-29T20:33:31.112Z"
started: "2026-12-29T17:32:09.344Z"
completed: "2026-12-29T20:33:19.998Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 29
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/models/slice.ts
      - packages/kaleidoscope-converter/src/models/strip.ts
      - packages/kaleidoscope-converter/src/emit/controlCss.ts
      - packages/kaleidoscope-converter/src/check.ts
      - packages/kaleidoscope-converter/src/models/slice.test.ts
      - packages/kaleidoscope-converter/src/models/strip.test.ts
      - packages/kaleidoscope-converter/src/emit/controlCss.test.ts
      - packages/kaleidoscope-converter/src/check.test.ts
  stories:
    - ["0292-ya2", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.1"]]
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

# Kaleidoscope 6.1: The nine-slice, the strip and the sprite

## Problem Statement

Controls are not window frames. A button stretches from a nine-slice, a track is a strip, and a check box is a sprite. Each needs a model fitted from Scriptoscope's drawings or from the element's own slice record, a drawing in memory, a check against Scriptoscope, and the CSS that draws it.

This story is section 6.1 of implementation plan `0026-dxy` ("The nine-slice, the strip and the sprite"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** No control could be converted.

## Steps

### 1: Write the failing model tests

On art drawn in the test. The full text is Step 1 of plan `0026-dxy`, section 6.1.

### 2: Write the failing CSS tests

`controlCss.test.ts`: `rule(scope, ".a", ["b: c", "d: e"])` is `<scope> .a { b: c; d: e }` and a line break. The full text is Step 2 of plan `0026-dxy`, section 6.1.

### 3: Run them and see them fail

Expected: FAIL, the modules do not exist. The full text is Step 3 of plan `0026-dxy`, section 6.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/slice.test.ts src/models/strip.test.ts src/emit/controlCss.test.ts src/check.test.ts`

### 4: Implement them

`fitNineSlice`: the left inset is the count of leading columns equal in `a` and `wider`, the right inset the count of trailing ones, top and bottom likewise from `a` and `taller`; when the two meet, both give way until one column or row is left between them. The full text is Step 4 of plan `0026-dxy`, section 6.1.

### 5: Run them and see them pass

Expected: PASS, four files. The full text is Step 5 of plan `0026-dxy`, section 6.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/slice.test.ts src/models/strip.test.ts src/emit/controlCss.test.ts src/check.test.ts`

### 6: Commit

Message: `feat(kaleidoscope): nine-slice, strip and sprite models`. The full text is Step 6 of plan `0026-dxy`, section 6.1. Command: `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/emit/controlCss.ts packages/kaleidoscope-converter/src/emit/controlCss.test.ts packages/kaleidoscope-converter/src/check.ts packages/kaleidoscope-converter/src/check.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models src/emit/controlCss.test.ts src/check.test.ts
- [x] Three models draw controls: the nine-slice, the strip and the sprite, each with its drawing, its check and its CSS.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/models/slice.ts` - New: The nine-slice model
- `packages/kaleidoscope-converter/src/models/strip.ts` - New: The strip model and sprite placement
- `packages/kaleidoscope-converter/src/emit/controlCss.ts` - New: Rule, nine-slice and sprite declarations for controls
- `packages/kaleidoscope-converter/src/check.ts` - Changed: Stage 5: a model's drawing against Scriptoscope's
- `packages/kaleidoscope-converter/src/models/slice.test.ts` - Tests
- `packages/kaleidoscope-converter/src/models/strip.test.ts` - Tests
- `packages/kaleidoscope-converter/src/emit/controlCss.test.ts` - Tests
- `packages/kaleidoscope-converter/src/check.test.ts` - Tests

## Work Log

### 2026-12-29T20:33:31.112Z - Built the nine-slice, strip and sprite models with their drawings, checks and CSS in 594e0682ac, after 5.1's fills module in its own commit 650207081e. Reference scheme: push button (3 states) and small and normal bevel buttons (5 states each) exact, 0 pixels different at 97x27 and 83x33; scroll thumb placed with 0 different; 48 fills and 360 nine-slices in Chromium equal the model. Deviations: a stretched fill takes the first step at an exact tie (324 of 324 ties in Chromium 143, Chromium 156 and Firefox 157), not floor((x + 0.5) * period / length); insets come from the shortest art that draws the compositions, with the plan's column counts as upper limits; the fitted image is that art; fillLayer has an optional place argument; rule scopes every selector of a list; helper exports added to fills.ts and slice.ts. tsc reports only the expected missing ./emit/frameCss.ts.
