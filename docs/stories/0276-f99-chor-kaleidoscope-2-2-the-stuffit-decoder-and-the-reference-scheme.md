---
id: 0276-f99
title: 'Kaleidoscope 2.2: The StuffIt decoder and the Reference scheme'
purpose: The package holds Scriptoscope's StuffIt decoder and the Reference scheme, the fixture every test converts.
type: chor
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:19.281Z"
updated: "2026-12-29T16:40:55.598Z"
started: "2026-12-29T16:17:44.144Z"
completed: "2026-12-29T16:40:55.598Z"
tags:
  - kaleidoscope
  - tooling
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
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/index.mjs
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.ts
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.mts
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.mjs
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.wasm
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE.munbox
      - packages/kaleidoscope-converter/vendor/stuffit-wasm/SOURCE.md
      - packages/kaleidoscope-converter/THIRD_PARTY_NOTICES
      - packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc
      - packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/NOTICE.md
      - packages/kaleidoscope-converter/test/thirdParty.test.ts
  stories:
    - ["0275-pp9", "depends"]
  plans:
    - ["0026-dxy", "included", ["2.2"]]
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

# Kaleidoscope 2.2: The StuffIt decoder and the Reference scheme

## Problem Statement

A scheme arrives as a StuffIt, BinHex, MacBinary or Compact Pro file. The owner chose to bundle Scriptoscope's MIT-licensed decoder and to commit the MIT-licensed Reference scheme as the test fixture. Neither is in the repository, and each needs its notice.

This story is section 2.2 of implementation plan `0026-dxy` ("The StuffIt decoder and the Reference scheme"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The read stage could not open an archive, and no test would have a scheme to convert.

## Steps

### 1: Write the failing test

`test/thirdParty.test.ts`. The full text is Step 1 of plan `0026-dxy`, section 2.2.

### 2: Run it and see it fail

Expected: FAIL, no such file. The full text is Step 2 of plan `0026-dxy`, section 2.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/thirdParty.test.ts`

### 3: Fetch the eight files at the pinned commit

From `https://raw.githubusercontent.com/khawkins98/scriptoscope/7154905b7d2f9f0f87ed58ccec81a371139d591e/`. The full text is Step 3 of plan `0026-dxy`, section 2.2.

### 4: Write the notices

`SOURCE.md`: the repository, the commit, the directory (`tools/sit-wasm`, package `stuffit-wasm` 0.1.0), that the files are unchanged, and that `index.d.mts` is a second copy of `index.d.ts`. The full text is Step 4 of plan `0026-dxy`, section 2.2.

### 5: Run it and see it pass

Expected: PASS. The full text is Step 5 of plan `0026-dxy`, section 2.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/thirdParty.test.ts`

### 6: Commit

Message: `chore(kaleidoscope): vendor the StuffIt decoder and the Reference scheme fixture`. The full text is Step 6 of plan `0026-dxy`, section 2.2. Command: `git add packages/kaleidoscope-converter/vendor packages/kaleidoscope-converter/THIRD_PARTY_NOTICES packages/kaleidoscope-converter/test`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/thirdParty.test.ts
- [x] The package holds Scriptoscope's StuffIt decoder and the Reference scheme, the fixture every test converts.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.mjs` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.ts` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.mts` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.mjs` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.wasm` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE.munbox` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/vendor/stuffit-wasm/SOURCE.md` - New: Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note
- `packages/kaleidoscope-converter/THIRD_PARTY_NOTICES` - New: The decoder's and munbox's MIT notices
- `packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc` - New: The Reference scheme, 189,449 bytes, not published
- `packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/NOTICE.md` - New: The fixture's license, source and commit
- `packages/kaleidoscope-converter/test/thirdParty.test.ts` - Tests

## Work Log

### 2026-12-29T16:40:54.279Z - Vendored Scriptoscope's StuffIt decoder (stuffit-wasm 0.1.0, commit 7154905b7d2f9f0f87ed58ccec81a371139d591e) unchanged with both MIT licenses, SOURCE.md and THIRD_PARTY_NOTICES, and added the Reference scheme fixture (189,449 bytes) with NOTICE.md and test/thirdParty.test.ts (9 tests, seen to fail first, now passing); commit 1d4f590bf2. Deviation: .gitignore gained a negation for vendor/stuffit-wasm/dist, which its `dist` line ignored. Measured under Node 24.16.0: the raw fixture decodes to one entry (name "", type 0, forkType 0), a MacBinary wrap of it to one entry with forkType 1 and the same bytes; no .sit file was decoded. npm pack lists the vendor directory and the notices, and nothing under test/.
