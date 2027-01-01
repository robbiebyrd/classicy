---
id: 0278-amq
title: 'Kaleidoscope 2.4: The read stage'
purpose: 'The read stage turns a scheme file''s bytes into a `SchemeSource`: the scheme''s manifest, its art, and the object Scriptoscope''s compositors take.'
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:22.527Z"
updated: "2026-12-29T16:59:48.317Z"
started: "2026-12-29T16:33:33.654Z"
completed: "2026-12-29T16:48:37.005Z"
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

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts
- [x] The read stage turns a scheme file's bytes into a `SchemeSource`: the scheme's manifest, its art, and the object Scriptoscope's compositors take.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.4 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/read.ts` - New: Stage 1: bytes to a `SchemeSource`
- `packages/kaleidoscope-converter/src/testing/macBinary.ts` - New: Builds a MacBinary file for the tests
- `packages/kaleidoscope-converter/src/read.test.ts` - Tests

## Work Log

### 2026-12-29T16:48:34.704Z - Built the read stage (src/read.ts, src/testing/macBinary.ts, 24 tests seen to fail first) in f4da63f2e3. Fixture: 8 window types, 207 chrome elements all found by resource id, 278 assets, the same raw and inside a MacBinary file. Deviations: a resource fork with neither window types nor chrome elements is refused as not-a-scheme, because Scriptoscope's loaders accept any valid fork; missing windowTypes/chromeElements are set to {} on loaded.manifest; loaded is typed LoadedScheme (LoadedTheme plus assets); an entry name that two schemes end in gives several-schemes; extra tests for these and for the pixel cap. No real .sit file was read.

### 2026-12-29T16:54:01.159Z - Correction to step 4's order, commit 29dbe9788 on feat/kaleidoscope-converter-read (merged with the converter tracks). The pixel cap was checked after Scriptoscope had decoded every picture, and resources that share one picture's data are each decoded: a crafted file of 1.5 MB took more than 3 GB. readScheme now passes the fork through plainFork (src/fork.ts), which refuses more than 32 MiB of resources, each counted, or more than 16,384 of them, and rebuilds the fork in its plain form, so that Scriptoscope cannot take a marked fork for a container and read another one. The same file is refused in 21 ms; the worst file still allowed that was tried peaks at 862 MiB. SchemeReadError moved to src/schemeReadError.ts and read.ts still exports it. Two of the review's three minor tests added; the third (windows without chrome elements) cannot be built with a working scheme, because Scriptoscope lists each window's picture as an element. 61 tests of the package pass.

### 2026-12-29T16:59:48.317Z - Second correction, commit after 29dbe9788: counting bytes was not enough, because Scriptoscope's ppat decoder allocates by the width and height a pattern claims whatever its rows hold (a 64 KB file took more than 3 GB). plainFork now also counts the pixels each cicn and ppat claims, read as Scriptoscope's own reader does, and refuses a picture over MAX_IMAGE_PIXELS or pictures over 32 Mi pixels together. The worst file still allowed that was tried peaks at 399 MiB. 66 tests of the package pass.
