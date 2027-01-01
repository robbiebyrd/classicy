---
id: 0321-dbv
title: 'Core parts 3.3: Platinum''s pop-up window'
purpose: Platinum draws the pop-up window as Mac OS 8.5 does (tab, frame, corner handles, closed and inactive forms), each value measured from a capture and recorded as evidence.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T06:06:45.643Z"
updated: "2026-12-29T17:47:35.434Z"
started: "2026-12-29T16:03:31.267Z"
completed: "2026-12-29T17:47:32.814Z"
tags:
  - kaleidoscope
  - core-parts
  - platinum
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 55
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/src/styles/components/_WindowPopup.scss
      - packages/appearance/platinum/src/styles/popupWindow.css.test.ts
      - src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx
      - packages/appearance/platinum/src/platinum.json
      - packages/appearance/platinum/src/styles/components/_Window.scss
      - packages/appearance/platinum/src/ClassicyPlatinum.test.ts
      - packages/appearance/platinum/EVIDENCE.md
      - packages/appearance/platinum/AGENTS.md
      - packages/appearance/platinum/src/styles/windowChrome.css.test.ts
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx
  stories:
    - ["0311-lqj", "depends"]
    - ["0315-3l5", "depends"]
    - ["0317-w69", "depends"]
  plans:
    - ["0028-rsw", "included", ["3.3"]]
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
  "8":
    status: complete
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 3.3: Platinum's pop-up window

## Problem Statement

Platinum has no rule for `classicyWindowPopup`, so a pop-up window would wear a document window's frame around an empty bar. The package needs the layout key, a sheet drawn from the captures of section 1.2, evidence rows and a story.

This story is section 3.3 of implementation plan `0028-rsw` ("Platinum's pop-up window"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** No shipped package would draw the pop-up window, and the Finder's commands would never appear.

## Steps

### 1: Write the failing tests

In `ClassicyPlatinum.test.ts`, each test that pins the whole layout gains `popup: true` in its `window` object, with a comment naming the capture; so does `it("publishes the layout on the desktop root")` in the core's `ClassicyDesktop.layout.test.tsx`, which pins Platinum's layout too. The full text is Step 1 of plan `0028-rsw`, section 3.3.

### 2: Run them and see them fail

Expected: FAIL: the layout has no `popup` key and the sheet has no rule for the class. The full text is Step 2 of plan `0028-rsw`, section 3.3. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/popupWindow.css.test.ts src/ClassicyPlatinum.test.ts`

### 3: Set the key and draw the window

In `platinum.json`'s layout add `"popup": true` to `window`. The full text is Step 3 of plan `0028-rsw`, section 3.3.

### 4: Record the evidence

In `EVIDENCE.md` add a row for each value the tests pin, under the windows table: Element, Theme `all`, Value, Status `Measured`, Pinned (a pin of a form `src/__tests__/evidenceTable.ts` reads: `layout:path=value`, `scss:<file>:<text>` or a knob's `path=value`), and the capture's file name as Source. The full text is Step 4 of plan `0028-rsw`, section 3.3.

### 5: Add the story

`ClassicyWindowPopup.stories.tsx`, beside the window's stories and in their form: an open pop-up window, a closed one, and one that can be freed and docked (its story keeps the kind in state and passes `onPopupChange`). The full text is Step 5 of plan `0028-rsw`, section 3.3.

### 6: Run the package's tests, the core's pins and the type checks

Expected: PASS, with `PlatinumEvidence.test.ts`, `platinum.css.test.ts` and `pixelLiterals.test.ts` unchanged; the core's tests that pin Platinum's layout, its variables and the story descriptions pass; the pixel check, which scans the new partial where the package's own test does not, prints no finding; `tsc` and the story type check print nothing. The full text is Step 6 of plan `0028-rsw`, section 3.3. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance src/SystemFolder/ControlPanels/AppearanceManager src/SystemFolder/SystemResources/Desktop src/SystemFolder/Finder src/__tests__ storybook/.storybook && node bin/check-pixel-literals.ts && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck`

### 7: Compare with the capture in a browser

Start Storybook's dev server on a free port, open the open and the closed story under Platinum at 1x in Chromium started with the pixel-parity flags the repository's parity scripts use, and crop the window and the capture to the same box: the frame's lines, the tab and the handles match pixel for pixel but for the title's glyphs and the icon. The full text is Step 7 of plan `0028-rsw`, section 3.3. Command: `nice -n 15 pnpm storybook`

### 8: Commit

Message: `feat(platinum): Mac OS 8.5's pop-up window`. The full text is Step 8 of plan `0028-rsw`, section 3.3. Command: `git add packages/appearance/platinum/src/styles/components/_WindowPopup.scss packages/appearance/platinum/src/styles/components/_Window.scss packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles/popupWindow.css.test.ts packages/appearance/platinum/src/ClassicyPlatinum.test.ts packages/appearance/platinum/EVIDENCE.md packages/appearance/platinum/AGENTS.md src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx packages/appearance/platinum/src/styles/windowChrome.css.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/popupWindow.css.test.ts src/ClassicyPlatinum.test.ts src/PlatinumEvidence.test.ts
- [x] Platinum draws the pop-up window as Mac OS 8.5 does (tab, frame, corner handles, closed and inactive forms), each value measured from a capture and recorded as evidence.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 3.3 gives, and the commit holds only the files this story names.

## Files

- `packages/appearance/platinum/src/styles/components/_WindowPopup.scss` - New: Platinum's pop-up window.
- `packages/appearance/platinum/src/styles/popupWindow.css.test.ts` - New: The tests of section 3.3.
- `src/SystemFolder/SystemResources/Window/ClassicyWindowPopup.stories.tsx` - New: Stories of the pop-up window.
- `packages/appearance/platinum/src/platinum.json` - Changed: Platinum's layout keys and its small bar knobs.
- `packages/appearance/platinum/src/styles/components/_Window.scss` - Changed: The document rules kept off a pop-up window, the pop-up partial included at the end of the window's mixin, the side bar's rules, the zoom glyph rules.
- `packages/appearance/platinum/src/styles/windowChrome.css.test.ts` - Changed: Its tests follow the change of section 3.3.
- `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx` - Changed: Its tests follow the change of section 3.3.
- `packages/appearance/platinum/EVIDENCE.md` - Changed: Rows for the pop-up window's measurements and the two zoom glyphs.
- `packages/appearance/platinum/AGENTS.md` - Changed: The package's guide: the four parts it draws.

## Work Log

### 2026-12-29T17:47:35.434Z - Built Platinum's pop-up window (db13fbfbe5): layout.window.popup, _WindowPopup.scss, nine evidence rows, guide bullet, three stories, eight capture tests (20 of 98 tests failed first; validation now 280 passed). Measured against the 8.5 captures at 1x: window 412 x 244 with a 124 x 19 tab 140 px in; 0 px differ in the side frames, handles and header strip lines; 2 px in the frame's top and 10 px at the tab's edges differ only because the desktop's wallpaper shows there; the title differs by 8.5's smoothing and the disk icon is Platinum's own. Deviations: frame top drawn by the title bar's box, not the contents (the header strip's z-index would cover the tab's foot); existing frame and groove mixins not used (8.5 has #AAAAAA and #EEEEEE here); handle selector raised over the inactive grow box rule; tab margin 10 for 8.5's rounding (140 of 412, 134 of 395); four rows of top padding keep the contents' size; docked outline has no foot line; strip's top right pixel #EEEEEE; an open inactive window is drawn as the active one (none captured). Known differences: drag outline 1 px narrower than 8.5's with uncut tab corners, a slid tab's outline has a foot line, the grow image includes the strip beside the tab, and without a header strip the right handle covers the top of the vertical scroll bar. After review: 3.3 review fixes, a24f20f2e8: an open pop-up window's drawn frame takes presses (a clear ::before on the root from the frame's top line, row 19 of the window's box, down; the strip beside the tab and the shadow column stay see-through); tests added for the inactive form, the shadow's column beside the header strip (148 columns, was 147) and the places of the icon, title and bands, each proved by mutation (12 of 12 caught). Validation 281 passed; Platinum's src/styles with the validation files 628 passed; the open story's screenshot is byte-identical to the one before the fix. The whole Platinum suite and the core's were not run again.
