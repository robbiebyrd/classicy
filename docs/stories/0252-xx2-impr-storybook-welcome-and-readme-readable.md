---
id: 0252-xx2
title: Storybook's Welcome page and README
purpose: A person opening Storybook reads what Classicy is for every package, how to read a Docs page and what the toolbars do.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:46:10.861Z"
updated: "2026-12-13T18:01:28.635Z"
started: "2026-12-13T17:57:58.171Z"
completed: "2026-12-13T18:01:27.232Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 13
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - storybook/Welcome.mdx
      - storybook/README.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["5.2"]]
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

# Storybook's Welcome page and README

## Problem Statement

`storybook/Welcome.mdx` describes Classicy as a Mac OS 8 framework, links the old npm package, installs no Appearance Package, says an app gets an Apple-menu entry, and does not mention the Package toolbar. `storybook/README.md` lists parameters without saying what each section is for.

**Impact:** Welcome is the first page of the published Storybook; today it is wrong for two of the three packages.

## Steps

### 1: Read the source

`storybook/.storybook/preview.tsx`, `StorybookPackages.ts`, `ClassicyDecorators.tsx` and `StorybookSavedDesktop.ts`, and the root `README.md` for the install lines.

### 2: Rewrite Welcome

What Classicy is for every package, how to read a Docs page, what the Package and Theme toolbars do, and where to go next; corrected against the source.

### 3: Rewrite the README's prose

Each section opens with what it is for.

### 4: Check and commit

The preservation script's differences are listed with their reasons; `pnpm storybook:typecheck` passes.

## Acceptance Criteria

- [x] VERIFY: pnpm storybook:typecheck
- [x] [MANUAL] Welcome names the three Appearance Packages and the Package toolbar, and installs `@classicy/classicy` with an Appearance Package.
- [x] [MANUAL] Every statement in Welcome about what a story saves, what an app gets and what the toolbars do was checked against the source.
- [x] Every corrected fact is listed in `.superpowers/pr-notes.md`.

## Files

- `storybook/Welcome.mdx` - Rewritten for every package; corrected
- `storybook/README.md` - Each section opens with what it is for

## Work Log

### 2026-12-13T18:01:28.635Z - Section 5.2 done: commit af7f4b2d3. Welcome.mdx rewritten for all three packages and corrected in ten places against the source (npm link, peer dependencies, the missing Appearance Package import, what a story saves, the toolbars, what a new app gets; all listed for the PR). It parses as MDX. storybook/README.md opens each section with what it is for and gains 'Writing a story'. Docs tests 75/75; storybook:typecheck clean.
