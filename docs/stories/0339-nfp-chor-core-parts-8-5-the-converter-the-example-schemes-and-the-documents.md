---
id: 0339-nfp
title: 'Core parts 8.5: The converter: the example schemes and the documents'
purpose: The 18 example schemes convert with the five parts, and the converter's documents list them as converted.
type: chor
status: pending
priority: "3"
effort: S
created: "2026-12-29T06:07:14.748Z"
updated: "2026-12-29T06:07:14.748Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
---

# Core parts 8.5: The converter: the example schemes and the documents

## Problem Statement

The converter's README and guide say the five parts are not converted or unused, and the 18-scheme check has not run with them.

This story is section 8.5 of implementation plan `0028-rsw` ("The converter: the example schemes and the documents"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The documents would contradict the report, and a scheme that breaks one of the five conversions would go unseen.

## Steps

### 1: Convert the 18 example schemes

Expected: each scheme matches its locked SHA-256 and converts without a throw. The full text is Step 1 of plan `0028-rsw`, section 8.5. Command: `pnpm --filter @classicy/kaleidoscope-converter run check:schemes`

### 2: Write the documents

In the package's README, the table of parts: the five rows change from "not converted" or "unused" to what the conversion gives, each with one sentence on what a scheme without the art gets (Platinum's part, or the scheme's plain part). The full text is Step 2 of plan `0028-rsw`, section 8.5.

### 3: Run the checks

Expected: PASS. The full text is Step 3 of plan `0028-rsw`, section 8.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec biome check packages/kaleidoscope-converter docs/APPEARANCE-PACKAGES.md`

### 4: Commit

Message: `docs(kaleidoscope-converter): the five parts it now converts`. The full text is Step 4 of plan `0028-rsw`, section 8.5. Command: `git add packages/kaleidoscope-converter/README.md packages/kaleidoscope-converter/AGENTS.md docs/APPEARANCE-PACKAGES.md`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [ ] The 18 example schemes convert with the five parts, and the converter's documents list them as converted.
- [ ] The work is committed with the message section 8.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/README.md` - Changed: The converter's table of parts.
- `packages/kaleidoscope-converter/AGENTS.md` - Changed: The converter's guide.
- `docs/APPEARANCE-PACKAGES.md` - Changed: The five parts a converted package draws.

## Work Log
