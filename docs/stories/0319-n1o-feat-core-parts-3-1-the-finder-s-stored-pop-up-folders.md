---
id: 0319-n1o
title: 'Core parts 3.1: The Finder''s stored pop-up folders'
purpose: The Finder stores which folders' windows are pop-up windows, and the entry follows a folder that is moved or renamed.
type: feat
status: pending
priority: "3"
effort: S
created: "2026-12-29T06:06:43.392Z"
updated: "2026-12-29T06:06:43.392Z"
tags:
  - kaleidoscope
  - core-parts
  - finder
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 53
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/Finder/Finder.folderPopups.test.ts
      - src/SystemFolder/Finder/FinderContext.tsx
  plans:
    - ["0028-rsw", "included", ["3.1"]]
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
---

# Core parts 3.1: The Finder's stored pop-up folders

## Problem Statement

The Finder keeps a view per folder path in `folderViews` and nothing about a window's kind. It needs `folderPopups`, an action that adds and removes a path, and the same carry on a move that folder views get.

This story is section 3.1 of implementation plan `0028-rsw` ("The Finder's stored pop-up folders"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A folder made a pop-up window would be a document window again the next time it opens.

## Steps

### 1: Write the failing tests

`Finder.folderPopups.test.ts`, against the Finder's reducer as `ClassicyFinderEventHandler.test.ts` calls it. The full text is Step 1 of plan `0028-rsw`, section 3.1.

### 2: Run them and see them fail

Expected: FAIL: the reducer has no case for the action and the schema drops the key. The full text is Step 2 of plan `0028-rsw`, section 3.1. Command: `pnpm exec vitest run src/SystemFolder/Finder/Finder.folderPopups.test.ts`

### 3: Add the map, the action and the carry

In `FinderContext.tsx`: the schema entry beside `folderViews` (`z.record(z.string(), z.literal(true)).optional()` with its description); the reducer case beside `ClassicyAppFinderSetFolderView`, which builds a new map without the path for `false`; and in `ClassicyAppFinderPathsMoved` the same rewrite of keys that `folderViews` gets. The full text is Step 3 of plan `0028-rsw`, section 3.1.

### 4: Run the Finder's tests

Expected: PASS, the new file and every existing one. The full text is Step 4 of plan `0028-rsw`, section 3.1. Command: `pnpm exec vitest run src/SystemFolder/Finder`

### 5: Commit

Message: `feat(finder): the folders whose windows are pop-up windows`. The full text is Step 5 of plan `0028-rsw`, section 3.1. Command: `git add src/SystemFolder/Finder/FinderContext.tsx src/SystemFolder/Finder/Finder.folderPopups.test.ts`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/Finder/Finder.folderPopups.test.ts src/SystemFolder/Finder/ClassicyFinderEventHandler.test.ts
- [ ] The Finder stores which folders' windows are pop-up windows, and the entry follows a folder that is moved or renamed.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 3.1 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/Finder/Finder.folderPopups.test.ts` - New: The tests of section 3.1.
- `src/SystemFolder/Finder/FinderContext.tsx` - Changed: The Finder's data and reducer: the pop-up folders.

## Work Log
