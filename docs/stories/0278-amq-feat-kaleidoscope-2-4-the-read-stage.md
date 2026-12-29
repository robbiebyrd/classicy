---
id: 0278-amq
title: 'Kaleidoscope 2.4: The read stage'
purpose: 'The read stage turns a scheme file''s bytes into a `SchemeSource`: the scheme''s manifest, its art, and the object Scriptoscope''s compositors take.'
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T03:59:22.527Z"
updated: "2026-12-29T03:59:22.527Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 12
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/read.ts
      - packages/kaleidoscope-converter/src/testing/macBinary.ts
      - packages/kaleidoscope-converter/src/read.test.ts
  stories:
    - ["0276-f99", "depends"]
    - ["0277-lm1", "depends"]
  plans:
    - ["0026-dxy", "included", ["2.4"]]
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
  "6":
    status: pending
---

# Kaleidoscope 2.4: The read stage

## Problem Statement

Nothing reads a scheme file. The read stage decodes the archive, chooses the scheme entry, refuses a file that is no scheme, holds several or is too large, and offers each chrome element by Kaleidoscope's resource id, which is the same in every scheme while labels are not.

This story is section 2.4 of implementation plan `0026-dxy` ("The read stage"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** No later stage would have a source to sample, and bad input would fail with an error nobody can act on.

## Steps

### 1: Write the MacBinary builder for the tests

A MacBinary II file with an empty data fork: a 128-byte header (byte 1 the name's length, the name from byte 2, the type at 65, the creator at 69, the resource fork's length as a big-endian 32-bit number at 87, 129 at bytes 122 and 123, and at 124 the big-endian CRC-16 of bytes 0 to 123 with the polynomial 0x1021 and a start value of 0), then the fork, padded with zeros to a multiple of 128. The full text is Step 1 of plan `0026-dxy`, section 2.4.

### 2: Write the failing tests

With the fixture's bytes. The full text is Step 2 of plan `0026-dxy`, section 2.4.

### 3: Run them and see them fail

Expected: FAIL, `readScheme` is not exported. The full text is Step 3 of plan `0026-dxy`, section 2.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts`

### 4: Implement the read stage

Order: the size cap; `decodeArchive` (a rejection becomes `not-a-scheme`, its message kept as the cause); `chooseSchemeEntry`, which takes the resource forks whose type is `Colr` (0x436F6C72) or, when there is none, every resource fork whose name's last segment is not `Icon\r`; then both loaders on the fork, any throw from either becoming `not-a-scheme`. The full text is Step 4 of plan `0026-dxy`, section 2.4.

### 5: Run them and see them pass

Expected: PASS. The full text is Step 5 of plan `0026-dxy`, section 2.4. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts`

### 6: Commit

Message: `feat(kaleidoscope): read a scheme from a resource fork or an archive`. The full text is Step 6 of plan `0026-dxy`, section 2.4. Command: `git add packages/kaleidoscope-converter/src/read.ts packages/kaleidoscope-converter/src/read.test.ts packages/kaleidoscope-converter/src/testing`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts
- [ ] The read stage turns a scheme file's bytes into a `SchemeSource`: the scheme's manifest, its art, and the object Scriptoscope's compositors take.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/read.ts` - New: Stage 1: bytes to a `SchemeSource`
- `packages/kaleidoscope-converter/src/testing/macBinary.ts` - New: Builds a MacBinary file for the tests
- `packages/kaleidoscope-converter/src/read.test.ts` - Tests

## Work Log
