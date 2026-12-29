---
id: 0327-bcc
title: 'Core parts 5.2: Platinum''s small bars'
purpose: Platinum draws small scroll bars 11 pixels thick, with a knob for the thickness and for the small thumb's grip.
type: feat
status: in_progress
priority: "3"
effort: S
created: "2026-12-29T06:06:55.763Z"
updated: "2026-12-29T14:18:05.125Z"
started: "2026-12-29T14:18:05.125Z"
tags:
  - kaleidoscope
  - core-parts
  - platinum
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 61
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts
      - packages/appearance/platinum/src/platinum.json
      - packages/appearance/platinum/src/styles/components/_ScrollArea.scss
      - packages/appearance/platinum/src/ClassicyPlatinum.test.ts
      - src/SystemFolder/Finder/FinderOpenWith.look.test.ts
      - packages/appearance/platinum/AGENTS.md
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.test.ts
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json
      - src/Appearance/ClassicyCoreTheme.test.ts
      - src/Appearance/ClassicyAppearanceDocs.repo.test.ts
      - bin/multiplier-allowlist.json
      - docs/architecture/theming.md
      - docs/reference/08-07-css-custom-properties.md
  stories:
    - ["0326-4o4", "depends"]
  plans:
    - ["0028-rsw", "included", ["5.2"]]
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

# Core parts 5.2: Platinum's small bars

## Problem Statement

Under Platinum a utility window's bars are 7 pixels thick, the frame's width, where Mac OS 8.5 drew 11. The package needs the layout key, three knobs and one rule that points the normal bar's rules at the small values.

This story is section 5.2 of implementation plan `0028-rsw` ("Platinum's small bars"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The core's small bars would be drawn by no shipped package.

## Steps

### 1: Write the failing tests

In `ClassicyPlatinum.test.ts`, each test that pins the whole layout gains `small: true` in its `scrollBar` object, and `it("labels the knobs for what they size")`, which pins `knobs.scrollbar` whole, gains the three knobs with their labels, ranges and defaults. The full text is Step 1 of plan `0028-rsw`, section 5.2.

### 2: Run them and see them fail

Expected: FAIL: the layout has no `small` key and the sheet no rule for either class. The full text is Step 2 of plan `0028-rsw`, section 5.2. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/smallScrollBars.css.test.ts src/ClassicyPlatinum.test.ts`

### 3: Add the knobs, the key and the rule

In `platinum.json`: `"small": true` in the layout's `scrollBar`; the three values in `defaults.measurements.scrollbar` (no scheme lists that family); and the three knobs beside `thumbGripWidth`, each with a label in that knob's style, the smallest value 3 for the grips and 7 for the size, the largest 32. The full text is Step 3 of plan `0028-rsw`, section 5.2.

### 4: Bring the knob pins and the documents up to date

Regenerate `ClassicyAppearance.themeVars.baseline.json` by the recipe in the comment above `PLATINUM_KNOB_COUNT` (a throwaway vitest file, deleted afterward), and add the three variables to that comment. The full text is Step 4 of plan `0028-rsw`, section 5.2. Command: `pnpm exec vitest run src/Appearance src/SystemFolder/ControlPanels/AppearanceManager && node bin/check-pixel-literals.ts`

### 5: Run every package's tests

Expected: PASS, the pins of the layout and of the knobs included. The full text is Step 5 of plan `0028-rsw`, section 5.2. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx src/Appearance src/SystemFolder/ControlPanels/AppearanceManager`

### 6: Look at it in a browser

Run the example app, open HyperCard and its Tools palette under Platinum, and make the palette's content overflow (or open the story of 5.3 once it is there): the bars are 11 pixels thick, the arrows and the thumb are whole, and the grow box is as wide as the bar. The full text is Step 6 of plan `0028-rsw`, section 5.2. Command: `nice -n 15 pnpm preview`

### 7: Commit

Message: `feat(platinum): small scroll bars, 11 pixels thick`. The full text is Step 7 of plan `0028-rsw`, section 5.2. Command: `git add packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles/components/_ScrollArea.scss packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/AGENTS.md src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.test.ts src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json src/Appearance/ClassicyCoreTheme.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts bin/multiplier-allowlist.json docs/architecture/theming.md docs/reference/08-07-css-custom-properties.md`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/smallScrollBars.css.test.ts src/ClassicyPlatinum.test.ts
- [ ] Platinum draws small scroll bars 11 pixels thick, with a knob for the thickness and for the small thumb's grip.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 5.2 gives, and the commit holds only the files this story names.

## Files

- `packages/appearance/platinum/src/styles/smallScrollBars.css.test.ts` - New: The tests of section 5.2.
- `packages/appearance/platinum/src/platinum.json` - Changed: Platinum's layout keys and its small bar knobs.
- `packages/appearance/platinum/src/styles/components/_ScrollArea.scss` - Changed: The small bar's rule.
- `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/Finder/FinderOpenWith.look.test.ts` - Changed: Its tests follow the change of section 5.2.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.test.ts` - Changed: Its tests follow the change of section 5.2.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json` - Changed: The pinned list of Platinum's theme variables, regenerated with the three small bar knobs.
- `src/Appearance/ClassicyCoreTheme.test.ts` - Changed: Its tests follow the change of section 5.2.
- `src/Appearance/ClassicyAppearanceDocs.repo.test.ts` - Changed: Its tests follow the change of section 5.2.
- `bin/multiplier-allowlist.json` - Changed: The pixel check's list of multiplier sites: the small arrow's stripe unit.
- `docs/architecture/theming.md` - Changed: The part attributes and Platinum's knob counts.
- `docs/reference/08-07-css-custom-properties.md` - Changed: Platinum's knob tables and counts, with the three small bar knobs.
- `packages/appearance/platinum/AGENTS.md` - Changed: The package's guide: the four parts it draws.

## Work Log
