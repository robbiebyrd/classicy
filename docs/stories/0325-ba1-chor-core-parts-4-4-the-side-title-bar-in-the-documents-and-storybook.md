---
id: 0325-ba1
title: 'Core parts 4.4: The side title bar in the documents and Storybook'
purpose: The reference, the architecture notes, Platinum's guide and Storybook show the side-titled utility window.
type: chor
status: in_progress
priority: "3"
effort: S
created: "2026-12-29T06:06:51.959Z"
updated: "2026-12-29T15:35:09.071Z"
started: "2026-12-29T15:35:09.070Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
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

- [ ] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck
- [ ] The reference, the architecture notes, Platinum's guide and Storybook show the side-titled utility window.
- [ ] The work is committed with the message section 4.4 gives, and the commit holds only the files this story names.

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
