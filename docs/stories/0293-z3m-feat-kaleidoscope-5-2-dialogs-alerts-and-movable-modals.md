---
id: 0293-z3m
title: 'Kaleidoscope 5.2: Dialogs, alerts and movable modals'
purpose: Dialogs, alerts and their movable forms convert exactly on the fixture.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T03:59:43.999Z"
updated: "2026-12-29T18:49:16.287Z"
started: "2026-12-29T18:49:16.287Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 27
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
    - ["0292-ya2", "depends"]
  plans:
    - ["0026-dxy", "included", ["5.2"]]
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

# Kaleidoscope 5.2: Dialogs, alerts and movable modals

## Problem Statement

After phase 4 only the document window is converted. The four modal rows (`window.movable-modal`, `window.dialog`, `window.alert` and `window.movable-alert`) need a second reset list in `frameRules`.

This story is section 5.2 of implementation plan `0026-dxy` ("Dialogs, alerts and movable modals"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's dialogs and alerts among the scheme's windows.

## Steps

### 1: Write the failing tests

`convert.test.ts`: `it("converts the four modal kinds of the fixture exactly")`: each of the four parts is `exact` with `differingPixels: 0`. The full text is Step 1 of plan `0026-dxy`, section 5.2.

### 2: Run them and see them fail

Expected: FAIL on the reset test; the statuses may already be exact. The full text is Step 2 of plan `0026-dxy`, section 5.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts`

### 3: Add the modal reset, then finish it from the page

A modal title bar never has a zoom box. The full text is Step 3 of plan `0026-dxy`, section 5.2. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --part window.dialog`

### 4: Run the tests and the pixel check

Expected: PASS, and 0 pixels different for the four parts in each state the core draws. The full text is Step 4 of plan `0026-dxy`, section 5.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part window.dialog --part window.alert --part window.movable-modal --part window.movable-alert`

### 5: Commit

Message: `feat(kaleidoscope): dialog, alert and movable modal frames`. The full text is Step 5 of plan `0026-dxy`, section 5.2. Command: `git add packages/kaleidoscope-converter/src/emit packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts
- [ ] Dialogs, alerts and their movable forms convert exactly on the fixture.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 5.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - Changed: The rules of one window kind and its grow box
- `packages/kaleidoscope-converter/src/parts/windows.ts` - Changed: The window rows converted
- `packages/kaleidoscope-converter/src/emit/frameCss.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
