---
id: 0302-4ya
title: 'Kaleidoscope 7.1: The theme and the desktop pattern'
purpose: A converted package's theme carries the scheme's colors, its measurements and its desktop pattern.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:56.802Z"
updated: "2026-12-29T20:47:07.823Z"
started: "2026-12-29T19:30:22.152Z"
completed: "2026-12-29T20:47:06.234Z"
tags:
  - kaleidoscope
  - theme
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 36
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/theme.ts
      - packages/kaleidoscope-converter/src/convert.ts
      - packages/kaleidoscope-converter/test/registration/registers.test.ts
      - packages/kaleidoscope-converter/src/parts/theme.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
  stories:
    - ["0301-bo2", "depends"]
  plans:
    - ["0026-dxy", "included", ["7.1"]]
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

# Kaleidoscope 7.1: The theme and the desktop pattern

## Problem Statement

The package so far has an empty theme. `convertTheme` takes the scheme's colors, every part's measurements and the desktop pattern, and reports the parts `theme.colors` and `desktop.pattern`.

This story is section 7.1 of implementation plan `0026-dxy` ("The theme and the desktop pattern"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would keep Platinum's window colors and desktop.

## Steps

### 1: Write the failing tests

`theme.test.ts`, on the fixture: `it("takes the window colors from the header colors")`: `windowColors` is `{ frame: 0xf4f0e6, border: 0x27251e, borderOutset: 0xfffdf5, borderInset: 0xcfc7b8 }`, and `theme.colors` is `exact`. The full text is Step 1 of plan `0026-dxy`, section 7.1.

### 2: Run them and see them fail

Expected: FAIL, `convertTheme` is not exported. The full text is Step 2 of plan `0026-dxy`, section 7.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts`

### 3: Implement `convertTheme` and wire it

A scheme whose header colors are missing leaves `windowColors` empty and reports `theme.colors` as `not-converted`. The full text is Step 3 of plan `0026-dxy`, section 7.1.

### 4: Extend the registration test

Add to `registers.test.ts`. The full text is Step 4 of plan `0026-dxy`, section 7.1.

### 5: Run them and see them pass

Expected: PASS, in both projects. The full text is Step 5 of plan `0026-dxy`, section 7.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts && pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration`

### 6: Commit

Message: `feat(kaleidoscope): the converted theme and the desktop pattern`. The full text is Step 6 of plan `0026-dxy`, section 7.1. Command: `git add packages/kaleidoscope-converter/src/parts/theme.ts packages/kaleidoscope-converter/src/parts/theme.test.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/test/registration`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts
- [x] A converted package's theme carries the scheme's colors, its measurements and its desktop pattern.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 7.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/theme.ts` - New: The theme's window colors, wallpaper and measurements
- `packages/kaleidoscope-converter/src/convert.ts` - Changed: Stages 2 to 6 on one source: `convertSource`, `convertKaleidoscopeScheme`
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - Changed: The converted package registers and passes the schemas
- `packages/kaleidoscope-converter/src/parts/theme.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log

### 2026-12-29T20:47:07.822Z - Built convertTheme (src/parts/theme.ts) and wired it into convertSource, commit feef34e4f509214f306f1ca168dbe766e9e9d448. Measured on the Reference scheme: frame 0xf4f0e6, border 0x27251e, borderOutset 0xfffdf5, borderInset 0xcfc7b8, scrollbarSize 16 (Platinum's 17), an 8 by 8 desktop pattern; theme.colors and desktop.pattern exact. Seen in the example app with the converted package active, no console error. Deviations: convert.guard.test.ts also changed (it lists every report); a scheme with only some header colors is approximate; a pattern without its picture is not-converted; negative and NaN measurements are refused too; the first failure was the missing module. After review: Review fix for 7.1 (b3f19a9a22): the desktop pattern is found by its name and otherwise by its resource id, ppat 17, so a scheme that names it differently or not at all keeps it. Deviation: the section's Interfaces block names only the key `desktop-pattern`. Measured: the fixture with ppat 17 renamed gives an 8 by 8 wallpaper and `desktop.pattern` exact. Tests: 2 failed before the fix; the Validation command now passes 38, and the registration tests pass 14. Not checked against real schemes: that id 17 is the desktop pattern in them (8.x).
