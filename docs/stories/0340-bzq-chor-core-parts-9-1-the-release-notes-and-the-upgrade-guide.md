---
id: 0340-bzq
title: 'Core parts 9.1: The release notes and the upgrade guide'
purpose: The release notes and the upgrade guide name each addition and what a host can see change without asking for it.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:07:15.823Z"
updated: "2026-12-29T17:59:57.862Z"
started: "2026-12-29T17:53:26.107Z"
completed: "2026-12-29T17:59:55.412Z"
tags:
  - kaleidoscope
  - core-parts
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 74
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/RELEASE-NOTES-4.8.md
      - docs/UPGRADING.md
      - docs/AGENT-REFERENCE.md
      - docs/README.md
  stories:
    - ["0318-jgl", "depends"]
    - ["0320-hb5", "depends"]
    - ["0321-dbv", "depends"]
    - ["0325-ba1", "depends"]
    - ["0328-1nu", "depends"]
    - ["0332-aom", "depends"]
    - ["0334-hkz", "depends"]
  plans:
    - ["0028-rsw", "included", ["9.1"]]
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

# Core parts 9.1: The release notes and the upgrade guide

## Problem Statement

Three things change for a host that asks for nothing: `windowType`'s type widens, a utility window's scroll bars grow under Platinum, and the Themes tab loses a check box.

This story is section 9.1 of implementation plan `0028-rsw` ("The release notes and the upgrade guide"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A host would meet those changes with no notice.

## Steps

### 1: Write the release notes

In `docs/RELEASE-NOTES-4.8.md` (plan `0026-dxy`'s section 8.4 creates it. The full text is Step 1 of plan `0028-rsw`, section 9.1.

### 2: Add the named parts

Run the documentation guard: where it says that a citation names a part with no row in `docs/AGENT-REFERENCE.md`'s Named parts, add the row. The full text is Step 2 of plan `0028-rsw`, section 9.1. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 3: Run the checks

Expected: PASS. The full text is Step 3 of plan `0028-rsw`, section 9.1. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyPackageExports.test.ts`

### 4: Commit

Message: `docs: release notes for pop-up windows, side title bars, small scroll bars, arrow layouts and zoom directions`. The full text is Step 4 of plan `0028-rsw`, section 9.1. Command: `git add docs/RELEASE-NOTES-4.8.md docs/UPGRADING.md docs/AGENT-REFERENCE.md docs/README.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] The release notes and the upgrade guide name each addition and what a host can see change without asking for it.
- [x] The work is committed with the message section 9.1 gives, and the commit holds only the files this story names.

## Files

- `docs/RELEASE-NOTES-4.8.md` - Changed: The release notes.
- `docs/UPGRADING.md` - Changed: The link to the release notes, by its GitHub URL, and their row in the table of releases.
- `docs/README.md` - Changed: The list of release notes.
- `docs/AGENT-REFERENCE.md` - Changed: Named parts cited for the first time.

## Work Log

### 2026-12-29T17:59:57.862Z - Wrote docs/RELEASE-NOTES-4.8.md and linked it from docs/UPGRADING.md and docs/README.md (commit f01c050d49). Checked in the code: a utility window's bars under Platinum were 7 pixels (padding 6 + border 1) and are 11 (scrollbar.smallSize), normal bars 17, dock band 20; System 7 and Windows 98 set none of the four keys. Deviations: AGENT-REFERENCE.md needed no new row (the guard named none); the notes also list useThemesTab's changed options, the Finder's docking and View commands, the one-direction zoom box, three Options tab settings and two notes for host-made packages; UPGRADING.md has a "To 4.8" part. Guards: 76 tests passed.
