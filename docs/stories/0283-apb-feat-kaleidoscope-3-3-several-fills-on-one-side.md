---
id: 0283-apb
title: 'Kaleidoscope 3.3: Several fills on one side'
purpose: A frame side with several fills is fitted, each fill taking its share of the free length.
type: feat
status: in_progress
priority: "3"
effort: S
created: "2026-12-29T03:59:28.636Z"
updated: "2026-12-29T17:01:59.700Z"
started: "2026-12-29T17:01:59.700Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 17
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/models/frame.ts
      - packages/kaleidoscope-converter/src/testing/syntheticFrame.ts
      - packages/kaleidoscope-converter/src/models/frame.test.ts
  stories:
    - ["0282-mj3", "depends"]
  plans:
    - ["0026-dxy", "included", ["3.3"]]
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

# Kaleidoscope 3.3: Several fills on one side

## Problem Statement

Some sides grow in more than one place. The model of section 3.2 takes one fill for a side. It needs to accept several, to share the free pixels between them (`fillLengths`), and to check the result.

This story is section 3.3 of implementation plan `0026-dxy` ("Several fills on one side"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** Such a side would be approximated though it can be drawn exactly.

## Steps

### 1: Write the failing tests

`it("shares the free space equally and gives the remainder to the last fills")`: `fillLengths(10, 3)` is `[3, 3, 4]`, `fillLengths(11, 3)` is `[3, 4, 4]`, `fillLengths(9, 3)` is `[3, 3, 3]`, `fillLengths(0, 2)` is `[0, 0]`. The full text is Step 1 of plan `0026-dxy`, section 3.3.

### 2: Run them and see them fail

Expected: FAIL, `fillLengths` is not exported. The full text is Step 2 of plan `0026-dxy`, section 3.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 3: Implement the rule and its check

After classification, the fitted lengths of the grow cells in `a`, `b` and `odd` must equal `fillLengths(free, count)` at each size, where `free` is the side's length less its lead, trail and `between` runs (and, on the top side, less the title group, halved by the anchor and the lean). The full text is Step 3 of plan `0026-dxy`, section 3.3.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 3.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): several fills on one frame side`. The full text is Step 5 of plan `0026-dxy`, section 3.3. Command: `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/testing`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts
- [ ] A frame side with several fills is fitted, each fill taking its share of the free length.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 3.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/models/frame.ts` - Changed: Stage 4 for windows: runs, fills, the title group, `fitWindow`
- `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` - Changed: Draws a frame in memory for the model tests
- `packages/kaleidoscope-converter/src/models/frame.test.ts` - Tests

## Work Log
