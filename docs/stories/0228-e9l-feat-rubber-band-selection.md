---
id: 0228-e9l
title: Rubber-band selection on the desktop and in Finder's icon view
purpose: Let users select several icons by dragging a selection rectangle, as in the Mac OS 8 Finder.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-11-24T05:14:31.495Z"
updated: "2026-12-12T18:38:23.924Z"
started: "2026-11-24T05:22:03.406Z"
completed: "2026-12-12T18:37:46.090Z"
tags:
  - finder
  - desktop
  - selection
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
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktopKeyNav.ts
      - src/SystemFolder/SystemResources/File/ClassicyFileBrowserViewIcons.tsx
      - src/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal.ts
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

# Rubber-band selection on the desktop and in Finder's icon view

## Problem Statement

In the Mac OS 8 Finder, dragging from empty space on the desktop or in an icon-view window draws a dotted selection rectangle. Every icon it touches is selected as the rectangle grows, and Shift adds to the selection. Classicy selects only by click, Shift-click and the keyboard (`ClassicyDesktopKeyNav.ts`), so selecting many icons takes many clicks.

react-ui-os selects desktop icons this way: a 4 px start threshold, touching counts, a modifier adds, and Escape cancels.

**Impact:** The most visible Finder behavior that Classicy still lacks.

## Steps

### 1: Research the reference

Record from Mac OS 8: the start threshold, whether touching or containing selects, what Shift and Command do, whether list view supports it, scrolling when the pointer passes a window's edge, and how the rectangle looks. Cite captures or documentation in the work log.

### 2: Write the shared hook

`useClassicyMarqueeSelection.internal.ts`: a press on empty space past the threshold starts it, and the icons' shape-and-label boxes are hit-tested as the rectangle changes (reuse the drag outline's geometry). Modifiers work per the research. Release ends it, Escape cancels and restores the previous selection, and `onClassicyPointerStreamLost` ends it.

### 3: Wire it in

Use it on the desktop (`ClassicyDesktop.tsx`) and in the file browser's icon view (`ClassicyFileBrowserViewIcons.tsx`), and in list view if the reference has it, with scrolling inside windows.

### 4: Draw the rectangle per package

A `data-classicy-part="selection-marquee"` element drawn by Platinum and System 7 in their stylesheets, using theme tokens and passing the pixel and color gates. Add the part to the vocabulary.

### 5: Test

Unit tests, plus parity shots of the rectangle where the parity tooling covers it.

## Acceptance Criteria

- [x] VERIFY: Tests cover the threshold, the selected set, the modifiers, Escape restoring the old selection, a lost pointer stream, and scrolling inside a window.
- [x] VERIFY: A press on an icon still drags the icon rather than starting a selection (the existing drag-and-drop tests pass unchanged).
- [x] [MANUAL] Dragging across desktop icons and across a Finder icon-view window selects the touched icons, under Platinum and System 7, in Chromium and Firefox.
- [x] `docs/AGENT-REFERENCE.md` documents the behavior and the new part.

## Files

- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx` - Rubber-band selection on the desktop.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopKeyNav.ts` - Keep keyboard selection consistent with the new selection.
- `src/SystemFolder/SystemResources/File/ClassicyFileBrowserViewIcons.tsx` - Rubber-band selection in icon view.
- `src/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal.ts` - End the selection when the pointer stream is lost.
- `docs/AGENT-REFERENCE.md` - The behavior and the `selection-marquee` part.

## Work Log

### 2026-11-24T12:53:45.372Z - Implemented on feat/fr-finder-pointer: d887162d4, 0a61ca784. Review (I1 list-view click swallow, I2 clip-edge line, I3 icon-view group drag; 12 minors) -> round 1: 267ef3822, 2cc53cfb2, 513934fb8 (Select All a native ⌘A), 50c7c31c2, 6e8b3c3ab (also fixed Firefox icon drags, broken on main). Re-review (first attempt stalled and was stopped; retry APPROVED; the 102-pixel parity difference traced to background-attachment: fixed and is not a regression) -> round 2: efb824685, 59b29b612, e6694382b, e9897d3c4, f1d00ef59 (arrow keys and Tab per 8.1). Re-review 2: keyboard trap (WCAG 2.2 SC 2.1.2) from the Tab wrap -> round 3: cb78bd0c3 (Tab leaves the icons at the ends; documented deviation from 8.1), 2b08dbc42, e6beca09f; controller read K1 and re-ran the Desktop suites (832 pass). CI five pass at e6beca09f (9259 tests). Rulings: Escape cancels (deviation from 8.1, consistent with Classicy's gestures); 2 px threshold measured on 8.1; RGB inversion exact only in black and white. Criterion 3 (manual) is the owner's.

### 2026-12-02T22:33:07.456Z - 2026-12-02 status sync (ledger and git). Since Nov 24: opus review rounds (I1 list-view click, I2 clip line, I3 icon-view group drag; re-review APPROVED with parity explained; K1 WCAG 2.1.2 keyboard trap fixed by Tab/Shift-Tab leaving icons at the last/first name; minors) through cb78bd0c3, 2b08dbc42, e6beca09f; arrows and Tab per 8.1 (f1d00ef59). Merged as Integration C (2a6bd9ce4, 4c3583c8a, d83b49e2c; selectionMarquee knobs on the core floor), list-view marquee real-browser fix 055807710 with bin/check-list-view-marquee.ts (b1a9f3801, Chromium 8/8 and Firefox 8/8), and carried through 9672e6533, a7ad6c2a0, 6fa0e4fe1, b2a985c66 (finder track: onSelectionTouch ruling), bf379b765, dee9cffc0, eb2673170, 44aa5afaf. Owner note for the PR: desktop bare click empties only the desktop selection (departs from 8.1's single selection). Criteria 1, 2, 4 done; criterion 3 (drag-select in the example, Platinum and System 7, Chromium and Firefox) is the owner's. Nothing in flight on this story.

### 2026-12-12T18:38:23.924Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
