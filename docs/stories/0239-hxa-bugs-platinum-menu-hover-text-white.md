---
id: 0239-hxa
title: 'Platinum: a menu item''s text turns white when the item is highlighted under the pointer'
purpose: Restore Mac OS 8's white text on the highlighted menu row, lost when 4.0 moved Platinum's highlight from CSS :hover to the core's hover state.
type: bugs
status: complete
priority: "2"
effort: XS
created: "2026-12-12T19:22:25.081Z"
updated: "2026-12-12T21:05:28.218Z"
started: "2026-12-12T19:22:41.789Z"
completed: "2026-12-12T21:05:28.218Z"
tags:
  - platinum
  - menus
  - regression
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    pull_request: https://github.com/robbiebyrd/classicy/pull/405
    files:
      - packages/appearance/platinum/src/styles/components/_Menu.scss
      - packages/appearance/platinum/src/styles/menuHover.css.test.ts
  web:
    issue: https://github.com/robbiebyrd/classicy/issues/403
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
    status: in_progress
---

# Platinum: a menu item's text turns white when the item is highlighted under the pointer

## Problem Statement

Under Platinum, the row an open menu tracks under the pointer draws Mac OS 8.5's #333399 highlight but keeps its black text (issue #403: Special ▸ Reset PRAM…). Mac OS 8.x draws a highlighted item's title, command key, mark and submenu triangle white.

4.0 (#347, f55cfe560) removed the base sheet's `li:hover` rule, which carried `color: var(--color-white)`, and made the highlight each package's, keyed on the core's `hover` state class (`ClassicyMenuTrackedItem.internal.ts`). Platinum's replacement rule sets only `background-color` and `box-shadow`. An item held open on its submenu stays correct because the base `:where(.classicyMenuItem).open` rule still sets white. System 7 and Windows 98 still key on `:hover` with an explicit color and are unaffected.

**Issue:** `packages/appearance/platinum/src/styles/components/_Menu.scss:62`: `:is(#{$lists}) .classicyMenuItem:not(.disabled).hover` declares no `color`. `menuHover.css.test.ts` checks the selector exists, not what it declares.

**Impact:** Every Platinum pull-down, submenu, contextual menu and bevel-button menu shows black text on the dark highlight: low contrast, and not what Mac OS 8 draws.

## Steps

### 1: Failing test

Extend `packages/appearance/platinum/src/styles/menuHover.css.test.ts` to assert the compiled rule for `.classicyMenuItem:not(.disabled).hover` declares `color: var(--color-white)`; run it and see it fail.

### 2: Fix the ink

Add `color: var(--color-white);` to the highlight rule in `packages/appearance/platinum/src/styles/components/_Menu.scss` (line 62). Title, `kbd`, the marks and the submenu triangle follow by inheritance and `currentColor`; dimmed rows stay excluded by `:not(.disabled)`.

### 3: Sweep for the same gap

Search the packages' sheets for any other rule keyed on `.hover` that paints a highlight without a text color.

### 4: Browser check

In Storybook under Platinum (Chromium and Firefox): a plain row, a row with a command key, a checked row and a submenu row turn white under the pointer; with the keyboard tracking last, the row under a resting pointer drops its highlight (the bevel pop-up's `color: inherit` cancel still wins).

### 5: Land

Lint and the Platinum package's tests pass; open a PR referencing #403.

## Acceptance Criteria

- [x] VERIFY: `pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/menuHover.css.test.ts` passes, with an assertion that the `.hover` highlight rule declares `color: var(--color-white)` (failing before the fix).
- [x] VERIFY: `pnpm --filter @classicy/appearance-platinum exec vitest run` passes.
- [x] VERIFY: `pnpm lint` passes.
- [x] [MANUAL] Under Platinum, a highlighted menu row's title, command key, check mark and submenu triangle draw white in Chromium and Firefox; dimmed rows never highlight.

## Files

- `packages/appearance/platinum/src/styles/components/_Menu.scss` - The tracked-row highlight rule declares the white text ink.
- `packages/appearance/platinum/src/styles/menuHover.css.test.ts` - Asserts the highlight rule's text color.

## Work Log

### 2026-12-12T19:27:38.018Z - Worktree ../classicy-403 on fix/403-platinum-menu-hover-ink. menuHover.css.test.ts asserts the .hover rule's white ink (failed before, passes after). _Menu.scss highlight rule declares color: var(--color-white). Sweep: every other .hover rule (placards in all three packages) already sets its ink; BevelButton's two are cancels. Platinum suite 942/942; pnpm lint exit 0. Storybook probe (with-app-menu, default): 29 hovered rows white (title, kbd, submenu triangle) in Chromium and Firefox, 0 wrong.

### 2026-12-12T19:44:23.417Z - PR #405 (https://github.com/robbiebyrd/classicy/pull/405), commit a7e7dcfc4 on fix/403-platinum-menu-hover-ink. Example app (build:source, port 5193) Special > Reset PRAM... white on #333399 in Chromium and Firefox. Manual criterion left for the owner.

### 2026-12-12T21:05:27.444Z - 2026-12-12: fix merged as PR #405 (9eb371986, 2026-12-12T20:32Z), closing issue #403. Criterion 4 checked on the owner's word and the earlier Playwright hover probe: 29 highlighted rows (titles, command keys, check marks, submenu triangle, including Special ▸ Reset PRAM…) drew white in Chromium, and Firefox matched; dimmed rows never highlight because the rule is .classicyMenuItem:not(.disabled).hover. Closed at the owner's request.
