---
id: 0277-lm1
title: 'Kaleidoscope 2.3: Pixels'
purpose: One module holds the image type and the pixel operations every later stage uses.
type: feat
status: pending
priority: "3"
effort: S
created: "2026-12-29T03:59:20.607Z"
updated: "2026-12-29T03:59:20.607Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 11
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/pixels.ts
      - packages/kaleidoscope-converter/src/pixels.test.ts
  stories:
    - ["0275-pp9", "depends"]
  plans:
    - ["0026-dxy", "included", ["2.3"]]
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
---

# Kaleidoscope 2.3: Pixels

## Problem Statement

The converter cuts, draws and compares pictures in memory. It needs one `Image` type (RGBA, rows from the top), a cap on an image's size, and the functions that create, copy, crop, paste and compare images and encode them as PNG and as data URIs.

This story is section 2.3 of implementation plan `0026-dxy` ("Pixels"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** Each later stage would carry its own image code, and an oversized picture would not be refused in one place.

## Steps

### 1: Write the failing tests

`it("clips a crop to the image")`: a crop of a 4 by 2 image at `{ x: -1, y: 0, w: 3, h: 1 }` is 2 wide. The full text is Step 1 of plan `0026-dxy`, section 2.3.

### 2: Run them and see them fail

Expected: FAIL, the module does not exist. The full text is Step 2 of plan `0026-dxy`, section 2.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/pixels.test.ts`

### 3: Implement the module

Relative imports in this package end in `.ts`; `pngjs` is imported as `import { PNG } from "pngjs"`, as `bin/check-dialog-rings.ts` does. The full text is Step 3 of plan `0026-dxy`, section 2.3.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 2.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/pixels.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): images, crops, pixel counts and PNG output`. The full text is Step 5 of plan `0026-dxy`, section 2.3. Command: `git add packages/kaleidoscope-converter/src/pixels.ts packages/kaleidoscope-converter/src/pixels.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/pixels.test.ts
- [ ] One module holds the image type and the pixel operations every later stage uses.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/pixels.ts` - New: `Image`, crop, paste, compare, and PNG encoding
- `packages/kaleidoscope-converter/src/pixels.test.ts` - Tests

## Work Log
