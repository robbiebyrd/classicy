---
id: 0226-a6f
title: Recent Items in the Apple menu, with an Apple Menu Options control panel
purpose: Let users reopen recently used applications and documents from the Apple menu, as Mac OS 8 did.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-11-24T05:14:25.679Z"
updated: "2026-12-12T18:38:21.542Z"
started: "2026-11-24T05:22:05.955Z"
completed: "2026-12-12T18:37:40.223Z"
tags:
  - apple-menu
  - control-panels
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
      - src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.tsx
      - src/SystemFolder/ControlPanels/AppManager/ClassicyAppOpenFileRouting.ts
      - src/SystemFolder/ControlPanels/ClassicyControlPanels.tsx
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
  "6":
    status: pending
---

# Recent Items in the Apple menu, with an Apple Menu Options control panel

## Problem Statement

Mac OS 8's Apple Menu Options control panel adds Recent Applications, Recent Documents and Recent Servers to the Apple menu, each remembering a user-set number of items, and makes the Apple menu's folders open as submenus. Classicy tracks nothing, so a user who opened a document yesterday has to find it again in Finder.

react-ui-os has a Recent section in its Start menu, fed by `registerRecentsSource`. Classicy already sees every app open and every document open through Finder's open routing, so tracking costs little.

**Impact:** Reopening work takes several Finder windows instead of one menu.

## Steps

### 1: Research the reference

Record from Mac OS 8 (and System 7.5, which introduced the panel): the default counts, what counts as a use, the order, how the items appear in the Apple menu, and what happens when a remembered item has been moved or deleted. Cite the sources in the work log.

### 2: Track recent items

Record app opens (`ClassicyAppOpen`) and document opens (Finder's open routing and the generic OpenFile queue) as `{ kind, appId or path, name, at }`, most recent first, deduplicated and capped at the user's counts. Persist them in the desktop state, since the Mac kept them across restarts.

### 3: Add the Apple menu submenus

Recent Applications and Recent Documents list the items with their icons. Choosing an item opens the app, or opens the document through Finder. A missing document is dropped, with the alert the research calls for.

### 4: Add the Apple Menu Options control panel

It turns tracking on and off and sets each count. List it among the control panels with a described manifest.

### 5: Accept host items

`registerClassicyRecentItemsSource({ id, kind, list })` lets a host add its own recent items, such as rt911's recently viewed pages, merged into the lists by time.

### 6: Keep names out of analytics

Recent item names never appear in analytics payloads. Any derived mirror folders stay out of snapshots and the stored state.

## Acceptance Criteria

- [x] VERIFY: Tests cover recording, de-duplication, the cap, persistence across a reload, a missing document, merging host items by time, and the control panel turning tracking off and changing the counts.
- [x] VERIFY: A test asserts that no recent item name reaches a `track` or pageview payload.
- [x] [MANUAL] In the example app, a document opened in SimpleText appears under Apple menu ▸ Recent Documents and reopens from there, under Platinum and System 7.
- [x] `docs/AGENT-REFERENCE.md` documents the tracking, the panel and the host source.

## Files

- `src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.tsx` - The Recent submenus in the Apple menu.
- `src/SystemFolder/ControlPanels/AppManager/ClassicyAppOpenFileRouting.ts` - Record document opens.
- `src/SystemFolder/ControlPanels/ClassicyControlPanels.tsx` - Add Apple Menu Options.
- `docs/AGENT-REFERENCE.md` - Recent items and the host source.

## Work Log

### 2026-11-24T11:57:03.168Z - Implemented on feat/fr-recent-find: b0f540c73, 0d24542b1. Fable review (I1 count field, I2 QuickTime docs, I3 unloaded app; 9 minors) -> round 1: fe6993fd5, b1967f252, fae2f9f26 (also: a document open shows only its window; Untitled defect). Re-review (R1 relaunch shows nothing, R2 host doc ids) -> round 2: 5930b24d2, 8aff82b0f (SimpleText save prompt per 8.1), 99c86a07a, 22d15f170 (fileSystemStorageKey), be228bf7f. Re-review 2 (A1 held modals, A2 PDF Viewer windowless, A3 host doc launch, A4 unsaved text) -> round 3: a408c46fc, 05f1f2847 (requestClassicyAppQuit/registerClassicyAppQuitGuard, beforeunload), 8b80cdf5e, 4f0bdc8b5 (ClassicyAlert dialogBox; red title bar is per HIGOS8 p.61 for alerts), 8b9e4e9e1, 2c604cc4d. Re-review 3 (B1) -> round 4: 4e279af19, 423a81d49 (also a quit-queue leak fix), a2f3b510f, a6764e836, 495480dd8; controller read B1 and the quit fix: correct. CI five pass at 495480dd8 (9280 tests). Found and filed: alert frame bevel (0236-2f8). Deferred to integration: N4 (PDF Viewer quit rule once windowless apps have a menu bar, Track F). Criterion 3 (manual) is the owner's.

### 2026-12-02T22:32:59.555Z - 2026-12-02 status sync (ledger and git). Since Nov 24: fable review rounds 1-3 (count typing, QuickTime doc, untrusted second open, relaunch after Quit, handlesOwnFiles reopen, modal/palette launches, PDF Viewer windowless, SimpleText save prompt via requestClassicyAppQuit/registerClassicyAppQuitGuard, B1 fail-open) through round 4 (4e279af19..495480dd8); rulings: movable alert red per HIGOS8 p.61 with a gray dialogBox option. Merged as Integration D (fa6eed0bb; RR2-4 test enabled a63480ab1, onReopen 7d0d52c90, PDF Viewer keeps running d3ad5403c; fix round f5db38772, 6a97df9e0, cb95cca97, re-review APPROVED), CI five 10291/0 skipped; all six tracks merged at 055807710, then through b2a985c66, bf379b765, dee9cffc0, eb2673170, 44aa5afaf. Criteria 1, 2, 4 done; criterion 3 (example app, both packages) is the owner's. Open note: Windows 98 declares no Recent Items behavior; owner chose Mac rules where no Windows key exists. Nothing in flight.

### 2026-12-03T00:47:13.258Z - Correction to the 2026-12-02 status sync, which said "Open note: Windows 98 declares no Recent Items behavior": that was an inference, not verified against Windows 98's own behavior. Whether Windows 95/98 has a Recent Items equivalent (for example Start ▸ Documents) was not checked here, so treat the Mac-rules choice for Windows 98 as open until it is.

### 2026-12-04T13:37:16.914Z - 2026-12-04: final review fixes (PR #347, 0dc8f6c5c): Apple-menu submenus (Recent Applications, Recent Documents) open at their item instead of 24 px high and over the Apple menu (new structural knob menu.submenuOverlap); a dimmed hierarchical item's submenu never opens on hover; tests for Recent Items capping order. The manual criterion stays the owner's.

### 2026-12-12T18:38:21.542Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
