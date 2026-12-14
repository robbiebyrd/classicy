---
id: 0242-v5y
title: 'BUILDING-APPS sections 6 to 10: state, manifests, reducers, menus and icons'
purpose: Sections 6 to 10 of the app guide describe each feature before its code.
type: impr
status: complete
priority: "3"
effort: L
created: "2026-12-13T17:01:51.312Z"
updated: "2026-12-13T17:22:17.581Z"
started: "2026-12-13T17:17:11.151Z"
completed: "2026-12-13T17:22:16.187Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 3
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/BUILDING-APPS.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["2.3", "2.4"]]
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

# BUILDING-APPS sections 6 to 10: state, manifests, reducers, menus and icons

## Problem Statement

Sections 6 to 10 of `docs/BUILDING-APPS.md` go straight to code samples and traps. None says what its feature is, what the person using the desktop sees, or why an app would use it; pointers to the reference are not links; several behaviors are described as Mac OS's although every package has them.

**Impact:** A person writing a first Classicy app cannot follow these sections without the codebase open, and a reader working under Windows 98 is told the wrong names for what they see.

## Steps

### 1: Read the source for each feature

Read the reference and architecture files and the component source that plan 0023-qj0 names for sections 6 to 10. Note what the person using the desktop sees, which behaviors are the framework's and which are one package's, and where the guide and the reference disagree.

### 2: Rewrite the sections

Put sections 6 to 10 of `docs/BUILDING-APPS.md` into the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. Section 6 opens with what the store holds and how an app reads and changes it, before Zustand and the slice's path. Section 9 opens with where an app's menus appear under each kind of package before "plain data"; the `windowlessMenu` and Help paragraphs become short paragraphs or lists. Every fact, code sample, table row and heading stays in its section; an operating system or package is named only for what is its alone.

### 3: Check nothing was lost

Run `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`: code blocks, headings and table rows are `same`. Record each identifier or link difference and each corrected fact in `.superpowers/pr-notes.md` with its reason.

### 4: Commit each section group

One commit per plan section, `docs/BUILDING-APPS.md` only, after checking the branch and the staged files.

## Acceptance Criteria

- [x] [MANUAL] In sections 6 to 10, every section and subsection that documents a feature says what the feature is and when to use it before its first code sample.
- [x] No heading in sections 6 to 10 is followed directly by a code block or a table, and every `§` there is inside a link.
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md
- [x] [MANUAL] No sentence in sections 6 to 10 names an operating system or a package as the owner of a behavior every package has.
- [x] [MANUAL] Every new sentence that says what a feature does was checked against the source.

## Files

- `docs/BUILDING-APPS.md` - Sections 6 to 10 rewritten in place

## Work Log

### 2026-12-13T17:19:22.835Z - Section 2.3 done: commit 7bf1f11e5 rewrites sections 6 to 8 (state, manifests, reducers). Each opens with what the feature is and when to use it; selector, action, zod and Immer are explained where they first appear. Preservation script: code blocks, headings, table rows and links same; one allowed identifier difference (a release-notes pointer became a link). Now on section 2.4 (sections 9 and 10).

### 2026-12-13T17:22:17.581Z - Section 2.4 done: commit a6e9a2514 rewrites sections 9 and 10 (menus, icons). Menus are described from what the person sees and where each package draws them; the system menu, Help menu and menu bar tray are package-neutral with each package's name as an example. Checked against the source: Help menu order (ClassicyStandardHelpMenu.ts), windowlessMenu under menus-in-windows (reference 03), menu bar extensions under a taskbar (reference 04-05), event/eventData dispatch (ClassicyMenu.tsx). Two corrections logged for the PR. Story complete.
