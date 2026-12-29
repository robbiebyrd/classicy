---
id: 0279-a1x
title: 'Kaleidoscope 2.5: Platinum''s rules, compiled once under a placeholder'
purpose: Platinum's stylesheet is compiled once under a placeholder id, as the `inherited` layer of every converted package.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:24.831Z"
updated: "2026-12-29T16:50:47.449Z"
started: "2026-12-29T16:18:02.143Z"
completed: "2026-12-29T16:50:47.449Z"
tags:
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 13
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/inherited.scss
      - packages/kaleidoscope-converter/src/inherited.ts
      - packages/kaleidoscope-converter/scripts/buildInherited.ts
      - packages/kaleidoscope-converter/test/globalSetup.ts
      - packages/kaleidoscope-converter/vitest.config.ts
      - packages/kaleidoscope-converter/src/inherited.test.ts
  stories:
    - ["0275-pp9", "depends"]
  plans:
    - ["0026-dxy", "included", ["2.5"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 2.5: Platinum's rules, compiled once under a placeholder

## Problem Statement

A converted package draws whatever its scheme does not cover as Platinum does. Platinum's rules are scoped to Platinum's own id, so the converter needs them compiled once under the placeholder `kaleidoscope-placeholder`, inside the `inherited` sub-layer of `classicy.package`, to be rewritten under each package's id.

This story is section 2.5 of implementation plan `0026-dxy` ("Platinum's rules, compiled once under a placeholder"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A part a scheme has no art for would have no style at all in a converted package.

## Steps

### 1: Write the failing tests

`src/inherited.test.ts`, compiling `packages/appearance/platinum/src/styles/platinum.scss` the way `storybook/.storybook/MirroredPackage.test.ts` does (`sass.compile` with `style: "expanded"` and `new sass.NodePackageImporter()`). The full text is Step 1 of plan `0026-dxy`, section 2.5.

### 2: Run them and see them fail

Expected: FAIL, `loadInheritedCss` is not exported. The full text is Step 2 of plan `0026-dxy`, section 2.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/inherited.test.ts`

### 3: Write the sheet, the script and the setup

The full text is Step 3 of plan `0026-dxy`, section 2.5.

### 4: Run them and see them pass

Expected: PASS; the sheet is about 1 MB. The full text is Step 4 of plan `0026-dxy`, section 2.5. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/inherited.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): Platinum's rules compiled under a placeholder id`. The full text is Step 5 of plan `0026-dxy`, section 2.5. Command: `git add packages/kaleidoscope-converter/src/inherited.scss packages/kaleidoscope-converter/src/inherited.ts packages/kaleidoscope-converter/src/inherited.test.ts packages/kaleidoscope-converter/scripts/buildInherited.ts packages/kaleidoscope-converter/test/globalSetup.ts packages/kaleidoscope-converter/vitest.config.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/inherited.test.ts
- [x] Platinum's stylesheet is compiled once under a placeholder id, as the `inherited` layer of every converted package.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.5 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/inherited.scss` - New: Platinum's partials under the placeholder id, in `platinum.scss`'s order
- `packages/kaleidoscope-converter/src/inherited.ts` - New: Loads the compiled `inherited.css`
- `packages/kaleidoscope-converter/scripts/buildInherited.ts` - New: Compiles `inherited.scss`
- `packages/kaleidoscope-converter/test/globalSetup.ts` - New: Compiles `src/inherited.css` before the tests
- `packages/kaleidoscope-converter/vitest.config.ts` - Changed: The Node project, with the setup that compiles `inherited.css`
- `packages/kaleidoscope-converter/src/inherited.test.ts` - Tests

## Work Log

### 2026-12-29T16:50:46.200Z - Built Platinum's rules compiled under `kaleidoscope-placeholder` as the `inherited` sub-layer (`inherited.scss`, `loadInheritedCss`, `compileInherited`, vitest `globalSetup`), commit fb09d83fc1bfb28ff4f07f47fa9c17f372287672. No deviations. Measured: `inherited.css` is 1,051,929 bytes, ASCII, with the placeholder 920 times, always in the scope selector. The 4 new tests failed first, then passed. In the example app with one Finder window open, 2004 computed styles matched Platinum's except for white space inside two custom properties.
