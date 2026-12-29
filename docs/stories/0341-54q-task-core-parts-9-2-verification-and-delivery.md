---
id: 0341-54q
title: 'Core parts 9.2: Verification and delivery'
purpose: The whole change passes CI's five checks and each package's tests, System 7 and Windows 98 are unchanged, each part was looked at in a browser, and the pull request's description is drafted.
type: task
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:07:17.690Z"
updated: "2026-12-29T06:52:06.562Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 75
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
  stories:
    - ["0340-bzq", "depends"]
  plans:
    - ["0028-rsw", "included", ["9.2"]]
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
  "6":
    status: pending
---

# Core parts 9.2: Verification and delivery

## Problem Statement

Each section runs its own tests. Nothing yet runs everything together, compares the other two packages with `main`, or looks at the parts in a running app.

This story is section 9.2 of implementation plan `0028-rsw` ("Verification and delivery"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A break between sections, or a change under System 7 or Windows 98, would reach the pull request unseen.

## Steps

### 1: Run CI's five checks

Expected: each exits 0. The full text is Step 1 of plan `0028-rsw`, section 9.2. Command: `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`

### 2: Run the packages' own tests and builds

Expected: PASS, and each package's `verify:dist` passes. The full text is Step 2 of plan `0028-rsw`, section 9.2. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && pnpm --filter @classicy/appearance-platinum build && pnpm --filter @classicy/appearance-system7 build && pnpm --filter @classicy/appearance-windows98 build`

### 3: Confirm the other two packages are unchanged

Expected: no output. The full text is Step 3 of plan `0028-rsw`, section 9.2. Command: `git diff --stat origin/main...HEAD -- packages/appearance/system7/src packages/appearance/windows98/src packages/appearance/system7/package.json packages/appearance/windows98/package.json`

### 4: Look at each part under Platinum

With the example app running, one browser, under Platinum. The full text is Step 4 of plan `0028-rsw`, section 9.2. Command: `nice -n 15 pnpm preview`

### 5: Run the parity checks that exist for the parts touched

Follow `bin/parity/README.md`, which needs a served static Storybook and a set to compare with. The full text is Step 5 of plan `0028-rsw`, section 9.2. Command: `nice -n 15 pnpm parity:compare .playwright-mcp/parity/core-parts/before .playwright-mcp/parity/core-parts/after`

### 6: Draft the pull request

Write the description to a file outside the repository: what each phase added, the assumptions listed in this plan's Residual risk with what the build found for each (the tab's place, the tear-off distance, the menu's wording, the small grip, the cell order of the alternate zoom box), every place where a test was corrected to a measured value, and the captures added. The full text is Step 6 of plan `0028-rsw`, section 9.2.

## Acceptance Criteria

- [ ] VERIFY: pnpm lint && pnpm exec tsc --noEmit -p . && pnpm test
- [ ] The whole change passes CI's five checks and each package's tests, System 7 and Windows 98 are unchanged, each part was looked at in a browser, and the pull request's description is drafted.

## Work Log
