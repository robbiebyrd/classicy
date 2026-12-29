---
id: 0291-szv
title: 'Kaleidoscope 4.5: A converted package registers'
purpose: A test proves that a converted Reference package registers when a host imports it.
type: chor
status: pending
priority: "3"
effort: S
created: "2026-12-29T03:59:40.195Z"
updated: "2026-12-29T03:59:40.195Z"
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

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration
- [ ] A test proves that a converted Reference package registers when a host imports it.
- [ ] The work is committed with the message section 4.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/test/registration/globalSetup.ts` - New: Converts the fixture into `.work/registration/` before the jsdom tests
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - New: The converted package registers and passes the schemas
- `packages/kaleidoscope-converter/vitest.registration.config.ts` - Changed: The jsdom project, for `test/registration/` only

## Work Log
