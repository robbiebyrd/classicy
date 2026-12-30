---
id: 0308-mm3
title: 'Kaleidoscope 8.4: Documentation'
purpose: The converter has its README and its agent guide, and the repository's documents name it.
type: chor
status: complete
priority: "3"
effort: M
created: "2026-12-29T04:00:07.510Z"
updated: "2026-12-30T00:58:21.155Z"
started: "2026-12-29T21:24:00.918Z"
completed: "2026-12-30T00:58:10.842Z"
tags:
  - kaleidoscope
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 42
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/AGENTS.md
      - packages/kaleidoscope-converter/CLAUDE.md
      - docs/RELEASE-NOTES-4.8.md
      - packages/kaleidoscope-converter/README.md
      - AGENTS.md
      - README.md
      - docs/APPEARANCE-PACKAGES.md
      - docs/architecture/theming.md
      - docs/architecture/overview.md
      - docs/architecture/build.md
      - docs/HOSTING.md
      - docs/README.md
      - docs/UPGRADING.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  stories:
    - ["0306-r6o", "depends"]
  plans:
    - ["0026-dxy", "included", ["8.4"]]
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
  "6":
    status: complete
  "7":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 8.4: Documentation

## Problem Statement

A new package needs its README, its `AGENTS.md` and `CLAUDE.md`, its place in the repository's own documents, its release notes, and its documents in the documentation checks.

This story is section 8.4 of implementation plan `0026-dxy` ("Documentation"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** Nobody could learn that the tool exists or how to use it.

## Steps

### 1: Add the package to the documentation checks first

In `ClassicyDocsStructure.repo.test.ts`, add `packages/kaleidoscope-converter/AGENTS.md` to the list of package guides and `packages/kaleidoscope-converter/README.md` to `READABLE_GUIDES`. The full text is Step 1 of plan `0026-dxy`, section 8.4. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 2: Write the package's README

For a host author who has a scheme file and has never seen this repository. The full text is Step 2 of plan `0026-dxy`, section 8.4.

### 3: Write the package's AGENTS.md and CLAUDE.md

`CLAUDE.md` imports `AGENTS.md`, as the other packages' do. The full text is Step 3 of plan `0026-dxy`, section 8.4.

### 4: Update the repository's own documents

Root `AGENTS.md`: the count of packages (six), a row in the package table, the commands for the package's tests, build and three checks. The full text is Step 4 of plan `0026-dxy`, section 8.4.

### 5: Write the release notes

`docs/RELEASE-NOTES-4.8.md`, in the form of `docs/RELEASE-NOTES-4.0.md`, and a row in the table of `docs/UPGRADING.md`. The full text is Step 5 of plan `0026-dxy`, section 8.4.

### 6: Run the documentation checks and the linter

Expected: PASS, and no Biome finding in the files touched. The full text is Step 6 of plan `0026-dxy`, section 8.4. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts && pnpm exec biome check packages/kaleidoscope-converter docs AGENTS.md README.md`

### 7: Commit

Message: `docs: the Kaleidoscope scheme converter`. The full text is Step 7 of plan `0026-dxy`, section 8.4. Command: `git add packages/kaleidoscope-converter/README.md packages/kaleidoscope-converter/AGENTS.md packages/kaleidoscope-converter/CLAUDE.md AGENTS.md README.md docs/APPEARANCE-PACKAGES.md docs/architecture/theming.md docs/architecture/overview.md docs/architecture/build.md docs/HOSTING.md docs/README.md docs/UPGRADING.md docs/RELEASE-NOTES-4.8.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts
- [x] The converter has its README and its agent guide, and the repository's documents name it.
- [x] The work is committed with the message section 8.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/AGENTS.md` - New: The stages, the part table, the sub-layers and the commands, for contributors
- `packages/kaleidoscope-converter/CLAUDE.md` - New: Imports `AGENTS.md`
- `docs/RELEASE-NOTES-4.8.md` - New: The tool and the layout key
- `packages/kaleidoscope-converter/README.md` - Changed: How to convert a scheme and use the package, and what the report means
- `AGENTS.md` - Changed: The package's row and its commands
- `README.md` - Changed: The package's row
- `docs/APPEARANCE-PACKAGES.md` - Changed: A section on converting a Kaleidoscope scheme
- `docs/architecture/theming.md` - Changed: The three sub-layers of a converted package
- `docs/architecture/overview.md` - Changed: The sixth package
- `docs/architecture/build.md` - Changed: The package's build and its check of `dist/`
- `docs/HOSTING.md` - Changed: What a converted package needs under a Content Security Policy
- `docs/README.md` - Changed: Links to the new documents
- `docs/UPGRADING.md` - Changed: The release's row
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - Changed: The new package's documents in the documentation checks

## Work Log

### 2026-12-30T00:58:21.155Z - Built the converter's README, AGENTS.md and CLAUDE.md, the 4.8 release notes, the UPGRADING section and row, and its place in the repository's documents and documentation checks; commit d6a98b475334a1e830c76b4ddc1f21448a9bc01c. Failing first: 1 failed, 23 passed (no such guide); then 37 passed (37), Biome clean, tsc rc 0. Deviations: a README passage on the exported function; the two window kinds described as not drawn by the converter, not as missing from Classicy; the badge keys and bundle size (75 KB, 46 KB gzipped) in the notes; an introduction in plan B's form but not its text; five lines instead of one in HOSTING; the sync:versions comment names the converter ahead of 8.3. Measured: each of the 18 example schemes has 5 to 24 approximate parts. After review: 8.4 review fixes, commit 715398b1e4: the README each conversion writes says to keep the directory inside the host or install a copy with --install-links (a required part d6a98b4753 left out without reporting it); the converter's README says a real scheme often has many approximate parts, sometimes more than exact ones (measured in 8.1: 5 to 24 per scheme), and names the background past an icon view's edge among what Firefox before 121 does not draw. Three tests added, each seen to fail first; validation 37 of 37 passed. The npm link failure rests on 8.2's measurement and the Firefox limit on the code; neither was tried here.
