---
id: 0247-ey5
title: The System 7 and Platinum package READMEs
purpose: A person choosing a look can read what the package draws and when they need its exports and stylesheets.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:02:01.417Z"
updated: "2026-12-13T17:53:34.042Z"
started: "2026-12-13T17:48:50.895Z"
completed: "2026-12-13T17:53:33.468Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 8
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/system7/README.md
      - packages/appearance/platinum/README.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["4.2", "4.3"]]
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

# The System 7 and Platinum package READMEs

## Problem Statement

`packages/appearance/system7/README.md` and `packages/appearance/platinum/README.md`: long paragraphs and sentences over 45 words, sections that list exports and stylesheets without saying when a host needs them.

**Impact:** The README is the package's page on npm; a wall of text there hides what the package is.

## Steps

### 1: Add to the checked list

Add the file to `READABLE_GUIDES`. It passes already (no bare heading, no `§`), so the entry only guards against a later one; say so in the work log.

### 2: Read the source

The package's `AGENTS.md`, its registration and layout under `src/`, and `docs/reference/08-02-appearance-packages.md`.

### 3: Rewrite the README

"What it ships" says what the package draws, then lists what is in it; "Exports" and "Strict CSP" each say when a host needs them before the code. Long paragraphs are split or become lists. The eight fixed `##` headings keep their text and order. Apply the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. Every fact, code sample and table row stays in its section. Naming this package's operating system is right here: these behaviors are the package's own.

### 4: Check and commit

`python3 .superpowers/docs-preserve.py origin/main packages/appearance/system7/README.md packages/appearance/platinum/README.md` reports code blocks, headings and table rows `same`; the docs test and the package's own suite pass; one commit per README.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-platinum exec vitest run
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main packages/appearance/system7/README.md packages/appearance/platinum/README.md
- [x] The eight fixed `##` headings keep their text and order.
- [x] [MANUAL] No paragraph runs past about 80 words and no sentence past about 45.

## Files

- `packages/appearance/system7/README.md` - Shorter sentences and paragraphs under the fixed headings
- `packages/appearance/platinum/README.md` - Shorter sentences and paragraphs under the fixed headings
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES` gains the files

## Work Log

### 2026-12-13T17:53:34.042Z - Sections 4.2 and 4.3 done: commit 9ec52c197 rewrites the System 7 and Platinum READMEs' prose. The eight fixed headings, every code block, table row, identifier and link are unchanged (preservation script: all same). Docs test and exports test 70/70; System 7 suite 415/415; Platinum suite 942/942. Both files are in READABLE_GUIDES; neither tripped the checks on main, so the entries guard against regressions only.
