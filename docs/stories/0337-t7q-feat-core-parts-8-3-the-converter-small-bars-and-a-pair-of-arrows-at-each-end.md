---
id: 0337-t7q
title: 'Core parts 8.3: The converter: small bars and a pair of arrows at each end'
purpose: The converter draws a scheme's small scroll bars and a pair of arrows at each end, and a converted package offers the layouts `single` and `double`.
type: feat
status: pending
priority: "3"
effort: L
created: "2026-12-29T06:07:10.939Z"
updated: "2026-12-29T06:07:10.939Z"
tags:
  - kaleidoscope
  - core-parts
  - converter
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 71
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/scrollBars.ts
      - packages/kaleidoscope-converter/src/emit/packageFiles.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/test/fixtureReport.test.ts
      - packages/kaleidoscope-converter/src/parts/scrollBars.test.ts
      - packages/kaleidoscope-converter/src/emit/packageFiles.test.ts
  stories:
    - ["0327-bcc", "depends"]
    - ["0330-9kx", "depends"]
    - ["0331-u98", "depends"]
  plans:
    - ["0028-rsw", "included", ["8.3"]]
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
  "7":
    status: pending
---

# Core parts 8.3: The converter: small bars and a pair of arrows at each end

## Problem Statement

Plan `0026-dxy` lists a scheme's small and double-headed scroll bar forms as unused and leaves a utility window's bars to Platinum. With phases 5 and 6 built, the forms have parts to be drawn on, and a converted package has to say which layouts it draws.

This story is section 8.3 of implementation plan `0028-rsw` ("The converter: small bars and a pair of arrows at each end"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A converted package would mix a scheme's normal bars with Platinum's small ones and could not show Kaleidoscope's double arrows.

## Steps

### 1: Read the forms

In the Reference fixture and in Scriptoscope's manifest: which of the small ids and of the double-headed ids the fixture has, the size of each picture, and whether `composeScrollbar` takes an option that draws a small or a double-headed bar. The full text is Step 1 of plan `0028-rsw`, section 8.3.

### 2: Write the failing tests

In `scrollBars.test.ts`, on the fixture and on a source without the small forms. The full text is Step 2 of plan `0028-rsw`, section 8.3.

### 3: Run them and see them fail

Expected: FAIL: the small and the double-headed forms are reported unused and the layout has no `arrows`. The full text is Step 3 of plan `0028-rsw`, section 8.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts src/emit/packageFiles.test.ts test/fixtureReport.test.ts`

### 4: Convert the small bars and the pair

In `scrollBars.ts`: move the small and the double-headed ids from the rows' `unused` maps to `forms` (a row `scroll-bar.double` for the second); build the small strips with the helpers the normal ones use; choose the guard by whether the scheme has the small forms; write the twins' rules under `.classicyDesktopDoubleArrows`, with `order: 12` and `order: 28` left to the core. The full text is Step 4 of plan `0028-rsw`, section 8.3.

### 5: Check it in the browser

The host page gains a utility window whose content overflows, and a switch that dispatches `ClassicyDesktopSetScrollArrows` with `"double"`. The full text is Step 5 of plan `0028-rsw`, section 8.3. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter run check:pixels`

### 6: Run the package's tests

Expected: PASS. The full text is Step 6 of plan `0028-rsw`, section 8.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run`

### 7: Commit

Message: `feat(kaleidoscope-converter): small scroll bars and a pair of arrows at each end`. The full text is Step 7 of plan `0028-rsw`, section 8.3. Command: `git add packages/kaleidoscope-converter/src/parts/scrollBars.ts packages/kaleidoscope-converter/src/parts/scrollBars.test.ts packages/kaleidoscope-converter/src/emit/packageFiles.ts packages/kaleidoscope-converter/src/emit/packageFiles.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts src/emit/packageFiles.test.ts test/fixtureReport.test.ts
- [ ] The converter draws a scheme's small scroll bars and a pair of arrows at each end, and a converted package offers the layouts `single` and `double`.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 8.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/scrollBars.ts` - Changed: The converter's scroll bars: the small forms and the pair of arrows.
- `packages/kaleidoscope-converter/src/emit/packageFiles.ts` - Changed: A converted package's registration: a part's layout merged in.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - Changed: The Reference scheme's pinned report.
- `packages/kaleidoscope-converter/src/parts/scrollBars.test.ts` - Tests
- `packages/kaleidoscope-converter/src/emit/packageFiles.test.ts` - Tests

## Work Log
