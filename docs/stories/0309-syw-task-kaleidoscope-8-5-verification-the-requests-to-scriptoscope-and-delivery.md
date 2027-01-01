---
id: 0309-syw
title: 'Kaleidoscope 8.5: Verification, the requests to Scriptoscope and delivery'
purpose: The whole branch is verified, the three requests to Scriptoscope's author are drafted, and the work is handed to the owner.
type: task
status: complete
priority: "3"
effort: M
created: "2026-12-29T04:00:09.263Z"
updated: "2027-01-01T00:20:07.467Z"
started: "2026-12-30T01:50:07.510Z"
completed: "2027-01-01T00:20:05.854Z"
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

- [x] VERIFY: pnpm test && pnpm build:source
- [x] The whole branch is verified, the three requests to Scriptoscope's author are drafted, and the work is handed to the owner.

## Work Log

### 2026-12-30T01:50:40.381Z - Step 3: the drafts for Scriptoscope's author are written in packages/kaleidoscope-converter/.work/scriptoscope-requests.md; nothing was sent. Deviations: a fourth draft reports the decoder's fault with a BinHex file whose data fork is empty, and the header surface is left out of the third, because composeHeaderSurface does run under Node when it is given a whole composition context.

### 2026-12-30T01:50:40.892Z - Step 4: the final review of 4d1689899 ran as four reviewers by area, not one. Each finding was checked by a second agent and all held. The critical one: in some schemes the title covers the control boxes, so they cannot be pressed. Others: --force could delete an unrelated folder, a plain BinHex file could not be read, and text colors of dialogs and panes were dropped. The fixes are in four groups, each on its own branch with its own review: input (57c6ba7c8, review passed), colors (491242c44, in review), checks and documents (1d2d28d96, in review), window frames (9c289d2ad, still being written).

### 2026-12-30T01:50:41.411Z - Added to the plan's work: scroll bars of the example schemes (37e2c52d2) and titles of odd width (eef2e5f1e), both reviewed and on pull request 422; a check of the 18 example schemes in the page, which found faults in list headers, control boxes beside a title and long titles (branch feat/kaleidoscope-converter-titles, under way); the window header, now compared with Scriptoscope and exact in all 14 schemes that have it (0dab166d3, not merged yet), so window.header leaves the unchecked list; and the large bevel button, to be checked the same way (under way).

### 2026-12-30T04:55:55.920Z - Step 1: CI's five checks are green on pull request 422 at a5b984ac8, which holds every fix of the final review; 867 converter tests and 17 registration tests pass. Step 4: all 28 findings are settled; two follow-up faults in text colors (92d47c41f) and one in the check of long titles (d0c1c7ee5) were found by the reviews of the fixes and corrected. Step 2 is running on the same commit, in Chromium and Firefox.

### 2027-01-01T00:20:07.467Z - Done on 54762bc7c, pull request 422. Step 1: CI's five checks are green; 893 converter tests and 17 registration tests. Step 2: check:pixels on the Reference scheme, 222 states in Chromium and 222 in Firefox with 0 pixels different, and on 1138 in Chromium with no exact part different; check:schemes converts all 18; check:host builds a new app with the converted package (the last two on the branch that also holds the core parts). Step 4: a last look at the whole work gave 13 problems and the reviews of their fixes 5 more; all are fixed. In the converter: a limit on colors, text colors that do not show, a window rolled up behind another, a bar with no title, boxes that stay in the frame, and art without a slice record, which the report now says is stretched whole. Step 5: handed over in the final report. The converter's use of the core parts is in pull request 423, by the owner's ruling.
