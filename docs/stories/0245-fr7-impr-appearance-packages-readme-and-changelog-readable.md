---
id: 0245-fr7
title: APPEARANCE-PACKAGES.md, the root README and UPGRADING.md
purpose: The three short entry documents open each section with a sentence and describe Classicy without favoring one look.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:01:57.357Z"
updated: "2026-12-13T17:34:37.509Z"
started: "2026-12-13T17:31:47.624Z"
completed: "2026-12-13T17:34:36.882Z"
tags:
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
      - docs/APPEARANCE-PACKAGES.md
      - README.md
      - docs/UPGRADING.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["3.2", "3.3"]]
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

# APPEARANCE-PACKAGES.md, the root README and UPGRADING.md

## Problem Statement

`docs/APPEARANCE-PACKAGES.md`'s Windows 98 section is three dense paragraphs; `README.md` has two sections that open on a code block or table; `docs/UPGRADING.md` has one, and a bare `§` pointer.

**Impact:** These are the first pages a person reads; dense or bare openings there cost the most readers.

## Steps

### 1: See the checks fail

Add the three files to `READABLE_GUIDES`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` fails listing `README.md`'s 2 and `docs/UPGRADING.md`'s 1 bare headings and the `§` signs outside a link.

### 2: Rewrite APPEARANCE-PACKAGES.md

The Windows 98 section becomes short paragraphs and lists (what it draws, the shell it adds, what it ships); "Writing a package" says what a package is made of before its pointer, which becomes a link. Commit it with its list entry.

### 3: Rewrite README.md and fix UPGRADING.md

`README.md`: each section opens with a sentence and long paragraphs are split, with Classicy described as three looks over one framework. `docs/UPGRADING.md`: the two mechanical fixes only. Commit both with their list entries.

### 4: Check nothing was lost

`python3 .superpowers/docs-preserve.py origin/main docs/APPEARANCE-PACKAGES.md README.md docs/UPGRADING.md` reports code blocks, headings and table rows `same`.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main docs/APPEARANCE-PACKAGES.md README.md docs/UPGRADING.md
- [x] [MANUAL] No paragraph in the Windows 98 section of `docs/APPEARANCE-PACKAGES.md` runs past about 80 words.
- [x] [MANUAL] `README.md` does not describe a framework feature as one look's.

## Files

- `docs/APPEARANCE-PACKAGES.md` - Shorter paragraphs; the pointer is a link
- `README.md` - Each section opens with a sentence
- `docs/UPGRADING.md` - The two mechanical fixes
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES` gains the three files

## Work Log

### 2026-12-13T17:33:05.311Z - Section 3.2 done: commit 7781422ec rewrites docs/APPEARANCE-PACKAGES.md (what a package is, Windows 98's long paragraphs as lists, reference pointers as links). Check failed on the old text and passes on the new; preservation script: all same. Now on section 3.3 (root README and UPGRADING).

### 2026-12-13T17:34:37.509Z - Section 3.3 done: commit 8fc4c457b rewrites README.md and docs/UPGRADING.md. Each section is introduced; UPGRADING's two longest table cells moved to notes. One fact corrected in the README: a new app gets no system-menu entry unless it passes addSystemMenu. Check failed on the old text (4 entries) and passes on the new; preservation script: all same. Story complete.
