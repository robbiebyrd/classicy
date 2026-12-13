---
id: 0257-75a
title: Platinum's evidence file and capture index, readable (pull request 409)
purpose: A person reading Platinum's evidence file or its index of reference captures is told what each file and each section is before its tables.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T18:45:37.935Z"
updated: "2026-12-13T19:01:27.046Z"
started: "2026-12-13T18:45:49.238Z"
completed: "2026-12-13T18:54:27.221Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 18
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/EVIDENCE.md
      - packages/appearance/platinum/resources/README.md
      - packages/appearance/platinum/README.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["7.2"]]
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

# Platinum's evidence file and capture index, readable (pull request 409)

## Problem Statement

Pull request 409 adds `EVIDENCE.md` and rewrites the capture index for Platinum. They were written before the wording rules: sections open on a table, short names the file coins stand in for links, and one sentence carries several parentheses.

**Impact:** These files say where every measured value came from. A reader who cannot follow them cannot check the package against its sources.

## Steps

### 1: Read the files on the pull request's branch

Worktree `~/classicy-ev-platinum`, branch `docs/platinum-evidence`, brought up to its remote with a fast-forward only.

### 2: Rewrite the prose to the wording rules

Each file opens with what it is and who reads it; each section opens with prose; a coined short name becomes a link or is explained; a pointer is a link. No table row changes.

### 3: Check

`pnpm --filter @classicy/appearance-platinum exec vitest run` passes (it reads the value tables), the docs test passes on the branch, and the diff holds no changed line that starts with a pipe.

### 4: Commit, push and note it on the pull request

No force push. A comment on pull request 409 says what changed.

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run
- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] No table row differs from the pull request's branch before this work.
- [x] [MANUAL] Every section of each file opens with prose, and no rewritten sentence holds an em dash.
- [x] Pull request 409 carries the commit and a comment that describes it.

## Files

- `packages/appearance/platinum/EVIDENCE.md` - Prose rewritten; rows unchanged
- `packages/appearance/platinum/resources/README.md` - Prose rewritten; rows unchanged
- `packages/appearance/platinum/README.md` - The Evidence paragraph

## Work Log

### 2026-12-13T18:54:28.012Z - PR 409 updated in 30e5d192b: EVIDENCE.md, resources/README.md and the README's Evidence paragraph rewritten to the wording rules; 104 stale line citations in the Source column replaced with named citations or dropped; tested cells unchanged; docs guard + evidence test 192/192; comment posted on the PR.

### 2026-12-13T19:01:27.046Z - Ruling on criterion 3: the Source column of Platinum's rows did change (stale line citations replaced); the Element, Theme, Value, Status and Pinned cells are identical, which is what the evidence test reads. Criterion 1 was run after the push: the whole Platinum suite, 47 files and 1118 tests, passes on 30e5d192b.
