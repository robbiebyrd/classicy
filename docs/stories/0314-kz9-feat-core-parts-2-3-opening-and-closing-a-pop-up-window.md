---
id: 0314-kz9
title: 'Core parts 2.3: Opening and closing a pop-up window'
purpose: A click on a pop-up window's tab opens and closes it, and an open one closes by itself when it is no longer the front window of the front app.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:35.111Z"
updated: "2026-12-29T15:25:08.851Z"
started: "2026-12-29T14:26:04.058Z"
completed: "2026-12-29T15:25:08.851Z"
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
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
  "5":
    status: complete
  "6":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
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

A ref, `tabPressRef`, is set in `onTitleMouseDown` for `kind === "popup"`, only for `e.button === 0` without `ctrlKey` (the handler runs for every button), and cleared in both release paths (`stopChangeWindow` and the document's release handler). The full text is Step 3 of plan `0028-rsw`, section 2.3.

### 4: Close when it leaves the front

The full text is Step 4 of plan `0028-rsw`, section 2.3.

### 5: Run the tests

Expected: PASS, with every other test of the folder. The full text is Step 5 of plan `0028-rsw`, section 2.3. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window`

### 6: Commit

Message: `feat(window): a pop-up window opens and closes by its tab and closes when it leaves the front`. The full text is Step 6 of plan `0028-rsw`, section 2.3. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
- [x] A click on a pop-up window's tab opens and closes it, and an open one closes by itself when it is no longer the front window of the front app.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.3 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests

## Work Log

### 2026-12-29T15:25:07.500Z - 2.3 built in eede74f6c: a plain press on a pop-up window's tab that ends on the tab without a drag calls `setCollapse(!collapsed)`, whatever `collapsable` says, and an effect closes an open pop-up window that is not the focused window of the front app (it waits for the record and for a move to end). Tests: 9 of 39 failed first (8 for the stated reason, 1 on a test helper since corrected), then 39 passed; Window folder 1172 passed with --testTimeout=60000; tsc exit 0. Deviations: 2.1's collapse-all test changed, since the Option-click brings the clicked window forward and so closes the pop-up window; the press is also cleared by Escape; the effect also runs when `ws.dragging` changes; the test file's store mock can pass through to the real store; five extra kinds of test. Seen in the example app: a closed tab at the Finder's default left (50) lies under the Control Strip and cannot be clicked there; a slid closed tab went from left 600 to 660 and stored top 878.
