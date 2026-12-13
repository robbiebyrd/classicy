# Documentation structure for agents and humans: design

Date: 2026-12-13. Status: awaiting the owner's approval.

## Intent

Every part of the repository, and every published package, should have
documentation that is complete, laid out the same way from package to
package, and cheap for a coding agent to load. Today the content is there but
uneven: `CLAUDE.md` is 2,629 lines loaded into every agent session, the
public reference is one 13,388-line file, the package READMEs follow no common
shape, and some directories and packages have no entry point at all. The
owner's verdict: "CLAUDE.md is too large"; every observation of the audit
below is to be addressed.

### Audit (2026-12-13, main at 78f1089e3)

1. No `AGENTS.md` anywhere; agents other than Claude Code get nothing, and
   Claude Code gets all 2,629 lines of `CLAUDE.md` every session. Its last
   line, `@.claude/wiz-claude.md`, names a file that does not exist.
2. `MEMORY.md` at the root is stale (package `classicy` 0.9.0) and misleads.
3. Package READMEs differ in shape: Platinum 138 lines and four sections;
   System 7 242; Windows 98 1,182, most of it design notes. Only System 7's
   and Windows 98's have "What it ships", "Design notes" and asset-source
   sections.
4. `create-classicy` publishes no LICENSE (`files`: `index.js`, `templates`).
5. No README in `docs/`, `storybook/`, `bin/` (only `bin/parity/`) or `src/`.
6. `docs/AGENT-REFERENCE.md` is one 13,388-line file; §5 carries four
   breaking-change migration guides (lines ~4897-5378) in the middle of the
   API reference.
7. Seven release-notes files with no single index beyond `UPGRADING.md`.

## Goals

- A short, tool-neutral root `AGENTS.md` (about 250 lines) that every agent
  reads first: commands, hard rules, and a map of where every topic lives.
- `CLAUDE.md` reduced to an import of `AGENTS.md` plus anything specific to
  Claude Code.
- The architecture knowledge now in `CLAUDE.md` kept whole, moved into topic
  files under `docs/architecture/`, one per topic, each linked from the map.
- The public reference split into `docs/reference/` files that keep today's
  `§` numbering, with `AGENT-REFERENCE.md` kept as the index, so the 120
  files citing "AGENT-REFERENCE §N" and every host's `node_modules` pointer
  still resolve.
- One README template and one short `AGENTS.md` per package
  (`packages/appearance/{platinum,system7,windows98}`, `packages/create-classicy`),
  plus entry READMEs for `docs/`, `storybook/`, `bin/` and `src/`.
- A rule for where new knowledge goes, and repo tests that keep the
  structure from drifting.

## Non-goals

- Rewriting content. Text moves; it is edited only to fix a dangling link, a
  stale fact found on the way (logged in the PR), or a heading level.
- Merging or renaming the release-notes files, or adding a separate
  `CHANGELOG.md`: `UPGRADING.md` already lists every release's notes in
  order and is the changelog; the docs index says so.
- Touching `docs/plans/`, `docs/stories/`, `docs/superpowers/` or the asset
  inventories beyond listing them in the docs index.
- Rewriting the 120 source comments that cite "AGENT-REFERENCE §N"; the
  numbering is kept instead.

## Anti-goals (failure even if it "works")

- Knowledge lost in the move: every paragraph of today's `CLAUDE.md` and
  `AGENT-REFERENCE.md` must be findable after it, verified mechanically.
- A shipped doc linking to a file the npm tarball does not hold (the existing
  rule pinned by `ClassicyPackageExports.test.ts`): reference files never
  link relatively into `docs/architecture/`, which does not ship.
- Internal architecture leaking into the published reference, or the
  reverse.
- A root guide that grows back: the line budget is enforced by a test.

## Constraints found in recon

- Tests read docs by path. `ClassicyAppearanceDocs.repo.test.ts` and
  `ClassicyClockPersistenceDocs.repo.test.ts` read `CLAUDE.md` and
  `docs/AGENT-REFERENCE.md`; `ClassicyKnobTableReaders.repo.test.ts` and
  `ClassicyCoreTheme.test.ts` read `docs/AGENT-REFERENCE.md`. Each must be
  re-pointed at the file that now holds the text it checks.
- `package.json` `files` lists the shipped docs one by one; the new
  `docs/reference/` and `docs/upgrading/` folders must be added, and
  `ClassicyPackageExports.test.ts` (which packs with npm and pnpm and pins the
  list and the relative-link rule) updated to match.
- Each package's manifest test (`PlatinumPackageManifest.test.ts`,
  `System7PackageManifest.test.ts`, `Windows98PackageManifest.test.ts`)
  pins its `files`; adding a file a package ships updates its test.
- Six source files cite `CLAUDE.md, "<section>"` in comments; they are
  re-pointed to the architecture file.
- American English, the repo's prose style (plain, exact, no marketing), and
  Biome formatting apply to every new file.
- Work happens in a git worktree on a branch, never by switching the main
  checkout (owner's standing rule), and lands as one PR.

## Approaches considered

- **A. Short root guide over topic docs (chosen by the owner).** `AGENTS.md`
  holds commands, rules and a map; architecture moves to
  `docs/architecture/*.md`; `CLAUDE.md` imports `AGENTS.md`. Agents follow a
  link for depth: that cost is the saving, and the map makes it predictable.
- **B. Nested per-directory guides.** Notes in `AGENTS.md` files inside
  `src/…`, auto-loaded by Claude Code and Codex when a directory is touched.
  Rejected: knowledge scattered over dozens of folders, hard for people to
  browse, and cross-cutting topics (the Windows shell spans ten directories)
  have no single home.
- **C. Merge into the reference.** Rejected: `AGENT-REFERENCE.md` ships to
  hosts; most of `CLAUDE.md` is internal (build invariants, test gates, design
  rulings) and would confuse both audiences.

## Design

### 1. Root `AGENTS.md` (new, budget 300 lines and 24 KB)

Prose is wrapped at 80 columns, so the line budget bounds the size; the
guard test checks bytes too.

Sections, in this order:

1. **What this repo is**: two paragraphs, the five packages and their paths
   (condensed from "Project Overview"; the full Project Overview and Common
   Commands text moves verbatim to `docs/architecture/overview.md`, so the
   condensing loses nothing).
2. **Commands**: the command block from "Common Commands", unchanged, and the
   five CI checks to run before pushing.
3. **Hard rules**: one line each, with a link to the full text: no literal
   `px` or colors in SCSS; no `!important`; generated files (barrels,
   vocabulary) never hand-edited; Classicy styles are `.scss` under `src/`;
   `classicyLog`, never `console.*`; read assets at render, never module
   scope; untrusted actions and the guarded floor; keyboard equivalents use
   ⌃/⌥, never ⌘; American English; package layout flags keep Mac OS behavior
   when absent.
4. **Where things live**: a table, one row per architecture topic file, one
   per reference file group, the package guides, `bin/`, `storybook/`.
5. **Where new knowledge goes**: the placement rule (section 7 below).
6. **Path aliases** (two lines).

`CLAUDE.md` becomes:

```
@AGENTS.md

<Claude-specific notes, if any>
```

The dangling `@.claude/wiz-claude.md` import is removed (owner, 2026-12-13:
"it shouldn't be there").

### 2. `docs/architecture/` (new, not shipped)

Every `##`/`###` section of `CLAUDE.md` after "Path Aliases" moves verbatim
to one of these files (grouping by topic; each file opens with a one-line
summary and a "Read this when…" line, then the moved text):

| File | `CLAUDE.md` sections |
|---|---|
| `README.md` | index of the files below, one line each |
| `state-and-events.md` | Component Hierarchy, State Management, Directory Structure, Untrusted Action Allowlist, Logging & Diagnostics, Analytics |
| `apps.md` | Creating Apps, App Manifests, App Icon Visibility, Alias Badging, Recent Items |
| `windows.md` | Window Order & Focus Succession; Window Drags, the Desktop's Box and the Keyboard; Zoom Rectangles |
| `menus-and-keyboard.md` | Menu Frame, Menu Keyboard and Press Tracking, Keyboard Equivalents, Pop-Up Bevel Buttons, Contextual Menus |
| `controls.md` | Balloon Help, Schema-Driven Forms, Split Views, Scroll Bars |
| `desktop-and-shell.md` | Control Strip, Notification Manager, Application Switcher, Screen Saver, Desktop Selection, Selection Rectangle |
| `windows-shell.md` | Windows Shell |
| `finder-and-files.md` | File System: Shared Live Tree, The Startup Disk's Name, Finder Icon View Selection, Explorer's Commands in Finder, Finder Drag and Drop, Trash, Find File and search sources |
| `sync-adapters.md` | File System Sync Adapters, Desktop State Sync Adapters |
| `theming.md` | Theming, App display overrides, Vocabulary and cascade |
| `build.md` | Build Notes |

(The grouping is the builder's to adjust if a section fits better elsewhere;
the rule is one home per section, and the "Where things live" table names
it.)

### 3. `docs/reference/` (new, shipped)

`AGENT-REFERENCE.md` splits at its `##` sections into files named by their
`§` number, so a "§8" citation maps to `08-*.md`:

`01-installation.md`, `02-store-and-events.md`, `03-building-an-app.md`,
`04-components.md` (§4 is 2,800 lines; split further at `###` into
`04-01-windows.md` … `04-12-application-switcher.md`, with `04-components.md`
holding §4's intro, 4.0 and 4.0.1), `05-assets.md`, `06-untrusted-actions.md`,
`07-file-system.md`, `08-theming.md` (§8 is 5,100 lines; split at `###` into
`08-01-…` files the same way), `09-analytics.md`, `10-sound.md`,
`11-extension-seams.md`, `12-date-and-time.md`, `13-url-opening.md`,
`14-rules-and-gotchas.md`, `15-visual-parity.md` (one file per `##` section,
§1-§15; §15 keeps its GitHub-URL link to `bin/parity`).

`docs/AGENT-REFERENCE.md` stays at its path as the index: the
table of contents with each `§` linked to its file, plus the opening
"how to use this reference" text. Its anchors change, so a section-level
deep link (`AGENT-REFERENCE.md#…`) in the repo is rewritten to the new file;
the `§`-number citations in comments are left as they are.

### 4. Migration guides out of the reference

§5's four "Migrating …" sections and "Upgrading: package knobs and the
pixel-literal purge (Part H)" move to `docs/upgrading/` (shipped), one file
each, listed in `docs/UPGRADING.md` under a new "Migration guides" heading.
`05-assets.md` keeps a one-line pointer where each sat.

### 5. Package READMEs and guides

Every appearance package's README follows one shape (sections absent only
when they truly do not apply, e.g. Platinum has no "Beside Platinum"):

1. Title, one-paragraph summary, install line
2. What it ships
3. Exports
4. Strict CSP
5. Using it beside other packages
6. Design notes (summary, at most ~60 lines)
7. References and asset sources (ending with an **Evidence** paragraph that
   links the package's `EVIDENCE.md` by GitHub URL once it has one)
8. Developing
9. License

Platinum's README gains "What it ships", "Design notes" and "References and
asset sources" (from its `resources/` and `src/assets/fonts/README.md`).
Windows 98's long design notes move to `packages/appearance/windows98/DESIGN.md`
(not shipped), its README keeping the summary and linking there by GitHub URL
(the shipped-link rule). System 7 gets the same treatment if its notes pass
the summary length.

Each package (three appearance packages and `create-classicy`) gets an
`AGENTS.md` of at most 80 lines: what the package is, its commands, the
rules specific to it (e.g. Windows 98 reaches the core only as
`@classicy/classicy`; Platinum's mixins live in `src/styles`), and links into
`docs/architecture/` for the rest. No package `CLAUDE.md` is added: Claude
Code reads `AGENTS.md` only through an import, so each package also gets a
one-line `CLAUDE.md` with `@AGENTS.md` (builder: confirm the current Claude
Code behavior with the claude-code-guide agent before writing them).

`create-classicy` adds `LICENSE` (a copy of the root's) to the package and
its `files`.

### 6. Entry READMEs

- `docs/README.md`: the docs index, grouped: Using Classicy (Building Apps,
  Hosting, Appearance Packages), Reference, Upgrading and release notes
  (`UPGRADING.md` is the changelog), Architecture (contributors), Contributor
  references (dependency overrides, asset inventories, reference screenshots,
  parity tooling), Project records (`plans/`, `stories/`, `superpowers/`,
  one line each on what they are).
- `storybook/README.md`: running and building it, the toolbars (Package,
  Theme), `parameters.classicy` keys, the `mirrored`/`renamed`/probe
  packages, where helper files are.
- `bin/README.md`: every script grouped as checks run by lint/CI, browser
  checks (`check-*.ts`, how to run them), build plugins (`classicy*.ts`),
  generators, one line each.
- `src/README.md`: a short map of `src/` (Appearance, SystemFolder's
  subfolders, `__tests__`), pointing at `docs/architecture/`.
- Root `README.md` "Documentation" section gains the docs index link;
  `CONTRIBUTING.md` "Where things are documented" is rewritten to the new
  layout and names `AGENTS.md`.

### 7. Placement rule (in `AGENTS.md` and `CONTRIBUTING.md`)

- Public behavior a host or app author relies on → `docs/reference/`, and
  `BUILDING-APPS.md` if it changes how an app is written.
- How the internals work, invariants, design rulings → the topic file in
  `docs/architecture/`.
- A rule every change must follow → one line in `AGENTS.md`'s Hard rules,
  linking to its full text.
- Package-specific → that package's `AGENTS.md` or README.
- A release's changes → its release notes, linked from `UPGRADING.md`.

### 8. Housekeeping

- Delete `MEMORY.md` (stale; nothing references it). `HISTORY.md` stays and
  is linked from the root README's Acknowledgments.

### 9. Guard tests (one new repo test, `src/__tests__/` or `bin/`)

`ClassicyDocsStructure.repo.test.ts`:

- `AGENTS.md` is at most 300 lines; each package `AGENTS.md` at most 80.
- `AGENTS.md` is at most 24 KB.
- Every file in `docs/architecture/` is linked from `AGENTS.md`'s map and
  `docs/architecture/README.md`; every file in `docs/reference/` from
  `AGENT-REFERENCE.md` (the map links the reference through that index, one
  row per `§` group, not file by file).
- Every relative Markdown link in `README.md`, `AGENTS.md`, `CONTRIBUTING.md`,
  `docs/**/*.md` (except `plans/`, `stories/`, `superpowers/`) and the
  packages' READMEs and guides resolves to a file.
- Each appearance package README has the template's section headings in
  order.

The existing docs-reading tests are re-pointed (Constraints). The
"no knowledge lost" check is a one-time script run in the PR (every
non-blank line of the old `CLAUDE.md` and `AGENT-REFERENCE.md`, after
heading normalization, occurs in the new set), its output in the PR body;
not kept as a test.

### 10. Landing order and deconfliction with PRs #408 and #409

This work merges to main before #408 (`docs/system7-evidence-split`, System
7's `EVIDENCE.md` and 7.5 captures) and #409 (`docs/platinum-evidence`,
Platinum's `EVIDENCE.md` and 8.5 recaptures), which wait for it (owner,
2026-12-13). Once it has merged, main is **merged into** each branch (no
rebase, no force-push; the PRs are squash-merged, so the merge commit does
not reach main) and their conflicts are resolved as part of this work. #410 (Windows 98's) has
already merged, so the branch starts from current `origin/main` (b515431ea or
later), which holds Windows 98's `EVIDENCE.md`, its `resources/README.md` and
#410's edits to `CLAUDE.md` and `AGENT-REFERENCE.md`.

What the two PRs touch, and how each conflict is resolved:

- **Package README** (`packages/appearance/system7/README.md`,
  `packages/appearance/platinum/README.md`): each adds an evidence paragraph
  (#408 at the end of "Where the assets come from"; #409 as a new
  "## Evidence" section before "Developing"). The template's "References and
  asset sources" section holds an **Evidence** paragraph (Windows 98's, from
  #410, is the model), so when main is merged in, each PR's paragraph goes there, and
  #409's separate heading is dropped. The template check in the guard test
  then passes on the updated PR.
- **New files** (`EVIDENCE.md`, `resources/README.md`, captures): no
  conflict. When main is merged in, each PR also adds its `EVIDENCE.md` and
  `resources/README.md` rows to `docs/README.md` and the package's
  `AGENTS.md`, as this PR does for Windows 98's.
- **`docs/system7-asset-inventory.md`,
  `docs/system7-reference-screenshots.md`** (#408): this PR only links them
  from `docs/README.md`; no conflict expected.
- **`CLAUDE.md` / `AGENT-REFERENCE.md`**: neither PR touches them today. If
  either gains a hunk there before it is brought up to date, the hunk is re-applied to the
  file its section moved to, found through the section map (below).

The guard test must pass on main without #408 and #409: it checks that every
relative link resolves and that the README headings follow the template, but
does not require an `EVIDENCE.md` to exist.

**Section map, for any branch that conflicts later.** `docs/architecture/README.md`
lists each former `CLAUDE.md` heading beside the file that now holds it, and
`docs/AGENT-REFERENCE.md` lists each former `§` beside its file. A branch
that edited a moved section re-applies its hunk to the listed file. The PR
description lists the open branches that touch `CLAUDE.md` or
`AGENT-REFERENCE.md` at the time it is opened.

## Left to the builder

- Exact grouping of sections into architecture files (one home each).
- Wording of the one-line summaries and "Read this when…" lines.
- The order of work within the PR, and the commit split.

## Calls made in writing this up (the owner may overrule)

- Reference sections §12-§15 get files of their own like §1-§11.
- Project Overview and Common Commands move whole to
  `docs/architecture/overview.md`; `AGENTS.md` condenses them.
- `AGENTS.md` links the reference through `AGENT-REFERENCE.md`'s index, not
  file by file; the guard test checks it that way.
- `AGENTS.md` has a 24 KB cap beside its 300-line one, and its prose is
  wrapped (today's `CLAUDE.md` has 3,000-character lines).
- Whether each package needs a one-line `CLAUDE.md` importing its
  `AGENTS.md` is settled by checking Claude Code's current behavior; add it
  only if Claude Code does not read `AGENTS.md` itself.

## Owner's answers (2026-12-13)

1. #408 and #409 wait for this PR; then main is merged into each branch, no
   force-push.
2. The `@.claude/wiz-claude.md` line is removed.
