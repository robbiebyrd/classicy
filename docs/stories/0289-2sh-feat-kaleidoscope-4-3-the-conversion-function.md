---
id: 0289-2sh
title: 'Kaleidoscope 4.3: The conversion function'
purpose: '`convertKaleidoscopeScheme` converts a scheme file''s bytes into a package''s files and a report, windows first.'
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:37.006Z"
updated: "2026-12-29T18:35:08.103Z"
started: "2026-12-29T17:43:07.468Z"
completed: "2026-12-29T18:35:06.358Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 23
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/convert.ts
      - packages/kaleidoscope-converter/src/naming.ts
      - packages/kaleidoscope-converter/src/parts/windows.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/src/index.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
      - packages/kaleidoscope-converter/src/naming.test.ts
      - packages/kaleidoscope-converter/src/convert.guard.test.ts
  stories:
    - ["0288-t47", "depends"]
    - ["0278-amq", "depends"]
  plans:
    - ["0026-dxy", "included", ["4.3"]]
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

# Kaleidoscope 4.3: The conversion function

## Problem Statement

The stages exist, but nothing runs them in order. The conversion function reads the source, names the package (a slug from the scheme's name, an id that is valid and not reserved), runs every part converter so that one part's failure does not end the conversion, and applies `strict`.

This story is section 4.3 of implementation plan `0026-dxy` ("The conversion function"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** Neither the command nor a test could convert a scheme.

## Steps

### 1: Write the failing tests

`naming.test.ts`: `it("makes a slug of ASCII letters and digits")`: with a SHA-256 that starts `1a2b3c4d`: `slugOf("Crayon OS!", sha)` is `crayon-os`, `slugOf("1138", sha)` is `1138`, `slugOf("  Thème Ünïcode  ", sha)` is `theme-unicode`. The full text is Step 1 of plan `0026-dxy`, section 4.3.

### 2: Run them and see them fail

Expected: FAIL, the modules do not exist. The full text is Step 2 of plan `0026-dxy`, section 4.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts`

### 3: Implement the naming rules

`slugOf`: `name.normalize("NFKD")`, combining marks (`\p{M}`) removed, lowercased, every run of characters outside `a-z0-9` turned into one hyphen, hyphens trimmed from both ends; an empty result is the first eight characters of the SHA-256. The full text is Step 3 of plan `0026-dxy`, section 4.3.

### 4: Implement `convertWindows` and the conversion

`convertWindows` walks `WINDOW_ROWS`, each row inside `guarded([row.part], ...)`. The full text is Step 4 of plan `0026-dxy`, section 4.3.

### 5: Run them and see them pass

Expected: PASS. The full text is Step 5 of plan `0026-dxy`, section 4.3. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts`

### 6: Commit

Message: `feat(kaleidoscope): convert a scheme's windows into a package`. The full text is Step 6 of plan `0026-dxy`, section 4.3. Command: `git add packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/src/convert.guard.test.ts packages/kaleidoscope-converter/src/naming.ts packages/kaleidoscope-converter/src/naming.test.ts packages/kaleidoscope-converter/src/parts packages/kaleidoscope-converter/src/index.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts
- [x] `convertKaleidoscopeScheme` converts a scheme file's bytes into a package's files and a report, windows first.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 4.3 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/convert.ts` - New: Stages 2 to 6 on one source: `convertSource`, `convertKaleidoscopeScheme`
- `packages/kaleidoscope-converter/src/naming.ts` - New: The slug and the id's rules
- `packages/kaleidoscope-converter/src/parts/windows.ts` - New: The window rows converted
- `packages/kaleidoscope-converter/src/parts/index.ts` - New: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/src/index.ts` - New: The package's public exports
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests
- `packages/kaleidoscope-converter/src/naming.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.guard.test.ts` - Tests

## Work Log

### 2026-12-29T18:35:08.102Z - Built the conversion function (`convertSource`, `convertKaleidoscopeScheme`), the naming rules, `convertWindows`, `PARTS` and the public exports, commit 19fb7fc32d. Reference scheme: 1.5 s, 174 files, six windows exact with 0 pixels different, three not converted (no art). 19 tests pass; tsc clean. Deviations: `ConversionError` is defined in `naming.ts` and exported from `convert.ts` (avoids an import cycle); the test of the core's id and name limits is in `naming.test.ts`; a name is trimmed before it is counted; a window type with no art in any state is `not-converted`; a built-in frame has no model; `convert.test.ts` was seen to fail only for the missing module, then checked with 12 deliberate mistakes. Seen in the example app and not fixed (`frameCss.ts`, 3.6): a hole about 20px wide in the title bar at the title's proxy icon, and the contents of a window with a header cover the bottom side. After review: 4.3 review fixes, commit 02f9364f9d (convert.test.ts only, no shipped code changed): the document window's active, inactive and collapsed models are compared with Scriptoscope's drawing at 405x300 (0 pixels differ outside the content and the title; the title gap is 60 wide and clear), the converted windows' models are an exact list, and the trimmed name, the npm name, the art files and the `entry` option are tested. Each of the eight mistakes named by the review now fails at least one test. Validation: 3 files, 25 tests passed; tsc rc 0.
