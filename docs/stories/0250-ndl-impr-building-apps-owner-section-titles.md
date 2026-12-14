---
id: 0250-ndl
title: 'Building a Classicy App: the owner''s section titles'
purpose: A reader scanning the contents sees plain titles (Apps, Windows, App State, Register an App) and one section per topic.
type: impr
status: complete
priority: "3"
effort: S
created: "2026-12-13T17:46:01.040Z"
updated: "2026-12-13T17:48:39.332Z"
started: "2026-12-13T17:46:54.221Z"
completed: "2026-12-13T17:48:38.773Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 11
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/BUILDING-APPS.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["2.8"]]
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

# Building a Classicy App: the owner's section titles

## Problem Statement

Sections 4 to 7 of `docs/BUILDING-APPS.md` are titled by component and API name, and section 16 holds three unrelated features under one heading.

**Impact:** The titles are the guide's table of contents; a title that names an API tells a newcomer nothing until they know the API.

## Steps

### 1: List every reference to the old headings

Search every tracked file for the old anchors and for citations of sections 16 to 19 of the guide.

### 2: Change the headings and split section 16

Section 4 is Apps, 5 is Windows, 6 is App State, 7 is Register an App. Section 16 becomes 16 Extensions, 17 Global shortcuts and 18 Control Strip modules, each opening with what the feature is and when an app needs it. Persistence, Testing and the checklist become 19, 20 and 21.

### 3: Move every link and citation

Each link points at the new anchor; each citation of a renumbered section takes the new number.

### 4: Check and commit

`pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` and the exports test pass (no broken anchor); the preservation script reports only the owner's heading changes, listed in `.superpowers/pr-notes.md`.

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyPackageExports.test.ts
- [x] The headings read: 4. Apps, 5. Windows, 6. App State, 7. Register an App, 16. Extensions, 17. Global shortcuts, 18. Control Strip modules, 19. Persistence, 20. Testing, 21. Checklist and known traps.
- [x] No tracked file links to an old anchor or cites an old section number of the guide.
- [x] Code blocks and table rows are `same` in the preservation script; each heading difference is in the pull request's list.

## Files

- `docs/BUILDING-APPS.md` - Six headings changed; section 16 split in three; every tracked file that links to them has its anchors and section numbers moved

## Work Log

### 2026-12-13T17:48:39.332Z - Section 2.8 done: commit 865405f35. Headings are now 4. Apps, 5. Windows, 6. App State, 7. Register an App, 16. Extensions, 17. Global shortcuts, 18. Control Strip modules, 19. Persistence, 20. Testing, 21. Checklist and known traps. 27 links in the guide and 1 in HOSTING.md moved. 65 code blocks and 125 table rows identical and in order; docs test and exports test 70/70.
