---
id: 0255-m5e
title: 'Storybook: describe each Appearance Package''s stories'
purpose: A person browsing Storybook reads what each Appearance component is and what each of its stories shows.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:46:17.674Z"
updated: "2026-12-13T18:16:36.798Z"
started: "2026-12-13T18:12:17.902Z"
completed: "2026-12-13T18:16:35.488Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 16
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/**/*.stories.tsx
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["5.5"]]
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

# Storybook: describe each Appearance Package's stories

## Problem Statement

The 12 story files under Appearance: Docs pages open on a source comment written for maintainers, or on nothing; some stories have no description; descriptions use em dashes and Mac-only wording.

**Impact:** Storybook is where a person first meets each component. A page that opens on measurements and internals does not tell them what the component is for.

## Steps

### 1: List the group and see the check fail

Add the group to `READABLE_STORY_GROUPS` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` fails, naming the files and stories to fix.

### 2: Read each component

Its source comment and props, and its reference row under `docs/reference/`. Note what the person at the desktop sees and how the packages differ.

### 3: Write the descriptions

Per file: a component description of two to five sentences in the meta's `parameters.docs.description.component`; a description on every story; each existing description brought to the wording rules of design plan 0022-28j. These stories are a package's own, so naming its operating system is right. Nothing outside comments and the description parameter changes.

### 4: Check and commit

`pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` and `pnpm storybook:typecheck` pass; biome is clean on the touched files; the diff holds only comment lines and description parameters.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: pnpm storybook:typecheck
- [x] Every file in the group has a component description, every story has a description, and none holds an em dash.
- [x] [MANUAL] The diff changes only comments and `parameters.docs.description`: no story name, arg, render or play function differs.
- [x] [MANUAL] No description names an operating system or a package as the owner of a behavior every package has.

## Files

- `packages/appearance/**/*.stories.tsx` - Component and story descriptions in the 12 story files under Appearance
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_STORY_GROUPS` gains the group

## Work Log

### 2026-12-13T18:16:36.797Z - Section 5.5 done: commits 0faa20beb and c93de10b4. The 13 Appearance pages (System 7's eight, Windows 98's five) open with a description, and 66 stories that had none (their text sat on the scene function, where Storybook does not read it) now have a short one. Comments only. The docs test now checks every tracked story file, all 91, in place of a list of groups; a page under a new group was shown to escape before and fail after. Docs test 24/24; storybook:typecheck and biome clean.
