---
id: 0294-tae
title: 'Kaleidoscope 5.3: Utility windows and the grow boxes'
purpose: Utility windows and every window kind's grow box convert on the fixture.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:45.324Z"
updated: "2026-12-29T21:54:19.719Z"
started: "2026-12-29T20:20:21.101Z"
completed: "2026-12-29T21:54:17.844Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 28
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/emit/frameCss.ts
      - packages/kaleidoscope-converter/src/parts/windows.ts
      - packages/kaleidoscope-converter/src/emit/frameCss.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
  stories:
    - ["0293-z3m", "depends"]
  plans:
    - ["0026-dxy", "included", ["5.3"]]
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

# Kaleidoscope 5.3: Utility windows and the grow boxes

## Problem Statement

The titled utility window, with its collapsed form, and the grow boxes are not converted yet. A grow box is a sprite, so it needs no check; it gets its own report part, `<part>.grow-box`.

This story is section 5.3 of implementation plan `0026-dxy` ("Utility windows and the grow boxes"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's utility windows and grow boxes.

## Steps

### 1: Write the failing tests

`convert.test.ts`: `it("converts the titled utility window exactly")`. The full text is Step 1 of plan `0026-dxy`, section 5.3.

### 2: Run them and see them fail

Expected: FAIL, `growBoxRules` is not exported. The full text is Step 2 of plan `0026-dxy`, section 5.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts`

### 3: Implement the grow box and finish the utility kinds

Scriptoscope's window composition leaves the content area clear, so the grow box's place is not checked against it: it is the content area's bottom right corner, where Mac OS drew it. The full text is Step 3 of plan `0026-dxy`, section 5.3. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --part window.utility-titled`

### 4: Run the tests and the whole pixel check

Expected: PASS; every window part of the fixture at 0 pixels different; the grow box gesture still exact. The full text is Step 4 of plan `0026-dxy`, section 5.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts`

### 5: Commit

Message: `feat(kaleidoscope): utility window frames and grow boxes`. The full text is Step 5 of plan `0026-dxy`, section 5.3. Command: `git add packages/kaleidoscope-converter/src/emit packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts
- [x] Utility windows and every window kind's grow box convert on the fixture.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 5.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - Changed: The rules of one window kind and its grow box
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The window rows converted
- `packages/kaleidoscope-converter/src/emit/frameCss.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log

### 2026-12-29T21:54:19.719Z - Built growBoxRules, a `<part>.grow-box` report part per converted row with a grow box, and the utility kinds' contents, bar and title rules; commit 83c775ada1b22c01468b777e306d007aa22f483c. Tests: 11 failed first, then 68 passed (340 in the package). Chromium pixel check: utility-titled active went from 24612 different pixels to 0, all window parts 0, the grow by (45, 31) exact; Firefox not run. Grow box art 16x16 at right 8px, bottom 14px on the fixture. Deviations: checkPixels.ts also changed; the utility shots use the even title "Untitled folder", since "Untitled" (47px) shows 5.2's open odd-title defect (426 pixels at 200 and 640 wide); Platinum's box is moved to the content's corner where a scheme has none; small system font and top alignment for the utility title; min-height and min-width 0 on the utility bar; a height for contents under a header; approximate reasons for missing active art and for a built-in frame. After review: Review fix 73e67b2334: convert.test.ts now checks that the grow box rules of window.document and window.movable-modal reach the converted package's reset and scheme layers with the scheme's art (right 8px, bottom 14px, 16x16). With the growBoxRules call removed: 2 failed, 70 passed; as committed: 72 passed. Tests only, no library change, no deviations.
