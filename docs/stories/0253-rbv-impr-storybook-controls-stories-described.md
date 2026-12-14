---
id: 0253-rbv
title: 'Storybook: describe every control and its stories'
purpose: A person browsing Storybook reads what each Controls component is and what each of its stories shows.
type: impr
status: complete
priority: "3"
effort: L
created: "2026-12-13T17:46:13.510Z"
updated: "2026-12-13T18:07:29.838Z"
started: "2026-12-13T18:01:33.668Z"
completed: "2026-12-13T18:06:01.583Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 14
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/**/*.stories.tsx
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["5.3"]]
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

# Storybook: describe every control and its stories

## Problem Statement

The 46 story files under Controls: Docs pages open on a source comment written for maintainers, or on nothing; some stories have no description; descriptions use em dashes and Mac-only wording.

**Impact:** Storybook is where a person first meets each component. A page that opens on measurements and internals does not tell them what the component is for.

## Steps

### 1: List the group and see the check fail

Add the group to `READABLE_STORY_GROUPS` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` fails, naming the files and stories to fix.

### 2: Read each component

Its source comment and props, and its reference row under `docs/reference/`. Note what the person at the desktop sees and how the packages differ.

### 3: Write the descriptions

Per file: a component description of two to five sentences in the meta's `parameters.docs.description.component`; a description on every story; each existing description brought to the wording rules of design plan 0022-28j. Nothing outside comments and the description parameter changes.

### 4: Check and commit

`pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` and `pnpm storybook:typecheck` pass; biome is clean on the touched files; the diff holds only comment lines and description parameters.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: pnpm storybook:typecheck
- [x] Every file in the group has a component description, every story has a description, and none holds an em dash.
- [x] [MANUAL] The diff changes only comments and `parameters.docs.description`: no story name, arg, render or play function differs.
- [x] [MANUAL] No description names an operating system or a package as the owner of a behavior every package has.

## Files

- `src/**/*.stories.tsx` - Component and story descriptions in the 46 story files under Controls
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_STORY_GROUPS` gains the group

## Work Log

### 2026-12-13T18:06:02.065Z - Section 5.3 done: commit adf854e69. All 45 Controls pages open with a description written for a person (what it is, when to use it, how packages differ), as a comment above the meta. 1 missing story description added, 33 em dashes removed, 3 long descriptions split. The diff is comments only. Docs test 23/23 with Controls listed; storybook:typecheck and biome clean.

### 2026-12-13T18:07:29.838Z - Follow-up commit c9b3e82da: the reader took a story file's title from data above the meta, so 3 Controls pages (contextual menu, its target, table) had escaped the check. Fixed test-first; the 3 pages are described; Controls is now 48 files.
