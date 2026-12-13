---
id: 0244-2cd
title: 'HOSTING.md: say what each section solves, and link every pointer'
purpose: A person putting Classicy inside their own application can tell which sections apply to them.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:01:55.020Z"
updated: "2026-12-13T17:31:43.222Z"
started: "2026-12-13T17:28:29.511Z"
completed: "2026-12-13T17:31:42.680Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 5
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/HOSTING.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["3.1"]]
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
---

# HOSTING.md: say what each section solves, and link every pointer

## Problem Statement

`docs/HOSTING.md` lists settings by bundler and by problem without saying who has the problem. Its ten pointers to the reference are bare `§` numbers, and six paragraphs run past 80 words.

**Impact:** A host hits a blank desktop or broken asset URLs and cannot find the section that explains it.

## Steps

### 1: See the check fail

Add `docs/HOSTING.md` to `READABLE_GUIDES`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` fails listing its `§` signs outside a link.

### 2: Read the source

`docs/reference/01-installation-and-setup.md`, `docs/architecture/build.md`, `example/vite.config.ts` and the source of `Classicy`, `ClassicyAppManagerProvider` and `ClassicyDesktop`.

### 3: Rewrite the file

The opening says what hosting means and what each section solves; each section opens with the problem it solves and who has it. Apply the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. Every fact, code sample, table row and heading stays in its section; an operating system or package is named only for what is its alone.

### 4: Check and commit

`python3 .superpowers/docs-preserve.py origin/main docs/HOSTING.md` reports code blocks, headings and table rows `same`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` passes; commit the file with the test's list entry.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main docs/HOSTING.md
- [x] [MANUAL] Each section of `docs/HOSTING.md` opens by saying the problem it solves and who has it.
- [x] [MANUAL] Every pointer to the reference is a link whose sentence says what is there.

## Files

- `docs/HOSTING.md` - Rewritten in place
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES` gains the file

## Work Log

### 2026-12-13T17:31:43.222Z - Section 3.1 done: commit 7b0073afb rewrites docs/HOSTING.md. It opens with what a host is; each section says when it applies; dense paragraphs became lists; every pointer to the reference is a link. The check failed on the old text (13 lines) and passes on the new (18/18). Preservation script: all same. Story complete.
