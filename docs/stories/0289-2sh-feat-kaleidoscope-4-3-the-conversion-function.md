---
id: 0289-2sh
title: 'Kaleidoscope 4.3: The conversion function'
purpose: '`convertKaleidoscopeScheme` converts a scheme file''s bytes into a package''s files and a report, windows first.'
type: feat
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T03:59:37.006Z"
updated: "2026-12-29T17:43:07.468Z"
started: "2026-12-29T17:43:07.468Z"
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

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts
- [ ] `convertKaleidoscopeScheme` converts a scheme file's bytes into a package's files and a report, windows first.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 4.3 gives, and the commit holds only the files this story names.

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
