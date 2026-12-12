---
id: 0227-815
title: Find File, with search sources that hosts can register
purpose: Let users search the Classicy file system, and hosts make their own content findable, the way Find File and Sherlock did.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-11-24T05:14:28.398Z"
updated: "2026-12-12T18:38:39.678Z"
started: "2026-11-24T11:57:08.350Z"
completed: "2026-12-12T18:37:43.193Z"
tags:
  - find
  - finder
  - file-system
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
      - src/SystemFolder/Finder/Finder.tsx
      - src/SystemFolder/ControlPanels/AppManager/ClassicyAppOpenFileRouting.ts
      - docs/AGENT-REFERENCE.md
      - docs/BUILDING-APPS.md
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

# Find File, with search sources that hosts can register

## Problem Statement

In Mac OS 8, Finder's File ▸ Find… opens Find File: rows of criteria (name contains, kind, date modified, size, label and others), a pop-up for where to search (one disk or all disks), and a results window with a pane that shows the selected item's path. Mac OS 8.5's Sherlock added Find by Content and Search Internet through plug-ins. Classicy has a real, shared file tree but no way to search it, and hosts cannot make their own content findable.

react-ui-os's Cmd-K palette with `registerSpotlightSource` is the modern counterpart. Its sources are synchronous, which rules out network search; Classicy's should be asynchronous.

**Impact:** Users have to browse folder by folder, and hosts like rt911 cannot expose their archive to search inside the desktop.

## Steps

### 1: Research the reference

Record Mac OS 8.0 and 8.1's Find File: its criteria and operators, the location pop-up, the results window and its path pane, opening and revealing an item, and the keyboard equivalents. Note what Sherlock changed in 8.5. Cite screenshots and documentation in the work log.

### 2: Build Find File

A registered app opened from Finder's File menu, with a keyboard equivalent that follows Classicy's Control and Option convention, since the browser keeps Command. It searches the live shared tree, handling invisible items as the reference does, and lists results in a window. Opening a result goes through Finder's open routing with the trust of the action; revealing opens the enclosing folder with the item selected.

### 3: Add search sources

`registerClassicyFindSource({ id, name, search(query, { signal }) })` returns a promise of results, each with `name`, `kind`, an optional `icon` and `open()`. A new query aborts the previous one, and a failing source is isolated and logged through `classicyLog`. Sources appear as the searchable channels, after Sherlock.

### 4: Decide per Appearance Package

System 7.5 had Find File but no Sherlock. Decide whether System 7 shows the source channels, and record the ruling.

### 5: Document and demonstrate

Add a Storybook story and an example-app source, and document the app and the source API.

## Acceptance Criteria

- [x] VERIFY: Tests cover each criterion and operator, the location choice, result order, opening and revealing a result, a source cancelled by a new query, and a failing source that does not break the others.
- [x] [MANUAL] In the example app, Find File finds a document by part of its name and reveals it in Finder, and an example source's results open, under Platinum and System 7.
- [x] `docs/AGENT-REFERENCE.md` and `docs/BUILDING-APPS.md` document Find File and `registerClassicyFindSource`.
- [x] VERIFY: Under Windows 98, Find File is Windows 95/98's "Find Files or Folders" (Start ▸ Find ▸ Files or Folders…, F3), tested; Platinum and System 7 keep Mac OS 8.x Find File.

## Files

- `src/SystemFolder/Finder/Finder.tsx` - File ▸ Find… opens Find File.
- `src/SystemFolder/ControlPanels/AppManager/ClassicyAppOpenFileRouting.ts` - Open results through Finder's routing.
- `docs/AGENT-REFERENCE.md` - Find File and the source API.
- `docs/BUILDING-APPS.md` - Registering a search source.

## Work Log

### 2026-11-24T16:49:28.736Z - Implemented on feat/fr-recent-find: 4c0021a19, c992a8ab1, aabb534d7 (Firefox new-tab race, also on main), 49d1adb73, 01637ab67, 85d7c6c15, 62c6ee095. Research: Infinite Mac 8.0, 8.1 and 7.5.3 Find File and 8.5 Sherlock; captures in packages/appearance/platinum/resources/screenshots/find-file/. Fable review (I1 serial size requests, I2 whole-list re-render) -> round 1 (fresh agent): 7f63e10d3..113bfd939 (sizes per shown row, windowed Items Found: one keystroke 767 -> 12 ms; contents criterion; within-N measured on 8.1; host-renamable labels; ClassicyInput typing-over-selection bug fixed, also on main). Re-review APPROVED -> round 2: 8e17791ba, 95a312a52, c1cbfff68, ac31bfa3e (contents cap 5 MiB, windowed table a11y, captures trimmed). Full suite 9595 at ac31bfa3e. Deferred to integration: the 'in the Finder selection' location (after 0228's selection rework); Finder list-view dates in browser time vs Classicy's clock. Criterion 2 (manual) is the owner's.

### 2026-12-02T22:33:03.498Z - 2026-12-02 status sync (ledger and git). Since Nov 24: landed through Integration D (fa6eed0bb); the deferred "in the Finder selection" location shipped in the finder wave (b71587fa1..7162d9c0b, 'Finder selection' = most recent non-empty selection per 8.1; rounds d78dcd518..64d52e00e) and R2-2 Easy Open dialog 602077c7c, R2-4 Option-F raises Find above Items Found a7bf3df18; Find File test isolation/flaky fixes cf1798295, f2fe19d69 (CI green at e266eb35c); everything is on feat/feature-review through dee9cffc0, eb2673170, 44aa5afaf. Owner rulings 2026-12-02: Mac OS 8.1 rules win under Windows 98 where it declares no Windows behavior; Windows 98 Find File becomes Windows 95/98 "Find Files or Folders" (Start ▸ Find ▸ Files or Folders…, F3). That is IN PROGRESS in the finder track (feat/fr-int-finder, finder-round5, 5 commits beyond eb2673170) and is added as a new open criterion. Criteria 1 and 3 done; criterion 2 (example app) is the owner's.

### 2026-12-03T00:47:04.521Z - 2026-12-03 fix round (finder round 5, merged as 1547e2989): Windows 98's Find: All Files for Find File under the Windows 98 package (df987b5c5), the 8.5 list's header clicks, last column and kept layout, Date & Time dialog groups (a04cc58a2), art key, window class and vocabulary (68e89cba8), barrel (804ef1188), browser-check pins (435ba8501). Production checks pass in Chromium and Firefox under Platinum, System 7 and Windows 98; full suite 15819/15820 (one load timeout). Findings standing: 1 Important (Stop throws away every item found so far, shows 0 file(s) found and Monitoring New Items, and a later tree change finishes the stopped search), 10 Minor (All Files' pages overlap the tab control; F3 in My Computer or Control Panel opens the browser's find; stale AGENT-REFERENCE; no sort indicator after a header click; two items on access key C; several entry points untested; date-by-width test passes only in UTC; docs made untrue). Both lenses CHANGES_REQUIRED. Windows 98 behavior is by ruling (56-64), not observed; Last accessed dimmed, Save Search/Results and Find Computer left out. The Windows 98 criterion stays open. Also left standing: Easy Open dialog 437x266 against 8.1's 437x278 (check-list-geometry fails one check).

### 2026-12-03T04:25:14.115Z - 2026-12-03 fix round (finder round 6, merged as 99c2bc43d; integration branch now a185ecb1b): f0b826441 (Stop keeps what Find: All Files found; F3 in My Computer opens Find; the list's sort indicator, menus and Alt+Enter/Alt double-click Properties), daa21b876 (every Windows 98 page's controls stay inside the tab control), 911044948 (date-by-width test pinned to UTC), cdeab902c (docs: Stop, F3, sort, fillLastColumn, art key count, Start's Find...), e3f2ee4d5 (the results list was unbounded: it now scrolls inside its window; at 30,000 results a row click went from 28.6 s plus a page crash to 0.35 s), 78dc43a46 (a minimized Find window stays hidden), and, from window chrome round 4, 93a77566c (Platinum's Find File laid at its 8.x capture: 472 x 142 without a source, 472 x 172 with the example's). Evidence: bin/check-find-files-geometry.ts 44/44 in Chromium and Firefox under Windows 98 (fails 8 on the old sheets); full suite 15939/15939 on the Finder branch. Reviewers: browser lens CHANGES_REQUIRED, code lens CHANGES_REQUIRED. Findings standing, queued for the next round: Minor live listing re-sorts and redraws the whole result list every 250 ms (Firefox freezes up to 1.8 s per update at 30,000 results); Minor Stop test passes with stop()'s keep-items block deleted; Minor Arrange Icons' table remount and kept sort direction untested; Minor Alt double-click Properties capture untested; Minor geometry check counts a static label as dimmed by its class alone; Minor stale Date-row comment in _FindFiles.scss (55 versus 54); from the chrome track, Important: Find File's example height is still 172, with most new 8.x layout rules lacking a failing test. Criterion 4 (Windows 98 Find Files or Folders, tested) stays open: both lenses still require changes and the Windows 98 behavior is by ruling, not observed. Criterion 2 stays the owner's manual check.

### 2026-12-03T13:09:25.382Z - 2026-12-03 fix round (window chrome round 5, merged into feat/feature-review at a9e556dbd, pushed to #347; full CI gate green: 909 files, 16,004 tests): 61161a464 lets Find File's and the Control Strip panel's widths be least widths, so they widen at a raised UI size (docs 5269a3cc8), on top of e8a340456, which laid Platinum's control panels (Easy Open, Date & Time, Appearance Manager) from their 8.x sizes so they follow the UI size, and 8b48b5526, which made Easy Open's dialog text test read the UI size's whole-pixel line. Owner rulings: Find File with a search source stays 472 x 172; Easy Open 402 wide. Still open for next round: Easy Open's grid lacks failing tests, and some panels clip or overlap text at UI size 18-24. Finder round 7 (Find: All Files listed in batches, fd716b980, 7e7904880, af0f292b5) is NOT merged: its new ClassicyTable appending sort has an Important defect (it merges under a changed TanStack auto comparator), fixed next round before merging. No criterion changed state; the Windows 98 criterion and the manual criterion stay open.

### 2026-12-03T14:57:23.018Z - Finder rounds 7 and 8 merged into feat/feature-review (PR #347) at 5ea2e2273. Round 7 makes long Find: All Files searches fast (rows append incrementally, listing in batches; on a 30,000-item search the longest pause fell from 974 ms to 232 ms in Chromium and from 1.8 s to 364 ms in Firefox). Round 8 fixes ClassicyTable's appending sort so appended rows merge only under the comparison they were sorted with (TanStack's auto comparator changes as a table grows past 10 rows; the table now re-sorts in full when it does), and pins Find's incremental rows and listing batch with Find-level tests. Both review lenses approved; the Finder track is closed. Full check green: 914 test files, 16,037 tests, lint, type checks, both builds.

### 2026-12-04T13:37:19.176Z - 2026-12-04: final review fixes (PR #347, 0dc8f6c5c): Windows 98's Find no longer sends typed search names or chosen paths to analytics (ClassicyComboBox private); Find File's window no longer changes height when switching to Search Internet. Open: the owner's manual check and the Windows 98 verify criterion.

### 2026-12-12T18:38:39.678Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560). Criterion 4 checked on the tests' evidence (FindFilesOrFolders.commands.test.tsx: Start ▸ Find ▸ Files or Folders and F3 in My Computer; FindFilesOrFolders.test.tsx: F3 from the desktop); criterion 2 on the owner's word.
