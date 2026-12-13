---
id: 0021-wkg
title: Documentation structure for agents and humans
type: impl
status: pending
priority: "3"
created: "2026-12-13T02:11:59.682Z"
updated: "2026-12-13T02:11:59.682Z"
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
    - docs/superpowers/specs/2026-12-13-documentation-structure-design.md
progress:
  "1":
    status: pending
  "1.1":
    status: pending
  "1.2":
    status: pending
  "1.3":
    status: pending
  "2":
    status: pending
  "2.1":
    status: pending
  "3":
    status: pending
  "3.1":
    status: pending
  "3.2":
    status: pending
  "4":
    status: pending
  "4.1":
    status: pending
  "4.2":
    status: pending
  "5":
    status: pending
  "5.1":
    status: pending
  "6":
    status: pending
  "6.1":
    status: pending
  "7":
    status: pending
  "7.1":
    status: pending
---

# Documentation structure for agents and humans

## Summary

**Goal:** Every package and entry point of the repository has documentation that is complete, laid out the same way everywhere, and cheap for a coding agent to load: a short root `AGENTS.md`, `CLAUDE.md` reduced to an import, architecture in `docs/architecture/`, the public reference split by `§` into `docs/reference/`, one README template and one `AGENTS.md` per package, and a repo test that keeps it so.

**Problem:** `CLAUDE.md` is 2,629 lines loaded into every agent session and ends with a dangling `@.claude/wiz-claude.md` import; there is no `AGENTS.md`; `AGENT-REFERENCE.md` is one 13,388-line file with migration guides in its middle; package READMEs follow no common shape (Platinum 138 lines, Windows 98 1,182); `docs/`, `storybook/`, `bin/` and `src/` have no README; `MEMORY.md` is stale; `create-classicy` ships no LICENSE.

**Approach:** Approach A of the approved design: move text verbatim (headings at their original level, so anchors and test patterns keep working) into topic and `§` files with index pages, write the short guides over them, and pin the structure with one new repo test plus a one-off no-text-lost check. Lands as one PR before #408/#409, then main is merged into each of them.

---

# Part 2 — Implementation

**Architecture:** Pure documentation restructure plus test plumbing. Text moves by script where it is mechanical (the reference split, the architecture split) so it stays byte-for-byte; the short guides (`AGENTS.md`, package `AGENTS.md`, entry READMEs, index pages) are written by hand. A test helper reads the architecture and reference text as sets, so the existing docs-reading tests work before and after the move. A new `ClassicyDocsStructure.repo.test.ts` enforces budgets, links, anchors, indexes and the README template.

**Tech Stack:** Markdown, TypeScript (vitest repo tests, a Node 24 one-off script run with `node`), pnpm workspace, Biome.

## Constraints

- Spec: `docs/superpowers/specs/2026-12-13-documentation-structure-design.md` (approved 2026-12-13). Every task's requirements include it.
- Text moves, it is not rewritten: edits only for a dangling link, an anchor rewrite, or a stale fact found on the way (listed in the PR body).
- Moved headings keep their original level (`##`, `###`, `####`) in every new file, so GitHub anchors and the tests' heading regexes stay valid; a new file may open with its own `#` title line above them.
- Budgets: root `AGENTS.md` at most 300 lines and 24 KB (24576 bytes), prose wrapped at 80 columns; each package `AGENTS.md` at most 80 lines; `CLAUDE.md` at most 40 lines and starting with `@AGENTS.md`.
- `docs/architecture/` is not shipped; no file in the npm tarball links relatively into it (link by GitHub URL `https://github.com/robbiebyrd/classicy/blob/main/<path>` instead).
- `docs/AGENT-REFERENCE.md` keeps its path and becomes the index; reference files are named by `§` number (`08-theming.md`, `04-01-windows.md`).
- The 120 source comments citing `AGENT-REFERENCE §N` are not rewritten.
- No separate `CHANGELOG.md`; release-notes files are not merged or renamed.
- American English; plain, exact prose in the repo's style; no marketing.
- Work in a git worktree on branch `docs/agents-structure` from current `origin/main`; never switch or pull in the main checkout `~/classicy` (owner's rule).
- The `@.claude/wiz-claude.md` line is removed (owner, 2026-12-13).
- #408 and #409 wait for this PR; afterwards main is merged into each branch, never rebased or force-pushed (owner, 2026-12-13).
- No destructive or history-rewriting git commands (no `reset --hard`, `clean`, `push --force`, `rm -rf .git`); verify branch and HEAD before every commit.

## Files

| File | Change | Responsibility |
|---|---|---|
| `AGENTS.md` | create | Root guide: what the repo is, commands, hard rules, where things live, where new knowledge goes, path aliases |
| `CLAUDE.md` | modify | `@AGENTS.md` plus Claude-specific notes only |
| `docs/architecture/*.md` | create | `README.md` (index + section map), `overview.md`, `state-and-events.md`, `apps.md`, `windows.md`, `menus-and-keyboard.md`, `controls.md`, `desktop-and-shell.md`, `windows-shell.md`, `finder-and-files.md`, `sync-adapters.md`, `theming.md`, `build.md` |
| `docs/reference/*.md` | create | One file per `§` (and per `###` of §4 and §8) |
| `docs/upgrading/*.md` | create | The five migration guides moved out of §5 |
| `docs/AGENT-REFERENCE.md` | modify | Index: intro text, `§` table with links, moved-guides list |
| `docs/UPGRADING.md` | modify | Adds a Migration guides list |
| `docs/README.md` | create | Docs index |
| `storybook/README.md` | create | Running Storybook, toolbars, parameters, helper packages |
| `bin/README.md` | create | Catalog of scripts |
| `src/README.md` | create | Map of `src/` |
| `packages/appearance/{platinum,system7,windows98}/README.md` | modify | Template sections |
| `packages/appearance/windows98/DESIGN.md` | create | Long design notes moved out of the README (System 7 too, if its notes exceed 60 lines) |
| `packages/appearance/{platinum,system7,windows98}/AGENTS.md, packages/create-classicy/AGENTS.md` | create | Package guides |
| `packages/create-classicy/LICENSE, packages/create-classicy/package.json` | modify | Ship a LICENSE |
| `package.json` | modify | `files` adds `docs/reference` and `docs/upgrading` |
| `README.md, CONTRIBUTING.md` | modify | Docs index link, HISTORY.md link, new layout |
| `MEMORY.md` | delete | Stale |
| `src/__tests__/classicyDocsText.ts` | create | Reads the architecture and reference text sets for tests |
| `src/Appearance/ClassicyDocsStructure.repo.test.ts` | create | Structure guard |
| `src/Appearance/ClassicyAppearanceDocs.repo.test.ts, src/Appearance/ClassicyKnobTableReaders.repo.test.ts, src/Appearance/ClassicyCoreTheme.test.ts, src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistenceDocs.repo.test.ts, src/Appearance/ClassicyPackageExports.test.ts` | modify | Re-pointed at the new files |

## Phase 1: Setup and safety nets

### 1.1: Worktree and the no-text-lost check

**Files:**
- Create: `/tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs`

**Depends on:** none

- [ ] **Step 1: Create the worktree from current main** — Record the base commit (`git rev-parse HEAD`) as BASE; every later step runs inside `.worktrees/docs-structure`. — `cd ~/classicy && git fetch origin && git worktree add -b docs/agents-structure .worktrees/docs-structure origin/main && cd .worktrees/docs-structure && pnpm install --frozen-lockfile`
- [ ] **Step 2: Write the move check (not committed)** — `check-docs-moved.mjs <BASE>`: reads `git show <BASE>:CLAUDE.md` and `git show <BASE>:docs/AGENT-REFERENCE.md`; splits each into blocks at blank lines; a block is folded by dropping leading `#` runs and collapsing whitespace to one space. The new set is every `.md` under `AGENTS.md`, `CLAUDE.md`, `docs/AGENT-REFERENCE.md`, `docs/architecture/`, `docs/reference/`, `docs/upgrading/`, concatenated and folded the same way. Prints each old block not found as a substring, with its source file and line, and exits 1 if any; else prints `all <n> blocks present` and exits 0. Skips the dropped `@.claude/wiz-claude.md` line and `---` separators.
- [ ] **Step 3: Run it on the untouched tree** — Expected: `all <n> blocks present`. — `node /tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs $BASE`

**Validation:** `node /tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs $BASE`

### 1.2: Docs text helper and re-pointed docs tests

**Files:**
- Create: `src/__tests__/classicyDocsText.ts`
- Modify: `src/Appearance/ClassicyAppearanceDocs.repo.test.ts`
- Modify: `src/Appearance/ClassicyKnobTableReaders.repo.test.ts`
- Modify: `src/Appearance/ClassicyCoreTheme.test.ts`
- Modify: `src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistenceDocs.repo.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Produces: `readClassicyArchitectureDocs(): string` (`CLAUDE.md`, then `AGENTS.md` if present, then `docs/architecture/*.md` sorted, joined by a newline) and `readClassicyReferenceDocs(): string` (`docs/AGENT-REFERENCE.md`, then `docs/reference/*.md` sorted, then `docs/upgrading/*.md` sorted), both from `src/__tests__/classicyDocsText.ts`, paths relative to the repo root, missing folders treated as empty.

- [ ] **Step 1: Write the helper** — Signatures as in Interfaces; `readdirSync` filtered to `.md`, sorted by name.
- [ ] **Step 2: Re-point the four tests** — `ClassicyAppearanceDocs`: `CLAUDE = fold(readClassicyArchitectureDocs())`, `REFERENCE = fold(readClassicyReferenceDocs())`; `ClassicyKnobTableReaders` and `ClassicyCoreTheme`'s `documentedKnobs`: read `readClassicyReferenceDocs()`; `ClassicyClockPersistenceDocs`: the AGENT-REFERENCE read becomes `readClassicyReferenceDocs()`, the CLAUDE.md read `readClassicyArchitectureDocs()` (the `### Desktop State Sync Adapters` start and its end regex stay). Update test titles and comments that name a file to name the set.
- [ ] **Step 3: Run them on the untouched docs** — Expected: all pass, the same count as on BASE. — `pnpm exec vitest run src/Appearance/ClassicyAppearanceDocs.repo.test.ts src/Appearance/ClassicyKnobTableReaders.repo.test.ts src/Appearance/ClassicyCoreTheme.test.ts src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistenceDocs.repo.test.ts`
- [ ] **Step 4: Commit** — `git add src/__tests__/classicyDocsText.ts src/Appearance src/SystemFolder/ControlPanels/DateAndTimeManager && git commit -m 'test: read the architecture and reference docs as sets'`

### 1.3: The structure guard test (red until Phase 5)

**Files:**
- Create: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 1.2

**Interfaces:**
- Produces: Helpers local to the test module, each with fixture cases: `classicyGitHubSlug(heading: string): string` (lowercase; drop every character not a letter, digit, space, `-` or `_`; each space becomes `-`; so `4.0.1 Vocabulary: state classes, part attributes, passthrough, layers` gives `401-vocabulary-state-classes-part-attributes-passthrough-layers` and `Theme files (save / load)` gives `theme-files-save--load`), `markdownLinks(text: string): { target: string; anchor?: string; line: number }[]` (inline links and images outside fenced code and inline code, skipping `scheme:` targets), `headingSlugs(text: string): Set<string>` (GitHub's `-1`, `-2` suffixes for repeats).

- [ ] **Step 1: Write fixture tests for the helpers** — `classicyGitHubSlug` gives the two slugs above; `markdownLinks` ignores a link inside a fence and inside backticks, keeps `[a](b.md#c)` as `{ target: 'b.md', anchor: 'c' }`, and returns a same-file `[a](#c)` with target `''`; `headingSlugs` of `## A` twice gives `a` and `a-1`.
- [ ] **Step 2: Write the structure cases** — (a) `AGENTS.md` ≤ 300 lines and ≤ 24576 bytes; (b) `CLAUDE.md` ≤ 40 lines, first non-blank line `@AGENTS.md`, no `wiz-claude`; (c) `packages/appearance/{platinum,system7,windows98}/AGENTS.md` and `packages/create-classicy/AGENTS.md` exist, each ≤ 80 lines; (d) every `docs/architecture/*.md` except `README.md` is linked from `AGENTS.md` and from `docs/architecture/README.md`; (e) every `docs/reference/*.md` is linked from `docs/AGENT-REFERENCE.md` and links back to `../AGENT-REFERENCE.md`; every `docs/upgrading/*.md` is linked from `docs/UPGRADING.md`; (f) over `README.md`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `HISTORY.md`, `docs/**/*.md` except `docs/plans/`, `docs/stories/`, `docs/superpowers/`, every tracked `packages/**/*.md` outside `node_modules`, `dist` and `resources/screenshots`, `storybook/README.md`, `bin/**/README.md`, `src/README.md`: every relative link target exists (resolved from the file's folder), and every anchor on a link to a `.md` file in that set (or the same file) is one of the target's `headingSlugs`; (g) each appearance package README's level-2 headings that are in the template list (`What it ships`, `Exports`, `Strict CSP`, `Beside other packages`, `Design notes`, `References and asset sources`, `Developing`, `License`) appear in that order, and all but `Beside other packages` are present. No case requires an `EVIDENCE.md`.
- [ ] **Step 3: Run it and confirm the expected failures** — Expected: the helper fixtures pass; cases (a) to (e) and (g) fail (files absent or template unmet); (f) may already fail on links; note which. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 4: Commit** — `git add src/Appearance/ClassicyDocsStructure.repo.test.ts && git commit -m 'test: guard the documentation structure (red until the move lands)'`

## Phase 2: Split the public reference

### 2.1: docs/reference, docs/upgrading and the index

**Files:**
- Create: `docs/reference/*.md`
- Create: `docs/upgrading/icon-overrides.md`
- Create: `docs/upgrading/shared-vocabulary.md`
- Create: `docs/upgrading/scoped-packages.md`
- Create: `docs/upgrading/appearance-packages.md`
- Create: `docs/upgrading/package-knobs-part-h.md`
- Modify: `docs/AGENT-REFERENCE.md`
- Modify: `docs/UPGRADING.md`
- Modify: `docs/RELEASE-NOTES-APPEARANCE-PACKAGES.md`
- Modify: `package.json`
- Modify: `src/Appearance/ClassicyPackageExports.test.ts`

**Depends on:** 1.3

**Interfaces:**
- Consumes: `readClassicyReferenceDocs()` (1.2); the guard's cases (e) and (f) (1.3).
- Produces: The `§` file names below, which `AGENTS.md` (3.2) and `docs/README.md` (5.1) link through `docs/AGENT-REFERENCE.md`.

- [ ] **Step 1: Split by script (scratchpad, not committed)** — Cut `docs/AGENT-REFERENCE.md` at each `## N.` line into `docs/reference/`: `01-installation-and-setup.md`, `02-store-dispatch-events.md`, `03-building-an-app.md`, `04-components.md` (§4's lines before `### 4.1`, so its intro, 4.0 and 4.0.1), `04-01-windows.md`, `04-02-buttons-and-toggles.md`, `04-03-text-and-value-inputs.md`, `04-04-labels-grouping-display.md`, `04-05-menus.md`, `04-06-alerts-and-dialogs.md`, `04-07-desktop-and-shell.md`, `04-08-balloon-help.md`, `04-09-quicktime-media-primitives.md`, `04-10-built-in-apps.md`, `04-11-notifications.md`, `04-12-application-switcher.md`, `05-asset-registries.md`, `06-untrusted-actions.md`, `07-file-system-and-sync-adapters.md`, `08-theming.md` (§8 before its first `###`), `08-01-custom-themes-and-color-edits.md`, `08-02-appearance-packages.md`, `08-03-layout-declarations.md`, `08-04-theme-files.md`, `08-05-theme-links.md`, `08-06-appearance-manager-tabs.md`, `08-07-css-custom-properties.md`, `09-analytics.md`, `10-sound.md`, `11-extension-seams.md`, `12-date-and-time.md`, `13-url-opening.md`, `14-rules-and-gotchas.md`, `15-visual-parity-checks.md`. §5's five `### Migrating …` and `### Upgrading: package knobs …` sections go to the five `docs/upgrading/` files instead, each replaced in `05-asset-registries.md` by one line `Moved: [<heading text>](../upgrading/<file>.md).` Headings keep their level. Each reference file's first line is `[Reference index](../AGENT-REFERENCE.md) · §<N>` then a blank line; each upgrading file's first line is `[Upgrading](../UPGRADING.md)` then a blank line. The `---` separators between sections are dropped.
- [ ] **Step 2: Rewrite AGENT-REFERENCE.md as the index** — Keep its title, intro and the three links (BUILDING-APPS, HOSTING, UPGRADING) as they are; then a `## Sections` table (`§`, title, file link) covering every file above, and a `## Moved migration guides` list of the five upgrading files. Add one line telling agents in `node_modules` to open the file for the `§` they need.
- [ ] **Step 3: Fix relative links and anchors in moved text** — A relative link in a moved reference file is rewritten relative to `docs/reference/` (for example `HOSTING.md` becomes `../HOSTING.md`); a link to `AGENT-REFERENCE.md#<slug>` anywhere in `docs/*.md` (the ten in `RELEASE-NOTES-APPEARANCE-PACKAGES.md`) becomes `reference/<file>.md#<slug>` or `upgrading/<file>.md#<slug>`, the file being the one whose headings now hold that slug.
- [ ] **Step 4: Ship the new folders** — `package.json` `files`: add `docs/reference` and `docs/upgrading`. `docs/UPGRADING.md`: add a `## Migration guides` list linking the five files. In `ClassicyPackageExports.test.ts`: the shipped `docs` list gains every tracked `docs/reference/*.md` and `docs/upgrading/*.md` (read with `git ls-files`), so its shipped-link check covers them; `HISTORICAL_DOCS` and `RENAME_SECTIONS` name the files that now hold those lines (`RENAME_SECTIONS`' file becomes `docs/upgrading/scoped-packages.md`, same `start` and `end` regexes, confirming its range logic accepts a section that runs to end of file); the cases that name `docs/AGENT-REFERENCE.md` for its history use the new file.
- [ ] **Step 5: Verify** — Expected: move check reports all blocks present; the five suites pass; guard case (e) passes and (f) passes for `docs/`. — `node /tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs $BASE && pnpm exec vitest run src/Appearance/ClassicyPackageExports.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts src/Appearance/ClassicyKnobTableReaders.repo.test.ts src/Appearance/ClassicyCoreTheme.test.ts src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistenceDocs.repo.test.ts`
- [ ] **Step 6: Commit** — `git add docs package.json src/Appearance/ClassicyPackageExports.test.ts && git commit -m 'docs: split AGENT-REFERENCE.md by section into docs/reference, migration guides into docs/upgrading'`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyPackageExports.test.ts`

## Phase 3: Split CLAUDE.md and write AGENTS.md

### 3.1: docs/architecture topic files

**Files:**
- Create: `docs/architecture/README.md`
- Create: `docs/architecture/overview.md`
- Create: `docs/architecture/state-and-events.md`
- Create: `docs/architecture/apps.md`
- Create: `docs/architecture/windows.md`
- Create: `docs/architecture/menus-and-keyboard.md`
- Create: `docs/architecture/controls.md`
- Create: `docs/architecture/desktop-and-shell.md`
- Create: `docs/architecture/windows-shell.md`
- Create: `docs/architecture/finder-and-files.md`
- Create: `docs/architecture/sync-adapters.md`
- Create: `docs/architecture/theming.md`
- Create: `docs/architecture/build.md`
- Modify: `the six files under src/ and packages/ that cite `CLAUDE.md``

**Depends on:** 2.1

- [ ] **Step 1: Move sections by script (scratchpad, not committed)** — Cut `CLAUDE.md` at its `##`, `###` and `####` headings and append each section, verbatim and at its level, to its file per the spec's table, plus: Project Overview, Common Commands and Path Aliases go to `overview.md`; Recent Items to `apps.md`. Any heading on main the table does not name (added since the spec) goes to the closest topic and is listed in the PR body. Each file opens with `# <Topic>`, a one-line summary and a `Read this when …` line.
- [ ] **Step 2: Write the architecture index** — `docs/architecture/README.md`: one line per file; then `## Section map`: a table of every former `CLAUDE.md` heading (in its old order) and the file that holds it.
- [ ] **Step 3: Re-point the source comments** — `grep -rln 'CLAUDE.md' src packages/*/*/src bin storybook` (excluding node_modules): each `CLAUDE.md, "<Section>"` or `CLAUDE.md "<Section>"` becomes `docs/architecture/<file>.md, "<Section>"`. Do not touch test logic.
- [ ] **Step 4: Verify** — Expected: all blocks present (CLAUDE.md is still whole here, so this is re-run in 3.2 once it shrinks); both suites pass. — `node /tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs $BASE && pnpm exec vitest run src/Appearance/ClassicyAppearanceDocs.repo.test.ts src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistenceDocs.repo.test.ts`
- [ ] **Step 5: Commit** — `git add docs/architecture src packages && git commit -m 'docs: move CLAUDE.md architecture into docs/architecture topic files'`

### 3.2: Root AGENTS.md and slim CLAUDE.md

**Files:**
- Create: `AGENTS.md`
- Modify: `CLAUDE.md`

**Depends on:** 3.1

- [ ] **Step 1: Write AGENTS.md** — Sections in the spec's order: What this repo is; Commands (the command block from Common Commands and the five CI checks); Hard rules (one line each, linking its full text); Where things live (a table linking every `docs/architecture/*.md`, `docs/AGENT-REFERENCE.md` by `§` group, `docs/BUILDING-APPS.md`, `docs/HOSTING.md`, `docs/APPEARANCE-PACKAGES.md`, each package `AGENTS.md`, `bin/README.md`, `storybook/README.md`, `docs/README.md`); Where new knowledge goes (the spec's placement rule, verbatim); Path aliases. Wrapped at 80 columns. Links to package `AGENTS.md`, `bin/README.md` and `storybook/README.md` dangle until 4.2 and 5.1.
- [ ] **Step 2: Reduce CLAUDE.md** — Exactly `@AGENTS.md`, then Claude-specific notes only if any exist (none are known); the `@.claude/wiz-claude.md` line is gone.
- [ ] **Step 3: Verify** — Expected: all blocks present; guard cases (a), (b) and (d) pass (others may still fail until Phases 4 and 5). — `node /tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs $BASE && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 4: Commit** — `git add AGENTS.md CLAUDE.md && git commit -m 'docs: a short root AGENTS.md; CLAUDE.md imports it'`

## Phase 4: Packages

### 4.1: Appearance package READMEs on one template

**Files:**
- Create: `packages/appearance/windows98/DESIGN.md`
- Modify: `packages/appearance/platinum/README.md`
- Modify: `packages/appearance/system7/README.md`
- Modify: `packages/appearance/windows98/README.md`

**Depends on:** 3.2

- [ ] **Step 1: Windows 98** — Headings become the template's; `References and resources` and `Asset sources` merge into `References and asset sources`, ending with #410's Evidence paragraph. `Design notes` keeps a summary of at most 60 lines; the rest moves verbatim to `DESIGN.md` (not in `files`), linked from the README by GitHub URL `https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/windows98/DESIGN.md`.
- [ ] **Step 2: System 7** — `Beside Platinum` becomes `Beside other packages`; `Where the assets come from` becomes `References and asset sources`; if `Design notes` exceeds 60 lines, the excess moves to `packages/appearance/system7/DESIGN.md` the same way. Leave the end of `References and asset sources` for #408's Evidence paragraph (do not add it).
- [ ] **Step 3: Platinum** — Add `What it ships` (its 21 presets, fonts and pixel strikes, art, cursors, wallpapers, sounds, the 12 screen savers and the Logo registry; facts from `docs/architecture/theming.md`, `docs/architecture/desktop-and-shell.md` and `packages/appearance/platinum/src/assets/`), `Design notes` (at most 60 lines: Mac OS 8.5 where 8.5 has the part, else 8.1; window chrome, menu bar, fonts; linking the architecture files by GitHub URL) and `References and asset sources` (`resources/` and `src/assets/fonts/README.md`, linked by GitHub URL unless shipped). Leave room for #409's Evidence paragraph.
- [ ] **Step 4: Verify** — Expected: guard case (g) passes and (f) passes for the READMEs; the manifest tests pass unchanged (no `files` change). — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/PlatinumPackageManifest.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run src/System7PackageManifest.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/Windows98PackageManifest.test.ts`
- [ ] **Step 5: Commit** — `git add packages/appearance && git commit -m 'docs(packages): one README template for the Appearance Packages'`

### 4.2: Package AGENTS.md and create-classicy's LICENSE

**Files:**
- Create: `packages/appearance/platinum/AGENTS.md`
- Create: `packages/appearance/system7/AGENTS.md`
- Create: `packages/appearance/windows98/AGENTS.md`
- Create: `packages/create-classicy/AGENTS.md`
- Create: `packages/create-classicy/LICENSE`
- Modify: `packages/create-classicy/package.json`

**Depends on:** 4.1

- [ ] **Step 1: Settle Claude Code's AGENTS.md behavior** — Ask the claude-code-guide agent whether Claude Code reads a nested `AGENTS.md` without a `CLAUDE.md` importing it. If not, each package also gets a one-line `CLAUDE.md` containing `@AGENTS.md`; record the answer in the PR body.
- [ ] **Step 2: Write the four package guides** — At most 80 lines each: what the package is (one paragraph), its commands (from the root command block), rules specific to it (Platinum: mixins in `src/styles`, imports the core only as `@classicy/classicy`, assets emitted as files; System 7: the one Platinum module it imports, its seven inlined masks; Windows 98: reaches the core only as `@classicy/classicy` and nothing of Platinum's or System 7's, every behavior behind a layout flag; create-classicy: dependency-free, the template lines its rewrite depends on), links to its README, `EVIDENCE.md` where present, `DESIGN.md` where present, and the `docs/architecture/` files that cover it.
- [ ] **Step 3: Ship create-classicy's LICENSE** — Copy the root `LICENSE`; add `LICENSE` to `packages/create-classicy/package.json` `files`; if a create-classicy test pins `files` or the packed file list, add it there.
- [ ] **Step 4: Verify** — Expected: guard case (c) passes; create-classicy tests pass; the pack lists LICENSE (count at least 1). — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm --filter create-classicy exec vitest run && (cd packages/create-classicy && npm pack --dry-run --json | grep -c LICENSE)`
- [ ] **Step 5: Commit** — `git add packages && git commit -m 'docs(packages): an AGENTS.md per package; create-classicy ships its LICENSE'`

## Phase 5: Entry points and housekeeping

### 5.1: Entry READMEs, root README, CONTRIBUTING, MEMORY.md

**Files:**
- Create: `docs/README.md`
- Create: `storybook/README.md`
- Create: `bin/README.md`
- Create: `src/README.md`
- Modify: `README.md`
- Modify: `CONTRIBUTING.md`
- Delete: `MEMORY.md`

**Depends on:** 4.2

- [ ] **Step 1: docs/README.md** — Groups per the spec: Using Classicy; Reference; Upgrading and release notes (noting `UPGRADING.md` is the changelog); Architecture; Contributor references, including `packages/appearance/windows98/EVIDENCE.md` and its `resources/README.md`; Project records (`plans/`, `stories/`, `superpowers/`, one line each).
- [ ] **Step 2: storybook/README.md, bin/README.md, src/README.md** — Storybook: `pnpm storybook`, `pnpm build:storybook`, `pnpm storybook:typecheck`; the Package and Theme toolbars; the `parameters.classicy` keys in use (grep `storybook/` for the full list); the `mirrored`, `renamed` and `storybook-probe` packages and the `windows98.ts` and `system7.ts` helpers. bin: every file grouped as checks run by lint or CI, browser checks (`check-*.ts`, with the options each takes), build plugins (`classicy*.ts`), generators and release scripts, one line each, tests not listed. src: one line per top-level folder of `src/` and of `src/SystemFolder/`, pointing at `docs/architecture/`.
- [ ] **Step 3: Root README and CONTRIBUTING** — README `Documentation`: add `docs/README.md` (all docs) and `AGENTS.md` (for coding agents in this repository); keep the node_modules pointer; `Acknowledgments` links `HISTORY.md`. CONTRIBUTING `Where things are documented`: rewritten to the new layout, naming `AGENTS.md`, `docs/architecture/`, `docs/reference/` through `AGENT-REFERENCE.md`, and the placement rule (a link to its section in `AGENTS.md`).
- [ ] **Step 4: Delete MEMORY.md** — `git rm MEMORY.md`
- [ ] **Step 5: Verify the guard is fully green** — Expected: every case passes. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 6: Commit** — `git add docs/README.md storybook/README.md bin/README.md src/README.md README.md CONTRIBUTING.md && git commit -m 'docs: entry READMEs for docs, storybook, bin and src; drop the stale MEMORY.md'`

## Phase 6: Verify and open the PR

### 6.1: Full checks and PR

**Depends on:** 5.1

- [ ] **Step 1: Move check** — Expected: all blocks present. Keep the output for the PR body. — `node /tmp/claude-1001/s/167551221609/scratchpad/check-docs-moved.mjs $BASE`
- [ ] **Step 2: CI's checks** — Expected: all succeed (`build:source` runs `verify:host-types`, which packs the core with the new docs folders). — `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`
- [ ] **Step 3: Mutation spot-checks** — Temporarily (not committed): add lines to `AGENTS.md` until it passes 300; break one link in `docs/reference/08-theming.md`; point a release-notes anchor at a slug that does not exist. Each must fail the guard; restore each.
- [ ] **Step 4: Push and open the PR** — Body: what moved where (the two section maps), the move-check output, the Claude Code AGENTS.md answer (4.2), stale facts fixed on the way, the open branches that touch `CLAUDE.md` or `AGENT-REFERENCE.md` (`gh pr list` and `gh pr diff --name-only`), and that #408 and #409 wait for this PR. The owner merges. — `git push -u origin docs/agents-structure && gh pr create --base main --title 'docs: AGENTS.md, docs/architecture, docs/reference and package guides' --body-file <body>`

## Phase 7: After merge: bring #408 and #409 up to date

### 7.1: Merge main into each branch and resolve

**Depends on:** 6.1

- [ ] **Step 1: Wait for the owner to merge this PR** — Confirm with `gh pr view <n> --json state` (MERGED).
- [ ] **Step 2: #408 (docs/system7-evidence-split)** — Resolve `packages/appearance/system7/README.md`: the PR's Evidence paragraph goes at the end of `References and asset sources`. Add rows for `packages/appearance/system7/EVIDENCE.md` and `packages/appearance/system7/resources/README.md` to `docs/README.md` and to `packages/appearance/system7/AGENTS.md`. Any hunk in `CLAUDE.md` or `AGENT-REFERENCE.md` is re-applied to the file the section maps name. — `git fetch origin && git worktree add .worktrees/pr408 docs/system7-evidence-split && cd .worktrees/pr408 && git merge origin/main`
- [ ] **Step 3: Verify #408** — Expected: all pass. — `pnpm install --frozen-lockfile && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/__tests__/evidenceTable.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run`
- [ ] **Step 4: Commit the merge and push (no force)** — `git commit --no-edit && git push origin docs/system7-evidence-split`
- [ ] **Step 5: #409 (docs/platinum-evidence), the same way** — The PR's `## Evidence` heading is dropped; its paragraph goes to the end of `References and asset sources`. Rows for Platinum's `EVIDENCE.md` and `resources/README.md` in `docs/README.md` and its `AGENTS.md`. Verify with the guard, `evidenceTable.test.ts` and `pnpm --filter @classicy/appearance-platinum exec vitest run`; commit; `git push origin docs/platinum-evidence`. — `git worktree add .worktrees/pr409 docs/platinum-evidence && cd .worktrees/pr409 && git merge origin/main`
- [ ] **Step 6: Remove the worktrees** — `git worktree remove .worktrees/pr408 && git worktree remove .worktrees/pr409 && git worktree remove .worktrees/docs-structure`

## Acceptance Criteria

- [ ] `AGENTS.md` exists at the root, at most 300 lines and 24 KB, with the six sections; `CLAUDE.md` is `@AGENTS.md` plus Claude-specific notes, at most 40 lines, with no `wiz-claude` import.
- [ ] Every former `CLAUDE.md` and `AGENT-REFERENCE.md` text block is present in the new set (the move check passes), and both section maps list every former heading.
- [ ] `docs/reference/` holds one file per `§` (and per `###` of §4 and §8), each linked from `docs/AGENT-REFERENCE.md`; the five migration guides are in `docs/upgrading/`, linked from `docs/UPGRADING.md`; both folders ship in the npm package and link only to shipped files.
- [ ] Each appearance package README follows the template; Windows 98's long design notes are in `DESIGN.md`; every package has an `AGENTS.md` of at most 80 lines; `create-classicy` ships `LICENSE`.
- [ ] `docs/README.md`, `storybook/README.md`, `bin/README.md` and `src/README.md` exist; the root README and CONTRIBUTING point to the new layout; `MEMORY.md` is gone.
- [ ] `ClassicyDocsStructure.repo.test.ts` passes and fails on each mutation spot-check; the re-pointed docs tests pass; lint, tsc, the storybook typecheck, the full test suite, `build:source` and the example build pass.
- [ ] After this PR merges, main is merged into #408 and #409 without force-pushing, each one's Evidence paragraph sits in `References and asset sources`, and the guard and evidence tests pass on both branches.

## Self-Review

| Requirement | Delivered by |
|---|---|
| Root AGENTS.md, budget, sections | 3.2 |
| CLAUDE.md slim, wiz line removed | 3.2, Step 2 |
| docs/architecture topic files and section map | 3.1 |
| docs/reference split keeping § numbers, index | 2.1 |
| Migration guides to docs/upgrading | 2.1, Steps 1 and 4 |
| Package README template | 4.1 |
| Package AGENTS.md (and CLAUDE.md if needed) | 4.2 |
| create-classicy LICENSE | 4.2, Step 3 |
| Entry READMEs, root README, CONTRIBUTING | 5.1 |
| Placement rule | 3.2, Step 1; 5.1, Step 3 |
| MEMORY.md deleted, HISTORY.md linked | 5.1 |
| Guard tests | 1.3 |
| Docs-reading tests re-pointed | 1.2; 2.1, Step 4 |
| Source comments citing CLAUDE.md re-pointed | 3.1, Step 3 |
| No-knowledge-lost check | 1.1; run in 2.1, 3.1, 3.2, 6.1 |
| Landing order and deconfliction with #408 and #409 | 6.1, Step 4; 7.1 |

**Placeholder scan:** No TBDs. Two decisions are deferred by design to a check made during the work: Claude Code's nested AGENTS.md behavior (4.2, Step 1) and System 7's DESIGN.md (only if its notes exceed 60 lines).
**Residual risk:** Review focus: (1) a release-notes or reference anchor pointing at a slug that moved to another file: guard case (f)'s anchor check, 1.3; (2) a shipped reference or upgrading file linking relatively to a non-shipped file: ClassicyPackageExports' shipped-link check, extended in 2.1; (3) an agent in node_modules opening AGENT-REFERENCE.md and finding a section unlisted: guard case (e), 1.3; (4) a paragraph dropped at a cut point: the move check, 1.1, run after each move; (5) a packer leaving out the new folders: ClassicyPackageExports packs with npm and pnpm (2.1), and verify:host-types packs again in 6.1. Not covered by a test: whether the summaries in AGENTS.md and the package guides are accurate; the final whole-branch review reads them against the moved text.

## Next Steps

1. Owner reviews this plan and picks an execution method.
2. Execute in the worktree; sync this plan's progress in mind-palace at each section transition.
