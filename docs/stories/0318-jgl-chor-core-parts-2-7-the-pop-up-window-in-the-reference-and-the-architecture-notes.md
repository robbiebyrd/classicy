---
id: 0318-jgl
title: 'Core parts 2.7: The pop-up window in the reference and the architecture notes'
purpose: 'The reference and the architecture notes describe the pop-up window: the kind, `onPopupChange`, its place, tab, gestures and layout key.'
type: chor
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:06:41.605Z"
updated: "2026-12-29T17:15:01.601Z"
started: "2026-12-29T16:49:05.995Z"
completed: "2026-12-29T17:15:01.601Z"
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

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts
- [x] The reference and the architecture notes describe the pop-up window: the kind, `onPopupChange`, its place, tab, gestures and layout key.
- [x] The work is committed with the message section 2.7 gives, and the commit holds only the files this story names.

## Files

- `docs/reference/04-01-windows.md` - Changed: The window's new props and the parts "Pop-up windows" and the side bar.
- `docs/reference/08-03-layout-declarations.md` - Changed: The four layout keys.
- `docs/reference/04-components.md` - Changed: The bar's twin arrows and their order; the part attributes `data-classicy-corner` and `data-classicy-zoom-mode`.
- `docs/architecture/windows.md` - Changed: How the pop-up window and the side bar work.
- `docs/architecture/theming.md` - Changed: The part attributes and Platinum's knob counts.
- `docs/BUILDING-APPS.md` - Changed: The pop-up window and small bars for an app's author.
- `docs/AGENT-REFERENCE.md` - Changed: Named parts cited for the first time.

## Work Log

### 2026-12-29T17:14:58.535Z - 2.7 built in 4442a07ce7 (seven documents): the reference part "Pop-up windows" (§4.1), rows for windowType "popup", onPopupChange, window.popup and data-classicy-corner, the architecture part "Pop-up Windows", a sentence in BUILDING-APPS and a Named parts row. Structure guard failed first with the citation alone (3 failed, 21 passed), then passed (24); src/Appearance and classicyDocsText passed (60 files, 2540 tests). Deviations: the part is its own heading after "Platinum's window chrome", since "Floating windows" is a bullet inside it; the part attributes count six, not five, as the table already had five under "one of four", and CLASSICY_PART_ATTRIBUTE names only four of them; drag-outline-tab documented too; the opening line of architecture/windows.md names pop-up windows. Values documented: dock band 20 px, slide from 7, lift from 6, tab overhang 2. After review: Review fixes for 2.7 (f58ac26371, documents only): the architecture note now gives classicyWindowKind's real results and says ClassicyWindow makes the modal exception; the two tolerances (7 across, 6 up or down) read as the pointer's travel before a closed tab slides or lifts; the reference adds that a release within four pixels of the desktop's sides does not dock, that a resize ends the lifted height, and that the outline is the tab alone as drag-outline where no body fits. Deviation: no new test, since the errors were in prose and existing tests already pin the docking, resize and outline behavior. Validation: 24 passed.
