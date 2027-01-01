---
id: 0267-nmt
title: 'Kaleidoscope 1.1: A resize inset per axis, and the offset of a grab'
purpose: A resize can keep a different inset on each axis, and the core can compute how far the pointer was from a window's corner when its grow box was pressed.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T03:58:44.351Z"
updated: "2026-12-29T13:29:38.256Z"
started: "2026-12-29T13:08:08.162Z"
completed: "2026-12-29T13:29:38.256Z"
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

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts
- [x] A resize can keep a different inset on each axis, and the core can compute how far the pointer was from a window's corner when its grow box was pressed.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts` - Changed: The resize inset as one number or a pair, and `computeClassicyWindowGrabOffset`
- `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts` - Tests

## Work Log

### 2026-12-29T13:29:36.002Z - Built section 1.1 in f3b69f2fd: `computeClassicyWindowResize` takes one inset or a pair `[x, y]`, and the new exported `computeClassicyWindowGrabOffset` gives the offset of a grab. Tests: 8 failed first (function not exported, NaN for a pair), then 71 of 71 passed with the 63 existing ones unchanged; tsc and build:source pass. Measured: offset [-2, -39] and size [345, 231], as the plan gives; in the example app a Platinum window's grow by (-40, -30) went from 425 x 300 to 387 x 268, so the default inset of 5 is unchanged. No plan value was corrected; the corner logic is shared through an unexported helper, `growBoxFlips`.
