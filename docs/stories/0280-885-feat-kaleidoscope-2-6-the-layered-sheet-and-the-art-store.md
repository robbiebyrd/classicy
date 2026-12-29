---
id: 0280-885
title: 'Kaleidoscope 2.6: The layered sheet and the art store'
purpose: One module assembles a converted package's sheet from its three sub-layers and stores its art.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T03:59:25.946Z"
updated: "2026-12-29T16:56:36.827Z"
started: "2026-12-29T16:45:00.245Z"
completed: "2026-12-29T16:56:36.827Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 14
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/emit/sheet.ts
      - packages/kaleidoscope-converter/src/emit/sheet.test.ts
  stories:
    - ["0277-lm1", "depends"]
    - ["0279-a1x", "depends"]
  plans:
    - ["0026-dxy", "included", ["2.6"]]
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

# Kaleidoscope 2.6: The layered sheet and the art store

## Problem Statement

A converted package's sheet has three sub-layers in a fixed order: `inherited`, `reset` and `scheme`. Nothing yet writes rules under a package scope, merges the rules of several parts, assembles the sheet, or keeps each picture once, as a data URI and as a file.

This story is section 2.6 of implementation plan `0026-dxy` ("The layered sheet and the art store"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** Each part converter would write its own scoping and layering, and the rule that every selector starts with the package scope could not be checked in one place.

## Steps

### 1: Write the failing tests

On a five-line inherited text written in the test, with one rule under the placeholder. The full text is Step 1 of plan `0026-dxy`, section 2.6.

### 2: Run them and see them fail

Expected: FAIL, the module does not exist. The full text is Step 2 of plan `0026-dxy`, section 2.6. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/sheet.test.ts`

### 3: Implement the module

`assembleSheet` checks that the inherited text starts with `@layer classicy.package {`, replaces every `[data-classicy-appearance=kaleidoscope-placeholder]` with the quoted scope attribute, and inserts `@layer reset { ... }` and `@layer scheme { ... }` before the block's last brace. The full text is Step 3 of plan `0026-dxy`, section 2.6.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 2.6. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/sheet.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): the layered sheet and the art store`. The full text is Step 5 of plan `0026-dxy`, section 2.6. Command: `git add packages/kaleidoscope-converter/src/emit`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/sheet.test.ts
- [x] One module assembles a converted package's sheet from its three sub-layers and stores its art.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.6 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/emit/sheet.ts` - New: The layered sheet and the art store
- `packages/kaleidoscope-converter/src/emit/sheet.test.ts` - Tests

## Work Log

### 2026-12-29T16:56:36.145Z - Built src/emit/sheet.ts (Rules, scopeOf, mergeRules, assembleSheet, ArtStore) and 10 tests, seen to fail first (module missing); commit 3d97687e56. Measured on the real inherited.css with the id 1138 and one rule in each of reset and scheme: 1,035,754 bytes, 922 quoted scopes, no placeholder left, same bytes twice; Chromium read inherited 698, reset 1 and scheme 1 rules, and only 3, 0 and 0 with the id unquoted. Deviations, all additions: ArtStore.add refuses an image with a side of 0; the !important check allows for white space and letter case; four extra checks in the tests (scopeOf, mergeRules, empty sub-layers, wrong start of the inherited text).
