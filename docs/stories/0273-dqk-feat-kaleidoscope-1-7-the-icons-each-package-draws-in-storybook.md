---
id: 0273-dqk
title: 'Kaleidoscope 1.7: The icons each package draws, in Storybook'
purpose: Storybook has a page that lists every icon key with the picture each Appearance Package draws.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T03:59:16.752Z"
updated: "2026-12-29T16:55:12.461Z"
started: "2026-12-29T16:11:24.897Z"
completed: "2026-12-29T16:55:12.461Z"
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

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts
- [x] Storybook has a page that lists every icon key with the picture each Appearance Package draws.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.7 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts` - New: The list of a package's icons, for the Storybook page
- `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx` - New: Storybook's page "Appearance/Icons": the icons each package draws
- `docs/reference/05-asset-registries.md` - Changed: The kinds of system icon, and the four badge keys
- `storybook/README.md` - Changed: The new page, named where the file lists its pages
- `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts` - Tests
- `src/Appearance/ClassicyDocsStructure.repo.test.ts` - Tests

## Work Log

### 2026-12-29T16:55:11.475Z - Built Storybook's page "Appearance/Icons" (stories ActivePackage, Platinum, System7, Windows98) and its two row functions in ClassicyIconCatalog.internal.ts, commit 8266e7b17c. Tests seen to fail first (module missing), then 6 of 6 pass. Measured: Platinum 358 keys, 358 own; System 7 358 keys, 209 own, 149 default; Windows 98 365 keys, 259 own, 106 default; all 55 new keys in each, with only system.network.appleTalkZone and system.network.appleTalk "default" under System 7 and Windows 98. Deviations: storybook/README.md lists no pages, so the page is named in storybook/Welcome.mdx instead; the stories draw a desktop, because a plain story's pinned package does not reach the asset registry.
