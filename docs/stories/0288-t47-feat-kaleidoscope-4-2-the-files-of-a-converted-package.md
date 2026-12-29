---
id: 0288-t47
title: 'Kaleidoscope 4.2: The files of a converted package'
purpose: '`packageFiles` gives the files of a converted package: manifest, module, sheet, report, README and art.'
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T03:59:36.438Z"
updated: "2026-12-29T18:31:49.244Z"
started: "2026-12-29T17:17:47.960Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 22
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/emit/packageFiles.ts
      - packages/kaleidoscope-converter/src/emit/packageFiles.test.ts
  stories:
    - ["0287-ydg", "depends"]
  plans:
    - ["0026-dxy", "included", ["4.2"]]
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

# Kaleidoscope 4.2: The files of a converted package

## Problem Statement

The result of a conversion is a private npm package. Nothing yet turns a sheet, an art store, a theme, icons and a report into its files (`package.json`, `index.js`, `index.d.ts`, `styles.js`, `report.json`, `README.md` and the art), the same bytes for the same input.

This story is section 4.2 of implementation plan `0026-dxy` ("The files of a converted package"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A conversion would have no form a host can import.

## Steps

### 1: Write the failing tests

With a small input written in the test (id `kaleidoscope-test`, slug `test`, a two-rule sheet, one piece of art). The full text is Step 1 of plan `0026-dxy`, section 4.2.

### 2: Run them and see them fail

Expected: FAIL, `packageFiles` is not exported. The full text is Step 2 of plan `0026-dxy`, section 4.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/packageFiles.test.ts`

### 3: Implement `packageFiles`

Every string from the scheme (the name, the file's name) reaches a module only through `JSON.stringify` and the README only through `escapeMarkdown`. The full text is Step 3 of plan `0026-dxy`, section 4.2.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 4.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/packageFiles.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): the files of a converted package`. The full text is Step 5 of plan `0026-dxy`, section 4.2. Command: `git add packages/kaleidoscope-converter/src/emit/packageFiles.ts packages/kaleidoscope-converter/src/emit/packageFiles.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/packageFiles.test.ts
- [x] `packageFiles` gives the files of a converted package: manifest, module, sheet, report, README and art.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 4.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/emit/packageFiles.ts` - New: The files of a converted package
- `packages/kaleidoscope-converter/src/emit/packageFiles.test.ts` - Tests

## Work Log
