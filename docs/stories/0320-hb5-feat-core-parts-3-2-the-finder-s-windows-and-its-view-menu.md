---
id: 0320-hb5
title: 'Core parts 3.2: The Finder''s windows and its View menu'
purpose: A Finder folder opens as a pop-up window when the person chose so, from two new View menu commands or by a drop at the bottom edge, under a package that draws pop-up windows.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:44.996Z"
updated: "2026-12-29T17:06:50.609Z"
started: "2026-12-29T16:39:21.824Z"
completed: "2026-12-29T17:06:50.609Z"
tags:
  - kaleidoscope
  - core-parts
  - finder
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 54
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/Finder/Finder.popupWindow.test.tsx
      - src/SystemFolder/Finder/Finder.tsx
      - docs/architecture/finder-and-files.md
      - src/SystemFolder/Finder/Finder.menus.test.tsx
      - docs/reference/02-store-dispatch-events.md
      - docs/reference/08-03-layout-declarations.md
  stories:
    - ["0317-w69", "depends"]
    - ["0319-n1o", "depends"]
  plans:
    - ["0028-rsw", "included", ["3.2"]]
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

# Core parts 3.2: The Finder's windows and its View menu

## Problem Statement

The Finder's folder window is always a document window, and its View menu has no command for a pop-up window. The window needs the kind and the handler, and the menu the two commands of Mac OS 8.

This story is section 3.2 of implementation plan `0028-rsw` ("The Finder's windows and its View menu"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The core's pop-up window would exist with no shipped app using it, and the Finder under Platinum would miss a part of Mac OS 8.

## Steps

### 1: Write the failing tests

`Finder.popupWindow.test.tsx`, rendered as `Finder.folderView.test.tsx` renders the Finder with one folder open: on the real store, with the real `ClassicyWindow` wrapped by a mock (`vi.importActual`) that keeps each window's props by its `id`. The full text is Step 1 of plan `0028-rsw`, section 3.2.

### 2: Run them and see them fail

Expected: FAIL: the window is a document window and the menu has four entries. The full text is Step 2 of plan `0028-rsw`, section 3.2. Command: `pnpm exec vitest run src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx`

### 3: Pass the kind and add the two commands

In `Finder.tsx`. The full text is Step 3 of plan `0028-rsw`, section 3.2.

### 4: Run the Finder's tests

Expected: PASS, the new tests and every existing one, with the existing View menu pins unchanged. The full text is Step 4 of plan `0028-rsw`, section 3.2. Command: `pnpm exec vitest run src/SystemFolder/Finder`

### 5: Write the architecture part and the reference rows

In `docs/architecture/finder-and-files.md` add a part "Pop-up Folders" after "Finder Icon View Selection": the map and its action, the carry on a move, the two commands and when the menu holds them, that opening a folder opens its closed pop-up window, and what is not there: tabs are not lined up, and a dragged icon does not open a closed tab (design `0027-oi2`, "Out of scope"). The full text is Step 5 of plan `0028-rsw`, section 3.2. Command: `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`

### 6: Commit

Message: `feat(finder): View as Window and View as Pop-up Window`. The full text is Step 6 of plan `0028-rsw`, section 3.2. Command: `git add src/SystemFolder/Finder/Finder.tsx src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx docs/architecture/finder-and-files.md docs/reference/02-store-dispatch-events.md docs/reference/08-03-layout-declarations.md`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/Finder/Finder.popupWindow.test.tsx src/SystemFolder/Finder/Finder.menus.test.tsx
- [x] A Finder folder opens as a pop-up window when the person chose so, from two new View menu commands or by a drop at the bottom edge, under a package that draws pop-up windows.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 3.2 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/Finder/Finder.popupWindow.test.tsx` - New: The tests of section 3.2.
- `src/SystemFolder/Finder/Finder.tsx` - Changed: The folder window's kind and the two View menu commands.
- `docs/architecture/finder-and-files.md` - Changed: The Finder's pop-up folders.
- `docs/reference/02-store-dispatch-events.md` - Changed: The two scroll arrow actions and the Finder's pop-up folder action.
- `docs/reference/08-03-layout-declarations.md` - Changed: The four layout keys.
- `src/SystemFolder/Finder/Finder.menus.test.tsx` - Tests

## Work Log

### 2026-12-29T17:06:47.574Z - Built in aad63e07fa: a Finder folder window takes its kind from `folderPopups` and stores what a drag asks for through `onPopupChange`; under `window.popup` the Mac View menu holds View as Window and View as Pop-up Window (wording confirmed by 1.2's capture); docs part "Pop-up Folders" and two reference rows. Tests: 3 of 29 failed first, then 29 passed; src/SystemFolder/Finder 432 passed; docs checks 41 passed; tsc clean. Driven in the example app with the key injected: menu, dock, free, reload and reopen work. Deviations, tests only: `importOriginal` for `vi.importActual`, props type taken from the component, one extra test, the default layout checked on the same mounted window, the whole Windows View menu pinned. Measured: a window docked at left 50 has its closed tab under the Control Strip, which takes the click, an overlap Mac OS 8.5's capture run also met. After review: Review fix 3bee8346b2: View as Window and View as Pop-up Window now also dispatch ClassicyWindowExpand, so a window rolled up to its title bar docks open and a closed tab becomes an open document window. A drop at the bottom edge still docks closed (onPopupChange unchanged). Three tests added, two of which failed before the fix. Measured in the example app at 1280 x 900: docked open at 50,594 to 485,900 from rolled up; document window at 50,50 to 485,356 from the closed tab.
