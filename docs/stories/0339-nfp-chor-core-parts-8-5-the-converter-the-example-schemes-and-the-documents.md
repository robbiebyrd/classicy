---
id: 0339-nfp
title: 'Core parts 8.5: The converter: the example schemes and the documents'
purpose: The 18 example schemes convert with the five parts, and the converter's documents list them as converted.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:07:14.748Z"
updated: "2026-12-30T01:16:37.397Z"
started: "2026-12-29T23:18:25.730Z"
completed: "2026-12-30T01:16:31.820Z"
tags:
  - kaleidoscope
  - core-parts
  - converter
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 73
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/README.md
      - packages/kaleidoscope-converter/AGENTS.md
      - docs/APPEARANCE-PACKAGES.md
  stories:
    - ["0336-r4w", "depends"]
    - ["0337-t7q", "depends"]
    - ["0338-xs4", "depends"]
  plans:
    - ["0028-rsw", "included", ["8.5"]]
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

# Core parts 8.5: The converter: the example schemes and the documents

## Problem Statement

The converter's README and guide say the five parts are not converted or unused, and the 18-scheme check has not run with them.

This story is section 8.5 of implementation plan `0028-rsw` ("The converter: the example schemes and the documents"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The documents would contradict the report, and a scheme that breaks one of the five conversions would go unseen.

## Steps

### 1: Convert the 18 example schemes

Expected: each scheme matches its locked SHA-256 and converts without a throw. The full text is Step 1 of plan `0028-rsw`, section 8.5. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts`

### 2: Write the documents

In the package's README. The full text is Step 2 of plan `0028-rsw`, section 8.5.

### 3: Run the checks

Expected: PASS. The full text is Step 3 of plan `0028-rsw`, section 8.5. Command: `pnpm --filter @classicy/kaleidoscope-converter run test && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check packages/kaleidoscope-converter`

### 4: Commit

Message: `docs(kaleidoscope-converter): the five parts it now converts`. The full text is Step 4 of plan `0028-rsw`, section 8.5. Command: `git add packages/kaleidoscope-converter/README.md packages/kaleidoscope-converter/AGENTS.md docs/APPEARANCE-PACKAGES.md`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter run test && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] The 18 example schemes convert with the five parts, and the converter's documents list them as converted.
- [x] The work is committed with the message section 8.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/README.md` - Changed: The converter's README: what is not converted, and the five parts that now are.
- `packages/kaleidoscope-converter/AGENTS.md` - Changed: The converter's guide.
- `docs/APPEARANCE-PACKAGES.md` - Changed: The five parts a converted package draws.

## Work Log

### 2026-12-30T00:19:16.609Z - 8.5: cf2fc04f0 and 9a88fb4d0 (the review's seven corrections of wording), merged as 46e365c67. All 18 example schemes convert; the table of statuses is in the section's report: 383 exact, 214 approximate, 103 unchecked, 233 not-converted, 62 unused, before the later corrections. Checked by the orchestrator on the merged branch: 816 + 16 converter tests, 37 document tests, types and Biome pass; the pixel check on the Reference scheme shows 212 states with 0 different pixels. Deviations: docs/architecture/theming.md has the detail, since the package's guide is limited to 80 lines. For the owner: the example schemes disagree on the order of the alternate zoom box's columns (1138 against apple-lisa); the code follows the ruling, 1138.
