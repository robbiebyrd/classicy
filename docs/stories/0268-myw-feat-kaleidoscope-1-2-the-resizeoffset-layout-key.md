---
id: 0268-myw
title: 'Kaleidoscope 1.2: The `resizeOffset` layout key'
purpose: A package can set `layout.window.resizeOffset` to `"grab"`, so that a window keeps the pointer's own distance from its corner through a resize; absent, nothing changes.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:08.701Z"
updated: "2026-12-29T14:46:57.898Z"
started: "2026-12-29T13:21:11.099Z"
completed: "2026-12-29T14:46:57.898Z"
tags:
  - kaleidoscope
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 2
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/Appearance/ClassicyAppearancePackage.ts
      - src/Appearance/ClassicyAppearancePackageSchema.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/Appearance/ClassicyAppearancePackageSchema.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx
  stories:
    - ["0267-nmt", "depends"]
  plans:
    - ["0026-dxy", "included", ["1.2"]]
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

# Kaleidoscope 1.2: The `resizeOffset` layout key

## Problem Statement

A package has no way to ask for a resize that follows the place where the grow box was pressed. The layout type and its strict schema need the optional key `resizeOffset` (`"inset"` or `"grab"`), and `ClassicyWindow.tsx` needs to read it when a grow box is pressed.

This story is section 1.2 of implementation plan `0026-dxy` ("The `resizeOffset` layout key"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package's windows jump when a resize starts. Absent, the key keeps today's behavior, so Platinum, System 7 and Windows 98 do not change.

## Steps

### 1: Write the failing tests

Schema, in `ClassicyAppearancePackageSchema.test.ts`, on the file's own fixture, `platinumShaped()`, parsed with `ClassicyAppearancePackageSchema`: `it("accepts window.resizeOffset and refuses another value")`: `"grab"` and `"inset"` parse and keep the key; `"pointer"` fails with an issue whose path is `["layout", "window", "resizeOffset"]`. The full text is Step 1 of plan `0026-dxy`, section 1.2.

### 2: Run them and see them fail

Expected: FAIL: the schema drops the unknown key, and the moving half of the grab test stores the size plus the inset. The full text is Step 2 of plan `0026-dxy`, section 1.2. Command: `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx`

### 3: Add the key to the type and the schema

In `ClassicyAppearancePackage.ts`, after `dragFeedback`, with a doc comment that says what each value does and that an absent key is `"inset"`. The full text is Step 3 of plan `0026-dxy`, section 1.2.

### 4: Read the key in the window

Beside the line that reads `layout.window.centering`, read `layout.window.resizeOffset ?? "inset"`. The full text is Step 4 of plan `0026-dxy`, section 1.2.

### 5: Run them and see them pass

Expected: PASS, with the other resize files unchanged and green. The full text is Step 5 of plan `0026-dxy`, section 1.2. Command: `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.geometry.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.geometry.store.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.dragBounds.test.tsx`

### 6: Type-check

Expected: no error. The full text is Step 6 of plan `0026-dxy`, section 1.2. Command: `pnpm exec tsc --noEmit -p .`

### 7: Commit

Message: `feat(appearance): layout.window.resizeOffset, a resize that follows the grab`. The full text is Step 7 of plan `0026-dxy`, section 1.2. Command: `git add src/Appearance/ClassicyAppearancePackage.ts src/Appearance/ClassicyAppearancePackageSchema.ts src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance src/SystemFolder/SystemResources/Window
- [x] A package can set `layout.window.resizeOffset` to `"grab"`, so that a window keeps the pointer's own distance from its corner through a resize; absent, nothing changes.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.2 gives, and the commit holds only the files this story names.

## Files

- `src/Appearance/ClassicyAppearancePackage.ts` - Changed: The `resizeOffset` key in the layout type
- `src/Appearance/ClassicyAppearancePackageSchema.ts` - Changed: The key in the strict layout schema
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: Reads `resizeOffset` when a grow box is pressed
- `src/Appearance/ClassicyAppearancePackageSchema.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx` - Tests

## Work Log

### 2026-12-29T14:46:55.204Z - Built layout.window.resizeOffset ("inset" | "grab", absent = "inset") in the layout type, the schema and ClassicyWindow.tsx, commit 3fa465a61. Tests seen failing first (5 failed, 299 passed), then 417 passed in the section's five files; tsc clean. Measured in the example app: absent, a 1 px move changed the size by [-2, -7], and by [10, 33] with a thick frame; under "grab" it changed by [1, 0] both times, and moves of (45, 31) and (-60, -30) gave exactly those changes; at a 1.5 scale (45, 31) gave [30, 20.67]. Only the bottom-right corner was driven in the browser; unit tests cover all four. Deviations: the moving half of the grab tests uses toBeCloseTo because the fixture's frame is a fractional 11.6 px; before the change that half stored 480.6 for 470 (pointer distance plus inset, not size plus inset); the absent-key test sets the inset to 9px. Validation over src/Appearance and the Window folder had no fully green run at a server load of about 30 to 53: 2, 2 and 1 time-limit failures of 3673, no failed assertion, each of those tests passing in another run; not compared with the parent commit. After review: Review fix 6aed86abc: a "grab" resize takes its offset from the size the window is drawn at, its minimum included (Step 4's drawnWindowSize() misses the CSS minimum, so a window stored below it did not follow the pointer; measured in Chromium, a +60 px pull now moves the drawn edge 360 -> 420, before 360 -> 360). Added tests for the minimum (two corners), interface scale 1.5 and a press past the desktop's edge; one sentence in docs/architecture/windows.md. Validation: 126 files, 3677 tests passed.
