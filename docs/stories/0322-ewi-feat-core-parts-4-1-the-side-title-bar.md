---
id: 0322-ewi
title: 'Core parts 4.1: The side title bar'
purpose: A utility window can have its title bar down its left side, with the layout the Application Switcher's horizontal palette has, under a package that draws one.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:47.084Z"
updated: "2026-12-29T14:38:56.254Z"
started: "2026-12-29T13:21:28.120Z"
completed: "2026-12-29T14:38:56.254Z"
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

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts
- [x] A utility window can have its title bar down its left side, with the layout the Application Switcher's horizontal palette has, under a package that draws one.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 4.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts` - Changed: The cascade guard's list of ties that never meet: the side bar's in, the palette's out.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.sideTitleBar.scss.test.ts` - Tests

## Work Log

### 2026-12-29T14:38:55.329Z - 4.1 built in 24e8be761: ClassicyWindow's titleBarSide prop, the class classicyWindowUtilitySide under window.sideTitleBar, its layout and collapsed state in ClassicyWindow.scss, UtilitySide in the vocabulary and four ties in the cascade guard. New tests: 8 failed and 4 passed before, 12 passed after. Window folder and vocabulary: 1436 passed and 3 timed out under server load; the two files concerned pass with 60 s timeouts (30 of 30). src/Appearance, the Application Switcher and the repo guards: 3946 passed, with the same longer timeouts. Measured in Chromium on a 300x200 window: core sheet alone, bar 11x200 and contents 289x200; collapsed under Platinum, root 18x204, expanded again from its collapse box. Under Platinum the bar is 10x10 until 4.3 moves its rules. Deviations: copied comments reworded; collapsed rule placed with the sheet's other states. After review: 4.1 review fixes, commit 68b15305b: a collapsed side-titled window keeps the height it has open. A content-sized one measures its open height when it is shaded (browser: 400x78 open, 18x78 collapsed, was 18x402; the same after a reload while collapsed). The height cap stays while collapsed and only the width cap goes ([300, 600] at y 292 in a 700 viewport: bottom 876 open and collapsed; after a reload 404 high, bottom 696, both). Deviations: the frame reach is also measured for a window first drawn collapsed, and the whole-pixel fraction is added to the measured height. Six tests added; section validation 20 passed, Window folder and vocabulary 1456 passed at 60 s timeouts.
