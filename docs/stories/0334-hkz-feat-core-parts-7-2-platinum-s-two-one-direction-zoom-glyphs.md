---
id: 0334-hkz
title: 'Core parts 7.2: Platinum''s two one-direction zoom glyphs'
purpose: Platinum draws the zoom box of a window that zooms one way as Figure 2 of the 1996 draft of the Mac OS 8 guidelines shows it, with the figure in the repository as evidence.
type: feat
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T06:07:04.651Z"
updated: "2026-12-29T13:45:48.507Z"
started: "2026-12-29T13:45:48.507Z"
tags:
  - kaleidoscope
  - core-parts
  - platinum
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 68
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts
      - packages/appearance/platinum/src/styles/_mixins.scss
      - packages/appearance/platinum/src/styles/components/_Window.scss
      - packages/appearance/platinum/resources/README.md
      - packages/appearance/platinum/EVIDENCE.md
      - packages/appearance/platinum/AGENTS.md
      - src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx
      - docs/reference/04-01-windows.md
      - packages/appearance/platinum/resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png
      - packages/appearance/platinum/src/styles/platinum.css.test.ts
      - docs/reference/04-components.md
  stories:
    - ["0333-shw", "depends"]
  plans:
    - ["0028-rsw", "included", ["7.2"]]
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
  "8":
    status: pending
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Core parts 7.2: Platinum's two one-direction zoom glyphs

## Problem Statement

Platinum draws one zoom glyph whatever the window's zoom direction. The guidelines show two more: one line across the box for a vertical zoom, one line down it for a horizontal one.

This story is section 7.2 of implementation plan `0028-rsw` ("Platinum's two one-direction zoom glyphs"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** A window that zooms one way would show the box of one that zooms both.

## Steps

### 1: Extract the figure

The picture of the two one-direction zoom boxes is Figure 2, "Horizontal and vertical zoom boxes", on page 7 of the 1996 draft, `resources/Apple_HIGOS8_1996_Guidelines.pdf`: one image of 177 by 21 pixels that shows the standard, the vertical and the horizontal zoom box, each plain and pressed. The full text is Step 1 of plan `0028-rsw`, section 7.2. Command: `pdfimages -list -f 7 -l 7 packages/appearance/platinum/resources/Apple_HIGOS8_1996_Guidelines.pdf`

### 2: Write the failing tests

`zoomGlyphs.css.test.ts`, which compiles the package's sheet as `windowChrome.css.test.ts` does and has a small reader of its own for a rule's glyph layers, one that resolves a position of the form `calc(100% - <inset>)` against the box less the line (the other file's helpers are not exported, and they place only keywords, plain percentages and lengths). The full text is Step 2 of plan `0028-rsw`, section 7.2.

### 3: Run them and see them fail

Expected: FAIL: the sheet has no rule for the attribute. The full text is Step 3 of plan `0028-rsw`, section 7.2. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/zoomGlyphs.css.test.ts`

### 4: Write the two functions and the rules

In `_mixins.scss`, the two functions after `platinum-zoom-glyph`, with a comment that cites the draft's Figure 2 and says each uses the full glyph's inset, counted from the far edge: no new number. The full text is Step 4 of plan `0028-rsw`, section 7.2.

### 5: Record the evidence and document it

In `EVIDENCE.md`, two rows under the windows table. The full text is Step 5 of plan `0028-rsw`, section 7.2.

### 6: Run the tests and the checks

Expected: PASS; the story type check prints nothing. The full text is Step 6 of plan `0028-rsw`, section 7.2. Command: `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm storybook:typecheck`

### 7: Compare with the figure in a browser

Open `HorizontalZoom` and `VerticalZoom` under Platinum at 1x in Chromium started with the pixel-parity flags, and crop each zoom box: the line is where the figure has it, 3 pixels in with 5 after it. The full text is Step 7 of plan `0028-rsw`, section 7.2. Command: `nice -n 15 pnpm storybook`

### 8: Commit

Message: `feat(platinum): the zoom boxes of a window that zooms one way`. The full text is Step 8 of plan `0028-rsw`, section 7.2. Command: `git add packages/appearance/platinum/resources/README.md packages/appearance/platinum/src/styles/_mixins.scss packages/appearance/platinum/src/styles/components/_Window.scss packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts packages/appearance/platinum/EVIDENCE.md packages/appearance/platinum/AGENTS.md src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx docs/reference/04-01-windows.md packages/appearance/platinum/resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png packages/appearance/platinum/src/styles/platinum.css.test.ts docs/reference/04-components.md`

## Acceptance Criteria

- [ ] VERIFY: pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/zoomGlyphs.css.test.ts src/PlatinumEvidence.test.ts
- [ ] Platinum draws the zoom box of a window that zooms one way as Figure 2 of the 1996 draft of the Mac OS 8 guidelines shows it, with the figure in the repository as evidence.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 7.2 gives, and the commit holds only the files this story names.

## Files

- `packages/appearance/platinum/resources/screenshots/higos8/draft-1996-figure-2-zoom-boxes.png` - New: Figure 2 of the 1996 draft of the Mac OS 8 Human Interface Guidelines: the horizontal and vertical zoom boxes.
- `packages/appearance/platinum/src/styles/zoomGlyphs.css.test.ts` - New: The tests of section 7.2.
- `packages/appearance/platinum/src/styles/_mixins.scss` - Changed: The two zoom glyph functions.
- `packages/appearance/platinum/src/styles/components/_Window.scss` - Changed: The document rules kept off a pop-up window, the pop-up partial included at the end of the window's mixin, the side bar's rules, the zoom glyph rules.
- `packages/appearance/platinum/src/styles/platinum.css.test.ts` - Changed: Its tests follow the change of section 7.2.
- `packages/appearance/platinum/resources/README.md` - Changed: The capture index: rows for the five captures and for the draft's Figure 2.
- `packages/appearance/platinum/EVIDENCE.md` - Changed: Rows for the pop-up window's measurements and the two zoom glyphs.
- `packages/appearance/platinum/AGENTS.md` - Changed: The package's guide: the four parts it draws.
- `src/SystemFolder/SystemResources/Window/ClassicyWindow.stories.tsx` - Changed: Stories of the side-titled utility window and of the zoom directions.
- `docs/reference/04-01-windows.md` - Changed: The window's new props and the parts "Pop-up windows" and the side bar.
- `docs/reference/04-components.md` - Changed: The bar's twin arrows and their order; the part attributes `data-classicy-corner` and `data-classicy-zoom-mode`.

## Work Log
