---
id: 0270-4by
title: 'Kaleidoscope 1.4: Reading Mac OS 8.5''s icon families'
purpose: A tool in the Platinum package reads Mac OS 8.5's icon families and writes the picture of each new system icon.
type: chor
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:12.571Z"
updated: "2026-12-29T15:14:32.683Z"
started: "2026-12-29T14:37:25.913Z"
completed: "2026-12-29T15:14:32.683Z"
tags:
  - kaleidoscope
  - icons
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 4
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/bin/icns.ts
      - packages/appearance/platinum/bin/systemIcons85.ts
      - packages/appearance/platinum/bin/export-85-icons.mjs
      - packages/appearance/platinum/bin/dump-85-resources.py
      - packages/appearance/platinum/bin/icns.test.ts
      - packages/appearance/platinum/bin/systemIcons85.test.ts
  plans:
    - ["0026-dxy", "included", ["1.4"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 1.4: Reading Mac OS 8.5's icon families

## Problem Statement

The core's icon tree has no declaration for up to 55 kinds of system icon that Kaleidoscope schemes hold, and the owner ruled that their default pictures are Mac OS 8.5's own. Nothing in the repository decodes an icon family with its mask, lists the icons to read, reads them from the disk image, or exports them.

This story is section 1.4 of implementation plan `0026-dxy` ("Reading Mac OS 8.5's icon families"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** Section 1.5 would have no pictures to declare.

## Steps

### 1: Write the failing tests

`icns.test.ts`, on icon families built in the test: the four bytes `icns`, a 4-byte big-endian length of the whole, then elements of a 4-byte type, a 4-byte length that counts its own 8 bytes, and the data. The full text is Step 1 of plan `0026-dxy`, section 1.4.

### 2: Run them and see them fail

Expected: FAIL, neither module exists. The full text is Step 2 of plan `0026-dxy`, section 1.4. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run bin/icns.test.ts bin/systemIcons85.test.ts`

### 3: Implement `icns.ts`

Each of the three channels is packed on its own, red then green then blue: a control byte under 128 is followed by that many plus one literal bytes; a control byte of 128 or more is followed by one byte, repeated the control byte minus 125 times. The full text is Step 3 of plan `0026-dxy`, section 1.4.

### 4: Write the table

`SYSTEM_ICONS_85`, 55 rows, written here as key and ids (a second id, after "then", is the same icon's id in an earlier system). The full text is Step 4 of plan `0026-dxy`, section 1.4.

### 5: Run them and see them pass

Expected: PASS. The full text is Step 5 of plan `0026-dxy`, section 1.4. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run bin/icns.test.ts bin/systemIcons85.test.ts`

### 6: Write the script that reads the disk

`dump-85-resources.py <disk image> <out>`, run as `python3 -I`. The full text is Step 6 of plan `0026-dxy`, section 1.4.

### 7: Write the export script

`node packages/appearance/platinum/bin/export-85-icons.mjs <dump> [--check]`, where `<dump>` is the directory the Python script wrote. The full text is Step 7 of plan `0026-dxy`, section 1.4.

### 8: Type-check and format

Expected: no error and no Biome finding. The full text is Step 8 of plan `0026-dxy`, section 1.4. Command: `pnpm exec tsc --noEmit -p . && pnpm exec biome check packages/appearance/platinum/bin`

### 9: Commit

Message: `chore(platinum): tools that read Mac OS 8.5's icon families`. The full text is Step 9 of plan `0026-dxy`, section 1.4. Command: `git add packages/appearance/platinum/bin`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run bin/icns.test.ts bin/systemIcons85.test.ts
- [x] A tool in the Platinum package reads Mac OS 8.5's icon families and writes the picture of each new system icon.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.4 gives, and the commit holds only the files this story names.

## Files

- `packages/appearance/platinum/bin/icns.ts` - New: Reads an icon family and decodes its 32-bit image with its mask
- `packages/appearance/platinum/bin/systemIcons85.ts` - New: The rows read from Mac OS 8.5, what it lacks, and the reference files' names
- `packages/appearance/platinum/bin/export-85-icons.mjs` - New: Writes each row's picture as the core's file and as a reference copy, or checks them
- `packages/appearance/platinum/bin/dump-85-resources.py` - New: Reads the icon resources of three System Folder files from the disk image
- `packages/appearance/platinum/bin/icns.test.ts` - Tests
- `packages/appearance/platinum/bin/systemIcons85.test.ts` - Tests

## Work Log

### 2026-12-29T15:14:30.319Z - Built Platinum's bin/icns.ts, bin/systemIcons85.ts (55 rows: 27 folders, 12 files, 4 drives, 12 network), bin/dump-85-resources.py and bin/export-85-icons.mjs with two test files, commit 4f8c8158a75f0f1792e0eb8bbc6de9c2adde70c2. Tests seen failing (2 files, modules missing), then 11 passed; tsc and Biome clean. Deviations: the export labels a picture `graded` or `1-bit` by its mask's alpha levels, since the existing list has 1-bit icns rows; it skips keys in NOT_IN_MAC_OS_85; the dump expands compressed resources with macresources' own decompressors. The scripts were run on a synthetic HFS image made from existing 8.5 reference pictures (5 of 5 compared pixel-identical), not yet on the real Mac OS 8.5 disk, which 1.5 fetches.
