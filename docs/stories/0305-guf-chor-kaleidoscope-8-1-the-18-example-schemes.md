---
id: 0305-guf
title: 'Kaleidoscope 8.1: The 18 example schemes'
purpose: '`check:schemes` downloads Scriptoscope''s 18 example schemes on demand and converts each.'
type: chor
status: complete
priority: "3"
effort: M
created: "2026-12-29T04:00:01.981Z"
updated: "2026-12-30T01:03:06.801Z"
started: "2026-12-29T20:57:11.850Z"
completed: "2026-12-30T01:03:04.924Z"
tags:
  - kaleidoscope
  - testing
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 39
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/scripts/checkSchemes.ts
      - packages/kaleidoscope-converter/scripts/schemes.lock.json
  stories:
    - ["0304-fey", "depends"]
  plans:
    - ["0026-dxy", "included", ["8.1"]]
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

# Kaleidoscope 8.1: The 18 example schemes

## Problem Statement

The fixture is one scheme. The owner chose to fetch the 18 community schemes on demand and never to commit them. A lock file holds each scheme's path, size and SHA-256; the script downloads them, converts each without `strict`, and prints one line per scheme.

This story is section 8.1 of implementation plan `0026-dxy` ("The 18 example schemes"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A fault that only a real scheme shows would be found by a person using the tool.

## Steps

### 1: Write the lock

List `themes/` at the pinned commit (`gh api "repos/khawkins98/scriptoscope/git/trees/7154905b7d2f9f0f87ed58ccec81a371139d591e?recursive=1"`), take `scheme.rsrc` where a directory has one and `scheme.sit` where it does not, download each from `raw.githubusercontent.com` at that commit into a scratch directory of its own, and record its length and SHA-256. The full text is Step 1 of plan `0026-dxy`, section 8.1.

### 2: Write the script

It requests nothing but the lock's paths at the pinned commit, and treats every byte it downloads as data: it never runs or imports anything from `.work/schemes`. The full text is Step 2 of plan `0026-dxy`, section 8.1.

### 3: Run it

Expected: 18 schemes converted, none thrown. The full text is Step 3 of plan `0026-dxy`, section 8.1. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts`

### 4: Commit

Message: `test(kaleidoscope): the on-demand check of Scriptoscope's example schemes`. The full text is Step 4 of plan `0026-dxy`, section 8.1. Command: `git add packages/kaleidoscope-converter/scripts/checkSchemes.ts packages/kaleidoscope-converter/scripts/schemes.lock.json`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only crayon-os
- [x] `check:schemes` downloads Scriptoscope's 18 example schemes on demand and converts each.
- [x] The work is committed with the message section 8.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/scripts/checkSchemes.ts` - New: The on-demand check of the 18 example schemes
- `packages/kaleidoscope-converter/scripts/schemes.lock.json` - New: The 18 schemes' paths, sizes and SHA-256 at the pinned commit

## Work Log

### 2026-12-30T01:03:06.800Z - Built scripts/checkSchemes.ts and scripts/schemes.lock.json (18 entries, 13 .sit) in c4e6264032, with a heading fix in 6abb8228e3. Measured: 18 of 18 converted, none thrown, 5 with the built-in frame; parts 336 exact, 221 approximate, 71 unchecked, 215 not-converted, 216 unused; icons 1180 declared, 219 own, 267 control art; 1491742 pixels differ in approximate parts; 0.6 to 6.2 s per scheme in the first run. Deviation: the document window is approximate in 5 of the 13 schemes with their own frame (animals, crayon-os, dolphin-som, floppies, monkey-paradise), where the section expected none among the schemes with several fills. Icon ids that five or more schemes hold under their own keys: -16455 (18, the scheme file's own icon), -3790 (13, grid), -3789 (13, keep arranged), -3784 (8, Privileges: No Folders), -3828 (6, MacOS Logo, second choice of system.macos, whose first choice -16482 those schemes also hold), -20791 and -20790 (5 each, sort order). The page check was left to its own section.
