---
id: 0285-pv9
title: 'Kaleidoscope 3.5: A side that does not fit, and the built-in frame'
purpose: A side that fits no model is approximated instead of failing, and a scheme that uses Kaleidoscope's built-in frame is recognized.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:31.314Z"
updated: "2026-12-29T17:58:07.031Z"
started: "2026-12-29T17:26:35.500Z"
completed: "2026-12-29T17:58:04.527Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 19
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/models/frame.ts
      - packages/kaleidoscope-converter/src/models/drawFrame.ts
      - packages/kaleidoscope-converter/src/models/frame.test.ts
  stories:
    - ["0284-tg8", "depends"]
  plans:
    - ["0026-dxy", "included", ["3.5"]]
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

# Kaleidoscope 3.5: A side that does not fit, and the built-in frame

## Problem Statement

The owner chose to approximate a part that cannot be reproduced exactly. `fitFrameState` must never throw for a sliced frame: a side it cannot fit becomes its lead run, its trail run and one tiled fill, marked approximate. `fitWindow` fits a window type whole (active, inactive and collapsed) and marks a scheme that uses the built-in frame.

This story is section 3.5 of implementation plan `0026-dxy` ("A side that does not fit, and the built-in frame"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** One odd side would end a whole conversion.

## Steps

### 1: Write the failing tests

`it("keeps the ends of a side it cannot fit and tiles its middle")`: a synthetic bottom side `lead 10, grow tile 4, float 5, grow stretch 7, trail 10` whose fills break the equal-share rule gives a `Side` with `lead.length === 10`, `trail.length === 10`, one fill of mode `tile` whose period is the middle's length in `a`, and `approximate` set. The full text is Step 1 of plan `0026-dxy`, section 3.5.

### 2: Run them and see them fail

Expected: FAIL on the five new tests. The full text is Step 2 of plan `0026-dxy`, section 3.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 3: Implement the fallback and `fitWindow`

The fallback finds the pinned ends from pixels, not cells: the longest prefix and suffix of the side's strip that are equal in compositions `a` and `b` (aligned to the start and to the end). The full text is Step 3 of plan `0026-dxy`, section 3.5.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 3.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): approximate a frame side that does not fit`. The full text is Step 5 of plan `0026-dxy`, section 3.5. Command: `git add packages/kaleidoscope-converter/src/models`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models
- [x] A side that fits no model is approximated instead of failing, and a scheme that uses Kaleidoscope's built-in frame is recognized.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 3.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/models/frame.ts` - Changed: Stage 4 for windows: runs, fills, the title group, `fitWindow`
- `packages/kaleidoscope-converter/src/models/drawFrame.ts` - Changed: A frame model drawn as the CSS draws it
- `packages/kaleidoscope-converter/src/models/frame.test.ts` - Tests

## Work Log

### 2026-12-29T17:58:07.031Z - Built the approximate fallback of fitFrameState, and fitWindow with WindowModel (commit 10606bd60f). 18 tests failed first, the five named ones among them; src/models now passes 63 of 63. Reference scheme: six open window types and two collapsed forms exact, 0 pixels; the fallback forced onto the document window gives lead 78, tiles 50 and 62, trail 66, and 1287 differing pixels over the four check sizes. Deviations: src/sample.ts gained sampleAnyWindow, since sampleWindow throws without samples; drawFrame.ts needed no change; the pinned ends stop at the lead and trail pieces, because equal pixels run on into a tiled fill; a top side with a title gets one tile on each side of it, and its plate is cut from the empty-title bar at the title's place; 3.2 and 3.3 assertions on the old unfit shape were updated; a fill piece outside the scheme's picture no longer throws; a window with inactive art only uses it as its active art.
