---
id: 0269-rlz
title: 'Kaleidoscope 1.3: The key in the reference and the architecture notes'
purpose: The reference and the architecture notes describe the `resizeOffset` layout key.
type: chor
status: complete
priority: "3"
effort: XS
created: "2026-12-29T03:59:10.595Z"
updated: "2026-12-29T14:47:08.320Z"
started: "2026-12-29T13:50:59.017Z"
completed: "2026-12-29T14:47:08.320Z"
tags:
  - kaleidoscope
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 3
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/reference/08-03-layout-declarations.md
      - docs/reference/08-02-appearance-packages.md
      - docs/reference/08-07-css-custom-properties.md
      - docs/architecture/windows.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
      - src/Appearance/ClassicyAppearanceDocs.repo.test.ts
  stories:
    - ["0268-myw", "depends"]
  plans:
    - ["0026-dxy", "included", ["1.3"]]
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 1.3: The key in the reference and the architecture notes

## Problem Statement

A layout key is public API. `resizeOffset` needs its row in the layout declarations, a mention among a package's layout, a note that `--window-resize-inset` is not read under `"grab"`, and the architecture note on how a resize follows the grab.

This story is section 1.3 of implementation plan `0026-dxy` ("The key in the reference and the architecture notes"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A package author could not find the key or learn what it changes.

## Steps

### 1: Add the row to the layout declarations

In `08-03-layout-declarations.md`, after the `window.dragFeedback` row, in that table's three columns: the key `window.resizeOffset` (optional); the values `inset`, `grab`; and what it drives: what a grow-box resize adds to the pointer's distance from the anchored corner. The full text is Step 1 of plan `0026-dxy`, section 1.3.

### 2: Add the key to the other three files

In `08-02-appearance-packages.md`, add `window.resizeOffset?` to the list of window keys after `window.dragFeedback?`; never between `window.finderAlerts?` and `window.alertPosition?`, which a test pins as one literal. The full text is Step 2 of plan `0026-dxy`, section 1.3.

### 3: Run the documentation checks

Expected: PASS: no broken link or anchor, and the pinned literals intact. The full text is Step 3 of plan `0026-dxy`, section 1.3. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

### 4: Commit

Message: `docs(reference): window.resizeOffset`. The full text is Step 4 of plan `0026-dxy`, section 1.3. Command: `git add docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/reference/08-07-css-custom-properties.md docs/architecture/windows.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts
- [x] The reference and the architecture notes describe the `resizeOffset` layout key.
- [x] The work is committed with the message section 1.3 gives, and the commit holds only the files this story names.

## Files

- `docs/reference/08-03-layout-declarations.md` - Changed: The key's row in the layout declarations
- `docs/reference/08-02-appearance-packages.md` - Changed: The key named among a package's layout
- `docs/reference/08-07-css-custom-properties.md` - Changed: A note that `--window-resize-inset` is not read under `"grab"`
- `docs/architecture/windows.md` - Changed: How a resize follows the grab
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - Tests
- `src/Appearance/ClassicyAppearanceDocs.repo.test.ts` - Tests

## Work Log

### 2026-12-29T14:47:07.455Z - Documented `layout.window.resizeOffset` in 08-02, 08-03, 08-07 and architecture/windows.md (commit e62df21b3). 08-03 also gives `fudge` as a number or a pair and has an entry for `computeClassicyWindowGrabOffset`, from the review of 1.1. Deviation: the documents say `--window-resize-inset` "has no effect" under `grab`, not that it "is not read", because `startResizeWindow` still reads it and then replaces the value. Documentation checks: 2 files, 37 tests passed; the section adds no new test.
