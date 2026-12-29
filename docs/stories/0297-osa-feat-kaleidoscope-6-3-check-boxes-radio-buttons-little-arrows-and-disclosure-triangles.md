---
id: 0297-osa
title: 'Kaleidoscope 6.3: Check boxes, radio buttons, little arrows and disclosure triangles'
purpose: Check boxes, radio buttons, little arrows and disclosure triangles take the scheme's art, with the triangle's turning frames and the inactive forms.
type: feat
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T03:59:48.899Z"
updated: "2026-12-29T18:17:19.237Z"
started: "2026-12-29T18:17:19.237Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 31
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/smallControls.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/parts/smallControls.test.ts
  stories:
    - ["0295-nkc", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.3"]]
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

# Kaleidoscope 6.3: Check boxes, radio buttons, little arrows and disclosure triangles

## Problem Statement

These controls are sprites, so each is exact whenever the scheme has its art. The disclosure triangle also steps through the scheme's turning frames when it opens and closes, and the triangles show their inactive form in an inactive window: the owner approved both on 2026-12-29.

This story is section 6.3 of implementation plan `0026-dxy` ("Check boxes, radio buttons, little arrows and disclosure triangles"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's small controls.

## Steps

### 1: Write the failing tests

On the fixture. The full text is Step 1 of plan `0026-dxy`, section 6.3.

### 2: Run them and see them fail

Expected: FAIL, `convertSmallControls` is not exported. The full text is Step 2 of plan `0026-dxy`, section 6.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts`

### 3: Implement the four parts

The triangle classes for the left, up and down forms keep Platinum's drawing: Kaleidoscope has art for the right-pointing and the down-pointing triangle only. The full text is Step 3 of plan `0026-dxy`, section 6.3.

### 4: Run the tests and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 6.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts`

### 5: Show the part on the host's controls page and run the pixel check

Add each state the rows list to the controls page, with its `data-check`. The full text is Step 5 of plan `0026-dxy`, section 6.3. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part checkbox --part checkbox.alternate --part radio --part little-arrows --part disclosure`

### 6: Commit

Message: `feat(kaleidoscope): check boxes, radio buttons, little arrows and disclosure triangles`. The full text is Step 6 of plan `0026-dxy`, section 6.3. Command: `git add packages/kaleidoscope-converter/src/parts/smallControls.ts packages/kaleidoscope-converter/src/parts/smallControls.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts
- [ ] Check boxes, radio buttons, little arrows and disclosure triangles take the scheme's art, with the triangle's turning frames and the inactive forms.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 6.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/smallControls.ts` - New: Check boxes, radio buttons, little arrows and disclosure triangles
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/smallControls.test.ts` - Tests

## Work Log
