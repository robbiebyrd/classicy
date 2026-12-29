---
id: 0267-nmt
title: 'Kaleidoscope 1.1: A resize inset per axis, and the offset of a grab'
purpose: A resize can keep a different inset on each axis, and the core can compute how far the pointer was from a window's corner when its grow box was pressed.
type: feat
status: pending
priority: "3"
effort: S
created: "2026-12-29T03:58:44.351Z"
updated: "2026-12-29T05:17:08.662Z"
tags:
  - kaleidoscope
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 1
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts
  plans:
    - ["0026-dxy", "included", ["1.1"]]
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

# Kaleidoscope 1.1: A resize inset per axis, and the offset of a grab

## Problem Statement

On a resize the core puts the window's corner at a fixed inset from the pointer, the same on both axes. Where a package's grow box sits elsewhere or has another size, the window jumps when the grow box is pressed. `computeClassicyWindowResize` needs to take a pair of insets as well as one number, and the core needs a function that gives the offset of a grab.

This story is section 1.1 of implementation plan `0026-dxy` ("A resize inset per axis, and the offset of a grab"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The `resizeOffset` layout key of section 1.2 would have nothing to read, and a converted package's windows would jump at the start of every resize.

## Steps

### 1: Write the failing tests

In `ClassicyWindowResize.test.ts`, in two new `describe` blocks that share their own `rect = { left: 100, top: 100, right: 408, bottom: 345 }` and `chrome = [8, 45]`. The full text is Step 1 of plan `0026-dxy`, section 1.1.

### 2: Run them and see them fail

Expected: FAIL, `computeClassicyWindowGrabOffset` is not exported. The full text is Step 2 of plan `0026-dxy`, section 1.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`

### 3: Implement the pair and the offset

Inside the loop read `const inset = typeof fudge === "number" ? fudge : fudge[i]`. The full text is Step 3 of plan `0026-dxy`, section 1.1.

### 4: Run them and see them pass

Expected: PASS, the new tests and every test the file already had, unchanged. The full text is Step 4 of plan `0026-dxy`, section 1.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`

### 5: Commit

Message: `feat(window): a resize inset per axis and the offset of a grab`. The full text is Step 5 of plan `0026-dxy`, section 1.1. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts
- [ ] A resize can keep a different inset on each axis, and the core can compute how far the pointer was from a window's corner when its grow box was pressed.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 1.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts` - Changed: The resize inset as one number or a pair, and `computeClassicyWindowGrabOffset`
- `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts` - Tests

## Work Log
