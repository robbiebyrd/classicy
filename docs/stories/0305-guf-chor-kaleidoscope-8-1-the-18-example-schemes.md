---
id: 0305-guf
title: 'Kaleidoscope 8.1: The 18 example schemes'
purpose: '`check:schemes` downloads Scriptoscope''s 18 example schemes on demand and converts each.'
type: chor
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T04:00:01.981Z"
updated: "2026-12-29T20:57:11.850Z"
started: "2026-12-29T20:57:11.850Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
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

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only crayon-os
- [ ] `check:schemes` downloads Scriptoscope's 18 example schemes on demand and converts each.
- [ ] The work is committed with the message section 8.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/scripts/checkSchemes.ts` - New: The on-demand check of the 18 example schemes
- `packages/kaleidoscope-converter/scripts/schemes.lock.json` - New: The 18 schemes' paths, sizes and SHA-256 at the pinned commit

## Work Log
