---
id: 0303-x6s
title: 'Kaleidoscope 7.2: Icons'
purpose: 'Every icon a scheme holds is registered: on a declaration of the icon tree, as system art, or under the package''s own key.'
type: feat
status: pending
priority: "3"
effort: L
created: "2026-12-29T03:59:58.664Z"
updated: "2026-12-29T03:59:58.664Z"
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
  "7":
    status: pending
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

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts
- [ ] Every icon a scheme holds is registered: on a declaration of the icon tree, as system art, or under the package's own key.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 7.2 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/icons.ts` - New: The icon table and the converted icons
- `packages/kaleidoscope-converter/scripts/convertTestIcons.ts` - New: Converts a source with synthetic icons for the registration test
- `packages/kaleidoscope-converter/src/convert.ts` - Changed: Stages 2 to 6 on one source: `convertSource`, `convertKaleidoscopeScheme`
- `packages/kaleidoscope-converter/src/testing/sources.ts` - Changed: Copies of a source with parts removed, changed or added
- `packages/kaleidoscope-converter/test/registration/registers.test.ts` - Changed: The converted package registers and passes the schemas
- `packages/kaleidoscope-converter/src/parts/icons.test.ts` - Tests
- `packages/kaleidoscope-converter/src/convert.test.ts` - Tests

## Work Log
