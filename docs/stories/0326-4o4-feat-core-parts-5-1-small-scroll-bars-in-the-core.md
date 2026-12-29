---
id: 0326-4o4
title: 'Core parts 5.1: Small scroll bars in the core'
purpose: A utility window's scroll bars are small by default, any window or scroll area can ask for small bars, and small is inherited by what is inside, under a package that draws them.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:06:53.909Z"
updated: "2026-12-29T06:06:53.909Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 60
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.scss
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx
      - src/Appearance/vocabulary/ClassicyVocabulary.json
      - src/Appearance/vocabulary/ClassicyVocabulary.ts
      - src/Appearance/vocabulary/_vocabulary.scss
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts
  stories:
    - ["0310-ihs", "depends"]
  plans:
    - ["0028-rsw", "included", ["5.1"]]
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

# Core parts 5.1: Small scroll bars in the core

## Problem Statement

The core draws one scroll bar thickness and narrows a utility window's bars by a rule of its own. A package cannot draw a small bar of its own, an app cannot ask for one, and a utility window cannot ask for normal bars.

This story is section 5.1 of implementation plan `0028-rsw` ("Small scroll bars in the core"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A scheme's 22 small forms have nothing to be converted onto, and Platinum cannot draw Mac OS 8.5's 11-pixel bars.

## Steps

### 1: Write the failing tests

`ClassicyWindow.smallBars.test.tsx`, with the mocks of `ClassicyWindow.utility.test.tsx` and the layout set as `ClassicyWindow.scrollbars.test.tsx` sets one (the default layout with `scrollBar.small: true` added). The full text is Step 1 of plan `0028-rsw`, section 5.1.

### 2: Run them and see them fail

Expected: FAIL: neither prop exists and no class is added. The full text is Step 2 of plan `0028-rsw`, section 5.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts`

### 3: Add the props, the context and the classes

Write the context's file. The full text is Step 3 of plan `0028-rsw`, section 5.1.

### 4: Change the core's rule and list the classes

In `ClassicyWindow.scss`, the two declarations that narrow a utility window's bars (`--window-scrollbar-size` and `--window-scrollbar-arrow-size`) move from the utility window's rule into a rule of their own, on the same selector with `:not(.classicyWindowFullScrollBars)` added, placed directly after the rule they came from; the other declarations of that rule stay. The full text is Step 4 of plan `0028-rsw`, section 5.1. Command: `node bin/generate-vocabulary.ts`

### 5: Run the tests

Expected: PASS, with every other test of the two folders and of the vocabulary; the existing test of the windoid's narrower gutter passes with its assertion unchanged. The full text is Step 5 of plan `0028-rsw`, section 5.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/ScrollArea src/Appearance/vocabulary && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`

### 6: Commit

Message: `feat(scroll-area): small scroll bars for utility windows and on request`. The full text is Step 6 of plan `0028-rsw`, section 5.1. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts src/Appearance/vocabulary`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts
- [ ] A utility window's scroll bars are small by default, any window or scroll area can ask for small bars, and small is inherited by what is inside, under a package that draws them.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 5.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts` - New: The context that carries small bars down.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx` - Changed: The scroll area: `smallBars`, its class, and the twin arrows.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/Appearance/vocabulary/ClassicyVocabulary.ts` - Changed: Generated from the input; never edited by hand.
- `src/Appearance/vocabulary/_vocabulary.scss` - Changed: Generated from the input; never edited by hand.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx` - Tests
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts` - Tests

## Work Log
