---
id: 0328-1nu
title: 'Core parts 5.3: Small bars in the documents and Storybook'
purpose: The reference, the architecture notes, the app-building guide and Storybook show small scroll bars.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:06:56.922Z"
updated: "2026-12-29T15:36:11.141Z"
started: "2026-12-29T14:48:01.313Z"
completed: "2026-12-29T15:36:11.141Z"
tags:
  - kaleidoscope
  - core-parts
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 62
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx
      - docs/reference/04-01-windows.md
      - docs/reference/04-04-labels-grouping-display.md
      - docs/reference/08-03-layout-declarations.md
      - docs/reference/08-02-appearance-packages.md
      - docs/architecture/controls.md
      - docs/BUILDING-APPS.md
  stories:
    - ["0327-bcc", "depends"]
  plans:
    - ["0028-rsw", "included", ["5.3"]]
progress:
  "1":
    status: complete
  "2":
    status: complete
  "3":
    status: complete
  "4":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 5.3: Small bars in the documents and Storybook

## Problem Statement

Nothing documents `scrollBarSize`, `smallBars`, the three classes or the layout key, and no story shows a small bar beside a normal one.

This story is section 5.3 of implementation plan `0028-rsw` ("Small bars in the documents and Storybook"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** An app's author would not know a utility window's bars changed or how to keep normal ones.

## Steps

### 1: Add the story

In `ClassicyScrollArea.stories.tsx`, in the form of its stories: a scroll area with `smallBars` beside a normal one, both overflowing both ways. The full text is Step 1 of plan `0028-rsw`, section 5.3.

### 2: Write the reference and the notes

In `04-01-windows.md` the row for `scrollBarSize`. The full text is Step 2 of plan `0028-rsw`, section 5.3.

### 3: Run the checks

Expected: PASS; the story type check prints nothing. The full text is Step 3 of plan `0028-rsw`, section 5.3. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`

### 4: Commit

Message: `docs(scroll-area): small scroll bars`. The full text is Step 4 of plan `0028-rsw`, section 5.3. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx docs/reference/04-01-windows.md docs/reference/04-04-labels-grouping-display.md docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/architecture/controls.md docs/BUILDING-APPS.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck
- [x] The reference, the architecture notes, the app-building guide and Storybook show small scroll bars.
- [x] The work is committed with the message section 5.3 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx` - Changed: Stories of small bars and of the pair of arrows.
- `docs/reference/04-01-windows.md` - Changed: The window's new props and the parts "Pop-up windows" and the side bar.
- `docs/reference/04-04-labels-grouping-display.md` - Changed: The scroll area's `smallBars`.
- `docs/reference/08-03-layout-declarations.md` - Changed: The four layout keys.
- `docs/reference/08-02-appearance-packages.md` - Changed: The classes and attributes a package may draw.
- `docs/architecture/controls.md` - Changed: How small bars and the arrow layouts work.
- `docs/BUILDING-APPS.md` - Changed: The pop-up window and small bars for an app's author.

## Work Log

### 2026-12-29T15:36:08.582Z - Section 5.3 built in 078175ae2: story SmallBars; scrollBarSize (04-01), smallBars (04-04), scrollBar.small (08-03), the three classes and what a package sets on them (08-02), 'Small bars' in controls.md, one linked sentence in BUILDING-APPS.md. Measured in Storybook: Platinum 11 px small beside 17 px normal; System 7 and Windows 98 16 px for both, no small class. Deviations: 'Small bars' is a bullet in a list; the sentence on what Platinum declares now names all five of its keys in the listed groups; the text notes that Windows 98's sheet keeps normal bars in a utility window; verified in Storybook, not the example app.
