---
id: 0256-yud
title: System 7's evidence file and capture index, readable (pull request 408)
purpose: A person reading System 7's evidence file or its index of reference captures is told what each file and each section is before its tables.
type: impr
status: complete
priority: "3"
effort: M
created: "2026-12-13T18:45:35.310Z"
updated: "2026-12-13T19:01:22.818Z"
started: "2026-12-13T18:54:35.129Z"
completed: "2026-12-13T19:01:21.535Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 17
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/system7/EVIDENCE.md
      - packages/appearance/system7/resources/README.md
      - docs/system7-reference-screenshots.md
      - packages/appearance/system7/README.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["7.1"]]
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

# System 7's evidence file and capture index, readable (pull request 408)

## Problem Statement

Pull request 408 adds `EVIDENCE.md` and rewrites the capture index for System 7. They were written before the wording rules: sections open on a table, short names the file coins stand in for links, and one sentence carries several parentheses.

**Impact:** These files say where every measured value came from. A reader who cannot follow them cannot check the package against its sources.

## Steps

### 1: Read the files on the pull request's branch

Worktree `~/classicy-ev-system7`, branch `docs/system7-evidence-split`, brought up to its remote with a fast-forward only.

### 2: Rewrite the prose to the wording rules

Each file opens with what it is and who reads it; each section opens with prose; a coined short name becomes a link or is explained; a pointer is a link. No table row changes.

### 3: Check

`pnpm --filter @classicy/appearance-system7 exec vitest run` passes (it reads the value tables), the docs test passes on the branch, and the diff holds no changed line that starts with a pipe.

### 4: Commit, push and note it on the pull request

No force push. A comment on pull request 408 says what changed.

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/appearance-system7 exec vitest run
- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] No table row differs from the pull request's branch before this work.
- [x] [MANUAL] Every section of each file opens with prose, and no rewritten sentence holds an em dash.
- [x] Pull request 408 carries the commit and a comment that describes it.

## Files

- `packages/appearance/system7/EVIDENCE.md` - Prose rewritten; rows unchanged
- `packages/appearance/system7/resources/README.md` - Prose rewritten
- `docs/system7-reference-screenshots.md` - Prose rewritten; rows unchanged
- `packages/appearance/system7/README.md` - The Evidence paragraph

## Work Log

### 2026-12-13T19:01:22.818Z - PR 408 updated in 17a8251a0: EVIDENCE.md, resources/README.md, docs/system7-reference-screenshots.md and the README's Evidence paragraph rewritten to the wording rules; no table row changed; System 7 suite 550/550, docs guard 15/15; comment posted on the PR.
