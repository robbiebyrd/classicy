---
id: 0309-syw
title: 'Kaleidoscope 8.5: Verification, the requests to Scriptoscope and delivery'
purpose: The whole branch is verified, the three requests to Scriptoscope's author are drafted, and the work is handed to the owner.
type: task
status: pending
priority: "3"
effort: M
created: "2026-12-29T04:00:09.263Z"
updated: "2026-12-29T04:00:09.263Z"
tags:
  - kaleidoscope
  - delivery
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 43
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
  stories:
    - ["0305-guf", "depends"]
    - ["0307-kbi", "depends"]
    - ["0308-mm3", "depends"]
  plans:
    - ["0026-dxy", "included", ["8.5"]]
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

# Kaleidoscope 8.5: Verification, the requests to Scriptoscope and delivery

## Problem Statement

Before delivery: CI's five checks, the three on-demand checks once more from a clean build, three requests to Scriptoscope's author as drafts that are never posted, the final review, and the hand-over.

This story is section 8.5 of implementation plan `0026-dxy` ("Verification, the requests to Scriptoscope and delivery"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The branch would reach the owner unverified.

## Steps

### 1: Run CI's five checks

Expected: each ends without an error. The full text is Step 1 of plan `0026-dxy`, section 8.5. Command: `pnpm exec biome check packages/kaleidoscope-converter src/SystemFolder/SystemResources/Window src/Appearance bin docs && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`

### 2: Run the three on-demand checks once more, from a clean build

Expected: the pixel check with 0 pixels different for every exact part; 18 schemes converted; the fresh host built. The full text is Step 2 of plan `0026-dxy`, section 8.5. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkHost.ts`

### 3: Draft the three requests

The full text is Step 3 of plan `0026-dxy`, section 8.5.

### 4: Ask for the final review

One reviewer on the whole branch against the design `0025-azx` and this plan, told to change nothing and to run no command that alters git or deletes files. The full text is Step 4 of plan `0026-dxy`, section 8.5.

### 5: Hand over

Tell the owner: the branch and its commits, the results of the three on-demand checks, the list of `unchecked` and `not-converted` parts of the fixture, the drafts' path, and the two things only the owner can do (Next steps). The full text is Step 5 of plan `0026-dxy`, section 8.5.

## Acceptance Criteria

- [ ] VERIFY: pnpm test && pnpm build:source
- [ ] The whole branch is verified, the three requests to Scriptoscope's author are drafted, and the work is handed to the owner.

## Work Log
