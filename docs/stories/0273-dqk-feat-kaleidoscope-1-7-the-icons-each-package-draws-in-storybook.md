---
id: 0273-dqk
title: 'Kaleidoscope 1.7: The icons each package draws, in Storybook'
purpose: Storybook has a page that lists every icon key with the picture each Appearance Package draws.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T03:59:16.752Z"
updated: "2026-12-29T03:59:16.752Z"
tags:
  - kaleidoscope
  - storybook
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 7
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts
      - src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx
      - docs/reference/05-asset-registries.md
      - storybook/README.md
      - src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts
      - src/Appearance/ClassicyDocsStructure.repo.test.ts
  stories:
    - ["0271-l9e", "depends"]
    - ["0272-rqe", "depends"]
  plans:
    - ["0026-dxy", "included", ["1.7"]]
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
  "8":
    status: pending
---

# Kaleidoscope 1.7: The icons each package draws, in Storybook

## Problem Statement

Nothing shows which icons a package draws itself and which it takes from the default package. The owner asked on 2026-12-29 for a list of the icons of each package in Storybook. The page "Appearance/Icons" needs a helper that turns the registry's tree into rows, and four stories: the active package, Platinum, System 7 and Windows 98.

This story is section 1.7 of implementation plan `0026-dxy` ("The icons each package draws, in Storybook"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** The new declarations could not be reviewed by eye, and a key could not be found by its picture.

## Steps

### 1: Write the failing tests

`ClassicyIconCatalog.internal.test.ts`, on trees written in the test. The full text is Step 1 of plan `0026-dxy`, section 1.7.

### 2: Run them and see them fail

Expected: FAIL, the module does not exist. The full text is Step 2 of plan `0026-dxy`, section 1.7. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts`

### 3: Implement the two functions

The walk asks `resolve` at every node: a node it gives a leaf for is an icon, gets one row and is not walked into; any other node is walked into when it is an object and skipped when it is not. The full text is Step 3 of plan `0026-dxy`, section 1.7.

### 4: Write the page

`ClassicyIconCatalog.stories.tsx`, titled `Appearance/Icons`. The full text is Step 4 of plan `0026-dxy`, section 1.7.

### 5: Run the tests, the type checks and Storybook's build

Expected: PASS, and the build ends without an error. The full text is Step 5 of plan `0026-dxy`, section 1.7. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm build:storybook`

### 6: Look at the page under each package

Start Storybook, open "Appearance/Icons" and read the three pinned stories. The full text is Step 6 of plan `0026-dxy`, section 1.7. Command: `pnpm storybook`

### 7: Name the page in the documentation

In `docs/reference/05-asset-registries.md`, end the item "Kinds of system icon" with one sentence: Storybook's page "Appearance/Icons" lists every key with the picture each package draws. The full text is Step 7 of plan `0026-dxy`, section 1.7.

### 8: Commit

Message: `feat(storybook): the icons each package draws`. The full text is Step 8 of plan `0026-dxy`, section 1.7. Command: `git add src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx docs/reference/05-asset-registries.md storybook/README.md`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts
- [ ] Storybook has a page that lists every icon key with the picture each Appearance Package draws.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 1.7 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts` - New: The list of a package's icons, for the Storybook page
- `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx` - New: Storybook's page "Appearance/Icons": the icons each package draws
- `docs/reference/05-asset-registries.md` - Changed: The kinds of system icon, and the four badge keys
- `storybook/README.md` - Changed: The new page, named where the file lists its pages
- `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts` - Tests
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - Tests

## Work Log
