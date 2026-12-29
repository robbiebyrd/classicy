---
id: 0271-l9e
title: 'Kaleidoscope 1.5: The new icon declarations and their art'
purpose: The core's icon tree declares up to 55 more kinds of system icon, each with Mac OS 8.5's picture, and System 7 and Windows 98 decide each new key.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:14.344Z"
updated: "2026-12-29T16:12:38.167Z"
started: "2026-12-29T14:53:15.262Z"
completed: "2026-12-29T16:12:38.167Z"
tags:
  - kaleidoscope
  - icons
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 5
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - assets/img/icons/system/
      - packages/appearance/platinum/resources/mac-os-8.5-icons/
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts
      - packages/appearance/platinum/bin/systemIcons85.ts
      - packages/appearance/platinum/resources/README.md
      - packages/appearance/platinum/src/assets/platinumIconShadows.test.ts
      - packages/appearance/system7/src/assets/system7Icons.ts
      - docs/system7-asset-inventory.md
      - packages/appearance/windows98/src/assets/windows98Icons.ts
      - packages/appearance/windows98/src/assets/windows98Assets.test.ts
      - docs/windows98-asset-inventory.md
      - packages/appearance/platinum/src/assets/platinumSystemIcons85.test.ts
      - src/Appearance/ClassicyCoreAssets.test.ts
      - packages/appearance/system7/src/assets/system7Assets.test.ts
  stories:
    - ["0270-4by", "depends"]
  plans:
    - ["0026-dxy", "included", ["1.5"]]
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
  "9":
    status: complete
  "10":
    status: complete
  "11":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 1.5: The new icon declarations and their art

## Problem Statement

Schemes hold icons for special folders, file kinds, drives and network places that the core's tree does not declare, so a converted package has no key to register them under. Each kind that Mac OS 8.5 holds gets a leaf in `system.folders`, `system.files`, `system.drives` or `system.network`, a picture read from Mac OS 8.5 with its reference copy, and a decision in System 7's and Windows 98's reuse maps and inventories.

This story is section 1.5 of implementation plan `0026-dxy` ("The new icon declarations and their art"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A scheme's icons for these kinds would sit under the package's own keys, where nothing reads them. The new keys become public API. The owner approved the 55 names of section 1.4, Step 4, on 2026-12-29; a rename still needs the owner.

## Steps

### 1: Write the failing test

`platinumSystemIcons85.test.ts`, reading the core's tree as `platinumIconShadows.test.ts` beside it does. The full text is Step 1 of plan `0026-dxy`, section 1.5.

### 2: Run it and see it fail

Expected: FAIL, the tree has nothing at `system.folders.private`. The full text is Step 2 of plan `0026-dxy`, section 1.5. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run src/assets/platinumSystemIcons85.test.ts`

### 3: Read Mac OS 8.5's resources, outside the repository

The disk is the one `packages/appearance/platinum/resources/README.md` names under `mac-os-8.5-icons/`: Infinite Mac's "Mac OS 8.5 HD" image. The full text is Step 3 of plan `0026-dxy`, section 1.5.

### 4: Run the export and look at every picture

Run `node packages/appearance/platinum/bin/export-85-icons.mjs <dump>` and keep its output. The full text is Step 4 of plan `0026-dxy`, section 1.5.

### 5: Record what was read

In `bin/systemIcons85.ts`, put every key the export listed under `not in Mac OS 8.5` in `NOT_IN_MAC_OS_85`, with a comment that says the disk was searched. The full text is Step 5 of plan `0026-dxy`, section 1.5.

### 6: Declare the keys in the core tree

In `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts`, add one leaf for each declared row, `icon("<row.file>")`, to its group. The full text is Step 6 of plan `0026-dxy`, section 1.5.

### 7: Decide each new key in System 7

System 7's test wants one inventory row for every leaf of the core tree. The full text is Step 7 of plan `0026-dxy`, section 1.5.

### 8: Decide each new key in Windows 98

The same decisions in `WINDOWS98_ICON_REUSE` in `windows98Icons.ts`, with `system.files.file` where System 7 has `system.files.document`: every other target is the same key. The full text is Step 8 of plan `0026-dxy`, section 1.5.

### 9: Run the four asset tests and see them pass

Expected: PASS: the core names only files that exist and ships no unread image; Platinum's new test and its `FROM_RESOURCES` comparisons; System 7's inventory has a row for every leaf; Windows 98 follows without a collision. The full text is Step 9 of plan `0026-dxy`, section 1.5. Command: `pnpm exec vitest run src/Appearance/ClassicyCoreAssets.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets bin && pnpm --filter @classicy/appearance-system7 exec vitest run src/assets/system7Assets.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/assets/windows98Assets.test.ts`

### 10: Run the whole suite, the type check and the build

Expected: PASS. The full text is Step 10 of plan `0026-dxy`, section 1.5. Command: `pnpm test && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm build:source`

### 11: Commit

One commit, so no package's tests are red between two commits. The full text is Step 11 of plan `0026-dxy`, section 1.5. Command: `git add assets/img/icons/system src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts packages/appearance/platinum/bin/systemIcons85.ts packages/appearance/platinum/resources packages/appearance/platinum/src/assets packages/appearance/system7/src/assets/system7Icons.ts packages/appearance/windows98/src/assets docs/system7-asset-inventory.md docs/windows98-asset-inventory.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyCoreAssets.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets bin && pnpm --filter @classicy/appearance-system7 exec vitest run src/assets/system7Assets.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/assets/windows98Assets.test.ts
- [x] The core's icon tree declares up to 55 more kinds of system icon, each with Mac OS 8.5's picture, and System 7 and Windows 98 decide each new key.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.5 gives, and the commit holds only the files this story names.

## Files

- `assets/img/icons/system/` - New: Mac OS 8.5's picture for each new declaration
- `packages/appearance/platinum/resources/mac-os-8.5-icons/` - New: The reference copy of each new picture
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts` - Changed: The new declarations under `system`, in the groups it already has
- `packages/appearance/platinum/bin/systemIcons85.ts` - Changed: The rows read from Mac OS 8.5, what it lacks, and the reference files' names
- `packages/appearance/platinum/resources/README.md` - Changed: The new rows of the table, and how the pictures were read
- `packages/appearance/platinum/src/assets/platinumIconShadows.test.ts` - Changed: The new rows of `FROM_RESOURCES`
- `packages/appearance/system7/src/assets/system7Icons.ts` - Changed: What System 7 reuses for each new key
- `docs/system7-asset-inventory.md` - Changed: A row for each new icon key and each new system art key
- `packages/appearance/windows98/src/assets/windows98Icons.ts` - Changed: What Windows 98 reuses for each new key
- `packages/appearance/windows98/src/assets/windows98Assets.test.ts` - Changed: The counts of icon keys and system art keys left to the core
- `docs/windows98-asset-inventory.md` - Changed: A row for each new key, and the counts
- `packages/appearance/platinum/src/assets/platinumSystemIcons85.test.ts` - Tests
- `src/Appearance/ClassicyCoreAssets.test.ts` - Tests
- `packages/appearance/system7/src/assets/system7Assets.test.ts` - Tests

## Work Log

### 2026-12-29T16:12:37.371Z - Built 1.5 in e16be39c3: 55 new system icon keys (27 folders, 12 files, 4 drives, 12 network) with Mac OS 8.5's pictures and reference copies; Mac OS 8.5 holds all 55, so NOT_IN_MAC_OS_85 is empty. System 7 and Windows 98 reuse a generic for 53 and leave 2 to the core. Deviations: appleTalkZone's id corrected from -20796 (an internet location page) to -20727, by the System's own icon table; export-85-icons.mjs also reads a family's own icl8/ICN#, without which 24 icons looked absent; the test expects two equal references for the disabled Startup and Shutdown Items folders, which 8.5 draws alike; inventory counts set from their rows (356 keys). Measured: classicy.es.js +74,813 bytes (gzip +46,252), dist/ 38,155,114 to 38,403,995 bytes, against a build one small commit older. Section validation, tsc, storybook:typecheck and build:source pass; the one full pnpm test run had 7 load timeouts in 4 files, which passed on rerun (178 tests).
