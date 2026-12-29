---
id: 0311-lqj
title: 'Core parts 1.2: Mac OS 8.5''s pop-up window, captured'
purpose: Mac OS 8.5's pop-up window is captured in five reference pictures, indexed, and four open facts about it are answered from them.
type: task
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:06:31.279Z"
updated: "2026-12-29T14:38:45.166Z"
started: "2026-12-29T13:08:51.351Z"
completed: "2026-12-29T14:38:45.166Z"
tags:
  - kaleidoscope
  - core-parts
  - platinum
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 45
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png
      - packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png
      - packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png
      - packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png
      - packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png
      - packages/appearance/system7/bin/capture-references.mjs
      - packages/appearance/platinum/resources/README.md
  plans:
    - ["0028-rsw", "included", ["1.2"]]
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

# Core parts 1.2: Mac OS 8.5's pop-up window, captured

## Problem Statement

No capture in the repository shows a pop-up window or the Finder's View menu. Platinum's look for the pop-up window has to be measured, and three behaviors this plan assumes (the menu's wording, whether a dropped window is open, where the tab sits) can only be read from the running system.

This story is section 1.2 of implementation plan `0028-rsw` ("Mac OS 8.5's pop-up window, captured"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** Section 3.3 cannot draw Platinum's pop-up window without the captures, and sections 2.2 to 3.2 would keep assumptions a picture can settle.

## Steps

### 1: Add the scene

In `capture-references.mjs` add a scene named `popup` to the Mac OS 8.5 scenes, written as the scene `switcher` is (a list of steps: `seek`, `shot`, a held key, a tap), and a group of its own, `["popup"]`, at the end of `GROUPS_85`, so it runs on its own boot. The full text is Step 1 of plan `0028-rsw`, section 1.2.

### 2: Take the captures

Expected: five PNG files of 640 by 480 in `mac-os-8.5/`, and no other file of that folder changed. The full text is Step 2 of plan `0028-rsw`, section 1.2. Command: `nice -n 15 node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/platinum/resources/screenshots --disk "Mac OS 8.5" --scenes popup`

### 3: Read the captures and index them

Look at each file (the Read tool shows a PNG; ImageMagick's `convert <file> -crop <w>x<h>+<x>+<y> txt:-` gives the pixels). The full text is Step 3 of plan `0028-rsw`, section 1.2.

### 4: Run Platinum's tests

Expected: PASS. The full text is Step 4 of plan `0028-rsw`, section 1.2. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run`

### 5: Commit

Message: `docs(platinum): Mac OS 8.5 captures of the Finder's pop-up window`. The full text is Step 5 of plan `0028-rsw`, section 1.2. Command: `git add packages/appearance/system7/bin/capture-references.mjs packages/appearance/platinum/resources/README.md packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run
- [x] Mac OS 8.5's pop-up window is captured in five reference pictures, indexed, and four open facts about it are answered from them.
- [x] The work is committed with the message section 1.2 gives, and the commit holds only the files this story names.

## Files

- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/system7/bin/capture-references.mjs` - Changed: The repository's capture script: the Mac OS 8.5 scene of the pop-up window.
- `packages/appearance/platinum/resources/README.md` - Changed: The capture index: rows for the five captures and for the draft's Figure 2.

## Work Log

### 2026-12-29T14:38:42.437Z - Built the `popup` scene in capture-references.mjs (own group) and five Mac OS 8.5 captures with index rows, commit affc89cf6. Answers: (1) the View menu reads "as Window" and "as Pop-up Window", in a group between dividers, the current one checked, no command key. (2) A window docked by a drop is closed. (3) The tab is centered on its window less 4 px (140 px from the left of a 412 px window with a 124 px tab; 134 from the left of a 395 px one with a 118 px tab); near a screen edge the tab keeps its place and the window is held so its contents stay on screen; the tab's width follows the icon and title. (4) Tab 124 wide, 19 rows above the window's top line, fill #CCCCCC, black line, white top and left, #999999 right and foot, #444444 shadow. Frame from outside in: top #000000 #FFFFFF #CCCCCC #CCCCCC #AAAAAA #000000, left #000000 #FFFFFF #AAAAAA #000000, right #000000 #999999 #EEEEEE #000000 with a #444444 shadow, no bottom frame. Corner handles 12 x 12 in the header strip, diagonals #555555, white, #777777, white, #777777, white on #DDDDDD. Deviation: the window is freed and dropped before the open and closed shots, because the menu command docks it partly off the screen's left edge and its closed tab under the Control Strip. Platinum's tests: 48 files, 1190 tests passed. After review: Review fixes, commit 6e947514d. Correction to answer 3 (what sets the tab's width): after the title's last ink come 13 px for "Macintosh HD" (last ink x 419, outline x 432) and 14 px for "Applications" (last ink x 370, outline x 384), counting the #999999 and #000000 lines at the right, so 11 or 12 px of fill and then the two lines; the earlier 12 and 13 were one short. The dragged tab outline is x 303-448, not 303-447 (index row corrected). At the drop the pointer was at (375, 479), not x 366: the scene seeks (366, 478), but a seek cannot check a pointer below y 470 and overshot (comment added in the script). The docked tab's center (370.5) is 4.5 px left of the pointer. Captures unchanged. Platinum tests 1190 passed; System 7 bin tests 118 passed.
