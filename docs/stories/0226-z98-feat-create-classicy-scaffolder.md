---
id: 0226-z98
title: 'create-classicy: npm create classicy for new Classicy apps'
purpose: 'Owner request (2026-12-02): a tool a user runs with npx that starts a new repository with a basic Classicy application, as create-vite does, released with the other packages.'
type: feat
status: complete
priority: "2"
effort: M
created: "2026-12-02T16:17:36.000Z"
updated: "2026-12-02T23:00:00.000Z"
started: "2026-12-02T16:17:36.000Z"
completed: "2026-12-02T17:25:06.000Z"
tags: []
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    local: ~/classicy
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
---

# create-classicy: npm create classicy for new Classicy apps

## Problem Statement

Starting a Classicy app meant assembling a Vite + React + TypeScript project
by hand and learning its requirements from the docs: the packages must stay
out of Vite's dependency pre-bundling, an Appearance Package must be imported
at the entry, and a look other than Platinum needs a `defaultState` seed.

**Impact:** A new user's first app failed in ways the docs explain but
nothing checks (fonts, art and sounds returning the SPA fallback, or the
"No Appearance Package is loaded" screen).

## Steps

### 1: The CLI

`packages/create-classicy`, a dependency-free Node ESM CLI (`index.js`,
exporting `scaffold()` and its helpers for tests): `[directory]`,
`-t/--template`, `-a/--appearance` (`platinum`, `system7`, `windows98`,
comma separated, or `all`), `--overwrite` (keeps `.git`), `-y/--yes`. It
names the package after the directory, writes `^` its own version for every
`@classicy/*` dependency, imports and excludes from `optimizeDeps` each
chosen package, and seeds `defaultState`'s `packageId` when the first is not
Platinum. It refuses a non-empty target reached through a symlink, and copies
with a filter judged on the path relative to the template, so a template
under a `node_modules` folder (as npx runs it) still copies.

### 2: The template

`templates/react-ts`: `<Classicy>` in `src/main.tsx`, one starter app
(`src/HelloApp/`: a window, a File menu that quits it, a `registerApp`
manifest and an icon), `vite.config.ts` with the exclusions and a raised
chunk-size warning, Node `^20.19.0 || >=22.12.0`. The package's `prepack`
copies `templates/` in; in a checkout (where `scripts/` exists) it reads
`../../templates`.

### 3: Lockstep release

`push.yml` syncs its version and checks its trusted publisher with the
others, and publishes it last, once the four libraries are listed on npm, so
an app scaffolded the moment it appears installs. `pnpm sync:versions`
covers it (`CLASSICY_LOCKSTEP_PACKAGE_DIRS`), and
`bin/npm-bootstrap-trusted-publishing.sh` bootstrapped it, naming 3.9.0.

## Acceptance Criteria

- [x] `npx create-classicy@3.9.0 my-app` scaffolds an app that installs, builds and runs, with each look; its unit tests (23) run as a fifth vitest project in CI, and `pnpm --filter create-classicy check:template` scaffolds, installs from npm and builds each template.
- [x] 3.9.0 published all five packages, `create-classicy` among them.

## Files

- `packages/create-classicy/` - new
- `templates/react-ts/` - new
- `.github/workflows/push.yml` - sync, trusted-publisher check, publish step
- `bin/syncPackageVersions.ts`, `bin/npm-bootstrap-trusted-publishing.sh` - lockstep
- `docs/RELEASE-NOTES-3.9.md`, `README.md`, `CLAUDE.md` - docs

## Work Log

- 2026-12-02: PR #349 merged; the release did not start on the merge push and was dispatched by hand (`version-type=minor`); 3.9.0 published and `npx create-classicy@3.9.0` verified.
