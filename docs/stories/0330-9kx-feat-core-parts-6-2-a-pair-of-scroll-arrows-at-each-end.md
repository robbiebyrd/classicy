---
id: 0330-9kx
title: 'Core parts 6.2: A pair of scroll arrows at each end'
purpose: Under the layout `double` a scroll bar has a pair of arrows at each end, each twin scrolling, pressing and dimming with its arrow, and the desktop's root says so with a class.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:07:00.572Z"
updated: "2026-12-29T15:45:37.918Z"
started: "2026-12-29T14:18:15.396Z"
completed: "2026-12-29T15:45:37.918Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 64
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx
      - src/Appearance/vocabulary/ClassicyVocabulary.json
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx
  stories:
    - ["0329-vkb", "depends"]
  plans:
    - ["0028-rsw", "included", ["6.2"]]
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

# Core parts 6.2: A pair of scroll arrows at each end

## Problem Statement

A bar renders one arrow for each direction, and a package can only reorder them. A pair at each end needs two more elements, their order, their handlers and states, a class on the desktop, and their names in the vocabulary.

This story is section 6.2 of implementation plan `0028-rsw` ("A pair of scroll arrows at each end"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A scheme's double-headed scroll bar forms have nothing to be converted onto.

## Steps

### 1: Write the failing tests

`ClassicyScrollArea.doubleArrows.test.tsx`, with the geometry stubs of `ClassicyScrollArea.test.tsx`. The full text is Step 1 of plan `0028-rsw`, section 6.2.

### 2: Run them and see them fail

Expected: FAIL: a bar holds two arrows whatever is stored, and the desktop has no such class. The full text is Step 2 of plan `0028-rsw`, section 6.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`

### 3: Render the twins

In `ClassicyScrollBar`, read the layout drawn once. The full text is Step 3 of plan `0028-rsw`, section 6.2.

### 4: Mark the desktop and list the parts

In `ClassicyDesktop.tsx`, where `classicyDesktopSplitArrows` is added: `classicyDesktopDoubleArrows` when `resolveClassicyScrollArrows` gives `"double"`, from the whole `Appearance` slice and the layout the desktop already reads. The full text is Step 4 of plan `0028-rsw`, section 6.2. Command: `node bin/generate-vocabulary.ts --check`

### 5: Run the tests

Expected: PASS, with every other test of the two folders, of the window's and the Finder's (their tests draw bars under mocked stores) and of the vocabulary; every existing test of a bar with two arrows passes unchanged. The full text is Step 5 of plan `0028-rsw`, section 6.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/SystemFolder/SystemResources/Window src/SystemFolder/Finder src/Appearance/vocabulary && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`

### 6: Commit

Message: `feat(scroll-area): a pair of arrows at each end of a scroll bar`. The full text is Step 6 of plan `0028-rsw`, section 6.2. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx src/Appearance/vocabulary`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx
- [x] Under the layout `double` a scroll bar has a pair of arrows at each end, each twin scrolling, pressing and dimming with its arrow, and the desktop's root says so with a class.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.2 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx` - Changed: The scroll area: `smallBars`, its class, and the twin arrows.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss` - Changed: The twins' order in a bar.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx` - Changed: The desktop's root class for a pair of arrows at each end.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx` - Tests
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx` - Tests

## Work Log

### 2026-12-29T15:45:36.002Z - Built section 6.2 in 5b57a0e8c: twin arrows under "double" (scroll-arrow-end-twin order 12, scroll-arrow-start-twin order 28), classicyDesktopDoubleArrows on the desktop's root, and the vocabulary entries. Tests seen failing first (8 failed | 87 passed), validation 11 passed. Deviations: the bar measures again when the layout goes to or from "double", since the thumb otherwise kept the old track's size (one more test: 17px/33px in a 166 px track, 34px/26px in a 132 px one); the desktop's answer is computed in its store selector; the test stubs size the track by the arrows drawn. Step 5: three timeouts under load (1 in the core folders, 2 in System 7), each file passing when rerun alone at 60 s limits. Measured in Chromium with the key set in the page: four 17 px arrows a bar, 16 px a press, 96 px after about 500 ms held.
