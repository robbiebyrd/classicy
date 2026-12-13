---
id: 0254-nj4
title: 'Storybook: describe the desktop, dialogs, system and extensions stories'
purpose: A person browsing Storybook reads what each Desktop, Dialogs, System and Extensions component is and what each of its stories shows.
type: impr
status: complete
priority: "3"
effort: L
created: "2026-12-13T17:46:15.302Z"
updated: "2026-12-13T18:12:14.453Z"
started: "2026-12-13T18:06:07.407Z"
completed: "2026-12-13T18:12:13.177Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 15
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
    - ["0023-qj0", "included", ["5.4"]]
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

# Storybook: describe the desktop, dialogs, system and extensions stories

## Problem Statement

The 33 story files under Desktop, Dialogs, System and Extensions: Docs pages open on a source comment written for maintainers, or on nothing; some stories have no description; descriptions use em dashes and Mac-only wording.

**Impact:** Storybook is where a person first meets each component. A page that opens on measurements and internals does not tell them what the component is for.

## Steps

### 1: List the group and see the check fail

Add the group to `READABLE_STORY_GROUPS` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` fails, naming the files and stories to fix.

### 2: Read each component

Its source comment and props, and its reference row under `docs/reference/`. Note what the person at the desktop sees and how the packages differ.

### 3: Write the descriptions

Per file: a component description of two to five sentences in the meta's `parameters.docs.description.component`; a description on every story; each existing description brought to the wording rules of design plan 0022-28j. A desktop story says what the person does on the desktop to see it. Nothing outside comments and the description parameter changes.

### 4: Check and commit

`pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` and `pnpm storybook:typecheck` pass; biome is clean on the touched files; the diff holds only comment lines and description parameters.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] VERIFY: pnpm storybook:typecheck
- [x] Every file in the group has a component description, every story has a description, and none holds an em dash.
- [x] [MANUAL] The diff changes only comments and `parameters.docs.description`: no story name, arg, render or play function differs.
- [x] [MANUAL] No description names an operating system or a package as the owner of a behavior every package has.

## Files

- `src/**/*.stories.tsx` - Component and story descriptions in the 33 story files under Desktop, Dialogs, System and Extensions
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_STORY_GROUPS` gains the group

## Work Log

### 2026-12-13T18:12:14.453Z - Section 5.4 done: commit c0479b7b8. The 30 pages under Desktop, Dialogs, System and Extensions (Apple Guide included) open with a description for a person. 4 missing story descriptions added, 29 em dashes removed, long descriptions split into paragraphs. One non-comment line changed: the cursor page's description string no longer calls the cursor roles Mac OS 8's. Docs test 24/24 with the four groups listed; storybook:typecheck and biome clean.
