---
id: 0304-fey
title: 'Kaleidoscope 7.3: The Reference scheme, whole and strict'
purpose: One test pins what the converter makes of the Reference scheme, converted whole and strict.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T04:00:00.694Z"
updated: "2026-12-30T00:52:51.259Z"
started: "2026-12-29T22:19:10.361Z"
completed: "2026-12-30T00:52:49.492Z"
tags:
  - kaleidoscope
  - testing
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 38
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/test/fixtureReport.test.ts
  stories:
    - ["0303-x6s", "depends"]
    - ["0294-tae", "depends"]
  plans:
    - ["0026-dxy", "included", ["7.3"]]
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

# Kaleidoscope 7.3: The Reference scheme, whole and strict

## Problem Statement

Each part has its own tests, but nothing holds the whole result. This test converts the fixture with `strict` and pins what the tool makes of it. Nothing later may weaken it without the owner.

This story is section 7.3 of implementation plan `0026-dxy` ("The Reference scheme, whole and strict"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A later change could turn an exact part into an approximate one unseen.

## Steps

### 1: Write the test

`it("converts the Reference scheme with --strict")`: the conversion resolves. The full text is Step 1 of plan `0026-dxy`, section 7.3.

### 2: Run it

Expected: PASS. The full text is Step 2 of plan `0026-dxy`, section 7.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/fixtureReport.test.ts`

### 3: Run the whole pixel check, in Chromium and where installed in Firefox

Expected: every part reported `exact` at 0 pixels different, the fills equal, the five gestures hold. The full text is Step 3 of plan `0026-dxy`, section 7.3. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --keep && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --browser firefox`

### 4: Commit

Message: `test(kaleidoscope): the Reference scheme converts with --strict`. The full text is Step 4 of plan `0026-dxy`, section 7.3. Command: `git add packages/kaleidoscope-converter/test/fixtureReport.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/fixtureReport.test.ts
- [x] One test pins what the converter makes of the Reference scheme, converted whole and strict.
- [x] The work is committed with the message section 7.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/test/fixtureReport.test.ts` - New: Pins what the tool makes of the Reference scheme

## Work Log

### 2026-12-30T00:52:51.258Z - Built test/fixtureReport.test.ts (ac6ab80d80), which converts the Reference scheme whole with strict and pins 31 exact, 0 approximate, 9 unchecked and 6 not-converted parts, 28 unused forms, the icon kaleidoscope.icons.n16455 and the scoped sheet; 9 tests pass, and nine deliberate faults in the converter each made it fail. Full pixel check on the committed code: Chromium rc 0 and Firefox 1555 rc 0, every compared state 0 different, 24 fills equal, five gestures hold (grow by (45, 31) exact). Deviation: scripts/checkPixels.ts also changed, in its own commit (867ca2b125), to give each press its own page, because Firefox under Playwright set no :active for some later presses on a shared page (five check box and radio states had 80 to 121 different pixels before). Other deviations: the test also pins the @property rule of the triangle's turn, the reasons and the exact parts' names; scroll-bar.small is reported by its unused forms alone. The shots of the nine unchecked parts are kept for the owner.
