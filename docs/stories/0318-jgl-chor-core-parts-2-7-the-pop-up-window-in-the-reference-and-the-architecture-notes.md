---
id: 0318-jgl
title: 'Core parts 2.7: The pop-up window in the reference and the architecture notes'
purpose: 'The reference and the architecture notes describe the pop-up window: the kind, `onPopupChange`, its place, tab, gestures and layout key.'
type: chor
status: in_progress
priority: "3"
effort: S
created: "2026-12-29T06:06:41.605Z"
updated: "2026-12-29T16:49:05.995Z"
started: "2026-12-29T16:49:05.995Z"
tags:
  - kaleidoscope
  - core-parts
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 52
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - docs/reference/04-01-windows.md
      - docs/reference/08-03-layout-declarations.md
      - docs/architecture/windows.md
      - docs/BUILDING-APPS.md
      - docs/AGENT-REFERENCE.md
      - docs/reference/04-components.md
      - docs/architecture/theming.md
  stories:
    - ["0315-3l5", "depends"]
    - ["0317-w69", "depends"]
  plans:
    - ["0028-rsw", "included", ["2.7"]]
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 2.7: The pop-up window in the reference and the architecture notes

## Problem Statement

The windows reference lists two kinds and knows nothing of a pop-up window, and the architecture notes do not say how its place, its closing or its move work.

This story is section 2.7 of implementation plan `0028-rsw` ("The pop-up window in the reference and the architecture notes"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** An app's author could not learn how to let a person dock and free a window, and the next agent would have to read the code for the invariants.

## Steps

### 1: Write the reference

In `04-01-windows.md`: the `windowType` row gains `"popup"` with one sentence and a link to a new part, "Pop-up windows", placed after "Floating windows"; `onPopupChange` gets a row. The full text is Step 1 of plan `0028-rsw`, section 2.7.

### 2: Write the architecture note

In `docs/architecture/windows.md` add a part "Pop-up Windows" after the part on window drags: the effective kind and why the record holds it; why the window is placed by `bottom` and its stored top is kept; that closed is `collapsed`; the click on the tab and the rule that closes it; `endMoveGesture` as the one place where a move slides, frees or docks; the two constants and where they are. The full text is Step 2 of plan `0028-rsw`, section 2.7.

### 3: Run the documentation checks

Expected: PASS, every test that reads the documents: the structure guard, the knob tables and the counts. The full text is Step 3 of plan `0028-rsw`, section 2.7. Command: `pnpm exec vitest run src/Appearance src/__tests__/classicyDocsText.test.ts`

### 4: Commit

Message: `docs(window): the pop-up window in the reference and the architecture notes`. The full text is Step 4 of plan `0028-rsw`, section 2.7. Command: `git add docs/reference/04-01-windows.md docs/reference/08-03-layout-declarations.md docs/architecture/windows.md docs/BUILDING-APPS.md docs/AGENT-REFERENCE.md docs/reference/04-components.md docs/architecture/theming.md`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [ ] The reference and the architecture notes describe the pop-up window: the kind, `onPopupChange`, its place, tab, gestures and layout key.
- [ ] The work is committed with the message section 2.7 gives, and the commit holds only the files this story names.

## Files

- `docs/reference/04-01-windows.md` - Changed: The window's new props and the parts "Pop-up windows" and the side bar.
- `docs/reference/08-03-layout-declarations.md` - Changed: The four layout keys.
- `docs/reference/04-components.md` - Changed: The bar's twin arrows and their order; the part attributes `data-classicy-corner` and `data-classicy-zoom-mode`.
- `docs/architecture/windows.md` - Changed: How the pop-up window and the side bar work.
- `docs/architecture/theming.md` - Changed: The part attributes and Platinum's knob counts.
- `docs/BUILDING-APPS.md` - Changed: The pop-up window and small bars for an app's author.
- `docs/AGENT-REFERENCE.md` - Changed: Named parts cited for the first time.

## Work Log
