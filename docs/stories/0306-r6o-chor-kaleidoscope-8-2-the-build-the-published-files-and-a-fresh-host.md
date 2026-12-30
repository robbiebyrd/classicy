---
id: 0306-r6o
title: 'Kaleidoscope 8.2: The build, the published files and a fresh host'
purpose: The package's build fails when `dist/` or the tarball is wrong, and a new host can install and build a converted package.
type: chor
status: complete
priority: "3"
effort: M
created: "2026-12-29T04:00:03.229Z"
updated: "2026-12-30T00:56:13.593Z"
started: "2026-12-29T20:57:24.401Z"
completed: "2026-12-30T00:55:58.454Z"
tags:
  - kaleidoscope
  - release
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 40
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/scripts/verifyDist.ts
      - packages/kaleidoscope-converter/scripts/checkHost.ts
      - packages/kaleidoscope-converter/README.md
      - package.json
      - packages/kaleidoscope-converter/src/version.test.ts
  stories:
    - ["0304-fey", "depends"]
  plans:
    - ["0026-dxy", "included", ["8.2"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 8.2: The build, the published files and a fresh host

## Problem Statement

The package is not yet part of the root's build, and nothing checks what it publishes. `verifyDist.ts` checks `dist/` and the tarball. `check:host` packs the core and Platinum, converts the fixture, installs the three into a new Vite and React app, and builds it.

This story is section 8.2 of implementation plan `0026-dxy` ("The build, the published files and a fresh host"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A broken tarball would be found after it is published.

## Steps

### 1: Write `verifyDist.ts`

The full text is Step 1 of plan `0026-dxy`, section 8.2.

### 2: Build

Expected: the build ends with no message from `verifyDist.ts`. The full text is Step 2 of plan `0026-dxy`, section 8.2. Command: `pnpm build:source && pnpm --filter @classicy/kaleidoscope-converter build`

### 3: Add the package to the root's build

In the root `package.json`, add `&& pnpm --filter @classicy/kaleidoscope-converter build` to `build:source`, after the Windows 98 package's build and before `pnpm verify:host-types`. The full text is Step 3 of plan `0026-dxy`, section 8.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/version.test.ts`

### 4: Run the built command under the oldest Node versions it claims

Expected: the same report under both as under Node 24. The full text is Step 4 of plan `0026-dxy`, section 8.2. Command: `mise exec node@20.19.0 -- node packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc --report > /dev/null && mise exec node@22.12.0 -- node packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc --report > /dev/null && echo both ran`

### 5: Write and run `checkHost.ts`

The host's entry imports the converted package's `index.js` and renders `<Classicy>`; its `vite.config` has the one setting every Classicy host needs (the Classicy packages left out of dependency pre-bundling) and nothing for the converted package. The full text is Step 5 of plan `0026-dxy`, section 8.2. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkHost.ts`

### 6: Commit

Message: `build(kaleidoscope): check the built tool, its tarball and a fresh host`. The full text is Step 6 of plan `0026-dxy`, section 8.2. Command: `git add packages/kaleidoscope-converter/scripts/verifyDist.ts packages/kaleidoscope-converter/scripts/checkHost.ts packages/kaleidoscope-converter/src/version.test.ts packages/kaleidoscope-converter/README.md package.json`

## Acceptance Criteria

- [x] VERIFY: pnpm build:source
- [x] The package's build fails when `dist/` or the tarball is wrong, and a new host can install and build a converted package.
- [x] The work is committed with the message section 8.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/scripts/verifyDist.ts` - New: Checks `dist/` and the tarball after a build
- `packages/kaleidoscope-converter/scripts/checkHost.ts` - New: Builds a new host from packed packages
- `packages/kaleidoscope-converter/README.md` - New: How to convert a scheme and use the package, and what the report means
- `package.json` - Changed: The package in the root's `build:source`
- `packages/kaleidoscope-converter/src/version.test.ts` - Tests

## Work Log

### 2026-12-30T00:56:13.593Z - Built verifyDist.ts (end of the converter's build), checkHost.ts (check:host), a one-line README, and the converter's build in the root's build:source; commit bd90beaa67961385f969809c27af81c52fbae132. build:source rc 0; check:host rc 0 (vite 7.3.8, host holds "kaleidoscope-scheme"), its temporary directory gone after a pass and after a failure. Same report and same written package under Node 20.19.0, 22.12.0 and 24.19.0, so engines.node stays. Tarball: 175,639 bytes, 86 files. verifyDist gave its reason in each of seven hand-made breaks. Deviations: ClassicyPackageExports.test.ts updated because it pins build:source; the host is in the system's temporary directory, not .work/, so that the repository's node_modules cannot hide a missing dependency; the converted package is written into the host's own directory; the host seeds the converted id, and --keep keeps it; old Nodes installed from outside the worktree. Found: a converted package installed by npm from outside the host's directory fails vite build (cannot resolve @classicy/appearance-platinum) unless --install-links is used; left for 8.4.
