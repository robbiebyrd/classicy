---
id: 0337-t7q
title: 'Core parts 8.3: The converter: small bars and a pair of arrows at each end'
purpose: The converter draws a scheme's small scroll bars and a pair of arrows at each end, and a converted package offers the layouts `single` and `double`.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T06:07:10.939Z"
updated: "2026-12-29T21:10:06.850Z"
started: "2026-12-29T19:42:38.526Z"
completed: "2026-12-29T21:10:04.158Z"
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
      - packages/kaleidoscope-converter/src/parts.ts
      - packages/kaleidoscope-converter/src/convert.ts
      - packages/kaleidoscope-converter/src/models/strip.ts
      - packages/kaleidoscope-converter/test/registration/registers.test.ts
      - packages/kaleidoscope-converter/src/models/strip.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
  stories:
    - ["0327-bcc", "depends"]
    - ["0330-9kx", "depends"]
    - ["0331-u98", "depends"]
  plans:
    - ["0028-rsw", "included", ["8.3"]]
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

# Core parts 8.3: The converter: small bars and a pair of arrows at each end

## Problem Statement

Plan `0026-dxy` lists a scheme's small and double-headed scroll bar forms as unused and leaves a utility window's bars to Platinum. With phases 5 and 6 built, the forms have parts to be drawn on, and a converted package has to say which layouts it draws. Scriptoscope draws neither form, so both new parts are reported unchecked.

This story is section 8.3 of implementation plan `0028-rsw` ("The converter: small bars and a pair of arrows at each end"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A converted package would mix a scheme's normal bars with Platinum's small ones and could not show Kaleidoscope's double arrows.

## Steps

### 1: Write the failing tests

The ids, from Scriptoscope's scroll bar notes and the fixture's resource map. The full text is Step 1 of plan `0028-rsw`, section 8.3.

### 2: Run them and see them fail

Expected: FAIL: the small and the double-headed forms are reported unused and the result has no `layout`. The full text is Step 2 of plan `0028-rsw`, section 8.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/strip.test.ts src/parts/scrollBars.test.ts src/convert.test.ts src/emit/packageFiles.test.ts test/fixtureReport.test.ts`

### 3: Convert the small bars and the pair

In `strip.ts`, the count of arrows per end and where an end divides. The full text is Step 3 of plan `0028-rsw`, section 8.3.

### 4: Check it in the browser

The host's controls page gains a utility window whose content overflows, and a switch that dispatches `ClassicyDesktopSetScrollArrows` with `"double"`; each new state has its `data-check`. The full text is Step 4 of plan `0028-rsw`, section 8.3. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part scroll-bar.small --part scroll-bar.double --keep`

### 5: Run the package's tests

Expected: PASS, both vitest projects: the registration project converts the fixture anew and reads the layout it registers. The full text is Step 5 of plan `0028-rsw`, section 8.3. Command: `pnpm --filter @classicy/kaleidoscope-converter run test`

### 6: Commit

Message: `feat(kaleidoscope-converter): small scroll bars and a pair of arrows at each end`. The full text is Step 6 of plan `0028-rsw`, section 8.3. Command: `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/src/models/strip.ts packages/kaleidoscope-converter/src/models/strip.test.ts packages/kaleidoscope-converter/src/parts/scrollBars.ts packages/kaleidoscope-converter/src/parts/scrollBars.test.ts packages/kaleidoscope-converter/src/emit/packageFiles.ts packages/kaleidoscope-converter/src/emit/packageFiles.test.ts packages/kaleidoscope-converter/scripts/host/main.tsx packages/kaleidoscope-converter/test/fixtureReport.test.ts packages/kaleidoscope-converter/test/registration/registers.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter run test
- [x] The converter draws a scheme's small scroll bars and a pair of arrows at each end, and a converted package offers the layouts `single` and `double`.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 8.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts.ts` - Changed: The converter's part table: the two window rows get their kinds, and a part's result may carry layout keys.
- `packages/kaleidoscope-converter/src/convert.ts` - Changed: The conversion: the parts' layout keys merged for the package.
- `packages/kaleidoscope-converter/src/models/strip.ts` - Changed: The converter's strip: two arrows at each end of a double-headed one.
- `packages/kaleidoscope-converter/src/parts/scrollBars.ts` - Changed: The converter's scroll bars: the small forms and the pair of arrows.
- `packages/kaleidoscope-converter/src/emit/packageFiles.ts` - Changed: A converted package's registration: a part's layout merged in.
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The converter's browser check page: the five parts.
- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - Changed: The Reference scheme's pinned report.
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - Changed: Its tests follow the change of section 8.3.
- `packages/kaleidoscope-converter/src/models/strip.test.ts` - Tests
- `packages/kaleidoscope-converter/src/parts/scrollBars.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests
- `packages/kaleidoscope-converter/src/emit/packageFiles.test.ts` - Tests

## Work Log

### 2026-12-29T21:10:06.850Z - Built the converter's `scroll-bar.small` and `scroll-bar.double` parts and the layout a converted package registers (`small: true`, `arrows: [\"single\", \"double\"]` on the Reference scheme), commit fa0534f48. Measured on the fixture: small bars 11 px thick with a 16 px thumb; outer arrows 15 px and twins 16 px (small: 10 and 11). Browser check: 36 new states and 12 normal ones, 0 pixels different from their models; leak finder 0 listed. Deviations: the fixtureReport assertion is in convert.test.ts until that file exists; checkPixels.ts, findLeaks.ts and hostPage.ts also changed, for a page of their own for the pairs (`&arrows=double`); an inactive bar without a double-headed form keeps the single strip with its twins hidden; with no normal bar converted both new parts are not-converted; borrowed forms are not named in the report. Shots kept for the owner, since no reference vouches for how these parts look. After review: 8.3 review fixes, commit 46f57a3382: single-arrow strips are cut as squares of the bar's thickness, so art of 21 and 31 pixels fills the arrow boxes, single and twinned (0 different pixels on the host page in Chromium). `--window-scrollbar-arrow-size` is a quarter of the bar, where the section said 11px. No small picture is kept when neither normal bar converts. Double-headed forms of a bar that is not drawn are reported as `scroll-bar.double#<form>`, unused. Deviation recorded: the outer arrow is the lesser of thickness - 1 and half of the end. 8 tests added; 5 tests failed first, and 8 mutations each fail a test. Validation: 503 and 6 tests passed.
