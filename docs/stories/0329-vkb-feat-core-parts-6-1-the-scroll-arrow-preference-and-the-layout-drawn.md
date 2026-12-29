---
id: 0329-vkb
title: 'Core parts 6.1: The scroll arrow preference and the layout drawn'
purpose: The person's scroll arrow choice is one of three layouts, kept in step with Smart Scrolling in both directions, and one function gives the layout drawn under a package.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T06:06:58.257Z"
updated: "2026-12-29T13:21:48.564Z"
started: "2026-12-29T13:21:48.564Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 63
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts
      - src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx
      - src/index.ts
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts
      - src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts
      - src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts
  stories:
    - ["0310-ihs", "depends"]
  plans:
    - ["0028-rsw", "included", ["6.1"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 6.1: The scroll arrow preference and the layout drawn

## Problem Statement

The store has a boolean, `smartScrolling`, for two arrow layouts. A third layout needs a preference of three names, an action that sets it, the old boolean and action kept working, and a rule for a choice the active package does not draw.

This story is section 6.1 of implementation plan `0028-rsw` ("The scroll arrow preference and the layout drawn"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A pair of arrows at each end could not be chosen, and a saved state or a host that reads the boolean could break if it were replaced.

## Steps

### 1: Write the failing tests

`ClassicyScrollArrows.test.ts`. The full text is Step 1 of plan `0028-rsw`, section 6.1.

### 2: Run them and see them fail

Expected: FAIL, `ClassicyScrollArrows.ts` does not exist and the reducer has no case for the action. The full text is Step 2 of plan `0028-rsw`, section 6.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts`

### 3: Add the field, the predicate and the action

The field in `ClassicyAppearance.ts` beside `smartScrolling`, with a doc comment of the same kind (a global preference, not a theme's; absent in a state saved before it, when `smartScrolling` decides). The full text is Step 3 of plan `0028-rsw`, section 6.1.

### 4: Write the two functions and export them

`ClassicyScrollArrows.ts` holds no React. The full text is Step 4 of plan `0028-rsw`, section 6.1. Command: `pnpm generate-barrels`

### 5: Run the tests and the type check

Expected: PASS; `tsc` prints nothing. The full text is Step 5 of plan `0028-rsw`, section 6.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/SystemFolder/ControlPanels/AppManager src/SystemFolder/ControlPanels/AppearanceManager && pnpm exec tsc --noEmit -p .`

### 6: Commit

Message: `feat(desktop): a scroll arrow preference of three layouts`. The full text is Step 6 of plan `0028-rsw`, section 6.1. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts src/index.ts src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts
- [ ] The person's scroll arrow choice is one of three layouts, kept in step with Smart Scrolling in both directions, and one function gives the layout drawn under a package.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 6.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.ts` - New: The person's arrow choice and the layout drawn under a package.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows.test.ts` - New: The tests of section 6.1.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.scrollArrows.test.ts` - New: The tests of section 6.1.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.ts` - Changed: The appearance state: the `scrollArrows` preference.
- `src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.ts` - Changed: The predicate of the scroll arrow action.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx` - Changed: The desktop reducer: the scroll arrow action, and Smart Scrolling kept in step.
- `src/index.ts` - Changed: The package's barrel, generated.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.smartScrolling.test.ts` - Tests
- `src/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates.test.ts` - Tests
- `src/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust.test.ts` - Tests

## Work Log
