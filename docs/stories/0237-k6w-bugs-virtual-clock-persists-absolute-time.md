---
id: 0237-k6w
title: The virtual clock persists an absolute time, so a reload may not account for the time that passed
purpose: Decide and fix what the Date & Time manager stores, so a reload keeps the clock right and saved state does not change every minute.
type: bugs
status: pending
priority: "3"
effort: S
created: "2026-11-24T12:52:00.086Z"
updated: "2026-12-03T00:47:25.609Z"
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

- [ ] VERIFY: Tests: after a simulated reload a custom time has advanced by the elapsed time; an idle desktop writes no state for several minutes; an old save migrates.
- [ ] [MANUAL] In the example, the clock shows the right time after a reload, with and without a custom time.

## Files

- `src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils.tsx` - Persist an anchor instead of the ticking time.
- `src/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time` - Stop writing the time each minute.

## Work Log

### 2026-12-02T22:33:41.055Z - 2026-12-02 status sync: still pending, waiting on the owner. Open owner decision: the virtual clock persists absolute time (found in 0229-ymq), which makes the state adapter send about one snapshot a minute; the persisted clock model was deliberately left untouched in the finder and appearance rounds. No status change.

### 2026-12-03T00:47:25.608Z - Correction to the 2026-12-02 status sync, which said the persisted clock "makes the state adapter send about one snapshot a minute": overstated. 0229-ymq's log has the accurate description: its adapter leaves the clock tick out of its change key as a workaround, and the state still changes every minute on an idle desktop (the saved state, not necessarily the snapshots sent).
