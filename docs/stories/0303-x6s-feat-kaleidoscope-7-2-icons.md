---
id: 0303-x6s
title: 'Kaleidoscope 7.2: Icons'
purpose: 'Every icon a scheme holds is registered: on a declaration of the icon tree, as system art, or under the package''s own key.'
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:58.664Z"
updated: "2026-12-29T20:49:27.427Z"
started: "2026-12-29T20:05:51.204Z"
completed: "2026-12-29T20:49:25.713Z"
tags:
  - kaleidoscope
  - icons
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 37
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/icons.ts
      - packages/kaleidoscope-converter/scripts/convertTestIcons.ts
      - packages/kaleidoscope-converter/src/convert.ts
      - packages/kaleidoscope-converter/src/testing/sources.ts
      - packages/kaleidoscope-converter/test/registration/registers.test.ts
      - packages/kaleidoscope-converter/src/parts/icons.test.ts
      - packages/kaleidoscope-converter/src/convert.test.ts
  stories:
    - ["0302-4ya", "depends"]
    - ["0271-l9e", "depends"]
    - ["0274-487", "depends"]
  plans:
    - ["0026-dxy", "included", ["7.2"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 7.2: Icons

## Problem Statement

The owner ruled on 2026-12-28 that every icon a scheme holds is exported and registered. `ICON_TABLE` gives Mac OS's icon ids their paths in the core's tree. The Trash, the open folder, the Apple menu and the five badges are system art: the alias badge is cut to its opaque box and the badge element sized to it, and the four other badges are registered and not drawn. An id with no row goes under `kaleidoscope.icons.<n or p><digits>`.

This story is section 7.2 of implementation plan `0026-dxy` ("Icons"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's icons beside the scheme's windows.

## Steps

### 1: Write the failing tests

With `withIcons` and 32 by 32 and 16 by 16 images drawn in the test. The full text is Step 1 of plan `0026-dxy`, section 7.2.

### 2: Run them and see them fail

Expected: FAIL, `convertIcons` is not exported. The full text is Step 2 of plan `0026-dxy`, section 7.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts`

### 3: Write the table

`ICON_TABLE` has three kinds of row. The full text is Step 3 of plan `0026-dxy`, section 7.2.

### 4: Write `convertIcons`

Group the index by id. The full text is Step 4 of plan `0026-dxy`, section 7.2.

### 5: Extend the registration test

The Reference scheme has no system icon, so the jsdom test registers a second package: the setup converts a source built with `withIcons` (ids -3999 and -3993 in both sizes, -3994 and -12345 as `icl8`) through `scripts/convertTestIcons.ts`, a ten-line script that calls `convertSource` and `writePackage` into `.work/registration-icons`. The full text is Step 5 of plan `0026-dxy`, section 7.2.

### 6: Run them and see them pass

Expected: PASS, in both projects. The full text is Step 6 of plan `0026-dxy`, section 7.2. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts src/convert.test.ts && pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration`

### 7: Commit

Message: `feat(kaleidoscope): every icon a scheme holds, registered`. The full text is Step 7 of plan `0026-dxy`, section 7.2. Command: `git add packages/kaleidoscope-converter/src/parts/icons.ts packages/kaleidoscope-converter/src/parts/icons.test.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/src/testing packages/kaleidoscope-converter/test/registration packages/kaleidoscope-converter/scripts/convertTestIcons.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts
- [x] Every icon a scheme holds is registered: on a declaration of the icon tree, as system art, or under the package's own key.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 7.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/icons.ts` - New: The icon table and the converted icons
- `packages/kaleidoscope-converter/scripts/convertTestIcons.ts` - New: Converts a source with synthetic icons for the registration test
- `packages/kaleidoscope-converter/src/convert.ts` - Changed: Stages 2 to 6 on one source: `convertSource`, `convertKaleidoscopeScheme`
- `packages/kaleidoscope-converter/src/testing/sources.ts` - Changed: Copies of a source with parts removed, changed or added
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - Changed: The converted package registers and passes the schemas
- `packages/kaleidoscope-converter/src/parts/icons.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log

### 2026-12-29T20:49:27.427Z - Built ICON_TABLE (50 + 9 + 55 rows, AppleTalk zone -20727), convertIcons, ownIconKey and the alias badge rule in src/parts/icons.ts, wired into convertSource; commit 8c5914e190. Measured in the check host (Chromium): the desktop icon's picture is 1.5 px from the left and 1 px from the bottom of its 33 by 33 box, so the rule's left adds 1.5 and bottom adds 1 --window-border-size; a badge from (0, 23, 9 by 9) then covers exactly its 81 pixels, one from (3, 20, 9 by 7) its 63. Deviations: that offset in Step 1's expected rule; src/read.ts also changed (LoadedScheme declares iconIndex); withIcons replaces the source's icons; the undrawn badge test leaves out the core's --classicy-art-locked-badge property. system.folders.private is declared, so the registration test uses it. Tests: 25 icons, 14 registration, 510 in the package's Node project; tsc rc 0. Firefox and the pixel check not run.
