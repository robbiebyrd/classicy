---
id: 0275-pp9
title: 'Kaleidoscope 2.1: The workspace package'
purpose: The workspace has the package `@classicy/kaleidoscope-converter`, at the shared version, with its manifest, its configs and its test projects.
type: chor
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:17.921Z"
updated: "2026-12-29T16:29:31.631Z"
started: "2026-12-29T15:55:12.988Z"
completed: "2026-12-29T16:29:31.631Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 9
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/package.json
      - packages/kaleidoscope-converter/tsconfig.build.json
      - packages/kaleidoscope-converter/vitest.config.ts
      - packages/kaleidoscope-converter/vitest.registration.config.ts
      - packages/kaleidoscope-converter/LICENSE
      - packages/kaleidoscope-converter/src/version.ts
      - pnpm-workspace.yaml
      - pnpm-lock.yaml
      - vitest.config.ts
      - biome.json
      - .gitignore
      - packages/kaleidoscope-converter/src/version.test.ts
  plans:
    - ["0026-dxy", "included", ["2.1"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 2.1: The workspace package

## Problem Statement

The converter is a sixth package of the workspace, and it does not exist yet. It needs its manifest (the `classicy-kaleidoscope-converter` command, its exports and its published files), its TypeScript and vitest configs, and its place in the workspace.

This story is section 2.1 of implementation plan `0026-dxy` ("The workspace package"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** No later section would have a package to add code to.

## Steps

### 1: Write the failing test

`src/version.test.ts`: `it("is the package's and the root's version")`: `TOOL_VERSION` equals the `version` of the package's `package.json` and of the root's. The full text is Step 1 of plan `0026-dxy`, section 2.1.

### 2: Write the manifest and the configs

Copy `author`, `repository.url`, `license` and `publishConfig` from `packages/create-classicy/package.json`, with `repository.directory` `packages/kaleidoscope-converter`; copy its `LICENSE`. The full text is Step 2 of plan `0026-dxy`, section 2.1.

### 3: Wire the workspace

Add `'packages/kaleidoscope-converter'` to `pnpm-workspace.yaml`. The full text is Step 3 of plan `0026-dxy`, section 2.1. Command: `pnpm install`

### 4: Run the test and see it pass

Expected: PASS, three tests. The full text is Step 4 of plan `0026-dxy`, section 2.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/version.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): the converter's workspace package`. The full text is Step 5 of plan `0026-dxy`, section 2.1. Command: `git add packages/kaleidoscope-converter/ pnpm-workspace.yaml pnpm-lock.yaml vitest.config.ts biome.json .gitignore`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/version.test.ts
- [x] The workspace has the package `@classicy/kaleidoscope-converter`, at the shared version, with its manifest, its configs and its test projects.
- [x] The work is committed with the message section 2.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/package.json` - New: Name, command, exports, published files, engines and the two dependencies
- `packages/kaleidoscope-converter/tsconfig.build.json` - New: The build of `src/` to `dist/`
- `packages/kaleidoscope-converter/vitest.config.ts` - New: The Node project, with the setup that compiles `inherited.css`
- `packages/kaleidoscope-converter/vitest.registration.config.ts` - New: The jsdom project, for `test/registration/` only
- `packages/kaleidoscope-converter/LICENSE` - New: The Unlicense
- `packages/kaleidoscope-converter/src/version.ts` - New: `TOOL_VERSION` and `SCRIPTOSCOPE_VERSION`
- `pnpm-workspace.yaml` - Changed: Lists the package
- `pnpm-lock.yaml` - Changed: The package's two dependencies
- `vitest.config.ts` - Changed: The package's two projects in `pnpm test`
- `biome.json` - Changed: Leaves the vendored decoder and generated files out
- `.gitignore` - Changed: The compiled `inherited.css` and the package's `.work/`
- `packages/kaleidoscope-converter/src/version.test.ts` - Tests

## Work Log

### 2026-12-29T16:29:29.578Z - Built the workspace package @classicy/kaleidoscope-converter 4.7.7 (manifest, LICENSE, build tsconfig, Node and jsdom vitest projects, TOOL_VERSION and SCRIPTOSCOPE_VERSION 0.11.0) and its workspace wiring, commit 903ffb0ef1e92d83d03388a74d12e66ba76a4872; 3 of 3 tests pass. Deviations: pnpm install also dropped all `libc:` fields from the lockfile, so only the package's 22 lines were kept (a frozen install accepts it); installs ran with HUSKY=0. A temporary smoke test, not committed, showed the jsdom project loads the core and Platinum from source (25.58 s).
