---
id: 0311-lqj
title: 'Core parts 1.2: Mac OS 8.5''s pop-up window, captured'
purpose: Mac OS 8.5's pop-up window is captured in five reference pictures, indexed, and four open facts about it are answered from them.
type: task
status: pending
priority: "3"
effort: M
created: "2026-12-29T06:06:31.279Z"
updated: "2026-12-29T06:47:39.866Z"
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

- [ ] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run
- [ ] Mac OS 8.5's pop-up window is captured in five reference pictures, indexed, and four open facts about it are answered from them.
- [ ] The work is committed with the message section 1.2 gives, and the commit holds only the files this story names.

## Files

- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-view-menu.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-open.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-closed.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-drag.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/platinum/resources/screenshots/mac-os-8.5/platinum-85-popup-window-dropped.png` - New: A Mac OS 8.5 reference capture, taken in section 1.2.
- `packages/appearance/system7/bin/capture-references.mjs` - Changed: The repository's capture script: the Mac OS 8.5 scene of the pop-up window.
- `packages/appearance/platinum/resources/README.md` - Changed: The capture index: rows for the five captures and for the draft's Figure 2.

## Work Log
