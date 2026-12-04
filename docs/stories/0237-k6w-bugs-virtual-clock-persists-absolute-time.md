---
id: 0237-k6w
title: The virtual clock persists an absolute time, so a reload may not account for the time that passed
purpose: Decide and fix what the Date & Time manager stores, so a reload keeps the clock right and saved state does not change every minute.
type: bugs
status: complete
priority: "3"
effort: S
created: "2026-11-24T12:52:00.086Z"
updated: "2026-12-04T13:37:09.864Z"
started: "2026-12-04T13:36:34.299Z"
completed: "2026-12-04T13:36:37.824Z"
tags:
  - date-time
  - persistence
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
      - src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils.tsx
      - src/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
---

# The virtual clock persists an absolute time, so a reload may not account for the time that passed

## Problem Statement

Story 0229-ymq's review (2026-11-24) found that the Date & Time manager persists the virtual clock's absolute time (`DateAndTime.dateTime`), written by the menu-bar clock on each minute boundary, and that nothing in the core resets or advances it on load. Two effects: the saved state changes every minute even on an idle desktop (0229-ymq works around this for sync by leaving the tick out of its change key), and after a reload the clock may resume from the saved minute rather than the real or user-set time plus the time that passed. Mac OS kept a running clock; a user-set time kept running from where it was set.

The fix is a design decision for the owner: persist an anchor (an offset from the host clock, or the user-set time plus the host time it was set at) instead of the ticking value, and derive the shown time from it.

**Impact:** A reloaded desktop can show a stale time, and saved state churns every minute.

## Steps

### 1: Confirm the behavior

Reproduce in the example: set a custom time, reload after a few minutes, and record what the clock shows; and with no custom time, reload and record it.

### 2: Decide the model

Owner decision: persist an offset or an anchor instead of `dateTime`; record the ruling.

### 3: Implement and migrate

Store the anchor, derive the shown time, stop the per-minute write, and add a `migrateClassicyState` step that turns a saved `dateTime` into the new shape (shape-detecting, idempotent).

## Acceptance Criteria

- [x] VERIFY: Tests: after a simulated reload a custom time has advanced by the elapsed time; an idle desktop writes no state for several minutes; an old save migrates.
- [x] [MANUAL] In the example, the clock shows the right time after a reload, with and without a custom time.

## Files

- `src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils.tsx` - Persist an anchor instead of the ticking time.
- `src/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time` - Stop writing the time each minute.

## Work Log

### 2026-12-02T22:33:41.055Z - 2026-12-02 status sync: still pending, waiting on the owner. Open owner decision: the virtual clock persists absolute time (found in 0229-ymq), which makes the state adapter send about one snapshot a minute; the persisted clock model was deliberately left untouched in the finder and appearance rounds. No status change.

### 2026-12-03T00:47:25.608Z - Correction to the 2026-12-02 status sync, which said the persisted clock "makes the state adapter send about one snapshot a minute": overstated. 0229-ymq's log has the accurate description: its adapter leaves the clock tick out of its change key as a workaround, and the state still changes every minute on an idle desktop (the saved state, not necessarily the snapshots sent).

### 2026-12-03T23:56:22.905Z - Merged into feat/feature-review at efd58541a (PR #347); the five CI checks passed (16,262 tests, 923 files, lint, tsc, Storybook typecheck, build:source, example build). Added a `clockPersistence?: "offset" | "absolute"` prop on ClassicyAppManagerProvider, default "offset" (CLASSICY_DEFAULT_CLOCK_PERSISTENCE). In "offset" the saved state stores `clockOffsetMs` and does not change across minute ticks; "absolute" resumes at the saved moment. The shape-detecting migration `migrateClockOffset` converts old `dateTime` saves. Lock/Unlock work in both modes. 911realtime.org (rt911) must set clockPersistence="absolute"; documented in AGENT-REFERENCE, CLAUDE.md and RELEASE-NOTES-3.12. Round 2 fixed a reader mounted after Pause/Resume running ahead by the pause, and the sync-adapter docs now name clockOffsetMs. Verified in Chromium and Firefox under Platinum and System 7 in both modes. Commits 007d73f8d, caaabed44, 533fae31a. Remaining for the final whole-branch review: tests for the time-zone shift in useClassicyDateTime and the holds() fallback in readClassicyStoreRunningClock.

### 2026-12-04T13:37:09.863Z - 2026-12-04: final review fixes (PR #347, 0dc8f6c5c): Reset PRAM's snapshot now carries clockOffsetMs of about 0 (was behind by the page's age); the menu bar clock's first paint and a mid-minute remount read the running clock; tests for zone shifts, a held clock's save and the docs' wording. Completed.
