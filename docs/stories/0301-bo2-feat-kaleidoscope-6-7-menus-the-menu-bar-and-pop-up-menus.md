---
id: 0301-bo2
title: 'Kaleidoscope 6.7: Menus, the menu bar and pop-up menus'
purpose: Menus, the menu bar and pop-up menus take the scheme's art, and are reported as unchecked.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T03:59:55.278Z"
updated: "2026-12-29T18:17:34.145Z"
started: "2026-12-29T18:17:34.145Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 35
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/menus.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/parts/menus.test.ts
  stories:
    - ["0295-nkc", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.7"]]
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

# Kaleidoscope 6.7: Menus, the menu bar and pop-up menus

## Problem Statement

The rows `menu-bar`, `menu`, `menu.solo` and `popup-menu` need their converter. Scriptoscope has no drawing to check them against, so each is reported as `unchecked`. The section was checked against `main` after the pop-up menu changed there (pull request 419): the reset also clears the second drawing of an open indicator.

This story is section 6.7 of implementation plan `0026-dxy` ("Menus, the menu bar and pop-up menus"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's menus.

## Steps

### 1: Write the failing tests

On the fixture. The full text is Step 1 of plan `0026-dxy`, section 6.7.

### 2: Run them and see them fail

Expected: FAIL, `convertMenus` is not exported. The full text is Step 2 of plan `0026-dxy`, section 6.7. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/menus.test.ts`

### 3: Implement the menus and the pop-up menu

Menu text keeps Platinum's font and takes its color from the background element's text sample; a disabled item keeps Platinum's dimming. The full text is Step 3 of plan `0026-dxy`, section 6.7.

### 4: Run the tests and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 6.7. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/menus.test.ts`

### 5: Show the part on the host's controls page and run the pixel check

Add each state the rows list to the controls page, with its `data-check`. The full text is Step 5 of plan `0026-dxy`, section 6.7. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part menu-bar --part menu --part menu.solo --part popup-menu`

### 6: Commit

Message: `feat(kaleidoscope): menus, the menu bar and pop-up menus`. The full text is Step 6 of plan `0026-dxy`, section 6.7. Command: `git add packages/kaleidoscope-converter/src/parts/menus.ts packages/kaleidoscope-converter/src/parts/menus.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/menus.test.ts
- [ ] Menus, the menu bar and pop-up menus take the scheme's art, and are reported as unchecked.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 6.7 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/menus.ts` - New: The menu bar, menus and the pop-up button
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/menus.test.ts` - Tests

## Work Log
