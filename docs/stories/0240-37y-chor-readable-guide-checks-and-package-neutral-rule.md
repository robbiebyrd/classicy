---
id: 0240-37y
title: Readable-guide checks, the preservation script and the package-neutral rule
purpose: Two tests and one written rule keep the rewritten guides readable.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-13T17:01:46.611Z"
updated: "2026-12-13T17:09:57.738Z"
started: "2026-12-13T17:07:17.431Z"
completed: "2026-12-13T17:09:57.015Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 1
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
      - AGENTS.md
      - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["1.1", "1.2"]]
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
---

# Readable-guide checks, the preservation script and the package-neutral rule

## Problem Statement

Nothing stops a guide section from opening on a code block, or a pointer to the reference from being a bare `§` with no link. Nothing tells a later author that a guide must not describe a framework feature as Mac OS's.

**Impact:** The rewrite would decay with the next doc change, and a future Appearance Package (IRIX, Solaris, NeXTSTEP) would inherit Mac-only wording.

## Steps

### 1: Write the failing fixture tests

In `src/Appearance/ClassicyDocsStructure.repo.test.ts`, a `describe("readable guides")` with `it("reports a heading followed directly by a code fence or a table")` and `it("reports a § outside a link")`, with the inputs and expected values plan 0023-qj0 section 1.1 gives. Run `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`: FAIL with `bareHeadings is not defined`.

### 2: Implement the checks

`bareHeadings(text)`, `unlinkedSectionSigns(text)`, `const READABLE_GUIDES: string[] = []` and `it("keeps the readable guides readable")` over the listed files. The test file passes.

### 3: Write the preservation script

`.superpowers/docs-preserve.py <base-ref> <file>…` compares code blocks, headings, table rows, identifiers and link targets with the base text. Prove it: `same` and exit 0 on the untouched tree; exit 1 naming the block when one character inside a code block is changed by hand, and `same` again once it is put back.

### 4: Commit the checks and the spec

Add the test file, and the spec with `git add -f` (its directory is git-ignored).

### 5: Add the rule to AGENTS.md

One bullet in Hard rules, after "American English": docs name an operating system or a package for a control or behavior only when it is exclusive to that package; elsewhere they describe the feature and give a package's name for it as an example. Commit it alone.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] The two fixture tests were seen to fail before `bareHeadings` and `unlinkedSectionSigns` existed.
- [x] `.superpowers/docs-preserve.py` exits 1 and names the block when a code block changes, and exits 0 on an untouched tree.
- [x] `AGENTS.md`'s Hard rules hold the package-neutral rule.
- [x] The spec is committed on the branch.

## Files

- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and their tests
- `AGENTS.md` - One Hard rule
- `docs/superpowers/specs/2026-12-13-human-readable-guides-design.md` - The approved design, force-added

## Work Log

### 2026-12-13T17:09:57.738Z - Commits dec154a89 (checks, spec) and 824838598 (AGENTS.md rule) on docs/human-readable-guides. Fixture tests seen to fail (bareHeadings, unlinkedSectionSigns, READABLE_GUIDES not defined), then 18/18. Preservation script: 45 'same' over the nine untouched files, exit 0; one changed character in a README code block named the block and exited 1. Ruling: the § check reads the whole text because a link's text may wrap across lines.
