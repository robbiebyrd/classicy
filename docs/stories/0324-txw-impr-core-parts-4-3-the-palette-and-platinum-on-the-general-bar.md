---
id: 0324-txw
title: 'Core parts 4.3: The palette and Platinum on the general bar'
purpose: The Application Switcher's horizontal palette is a side-titled utility window, and Platinum's rules for its bar are on the general class, with every drawn value unchanged.
type: impr
status: in_progress
priority: "3"
effort: M
created: "2026-12-29T06:06:50.798Z"
updated: "2026-12-29T14:33:05.516Z"
started: "2026-12-29T14:33:05.516Z"
tags:
  - kaleidoscope
  - core-parts
  - platinum
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 58
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherPalette.internal.tsx
      - src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss
      - packages/appearance/platinum/src/platinum.json
      - packages/appearance/platinum/src/styles/components/_ApplicationSwitcher.scss
      - packages/appearance/platinum/src/styles/components/_Window.scss
      - packages/appearance/platinum/src/ClassicyPlatinum.test.ts
      - src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss.test.ts
      - src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.test.tsx
      - packages/appearance/platinum/src/styles/windowChrome.css.test.ts
      - packages/appearance/platinum/src/styles/platinum.css.test.ts
      - src/Appearance/vocabulary/ClassicyCascade.repo.test.ts
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx
  stories:
    - ["0323-fka", "depends"]
  plans:
    - ["0028-rsw", "included", ["4.3"]]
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

# Core parts 4.3: The palette and Platinum on the general bar

## Problem Statement

The palette lays its own bar out and Platinum draws that bar on the palette's class. With the general rule in place the palette has to pass the prop, give up its copy of the layout, and Platinum's rules have to move to the class and its layout has to set the key.

This story is section 4.3 of implementation plan `0028-rsw` ("The palette and Platinum on the general bar"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** Two copies of the side bar's layout would drift apart, and no other utility window would get Platinum's look.

## Steps

### 1: Change the tests first

In `ClassicyPlatinum.test.ts`, each test that pins the whole layout gains `sideTitleBar: true` in its `window` object, and so does `it("publishes the layout on the desktop root")` in the core's `ClassicyDesktop.layout.test.tsx`. The full text is Step 1 of plan `0028-rsw`, section 4.3.

### 2: Run them and see them fail

Expected: FAIL: the palette's root lacks the class, the switcher's sheet still lays the bar out, and Platinum's rules are still on the palette's class. The full text is Step 2 of plan `0028-rsw`, section 4.3. Command: `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher && pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/windowChrome.css.test.ts src/styles/platinum.css.test.ts src/ClassicyPlatinum.test.ts`

### 3: Move the palette onto the prop

In the palette, pass `titleBarSide`. The full text is Step 3 of plan `0028-rsw`, section 4.3.

### 4: Move Platinum's rules onto the class

In `platinum.json`'s layout add `"sideTitleBar": true` to `window`. The full text is Step 4 of plan `0028-rsw`, section 4.3.

### 5: Follow the cascade guard

In `ClassicyCascade.repo.test.ts`, delete `HORIZONTAL` and its four entries of `TIES_THAT_NEVER_MEET`: the switcher's rule they named is gone, and the guard fails on a listed tie that no longer exists. The full text is Step 5 of plan `0028-rsw`, section 4.3.

### 6: Run the tests of every package

Expected: PASS everywhere. The full text is Step 6 of plan `0028-rsw`, section 4.3. Command: `pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher src/SystemFolder/SystemResources/Window src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx src/Appearance/vocabulary storybook/.storybook && pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm --filter @classicy/appearance-windows98 exec vitest run && git status --short packages/appearance/system7/src packages/appearance/windows98/src`

### 7: Commit

Message: `refactor(switcher): the horizontal palette is a side-titled utility window`. The full text is Step 7 of plan `0028-rsw`, section 4.3. Command: `git add src/SystemFolder/Extensions/ApplicationSwitcher packages/appearance/platinum/src/platinum.json packages/appearance/platinum/src/styles packages/appearance/platinum/src/ClassicyPlatinum.test.ts src/Appearance/vocabulary/ClassicyCascade.repo.test.ts src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx`

## Acceptance Criteria

- [ ] VERIFY: pnpm exec vitest run src/SystemFolder/Extensions/ApplicationSwitcher && pnpm --filter @classicy/appearance-platinum exec vitest run src/styles/windowChrome.css.test.ts src/ClassicyPlatinum.test.ts src/PlatinumEvidence.test.ts
- [ ] The Application Switcher's horizontal palette is a side-titled utility window, and Platinum's rules for its bar are on the general class, with every drawn value unchanged.
- [ ] The section's new tests were seen to fail before the implementation was written.
- [ ] The work is committed with the message section 4.3 gives, and the commit holds only the files this story names.

## Files

- `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherPalette.internal.tsx` - Changed: The palette passes its bar's side to the window.
- `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss` - Changed: The palette's sheet, without the side bar's layout.
- `packages/appearance/platinum/src/platinum.json` - Changed: Platinum's layout keys and its small bar knobs.
- `packages/appearance/platinum/src/styles/components/_ApplicationSwitcher.scss` - Changed: The palette's own rules, without the side bar's.
- `packages/appearance/platinum/src/styles/components/_Window.scss` - Changed: The document rules kept off a pop-up window, the pop-up partial included at the end of the window's mixin, the side bar's rules, the zoom glyph rules.
- `packages/appearance/platinum/src/ClassicyPlatinum.test.ts` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.layout.test.tsx` - Changed: Its tests follow the change of section 3.3.
- `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.scss.test.ts` - Tests
- `src/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher.test.tsx` - Tests
- `packages/appearance/platinum/src/styles/windowChrome.css.test.ts` - Tests
- `packages/appearance/platinum/src/styles/platinum.css.test.ts` - Tests
- `src/Appearance/vocabulary/ClassicyCascade.repo.test.ts` - Tests

## Work Log
