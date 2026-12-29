---
id: 0330-9kx
title: 'Core parts 6.2: A pair of scroll arrows at each end'
purpose: Under the layout `double` a scroll bar has a pair of arrows at each end, each twin scrolling, pressing and dimming with its arrow, and the desktop's root says so with a class.
type: feat
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:07:00.572Z"
updated: "2026-12-29T06:07:00.572Z"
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
      - src/Appearance/vocabulary/ClassicyVocabulary.ts
      - src/Appearance/vocabulary/_vocabulary.scss
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx
  stories:
    - ["0329-vkb", "depends"]
  plans:
    - ["0028-rsw", "included", ["6.2"]]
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

# Core parts 6.2: A pair of scroll arrows at each end

## Problem Statement

A bar renders one arrow for each direction, and a package can only reorder them. A pair at each end needs two more elements, their order, their handlers and states, a class on the desktop, and their names in the vocabulary.

This story is section 6.2 of implementation plan `0028-rsw` ("A pair of scroll arrows at each end"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A scheme's double-headed scroll bar forms have nothing to be converted onto.

## Steps

### 1: Write the failing tests

`ClassicyScrollArea.doubleArrows.test.tsx`, with the geometry stubs of `ClassicyScrollArea.test.tsx`, the layout set to `scrollBar.arrows: ["single", "double"]` and the mocked store's `Appearance` holding `scrollArrows: "double"`. The full text is Step 1 of plan `0028-rsw`, section 6.2.

### 2: Run them and see them fail

Expected: FAIL: a bar holds two arrows whatever is stored, and the desktop has no such class. The full text is Step 2 of plan `0028-rsw`, section 6.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx`

### 3: Render the twins

In `ClassicyScrollBar`, read the layout drawn once (the store's `Appearance` through `useAppManager`, the layout the component already reads, and `resolveClassicyScrollArrows`). The full text is Step 3 of plan `0028-rsw`, section 6.2.

### 4: Mark the desktop and list the parts

In `ClassicyDesktop.tsx`, where `classicyDesktopSplitArrows` is added: `classicyDesktopDoubleArrows` when `resolveClassicyScrollArrows` gives `"double"`, from the whole `Appearance` slice and the layout the desktop already reads. The full text is Step 4 of plan `0028-rsw`, section 6.2. Command: `node bin/generate-vocabulary.ts`

### 5: Run the tests

Expected: PASS, with every other test of the two folders and of the vocabulary; every existing test of a bar with two arrows passes unchanged. The full text is Step 5 of plan `0028-rsw`, section 6.2. Command: `pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea src/SystemFolder/SystemResources/Desktop src/Appearance/vocabulary && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run`

### 6: Commit

Message: `feat(scroll-area): a pair of arrows at each end of a scroll bar`. The full text is Step 6 of plan `0028-rsw`, section 6.2. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx src/Appearance/vocabulary`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx
- [ ] Under the layout `double` a scroll bar has a pair of arrows at each end, each twin scrolling, pressing and dimming with its arrow, and the desktop's root says so with a class.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 6.2 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.tsx` - Changed: The scroll area: `smallBars`, its class, and the twin arrows.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.scss` - Changed: The twins' order in a bar.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx` - Changed: The desktop's root class for a pair of arrows at each end.
- `src/Appearance/vocabulary/ClassicyVocabulary.json` - Changed: The vocabulary's input: each class, part and attribute this plan adds.
- `src/Appearance/vocabulary/ClassicyVocabulary.ts` - Changed: Generated from the input; never edited by hand.
- `src/Appearance/vocabulary/_vocabulary.scss` - Changed: Generated from the input; never edited by hand.
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.doubleArrows.test.tsx` - Tests
- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.test.tsx` - Tests
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scrollArrows.test.tsx` - Tests

## Work Log
