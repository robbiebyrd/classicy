---
id: 0286-rvv
title: 'Kaleidoscope 3.6: The CSS of one window kind'
purpose: The rules of one window kind are written from its model, under the package scope.
type: feat
status: complete
priority: "3"
effort: L
created: "2026-12-29T03:59:33.026Z"
updated: "2026-12-29T18:32:29.725Z"
started: "2026-12-29T17:40:59.808Z"
completed: "2026-12-29T18:32:27.380Z"
tags:
  - kaleidoscope
  - windows
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 20
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/src/emit/frameCss.ts
      - packages/kaleidoscope-converter/src/emit/frameCss.test.ts
  stories:
    - ["0285-pv9", "depends"]
    - ["0280-885", "depends"]
  plans:
    - ["0026-dxy", "included", ["3.6"]]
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

# Kaleidoscope 3.6: The CSS of one window kind

## Problem Statement

A fitted model is not yet CSS. `frameRules` writes a window kind's rules from its `WindowModel`, every selector starting with the package scope and the kind's selector. A model of the built-in frame gives no rules: its window keeps Platinum's frame, which the theme of section 7.1 colors.

This story is section 3.6 of implementation plan `0026-dxy` ("The CSS of one window kind"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** No converted package could draw a window.

## Steps

### 1: Write the failing tests

On the fixture, with `scope = scopeOf("kaleidoscope-test")`. The full text is Step 1 of plan `0026-dxy`, section 3.6.

### 2: Run them and see them fail

Expected: FAIL, `frameRules` is not exported. The full text is Step 2 of plan `0026-dxy`, section 3.6. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts`

### 3: Implement `frameRules`

Layout, as the spike proved it for the document window. The full text is Step 3 of plan `0026-dxy`, section 3.6.

### 4: Run them and see them pass

Expected: PASS. The full text is Step 4 of plan `0026-dxy`, section 3.6. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts`

### 5: Commit

Message: `feat(kaleidoscope): the CSS of a converted window frame`. The full text is Step 5 of plan `0026-dxy`, section 3.6. Command: `git add packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/emit/frameCss.test.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts
- [x] The rules of one window kind are written from its model, under the package scope.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 3.6 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/src/emit/frameCss.ts` - New: The rules of one window kind and its grow box
- `packages/kaleidoscope-converter/src/emit/frameCss.test.ts` - Tests

## Work Log

### 2026-12-29T18:32:29.725Z - Built frameRules and WindowKind (src/emit/frameCss.ts), plus FrameState.titleColor, tiledFill and asPageDraws in src/models/frame.ts; commit 6cdd482e2577d84efacfe3fbfb0eafa20ce7d838. Tests: 28 pass in frameCss.test.ts, 125 across emit, models, check and sample; tsc rc 0. Chromium and Firefox at 4 window sizes: document window (active, inactive, collapsed, 3 pressed boxes), dialog and alert 0 pixels different from the model's drawing; movable-modal 4276 to 7860 different, not looked into, left to 5.2; utility windows and movable alerts not drawn in a browser. Several stretched fills on a side: 0 in Chromium with the controls branch's tie rule, up to 78 pixels in Firefox. Deviations: frame.ts changed though not listed (title color, approximate marks that reach the checks); shares add i.25px because Chromium rounds whole thirds down; places counted from the other pieces' share; the tiled top side of a dialog clipped by ::after's side padding; two new approximate reasons for tiles one box cannot clip; collapsed rules from the open frame where the scheme has no collapsed form. Defect found, in no section's text: a window with a header keeps Platinum's --window-contents-header-chrome-height, so its contents cover the frame's bottom side. After review: Review fixes to 3.6 (941b27ad69): the title's art runs on behind the proxy icon (16px, 3px gap; 0 pixels different in Chromium and Firefox at three sizes, active, inactive and collapsed); `--window-contents-header-chrome-height` is published (top inset plus 22px; contents end 14px above the window's bottom); no pressed rules or pictures for an inactive window; new `checksOf(model, kind)` marks a frame approximate where its window hides its title (not called yet: for `parts/windows.ts`); tests added for the inactive art, `builtIn`, a title with no fill before it and clear trail runs. Left open: Platinum's header shadow over the frame (359 to 465 pixels, 45 for the status form, until 6.6), and 25 pixels on a title too long for the bar without an icon at 316 and 317 wide.
