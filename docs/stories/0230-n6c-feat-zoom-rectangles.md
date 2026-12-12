---
id: 0230-n6c
title: Zoom rectangles when a window opens from an icon and closes back to it
purpose: Show where a window came from, with the Finder's zooming outline rectangles.
type: feat
status: complete
priority: "4"
effort: M
created: "2026-11-24T05:14:37.937Z"
updated: "2026-12-12T18:38:28.978Z"
started: "2026-11-24T12:53:49.627Z"
completed: "2026-12-12T18:37:52.907Z"
tags:
  - windows
  - animation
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
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx
      - src/SystemFolder/SystemResources/File/ClassicyFileBrowserViewIcons.tsx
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

# Zoom rectangles when a window opens from an icon and closes back to it

## Problem Statement

When the Mac OS Finder opens a folder or application from an icon, a series of outline rectangles zooms from the icon out to the new window, and back to the icon when the window closes. It tells the user where a window came from and where it went. Classicy's windows appear and disappear without it.

react-ui-os animates its windows (a scale-and-fade open and a genie to the dock). The period equivalent is the zoom rectangles.

**Impact:** A fidelity gap that users of the real system notice.

## Steps

### 1: Measure the reference

From a recording of Mac OS 8.1 in an emulator, record the number of rectangles, the timing, the rectangle style, and which actions animate (opening from an icon, closing back to a visible icon, others). Record the measured values and their source in the work log; do not tune by feel.

### 2: Carry the source rectangle

Let an open record where it came from: an optional source rectangle on the open path from desktop icons and Finder items, so the animation knows the icon's box.

### 3: Draw the rectangles

A body-level overlay draws the rectangles at the measured steps, and the window appears when they end. Users who prefer reduced motion see no animation.

### 4: Per-package control

Each Appearance Package turns the animation on or off and draws the rectangle's look in its stylesheet; Platinum is on, and System 7 follows its own reference.

### 5: Test

Tests with fake timers for the timing, reduced motion, and an open with no source rectangle (no animation).

## Acceptance Criteria

- [x] The work log records the measured rectangle count, timing and style, with the source of the measurement.
- [x] VERIFY: Tests cover the timing, reduced motion and the missing source rectangle.
- [x] [MANUAL] Opening a folder from a desktop icon and from a Finder window shows the rectangles zooming to the window, and closing zooms them back, under Platinum, in Chromium and Firefox.
- [x] `docs/AGENT-REFERENCE.md` documents the animation and the package control.

## Files

- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx` - Pass the icon's rectangle when opening from the desktop.
- `src/SystemFolder/SystemResources/File/ClassicyFileBrowserViewIcons.tsx` - Pass the icon's rectangle when opening from Finder.
- `docs/AGENT-REFERENCE.md` - The animation and the package control.

## Work Log

### 2026-11-24T15:39:32.276Z - Research (measured reference): Infinite Mac running Mac OS 8.1 and System 7.5, driven by Playwright; every 60 Hz frame of the emulator canvas captured and the rectangles measured by frame diffs. Documented source: Apple patent US5754178, reproducing the Drag Manager's ZoomRects reference (gray dithered rectangles, at most one step per tick, kZoomAccelerate); Apple's ZoomRecter sample uses the same scheme with a trail of 4. Path: 11 steps from the icon's box to the window's, each 1.4x the last; open ends at the window's content area, close starts from the whole frame. Mac OS 8.1: the 6 steps nearest the window, one per tick, all kept, then the window (about 100 ms); close is the same in reverse after the window is erased; pen 2 px 50% gray checker in XOR. System 7.5: all 11 steps, 4 on screen at a time (about 183 ms); pen 1 px. When: double-click, File > Open and contextual Open zoom alike; close zooms to the nearest enclosing visible icon; Option-click Close All erases all and zooms only the clicked window; app launch zooms to the whole screen; a document open into a running app, quit, and reopening an open folder draw none. Captures: packages/appearance/platinum/resources/screenshots/zoom-rects/ (mac-os-8.1/, system-7.5/, each with frames.txt).

### 2026-11-24T15:39:35.096Z - Implemented on feat/fr-finder-pointer: 9b3c3ec91, bb036b290; review (I-1 click during zoom fell through, I-2 opt-in per package, M-2 content-area target; 7 minors) -> round 1: 143bda846, 52f51058b, 7f17783c9 (captures); re-review APPROVED (0228's selection-rectangle stories AE 0); N-1: 7cf42a067 (57 surplus frames dropped, all 17 capture folders cited). CI five pass at 143bda846 (9311 tests). Criterion 3 (manual) is the owner's.

### 2026-12-02T22:33:18.772Z - 2026-12-02 status sync (ledger and git). Since Nov 24: opus review CHANGES REQUIRED (I-1 click during zoom, I-2 opt-in per package, M-2 content-area target) fixed in 143bda846, 52f51058b, 7f17783c9; re-review APPROVED (0228's 8 selection-rectangle stories AE 0 vs e6beca09f), N-1 7cf42a067 trimmed 57 capture files. Research recorded in the work log earlier (8.1 six steps of an 11-step 1.4x path, about 100 ms, 2 px dotted XOR; 7.5 all 11, about 183 ms, 1 px; US5754178). Merged as Integration C (2a6bd9ce4; zoomRects knobs on the core floor, n3 pointer-events test 4c3583c8a), then through the later merges to 44aa5afaf; window core track later added B2 (zoom rects end at the whole window) in the core rounds merged as 9672e6533. Criteria 1, 2, 4 done; criterion 3 (open/close folder zoom under Platinum, Chromium and Firefox) is the owner's. In flight: core round 6 (feat/fr-int-window-core, 4 commits beyond eb2673170) for the window-core wave; nothing story-specific.

### 2026-12-03T00:47:24.777Z - Correction to the 2026-12-02 status sync, which said "window core track later added B2 (zoom rects end at the whole window) in the core rounds merged as 9672e6533": unconfirmed. Commit 9672e6533 was not verified to contain that work, so the claim that B2's zoom-rect change landed there stands unverified until the commit is checked.

### 2026-12-12T18:38:28.978Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
