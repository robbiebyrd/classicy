---
id: 0248-tq0
title: 'The create-classicy README: say what each option is for'
purpose: A person starting a new app can tell what each scaffolder option does before reading its syntax.
type: impr
status: complete
priority: "3"
effort: S
created: "2026-12-13T17:02:02.816Z"
updated: "2026-12-13T17:54:54.350Z"
started: "2026-12-13T17:53:40.228Z"
completed: "2026-12-13T17:54:53.895Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 9
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/create-classicy/README.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["4.4"]]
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

# The create-classicy README: say what each option is for

## Problem Statement

`packages/create-classicy/README.md` has three sections that open on a code block or table, and its options are listed by flag without saying what each is for.

**Impact:** `npm create classicy` is the first command a newcomer runs; its page should say what they will get.

## Steps

### 1: See the check fail

Add the file to `READABLE_GUIDES`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` fails listing its 3 bare headings.

### 2: Read the source

`packages/create-classicy/index.js`, `packages/create-classicy/templates/` and `packages/create-classicy/AGENTS.md`.

### 3: Rewrite the README

Each section opens with a sentence; each option says what it is for and when a reader would choose it, before its syntax. Apply the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. Every fact, code sample, table row and heading stays in its section; an operating system or package is named only for what is its alone.

### 4: Check and commit

`python3 .superpowers/docs-preserve.py origin/main packages/create-classicy/README.md` reports code blocks, headings and table rows `same`; the docs test and `pnpm --filter create-classicy exec vitest run` pass.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: pnpm --filter create-classicy exec vitest run
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main packages/create-classicy/README.md
- [x] [MANUAL] Each option says what it is for before its syntax.

## Files

- `packages/create-classicy/README.md` - Rewritten in place
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES` gains the file

## Work Log

### 2026-12-13T17:54:54.350Z - Section 4.4 done: commit 9c93ae1b7. The check failed first on the three headings that opened on a code block (Usage, Examples, What you get), then passed. Preservation script: all same. Docs test 70/70; create-classicy suite 24/24.
