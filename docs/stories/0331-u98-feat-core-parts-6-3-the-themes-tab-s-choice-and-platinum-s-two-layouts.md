---
id: 0331-u98
title: 'Core parts 6.3: The Themes tab''s choice and Platinum''s two layouts'
purpose: The Themes tab offers the active package's arrow layouts in a pop-up menu in place of the Smart Scrolling check box, and Platinum lists its two.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-12-29T06:07:02.034Z"
updated: "2026-12-29T15:51:57.314Z"
started: "2026-12-29T15:01:05.590Z"
completed: "2026-12-29T15:51:57.314Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 65
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.tsx
      - packages/appearance/platinum/src/platinum.json
      - packages/appearance/platinum/src/ClassicyPlatinum.test.ts
      - src/SystemFolder/Finder/FinderOpenWith.look.test.ts
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.stories.tsx
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx
  stories:
    - ["0329-vkb", "depends"]
  plans:
    - ["0028-rsw", "included", ["6.3"]]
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

# Core parts 6.3: The Themes tab's choice and Platinum's two layouts

## Problem Statement

The Themes tab has a check box that switches Smart Scrolling under every package, though only Platinum draws it. The control has to list the layouts the active package draws, and to be absent under a package with one.

This story is section 6.3 of implementation plan `0028-rsw` ("The Themes tab's choice and Platinum's two layouts"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** The third layout could not be chosen, and System 7 and Windows 98 would keep a control that does nothing.

## Steps

### 1: Change the tests first

In `ClassicyAppearanceManager.Themes.test.tsx`, replace the describe of the Smart Scrolling check box and keep its `it("is titled 'Themes'")`; change `baseProps` to the new props and remove the helper `smartScrollingBox`; rewrite `it("sits directly after the Smart Scrolling checkbox")` as sitting directly after the scroll arrow menu; and drop `toggleSmartScrolling` from the double-click test's props. The full text is Step 1 of plan `0028-rsw`, section 6.3.

### 2: Run them and see them fail

Expected: FAIL: the tab draws the check box and Platinum's layout has no `arrows`. The full text is Step 2 of plan `0028-rsw`, section 6.3. Command: `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx && pnpm --filter @classicy/appearance-platinum exec vitest run src/ClassicyPlatinum.test.ts`

### 3: Draw the menu and wire it

In the Themes tab, the pop-up menu where the check box was, built as the tab's other pop-up menus are; its `onChangeFunc` passes the chosen value to `setScrollArrows` when it is one of the three names. The full text is Step 3 of plan `0028-rsw`, section 6.3.

### 4: Run the tests

Expected: PASS, with every other test of the Appearance control panel; `ClassicyAppearanceManager.stories.tsx`, which passes the old props to the tab's hook, is changed to the new ones, and so is any other caller the type check names. The full text is Step 4 of plan `0028-rsw`, section 6.3. Command: `pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck`

### 5: Commit

Message: `feat(appearance): choose the scroll arrow layout on the Themes tab`. The full text is Step 5 of plan `0028-rsw`, section 6.3. Command: `git add src/SystemFolder/ControlPanels/AppearanceManager packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/ClassicyPlatinum.test.ts src/SystemFolder/Finder/FinderOpenWith.look.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx
- [x] The Themes tab offers the active package's arrow layouts in a pop-up menu in place of the Smart Scrolling check box, and Platinum lists its two.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 6.3 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx` - Changed: The Themes tab: the scroll arrow menu in place of the check box.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.tsx` - Changed: The control panel: the menu's wiring.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.stories.tsx` - Changed: The control panel's stories, on the Themes tab's new props.
- `packages/appearance/platinum/src/platinum.json` - Changed: Platinum's layout keys and its small bar knobs.
- `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/Finder/FinderOpenWith.look.test.ts` - Changed: Its tests follow the change of section 5.2.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.test.tsx` - Tests

## Work Log

### 2026-12-29T15:51:55.298Z - Built the Themes tab's scroll arrow menu (appearance_scroll_arrows, "Scroll arrows:") in place of the Smart Scrolling check box, wired to ClassicyDesktopSetScrollArrows, and Platinum's scrollBar.arrows ["together", "single"]; commit 6663637b4. Failing first: 10 core and 2 Platinum tests; passing: 1108 core, 1190 Platinum, tsc and storybook:typecheck exit 0. Deviation: three added tests of the real panel's wiring. Browser check: menu under Platinum only, choice stored and kept over package switches and a reload. Known and not fixed: after a change between the two layouts the thumb stays at the old offset until the next scroll (track starts at 159, thumb at 142), first reported by 6.2.
