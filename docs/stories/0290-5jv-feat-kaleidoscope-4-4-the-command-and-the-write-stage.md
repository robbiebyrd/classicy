---
id: 0290-5jv
title: 'Kaleidoscope 4.4: The command and the write stage'
purpose: The `classicy-kaleidoscope-converter` command converts a scheme file and writes the package to a folder.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:38.284Z"
updated: "2026-12-29T18:41:38.814Z"
started: "2026-12-29T18:14:28.259Z"
completed: "2026-12-29T18:41:37.114Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 24
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/cli.ts
      - packages/kaleidoscope-converter/src/write.ts
      - packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js
      - packages/kaleidoscope-converter/scripts/convert.ts
      - packages/kaleidoscope-converter/src/cli.test.ts
      - packages/kaleidoscope-converter/src/write.test.ts
  stories:
    - ["0289-2sh", "depends"]
  plans:
    - ["0026-dxy", "included", ["4.4"]]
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
  "7":
    status: complete
  "8":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 4.4: The command and the write stage

## Problem Statement

A person needs a command. `main` reads the arguments, prints the report and gives the exit code (0, 1 for input the tool refuses, 2 for `--strict` with an approximate part). `writePackage` writes the files so that a failed run leaves the target untouched.

This story is section 4.4 of implementation plan `0026-dxy` ("The command and the write stage"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The converter could be used only from code.

## Steps

### 1: Write the failing write-stage tests

In a fresh temporary directory per test. The full text is Step 1 of plan `0026-dxy`, section 4.4.

### 2: Write the failing command tests

Through `main`, with `io` that collects both streams and a temporary `cwd` holding a copy of the fixture as `Reference.rsrc`. The full text is Step 2 of plan `0026-dxy`, section 4.4.

### 3: Run them and see them fail

Expected: FAIL, the modules do not exist. The full text is Step 3 of plan `0026-dxy`, section 4.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/write.test.ts src/cli.test.ts`

### 4: Implement `writePackage`

The target must not exist, or, under `force`, must be a directory whose `report.json` passes `isConverterReport`. The full text is Step 4 of plan `0026-dxy`, section 4.4.

### 5: Implement `main` and the two entry files

Parse with `parseArgs` from `node:util` (`allowPositionals`, `strict`): the strings `out`, `id`, `name`, `entry`; the booleans `strict`, `force`, `report`, `help`, `version`. The full text is Step 5 of plan `0026-dxy`, section 4.4.

### 6: Run them and see them pass

Expected: PASS, both files. The full text is Step 6 of plan `0026-dxy`, section 4.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/write.test.ts src/cli.test.ts`

### 7: Run the command from source on the fixture

Expected: the summary, with `window.document` exact, and a directory of eight or more files under `.work/try`. The full text is Step 7 of plan `0026-dxy`, section 4.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/convert.ts test/fixtures/scriptoscope-reference/scheme.rsrc --name "Scriptoscope Reference" --out .work/try --force`

### 8: Commit

Message: `feat(kaleidoscope): the classicy-kaleidoscope-converter command`. The full text is Step 8 of plan `0026-dxy`, section 4.4. Command: `git add packages/kaleidoscope-converter/src/cli.ts packages/kaleidoscope-converter/src/cli.test.ts packages/kaleidoscope-converter/src/write.ts packages/kaleidoscope-converter/src/write.test.ts packages/kaleidoscope-converter/bin packages/kaleidoscope-converter/scripts/convert.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/write.test.ts src/cli.test.ts
- [x] The `classicy-kaleidoscope-converter` command converts a scheme file and writes the package to a folder.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 4.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/cli.ts` - New: The command's options, output and exit codes
- `packages/kaleidoscope-converter/src/write.ts` - New: Stage 7: the files to a directory, renamed into place when whole
- `packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js` - New: The command: calls `main` from `dist/cli.js`
- `packages/kaleidoscope-converter/scripts/convert.ts` - New: The command run from source
- `packages/kaleidoscope-converter/src/cli.test.ts` - Tests
- `packages/kaleidoscope-converter/src/write.test.ts` - Tests

## Work Log

### 2026-12-29T18:41:38.814Z - 4.4 built in bf783e9a71: src/write.ts, src/cli.ts, the bin file and scripts/convert.ts, with 38 tests, seen to fail first for the missing modules. On the fixture: exit code 0, 6 parts exact (window.document 0 pixels), 3 not converted, 174 files; --force replaces it and leaves nothing beside it. Deviations: the package directory gets normal permissions instead of mkdtemp's private ones; missing parent directories are created; an old package that cannot be removed is reported with its place while the new one stays; a symbolic link is refused under --force; --strict with --report prints JSON; control characters are escaped; entry files are three statements, not three lines; exact parts are read from report.json, since the summary does not name them. The bin file was run against a scratch build only (Node 24).
