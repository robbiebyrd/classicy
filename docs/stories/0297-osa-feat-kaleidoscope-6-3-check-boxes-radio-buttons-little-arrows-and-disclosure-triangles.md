---
id: 0297-osa
title: 'Kaleidoscope 6.3: Check boxes, radio buttons, little arrows and disclosure triangles'
purpose: Check boxes, radio buttons, little arrows and disclosure triangles take the scheme's art, with the triangle's turning frames and the inactive forms.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:48.899Z"
updated: "2026-12-29T20:43:28.277Z"
started: "2026-12-29T18:17:19.237Z"
completed: "2026-12-29T20:43:25.830Z"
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

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts
- [x] Check boxes, radio buttons, little arrows and disclosure triangles take the scheme's art, with the triangle's turning frames and the inactive forms.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/smallControls.ts` - New: Check boxes, radio buttons, little arrows and disclosure triangles
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/smallControls.test.ts` - Tests

## Work Log

### 2026-12-29T20:43:28.277Z - Built src/parts/smallControls.ts (check boxes, X check box, radio buttons, little arrows, disclosure triangles) in 43410ae4f1 and the host page's radio groups in 50b023288e, after merging 5.1 (86d48be65c). 16 tests, seen to fail first for the missing module; 15 deliberate mistakes each failed a test. Fixture: checkbox, radio, little-arrows and disclosure exact, checkbox.alternate not-converted. Pixel check in Chromium: 28 states, 0 different, rc 0. Firefox 157: rc 1, four pressed forms differ because the browser under Playwright sets no :active; 0 different with a new page for each press. The triangle's frames play on a mouse click in both engines (0, -12, -24, -36, -48 pixels and back), not when a triangle is first drawn open; @property is honored inside the layer block. Deviations: the radio's outline goes after a click and stays for the keyboard; list margin 1px 3px 2px 3px so rows stay 19 pixels; box-sizing and flex-shrink in the reset; pixelated sprites; one box for all forms of a part; an incomplete set of frames is approximate; 10 leak-finder lines left because they paint nothing. After review: Review fixes for 6.3 in 893e5ee9e: a pressed little arrow no longer blanks the other one. The scheme's pressed pictures (-10046, -10045) hold only the pressed half, so each is laid over the normal picture; the Chromium pixel check now compares 293 pixels in both pressed states (152 before), 0 different. Tests added for the mixed-over-checked order, the X check box's reset, the borrowed forms of the arrows, triangle and X check box, and a turning frame that sizes the box; 28 tests pass. Firefox not rerun.
