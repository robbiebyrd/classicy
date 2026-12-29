---
id: 0312-yd1
title: 'Core parts 2.1: The pop-up window kind'
purpose: 'A window can be of the kind pop-up: it has the class `classicyWindowPopup` under a package that draws one, is a document window under any other, and its record in the store says which.'
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:31.987Z"
updated: "2026-12-29T14:18:39.598Z"
started: "2026-12-29T13:21:18.024Z"
completed: "2026-12-29T14:18:39.598Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 46
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts
      - src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx
      - src/Appearance/vocabulary/ClassicyVocabulary.json
      - src/index.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx
      - src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts
      - src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarTasks.internal.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.collapseAll.test.tsx
  stories:
    - ["0310-ihs", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.1"]]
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

# Core parts 2.1: The pop-up window kind

## Problem Statement

`windowType` is `"document"` or `"utility"`. The pop-up window needs a third value, an effective kind that depends on the active package, a root class, a record that follows the kind when it changes, and a collapse-all that leaves it alone.

This story is section 2.1 of implementation plan `0028-rsw` ("The pop-up window kind"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The rest of phase 2 has nothing to hang its behavior on, and an app that asked for a pop-up window under System 7 or Windows 98 would get something those packages cannot draw.

## Steps

### 1: Write the failing tests

`ClassicyWindowKind.test.ts`: `it("is a pop-up window only under a package that draws one")`: `classicyWindowKind("popup", { window: { popup: true } })` is `"popup"`; with `{ window: {} }` and with `{ window: { popup: false } }` it is `"document"`; `classicyWindowKind("utility", { window: { popup: true } })` is `"utility"`; `classicyWindowKind(undefined, { window: { popup: true } })` is `"document"`. The full text is Step 1 of plan `0028-rsw`, section 2.1.

### 2: Run them and see them fail

Expected: FAIL, `ClassicyWindowKind.ts` does not exist. The full text is Step 2 of plan `0028-rsw`, section 2.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts`

### 3: Add the kind

Write `ClassicyWindowKind.ts`. The full text is Step 3 of plan `0028-rsw`, section 2.1. Command: `pnpm generate-barrels`

### 4: Keep the record's kind in step

In the reducer's `ClassicyWindowOpen`, the branch for a record that exists writes `windowType` with the flags when the action's value passes `isClassicyWindowType`. The full text is Step 4 of plan `0028-rsw`, section 2.1.

### 5: Run the tests and the type check

Expected: PASS; `tsc` prints nothing; the generator's check exits 0. The full text is Step 5 of plan `0028-rsw`, section 2.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts src/SystemFolder/SystemResources/Taskbar src/Appearance/vocabulary && pnpm exec tsc --noEmit -p . && node bin/generate-vocabulary.ts --check`

### 6: Commit

Message: `feat(window): the pop-up window kind`. The full text is Step 6 of plan `0028-rsw`, section 2.1. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts src/Appearance/vocabulary src/index.ts src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarTasks.internal.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.collapseAll.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts
- [x] A window can be of the kind pop-up: it has the class `classicyWindowPopup` under a package that draws one, is a document window under any other, and its record in the store says which.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 2.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.ts` - New: The three window kinds and the effective kind under a layout.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal.ts` - Changed: The registry entry's kind, widened.
- `src/SystemFolder/ControlPanels/AppManager/ClassicyAppManager.ts` - Changed: The store record's window kind, widened.
- `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarTasks.internal.tsx` - Changed: The taskbar's question whether a window is secondary: its kind parameter, widened.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext.tsx` - Changed: The window reducer: a window that registers again writes its kind.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/index.ts` - Changed: The package's barrel, generated.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowKind.test.ts` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.popup.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.collapseAll.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Desktop/ClassicyWindowEventHandler.test.ts` - Tests

## Work Log

### 2026-12-29T14:18:37.008Z - Built the pop-up window kind in commit 8cc919860109995b709af124558b7ce4876f74b6 (feat/core-parts-popup, 12 files): ClassicyWindowKind.ts, the widened types, the effective kind in ClassicyWindow with the class classicyWindowPopup, the record written again when the kind changes, collapse-all skipping pop-up windows, and the vocabulary part Popup. Failing first: 4 files failed, 7 tests failed and 104 passed; after: 113 passed in the same files, 1906 passed in step 5's run, tsc and the vocabulary check exit 0. Deviations: one effect does both the first and the repeated registration; the popup test finds the root in the document because a modal is drawn in a portal, so its modal test first failed on a null root. Checked in the example app in headless Chromium with a copy of Platinum that sets window.popup and the prop added to the Finder's window in the served module only; collapse-all was not driven in the browser.
