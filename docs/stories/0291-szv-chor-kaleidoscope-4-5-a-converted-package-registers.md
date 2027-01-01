---
id: 0291-szv
title: 'Kaleidoscope 4.5: A converted package registers'
purpose: A test proves that a converted Reference package registers when a host imports it.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T03:59:40.195Z"
updated: "2026-12-29T18:47:21.991Z"
started: "2026-12-29T18:33:51.322Z"
completed: "2026-12-29T18:47:20.333Z"
tags:
  - kaleidoscope
  - testing
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 25
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/test/registration/globalSetup.ts
      - packages/kaleidoscope-converter/test/registration/registers.test.ts
      - packages/kaleidoscope-converter/vitest.registration.config.ts
  stories:
    - ["0290-5jv", "depends"]
  plans:
    - ["0026-dxy", "included", ["4.5"]]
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

# Kaleidoscope 4.5: A converted package registers

## Problem Statement

A package that looks right as files may still fail when a host imports it. A setup converts the fixture before the registration tests run, and a jsdom test imports the written module and checks that the package registers.

This story is section 4.5 of implementation plan `0026-dxy` ("A converted package registers"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package that does not register would be found only in a host.

## Steps

### 1: Write the setup

`test/registration/globalSetup.ts` exports `setup()`: it calls the `setup` of `test/globalSetup.ts`, then runs `scripts/convert.ts` on the fixture with `process.execPath` and `execFileSync` (`--name "Scriptoscope Reference" --id kaleidoscope-reference --out .work/registration --force`), and throws with the command's stderr when the exit code is not 0. The full text is Step 1 of plan `0026-dxy`, section 4.5.

### 2: Write the failing test

`registers.test.ts` imports `../../.work/registration/index.js` once, in a `beforeAll`. The full text is Step 2 of plan `0026-dxy`, section 4.5.

### 3: Run it

Expected: PASS, six tests. The full text is Step 3 of plan `0026-dxy`, section 4.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration/registers.test.ts`

### 4: Run both projects from the root

Expected: the two projects `kaleidoscope-converter` and `kaleidoscope-converter-registration` both green. The full text is Step 4 of plan `0026-dxy`, section 4.5. Command: `pnpm exec vitest run --project kaleidoscope-converter --project kaleidoscope-converter-registration`

### 5: Commit

Message: `test(kaleidoscope): a converted package registers under jsdom`. The full text is Step 5 of plan `0026-dxy`, section 4.5. Command: `git add packages/kaleidoscope-converter/test/registration packages/kaleidoscope-converter/vitest.registration.config.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration
- [x] A test proves that a converted Reference package registers when a host imports it.
- [x] The work is committed with the message section 4.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/test/registration/globalSetup.ts` - New: Converts the fixture into `.work/registration/` before the jsdom tests
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - New: The converted package registers and passes the schemas
- `packages/kaleidoscope-converter/vitest.registration.config.ts` - Changed: The jsdom project, for `test/registration/` only

## Work Log

### 2026-12-29T18:47:21.991Z - Built test/registration/globalSetup.ts (converts the Reference scheme into .work/registration with scripts/convert.ts) and registers.test.ts (six jsdom tests on the imported package), and added the setup to vitest.registration.config.ts; commit c5d01cfc36, after merging 3.6's fix 941b27ad6 (e5bd70c3f0). Validation: 6 of 6 passed in 16.20 s; both converter projects from the root: 21 files, 318 tests passed. Three deliberate mistakes in packageFiles.ts (layout, presets, sheet) each failed their test. Deviations: test written before the setup; import path in a string constant so that tsc passes on a fresh checkout; a 60 s limit on the beforeAll, which loads the core and Platinum from source; the exit code check is execFileSync's own error, which carries the command's stderr; a few extra assertions. verify not run (tests and test config only).
