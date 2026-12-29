---
id: 0287-ydg
title: 'Kaleidoscope 4.1: The part table and the report'
purpose: The part table says what the converter converts, and the report says what became of each part.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T03:59:35.299Z"
updated: "2026-12-29T03:59:35.299Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 21
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts.ts
      - packages/kaleidoscope-converter/src/report.ts
      - packages/kaleidoscope-converter/src/testing/sources.ts
      - packages/kaleidoscope-converter/src/parts.test.ts
      - packages/kaleidoscope-converter/src/report.test.ts
  stories:
    - ["0286-rvv", "depends"]
  plans:
    - ["0026-dxy", "included", ["4.1"]]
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

# Kaleidoscope 4.1: The part table and the report

## Problem Statement

A conversion must say, part by part, whether the result is exact, approximate, unchecked, not converted or unused. Nothing yet holds the table of window rows and element rows, matches it against a scheme, or builds the report and its terminal summary.

This story is section 4.1 of implementation plan `0026-dxy` ("The part table and the report"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A person could not tell which parts of a converted package to trust.

## Steps

### 1: Write the failing tests

`parts.test.ts`: `it("lists the nine window rows in the table's order")`: the `part` values are `window.document`, `window.movable-modal`, `window.dialog`, `window.alert`, `window.movable-alert`, `window.utility-titled`, `window.utility-untitled`, `window.utility-side`, `window.popup`; the last two have `kind: null`; `window.dialog` and `window.alert` have `kind.titleBar === false` and every other kind has `true`. The full text is Step 1 of plan `0026-dxy`, section 4.1.

### 2: Run them and see them fail

Expected: FAIL, the modules do not exist. The full text is Step 2 of plan `0026-dxy`, section 4.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/report.test.ts`

### 3: Implement the three modules

The selectors, window types and grow box ids of `WINDOW_ROWS` are copied from the table in Architecture. The full text is Step 3 of plan `0026-dxy`, section 4.1.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 4.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/report.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): the part table and the report`. The full text is Step 5 of plan `0026-dxy`, section 4.1. Command: `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/parts.test.ts packages/kaleidoscope-converter/src/report.ts packages/kaleidoscope-converter/src/report.test.ts packages/kaleidoscope-converter/src/testing/sources.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/report.test.ts
- [ ] The part table says what the converter converts, and the report says what became of each part.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 4.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts.ts` - New: Stage 2: the row types, `WINDOW_ROWS`, `formsOf`, `unusedReports`, `guarded`
- `packages/kaleidoscope-converter/src/report.ts` - New: The report's types, `partReport` and the terminal summary
- `packages/kaleidoscope-converter/src/testing/sources.ts` - New: Copies of a source with parts removed, changed or added
- `packages/kaleidoscope-converter/src/parts.test.ts` - Tests
- `packages/kaleidoscope-converter/src/report.test.ts` - Tests

## Work Log
