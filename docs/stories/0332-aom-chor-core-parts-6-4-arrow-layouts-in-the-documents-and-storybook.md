---
id: 0332-aom
title: 'Core parts 6.4: Arrow layouts in the documents and Storybook'
purpose: The reference, the architecture notes and Storybook show the three arrow layouts, the preference, its action and the Themes tab's menu.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:07:02.919Z"
updated: "2026-12-29T15:59:36.794Z"
started: "2026-12-29T15:44:53.164Z"
completed: "2026-12-29T15:59:36.794Z"
tags:
  - kaleidoscope
  - core-parts
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 66
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx
      - docs/reference/04-components.md
      - docs/reference/08-03-layout-declarations.md
      - docs/reference/08-06-appearance-manager-tabs.md
      - docs/reference/08-02-appearance-packages.md
      - docs/reference/02-store-dispatch-events.md
      - docs/architecture/controls.md
  stories:
    - ["0330-9kx", "depends"]
    - ["0331-u98", "depends"]
  plans:
    - ["0028-rsw", "included", ["6.4"]]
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

# Core parts 6.4: Arrow layouts in the documents and Storybook

## Problem Statement

The documents describe two arrow layouts, one boolean and a check box.

This story is section 6.4 of implementation plan `0028-rsw` ("Arrow layouts in the documents and Storybook"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A package's author would not know how to offer or draw the pair, and a host would not know the new action.

## Steps

### 1: Add the story

In `ClassicyScrollArea.stories.tsx`, beside the story that dispatches `ClassicyDesktopSetSmartScrolling`: one that dispatches `ClassicyDesktopSetScrollArrows` with `"double"`. The full text is Step 1 of plan `0028-rsw`, section 6.4.

### 2: Write the reference and the notes

In `04-components.md`, where it gives the bar's parts and their `order` values: the two twins, 12 and 28, and when they are rendered. The full text is Step 2 of plan `0028-rsw`, section 6.4.

### 3: Run the checks

Expected: PASS; the story type check prints nothing. The full text is Step 3 of plan `0028-rsw`, section 6.4. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx`

### 4: Commit

Message: `docs(scroll-area): the three arrow layouts`. The full text is Step 4 of plan `0028-rsw`, section 6.4. Command: `git add src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx docs/reference docs/architecture/controls.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck
- [x] The reference, the architecture notes and Storybook show the three arrow layouts, the preference, its action and the Themes tab's menu.
- [x] The work is committed with the message section 6.4 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea.stories.tsx` - Changed: Stories of small bars and of the pair of arrows.
- `docs/reference/04-components.md` - Changed: The bar's twin arrows and their order; the part attributes `data-classicy-corner` and `data-classicy-zoom-mode`.
- `docs/reference/08-03-layout-declarations.md` - Changed: The four layout keys.
- `docs/reference/08-06-appearance-manager-tabs.md` - Changed: The Themes tab's scroll arrow menu.
- `docs/reference/08-02-appearance-packages.md` - Changed: The classes and attributes a package may draw.
- `docs/reference/02-store-dispatch-events.md` - Changed: The two scroll arrow actions and the Finder's pop-up folder action.
- `docs/architecture/controls.md` - Changed: How small bars and the arrow layouts work.

## Work Log

### 2026-12-29T15:59:35.850Z - Built section 6.4 in 68b28d804: story DoubleArrows; the reference (02, 04-components, 08-02, 08-03, 08-06) and docs/architecture/controls.md now cover the scrollArrows preference, its action, resolveClassicyScrollArrows, the scrollBar.arrows key, the two twins (orders 12 and 28, confirmed in the browser), both desktop classes and the Themes tab's menu. Deviations: Platinum's list of declared layout keys in 08-03 was already incomplete and is now whole; the SplitArrows story's description names the menu item in place of the removed check box. Validation: 24 tests passed, story type check clean. Still open from 6.2 and 6.3: the thumb stays at the old track's place after a change between together and single, until the next scroll.
