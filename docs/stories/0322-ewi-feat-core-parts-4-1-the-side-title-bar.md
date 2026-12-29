---
id: 0322-ewi
title: 'Core parts 4.1: The side title bar'
purpose: A utility window can have its title bar down its left side, with the layout the Application Switcher's horizontal palette has, under a package that draws one.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:06:47.084Z"
updated: "2026-12-29T06:48:29.440Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 56
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.scss
      - src/Appearance/vocabulary/ClassicyVocabulary.json
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts
      - src/Appearance/vocabulary/ClassicyCascade.repo.test.ts
  stories:
    - ["0310-ihs", "depends"]
  plans:
    - ["0028-rsw", "included", ["4.1"]]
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

# Core parts 4.1: The side title bar

## Problem Statement

Only the Application Switcher's palette has a bar down its side, through rules in its own sheet keyed on its own class. Any utility window needs the choice: a prop, a class and the same rules in the window's sheet.

This story is section 4.1 of implementation plan `0028-rsw` ("The side title bar"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A scheme's side-titled utility window has nothing to be converted onto, and an app cannot have a palette titled down its side.

## Steps

### 1: Write the failing tests

`ClassicyWindow.sideTitleBar.test.tsx`, a new file with the mocks of `ClassicyWindow.utility.test.tsx` and the layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (the default layout with `window.sideTitleBar: true` added; import Platinum's sound pack as that file does, and look for a modal window in `document`, not in the render's container: it is portaled). The full text is Step 1 of plan `0028-rsw`, section 4.1.

### 2: Run them and see them fail

Expected: FAIL: the root never has the class and the sheet has no rule for it. The full text is Step 2 of plan `0028-rsw`, section 4.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts`

### 3: Add the prop and the class

The prop with its doc comment (what it is, that only a utility window reads it, and that a package without `window.sideTitleBar` draws the bar on top). The full text is Step 3 of plan `0028-rsw`, section 4.1.

### 4: Write the rules and list the class

In `ClassicyWindow.scss`, after the utility window's rules: the declarations `ClassicyApplicationSwitcher.scss` has under `.classicyWindow.classicyWindowUtility.classicyApplicationSwitcherHorizontal` and under that selector's collapsed state, copied with their comments under the new selector. The full text is Step 4 of plan `0028-rsw`, section 4.1. Command: `node bin/generate-vocabulary.ts --check`

### 5: Run the tests

Expected: PASS, the new files, every other test of the folder and the vocabulary's tests; the generator's check exits 0. The full text is Step 5 of plan `0028-rsw`, section 4.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/Appearance/vocabulary && node bin/generate-vocabulary.ts --check`

### 6: Commit

Message: `feat(window): a utility window with its title bar down the left side`. The full text is Step 6 of plan `0028-rsw`, section 4.1. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts src/Appearance/vocabulary`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts
- [ ] A utility window can have its title bar down its left side, with the layout the Application Switcher's horizontal palette has, under a package that draws one.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 4.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts` - Changed: The cascade guard's list of ties that never meet: the side bar's in, the palette's out.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts` - Tests

## Work Log
