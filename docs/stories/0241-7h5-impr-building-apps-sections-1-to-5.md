---
id: 0241-7h5
title: 'BUILDING-APPS sections 1 to 5: describe the app and the window before their code'
purpose: Sections 1 to 5 of the app guide describe each feature before its code.
type: impr
status: complete
priority: "3"
effort: L
created: "2026-12-13T17:01:49.111Z"
updated: "2026-12-13T17:17:03.823Z"
started: "2026-12-13T17:10:04.786Z"
completed: "2026-12-13T17:17:02.343Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 2
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/BUILDING-APPS.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["2.1", "2.2"]]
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

# BUILDING-APPS sections 1 to 5: describe the app and the window before their code

## Problem Statement

Sections 1 to 5 of `docs/BUILDING-APPS.md` go straight to code samples and traps. None says what its feature is, what the person using the desktop sees, or why an app would use it; pointers to the reference are not links; several behaviors are described as Mac OS's although every package has them.

**Impact:** A person writing a first Classicy app cannot follow these sections without the codebase open, and a reader working under Windows 98 is told the wrong names for what they see.

## Steps

### 1: Read the source for each feature

Read the reference and architecture files and the component source that plan 0023-qj0 names for sections 1 to 5. Note what the person using the desktop sees, which behaviors are the framework's and which are one package's, and where the guide and the reference disagree.

### 2: Rewrite the sections

Put sections 1 to 5 of `docs/BUILDING-APPS.md` into the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. The opening says who the guide is for and links the reference with a sentence on what it is. Section 5's opening replaces "The props an app uses, with their defaults (AGENT-REFERENCE §4.1 lists every one, the Windows shell's included):" with what a window is, what the table holds and a link to the windows reference. The two prop tables stay in place; a cell's long caveats move to notes under the table. Every fact, code sample, table row and heading stays in its section; an operating system or package is named only for what is its alone.

### 3: Check nothing was lost

Run `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`: code blocks, headings and table rows are `same`. Record each identifier or link difference and each corrected fact in `.superpowers/pr-notes.md` with its reason.

### 4: Commit each section group

One commit per plan section, `docs/BUILDING-APPS.md` only, after checking the branch and the staged files.

## Acceptance Criteria

- [x] [MANUAL] In sections 1 to 5, every section and subsection that documents a feature says what the feature is and when to use it before its first code sample.
- [x] No heading in sections 1 to 5 is followed directly by a code block or a table, and every `§` there is inside a link.
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md
- [x] [MANUAL] No sentence in sections 1 to 5 names an operating system or a package as the owner of a behavior every package has.
- [x] [MANUAL] Every new sentence that says what a feature does was checked against the source.

## Files

- `docs/BUILDING-APPS.md` - Sections 1 to 5 rewritten in place

## Work Log

### 2026-12-13T17:13:32.190Z - Section 2.1 done: commit f8a257b13 rewrites the opening and sections 1 to 3 of docs/BUILDING-APPS.md (what an app is, Hello world, the four-file pattern). Preservation script: code blocks, headings, table rows, identifiers and links all same. One fact corrected: a new app has no system-menu entry unless it passes addSystemMenu. Now on section 2.2 (sections 4 and 5).

### 2026-12-13T17:17:03.822Z - Section 2.2 done: commit 324cd3e9d rewrites sections 4 and 5 (ClassicyApp and ClassicyWindow references). Long table cells moved to notes under each table; window controls named by what they do, with each package's name as an example; every pointer is a link. Checked against the source: addSystemMenu and the Start menu (ClassicyStartMenuItems.internal.ts), collapse/zoom/resize per package (reference 04-01, windows-shell.md), alias label italics (core SCSS; Windows 98 sets it upright), dimContents (no package fades). Preservation script: all same. Corrected: the control panel shape is not 'Apple menu only' (it is also in the Applications folder). Story complete.
