---
id: 0023-qj0
title: 'Human-readable guides: rewrite the nine guides in place'
type: impl
status: complete
priority: "3"
effort: XL
created: "2026-12-13T17:00:17.798Z"
updated: "2026-12-13T19:03:16.347Z"
completed: "2026-12-13T19:03:16.347Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
  plans:
    - ["0022-28j", "parent"]
progress:
  "1":
    status: complete
  "1.1":
    status: complete
  "1.2":
    status: complete
  "2":
    status: complete
  "2.1":
    status: complete
  "2.2":
    status: complete
  "2.3":
    status: complete
  "2.4":
    status: complete
  "2.5":
    status: complete
  "2.6":
    status: complete
  "2.7":
    status: complete
  "2.8":
    status: complete
  "3":
    status: complete
  "3.1":
    status: complete
  "3.2":
    status: complete
  "3.3":
    status: complete
  "4":
    status: complete
  "4.1":
    status: complete
  "4.2":
    status: complete
  "4.3":
    status: complete
  "4.4":
    status: complete
  "5":
    status: complete
  "5.1":
    status: complete
  "5.2":
    status: complete
  "5.3":
    status: complete
  "5.4":
    status: complete
  "5.5":
    status: complete
  "6":
    status: complete
  "6.1":
    status: complete
  "6.2":
    status: complete
  "7":
    status: complete
  "7.1":
    status: complete
  "7.2":
    status: complete
---

# Human-readable guides: rewrite the nine guides in place

## Summary

**Goal:** Each of the nine human-facing guides describes every feature before its code, in package-neutral plain prose, with nothing lost and two tests that keep it so.

**Problem:** No section of `docs/BUILDING-APPS.md` describes the feature it documents; the other guides and READMEs share its unlinked pointers, unexplained terms, long paragraphs and Mac-only wording. Design plan 0022-28j holds the shape and the rules.

**Approach:** Two pure check functions and a growing list of checked files go into the docs structure test first. Each file is then added to the list, rewritten to the shape and rules with its source read beside it, compared with `origin/main` by a preservation script, and committed. `BUILDING-APPS.md` takes six section groups and a whole-file pass; one fresh reviewer reads the branch at the end.

---

# Part 2 — Implementation

**Architecture:** A wording change to nine Markdown files, plus one test file and one line of `AGENTS.md`. `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts` is the list of files the two checks read; a file joins it when its rewrite starts. `.superpowers/docs-preserve.py` (git-ignored, not committed) compares a file with its `origin/main` text. `.superpowers/pr-notes.md` collects what the pull request must list.

**Tech Stack:** Markdown, Vitest (the repository test), Python 3 (the preservation script), pnpm, gh.

## Constraints

- Work only in the worktree `~/classicy/.worktrees/docs-readable`, on `docs/human-readable-guides`. Never switch, pull or commit in the main checkout `~/classicy`.
- American English: color, behavior, gray.
- No heading changes text, level or order. No fenced code block changes by a byte. No table loses a row or changes a row's first cell.
- Every fact, number, default and caveat on `origin/main` is still in its file. Nothing moves between files.
- Every new sentence that says what a feature does is checked against the source before it is written.
- An operating system or a package is named as the owner of a control or behavior only when it is exclusive to that package; otherwise the feature is described and a package's name for it is an example.
- A named citation keeps the form `§N, "Name"` as the text of its link; no new named citation is written, so `docs/AGENT-REFERENCE.md` does not change.
- Each link keeps the form its file uses today: relative where the target ships beside it, a GitHub URL where it does not.
- `docs/plans/` and `docs/stories/` change only through the mind-palace tools. Move the story and the plan section at every start and finish.
- Before every commit: check the branch and HEAD, and `git diff --cached --stat`; add paths by name. Commits end with the session's attribution lines. No `reset --hard`, `clean`, forced push or bare `git stash`. The owner merges.
- Review focus: a fact dropped while a paragraph was split into a list.
- Review focus: a description of a feature that is true of Platinum and untrue of Windows 98 (the menu bar's place, the window's controls, Quit, Help).
- Review focus: a code sample moved up a section that now sits before the sentence that introduced a name it uses.
- Review focus: a link retargeted from the index to a reference file whose anchor or part the citation test no longer finds.
- Review focus: a package README heading reworded, which breaks the tested template.

## Files

| File | Change | Responsibility |
|---|---|---|
| `src/Appearance/ClassicyDocsStructure.repo.test.ts` | modify | `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and the check over the listed files |
| `AGENTS.md` | modify | One Hard rule: the package-neutral wording rule |
| `docs/BUILDING-APPS.md` | modify | Every section in the six-part shape and the ten rules |
| `docs/HOSTING.md` | modify | Each section says what it solves; pointers are links |
| `docs/APPEARANCE-PACKAGES.md` | modify | Shorter paragraphs; the reference pointer is a link |
| `README.md` | modify | Each section opens with a sentence; package-neutral description |
| `docs/UPGRADING.md` | modify | The two mechanical fixes |
| `packages/appearance/windows98/README.md` | modify | Shorter sentences and paragraphs under the fixed headings |
| `packages/appearance/system7/README.md` | modify | The same |
| `packages/appearance/platinum/README.md` | modify | The same |
| `packages/create-classicy/README.md` | modify | Each option says what it is for before its syntax |
| `docs/superpowers/specs/2026-12-13-human-readable-guides-design.md` | create | The approved design, added with `git add -f` |

## Phase 1: The checks, the script and the rule

### 1.1: Readable-guide checks and the preservation script

**Files:**
- Create: `docs/superpowers/specs/2026-12-13-human-readable-guides-design.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: In `src/Appearance/ClassicyDocsStructure.repo.test.ts`: `const READABLE_GUIDES: string[]` (repository-relative paths, empty at first); `bareHeadings(text: string): string[]`, each entry the heading line, for a heading outside a code fence whose next non-blank line starts with three backticks or `|`; `unlinkedSectionSigns(text: string): string[]`, each entry the line holding a `§` that is outside a code fence, outside an inline code span and outside the text of a `[text](target)` link. Not committed: `.superpowers/docs-preserve.py <base-ref> <file>…`, which prints per file `code blocks`, `headings`, `table rows`, `identifiers`, `links` as `same` or the missing items, and exits 1 when code blocks (compared per nearest preceding heading, order free), headings (text, level, order) or table rows (each row's first cell) differ.

- [ ] **Step 1: Write the failing fixture tests** — In a new `describe("readable guides")`, with each input built by joining lines with `\n` and a fence written as three backticks. `it("reports a heading followed directly by a code fence or a table")`: `## A`, a blank line, then a fenced block gives `["## A"]`; `## B`, a blank line, then a table row `| a |` gives `["## B"]`; `## C`, a blank line, `Prose.`, a blank line, then a fenced block gives `[]`; a `## D` line inside a fenced block gives `[]`. `it("reports a § outside a link")`: `See AGENT-REFERENCE §4.1 for more.` gives one entry; `See [AGENT-REFERENCE §8, "App display overrides"](reference/08-02-appearance-packages.md).` gives `[]`; a `§4` inside an inline code span gives `[]`; a `§4` inside a fenced block gives `[]`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL with `bareHeadings is not defined`. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 3: Implement `bareHeadings`, `unlinkedSectionSigns` and the repository check** — Use the file's own `proseLines`, `read` and `at`. Add `const READABLE_GUIDES: string[] = []` and `it("keeps the readable guides readable")`, which collects `${file}: ${problem}` for every entry of both functions over every listed file and expects the list to equal `[]`.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS, every test in the file. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 5: Write the preservation script** — Create `.superpowers/docs-preserve.py` (the directory is git-ignored) to the interface above, reading the base text with `git show <base-ref>:<file>`. Prove it both ways: on the untouched tree every file prints `same` five times and the script exits 0; with one character changed by hand inside a code block of `README.md` it names that block and exits 1; with the character put back it prints `same` again. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md docs/HOSTING.md docs/APPEARANCE-PACKAGES.md docs/UPGRADING.md README.md packages/appearance/platinum/README.md packages/appearance/system7/README.md packages/appearance/windows98/README.md packages/create-classicy/README.md`
- [ ] **Step 6: Commit the checks and the spec** — The spec is under a git-ignored directory, so it is added with `-f`, as the earlier specs were. Check the branch and `git diff --cached --stat` first. Message: `test(docs): readable-guide checks`, ending with the session's attribution lines. — `git add src/Appearance/ClassicyDocsStructure.repo.test.ts && git add -f docs/superpowers/specs/2026-12-13-human-readable-guides-design.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 1.2: The package-neutral rule in AGENTS.md

**Files:**
- Modify: `AGENTS.md`

**Depends on:** none

- [ ] **Step 1: Add the rule to Hard rules** — After the line that begins `- American English in code, comments and docs`, add one bullet: `- Docs name an operating system or a package for a control or behavior only when it is exclusive to that package; elsewhere they describe the feature and give a package's name for it as an example.` Wrap it at the file's line width.
- [ ] **Step 2: Run the docs test** — Expected: PASS (it reads `AGENTS.md`'s links and layout). — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 3: Commit** — Check the branch and `git diff --cached --stat` first. Message: `docs(agents): name an OS or package only for what is its alone`, ending with the session's attribution lines. — `git add AGENTS.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Phase 2: Building a Classicy App

### 2.1: Sections 1 to 3: what an app is, Hello world, the four-file pattern

**Files:**
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"docs/BUILDING-APPS.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: FAIL, listing the file's 16 headings that open on a code block or table and its `§` signs outside a link. Leave this one-line change unstaged until 2.7: the commits of 2.1 to 2.6 add `docs/BUILDING-APPS.md` only. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `docs/reference/03-building-an-app.md`, `docs/reference/01-installation-and-setup.md`, `docs/architecture/apps.md`, and the source of `Classicy`, `ClassicyApp` and `registerApp` (find each by its export name under `src/`). For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `docs/BUILDING-APPS.md`, the opening and sections 1 to 3 (What an app is; Hello, world; The four-file pattern): give each section and subsection that documents a feature the six parts in order (what it is, when you use it, the smallest example introduced, what each part is for, the options, what to watch for), keeping every fact, code sample, table row and heading in its section. Apply rules 1 to 10: split long sentences and paragraphs, one parenthesis a sentence, explain each term where it first appears, turn every pointer into a link that says what is there, move a table cell's caveats to a note under the table led by the prop's name, and name an operating system or package only where the behavior is its alone. The opening says who the guide is for and what a reader can build by the end of section 2, and its pointer to the reference becomes a link that says what the reference is. Section 1 explains manifest, store and Appearance Package where each first appears.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: the failures listed for `docs/BUILDING-APPS.md` no longer name a heading or `§` in sections 1 to 3; every other test passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts  # this file's entries shrink; other files stay green`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(building-apps): describe the opening and sections 1 to 3 before their code`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md`

**Validation:** `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`

### 2.2: Sections 4 and 5: the ClassicyApp and ClassicyWindow references

**Files:**
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 2.1

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Read the source for each feature in scope** — Read `docs/reference/03-building-an-app.md`, `docs/reference/04-01-windows.md`, `docs/architecture/windows.md`, `docs/architecture/windows-shell.md`, and the source of `ClassicyApp` and `ClassicyWindow`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 2: Rewrite to the shape and the ten rules** — In `docs/BUILDING-APPS.md`, sections 4 and 5 (`ClassicyApp` reference; `ClassicyWindow` reference) with their subsections: give each section and subsection that documents a feature the six parts in order (what it is, when you use it, the smallest example introduced, what each part is for, the options, what to watch for), keeping every fact, code sample, table row and heading in its section. Apply rules 1 to 10: split long sentences and paragraphs, one parenthesis a sentence, explain each term where it first appears, turn every pointer into a link that says what is there, move a table cell's caveats to a note under the table led by the prop's name, and name an operating system or package only where the behavior is its alone. Both keep their prop tables in place and gain parts 1 and 2 above them. Section 5's opening replaces "The props an app uses, with their defaults (AGENT-REFERENCE §4.1 lists every one, the Windows shell's included):" with what a window is, what the table holds and a link to the windows reference. The window's controls are named by their props (`closable`, `zoomable`, `collapsable`, `resizable`), with each package's name for the control as an example.
- [ ] **Step 3: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 4: Run the tests that read the file** — Expected: the failures listed for `docs/BUILDING-APPS.md` no longer name a heading or `§` in the sections just rewritten; every other test passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts  # this file's entries shrink; other files stay green`
- [ ] **Step 5: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(building-apps): describe sections 4 and 5 before their code`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md`

**Validation:** `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`

### 2.3: Sections 6 to 8: state, manifests, reducers

**Files:**
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 2.2

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Read the source for each feature in scope** — Read `docs/reference/02-store-dispatch-events.md`, `docs/reference/03-building-an-app.md`, `docs/reference/06-untrusted-actions.md`, `docs/architecture/state-and-events.md`, `docs/architecture/apps.md`, and the source of `useAppManager`, `useAppManagerDispatch`, `registerApp` and `classicyDesktopStateEventReducer`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 2: Rewrite to the shape and the ten rules** — In `docs/BUILDING-APPS.md`, sections 6 to 8 (State: the store, selectors, dispatch; Manifests: `registerApp`; Reducers) with their subsections: give each section and subsection that documents a feature the six parts in order (what it is, when you use it, the smallest example introduced, what each part is for, the options, what to watch for), keeping every fact, code sample, table row and heading in its section. Apply rules 1 to 10: split long sentences and paragraphs, one parenthesis a sentence, explain each term where it first appears, turn every pointer into a link that says what is there, move a table cell's caveats to a note under the table led by the prop's name, and name an operating system or package only where the behavior is its alone. Section 6 opens with what the store holds and how an app reads and changes it, before Zustand and the slice's path. Section 7 says what a manifest tells the rest of the system and why it must be registered at module load. Section 8 says what a reducer is for and when an app needs one.
- [ ] **Step 3: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 4: Run the tests that read the file** — Expected: the failures listed for `docs/BUILDING-APPS.md` no longer name a heading or `§` in the sections just rewritten; every other test passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts  # this file's entries shrink; other files stay green`
- [ ] **Step 5: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(building-apps): describe sections 6 to 8 before their code`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md`

**Validation:** `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`

### 2.4: Sections 9 and 10: menus and icons

**Files:**
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 2.3

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Read the source for each feature in scope** — Read `docs/reference/04-05-menus.md`, `docs/reference/05-asset-registries.md`, `docs/architecture/menus-and-keyboard.md`, and the source of `ClassicyMenu`, `ClassicyDesktopMenuBar`, `ClassicyWindowMenuBar`, `useClassicyHelpMenu`, `useClassicyAboutMenu`, `requestClassicyAppQuit` and `registerClassicyIcons`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 2: Rewrite to the shape and the ten rules** — In `docs/BUILDING-APPS.md`, sections 9 and 10 (Menus; Icons) with their subsections: give each section and subsection that documents a feature the six parts in order (what it is, when you use it, the smallest example introduced, what each part is for, the options, what to watch for), keeping every fact, code sample, table row and heading in its section. Apply rules 1 to 10: split long sentences and paragraphs, one parenthesis a sentence, explain each term where it first appears, turn every pointer into a link that says what is there, move a table cell's caveats to a note under the table led by the prop's name, and name an operating system or package only where the behavior is its alone. Section 9 opens with where an app's menus appear under each kind of package (a screen menu bar; a menu bar in each window under a package with a taskbar) before "plain data". Quitting, the Help menu and the About item are described by what the person sees in each package, as examples. The long `windowlessMenu` and Help paragraphs become short paragraphs or lists.
- [ ] **Step 3: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 4: Run the tests that read the file** — Expected: the failures listed for `docs/BUILDING-APPS.md` no longer name a heading or `§` in the sections just rewritten; every other test passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts  # this file's entries shrink; other files stay green`
- [ ] **Step 5: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(building-apps): describe sections 9 and 10 before their code`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md`

**Validation:** `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`

### 2.5: Sections 11 and 12: files, dialogs and alerts

**Files:**
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 2.4

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Read the source for each feature in scope** — Read `docs/reference/07-file-system-and-sync-adapters.md`, `docs/reference/04-06-alerts-and-dialogs.md`, `docs/reference/04-11-notifications.md`, `docs/architecture/finder-and-files.md`, `docs/architecture/sync-adapters.md`, and the source of `ClassicyFileSystem`, `registerClassicySearchSource`, `ClassicyAlert`, the notification helpers and the file dialogs. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 2: Rewrite to the shape and the ten rules** — In `docs/BUILDING-APPS.md`, sections 11 and 12 (Files; Dialogs and alerts) with their subsections: give each section and subsection that documents a feature the six parts in order (what it is, when you use it, the smallest example introduced, what each part is for, the options, what to watch for), keeping every fact, code sample, table row and heading in its section. Apply rules 1 to 10: split long sentences and paragraphs, one parenthesis a sentence, explain each term where it first appears, turn every pointer into a link that says what is there, move a table cell's caveats to a note under the table led by the prop's name, and name an operating system or package only where the behavior is its alone. Sections 11 and 12 each gain an opening that says what the group covers and which subsection answers which need. Finder and Find File are called by their own names, with the note that a package may show another.
- [ ] **Step 3: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 4: Run the tests that read the file** — Expected: the failures listed for `docs/BUILDING-APPS.md` no longer name a heading or `§` in the sections just rewritten; every other test passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts  # this file's entries shrink; other files stay green`
- [ ] **Step 5: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(building-apps): describe sections 11 and 12 before their code`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md`

**Validation:** `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`

### 2.6: Sections 13 to 19: balloon help to the checklist

**Files:**
- Modify: `docs/BUILDING-APPS.md`

**Depends on:** 2.5

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Read the source for each feature in scope** — Read `docs/reference/04-08-balloon-help.md`, `docs/reference/10-sound.md`, `docs/reference/09-analytics.md`, `docs/reference/11-extension-seams.md`, `docs/reference/04-07-desktop-and-shell.md`, `docs/architecture/controls.md`, `docs/architecture/desktop-and-shell.md`, `docs/architecture/state-and-events.md`, and the source of `ClassicyBalloonHelp`, `useClassicyBalloonHelp`, the sound dispatcher, `useClassicyAnalytics`, `registerClassicyControlStripModule` and the persistence code. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 2: Rewrite to the shape and the ten rules** — In `docs/BUILDING-APPS.md`, sections 13 to 19 (Balloon help; Sound; Analytics; Extensions, global shortcuts and Control Strip modules; Persistence; Testing; Checklist and known traps) with their subsections: give each section and subsection that documents a feature the six parts in order (what it is, when you use it, the smallest example introduced, what each part is for, the options, what to watch for), keeping every fact, code sample, table row and heading in its section. Apply rules 1 to 10: split long sentences and paragraphs, one parenthesis a sentence, explain each term where it first appears, turn every pointer into a link that says what is there, move a table cell's caveats to a note under the table led by the prop's name, and name an operating system or package only where the behavior is its alone. Section 13 opens as the spec's worked example does and corrects `delay`'s default to the package's `layout.balloonHelp.delayMs`, else 600 ms. Section 19 keeps its checklist; each trap gains its reason or a link to the section that gives it.
- [ ] **Step 3: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 4: Run the tests that read the file** — Expected: the failures listed for `docs/BUILDING-APPS.md` no longer name a heading or `§` in the sections just rewritten; every other test passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts  # this file's entries shrink; other files stay green`
- [ ] **Step 5: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(building-apps): describe sections 13 to 19 before their code`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md`

**Validation:** `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`

### 2.7: The whole file: terms, pointers and the check

**Files:**
- Modify: `docs/BUILDING-APPS.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.6

**Interfaces:**
- Consumes: The rewritten sections of 2.1 to 2.6 and the unstaged `READABLE_GUIDES` entry from 2.1.
- Produces: `READABLE_GUIDES` holds `docs/BUILDING-APPS.md`, committed.

- [ ] **Step 1: Read the file from top to bottom as a newcomer** — For each numbered section: the first time it depends on a term explained in an earlier section (manifest, action prefix, extension, Appearance Package, store, selector), add a clause or a link back to where it is explained. Every pointer to another section of this file is a link to that section's heading.
- [ ] **Step 2: Run the check and see it pass** — Expected: PASS, with `docs/BUILDING-APPS.md` in `READABLE_GUIDES`. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 3: Check nothing was lost in the whole file** — Expected: code blocks, headings and table rows `same`; every identifier or link difference is in `.superpowers/pr-notes.md` with its reason. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 4: Commit** — Check the branch and `git diff --cached --stat` first. Message: `docs(building-apps): recap terms across sections; check the guide stays readable`, ending with the session's attribution lines. — `git add docs/BUILDING-APPS.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 2.8: The owner's headings: shorter titles, one section per topic

**Files:**
- Modify: `docs/BUILDING-APPS.md`
- Modify: every tracked file that links to or cites a changed heading (found by search, listed in the commit)

**Depends on:** 2.7

**Interfaces:**
- Consumes: The owner's list of 2026-12-13: section 4 is "Apps", 5 is "Windows", 6 is "App State", 7 is "Register an App", and section 16 becomes one section each for extensions, global shortcuts and Control Strip modules.
- Produces: Sections numbered 1 to 21; anchors `#4-apps`, `#5-windows`, `#6-app-state`, `#7-register-an-app`, `#16-extensions`, `#17-global-shortcuts`, `#18-control-strip-modules`, `#19-persistence`, `#20-testing`, `#21-checklist-and-known-traps`.

- [ ] **Step 1: List every reference to the old headings** — Search every tracked file for the old anchors and for citations of sections 16 to 19 of this guide. Keep the list for the commit message. — `git grep -n -E "BUILDING-APPS(\.md)?#|#(4-classicyapp|5-classicywindow|6-state|7-manifests|16-extensions|17-persistence|18-testing|19-checklist)"`
- [ ] **Step 2: Change the headings and split section 16** — Rename the four headings. Split section 16 at its global-shortcuts paragraph and at its Control Strip subsection, whose heading becomes a numbered section. Each new section opens with what the feature is and when an app needs it. Renumber Persistence, Testing and the checklist to 19, 20 and 21.
- [ ] **Step 3: Move every link and citation** — Each link found in Step 1 points at the new anchor; each citation of a renumbered section takes the new number.
- [ ] **Step 4: Run the link guard and see it pass** — Expected: PASS; no anchor names a missing heading. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyPackageExports.test.ts`
- [ ] **Step 5: Record the heading differences** — The preservation script now reports the changed headings for this file. List each in `.superpowers/pr-notes.md` as the owner's change; code blocks and table rows stay `same`. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md`
- [ ] **Step 6: Commit** — Check the branch and `git diff --cached --stat` first. Message: `docs(building-apps): shorter section titles; one section per topic`, ending with the session's attribution lines.

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyPackageExports.test.ts`

## Phase 3: The other guides

### 3.1: Hosting Classicy

**Files:**
- Modify: `docs/HOSTING.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"docs/HOSTING.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: FAIL, listing the file's `§` signs outside a link. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `docs/reference/01-installation-and-setup.md`, `docs/architecture/build.md`, `example/vite.config.ts`, and the source of `Classicy`, `ClassicyAppManagerProvider` and `ClassicyDesktop`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `docs/HOSTING.md`: the opening says what hosting means (putting the desktop inside an application of your own) and what each section solves; each section opens by saying the problem it solves and who has it (a Vite user, a host with a strict Content Security Policy, a server-rendered host). Its ten `§` pointers become links that say what is there. Keep every fact, code sample, table row and heading in its section. Apply rules 1 to 10, and the six-part shape wherever a section documents a feature the reader writes code for.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/HOSTING.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(hosting): say what each section solves; link every pointer`, ending with the session's attribution lines. — `git add docs/HOSTING.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 3.2: Appearance Packages

**Files:**
- Modify: `docs/APPEARANCE-PACKAGES.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"docs/APPEARANCE-PACKAGES.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: FAIL, listing the `§` sign outside a link at "Writing a package". — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `docs/reference/08-02-appearance-packages.md`, `docs/reference/08-03-layout-declarations.md`, `docs/architecture/theming.md`, `docs/architecture/windows-shell.md`, and each package's `README.md`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `docs/APPEARANCE-PACKAGES.md`: the Windows 98 section's three dense paragraphs become short paragraphs and lists (what it draws, the shell it adds, what it ships); "Writing a package" says what a package is made of in plain words before its pointer, which becomes a link. Keep every fact, code sample, table row and heading in its section. Apply rules 1 to 10, and the six-part shape wherever a section documents a feature the reader writes code for.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main docs/APPEARANCE-PACKAGES.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(appearance-packages): shorter paragraphs; link the reference`, ending with the session's attribution lines. — `git add docs/APPEARANCE-PACKAGES.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 3.3: The root README and the changelog index

**Files:**
- Modify: `README.md`
- Modify: `docs/UPGRADING.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, the two check functions and `.superpowers/docs-preserve.py` from 1.1.

- [ ] **Step 1: Add both files to the checked list and see them fail** — Append `"README.md"` and `"docs/UPGRADING.md"` to `READABLE_GUIDES`. Expected: FAIL, listing `README.md`'s 2 headings and `docs/UPGRADING.md`'s 1 heading that open on a code block or table, and `docs/UPGRADING.md`'s `§` sign outside a link. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Rewrite `README.md`** — Apply rules 1 to 10: each section opens with a sentence, its two paragraphs over 80 words are split, and what Classicy is stays package-neutral (three looks over one framework, none of them the default description). Keep every fact, code sample, table row and heading.
- [ ] **Step 3: Fix `docs/UPGRADING.md`** — The two mechanical fixes only: a sentence before the table that opens a section, and the `§` pointer as a link. Its table cell over 40 words moves its detail to a note under the table.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same` for both; other differences go to `.superpowers/pr-notes.md` with their reasons. — `python3 .superpowers/docs-preserve.py origin/main README.md docs/UPGRADING.md`
- [ ] **Step 5: Run the docs test** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 6: Commit** — Check the branch and `git diff --cached --stat` first. Message: `docs(readme): open each section with a sentence; link the changelog's pointer`, ending with the session's attribution lines. — `git add README.md docs/UPGRADING.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

## Phase 4: The package READMEs

### 4.1: The Windows 98 package README

**Files:**
- Modify: `packages/appearance/windows98/README.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"packages/appearance/windows98/README.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: PASS already: the file has no heading that opens on a code block or table and no `§` sign, so the entry only guards against a later one. Say so in the story's work log. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `packages/appearance/windows98/README.md`'s neighbors `packages/appearance/windows98/AGENTS.md` and `packages/appearance/windows98/src/` (the registration and the layout), and `docs/reference/08-02-appearance-packages.md`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `packages/appearance/windows98/README.md`: Its 8 paragraphs over 80 words and 12 sentences over 45 words are split or become lists. The eight fixed `##` headings keep their text and order (a test pins them). "What it ships" says what the package draws for a person choosing a look, then lists what is in it; "Exports" and "Strict CSP" each say when a host needs them before the code. This is the one file where naming Windows 98's operating system is right: the behaviors here are this package's. Keep every fact, code sample, table row and heading in its section. Apply rules 1 to 10, and the six-part shape wherever a section documents a feature the reader writes code for.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main packages/appearance/windows98/README.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(windows98): shorter sentences and paragraphs in the README`, ending with the session's attribution lines. — `git add packages/appearance/windows98/README.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run`

### 4.2: The System 7 package README

**Files:**
- Modify: `packages/appearance/system7/README.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"packages/appearance/system7/README.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: PASS already: the file has no heading that opens on a code block or table and no `§` sign, so the entry only guards against a later one. Say so in the story's work log. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `packages/appearance/system7/README.md`'s neighbors `packages/appearance/system7/AGENTS.md` and `packages/appearance/system7/src/` (the registration and the layout), and `docs/reference/08-02-appearance-packages.md`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `packages/appearance/system7/README.md`: Its 5 paragraphs over 80 words and 5 sentences over 45 words are split or become lists. The eight fixed `##` headings keep their text and order (a test pins them). "What it ships" says what the package draws for a person choosing a look, then lists what is in it; "Exports" and "Strict CSP" each say when a host needs them before the code. This is the one file where naming System 7's operating system is right: the behaviors here are this package's. Keep every fact, code sample, table row and heading in its section. Apply rules 1 to 10, and the six-part shape wherever a section documents a feature the reader writes code for.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main packages/appearance/system7/README.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(system7): shorter sentences and paragraphs in the README`, ending with the session's attribution lines. — `git add packages/appearance/system7/README.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run`

### 4.3: The Platinum package README

**Files:**
- Modify: `packages/appearance/platinum/README.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"packages/appearance/platinum/README.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: PASS already: the file has no heading that opens on a code block or table and no `§` sign, so the entry only guards against a later one. Say so in the story's work log. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `packages/appearance/platinum/README.md`'s neighbors `packages/appearance/platinum/AGENTS.md` and `packages/appearance/platinum/src/` (the registration and the layout), and `docs/reference/08-02-appearance-packages.md`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `packages/appearance/platinum/README.md`: Its 3 paragraphs over 80 words and 4 sentences over 45 words are split or become lists. The eight fixed `##` headings keep their text and order (a test pins them). "What it ships" says what the package draws for a person choosing a look, then lists what is in it; "Exports" and "Strict CSP" each say when a host needs them before the code. This is the one file where naming Platinum's operating system is right: the behaviors here are this package's. Keep every fact, code sample, table row and heading in its section. Apply rules 1 to 10, and the six-part shape wherever a section documents a feature the reader writes code for.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main packages/appearance/platinum/README.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(platinum): shorter sentences and paragraphs in the README`, ending with the session's attribution lines. — `git add packages/appearance/platinum/README.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run`

### 4.4: The create-classicy README

**Files:**
- Modify: `packages/create-classicy/README.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 2.7

**Interfaces:**
- Consumes: `READABLE_GUIDES`, `bareHeadings`, `unlinkedSectionSigns` and `.superpowers/docs-preserve.py` from 1.1; the shape and rules in the spec.

- [ ] **Step 1: Add the file to the checked list and see it fail** — Append `"packages/create-classicy/README.md"` to `READABLE_GUIDES` in `src/Appearance/ClassicyDocsStructure.repo.test.ts`. Expected: FAIL, listing the file's 3 headings that open on a code block or table. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Read the source for each feature in scope** — Read `packages/create-classicy/index.js`, `packages/create-classicy/templates/` and `packages/create-classicy/AGENTS.md`. For each section note what the person using the desktop sees, and whether each behavior the text ties to an operating system is the framework's (every package) or one package's. Note any place the guide and the reference disagree.
- [ ] **Step 3: Rewrite to the shape and the ten rules** — In `packages/create-classicy/README.md`: its 3 sections that open on a code block or table gain an opening sentence; each option says what it is for and when a reader would choose it, before its syntax. Keep every fact, code sample, table row and heading in its section. Apply rules 1 to 10, and the six-part shape wherever a section documents a feature the reader writes code for.
- [ ] **Step 4: Check nothing was lost** — Expected: code blocks, headings and table rows `same`. Append each reported identifier or link-target difference, and each correction of a fact, to `.superpowers/pr-notes.md` with its reason; a difference no rule requires is restored. — `python3 .superpowers/docs-preserve.py origin/main packages/create-classicy/README.md`
- [ ] **Step 5: Run the tests that read the file** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter create-classicy exec vitest run`
- [ ] **Step 6: Commit** — Check the branch is `docs/human-readable-guides` and `git diff --cached --stat` names only the paths added. Message: `docs(create-classicy): say what each option is for`, ending with the session's attribution lines. — `git add packages/create-classicy/README.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter create-classicy exec vitest run`

## Phase 5: Storybook

### 5.1: Checks for story descriptions

**Files:**
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`
- Modify: `docs/superpowers/specs/2026-12-13-human-readable-guides-design.md`

**Depends on:** 1.1

**Interfaces:**
- Produces: `storyDocs(text)` returning `{ component: string | null, stories: { name: string, doc: string | null }[] }` for one story file; `READABLE_STORY_GROUPS`, the sidebar groups whose files are checked, empty at first; three assertions per checked file: a component description, a description on every story, no em dash in either.

- [ ] **Step 1: Write the failing fixture tests** — Inline fixtures: a comment above the meta is read, and a `parameters.docs.description.component` where there is none; a story with a comment above it is read; one without has `doc: null`; a non-story export (`default`, a helper that is not exported as a story object) is not counted. Expected: FAIL, `storyDocs is not defined`. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Write `storyDocs` and see the fixtures pass** — A line reader: no TypeScript parser. Expected: PASS.
- [ ] **Step 3: Add the file check, with no group listed** — It reads every tracked story file whose title starts with a listed group. Expected: PASS with the list empty.
- [ ] **Step 4: Record the Storybook part in the spec** — Add the design plan's "Storybook" and "Section titles" text to the spec file.
- [ ] **Step 5: Commit** — Message: `test(docs): story description checks`.

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 5.2: The Welcome page and Storybook's README

**Files:**
- Modify: `storybook/Welcome.mdx`
- Modify: `storybook/README.md`

**Depends on:** 2.8

- [ ] **Step 1: Read the source** — `storybook/.storybook/preview.tsx`, `StorybookPackages.ts`, `ClassicyDecorators.tsx` and `StorybookSavedDesktop.ts` for what the toolbars do and what a story saves; the root `README.md` for the install lines.
- [ ] **Step 2: Rewrite Welcome** — It says what Classicy is for every package, how to read a Docs page, what the Package and Theme toolbars do, and where to go next. Corrected against the source: the npm package name, installing an Appearance Package, the toolbars, what stories save, and the first app's entries. Code samples stay as they are.
- [ ] **Step 3: Rewrite the README's prose** — Each section opens with what it is for.
- [ ] **Step 4: Check and commit** — The preservation script reports code blocks, headings and table rows for both files; list any difference with its reason. Build is not needed: MDX prose only. Message: `docs(storybook): a Welcome page for every package`. — `python3 .superpowers/docs-preserve.py origin/main storybook/Welcome.mdx storybook/README.md`

**Validation:** `pnpm storybook:typecheck`

### 5.3: Controls stories

**Files:**
- Modify: the 46 story files titled `Controls/…`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 5.1

- [ ] **Step 1: List the group and see the check fail** — Add `"Controls"` to `READABLE_STORY_GROUPS`. Expected: FAIL, naming each file with no component description, each story with no description and each description with an em dash.
- [ ] **Step 2: Read each component** — Its source comment and props, and the reference row for it under `docs/reference/04-0*.md`. Note what the person at the desktop sees and how the packages differ.
- [ ] **Step 3: Write the descriptions** — Per file: a component description of two to five sentences in a JSDoc comment above the meta (what it is, when you use it, how the packages draw it where they differ); a description on every story that lacks one; each existing description brought to the rules (what the person sees first, no em dash, package-neutral, a pointer as a link). Nothing but comments changes.
- [ ] **Step 4: Prove only comments and descriptions changed** — Expected: PASS for the check, the story typecheck and lint on the touched files. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`
- [ ] **Step 5: Commit** — Message: `docs(storybook): describe every control and its stories`.

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

### 5.4: Desktop, Dialogs, System and Extensions stories

**Files:**
- Modify: the story files titled `Desktop/…`, `Dialogs/…`, `System/…`, `Extensions/…` and the Apple Guide topic stories (33 files)
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 5.1

- [ ] **Step 1: List the groups and see the check fail** — Add the groups to `READABLE_STORY_GROUPS`. Expected: FAIL, as in 5.3.
- [ ] **Step 2: Read each component** — As 5.3, with `docs/architecture/` for the desktop and shell.
- [ ] **Step 3: Write the descriptions** — As 5.3. A desktop story says what the person does on the desktop to see it.
- [ ] **Step 4: Prove only comments and descriptions changed** — As 5.3.
- [ ] **Step 5: Commit** — Message: `docs(storybook): describe the desktop, dialogs and system stories`.

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

### 5.5: The Appearance Packages' stories

**Files:**
- Modify: the 12 story files titled `Appearance/…`, in `packages/appearance/*/src` and `storybook/`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 5.1

- [ ] **Step 1: List the group and see the check fail** — Add `"Appearance"` to `READABLE_STORY_GROUPS`. Expected: FAIL, as in 5.3.
- [ ] **Step 2: Write the descriptions** — Each file's description says which package it shows and what to look for. These stories are a package's own, so naming its operating system is right.
- [ ] **Step 3: Prove only comments and descriptions changed, and run the packages' suites** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`
- [ ] **Step 4: Commit** — Message: `docs(storybook): describe each package's stories`.

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

## Phase 6: Verify, review and deliver

### 6.1: Whole-branch checks and the final review

**Files:**
- Modify: `docs/BUILDING-APPS.md`
- Modify: `docs/HOSTING.md`
- Modify: `docs/APPEARANCE-PACKAGES.md`
- Modify: `docs/UPGRADING.md`
- Modify: `README.md`
- Modify: `packages/appearance/platinum/README.md`
- Modify: `packages/appearance/system7/README.md`
- Modify: `packages/appearance/windows98/README.md`
- Modify: `packages/create-classicy/README.md`

**Depends on:** 2.8, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.2, 5.3, 5.4, 5.5

- [ ] **Step 1: Run the preservation script over all nine files** — Expected: code blocks, headings and table rows `same` for every file; every other difference is in `.superpowers/pr-notes.md`. — `python3 .superpowers/docs-preserve.py origin/main docs/BUILDING-APPS.md docs/HOSTING.md docs/APPEARANCE-PACKAGES.md docs/UPGRADING.md README.md packages/appearance/platinum/README.md packages/appearance/system7/README.md packages/appearance/windows98/README.md packages/create-classicy/README.md`
- [ ] **Step 2: Run lint and the suites that read these files** — Expected: PASS. The owner's rule is that CI runs the full five checks; these are the local ones. — `pnpm lint && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && pnpm --filter create-classicy exec vitest run`
- [ ] **Step 3: One fresh reviewer reads the whole branch** — Dispatch one reviewer on the most capable model with the diff against `origin/main`, the spec and this plan. It may read anything and change nothing (no git command that writes, no file edits). It checks, per file: a fact, default or caveat on `origin/main` that is gone; a new sentence that is not true of the source; an operating system or package named as the owner of a framework-wide behavior; a section that documents a feature and still shows code before saying what the feature is; a pointer that is not a link.
- [ ] **Step 4: One fix pass** — Regrade each finding by what a reader gets. Fix every lost fact, untrue sentence and Mac-only wording; rerun the preservation script and the docs test; commit as `docs: fixes from the final review`. A finding left unfixed is recorded as a ruling in the story's work log and reported to the owner.

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 6.2: Tracker files, push and the pull request

**Depends on:** 6.1

- [ ] **Step 1: Bring the plan and story files into the branch** — mind-palace writes them in the main checkout. Copy this plan, the design plan 0022-28j and this plan's stories from `~/classicy/docs/plans` and `~/classicy/docs/stories` into the worktree (a copy: nothing in the main checkout is moved, switched or pulled), then commit them as `docs(plans): human-readable guides, plans and stories`.
- [ ] **Step 2: Push the branch** — Never with force. — `git push -u origin docs/human-readable-guides`
- [ ] **Step 3: Open the pull request** — Title: `docs: describe each feature before its code in the guides`. The description says what changed per file, then lists from `.superpowers/pr-notes.md` every corrected fact and every identifier or link difference with its reason, and ends with the session's pull-request attribution. The owner merges.
- [ ] **Step 4: Read CI and fix what it reports** — Expected: the five checks green. A failure is fixed with a new commit, never an amended or forced one. — `gh pr checks --watch`

**Validation:** `gh pr checks`

## Phase 7: The evidence files of pull requests 408 and 409

### 7.1: System 7's evidence and capture index (pull request 408)

**Files:**
- Modify: `packages/appearance/system7/EVIDENCE.md`
- Modify: `packages/appearance/system7/resources/README.md`
- Modify: `docs/system7-reference-screenshots.md`
- Modify: `packages/appearance/system7/README.md`

**Depends on:** 6.1

- [ ] **Step 1: Read the files on the pull request's branch** — Work in the worktree `~/classicy-ev-system7`, branch `docs/system7-evidence-split`. Bring it up to its remote with a fast-forward only.
- [ ] **Step 2: Rewrite the prose to the wording rules** — Each file opens with what it is and who reads it; each section opens with prose; coined short names become links or are explained; pointers are links. No table row changes.
- [ ] **Step 3: Check** — Expected: PASS, and `git diff` shows no changed line that starts with a pipe. — `pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 4: Commit, push without force, and note it on the pull request**

**Validation:** `pnpm --filter @classicy/appearance-system7 exec vitest run`

### 7.2: Platinum's evidence and capture index (pull request 409)

**Files:**
- Modify: `packages/appearance/platinum/EVIDENCE.md`
- Modify: `packages/appearance/platinum/resources/README.md`
- Modify: `packages/appearance/platinum/README.md`

**Depends on:** 6.1

- [ ] **Step 1: Read the files on the pull request's branch** — Work in the worktree `~/classicy-ev-platinum`, branch `docs/platinum-evidence`. Bring it up to its remote with a fast-forward only.
- [ ] **Step 2: Rewrite the prose to the wording rules** — As 7.1. No table row changes.
- [ ] **Step 3: Check** — Expected: PASS, and `git diff` shows no changed line that starts with a pipe. — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 4: Commit, push without force, and note it on the pull request**

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run`

## Acceptance Criteria

- [ ] `READABLE_GUIDES` lists all nine files and `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts` passes.
- [ ] In `docs/BUILDING-APPS.md`, every section and subsection that documents a feature says what the feature is and when to use it before its first code sample.
- [ ] `.superpowers/docs-preserve.py origin/main` reports code blocks, headings and table rows `same` for all nine files, but for the six headings of `docs/BUILDING-APPS.md` the owner changed, and every identifier, link or heading difference is listed with its reason in the pull request.
- [ ] `docs/BUILDING-APPS.md` has the owner's section titles, sections 1 to 21, and no link or citation anywhere names an old anchor or number.
- [ ] Every Storybook Docs page opens with a component description and every story has a description; the three story checks pass for every sidebar group.
- [ ] `storybook/Welcome.mdx` describes Classicy for every package and is correct against the source.
- [ ] No sentence in the nine files names an operating system or a package as the owner of a behavior every package has; the final reviewer confirms it.
- [ ] `AGENTS.md`'s Hard rules hold the package-neutral rule.
- [ ] Every correction of a fact (the first: `delay`'s default in section 13) is listed in the pull request.
- [ ] CI's five checks are green on the pull request.

## Self-Review

| Requirement | Delivered by |
|---|---|
| The shape of a section, in full for `BUILDING-APPS.md` | 2.1 to 2.6, Step 3 |
| Rules 1 to 10 | Step "Rewrite" of 2.1 to 4.4 |
| Terms recapped per numbered section | 2.7, Step 1 |
| Package-neutral wording, checked in the source | Step "Read the source" of 2.1 to 4.4; 1.2; 6.1, Step 3 |
| What must not change | 1.1, Step 5; Step "Check nothing was lost" of 2.1 to 4.4; 6.1, Step 1 |
| The two checks, seen to fail then pass | 1.1, Steps 1 to 4; first step of 2.1, 3.1 to 3.3, 4.4 |
| The `AGENTS.md` line | 1.2 |
| Guide corrected where it disagrees with the reference | 2.6, Step 3; every "Read the source" step |
| One pull request, reviewable file by file | 6.2 |
| The owner's headings (2026-12-13) | 2.8 |
| Storybook's stories and docs (2026-12-13) | 5.1 to 5.5 |
| One fresh reviewer | 6.1, Steps 3 and 4 |

**Placeholder scan:** None. Each rewrite step names its file, its sections, the sources to read and what the result holds; the wording itself is left to the author by the spec.
**Residual risk:** The three Appearance Package READMEs trip neither check today, so their list entries were never seen to fail: for them the checks only guard against a later regression, and the review carries the weight.

## Next Steps

1. The owner reviews and merges the pull request.
2. Before the main checkout next pulls, remove its untracked copies of the two plan files and the stories (identical to the merged ones), or the pull refuses to overwrite them.
3. Remove the worktree `.worktrees/docs-readable` once the pull request is merged, keeping the branch.
