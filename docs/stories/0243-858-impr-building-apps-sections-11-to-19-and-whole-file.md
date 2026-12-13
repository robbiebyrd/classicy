---
id: 0243-858
title: BUILDING-APPS sections 11 to 19, and the whole-file pass
purpose: Sections 11 to 19 of the app guide describe each feature before its code.
type: impr
status: complete
priority: "3"
effort: L
created: "2026-12-13T17:01:52.813Z"
updated: "2026-12-13T17:28:22.180Z"
started: "2026-12-13T17:22:21.800Z"
completed: "2026-12-13T17:28:21.662Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 4
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/BUILDING-APPS.md
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["2.5", "2.6", "2.7"]]
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
  "5":
    status: complete
  "6":
    status: complete
---

# BUILDING-APPS sections 11 to 19, and the whole-file pass

## Problem Statement

Sections 11 to 19 of `docs/BUILDING-APPS.md` go straight to code samples and traps. None says what its feature is, what the person using the desktop sees, or why an app would use it; pointers to the reference are not links; several behaviors are described as Mac OS's although every package has them.

**Impact:** A person writing a first Classicy app cannot follow these sections without the codebase open, and a reader working under Windows 98 is told the wrong names for what they see.

## Steps

### 1: Read the source for each feature

Read the reference and architecture files and the component source that plan 0023-qj0 names for sections 11 to 19. Note what the person using the desktop sees, which behaviors are the framework's and which are one package's, and where the guide and the reference disagree.

### 2: Rewrite the sections

Put sections 11 to 19 of `docs/BUILDING-APPS.md` into the six-part shape (what it is, when you use it, the smallest example, what each part is for, the options, what to watch for) and the ten wording rules of design plan 0022-28j. Sections 11 and 12 each gain an opening for their group. Section 13 opens as the design's worked example does and corrects `delay`'s default to the package's `layout.balloonHelp.delayMs`, else 600 ms. Section 19 keeps its checklist; each trap gains its reason or a link to the section that gives it. Every fact, code sample, table row and heading stays in its section; an operating system or package is named only for what is its alone.

### 3: Check nothing was lost

Run `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`: code blocks, headings and table rows are `same`. Record each identifier or link difference and each corrected fact in `.superpowers/pr-notes.md` with its reason.

### 4: Recap terms across the whole file

Read the file top to bottom as a newcomer. The first time a numbered section depends on a term explained earlier (manifest, action prefix, extension, Appearance Package, store, selector) it gets a clause or a link back. Every pointer to another section of the file is a link to its heading.

### 5: Commit each section group

One commit per plan section, `docs/BUILDING-APPS.md` only, after checking the branch and the staged files.

### 6: Turn the check on for the file

Stage the `READABLE_GUIDES` entry for `docs/BUILDING-APPS.md` in `src/Appearance/ClassicyDocsStructure.repo.test.ts` with the whole-file commit; `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` passes.

## Acceptance Criteria

- [x] [MANUAL] In sections 11 to 19, every section and subsection that documents a feature says what the feature is and when to use it before its first code sample.
- [x] No heading in sections 11 to 19 is followed directly by a code block or a table, and every `§` there is inside a link.
- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md
- [x] [MANUAL] No sentence in sections 11 to 19 names an operating system or a package as the owner of a behavior every package has.
- [x] [MANUAL] Every new sentence that says what a feature does was checked against the source.
- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] `READABLE_GUIDES` holds `docs/BUILDING-APPS.md`.

## Files

- `docs/BUILDING-APPS.md` - Sections 11 to 19 rewritten in place
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - `READABLE_GUIDES` gains `docs/BUILDING-APPS.md`

## Work Log

### 2026-12-13T17:24:40.951Z - Section 2.5 done: commit 25ca4c577 rewrites sections 11 and 12 (files, dialogs and alerts). Recent Documents, Find and the open-with question are described for every package; four corrections logged for the PR. The link guard caught one bad anchor in my text, fixed before the commit. Now on section 2.6 (sections 13 to 19, Balloon Help included).

### 2026-12-13T17:26:46.472Z - Section 2.6 done: commit a3bd7bbfb rewrites sections 13 to 19. Balloon help is the design's worked example: what it is, how each package draws it (balloon or ToolTip), who turns it on, then each prop. Three facts corrected against the source (balloon delay default, Reset PRAM instead of dragging the Trash, Control Strip under a taskbar). With the whole file rewritten, the docs test passes 18/18 with BUILDING-APPS in the checked list. Now on section 2.7, the whole-file pass.

### 2026-12-13T17:28:22.180Z - Section 2.7 done: commit 8d2d00d77 is the whole-file pass (terms linked back to their sections, last em dashes in prose removed, long sentences split) and adds docs/BUILDING-APPS.md to the checked list. Docs test 18/18; preservation script: code blocks, headings, table rows and links same, one allowed identifier difference. BUILDING-APPS.md is finished: 7 commits. Story complete.
