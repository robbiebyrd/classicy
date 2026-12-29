---
id: 0300-9c4
title: 'Kaleidoscope 6.6: Tabs, the window header and lists'
purpose: Tabs, the tab pane, the window header and lists take the scheme's art and colors.
type: feat
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T03:59:53.371Z"
updated: "2026-12-29T19:15:08.188Z"
started: "2026-12-29T19:15:08.188Z"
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
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
  "6":
    status: pending
  "7":
    status: pending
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

- [ ] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts
- [ ] Tabs, the tab pane, the window header and lists take the scheme's art and colors.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 6.6 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/parts/tabsAndLists.ts` - New: Tabs, the pane, the window header, list headers and the color parts
- `packages/kaleidoscope-converter/src/parts/index.ts` - Changed: `PARTS`: every converter, in report order
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - Changed: The small host the browser checks shoot
- `packages/kaleidoscope-converter/src/parts/tabsAndLists.test.ts` - Tests

## Work Log
