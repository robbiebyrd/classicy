---
id: 0249-r84
title: 'Human-readable guides: verify, final review and the pull request'
purpose: The whole branch is checked, read by one fresh reviewer and delivered as one pull request.
type: task
status: complete
priority: "3"
effort: M
created: "2026-12-13T17:02:04.390Z"
updated: "2026-12-13T19:02:55.854Z"
started: "2026-12-13T18:16:43.006Z"
completed: "2026-12-13T19:02:55.410Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 10
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/plans/0022-28j-dsgn-human-readable-guides.md
      - docs/plans/0023-qj0-impl-human-readable-guides.md
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0023-qj0", "included", ["6.1", "6.2"]]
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

# Human-readable guides: verify, final review and the pull request

## Problem Statement

Nine files are rewritten across many commits. Nothing has yet compared the whole branch with `origin/main`, read it with fresh eyes, or put it in front of the owner.

**Impact:** A fact dropped while a paragraph was split, or a sentence true of one package only, would reach `main` unseen.

## Steps

### 1: Run the whole-branch checks

`python3 .superpowers/docs-preserve.py origin/main` over all nine files: code blocks, headings and table rows `same`. Then `pnpm lint`, the docs test, the three Appearance Package suites and create-classicy's.

### 2: Final review

One fresh reviewer on the most capable model reads the diff against `origin/main` with the spec and plan 0023-qj0, read-only. It looks for a lost fact, an untrue new sentence, Mac-only wording, a feature section that still shows code first, and a pointer that is not a link.

### 3: One fix pass

Fix every lost fact, untrue sentence and Mac-only wording; rerun the checks; commit. A finding left unfixed is a ruling in this work log and is reported to the owner.

### 4: Bring the tracker files into the branch

Copy plans 0022-28j and 0023-qj0 and their stories from the main checkout's `docs/plans` and `docs/stories` into the worktree and commit them. Nothing in the main checkout is moved, switched or pulled.

### 5: Push and open the pull request

Push without force. The description lists, from `.superpowers/pr-notes.md`, every corrected fact and every identifier or link difference with its reason. The owner merges.

### 6: Read CI

The five checks are green; a failure is fixed with a new commit.

## Acceptance Criteria

- [x] VERIFY: python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md docs/HOSTING.md docs/APPEARANCE-PACKAGES.md docs/UPGRADING.md README.md packages/appearance/platinum/README.md packages/appearance/system7/README.md packages/appearance/windows98/README.md packages/create-classicy/README.md
- [x] VERIFY: pnpm lint
- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] `READABLE_GUIDES` lists all nine files.
- [x] [MANUAL] The final reviewer's Critical and Important findings are fixed, or recorded as rulings and reported.
- [x] The pull request lists every corrected fact and every allowed difference.
- [x] VERIFY: gh pr checks

## Files

- `docs/plans/0022-28j-dsgn-human-readable-guides.md` - Committed on the branch
- `docs/plans/0023-qj0-impl-human-readable-guides.md` - Committed on the branch

## Work Log

### 2026-12-13T18:18:46.365Z - Verification so far: pnpm lint exit 0 (1 warning, in ClassicyStateMigrations.ts, not touched here); tsc --noEmit exit 0; docs test + exports test 76/76; storybook:typecheck clean; preservation check 'same' on all five counts for the 8 guides and package READMEs (storybook/README.md gained one heading, as ruled). Package suites running. One fresh read-only reviewer dispatched on the whole branch (lost facts, untrue new sentences, OS-exclusive wording).

### 2026-12-13T18:20:24.877Z - Package suites pass: Platinum 942/942, System 7 415/415, Windows 98 552/552, create-classicy 24/24. Waiting on the independent reviewer before the fix pass.

### 2026-12-13T18:29:53.353Z - Final review back: 0 Critical, 2 Important, 10 Minor. All 12 fixed in commit 2377a4011 (an untrue analytics sentence; alias labels are upright under Windows 98, also corrected in reference 04-07; a Control Strip sample whose menu item did nothing; six story pages now say where a package differs). Docs + exports tests 76/76, storybook:typecheck clean. Next: copy plan and story files into the branch, push, open the PR.

### 2026-12-13T18:30:40.509Z - Pushed docs/human-readable-guides (24 commits, no force) and opened PR #413: https://github.com/robbiebyrd/classicy/pull/413. Its description lists every correction and intended difference. Reading CI next.

### 2026-12-13T18:38:52.156Z - CI on PR #413 failed in one test shard: an existing guard (StoryMetaParameters.repo.test.ts) knows that a description comment above a meta whose parameters is a reference makes Storybook replace the parameters, so the page loses its desktop. 33 pages were affected. Fixed in 836d48a57 with the repo's existing pattern (a parameters literal with a docs literal); verified with Storybook's own compiler and all 13 repo guard tests (417/417). Pushed; reading CI again.

### 2026-12-13T18:57:24.299Z - CI run 2 failed on Windows98StoryHelpers.test.tsx (it matched the old parameters text). Fixed and pushed; full local pnpm test first: 16864 of 16865 pass, the one failure a 5 s timeout under load that passes alone.

### 2026-12-13T19:02:55.854Z - CI run 3 on PR 413 (e51f8ef41) is green: 11 checks pass. PRs 408 and 409 updated under stories 0256 and 0257.
