---
id: 0031-05e
title: 'OS/2 Warp Appearance Package: implementation'
type: impl
status: pending
priority: "3"
effort: XL
created: "2027-01-02T04:30:31.759Z"
updated: "2027-01-02T19:54:08.050Z"
tags:
  - appearance-package
  - os2
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  plans:
    - ["0030-puz", "parent"]
    - ["0028-rsw", "depends"]
progress:
  "1":
    status: pending
  "1.1":
    status: pending
  "1.2":
    status: pending
  "1.3":
    status: pending
  "1.4":
    status: pending
  "2":
    status: pending
  "2.1":
    status: pending
  "2.2":
    status: pending
  "2.3":
    status: pending
  "3":
    status: pending
  "3.1":
    status: pending
  "3.2":
    status: pending
  "4":
    status: pending
  "4.1":
    status: pending
  "4.2":
    status: pending
  "4.3":
    status: pending
  "4.4":
    status: pending
  "4.5":
    status: pending
  "4.6":
    status: pending
  "4.7":
    status: pending
  "5":
    status: pending
  "5.1":
    status: pending
  "5.2":
    status: pending
  "5.3":
    status: pending
---

# OS/2 Warp Appearance Package: implementation

## Summary

**Goal:** Build and prepare for release `@classicy/appearance-os2warp`, the OS/2 Warp 4 look and main shell that design 0030-puz describes.

**Problem:** The design is settled, and no part of it exists: the core has no Window List, and its taskbar always starts at the bottom with a button for each window.

**Approach:** Add the core behavior first, behind optional layout keys, and prove that the other packages did not change. Then gather the evidence and art, build the package, draw it control by control against captures, and finish with the release steps.

---

# Part 2 — Implementation

**Architecture:** The core gains three `taskbar` keys and one `windowList` flag. The package is data, styles and art that declare them. The core never names the package.

**Tech Stack:** React, TypeScript, SCSS, Vite, Vitest, Storybook, pnpm workspace; QEMU for the reference captures.

## Constraints

- With a new layout key absent, the core behaves as it does today.
- No pixel or color literals in SCSS, no `!important`, and no hand edits to generated files.
- Library code logs through `classicyLog`, and assets are read at render.
- The package imports only `@classicy/classicy`.
- A new core component is styled in every Appearance Package before its phase ends.
- The disc image and its contents are untrusted: nothing from it runs outside an emulator without a network, and the image is never committed.
- Phases 1 and 2 do not depend on each other. Each section ends in a commit that passes its own tests.

## Phase 1: Core: the bar and the Window List

### 1.1: Taskbar keys

**Files:**
- Modify: `src/Appearance/ClassicyAppearancePackage.ts`
- Modify: `src/Appearance/ClassicyAppearancePackageSchema.ts`
- Modify: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar.tsx`
- Modify: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarDock.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager.tsx`
- Test: `src/Appearance/ClassicyAppearancePackageSchema.test.ts`
- Test: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar.test.tsx`
- Test: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarDock.test.tsx`

**Depends on:** none

**Interfaces:**
- Produces: `layout.taskbar.defaultEdge`, `windowButtons` and `startTooltip`.

- [ ] **Step 1: Bring the branch up to pull request 423's** — The work is based on `feat/core-parts`, which changes the same schema. Once 423 has merged, merge `main` instead and point this work's pull request at `main`. — `git fetch origin feat/core-parts && git merge --no-edit origin/feat/core-parts`
- [ ] **Step 2: Shoot the parity baseline** — Every story of the three existing packages, before any change. `bin/parity/README.md` has the arguments.
- [ ] **Step 3: Write the failing schema tests** — `defaultEdge` takes top, right, bottom or left; `windowButtons` a boolean; `startTooltip` the same text rule as `startLabel`. Each may be absent.
- [ ] **Step 4: Write the failing component tests** — With `defaultEdge: "top"` and no stored edge the root has `classicyTaskbarEdgeTop` and the band is on top; a stored edge wins; an absent key gives the bottom. With `windowButtons: false` no `.classicyTaskbarTasks` is drawn. `startTooltip` replaces "Click here to begin."
- [ ] **Step 5: Confirm they fail** — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Taskbar`
- [ ] **Step 6: Implement** — Add the three optional keys to the layout type and schema. Give `classicyTaskbarEdge` a second argument, the default edge, `"bottom"` when absent, and pass the layout's from `ClassicyTaskbar` and from every other reader of the edge. Skip `ClassicyTaskbarTasks` under `windowButtons: false`.
- [ ] **Step 7: Confirm they pass** — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Taskbar`
- [ ] **Step 8: Commit**

### 1.2: The Window List

**Files:**
- Create: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowList.tsx`
- Create: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowListRows.internal.ts`
- Create: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowList.scss`
- Test: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowList.test.tsx`
- Test: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowListRows.test.ts`

**Depends on:** none

**Interfaces:**
- Consumes: `Window/ClassicyWindowRegistry.internal.ts`.
- Produces: the public `ClassicyWindowList` with `open` and `onClose`, usable under any package, and `classicyWindowListRows`.

- [ ] **Step 1: Write the failing row tests** — A pure `classicyWindowListRows(entries)`: open primary windows only, minimized ones included, no modal, palette or the list itself; an app with one window is one row, and an app with several is a heading with its windows indented.
- [ ] **Step 2: Write the failing component tests** — Arrow keys and type-select move the selection; Enter and a double-click run `restore` on a minimized window and `activate` on any other, then close the list; Escape closes it and gives the focus back; a window that closes while the list is open loses its row and the next row is selected; with no windows the list says "No windows are open."
- [ ] **Step 3: Confirm they fail** — `pnpm exec vitest run src/SystemFolder/SystemResources/WindowList`
- [ ] **Step 4: Implement the rows and the component** — Read `useClassicyWindowEntries` and send commands with `runClassicyWindowCommand`. Draw it in a `ClassicyWindow` titled "Window List" that is not registered, not persisted and sends no pageview. Structure only: the package draws the look.
- [ ] **Step 5: Confirm they pass** — `pnpm exec vitest run src/SystemFolder/SystemResources/WindowList`
- [ ] **Step 6: Commit**

### 1.3: Opening the list, and the schema rule

**Files:**
- Modify: `src/Appearance/ClassicyAppearancePackage.ts`
- Modify: `src/Appearance/ClassicyAppearancePackageSchema.ts`
- Modify: `src/Appearance/vocabulary/ClassicyVocabulary.json`
- Modify: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar.tsx`
- Modify: `src/SystemFolder/SystemResources/Taskbar/useClassicyTaskbarKeys.internal.ts`
- Modify: `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx`
- Test: `src/Appearance/ClassicyAppearancePackageSchema.test.ts`
- Test: `src/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar.test.tsx`
- Test: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowList.test.tsx`

**Depends on:** 1.1, 1.2

**Interfaces:**
- Produces: `layout.windowList`.

- [ ] **Step 1: Write the failing schema tests** — `windowList: true` alone is taken. `taskbar.windowButtons: false` without `windowList` is refused at `["taskbar", "windowButtons"]`, since a minimized window would be lost. The existing rule stays: minimizing still needs a taskbar.
- [ ] **Step 2: Write the failing behavior tests** — Under `windowList`, a bar button with the part name `taskbar-window-list` opens the list; Ctrl+Esc opens and closes it and leaves the Start menu closed; holding both mouse buttons on the bare desktop opens it, and on a window or an icon does not; nothing opens it while a modal is open. Without the flag, Ctrl+Esc opens the Start menu as before.
- [ ] **Step 3: Confirm they fail** — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Taskbar src/SystemFolder/SystemResources/WindowList`
- [ ] **Step 4: Implement** — Mount the list from `ClassicyDesktop` under the flag. Read the chord from `event.buttons === 3` on a press whose target is `#classicyDesktop`, and keep the desktop's contextual menu from opening for that press.
- [ ] **Step 5: Regenerate the vocabulary and the barrels** — The new class and part names go in `ClassicyVocabulary.json`; the generated files are never edited by hand. — `node bin/generate-vocabulary.ts && pnpm generate-barrels`
- [ ] **Step 6: Confirm they pass** — `pnpm exec vitest run src/Appearance src/SystemFolder/SystemResources/Taskbar src/SystemFolder/SystemResources/WindowList`
- [ ] **Step 7: Commit**

### 1.4: Style the Window List in the three existing packages

**Files:**
- Create: `packages/appearance/platinum/src/styles/components/_WindowList.scss`
- Create: `packages/appearance/system7/src/styles/components/_WindowList.scss`
- Create: `packages/appearance/windows98/src/styles/components/_WindowList.scss`
- Create: `src/SystemFolder/SystemResources/WindowList/ClassicyWindowList.stories.tsx`
- Modify: `packages/appearance/platinum/src/styles/platinum.scss`
- Modify: `packages/appearance/system7/src/styles/system7.scss`
- Modify: `packages/appearance/windows98/src/styles/windows98.scss`
- Modify: `packages/appearance/windows98/src/styles/components/_Taskbar.scss`
- Test: `src/Appearance/ClassicyWindowListStyles.repo.test.ts`

**Depends on:** 1.3

**Interfaces:**
- Consumes: the Window List's class and part names from 1.3, and each package's own list-box knobs and colors.

- [ ] **Step 1: Write the failing repository test** — For each folder under `packages/appearance`, compile its stylesheet and require a rule for the list, a row, an indented row, the selected row and the empty message. It finds the packages itself, so `os2warp` and any later package are covered.
- [ ] **Step 2: Confirm it fails for all three packages** — `pnpm exec vitest run src/Appearance/ClassicyWindowListStyles.repo.test.ts`
- [ ] **Step 3: Draw it in Platinum** — Its list box and highlight color, in its window frame.
- [ ] **Step 4: Draw it in System 7** — The flat list with the inverted selection, in both themes.
- [ ] **Step 5: Draw it in Windows 98** — The sunken list with the scheme's Selected Items color, checked in Windows Standard, a High Contrast scheme and Windows 95, and the taskbar's Window List button.
- [ ] **Step 6: Confirm it passes** — `pnpm exec vitest run src/Appearance/ClassicyWindowListStyles.repo.test.ts`
- [ ] **Step 7: Add the stories and look at each** — At rest, with a selection, with grouped windows and empty, under each package. Compare each with that package's list box beside it.
- [ ] **Step 8: Check a converted package** — Convert the Kaleidoscope converter's Reference scheme and open the list under it. It inherits Platinum's rules; if the list is undrawn, add it to the converter's inherited rules. — `pnpm --filter @classicy/kaleidoscope-converter run test`
- [ ] **Step 9: Commit**

### 1.5: Prove the existing packages' other parts did not change

**Depends on:** 1.4

- [ ] **Step 1: Shoot and compare** — Same stories and arguments as the baseline in 1.1. Every story in the baseline must have 0 changed pixels; the Window List stories are new. A changed one is a defect in 1.1 to 1.4.
- [ ] **Step 2: Run the whole suite, the type check and lint** — `pnpm test && pnpm exec tsc --noEmit -p . && pnpm lint`

## Phase 2: Evidence and art

### 2.1: Read the disc

**Files:**
- Create: `packages/appearance/os2warp/bin/export-assets.ts`
- Test: `packages/appearance/os2warp/bin/export-assets.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: Extracted art, sounds, and the system's default colors and schemes.

- [ ] **Step 1: Download the evaluation disc** — The Internet Archive item `IBMOS2Warp49.023EvalEnglish`, into a new empty folder outside the repository. Record its file names, sizes and SHA-256 in the inventory.
- [ ] **Step 2: Unpack it without running anything on it** — OS/2 install files are packed in IBM's own formats. Use a reader that runs here, or unpack them inside the emulator and copy the results out. Record which was used.
- [ ] **Step 3: Write the extractor** — `bin/export-assets.ts` reads icons (`RT_POINTER`), bitmaps (`RT_BITMAP`) and pointers from OS/2 LX modules and standalone `.ICO`, `.PTR` and `.BMP` files, and writes WebP through `bin/classicyWebp.ts` and PNG for pointers. It checks every size and offset before reading. Test it with small files made by the test itself.
- [ ] **Step 4: Commit**

### 2.2: Reference captures

**Files:**
- Create: `packages/appearance/os2warp/EVIDENCE.md`
- Create: `packages/appearance/os2warp/resources/README.md`
- Create: `packages/appearance/os2warp/resources/screenshots/`

**Depends on:** 2.1

- [ ] **Step 1: Install Warp 4 in an emulator with no network** — QEMU first. If its display driver gives no true-color mode, use the best mode available and write that in `EVIDENCE.md`.
- [ ] **Step 2: Capture** — The desktop; WarpCenter and its menus; the Window List; an active and an inactive window; each title-bar box at rest and pressed; menus; a dialog; a settings notebook; every control at rest, pressed, disabled and with focus; scroll bars; and the pointers.
- [ ] **Step 3: Settle the design's open question** — Write the notebook tab colors, the pressed title-bar boxes and the disabled states in `EVIDENCE.md`, each with its capture.
- [ ] **Step 4: Commit the captures under `resources/screenshots`** — They are left out of the published files.

### 2.3: Asset inventory

**Files:**
- Create: `docs/os2warp-asset-inventory.md`

**Depends on:** 2.1, 2.2

- [ ] **Step 1: List every key** — Every icon, system-art, pointer, wallpaper and sound key the core and bundled apps read, in the tables of `docs/windows98-asset-inventory.md`: export with its source file and resource id, reuse of another key, or the core's image with the reason.
- [ ] **Step 2: Check the font** — Read the license text inside the Workplace Sans download and confirm it allows redistribution. Compare it at 11 px with WarpSans in a capture. If either fails, stop and ask Robbie.
- [ ] **Step 3: Commit**

## Phase 3: The package

### 3.1: Skeleton and wiring

**Files:**
- Create: `packages/appearance/os2warp/package.json`
- Create: `packages/appearance/os2warp/vite.config.ts`
- Create: `packages/appearance/os2warp/vitest.config.ts`
- Create: `packages/appearance/os2warp/tsconfig.json`
- Create: `packages/appearance/os2warp/tsconfig.build.json`
- Create: `packages/appearance/os2warp/bin/verify-dist.mjs`
- Create: `packages/appearance/os2warp/AGENTS.md`
- Create: `packages/appearance/os2warp/CLAUDE.md`
- Create: `packages/appearance/os2warp/LICENSE`
- Create: `packages/appearance/os2warp/README.md`
- Create: `packages/appearance/os2warp/src/index.ts`
- Create: `packages/appearance/os2warp/src/os2warp.json`
- Create: `packages/appearance/os2warp/src/os2warpApps.ts`
- Create: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Create: `storybook/.storybook/os2warp.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `tsconfig.json`
- Modify: `vitest.config.ts`
- Modify: `storybook/.storybook/main.ts`
- Modify: `storybook/.storybook/StorybookPackages.ts`
- Modify: `example/package.json`
- Modify: `example/vite.config.ts`
- Modify: `example/src/app.tsx`
- Test: `packages/appearance/os2warp/src/Os2WarpOneRegistry.test.ts`
- Test: `packages/appearance/os2warp/src/Os2WarpSourceImports.test.ts`
- Test: `packages/appearance/os2warp/src/Os2WarpPackageManifest.test.ts`
- Test: `packages/appearance/os2warp/src/Os2WarpPackageExports.test.ts`

**Depends on:** 1.3, 2.1

**Interfaces:**
- Produces: A registered package with a theme and a layout, and no drawn look yet.

- [ ] **Step 1: Write the failing package tests** — From Windows 98's: the package registers once into the host's registry; it imports only `@classicy/classicy`; its manifest version equals the root's; its exports resolve.
- [ ] **Step 2: Confirm they fail** — `pnpm exec vitest run packages/appearance/os2warp`
- [ ] **Step 3: Create the package** — Copy the structure, not the values, of `packages/appearance/windows98`. Its theme starts from the colors read in 2.1. Its layout is the design's, with `taskbar: { startLabel: "OS/2", defaultEdge: "top", windowButtons: false }` and `windowList: true`.
- [ ] **Step 4: Wire it into the workspace** — The build, watch and audio scripts in `package.json`, the aliases in `tsconfig.json`, `vitest.config.ts`, Storybook's `main.ts` and the example's `vite.config.ts`, Storybook's package list, and the example's import. Update the repository tests that list the packages.
- [ ] **Step 5: Confirm they pass, then build** — `pnpm install && pnpm exec vitest run packages/appearance/os2warp src/Appearance && pnpm build:source`
- [ ] **Step 6: Commit**

### 3.2: Art, pointers, font, sounds and names

**Files:**
- Create: `packages/appearance/os2warp/src/assets/os2warpAssets.ts`
- Create: `packages/appearance/os2warp/src/assets/os2warpIcons.ts`
- Create: `packages/appearance/os2warp/src/assets/os2warpFonts.internal.ts`
- Create: `packages/appearance/os2warp/src/assets/os2warpWallpapers.ts`
- Create: `packages/appearance/os2warp/src/assets/sounds/os2warp.ts`
- Modify: `packages/appearance/os2warp/src/index.ts`
- Modify: `packages/appearance/os2warp/src/os2warpApps.ts`
- Test: `packages/appearance/os2warp/src/assets/os2warpInventory.test.ts`
- Test: `packages/appearance/os2warp/src/assets/os2warpAssets.test.ts`
- Test: `packages/appearance/os2warp/src/Os2WarpAppIdentities.test.tsx`

**Depends on:** 2.3, 3.1

- [ ] **Step 1: Write the failing tests** — The inventory and the registration agree row by row; every key resolves to an image; each pointer has its hotspot; the alert sounds play from the sprite; the names show on the desktop, in menus and in title bars.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run`
- [ ] **Step 3: Export and register** — The Trash is named Shredder and keeps the core's behavior; the startup disk is "Drive C". The font's license file ships beside it.
- [ ] **Step 4: Build the sound sprite** — `pnpm build:audio`
- [ ] **Step 5: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run`
- [ ] **Step 6: Commit**

## Phase 4: The look

### 4.1: Windows and dialogs

**Files:**
- Create: `packages/appearance/os2warp/src/styles/components/_Window.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Dialog.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Alert.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_FileDialog.scss`
- Modify: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Modify: `packages/appearance/os2warp/EVIDENCE.md`
- Test: `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`

**Depends on:** 3.1

- [ ] **Step 1: Write the failing style tests** — In `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`: one test for each part and state named here, checking the compiled rule and that every value comes from a knob or a color token.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 3: Write the partials** — The 4 px beveled frame, the 16 px title bar, the system-menu icon, the three boxes and their pressed states, the window menu bar, inactive windows, palettes, dialogs and message boxes.
- [ ] **Step 4: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 5: Compare with the reference** — Add the stories, shoot them at 1x beside the matching capture from 2.2, and correct each pixel that differs. Write each measured value and its capture in `packages/appearance/os2warp/EVIDENCE.md`.
- [ ] **Step 6: Commit**

### 4.2: WarpCenter and the Window List

**Files:**
- Create: `packages/appearance/os2warp/src/styles/components/_Taskbar.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_StartMenu.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_TaskbarProperties.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_ShellDialog.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_WindowList.scss`
- Modify: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Modify: `packages/appearance/os2warp/EVIDENCE.md`
- Test: `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`

**Depends on:** 1.3, 3.1

- [ ] **Step 1: Write the failing style tests** — In `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`: one test for each part and state named here, checking the compiled rule and that every value comes from a knob or a color token.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 3: Write the partials** — The 22 px bar with the OS/2 button, the object tray, the status area and the clock, at every edge; the button's menu; and the Window List with its gray selection.
- [ ] **Step 4: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 5: Compare with the reference** — Add the stories, shoot them at 1x beside the matching capture from 2.2, and correct each pixel that differs. Write each measured value and its capture in `packages/appearance/os2warp/EVIDENCE.md`.
- [ ] **Step 6: Commit**

### 4.3: Menus

**Files:**
- Create: `packages/appearance/os2warp/src/styles/components/_Menu.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_MenuBar.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_PopUpMenu.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Separator.scss`
- Modify: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Modify: `packages/appearance/os2warp/EVIDENCE.md`
- Test: `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`

**Depends on:** 3.1

- [ ] **Step 1: Write the failing style tests** — In `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`: one test for each part and state named here, checking the compiled rule and that every value comes from a knob or a color token.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 3: Write the partials** — Menu bars, pull-down, cascaded and contextual menus, with selected, checked and disabled items.
- [ ] **Step 4: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 5: Compare with the reference** — Add the stories, shoot them at 1x beside the matching capture from 2.2, and correct each pixel that differs. Write each measured value and its capture in `packages/appearance/os2warp/EVIDENCE.md`.
- [ ] **Step 6: Commit**

### 4.4: Buttons and fields

**Files:**
- Create: `packages/appearance/os2warp/src/styles/components/_Button.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Checkbox.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_RadioInput.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_TextField.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_LittleArrows.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_ControlGroup.scss`
- Modify: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Modify: `packages/appearance/os2warp/EVIDENCE.md`
- Test: `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`

**Depends on:** 3.1

- [ ] **Step 1: Write the failing style tests** — In `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`: one test for each part and state named here, checking the compiled rule and that every value comes from a knob or a color token.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 3: Write the partials** — Push buttons with the default and focus marks, bevel buttons, check boxes, radio buttons, entry fields, spin buttons and group boxes, in every state.
- [ ] **Step 4: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 5: Compare with the reference** — Add the stories, shoot them at 1x beside the matching capture from 2.2, and correct each pixel that differs. Write each measured value and its capture in `packages/appearance/os2warp/EVIDENCE.md`.
- [ ] **Step 6: Commit**

### 4.5: Scroll bars, sliders, lists and notebooks

**Files:**
- Create: `packages/appearance/os2warp/src/styles/components/_ScrollBar.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Slider.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_ProgressBar.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_ListBox.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Table.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Tabs.scss`
- Modify: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Modify: `packages/appearance/os2warp/EVIDENCE.md`
- Test: `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`

**Depends on:** 3.1

- [ ] **Step 1: Write the failing style tests** — In `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`: one test for each part and state named here, checking the compiled rule and that every value comes from a knob or a color token.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 3: Write the partials** — Scroll bars with the ribbed thumb, sliders, progress bars, lists, details views, trees with plus and minus boxes, and notebook tabs from the `notebook` color family.
- [ ] **Step 4: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 5: Compare with the reference** — Add the stories, shoot them at 1x beside the matching capture from 2.2, and correct each pixel that differs. Write each measured value and its capture in `packages/appearance/os2warp/EVIDENCE.md`.
- [ ] **Step 6: Commit**

### 4.6: Desktop, bundled apps and help

**Files:**
- Create: `packages/appearance/os2warp/src/styles/components/_Desktop.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_Icon.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_AppearanceManager.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_BalloonHelp.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_AppleGuide.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_HyperCard.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_ForcedColors.scss`
- Create: `packages/appearance/os2warp/src/styles/components/_ControlStrip.scss`
- Modify: `packages/appearance/os2warp/src/styles/os2warp.scss`
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Modify: `packages/appearance/os2warp/EVIDENCE.md`
- Test: `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`

**Depends on:** 3.1, 3.2

- [ ] **Step 1: Write the failing style tests** — In `packages/appearance/os2warp/src/styles/os2warp.css.test.ts`: one test for each part and state named here, checking the compiled rule and that every value comes from a knob or a color token.
- [ ] **Step 2: Confirm they fail** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 3: Write the partials** — Desktop icons and their hatched open state, the blue desktop, and every other class that Windows 98's sheet draws. Compare the two sheets' class lists and leave no undrawn part.
- [ ] **Step 4: Confirm they pass** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/styles`
- [ ] **Step 5: Compare with the reference** — Add the stories, shoot them at 1x beside the matching capture from 2.2, and correct each pixel that differs. Write each measured value and its capture in `packages/appearance/os2warp/EVIDENCE.md`.
- [ ] **Step 6: Commit**

### 4.7: Color schemes from the disc

**Files:**
- Modify: `packages/appearance/os2warp/src/os2warp.json`
- Test: `packages/appearance/os2warp/src/os2warp.test.ts`

**Depends on:** 4.1, 4.2, 4.3, 4.4, 4.5, 4.6

- [ ] **Step 1: List the schemes read in 2.1** — Keep a scheme only when every color it sets maps to one the package draws. If none can be read exactly, skip this section and say so in the README.
- [ ] **Step 2: Write the failing test** — Each preset is complete, names the package and keeps the defaults' measurements.
- [ ] **Step 3: Add them as presets** — Under their own Warp names.
- [ ] **Step 4: Confirm it passes** — `pnpm --filter @classicy/appearance-os2warp exec vitest run src/os2warp.test.ts`
- [ ] **Step 5: Commit**

## Phase 5: Documentation, release and final check

### 5.1: Scaffolder and release steps

**Files:**
- Modify: `.github/workflows/push.yml`
- Modify: `bin/npm-bootstrap-trusted-publishing.sh`
- Modify: `bin/check-host-types.ts`
- Modify: `packages/create-classicy/index.js`
- Modify: `packages/create-classicy/README.md`
- Test: `bin/classicyReleaseWorkflow.test.ts`
- Test: `bin/npmBootstrapTrustedPublishing.test.ts`
- Test: `bin/checkHostTypes.test.ts`
- Test: `packages/create-classicy/index.test.js`

**Depends on:** 3.1

- [ ] **Step 1: Update the failing tests first** — `bin/classicyReleaseWorkflow.test.ts`, `bin/npmBootstrapTrustedPublishing.test.ts`, `bin/checkHostTypes.test.ts` and `packages/create-classicy/index.test.js`, each with the new package.
- [ ] **Step 2: Confirm they fail** — `pnpm exec vitest run bin packages/create-classicy`
- [ ] **Step 3: Implement** — The version sync, publish and wait steps in `push.yml`, the bootstrap script with this package's first release, the host-types check, and `--appearance os2warp`.
- [ ] **Step 4: Confirm they pass** — `pnpm exec vitest run bin packages/create-classicy`
- [ ] **Step 5: Commit**

### 5.2: Documentation

**Files:**
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/APPEARANCE-PACKAGES.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/architecture/windows-shell.md`
- Modify: `docs/architecture/theming.md`
- Modify: `docs/architecture/overview.md`
- Modify: `docs/UPGRADING.md`

**Depends on:** 4.6

- [ ] **Step 1: Write the public documentation** — The new layout keys, the package in the packages guide and the root README, its own README and the release notes.
- [ ] **Step 2: Write the internal documentation** — The bar's keys and the Window List in `windows-shell.md`, and the package in the root `AGENTS.md` table and commands. Add Robbie's rule to its Hard rules, with its full text in `theming.md`: a new core component is styled in every Appearance Package.
- [ ] **Step 3: Run the documentation tests** — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`
- [ ] **Step 4: Commit**

### 5.3: Final check

**Depends on:** 1.5, 4.7, 5.1, 5.2

- [ ] **Step 1: Use the desktop by hand in the example app** — Load Warp alone, then with all four packages. Minimize windows and bring them back with the bar button, Ctrl+Esc and both mouse buttons. Switch to each package and back with windows minimized. Reload. Repeat at interface scales 1, 1.25 and 1.5, in Chromium and Firefox.
- [ ] **Step 2: Repeat the parity comparison** — Against the baseline from 1.1: 0 changed pixels for Platinum, System 7 and Windows 98.
- [ ] **Step 3: Run CI's five checks** — `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`
- [ ] **Step 4: Open the pull request as a draft** — With desktop pictures beside the reference captures. List Robbie's step: run the npm bootstrap for the new package shortly before the merge.

## Acceptance Criteria

- [ ] A host that imports only `@classicy/appearance-os2warp` gets a complete desktop, with no missing art and no logged error.
- [ ] The bar starts along the top with no window buttons, and an edge the user drags it to is kept after a reload.
- [ ] Every minimized window can be brought back from the Window List, opened by the bar button, Ctrl+Esc or both mouse buttons on the desktop.
- [ ] Platinum, System 7 and Windows 98 show 0 changed pixels in every story of the baseline.
- [ ] Platinum, System 7, Windows 98 and OS/2 Warp each draw the Window List in their own look, in every theme they ship.
- [ ] Window frames, menus and controls match the Warp 4 captures, and each remaining difference is listed in `EVIDENCE.md`.
- [ ] Every asset has a row in the inventory with its source, and Workplace Sans ships with its license.
- [ ] CI's five checks pass.

## Self-Review

| Requirement | Delivered by |
|---|---|
| WarpCenter along the top | 1.1, 4.2 |
| Window List and its three ways in | 1.2, 1.3 |
| Schema rule against lost windows | 1.3, Step 1 |
| IBM's art from the Internet Archive disc, with an inventory | 2.1, 2.3, 3.2 |
| Workplace Sans, license checked | 2.3, Step 2 |
| Warp 4 look for every control | 4.1 to 4.6 |
| Color schemes as presets | 4.7 |
| New core components styled in every package | 1.4, 4.2 |
| Other packages' existing parts unchanged | 1.5, 5.3 |
| Release steps | 5.1 |
| Switching packages with windows hidden | 5.3, Step 1 |

**Placeholder scan:** None. The colors and sizes not yet known are named as measurements that 2.1 and 2.2 produce.
**Residual risk:** Two things are untested: whether the disc's packed files can be read outside OS/2, and whether the emulator shows Warp 4 in true color. 2.1 and 2.2 come before the package work so that either is found early.

## Next Steps

1. Robbie says to start building.
