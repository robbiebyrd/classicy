---
id: 0266-u86
title: 'Small system signs: declarations and the components that draw them'
type: feat
status: pending
priority: "4"
created: "2026-12-29T01:42:48.427Z"
updated: "2026-12-29T01:42:48.427Z"
tags:
  - icons
  - appearance
  - kaleidoscope
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
progress:
  "1":
    status: pending
  "2":
    status: pending
---

# Small system signs: declarations and the components that draw them

## Problem Statement

Mac OS 8.5 keeps nine 16-pixel signs as icons, and Kaleidoscope schemes hold their own versions of them: the sort order marks of a list view (ascending, id -20790, and descending, -20791), the grid sign (-20746, earlier -3790) and the keep-arranged sign (-20745, earlier -3789) of a window's header, the padlock closed (-3823) and open (-20798), the forward arrow (-20742) and the backward arrow (-20741), and the help mark (-20271). Classicy's icon tree declares none of them and no component draws one from an icon key. A package written by the Kaleidoscope converter (design 0025-azx) therefore registers a scheme's versions under its own key, `kaleidoscope.icons.<n or p><digits>`, where nothing reads them.

**Issue:** Where Mac OS 8.5 shows each sign was written down from memory, not from captures, and has to be checked first.

**Impact:** A scheme's small signs do not show. The owner chose on 2026-12-29 to leave them out of the converter's first version and to file them as a later update.

## Steps

### 1: Find each sign's place

From Mac OS 8.5 captures, say where each of the nine signs is shown. For each, name the Classicy component that would draw it (the list view's sort order control, the status area of a window's header band, a locked entry) or say that Classicy has no such place. The help mark may be the picture the `helpButton` system art already holds: compare the two before declaring anything.

### 2: Declare and draw the signs that have a place

For each sign with a place: a declaration (an icon key or a system art key) whose default picture is Mac OS 8.5's, read as plan 0026-dxy reads the other system icons; the component change that draws it; System 7's and Windows 98's decision for the key in their reuse maps and inventories; and a row for its id in the converter's `ICON_TABLE`, so a scheme's version lands on it.

## Acceptance Criteria

- [ ] [MANUAL] Each of the nine signs has a named place in Classicy, or a written reason why it has none.
- [ ] [MANUAL] Each sign with a place has a declaration, a component that draws it, and a row in the converter's icon table.
- [ ] VERIFY: `pnpm test` passes, with System 7's and Windows 98's asset tests among it.

## Work Log
