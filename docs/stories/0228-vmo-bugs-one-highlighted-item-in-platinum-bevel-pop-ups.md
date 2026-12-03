---
id: 0228-vmo
title: One highlighted item in Platinum's bevel pop-up menus
purpose: 'Found in this session''s review (2026-12-02): with the keyboard on one item and the pointer resting on another, a Platinum bevel pop-up highlighted both.'
type: bugs
status: complete
priority: "3"
effort: S
created: "2026-12-02T19:57:44.000Z"
updated: "2026-12-02T23:00:00.000Z"
started: "2026-12-02T19:57:44.000Z"
completed: "2026-12-02T22:02:54.000Z"
tags: []
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links: {}
progress:
  "1":
    status: complete
  "2":
    status: complete
---

# One highlighted item in Platinum's bevel pop-up menus

## Problem Statement

Platinum draws a bevel pop-up's keyboard item with `:focus-visible` and the
pointer's with `:hover`, and nothing reconciled them, so two items lit at
once. Mac OS 8 highlights the one item the user is choosing (HIGOS8 Ch.4,
"Menus").

**Impact:** The menu showed two current items.

## Steps

### 1: The pointer's item while the pointer is over the pop-up

`_BevelButton.scss`: while the pointer is over the pop-up, an item focused
but not hovered (and not open on its submenu) shows plain.

### 2: The keyboard's item after an arrow key

Sourcery's review of PR #350: step 1 alone hid the keyboard's item when an
arrow moved focus under a resting pointer. `ClassicyBevelButtonPopup` now
carries the `focused` state from an arrow key (its own walk, the walk from
outside, `focusFirstItem`) until the pointer itself moves (a re-dispatch over
a resting pointer does not count), and Platinum has two rules: pointer moved
last, the focused item shows plain; arrows moved last, the hovered item
drops its highlight, as the base sheet does for a menu's own keyboard
tracking. No other package styles the state on the pop-up.

## Acceptance Criteria

- [x] A component test pins the `focused` state's set and clear; `platinum.css.test.ts` pins both rules after the focus highlight.
- [x] [MANUAL] In Chromium (Storybook `Controls/BevelButton` PopupVertical), one item is lit at every step: the pointer's, the keyboard's after each arrow, the pointer's again once it moves.

## Files

- `src/SystemFolder/SystemResources/BevelButton/ClassicyBevelButtonPopup.tsx` - `focused` state
- `packages/appearance/platinum/src/styles/components/_BevelButton.scss` - rules
- `src/SystemFolder/SystemResources/BevelButton/ClassicyBevelButton.popup.test.tsx`, `packages/appearance/platinum/src/styles/platinum.css.test.ts` - tests
- `docs/RELEASE-NOTES-3.9.md` - notes

## Work Log

- 2026-12-02: PR #350 merged with both steps; released in 3.10.0.
