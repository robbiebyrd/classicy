---
id: 0325-ba1
title: 'Core parts 4.4: The side title bar in the documents and Storybook'
purpose: The reference, the architecture notes, Platinum's guide and Storybook show the side-titled utility window.
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:06:51.959Z"
updated: "2026-12-29T16:06:50.807Z"
started: "2026-12-29T15:35:09.070Z"
completed: "2026-12-29T16:06:50.807Z"
tags:
  - kaleidoscope
  - core-parts
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 59
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx
      - docs/reference/04-01-windows.md
      - docs/reference/04-12-application-switcher.md
      - docs/reference/08-03-layout-declarations.md
      - docs/reference/08-02-appearance-packages.md
      - docs/architecture/windows.md
      - packages/appearance/platinum/AGENTS.md
      - docs/architecture/desktop-and-shell.md
  stories:
    - ["0324-txw", "depends"]
  plans:
    - ["0028-rsw", "included", ["4.4"]]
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
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 4.4: The side title bar in the documents and Storybook

## Problem Statement

Nothing documents `titleBarSide`, the class or the layout key, and no story shows a utility window titled down its side.

This story is section 4.4 of implementation plan `0028-rsw` ("The side title bar in the documents and Storybook"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** An app's author and a package's author would not know the part exists.

## Steps

### 1: Add the story

In `ClassicyWindow.stories.tsx`, after the story `Utility` and in its form, without its `zoomable={false}`: a utility window with `titleBarSide="left"`, a close box, a zoom box and a collapse box, and content of a few controls. The full text is Step 1 of plan `0028-rsw`, section 4.4.

### 2: Write the reference

In `04-01-windows.md`: a row for `titleBarSide` in the props table, and in "Floating windows" a paragraph on the side bar: no title text, the boxes' order down the bar, the collapsed form, that it does not support `header`, and what a package without the key draws. The full text is Step 2 of plan `0028-rsw`, section 4.4.

### 3: Write the architecture note and the package guide

In `docs/architecture/windows.md`, in the part on utility windows: where the layout lives (the window's sheet, not the switcher's), `hasClassicySideTitleBar` and the three measures that ask it. The full text is Step 3 of plan `0028-rsw`, section 4.4.

### 4: Run the checks

Expected: PASS; the story type check prints nothing. The full text is Step 4 of plan `0028-rsw`, section 4.4. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck && pnpm exec biome check src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx`

### 5: Commit

Message: `docs(window): the side-titled utility window`. The full text is Step 5 of plan `0028-rsw`, section 4.4. Command: `git add src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx docs/reference/04-01-windows.md docs/reference/04-12-application-switcher.md docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/architecture/windows.md packages/appearance/platinum/AGENTS.md docs/architecture/desktop-and-shell.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck
- [x] The reference, the architecture notes, Platinum's guide and Storybook show the side-titled utility window.
- [x] The work is committed with the message section 4.4 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx` - Changed: Stories of the side-titled utility window and of the zoom directions.
- `docs/reference/04-01-windows.md` - Changed: The window's new props and the parts "Pop-up windows" and the side bar.
- `docs/reference/04-12-application-switcher.md` - Changed: The horizontal palette as a side-titled window.
- `docs/reference/08-03-layout-declarations.md` - Changed: The four layout keys.
- `docs/reference/08-02-appearance-packages.md` - Changed: The classes and attributes a package may draw.
- `docs/architecture/windows.md` - Changed: How the pop-up window and the side bar work.
- `docs/architecture/desktop-and-shell.md` - Changed: The horizontal palette's bar, down the side only under a package with the key.
- `packages/appearance/platinum/AGENTS.md` - Changed: The package's guide: the four parts it draws.

## Work Log

### 2026-12-29T16:06:50.074Z - 4.4 built in cf4f32fc5: Storybook example UtilitySideTitleBar; the reference for titleBarSide, window.sideTitleBar, classicyWindowUtilitySide and the horizontal palette; architecture notes in windows.md and desktop-and-shell.md; a rule in Platinum's AGENTS.md. Deviations: the example sets minimumSize [120, 0] and idealSize [260, 160], because the default 300 minimum width overrode its size and its zoom box changed nothing; links to "Floating windows" go to the heading "Platinum's window chrome", since the bullet has no anchor. Measured in Storybook under Platinum: 184x104 open with a 10x100 bar, 14x104 collapsed, 264x164 zoomed; under System 7 and Windows 98 the bar is on top and the class is absent. After review: 4.4 review fix, commit e8bd4899be: desktop-and-shell.md, 04-12 and 04-01 now say a top-barred palette collapses to its bar only under `window.collapse: "shade"`; under `"minimize"` (Windows 98) it has no collapse box and does not collapse, in either orientation. Documents only, no new test (the behavior is already covered by ClassicyWindow.collapse.test.tsx).
