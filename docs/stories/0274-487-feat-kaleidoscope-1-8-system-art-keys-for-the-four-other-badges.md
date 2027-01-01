---
id: 0274-487
title: 'Kaleidoscope 1.8: System art keys for the four other badges'
purpose: A package can register the shared, mounted, locked and script badges as system art beside the alias badge; nothing draws them.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T03:59:17.341Z"
updated: "2026-12-29T16:58:54.569Z"
started: "2026-12-29T16:45:55.973Z"
completed: "2026-12-29T16:58:54.568Z"
tags:
  - kaleidoscope
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 8
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/Appearance/ClassicyAssetRegistry.ts
      - packages/appearance/platinum/src/assets/platinumAssets.test.ts
      - packages/appearance/system7/src/assets/system7Assets.test.ts
      - packages/appearance/windows98/src/assets/windows98Assets.test.ts
      - docs/system7-asset-inventory.md
      - docs/windows98-asset-inventory.md
      - docs/reference/05-asset-registries.md
      - src/Appearance/ClassicyAssetRegistry.test.ts
      - src/Appearance/ClassicySystem7AssetInventory.repo.test.ts
      - packages/appearance/windows98/src/assets/windows98Inventory.test.ts
  stories:
    - ["0271-l9e", "depends"]
    - ["0273-dqk", "depends"]
  plans:
    - ["0026-dxy", "included", ["1.8"]]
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

# Kaleidoscope 1.8: System art keys for the four other badges

## Problem Statement

The registry warns about a system art key outside `ClassicySystemArtKey`, and of the badges the union holds only `aliasBadge`. The owner ruled on 2026-12-29 that a scheme's four other badges are registered and not drawn, the locked badge too. The union needs `sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge`, and each shipped package's tests and inventories need to record that it registers none of them.

This story is section 1.8 of implementation plan `0026-dxy` ("System art keys for the four other badges"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would log a warning for each badge it registers.

## Steps

### 1: Write the failing test

In `ClassicyAssetRegistry.test.ts`, beside the test of a key outside `ClassicySystemArtKey`, with the same `warnings()` helper and `NODE_ENV` stubbed to `development`. The full text is Step 1 of plan `0026-dxy`, section 1.8.

### 2: Run it and see it fail

Expected: FAIL, a warning calls `sharedBadge` an unknown system-art key. The full text is Step 2 of plan `0026-dxy`, section 1.8. Command: `pnpm exec vitest run src/Appearance/ClassicyAssetRegistry.test.ts`

### 3: Add the four keys

In `ClassicyAssetRegistry.ts`, add `sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge` to `ClassicySystemArtKey` after `aliasBadge`, and to `SYSTEM_ART_FORMS` as `"image"`. The full text is Step 3 of plan `0026-dxy`, section 1.8.

### 4: Classify the keys in the three packages' tests

Platinum: `PLATINUM_REGISTERS` in `platinumAssets.test.ts` is a record over the union, so it needs the four: each `false`. The full text is Step 4 of plan `0026-dxy`, section 1.8.

### 5: Add the rows to the two inventories

`docs/system7-asset-inventory.md`, section "System art": four rows written as the row of `helpButtonPressed` is, with the decision `core`, a dash in the first column and in the two file columns, and the source "None: nothing draws this badge yet, and the default package registers none". The full text is Step 5 of plan `0026-dxy`, section 1.8.

### 6: Describe the keys in the reference

In `docs/reference/05-asset-registries.md`, the sentence that counts the members of `ClassicySystemArtKey` (60 on 2026-12-29) counts four more; the number of keys Platinum registers does not change. The full text is Step 6 of plan `0026-dxy`, section 1.8.

### 7: Run the checks

Expected: PASS. The full text is Step 7 of plan `0026-dxy`, section 1.8. Command: `pnpm exec vitest run src/Appearance/ClassicyAssetRegistry.test.ts src/Appearance/ClassicySystem7AssetInventory.repo.test.ts src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec tsc --noEmit -p . && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets/platinumAssets.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run src/assets/system7Assets.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/assets/windows98Assets.test.ts src/assets/windows98Inventory.test.ts src/Windows98OtherPackages.test.ts`

### 8: Commit

Message: `feat(core): system art keys for the shared, mounted, locked and script badges`. The full text is Step 8 of plan `0026-dxy`, section 1.8. Command: `git add src/Appearance/ClassicyAssetRegistry.ts src/Appearance/ClassicyAssetRegistry.test.ts packages/appearance/platinum/src/assets/platinumAssets.test.ts packages/appearance/system7/src/assets/system7Assets.test.ts packages/appearance/windows98/src/assets/windows98Assets.test.ts docs/system7-asset-inventory.md docs/windows98-asset-inventory.md docs/reference/05-asset-registries.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyAssetRegistry.test.ts
- [x] A package can register the shared, mounted, locked and script badges as system art beside the alias badge; nothing draws them.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.8 gives, and the commit holds only the files this story names.

## Files

- `src/Appearance/ClassicyAssetRegistry.ts` - Changed: The four badge keys in the system art union
- `packages/appearance/platinum/src/assets/platinumAssets.test.ts` - Changed: The four badge keys, classified as not registered
- `packages/appearance/system7/src/assets/system7Assets.test.ts` - Changed: The four badge keys, left out of the test that every key is registered
- `packages/appearance/windows98/src/assets/windows98Assets.test.ts` - Changed: The counts of icon keys and system art keys left to the core
- `docs/system7-asset-inventory.md` - Changed: A row for each new icon key and each new system art key
- `docs/windows98-asset-inventory.md` - Changed: A row for each new key, and the counts
- `docs/reference/05-asset-registries.md` - Changed: The kinds of system icon, and the four badge keys
- `src/Appearance/ClassicyAssetRegistry.test.ts` - Tests
- `src/Appearance/ClassicySystem7AssetInventory.repo.test.ts` - Tests
- `packages/appearance/windows98/src/assets/windows98Inventory.test.ts` - Tests

## Work Log

### 2026-12-29T16:58:53.312Z - Section 1.8 built in f4fb64ac9c: sharedBadge, mountedBadge, lockedBadge and scriptBadge added to ClassicySystemArtKey and SYSTEM_ART_FORMS ("image"); nothing draws them and Platinum, System 7 and Windows 98 register none. Test seen failing first (1 failed, 30 passed), then Step 7's command passed: core 68, Platinum 89, System 7 22, Windows 98 34, tsc clean. Measured: the union is 66 keys (62 before), Platinum registers 46 and leaves 20, Windows 98 leaves 53 to the default package. Deviations: the reference's counts (60/45) and the System 7 inventory's (54) were already out of date and were set to the real 66/46 and 66 rather than raised by four; the reference's list of keys Platinum leaves out (16, now 20) and the totals pinned in platinumAssets.test.ts were updated too.
