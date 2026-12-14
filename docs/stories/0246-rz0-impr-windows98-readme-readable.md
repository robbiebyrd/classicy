---
id: 0246-rz0
title: The Windows 98 package README
purpose: A person choosing a look can read what the package draws and when they need its exports and stylesheets.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:01:59.176Z"
updated: "2026-12-13T17:37:35.031Z"
started: "2026-12-13T17:34:42.468Z"
completed: "2026-12-13T17:37:33.647Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 7
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/windows98/README.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["4.1"]]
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

# The Windows 98 package README

## Problem Statement

`packages/appearance/windows98/README.md`: long paragraphs and sentences over 45 words, sections that list exports and stylesheets without saying when a host needs them.

**Impact:** The README is the package's page on npm; a wall of text there hides what the package is.

## Steps

### 1: Add to the checked list

Add the file to `READABLE_GUIDES`. It passes already (no bare heading, no `§`), so the entry only guards against a later one; say so in the work log.

### 2: Read the source

The package's `AGENTS.md`, its registration and layout under `src/`, and `docs/reference/08-02-appearance-packages.md`.

### 3: Rewrite the README

"What it ships" says what the package draws, then lists what is in it; "Exports" and "Strict CSP" each say when a host needs them before the code. Long paragraphs are split or become lists. The eight fixed `##` headings keep their text and order. Apply the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. Every fact, code sample and table row stays in its section. Naming this package's operating system is right here: these behaviors are the package's own.

### 4: Check and commit

`python3 .superpowers/docs-preserve.py origin/main packages/appearance/windows98/README.md` reports code blocks, headings and table rows `same`; the docs test and the package's own suite pass; one commit per README.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: pnpm --filter @classicy/appearance-windows98 exec vitest run
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main packages/appearance/windows98/README.md
- [x] The eight fixed `##` headings keep their text and order.
- [x] [MANUAL] No paragraph runs past about 80 words and no sentence past about 45.

## Files

- `packages/appearance/windows98/README.md` - Shorter sentences and paragraphs under the fixed headings
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES` gains the file

## Work Log

### 2026-12-13T17:37:35.031Z - Section 4.1 done: commit f01844d83 rewrites the Windows 98 README's prose (opening, exports as a list of names, design notes, asset sources, developing, license). Its eight fixed headings and every table row are unchanged. Preservation script: all same; docs test 18/18; the package's suite 552/552. Story complete.
