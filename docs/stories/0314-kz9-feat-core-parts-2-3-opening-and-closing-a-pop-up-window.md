---
id: 0314-kz9
title: 'Core parts 2.3: Opening and closing a pop-up window'
purpose: A click on a pop-up window's tab opens and closes it, and an open one closes by itself when it is no longer the front window of the front app.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:06:35.111Z"
updated: "2026-12-29T06:06:35.111Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 48
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
  stories:
    - ["0313-nph", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.3"]]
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

# Core parts 2.3: Opening and closing a pop-up window

## Problem Statement

Nothing opens or closes a pop-up window: it has no collapse box, and a window does not collapse when it loses the front. The tab needs a click that toggles the collapsed state, told apart from a drag, and the window needs to close when it leaves the front.

This story is section 2.3 of implementation plan `0028-rsw` ("Opening and closing a pop-up window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A pop-up window would stay open over the desktop, or could not be opened at all.

## Steps

### 1: Write the failing tests

In `ClassicyWindow.popup.test.tsx`, under the layout with the key. The full text is Step 1 of plan `0028-rsw`, section 2.3.

### 2: Run them and see them fail

Expected: FAIL: a click on the title dispatches neither action, and losing the front collapses nothing. The full text is Step 2 of plan `0028-rsw`, section 2.3. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

### 3: Toggle on a click of the tab

A ref, `tabPressRef`, is set in `onTitleMouseDown` for `kind === "popup"` and cleared in both release paths (`stopChangeWindow` and the document's release handler). The full text is Step 3 of plan `0028-rsw`, section 2.3.

### 4: Close when it leaves the front

An effect on `kind`, `ws.collapsed`, `ws.focused` and the app's front state (the value the root's `classicyWindowActiveApp` class is drawn from): when `kind === "popup"`, the window is not collapsed, a move of it is not under way, and it is not the focused window of the front app, call `setCollapse(true)`. The full text is Step 4 of plan `0028-rsw`, section 2.3.

### 5: Run the tests

Expected: PASS, with every other test of the folder. The full text is Step 5 of plan `0028-rsw`, section 2.3. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 6: Commit

Message: `feat(window): a pop-up window opens and closes by its tab and closes when it leaves the front`. The full text is Step 6 of plan `0028-rsw`, section 2.3. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
- [ ] A click on a pop-up window's tab opens and closes it, and an open one closes by itself when it is no longer the front window of the front app.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 2.3 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log
