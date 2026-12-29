---
id: 0294-tae
title: 'Kaleidoscope 5.3: Utility windows and the grow boxes'
purpose: Utility windows and every window kind's grow box convert on the fixture.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T03:59:45.324Z"
updated: "2026-12-29T20:20:21.101Z"
started: "2026-12-29T20:20:21.101Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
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

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts
- [ ] Utility windows and every window kind's grow box convert on the fixture.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 5.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - Changed: The rules of one window kind and its grow box
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The window rows converted
- `packages/kaleidoscope-converter/src/emit/frameCss.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
