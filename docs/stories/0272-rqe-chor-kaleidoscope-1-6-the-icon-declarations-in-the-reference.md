---
id: 0272-rqe
title: 'Kaleidoscope 1.6: The icon declarations in the reference'
purpose: The asset reference describes the kinds of system icon the tree declares.
type: chor
status: in_progress
priority: "3"
effort: XS
created: "2026-12-29T03:59:15.973Z"
updated: "2026-12-29T16:01:01.295Z"
started: "2026-12-29T16:01:01.295Z"
tags:
  - kaleidoscope
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 6
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/reference/05-asset-registries.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
      - src/Appearance/ClassicyAppearanceDocs.repo.test.ts
  stories:
    - ["0271-l9e", "depends"]
  plans:
    - ["0026-dxy", "included", ["1.6"]]
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 1.6: The icon declarations in the reference

## Problem Statement

The declarations of section 1.5 are public keys that a package or a host may register pictures for. `docs/reference/05-asset-registries.md` does not say that they exist.

This story is section 1.6 of implementation plan `0026-dxy` ("The icon declarations in the reference"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A package author could not learn that these keys exist.

## Steps

### 1: Describe the declared kinds

In `05-asset-registries.md`, in the list where "Document icons by type" stands, add an item with the bold lead "Kinds of system icon". The full text is Step 1 of plan `0026-dxy`, section 1.6.

### 2: Run the documentation checks

Expected: PASS. The full text is Step 2 of plan `0026-dxy`, section 1.6. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

### 3: Commit

Message: `docs(reference): the kinds of system icon`. The full text is Step 3 of plan `0026-dxy`, section 1.6. Command: `git add docs/reference/05-asset-registries.md`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts
- [ ] The asset reference describes the kinds of system icon the tree declares.
- [ ] The work is committed with the message section 1.6 gives, and the commit holds only the files this story names.

## Files

- `docs/reference/05-asset-registries.md` - Changed: The kinds of system icon, and the four badge keys
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - Tests
- `src/Appearance/ClassicyAppearanceDocs.repo.test.ts` - Tests

## Work Log
