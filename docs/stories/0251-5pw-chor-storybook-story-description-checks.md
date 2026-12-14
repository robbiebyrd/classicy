---
id: 0251-5pw
title: Checks that every Storybook page and story is described
purpose: A story added later without a description, or with an em dash in one, fails the docs test.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-13T17:46:08.859Z"
updated: "2026-12-13T17:57:53.903Z"
started: "2026-12-13T17:55:00.108Z"
completed: "2026-12-13T17:57:52.553Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 12
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
      - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["5.1"]]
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

# Checks that every Storybook page and story is described

## Problem Statement

Nothing checks Storybook's descriptions: 71 of 564 stories have none and 20 Docs pages open on nothing.

**Impact:** Without a check the descriptions written now decay with the next component.

## Steps

### 1: Write the failing fixture tests

Inline fixtures for `storyDocs(text)`: a meta description is read, a story comment is read, a story without one has `doc: null`, and a non-story export is not counted.

### 2: Write `storyDocs` and see the fixtures pass

A line reader; no TypeScript parser.

### 3: Add the file check with no group listed

It reads every tracked story file whose title starts with a group in `READABLE_STORY_GROUPS`; the list starts empty.

### 4: Record the Storybook part in the spec and commit

Add the design plan's Storybook and section-title text to the spec file.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] `storyDocs` is tested on inline fixtures that were seen to fail first.
- [x] The spec file holds the Storybook part and the owner's section titles.

## Files

- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `storyDocs`, `READABLE_STORY_GROUPS` and the three assertions
- `docs/superpowers/specs/2026-12-13-human-readable-guides-design.md` - The Storybook part

## Work Log

### 2026-12-13T17:57:53.903Z - Section 5.1 done: commit fb33f57a9. storyDocs and storyProblems were written test-first (5 fixtures failed with 'storyDocs is not defined', then 23/23). Tried on all 91 story files: 83 pages lack a description of their own, 71 stories lack one, 61 descriptions hold an em dash. READABLE_STORY_GROUPS is empty; each group joins in 5.3 to 5.5. Descriptions go in a JSDoc comment above the meta, as Storybook recommends (the check accepts the parameter too). Spec updated.
