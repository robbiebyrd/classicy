---
id: 0307-kbi
title: 'Kaleidoscope 8.3: Release wiring'
purpose: The converter is released with the other packages, at the shared version.
type: chor
status: in_progress
priority: "3"
effort: S
created: "2026-12-29T04:00:05.358Z"
updated: "2026-12-29T22:47:44.618Z"
started: "2026-12-29T21:23:49.409Z"
tags:
  - kaleidoscope
  - release
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 41
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - .github/workflows/push.yml
      - bin/syncPackageVersions.ts
      - bin/npm-bootstrap-trusted-publishing.sh
      - bin/syncPackageVersions.test.ts
      - bin/classicyReleaseWorkflow.test.ts
      - bin/npmBootstrapTrustedPublishing.test.ts
  stories:
    - ["0306-r6o", "depends"]
  plans:
    - ["0026-dxy", "included", ["8.3"]]
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 8.3: Release wiring

## Problem Statement

Every package of the workspace is released at one version by one workflow run. The release wiring does not know the new package yet.

This story is section 8.3 of implementation plan `0026-dxy` ("Release wiring"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The package would stay at an old version, or not be published. Before the merge the owner sets up npm trusted publishing for it.

## Steps

### 1: Extend the three tests first

In each file, beside the assertion that names `create-classicy`, add the same assertion for the new package. The full text is Step 1 of plan `0026-dxy`, section 8.3. Command: `pnpm exec vitest run bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`

### 2: Make the three changes

Copy `create-classicy`'s lines in each file and change the name and the directory; change nothing else in the workflow. The full text is Step 2 of plan `0026-dxy`, section 8.3. Command: `pnpm sync:versions --check`

### 3: Run the tests and see them pass

Expected: PASS. The full text is Step 3 of plan `0026-dxy`, section 8.3. Command: `pnpm exec vitest run bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`

### 4: Commit

Message: `ci: release @classicy/kaleidoscope-converter with the other packages`. The full text is Step 4 of plan `0026-dxy`, section 8.3. Command: `git add .github/workflows/push.yml bin/syncPackageVersions.ts bin/npm-bootstrap-trusted-publishing.sh bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts
- [x] The converter is released with the other packages, at the shared version.
- [x] The work is committed with the message section 8.3 gives, and the commit holds only the files this story names.

## Files

- `.github/workflows/push.yml` - Changed: Sets and publishes the package at the shared version
- `bin/syncPackageVersions.ts` - Changed: The package among the lockstep packages
- `bin/npm-bootstrap-trusted-publishing.sh` - Changed: The package among those the owner bootstraps
- `bin/syncPackageVersions.test.ts` - Tests
- `bin/classicyReleaseWorkflow.test.ts` - Tests
- `bin/npmBootstrapTrustedPublishing.test.ts` - Tests

## Work Log
