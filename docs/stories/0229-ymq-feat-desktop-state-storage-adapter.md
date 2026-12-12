---
id: 0229-ymq
title: Desktop state storage adapter, so hosts can sync a user's desktop across devices
purpose: Let a host save and restore the desktop state on its own server, as the file system's adapters already allow.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-11-24T05:14:34.782Z"
updated: "2026-12-12T18:38:26.420Z"
started: "2026-11-24T11:32:41.233Z"
completed: "2026-12-12T18:37:49.571Z"
tags:
  - persistence
  - adapter
  - feature-review
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils.tsx
      - src/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter.ts
      - docs/AGENT-REFERENCE.md
  web:
    comparison: https://github.com/saschb2b/react-ui-os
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
---

# Desktop state storage adapter, so hosts can sync a user's desktop across devices

## Problem Statement

The desktop state (the active and custom themes, window positions, the Control Strip, Finder views and preferences) is saved only to `localStorage["classicyDesktopState"]`. `ClassicyAppManagerUtils.tsx` reads it when the store is created and writes it on every change through `subscribe()`, so a host cannot keep a signed-in user's desktop the same across devices. The file system already has the pattern this needs: `registerClassicyFileSystemAdapter` sends debounced snapshots carrying a sha256 hash and a monotonic `seq`, runs an asynchronous `reconcile` at boot that may replace the local tree, and lets the local copy win on any error.

react-ui-os has a `StorageAdapter`, but it is synchronous, so its server-sync recipe cannot work without a cache. Classicy's should be asynchronous, like its file-system adapter.

**Impact:** rt911's signed-in users lose their look and layout on every new device or browser.

## Steps

### 1: Design the API

`registerClassicyStateAdapter({ id, onSnapshot?, reconcile? }, { snapshotDebounceMs? })`, mirroring the file-system adapter. A snapshot is the output of `sanitizeStateForPersistence`, so it never holds built-in themes or session state, and carries a hash and a `seq`.

### 2: Reconcile at boot

`reconcile` runs after the local load and migration. `{ action: "replace", state }` is validated, merged over the defaults, run through `migrateClassicyState`, saved and applied. An error or a timeout leaves the local state in place with a `classicyLog` warning, and the desktop never waits without a bound.

### 3: Send snapshots

Snapshots are debounced after changes and skipped when the hash is unchanged. The `seq` persists across reloads.

### 4: Guard the localStorage access

The store's localStorage read and write no longer run without a browser, consistent with the server-rendering fix (0223-a0y).

### 5: Document and demonstrate

Document the adapter next to the file-system adapter in `docs/AGENT-REFERENCE.md`, with a mock adapter in the example app or Storybook.

## Acceptance Criteria

- [x] VERIFY: Tests cover the snapshot's contents (no built-in themes or session state), the debounce, skipping an unchanged hash, `seq`, and reconcile's replace, use-local, error and timeout paths.
- [x] VERIFY: A test adopts a remote state saved by an older build and migrates it as the local load would.
- [x] [MANUAL] With the example's mock adapter, a theme and window layout changed in one browser profile are restored in another.
- [x] `docs/AGENT-REFERENCE.md` documents the adapter.

## Files

- `src/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils.tsx` - Route persistence through registered adapters, and guard the localStorage access.
- `src/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter.ts` - Reference for the shape; share helpers where it is natural.
- `docs/AGENT-REFERENCE.md` - The state adapter.

## Work Log

### 2026-11-24T16:27:47.339Z - Implemented on feat/fr-ssr-state: 6d638a9e7 (shared adapter helpers), 6ba4dcc77, 2fe26c7c8 (example mock backend), 34f062cb4. Fable review (C1 critical: push over the account's copy after a failed reconcile; I1 minute tick; I2 adoption before remount) -> round 1: cf9e2f9d0, d34a1848f (save threw for a theme with no color), 325e78d72, 0e777b537, 0ef95c337. Re-review (R1: a retry discarding the user's work) -> round 2: 9bce275de (reconcile context reason/userActed; caution alert on a retry after user action; merged:true skips), 371c77e69. Re-review 2 (R2 unsent work across reload, R3 no-default alert, R4) -> round 3 (fresh agent): ba2091590, fc8175c24 (classicyDesktopState:unsent; next boot asks), 70d4e087b. Re-review 3 (R2a, R4a) -> round 4: 389bd2a14 (every ClassicyAlert aria-labelledby/-describedby), ac9618189, 76a641a6e. Re-review 4 APPROVED, 0 open. Rulings: Reset PRAM resets the synced copy (alert says so); H6 a pagehide send is assumed landed (documented host remedy: keep the last seq per browser). CI five pass at 70d4e087b (9397); round 4 full suite 9407. Found and filed: virtual clock persists absolute time (0237-k6w). Integration: fr-b's notification tests read the alert's removed aria-label. Criterion 3 (manual) is the owner's.

### 2026-12-02T22:33:09.710Z - 2026-12-02 status sync (ledger and git). Since Nov 24: four fable review rounds (C1 push after failed reconcile, retry never silently discards work with the caution alert 9bce275de, R2 unsent work survives fc8175c24, R3 alert no default button ba2091590, R4 aria 389bd2a14; 8/8 mutations caught) ending APPROVED. Merged as Integration A (8dfa26f40, CI five 9835) and carried through every later merge to 44aa5afaf. Open owner trade-offs recorded for the PR: H6 (pagehide send assumed landed), Use Saved may adopt a possibly stale answer, 0237-k6w (persisted virtual clock). Criteria 1, 2, 4 done; criterion 3 (mock adapter, two browser profiles) remains the owner's. Nothing in flight.

### 2026-12-03T16:29:39.370Z - 2026-12-03: Merged origin/main (3.11.1: #355/#356 page-leave save, #357 one tab at a time, #358 Windows 95/98 boot screens) into feat/feature-review (PR #347) at 96ca4771f. Main's immediate save on pagehide and on a hidden page, its pending-only rule and the one-tab session lock now write through this story's single writer, so a host's desktop state adapter gets them; the adapter's due snapshot is also sent when the page is hidden; Reset PRAM goes through the branch's reset with main's never-save-after rule; a hand-off to another tab waits for both adapters' running calls. A tab that does not hold the desktop sends the adapter no snapshots until it takes the desktop. PR checks (CI, PR Preview, CodeQL) pass at f525a18a7.

### 2026-12-12T18:38:26.420Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
