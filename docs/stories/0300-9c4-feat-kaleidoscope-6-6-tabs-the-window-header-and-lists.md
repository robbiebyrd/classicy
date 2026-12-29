---
id: 0300-9c4
title: 'Kaleidoscope 6.6: Tabs, the window header and lists'
purpose: Tabs, the tab pane, the window header and lists take the scheme's art and colors.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:53.371Z"
updated: "2026-12-29T20:58:30.520Z"
started: "2026-12-29T19:15:08.188Z"
completed: "2026-12-29T20:58:29.624Z"
tags:
  - kaleidoscope
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 34
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/parts/tabsAndLists.ts
      - packages/kaleidoscope-converter/src/parts/index.ts
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/src/parts/tabsAndLists.test.ts
  stories:
    - ["0295-nkc", "depends"]
  plans:
    - ["0026-dxy", "included", ["6.6"]]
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
  "7":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 6.6: Tabs, the window header and lists

## Problem Statement

The rows `tabs.large`, `tabs.small`, `tabs.pane`, `window.header`, `list.header`, `list.colors`, `desktop.text` and `dialog.colors` need their converter. The section was checked against `main` after Platinum's tab control was redrawn (pull request 420): a tab's height goes on its wrapper and on its button, and the strip laps the pane by the front tab's extra rows.

This story is section 6.6 of implementation plan `0026-dxy` ("Tabs, the window header and lists"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A converted package would show Platinum's tabs, headers and list colors.

## Steps

### 1: Write the failing tests

On the fixture. The full text is Step 1 of plan `0026-dxy`, section 6.6.

### 2: Run them and see them fail

Expected: FAIL, `convertTabsAndLists` is not exported. The full text is Step 2 of plan `0026-dxy`, section 6.6. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts`

### 3: Implement the tabs, the pane and the header

A tab is the composition itself, cut in three: there is no second width to check it at, so it is `unchecked`, and the report's reason says why. The full text is Step 3 of plan `0026-dxy`, section 6.6.

### 4: Implement the lists and the colors

A color part reads `colorSamples.background.displayRgb` and `colorSamples.text.displayRgb` of its element. The full text is Step 4 of plan `0026-dxy`, section 6.6.

### 5: Run the tests and see them pass

Expected: PASS. The full text is Step 5 of plan `0026-dxy`, section 6.6. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts`

### 6: Show the part on the host's controls page and run the pixel check

Add each state the rows list to the controls page, with its `data-check`. The full text is Step 6 of plan `0026-dxy`, section 6.6. Command: `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part tabs.large --part tabs.small --part tabs.pane --part window.header --part list.header --part list.colors --part desktop.text`

### 7: Commit

Message: `feat(kaleidoscope): tabs, the window header and list colors`. The full text is Step 7 of plan `0026-dxy`, section 6.6. Command: `git add packages/kaleidoscope-converter/src/parts/tabsAndLists.ts packages/kaleidoscope-converter/src/parts/tabsAndLists.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts
- [x] Tabs, the tab pane, the window header and lists take the scheme's art and colors.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.6 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/tabsAndLists.ts` - New: Tabs, the pane, the window header, list headers and the color parts
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/tabsAndLists.test.ts` - Tests

## Work Log

### 2026-12-29T20:58:30.519Z - 6.6 built in 642381a145: tabs, pane, window header, list header, list colors, desktop text and dialog colors in src/parts/tabsAndLists.ts, with their host page states; 24 section tests and 366 package tests pass, tsc clean; pixel check 0 different in 23 states in Chromium and Firefox. Measured: small tabs 21/22 px high, large 23/24 (the plan's 21/22 are the small set's), front tab laps the pane by 1 px, list header fitted exactly at 131x21. Deviations: models/face.ts and its test copied from the menus branch (5605102026) to hide the text sample pixel and report undrawn body patterns; only the small resting tabs can be compared with composeTab, so tabs stay unchecked; tab row aligned for the scroll arrows; glyph, text color and smoothing rules added; active tab content made transparent (leak finder); icon view color also on the scroll viewport (found in the example app); selected list rows, disabled list boxes and group titles in dialogs scoped to the core's behavior; header box-shadow cleared without header art; one set of tabs serves both sizes when the other is missing. After review: 6.6 review fixes, commit b769d89627: tiles that show through a tab's or pane's clear pixels are now reported `approximate` with `TILES_REASON` (a small tiled tab on the fixture: 6 pixels differ with one form tiled, 12 with all), the drawing itself unchanged; each of the 18 tab, pane and header art ids is tied by a test to its one rule and model state; the list header's fit is pinned by its six layers and its sizes (100x18, 157x18, 100x23, checked at 131x21). Ten mutations all caught. Section tests 48 passed, tsc and biome clean. Deviation: the tiles check also covers the pane and the window header. The pixel check was not rerun, as no rule or drawing changed.
