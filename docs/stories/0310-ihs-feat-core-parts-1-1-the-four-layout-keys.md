---
id: 0310-ihs
title: 'Core parts 1.1: The four layout keys'
purpose: A package can declare, with four optional layout keys, that it draws pop-up windows, side title bars, small scroll bars and a set of scroll arrow layouts; absent, each key keeps what the core does today.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-29T06:06:30.197Z"
updated: "2026-12-29T13:29:54.600Z"
started: "2026-12-29T13:08:41.212Z"
completed: "2026-12-29T13:29:54.600Z"
tags:
  - kaleidoscope
  - core-parts
  - core
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 44
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - src/Appearance/ClassicyAppearancePackage.ts
      - src/Appearance/ClassicyAppearancePackageSchema.ts
      - src/Appearance/ClassicyAppearancePackageSchema.test.ts
      - src/Appearance/ClassicyAppearanceDefaults.ts
  plans:
    - ["0028-rsw", "included", ["1.1"]]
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

# Core parts 1.1: The four layout keys

## Problem Statement

The layout type and its schema have no way for a package to say it draws a pop-up window, a utility window titled down its side, small scroll bars or more than one arrow layout. The type and the schema need `window.popup`, `window.sideTitleBar`, `scrollBar.small` and `scrollBar.arrows`, with the three arrow layout names exported.

This story is section 1.1 of implementation plan `0028-rsw` ("The four layout keys"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0027-oi2`).

**Impact:** Every later section reads one of these keys. Without them a new part would appear under System 7 and Windows 98, which the owner ruled out.

## Steps

### 1: Write the failing tests

In `ClassicyAppearancePackageSchema.test.ts`, in the describe that holds the table `window.%s takes %j and refuses %j` and its helpers `shell` and `issues`. The full text is Step 1 of plan `0028-rsw`, section 1.1.

### 2: Run them and see them fail

Expected: FAIL. The full text is Step 2 of plan `0028-rsw`, section 1.1. Command: `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts`

### 3: Add the keys to the type and the schema

In the type, each key gets a doc comment of the kind its neighbors have: what a package that sets it draws, and that an absent key keeps what the core does without it. The full text is Step 3 of plan `0028-rsw`, section 1.1.

### 4: Run the tests and the type check

Expected: PASS, the new tests and every test the file already had, among them `the shipped layouts` parsing to themselves; `ClassicyAppearanceDefaults.test.ts` still finds no runtime import in the leaf; `tsc` prints nothing. The full text is Step 4 of plan `0028-rsw`, section 1.1. Command: `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/Appearance/ClassicyAppearanceDefaults.test.ts && pnpm exec tsc --noEmit -p .`

### 5: Commit

Message: `feat(appearance): layout keys for pop-up windows, side title bars, small scroll bars and arrow layouts`. The full text is Step 5 of plan `0028-rsw`, section 1.1. Command: `git add src/Appearance/ClassicyAppearancePackage.ts src/Appearance/ClassicyAppearancePackageSchema.ts src/Appearance/ClassicyAppearancePackageSchema.test.ts src/Appearance/ClassicyAppearanceDefaults.ts`

## Acceptance Criteria

- [x] VERIFY: pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts
- [x] A package can declare, with four optional layout keys, that it draws pop-up windows, side title bars, small scroll bars and a set of scroll arrow layouts; absent, each key keeps what the core does today.
- [x] The section's new tests were seen to fail before the implementation was written.
- [x] The work is committed with the message section 1.1 gives, and the commit holds only the files this story names.

## Files

- `src/Appearance/ClassicyAppearanceDefaults.ts` - Changed: The leaf module of defaults: the names of the three arrow layouts, which the schema reads at load.
- `src/Appearance/ClassicyAppearancePackage.ts` - Changed: The layout type: the four optional keys and the names of the three arrow layouts.
- `src/Appearance/ClassicyAppearancePackageSchema.ts` - Changed: The layout's schema: the four keys and their bad values.
- `src/Appearance/ClassicyAppearancePackageSchema.test.ts` - Tests

## Work Log

### 2026-12-29T13:29:53.638Z - Built the four optional layout keys (window.popup, window.sideTitleBar, scrollBar.small, scrollBar.arrows) in the type and schema, with CLASSICY_SCROLL_ARROWS and ClassicyScrollArrows exported from the defaults leaf and the package module; commit 151abad25. New tests seen failing first (5 failed, 277 passed), then 282 passed; tsc clean; all of src/Appearance 2536 passed. In the running example app a Platinum copy with all four keys registered, and copies with a repeated arrow name, an empty list and popup "yes" were refused by path. No deviations.
