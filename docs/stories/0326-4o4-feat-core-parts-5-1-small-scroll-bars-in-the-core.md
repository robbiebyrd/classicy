---
id: 0326-4o4
title: 'Core parts 5.1: Small scroll bars in the core'
purpose: A utility window's scroll bars are small by default, any window or scroll area can ask for small bars, and small is inherited by what is inside, under a package that draws them.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:53.909Z"
updated: "2026-12-29T14:47:25.095Z"
started: "2026-12-29T13:21:37.729Z"
completed: "2026-12-29T14:47:25.095Z"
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
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts
  stories:
    - ["0310-ihs", "depends"]
  plans:
    - ["0028-rsw", "included", ["5.1"]]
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

The full text is Step 4 of plan `0028-rsw`, section 5.1. Command: `node bin/generate-vocabulary.ts --check`

### 5: Run the tests

Expected: PASS, with every other test of the two folders and of the vocabulary; the existing test of the windoid's narrower gutter passes with its two expectations unchanged, on the new selector. The full text is Step 5 of plan `0028-rsw`, section 5.1. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/ScrollArea src/Appearance/vocabulary && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`

### 6: Commit

Message: `feat(scroll-area): small scroll bars for utility windows and on request`. The full text is Step 6 of plan `0028-rsw`, section 5.1. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.scss src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts src/Appearance/vocabulary`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts
- [x] A utility window's scroll bars are small by default, any window or scroll area can ask for small bars, and small is inherited by what is inside, under a package that draws them.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 5.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal.ts` - New: The context that carries small bars down.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` - Changed: The window: the pop-up kind and its gestures, the side bar's class, the small bar classes, the zoom direction passed on.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.scss` - Changed: The window's sheet: the tab and corner rules, the side bar's layout, the narrowing rule's exclusion.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx` - Changed: The scroll area: `smallBars`, its class, and the twin arrows.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.smallBars.test.tsx` - Tests
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.smallBars.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.resizer.test.ts` - Tests

## Work Log

### 2026-12-29T14:47:22.248Z - Built `scrollBarSize` on ClassicyWindow, `smallBars` on ClassicyScrollArea and `ClassicySmallScrollBarsContext`; the classes `classicyWindowSmallScrollBars`, `classicyWindowFullScrollBars` and `classicyScrollAreaSmall`, added only under `scrollBar.small`; and moved the core's narrowing rule to `.classicyWindowUtility:where(:not(.classicyWindowFullScrollBars))`. Commit c581ffe10. No deviations. Tests: 10 failed first, then 25 of 25 passed. The wider suites had time-outs on the loaded server and no single run was fully green; each test that timed out passed when its file was rerun. Measured in the example app under Platinum without the key: utility window bars 7 px, document window bars 17 px, whatever is asked. With the key and a stand-in 11 px style: utility 11 (grow box 15), utility asking for normal 17 (grow box 21), document asking for small 11, a scroll area with `smallBars` in a normal window 11, a modal opened from a small window 17.
