---
id: 0302-4ya
title: 'Kaleidoscope 7.1: The theme and the desktop pattern'
purpose: A converted package's theme carries the scheme's colors, its measurements and its desktop pattern.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T03:59:56.802Z"
updated: "2026-12-29T03:59:56.802Z"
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

Add to `registers.test.ts`: `it("sets the desktop pattern as its wallpaper")`: the theme's `desktop.backgroundImage` is `desktop-pattern.png`, with `repeat`, `top left` and `auto`, and the wallpaper registry lists that file under the package id (read it with the reader `ClassicyAssetRegistry.ts` exports beside `registerClassicyWallpapers`). The full text is Step 4 of plan `0026-dxy`, section 7.1.

### 5: Run them and see them pass

Expected: PASS, in both projects. The full text is Step 5 of plan `0026-dxy`, section 7.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts && pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration`

### 6: Commit

Message: `feat(kaleidoscope): the converted theme and the desktop pattern`. The full text is Step 6 of plan `0026-dxy`, section 7.1. Command: `git add packages/kaleidoscope-converter/src/parts/theme.ts packages/kaleidoscope-converter/src/parts/theme.test.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/test/registration`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts
- [ ] A converted package's theme carries the scheme's colors, its measurements and its desktop pattern.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 7.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/theme.ts` - New: The theme's window colors, wallpaper and measurements
- `packages/kaleidoscope-converter/src/convert.ts` - Changed: Stages 2 to 6 on one source: `convertSource`, `convertKaleidoscopeScheme`
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - Changed: The converted package registers and passes the schemas
- `packages/kaleidoscope-converter/src/parts/theme.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
