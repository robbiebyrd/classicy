---
id: 0296-xsc
title: 'Kaleidoscope 6.2: Push buttons and bevel buttons'
purpose: Push buttons, the default ring and bevel buttons take the scheme's art.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:48.378Z"
updated: "2026-12-29T20:33:57.519Z"
started: "2026-12-29T18:16:49.181Z"
completed: "2026-12-29T20:33:47.300Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 30
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/buttons.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/parts/buttons.test.ts
      - packages/kaleidoscope-converter/src/parts/buttons.fallback.test.ts
  stories:
    - ["0295-nkc", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.2"]]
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

# Kaleidoscope 6.2: Push buttons and bevel buttons

## Problem Statement

The rows `button.push`, `button.default-ring` and the three sizes of bevel button need their converter, added to `PARTS`. The section was checked against `main` after the push button changed there (pull request 419): the converter leaves a push button's size to the core and to Platinum.

This story is section 6.2 of implementation plan `0026-dxy` ("Push buttons and bevel buttons"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's buttons in the scheme's windows.

## Steps

### 1: Write the failing tests

On the fixture. The full text is Step 1 of plan `0026-dxy`, section 6.2.

### 2: Run them and see them fail

Expected: FAIL, `convertButtons` is not exported. The full text is Step 2 of plan `0026-dxy`, section 6.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/buttons.test.ts src/parts/buttons.fallback.test.ts`

### 3: Implement the push button and its ring

Compose each state at 80 by 20, 121 by 20 and 80 by 33, and check at 97 by 27. The full text is Step 3 of plan `0026-dxy`, section 6.2.

### 4: Implement the bevel buttons

The base selector is Platinum's: `button.classicyBevelButton:not(.classicyHelpButton, .classicyApplicationSwitcherButton, .classicyControlStripModule)`. The full text is Step 4 of plan `0026-dxy`, section 6.2.

### 5: Run the tests and see them pass

Expected: PASS. The full text is Step 5 of plan `0026-dxy`, section 6.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/buttons.test.ts src/parts/buttons.fallback.test.ts`

### 6: Show the part on the host's controls page and run the pixel check

Add each state the rows list to the controls page, with its `data-check`. The full text is Step 6 of plan `0026-dxy`, section 6.2. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part button.push --part button.default-ring --part bevel-button.small --part bevel-button.normal --part bevel-button.large`

### 7: Commit

Message: `feat(kaleidoscope): push buttons, the default ring and bevel buttons`. The full text is Step 7 of plan `0026-dxy`, section 6.2. Command: `git add packages/kaleidoscope-converter/src/parts/buttons.ts packages/kaleidoscope-converter/src/parts/buttons.test.ts packages/kaleidoscope-converter/src/parts/buttons.fallback.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/buttons.test.ts src/parts/buttons.fallback.test.ts
- [x] Push buttons, the default ring and bevel buttons take the scheme's art.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/buttons.ts` - New: Push buttons, the default ring and bevel buttons
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/buttons.test.ts` - Tests
- `packages/kaleidoscope-converter/src/parts/buttons.fallback.test.ts` - Tests

## Work Log

### 2026-12-29T20:33:57.518Z - 6.2 built: convertButtons and BUTTON_ROWS in src/parts/buttons.ts, added to PARTS; commits a1f7282365 and eea39f7cd4, with 5.1 merged at 4f3ea99ac3. On the fixture button.push, button.default-ring (checked at 97x27), bevel-button.small and bevel-button.normal (83x33) are exact with 0 different pixels, and bevel-button.large is unchecked. Pixel check: 23 states, 0 different in Chromium and in Firefox 1555; leak finder: nothing to reset. Deviations: a mask on the ring for its clear corner pixels (9 pixels differed without it); a margin of the border width beside inset -4px; position: relative leaves out the file dialog's default button; the button is cut by the composition's room; Platinum's ring is kept around the scheme's button when the scheme has none; a ring without a button and a part without its normal or off form are not-converted; a borrowed form makes an unchecked part approximate; two extra rules (dimmed children's color, children's image-rendering); pickForm not used; host main.tsx unchanged because 5.1 already shows the states. After review: 6.2 review fixes, commit 41f1a2f8b9 (tests only, buttons.ts unchanged): the bevel models of the small and normal size equal composeBevelButton in all six states at 83x33; each size asks only for its own set (24 calls each); removing one form changes only its own state's rule, for the push button, the ring and the three bevel sizes. Seven deliberate mistakes in buttons.ts, among them the reviewer's four, each failed 1 to 4 tests. Validation 37 passed (was 23).
