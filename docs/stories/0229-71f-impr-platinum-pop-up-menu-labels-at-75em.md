---
id: 0229-71f
title: Platinum pop-up menu labels at .75em, as the closed control's item
purpose: 'Owner request (2026-12-02): make .classicyPopUpMenuListItemLabel in Platinum .75em, like the selected item when the menu is not dropped down.'
type: impr
status: complete
priority: "3"
effort: XS
created: "2026-12-02T22:17:56.000Z"
updated: "2026-12-02T23:00:00.000Z"
started: "2026-12-02T22:17:56.000Z"
completed: "2026-12-02T22:20:15.000Z"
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
---

# Platinum pop-up menu labels at .75em, as the closed control's item

## Problem Statement

The closed pop-up menu draws its current item at `.75em` (10.5px at the
default 14px), but the open list is a portal into the desktop and its labels
took the desktop's 14px.

**Impact:** Opening a pop-up menu enlarged its text.

## Steps

### 1: The label's size

Platinum's `_PopUpMenu.scss` sets `.classicyPopUpMenuListItemLabel` to
`font-size: .75em`. ComboBox shares the list markup and portal, so its open
list follows (10.5px, below its 13.33px field); no class tells the two lists
apart. The check gutter, icons and group headers are unchanged.

## Acceptance Criteria

- [x] `platinum.css.test.ts` pins the rule; [MANUAL] in Chromium, `Controls/PopUpMenu` Default's open labels measure 10.5px, as its closed item.
- [ ] Owner decision: whether ComboBox's list keeps 14px (would need a core class distinguishing the two lists).

## Files

- `packages/appearance/platinum/src/styles/components/_PopUpMenu.scss` - rule
- `packages/appearance/platinum/src/styles/platinum.css.test.ts` - test

## Work Log

- 2026-12-02: PR #351 merged.
