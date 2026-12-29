---
id: 0026-dxy
title: 'Kaleidoscope scheme converter: implementation'
type: impl
status: pending
priority: "3"
effort: XL
created: "2026-12-28T20:40:19.357Z"
updated: "2026-12-29T04:31:20.725Z"
tags:
  - appearance
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
  web:
    issue417: https://github.com/robbiebyrd/classicy/issues/417
    scriptoscope: https://github.com/khawkins98/scriptoscope
  plans:
    - ["0025-azx", "parent"]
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
  "1.5":
    status: pending
  "1.6":
    status: pending
  "1.7":
    status: pending
  "1.8":
    status: pending
  "2":
    status: pending
  "2.1":
    status: pending
  "2.2":
    status: pending
  "2.3":
    status: pending
  "2.4":
    status: pending
  "2.5":
    status: pending
  "2.6":
    status: pending
  "3":
    status: pending
  "3.1":
    status: pending
  "3.2":
    status: pending
  "3.3":
    status: pending
  "3.4":
    status: pending
  "3.5":
    status: pending
  "3.6":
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
  "5":
    status: pending
  "5.1":
    status: pending
  "5.2":
    status: pending
  "5.3":
    status: pending
  "6":
    status: pending
  "6.1":
    status: pending
  "6.2":
    status: pending
  "6.3":
    status: pending
  "6.4":
    status: pending
  "6.5":
    status: pending
  "6.6":
    status: pending
  "6.7":
    status: pending
  "7":
    status: pending
  "7.1":
    status: pending
  "7.2":
    status: pending
  "7.3":
    status: pending
  "8":
    status: pending
  "8.1":
    status: pending
  "8.2":
    status: pending
  "8.3":
    status: pending
  "8.4":
    status: pending
  "8.5":
    status: pending
---

# Kaleidoscope scheme converter: implementation

## Summary

**Goal:** `npx @classicy/kaleidoscope-converter <scheme file>` writes one Appearance Package for one Kaleidoscope scheme: a private npm package a host imports once, which draws the scheme's window frames, controls, menus, icons and desktop pattern, with a report that says which parts are exact. The core gains a declaration for each kind of system icon a scheme can hold and it lacked, so that every icon of a scheme has a place.

**Problem:** Design `0025-azx` is settled and a spike proved its method for document windows, but nothing of it is in the repository: no package, no part table, no check, and the core's resize still jumps when a thick frame's grow box is grabbed. A host author still has no supported way to use a scheme. The core's icon tree also has no declaration for about 55 kinds of system icon that schemes hold, so those icons would have nowhere to go.

**Approach:** Eight phases, each ending in something that runs: the core's `resizeOffset` layout key and its new icon declarations, with Mac OS 8.5's own pictures as the default package's art; the package with its read stage and its layered sheet; the window frame model; a converted package with windows only; the browser pixel check and every window kind; controls and menus; theme, pattern and icons; then the wider checks, the release wiring and the documentation. Every module is written test first against the committed Reference scheme, and a part is called exact only when two checks agree.

---

# Part 2 — Implementation

**Architecture:** The converter is a sixth workspace package, `packages/kaleidoscope-converter` (`@classicy/kaleidoscope-converter`): a Node command-line tool with no run-time dependency on the core, on Platinum or on Sass. A conversion moves one way through the seven stages of design `0025-azx`; each stage is a module with its own tests, and `src/convert.ts` runs stages 2 to 6 on what stage 1 read. The core gains one optional layout key, `layout.window.resizeOffset`, which only converted packages set. It also gains declarations for up to 55 more kinds of system icon (1.4 to 1.6), whose default pictures are read from Mac OS 8.5's own files, and a Storybook page that lists the icons each package draws (1.7).

**Spec:** design plan `0025-azx` (`docs/plans/0025-azx-dsgn-kaleidoscope-scheme-converter.md`). This plan argues from it; read both.

**For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan section by section. A section is one task with its own test cycle, and its Interfaces block names everything it takes from other sections.

**Stages and modules.**

| Stage | Modules | In and out |
|---|---|---|
| 1 Read | `src/read.ts`, `vendor/stuffit-wasm/` | The file's bytes in; a `SchemeSource` out: the manifest, the art and the object Scriptoscope's compositors take |
| 2 Plan | `src/parts.ts`, `src/parts/index.ts` | The part table (`WINDOW_ROWS`, the `ElementRow` lists, `PARTS`) matched against the source by `formsOf` and `unusedReports` |
| 3 Sample | `src/sample.ts` for windows; each `src/parts/*.ts` for its own controls | Scriptoscope's compositions, as `Image`s |
| 4 Fit | `src/models/frame.ts`, `src/models/slice.ts`, `src/models/strip.ts` | A `FrameState`, a `NineSlice`, a `Strip` or a sprite |
| 5 Check | `src/models/drawFrame.ts`, `src/models/fills.ts`, `src/check.ts` | The model drawn in memory against a composition it was not fitted with: a `Check` |
| 6 Emit | `src/emit/sheet.ts`, `src/emit/frameCss.ts`, `src/emit/controlCss.ts`, `src/emit/packageFiles.ts`, `src/parts/theme.ts`, `src/parts/icons.ts`, `src/report.ts` | `Rules`, art, the theme, the icons and the report in; the map of the package's files out |
| 7 Write | `src/write.ts`, `src/cli.ts` | The map of files in; a directory out, renamed into place when it is whole |

**Two checks make a part exact.** The first says the model is Scriptoscope's drawing: at conversion time, in Node, `checkFrameState` and `checkDrawn` draw each model at sizes it was not fitted with and count the pixels that differ from Scriptoscope's composition. It runs in every conversion, and in `pnpm test` on the fixture. The second says the page is the model's drawing: `check:pixels`, run on demand, shoots the converted package in a browser and compares each window with Scriptoscope's composition, and each control and each fill with the model's own drawing. A model therefore draws by the rules CSS follows, not by Scriptoscope's. A stretched fill is the one place the two differ: a browser samples a pixelated image at pixel centers, `floor((x + 0.5) * period / length)`, where Scriptoscope takes `floor(x * period / length)`. The model uses the browser's rule, the first check counts the pixels that differ, and such a part is `approximate`.

**Five statuses.** The design has four. This plan adds `unchecked`, because Scriptoscope 0.11.0 has no compositor that runs under Node for menus, the pop-up button, the tab pane, the window header band and the large bevel button, and draws a tab at one width only. Calling those parts approximate would make `--strict` fail for every scheme, the Reference scheme among them. That `--strict` lets an `unchecked` part pass is this plan's assumption and not yet the owner's ruling: see Next Steps.

| Status | Meaning | Under `--strict` |
|---|---|---|
| `exact` | The model drew what Scriptoscope drew at every size checked; or the part is a sprite or a color read from the scheme, which needs no check | Passes |
| `approximate` | The model differs from Scriptoscope's drawing (with the count), a state's art is missing and the nearest is used, a frame side did not fit, or the scheme uses Kaleidoscope's built-in frame | Fails, exit code 2 |
| `unchecked` | Converted from the element's own art and slice record, or from the one size Scriptoscope draws: Scriptoscope has no drawing to check it against | Passes |
| `not-converted` | The scheme has no art for the part, Classicy has no such part, or the part could not be converted. It keeps Platinum's look | Passes |
| `unused` | A form of a part that Classicy does not draw, named `<part>#<form>` | Passes |

**The part table: windows.** This is `WINDOW_ROWS` in `src/parts.ts`, in this order. A selector is written after the package scope. A grow box is two resource ids, the inactive art then the active art; each row with one has a second report part, `<part>.grow-box`.

| Part | Window type | Collapsed type | The kind's selector | Title bar | Grow box |
|---|---|---|---|---|---|
| `window.document` | `document-window` | `collapsed-document-window` | `.classicyWindow.classicyWindowDocument:not(.classicyWindowModal)` | Shown | -14334, -14333 |
| `window.movable-modal` | `movable-modal` | None | `.classicyWindow.classicyWindowModal:not(.classicyWindowModalFixed, .classicyAlertMovableWindow)` | Shown | -14310, -14309 |
| `window.dialog` | `dialog` | None | `.classicyWindow.classicyWindowModal.classicyWindowModalFixed:not(.classicyWindowRed)` | Not shown | None |
| `window.alert` | `alert` | None | `.classicyWindow.classicyWindowModal.classicyWindowModalFixed.classicyWindowRed` | Not shown | None |
| `window.movable-alert` | `movable-alert` | None | `.classicyWindow.classicyWindowModal.classicyAlertMovableWindow` | Shown | None |
| `window.utility-titled` | `titled-utility-window` | `collapsed-titled-utility` | `.classicyWindow.classicyWindowUtility.classicyWindowUtilityTitled` | Shown | -14302, -14301 |
| `window.utility-untitled` | `no-title-utility-window` | `collapsed-no-title-utility` | `.classicyWindow.classicyWindowUtility:not(.classicyWindowUtilityTitled)` | Shown | -14286, -14285 |
| `window.utility-side` | `side-floating-utility-window` | `collapsed-side-utility` | None: `kind` is `null` | | None |
| `window.popup` | `popup-window` | None | None: `kind` is `null` | | None |

The pressed forms of the close, zoom and collapse boxes come from the element with id -14330, and from -14298 for a utility window. The alternate zoom box widgets (-14329 and -14297) are not read. `window.utility-titled` is a utility window that was given the `utilityTitle` prop and a title: the class comes from that prop, so no layout key is involved, and the check host passes the prop.

**The part table: elements.** These are the `ElementRow` lists of `src/parts/`. A form is a name and Kaleidoscope's resource id, which is the same in every scheme; labels are not. A form under "Unused" is reported only when the scheme has it.

| Part | Where it is drawn | Forms | Unused forms | Checked against |
|---|---|---|---|---|
| `button.push` | `button.classicyButton` | normal -10239, pressed -10238, disabled -10240 | | `composeButton` |
| `button.default-ring` | `.classicyButton.default::before` | normal -10231, disabled -10232 | | `composeButton` with `default: true` |
| `bevel-button.small` | Platinum's bevel button selector with `.classicyBevelButtonBevelSmall` | off -10175, offPressed -10174, offDisabled -10176, on -10172, onPressed -10171, onDisabled -10173 | | `composeBevelButton` with `small: true` |
| `bevel-button.normal` | The same selector with neither size class | off -10166, offPressed -10165, offDisabled -10167, on -10163, onPressed -10162, onDisabled -10164 | | `composeBevelButton` |
| `bevel-button.large` | The same selector with `.classicyBevelButtonBevelLarge` | off -10157, offPressed -10156, offDisabled -10158, on -10154, onPressed -10153, onDisabled -10155 | | Nothing: `unchecked` |
| `checkbox` | `input.classicyCheckbox` | off -9503, offPressed -9502, offDisabled -9504, on -9500, onPressed -9499, onDisabled -9501, mixed -9497, mixedPressed -9496, mixedDisabled -9498 | | A sprite: no check |
| `checkbox.alternate` | `input.classicyCheckbox.classicyCheckboxX` | on -9494, onPressed -9493, onDisabled -9495 | | A sprite: no check |
| `radio` | `.classicyRadioInputWrapper` | off -9491, offPressed -9490, offDisabled -9492, on -9488, onPressed -9487, onDisabled -9489, mixed -9485, mixedPressed -9484, mixedDisabled -9486 | | A sprite: no check |
| `little-arrows` | `.classicyLittleArrows` | normal -10047, disabled -10048, pressedUp -10046, pressedDown -10045 | | A sprite: no check |
| `disclosure` | `svg.classicyTriangle.classicyTriangleRightClosed` and `.classicyTriangleRightOpen` | closed -10111, closedPressed -10110, open -10103, openPressed -10102, closedInactive -10112, openInactive -10104, opening1 -10109, opening2 -10108, opening3 -10107, closing1 -10101, closing2 -10100, closing3 -10099 | | A sprite: no check |
| `scroll-bar.horizontal` | `.classicyScrollBarHorizontal` and its `data-classicy-part` children | normal -8286, pressed -8285, fits -8287, inactive -8288, thumb -10206, thumbPressed -10205, ghost -8271 | doubleInactive -8284, doubleFits -8283, double -8282, doublePressed -8281 | `composeScrollbar` |
| `scroll-bar.vertical` | `.classicyScrollBarVertical` and its `data-classicy-part` children | normal -8278, pressed -8277, fits -8279, inactive -8280, thumb -10208, thumbPressed -10207, ghost -8272 | doubleInactive -8276, doubleFits -8275, double -8274, doublePressed -8273 | `composeScrollbar` |
| `scroll-bar.small` | Nowhere: Classicy has one scroll bar size | None | One form for each id from -8270 to -8249, named `small` and the id's digits: `small8270` to `small8249` | |
| `slider.down` | `input.classicySlider.classicySliderIndicatorDown` | trackInactive -10144, track -10143, trackPressed -10142, thumbs -10141, tickInactive -10140, tick -10139 | | `composeSlider`, horizontal, `pointsDownOrRight` |
| `slider.up` | `input.classicySlider.classicySliderIndicatorUp` | trackInactive -10138, track -10137, trackPressed -10136, thumbs -10135, tickInactive -10134, tick -10133 | | `composeSlider`, horizontal, `pointsUpOrLeft` |
| `slider.horizontal` | `.classicySliderIndicatorNondirectional` without `.classicySliderInputVertical` | trackInactive -10132, track -10131, trackPressed -10130, thumbs -10129 | | `composeSlider`, horizontal, `nonDirectional` |
| `slider.right` | `input.classicySlider.classicySliderIndicatorRight` | trackInactive -10128, track -10127, trackPressed -10126, thumbs -10125, tickInactive -10124, tick -10123 | | `composeSlider`, vertical, `pointsDownOrRight` |
| `slider.left` | `input.classicySlider.classicySliderIndicatorLeft` | trackInactive -10122, track -10121, trackPressed -10120, thumbs -10119, tickInactive -10118, tick -10117 | | `composeSlider`, vertical, `pointsUpOrLeft` |
| `slider.vertical` | `.classicySliderIndicatorNondirectional.classicySliderInputVertical` | trackInactive -10116, track -10115, trackPressed -10114, thumbs -10113 | | `composeSlider`, vertical, `nonDirectional` |
| `progress` | `.classicyProgress progress` and each engine's pseudo-elements | frame -10080, fill -10079, track -10078, frameInactive -10077, fillInactive -10076, trackInactive -10075 | | `composeProgress`, in the states `normal` and `inactive` |
| `progress.indeterminate` | `.classicyProgressIndeterminate progress` | None: the manifest's patterns named `indeterminate-progress-step-<n>` | | `composeProgress` with `indeterminate: true`, at each phase, in the states `normal` and `inactive` |
| `tabs.large` | `.classicyTabButtonWrapper` outside `.classicyTabsSizeSmall` | rear -9983, rearPressed -9982, rearDisabled -9984, front -9980, frontPressed -9979, frontDisabled -9981 | | `composeTab` at its one width: `unchecked` |
| `tabs.small` | `.classicyTabButtonWrapper` under `.classicyTabsSizeSmall` | rear -9975, rearPressed -9974, rearDisabled -9976, front -9972, frontPressed -9971, frontDisabled -9973 | | The same: `unchecked` |
| `tabs.pane` | `.classicyTabsHolder` | large -9977, small -9969, largeDisabled -9978, smallDisabled -9970 | | Nothing: `unchecked` |
| `window.header` | `.classicyWindowHeader` | normal -9567, dimmed -9568 | | Nothing: `unchecked` |
| `list.header` | `th.classicyTableColumnHeader` | None: the compositor draws it | | `composeListHeader` |
| `list.colors` | `.classicyTableContainer`, `.classicyScrollArea.classicyListBox`, `td.classicyTableCell.classicyTableCellSorted` | background -9550, sort -9549, divider -9548, iconView -9551 | | Colors: no check |
| `desktop.text` | `.classicyDesktopIcon p` | text -9552 | | Colors: no check |
| `dialog.colors` | `.classicyWindowContentsModal` under each of the four modal kinds | active -9776 | inactive -9775 | Colors: no check |
| `menu-bar` | `ul.classicyDesktopMenu`, its `li.classicyMenuItem` and `.classicyDesktopMenuAppSwitcherGrip` | background -12240, item -12239, selected -12238, grip -12231, gripPressed -12230 | | Nothing: `unchecked` |
| `menu` | `.classicyMenu, .classicySubMenu` | background -12237, selected -12236, divider -12235 | | Nothing: `unchecked` |
| `menu.solo` | `.classicyContextMenu, .classicyContextSubMenu, .classicyPopUpMenuList` | background -12234, selected -12233, divider -12232 | | Nothing: `unchecked` |
| `popup-menu` | `.classicyPopUpMenu` and `.classicyPopUpMenuIndicator` | text -8207, textPressed -8206, textDisabled -8208, arrow -8204, arrowPressed -8203, arrowDisabled -8205, only -8201, onlyPressed -8200, onlyDisabled -8202, glyph -8198, glyphPressed -8197, glyphInactive -8199, smallGlyph -8195, smallGlyphPressed -8194, smallGlyphInactive -8196 | | Nothing: `unchecked` |
| `theme.colors` | The theme's `color.window` | None: the manifest's `headerColors` | | Colors: no check |
| `desktop.pattern` | The theme's wallpaper | None: the manifest's `desktop-pattern` | | An image: no check |

Platinum's bevel button selector is `button.classicyBevelButton:not(.classicyHelpButton, .classicyApplicationSwitcherButton, .classicyControlStripModule)`. Kaleidoscope has no art for a mixed bevel button, the left, up and down disclosure triangles, or a scroll bar's corner: the first takes the on art, and the others keep Platinum's drawing. None of these is an approximation, and the package's README says so.

**Inactive forms and the triangle's turn.** The owner approved on 2026-12-29 that the forms a scheme has for an inactive window are drawn. The core gives the contents of a window that is not the active one the class `.classicyWindowContentsDimmed`, so the inactive art of the progress bar (its frame, fill and track, and its indeterminate steps), of the disclosure triangles and of the tab pane are rules under that class; the tab pane's disabled art also serves a tab control none of whose tabs can be chosen. One inactive form has no place: the core draws a modal window as active whatever has the focus (`front = modal || isActive()` in `ClassicyWindow.tsx`), so the inactive dialog and alert box colors (id -9775) stay unused. A disclosure triangle also steps through the scheme's three frames when it opens and when it closes, by a transition of a registered custom property: a transition runs only when the state changes, so a triangle that is first drawn open does not play it.

**Icons.** Every icon a scheme holds is registered: the owner's ruling of 2026-12-28. `ICON_TABLE` in `src/parts/icons.ts` gives Mac OS's icon ids their paths in the core's icon tree: 50 rows on declarations the core had before this work, nine rows of system art (the Trash empty and full, the open folder, the alias badge, the four other badges and the Apple menu, the last from the 16-pixel form where the scheme has one), and one row for each declaration 1.5 adds. The alias badge is cut to the box of its opaque pixels, and one scheme rule gives the core's badge element that box's size and place: Mac OS keeps a badge as a 32-pixel picture with the arrow in one corner, and the core draws its badge picture whole. An icon's 32-pixel form (`icl8`, else `icl4`) is the leaf's image and its 16-pixel form (`ics8`, else `ics4`) the leaf's small image. A 32-pixel declaration is never given a 16-pixel picture alone. An id that no row takes is registered under the package's own key, `kaleidoscope.icons.n<digits>` for a negative id and `kaleidoscope.icons.p<digits>` otherwise, a namespace no core key uses, as Windows 98 keeps its own leaves under `windows98.`. That is also where a scheme's pictures for the nine small signs, the privilege signs and the user signs go: the owner ruled on 2026-12-29 that they get no declaration here (the small signs belong to story `0266-u86`). The four other badges (shared, mounted, locked, script) are registered as system art beside the alias badge, under four keys that 1.8 adds to the core, each cut to its box as the alias badge is, and nothing draws them: the owner ruled on 2026-12-29 that a badge is registered, and drawn only where a file entry records its state. A file entry records no sharing, no mounting and no script (Find File's code says that no folder is shared or mounted); it does record a lock, `_readOnly`, and the owner ruled the same day that the locked badge stays registered only as well. The written package's README says of each of the four that it is registered and not drawn. One thing in icon resources is not an icon: Kaleidoscope 1 control art, which has 16-pixel forms only at the ids -14336 to -14315 and -10240 to -10197; it is counted in the report and not registered. The report's three lists (`declared`, `own`, `controlArt`) place every icon id of the scheme once.

**The new declarations.** A declaration is added only for an icon Mac OS 8.5 itself holds, and its picture is Mac OS 8.5's: Platinum's `bin/export-85-icons.mjs` decodes it from the system's own resources (an `icns` family's 32-bit image with its 8-bit mask, else the 8-bit icon with its 1-bit mask) and writes it twice, as the core's file and as a reference copy under `packages/appearance/platinum/resources/mac-os-8.5-icons/`, where the 48 files read the same way already are. The core registers its whole icon tree for the default package, so Platinum draws the new pictures with no registration of its own. System 7 and Windows 98 each decide every new key: 53 reuse that package's generic icon for the kind, and two concept glyphs (`system.network.appleTalkZone` and `system.network.appleTalk`) stay with the core's picture. Every new declaration is a 32-pixel picture in a group the tree already had (`folders`, `files`, `drives`, `network`). Storybook's page "Appearance/Icons" (1.7) lists every key with the picture each package draws, which the owner asked for on 2026-12-29.

**Tech Stack:** TypeScript 5.9, erasable only, run directly by Node 24 in development and built to `dist/`; Node `^20.19.0 || >=22.12.0` at run time; Scriptoscope 0.11.0 (exact) and pngjs 7 as the package's two dependencies; Sass at build time only, for the `inherited` layer; Vitest 5 with a Node project and a jsdom project; Playwright 1.57 with Chromium, and Firefox where installed, for the on-demand checks; Vite 7 and React 19 for the check host; pnpm workspaces; Biome.

## Constraints

- Work in a new worktree, never in the main checkout `~/classicy`: `git worktree add ~/classicy/.worktrees/kaleidoscope-converter -b feat/kaleidoscope-converter origin/main`, then `pnpm install` there. Do not switch, pull or commit in the main checkout. Every command of this plan runs from the worktree's root.
- Before each commit, `git branch --show-current` prints `feat/kaleidoscope-converter` and `git diff --cached --stat` lists only that section's files. A commit message is the step's message followed by the session's `Co-Authored-By` line.
- No push, no pull request and no merge until the owner says so; never a forced push; the owner merges.
- Move a section to `in_progress` when it starts and to `complete` when its validation passes, with the mind-palace tools, and move its story with it (Next Steps says which story is a section's). Never edit a plan or a story as a file.
- The spec is design `0025-azx`. Where this plan differs from it (the `unchecked` status, a window's smallest size, the name of a scheme), Architecture or the section says why.
- Exact names: the package `@classicy/kaleidoscope-converter`, its directory `packages/kaleidoscope-converter`, its command `classicy-kaleidoscope-converter`, a written package's name `classicy-appearance-<slug>`, its default id `kaleidoscope-<slug>`, its default directory `./classicy-appearance-<slug>`, the sub-layers `inherited`, `reset` and `scheme` in that order inside `@layer classicy.package`, the scope `.classicyDesktop[data-classicy-appearance="<id>"]` with the id in double quotes, the icon namespace `kaleidoscope.icons`, and the layout key `layout.window.resizeOffset` with the values `"inset"` and `"grab"`.
- Exact versions: `@khawkins98/scriptoscope` at `0.11.0` with no range; `pngjs` at `^7.0.0`; `engines.node` `^20.19.0 || >=22.12.0`; Scriptoscope's repository read at commit `7154905b7d2f9f0f87ed58ccec81a371139d591e` for the decoder, the fixture and the 18 schemes. The package adds no other dependency: Vite, React, Sass, jsdom, Playwright and TypeScript resolve from the root's `devDependencies`.
- The package's TypeScript is erasable (no enum, no parameter property, no namespace) and imports with `.ts` specifiers, as `bin/*.ts` does: Node runs its scripts directly. The root's `pnpm exec tsc --noEmit -p .` checks the package too.
- What the tool writes follows the repository's rules for a package sheet: no `!important`; every rule under the package scope, and an `@keyframes` rule named with the id; ASCII only. Its pixel sizes and colors come from the scheme: generated CSS is data, not SCSS. `src/inherited.scss` holds `@use` and `@include` lines only.
- Modules under `src/` never call `console.*`: the command writes through `CliIo`.
- A test asserts the exact value this plan gives (a size, a color, an id, a reason). If the fixture gives another value, say so in the section's report and correct the test to the measured value; never loosen an equality into a range.
- `pnpm test` makes no network request. Only `check:schemes` and `check:host` reach the network; what they fetch goes under an ignored `.work/` directory, and each scheme is compared with a committed SHA-256.
- The Reference scheme is the only scheme file in the repository. No example scheme, no art cut from one and no converted package is committed.
- A new icon declaration's picture comes from Mac OS 8.5's own files and from nowhere else: not from another system release, a Kaleidoscope scheme or the web. The disk image and what the disk script reads from it stay outside the repository; only the decoded PNG files are committed.
- No key of the core's icon tree is renamed or removed, and a key of 1.4's table is renamed only by the owner: the names are public API.
- A scheme file is untrusted input: a script takes its path as an argument and never runs from inside a downloaded directory.
- Browser checks run one browser at a time, under `nice -n 15`, and close it in a `finally`. Where the root's Playwright has no browser installed, set `PARITY_PLAYWRIGHT` as `bin/parity/README.md` describes. Stop only the servers the script itself started.
- Nothing is posted to Scriptoscope's repository or sent to its author: the three requests are drafts for the owner.
- Format with `pnpm exec biome check --write` on the paths a section touched; never run `pnpm lint:fix` on the whole repository. Never hand-edit a barrel `index.ts` or the vocabulary.
- American English in code, comments and documents: color, behavior, gray. In documents a feature of the framework is not described as one operating system's.
- The sizes rule: a converted package's `reset` and `scheme` sub-layers follow the core's layer and the `inherited` sub-layer, so one declaration there replaces every declaration of that property on the element, whatever the selectors and the states. A reset or scheme rule therefore declares a size (`width`, `height`, a `min-` or `max-` size, `padding`, `margin`, `line-height`) only where its section names that declaration; everywhere else the core's and Platinum's sizes stand.
- The browser floor: a converted package's sheet works in the browsers the core supports (Chrome and Edge 120, Safari 16.2, Firefox 113; `docs/HOSTING.md`, "Browser support"). Firefox reads `:has()` from 121 only, and a browser drops a whole rule when it cannot read one selector of its list. A selector with `:has()` is therefore a rule of its own, which `rule` of 6.1 enforces, and a browser without it shows the part's plain form.
- Review focus: `--force` on a directory that is not a converted package (a mistyped `--out` that names a source folder) deletes nothing. Pinned in 4.4 by `refuses under force a directory that is not a converted package`.
- Review focus: garbage, a truncated file and an empty file end in `not-a-scheme` and exit code 1, never in a stack trace from the decoder. Pinned in 2.4 by `refuses bytes that are no scheme`.
- Review focus: a scheme whose name has no ASCII letter or digit still gets an id and a directory. Pinned in 4.3 by `falls back to the file's hash for a name with no ASCII letter or digit`.
- Review focus: a window type with art for one state only converts with the art it has. Pinned in 3.5 by `uses the active art for a state the scheme has no art for`.
- Review focus: an id that starts with a digit, such as `1138`, gives a sheet the browser applies. Pinned in 2.6 by `quotes the id in the scope`.

## Files

| File | Change | Responsibility |
|---|---|---|
| `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts` | modify | The resize inset as one number or a pair, and `computeClassicyWindowGrabOffset` |
| `src/Appearance/ClassicyAppearancePackage.ts` | modify | The `resizeOffset` key in the layout type |
| `src/Appearance/ClassicyAppearancePackageSchema.ts` | modify | The key in the strict layout schema |
| `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx` | modify | Reads `resizeOffset` when a grow box is pressed |
| `docs/reference/08-03-layout-declarations.md` | modify | The key's row in the layout declarations |
| `docs/reference/08-02-appearance-packages.md` | modify | The key named among a package's layout |
| `docs/reference/08-07-css-custom-properties.md` | modify | A note that `--window-resize-inset` is not read under `"grab"` |
| `docs/architecture/windows.md` | modify | How a resize follows the grab |
| `packages/appearance/platinum/bin/icns.ts` | create | Reads an icon family and decodes its 32-bit image with its mask |
| `packages/appearance/platinum/bin/systemIcons85.ts` | create | The rows read from Mac OS 8.5, what it lacks, and the reference files' names |
| `packages/appearance/platinum/bin/export-85-icons.mjs` | create | Writes each row's picture as the core's file and as a reference copy, or checks them |
| `packages/appearance/platinum/bin/dump-85-resources.py` | create | Reads the icon resources of three System Folder files from the disk image |
| `assets/img/icons/system/<group>/<file>.png` | create | Mac OS 8.5's picture for each new declaration |
| `packages/appearance/platinum/resources/mac-os-8.5-icons/<reference file>.png` | create | The reference copy of each new picture |
| `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts` | modify | The new declarations under `system`, in the groups it already has |
| `packages/appearance/platinum/resources/README.md` | modify | The new rows of the table, and how the pictures were read |
| `packages/appearance/platinum/src/assets/platinumIconShadows.test.ts` | modify | The new rows of `FROM_RESOURCES` |
| `packages/appearance/system7/src/assets/system7Icons.ts` | modify | What System 7 reuses for each new key |
| `docs/system7-asset-inventory.md` | modify | A row for each new icon key and each new system art key |
| `packages/appearance/windows98/src/assets/windows98Icons.ts` | modify | What Windows 98 reuses for each new key |
| `packages/appearance/windows98/src/assets/windows98Assets.test.ts` | modify | The counts of icon keys and system art keys left to the core |
| `docs/windows98-asset-inventory.md` | modify | A row for each new key, and the counts |
| `docs/reference/05-asset-registries.md` | modify | The kinds of system icon, and the four badge keys |
| `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts` | create | The list of a package's icons, for the Storybook page |
| `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx` | create | Storybook's page "Appearance/Icons": the icons each package draws |
| `storybook/README.md` | modify | The new page, named where the file lists its pages |
| `src/Appearance/ClassicyAssetRegistry.ts` | modify | The four badge keys in the system art union |
| `packages/appearance/platinum/src/assets/platinumAssets.test.ts` | modify | The four badge keys, classified as not registered |
| `packages/appearance/system7/src/assets/system7Assets.test.ts` | modify | The four badge keys, left out of the test that every key is registered |
| `packages/kaleidoscope-converter/package.json` | create | Name, command, exports, published files, engines and the two dependencies |
| `packages/kaleidoscope-converter/tsconfig.build.json` | create | The build of `src/` to `dist/` |
| `packages/kaleidoscope-converter/vitest.config.ts` | create | The Node project, with the setup that compiles `inherited.css` |
| `packages/kaleidoscope-converter/vitest.registration.config.ts` | create | The jsdom project, for `test/registration/` only |
| `packages/kaleidoscope-converter/LICENSE` | create | The Unlicense |
| `packages/kaleidoscope-converter/src/version.ts` | create | `TOOL_VERSION` and `SCRIPTOSCOPE_VERSION` |
| `pnpm-workspace.yaml` | modify | Lists the package |
| `pnpm-lock.yaml` | modify | The package's two dependencies |
| `vitest.config.ts` | modify | The package's two projects in `pnpm test` |
| `biome.json` | modify | Leaves the vendored decoder and generated files out |
| `.gitignore` | modify | The compiled `inherited.css` and the package's `.work/` |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.mjs` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.ts` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.mts` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.mjs` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.wasm` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE.munbox` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/vendor/stuffit-wasm/SOURCE.md` | create | Scriptoscope's StuffIt decoder, copied at the pinned commit with its licenses and source note |
| `packages/kaleidoscope-converter/THIRD_PARTY_NOTICES` | create | The decoder's and munbox's MIT notices |
| `packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc` | create | The Reference scheme, 189,449 bytes, not published |
| `packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/NOTICE.md` | create | The fixture's license, source and commit |
| `packages/kaleidoscope-converter/src/pixels.ts` | create | `Image`, crop, paste, compare, and PNG encoding |
| `packages/kaleidoscope-converter/src/read.ts` | create | Stage 1: bytes to a `SchemeSource` |
| `packages/kaleidoscope-converter/src/testing/macBinary.ts` | create | Builds a MacBinary file for the tests |
| `packages/kaleidoscope-converter/src/inherited.scss` | create | Platinum's partials under the placeholder id, in `platinum.scss`'s order |
| `packages/kaleidoscope-converter/src/inherited.ts` | create | Loads the compiled `inherited.css` |
| `packages/kaleidoscope-converter/scripts/buildInherited.ts` | create | Compiles `inherited.scss` |
| `packages/kaleidoscope-converter/test/globalSetup.ts` | create | Compiles `src/inherited.css` before the tests |
| `packages/kaleidoscope-converter/src/emit/sheet.ts` | create | The layered sheet and the art store |
| `packages/kaleidoscope-converter/src/sample.ts` | create | Stage 3 for windows: Scriptoscope's compositions of one window type |
| `packages/kaleidoscope-converter/src/models/frame.ts` | create | Stage 4 for windows: runs, fills, the title group, `fitWindow` |
| `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts` | create | Draws a frame in memory for the model tests |
| `packages/kaleidoscope-converter/src/models/drawFrame.ts` | create | A frame model drawn as the CSS draws it |
| `packages/kaleidoscope-converter/src/check.ts` | create | Stage 5: a model's drawing against Scriptoscope's |
| `packages/kaleidoscope-converter/src/emit/frameCss.ts` | create | The rules of one window kind and its grow box |
| `packages/kaleidoscope-converter/src/parts.ts` | create | Stage 2: the row types, `WINDOW_ROWS`, `formsOf`, `unusedReports`, `guarded` |
| `packages/kaleidoscope-converter/src/report.ts` | create | The report's types, `partReport` and the terminal summary |
| `packages/kaleidoscope-converter/src/testing/sources.ts` | create | Copies of a source with parts removed, changed or added |
| `packages/kaleidoscope-converter/src/emit/packageFiles.ts` | create | The files of a converted package |
| `packages/kaleidoscope-converter/src/convert.ts` | create | Stages 2 to 6 on one source: `convertSource`, `convertKaleidoscopeScheme` |
| `packages/kaleidoscope-converter/src/naming.ts` | create | The slug and the id's rules |
| `packages/kaleidoscope-converter/src/parts/windows.ts` | create | The window rows converted |
| `packages/kaleidoscope-converter/src/parts/index.ts` | create | `PARTS`: every converter, in report order |
| `packages/kaleidoscope-converter/src/index.ts` | create | The package's public exports |
| `packages/kaleidoscope-converter/src/cli.ts` | create | The command's options, output and exit codes |
| `packages/kaleidoscope-converter/src/write.ts` | create | Stage 7: the files to a directory, renamed into place when whole |
| `packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js` | create | The command: calls `main` from `dist/cli.js` |
| `packages/kaleidoscope-converter/scripts/convert.ts` | create | The command run from source |
| `packages/kaleidoscope-converter/test/registration/globalSetup.ts` | create | Converts the fixture into `.work/registration/` before the jsdom tests |
| `packages/kaleidoscope-converter/test/registration/registers.test.ts` | create | The converted package registers and passes the schemas |
| `packages/kaleidoscope-converter/scripts/host/index.html` | create | The small host the browser checks shoot |
| `packages/kaleidoscope-converter/scripts/host/main.tsx` | create | The small host the browser checks shoot |
| `packages/kaleidoscope-converter/scripts/host/vite.config.ts` | create | The small host the browser checks shoot |
| `packages/kaleidoscope-converter/scripts/lib/hostPage.ts` | create | Starts the check host and opens a page on it |
| `packages/kaleidoscope-converter/scripts/checkPixels.ts` | create | The on-demand browser check |
| `packages/kaleidoscope-converter/scripts/findLeaks.ts` | create | Lists what Platinum still paints on a converted part |
| `packages/kaleidoscope-converter/src/models/fills.ts` | create | One fill drawn, and the same fill as a CSS background layer |
| `packages/kaleidoscope-converter/src/models/slice.ts` | create | The nine-slice model |
| `packages/kaleidoscope-converter/src/models/strip.ts` | create | The strip model and sprite placement |
| `packages/kaleidoscope-converter/src/emit/controlCss.ts` | create | Rule, nine-slice and sprite declarations for controls |
| `packages/kaleidoscope-converter/src/parts/buttons.ts` | create | Push buttons, the default ring and bevel buttons |
| `packages/kaleidoscope-converter/src/parts/smallControls.ts` | create | Check boxes, radio buttons, little arrows and disclosure triangles |
| `packages/kaleidoscope-converter/src/parts/scrollBars.ts` | create | Scroll bars |
| `packages/kaleidoscope-converter/src/parts/sliders.ts` | create | The six sliders |
| `packages/kaleidoscope-converter/src/parts/progress.ts` | create | Progress bars, determinate and indeterminate |
| `packages/kaleidoscope-converter/src/parts/tabsAndLists.ts` | create | Tabs, the pane, the window header, list headers and the color parts |
| `packages/kaleidoscope-converter/src/parts/menus.ts` | create | The menu bar, menus and the pop-up button |
| `packages/kaleidoscope-converter/src/parts/theme.ts` | create | The theme's window colors, wallpaper and measurements |
| `packages/kaleidoscope-converter/src/parts/icons.ts` | create | The icon table and the converted icons |
| `packages/kaleidoscope-converter/scripts/convertTestIcons.ts` | create | Converts a source with synthetic icons for the registration test |
| `packages/kaleidoscope-converter/test/fixtureReport.test.ts` | create | Pins what the tool makes of the Reference scheme |
| `packages/kaleidoscope-converter/scripts/checkSchemes.ts` | create | The on-demand check of the 18 example schemes |
| `packages/kaleidoscope-converter/scripts/schemes.lock.json` | create | The 18 schemes' paths, sizes and SHA-256 at the pinned commit |
| `packages/kaleidoscope-converter/scripts/verifyDist.ts` | create | Checks `dist/` and the tarball after a build |
| `packages/kaleidoscope-converter/scripts/checkHost.ts` | create | Builds a new host from packed packages |
| `packages/kaleidoscope-converter/README.md` | create | How to convert a scheme and use the package, and what the report means |
| `package.json` | modify | The package in the root's `build:source` |
| `.github/workflows/push.yml` | modify | Sets and publishes the package at the shared version |
| `bin/syncPackageVersions.ts` | modify | The package among the lockstep packages |
| `bin/npm-bootstrap-trusted-publishing.sh` | modify | The package among those the owner bootstraps |
| `packages/kaleidoscope-converter/AGENTS.md` | create | The stages, the part table, the sub-layers and the commands, for contributors |
| `packages/kaleidoscope-converter/CLAUDE.md` | create | Imports `AGENTS.md` |
| `docs/RELEASE-NOTES-4.8.md` | create | The tool and the layout key |
| `AGENTS.md` | modify | The package's row and its commands |
| `README.md` | modify | The package's row |
| `docs/APPEARANCE-PACKAGES.md` | modify | A section on converting a Kaleidoscope scheme |
| `docs/architecture/theming.md` | modify | The three sub-layers of a converted package |
| `docs/architecture/overview.md` | modify | The sixth package |
| `docs/architecture/build.md` | modify | The package's build and its check of `dist/` |
| `docs/HOSTING.md` | modify | What a converted package needs under a Content Security Policy |
| `docs/README.md` | modify | Links to the new documents |
| `docs/UPGRADING.md` | modify | The release's row |
| `src/Appearance/ClassicyDocsStructure.repo.test.ts` | modify | The new package's documents in the documentation checks |

## Phase 1: The core: the resize key and the icon declarations

### 1.1: A resize inset per axis, and the offset of a grab

**Files:**
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `computeClassicyWindowResize(corner, rect, pointer, chrome, fudge: number | readonly [number, number] = CLASSICY_WINDOW_RESIZE_FUDGE, minimum, floor, smallest, limit, ceiling)`: one number is the inset of both axes, a pair is `[x, y]`; nothing else about the function changes. `export const computeClassicyWindowGrabOffset = (corner: ClassicyAppearanceLayout["window"]["growBoxCorner"], rect: ClassicyWindowRect, pointer: readonly [number, number], size: readonly [number, number]): [number, number]`, which returns per axis `size[i] - Math.max(0, flipped ? anchor - pointer[i] : pointer[i] - anchor)`, with `flipped` and `anchor` exactly as `computeClassicyWindowResize` takes them. The result may be negative.

- [ ] **Step 1: Write the failing tests** — In `ClassicyWindowResize.test.ts`, with `rect = { left: 100, top: 100, right: 408, bottom: 345 }` and `chrome = [8, 45]`. `it("takes one inset per axis")`: `computeClassicyWindowResize("bottom-right", rect, [445, 361], chrome, [0, 8]).size` equals `[345, 269]`. `it("reads one number as the inset of both axes")`: the call with `5` and the call with `[5, 5]` return equal results. In a new `describe("computeClassicyWindowGrabOffset")`: `it.each` over the four corners with the pointer 6 px inside the corner that moves (`bottom-right` `[402, 339]`, `bottom-left` `[106, 339]`, `top-right` `[402, 106]`, `top-left` `[106, 106]`) and `size = [300, 200]`: `computeClassicyWindowResize(corner, rect, pointer, chrome, computeClassicyWindowGrabOffset(corner, rect, pointer, size))` returns `size` `[300, 200]` and `position` `[100, 100]`. `it("returns a negative offset when the pointer is past the content")`: for `bottom-right` and `[402, 339]` the offset is `[-2, -39]`. `it("follows the pointer by its travel")`: with that offset and the pointer at `[447, 370]` the size is `[345, 231]`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `computeClassicyWindowGrabOffset` is not exported. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`
- [ ] **Step 3: Implement the pair and the offset** — Inside the loop read `const inset = typeof fudge === "number" ? fudge : fudge[i]`. Extend the doc comment: what a pair is for, and that the grab offset is the pair `ClassicyWindow` passes under `layout.window.resizeOffset: "grab"`. Leave `CLASSICY_WINDOW_RESIZE_FUDGE` and the barrel alone.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS, the new tests and every test the file already had, unchanged. — `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(window): a resize inset per axis and the offset of a grab`. — `git add src/SystemFolder/SystemResources/Window/ClassicyWindowResize.ts src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Window/ClassicyWindowResize.test.ts`

### 1.2: The `resizeOffset` layout key

**Files:**
- Modify: `src/Appearance/ClassicyAppearancePackage.ts`
- Modify: `src/Appearance/ClassicyAppearancePackageSchema.ts`
- Modify: `src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx`
- Test: `src/Appearance/ClassicyAppearancePackageSchema.test.ts`
- Test: `src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `computeClassicyWindowGrabOffset` and the pair form of `fudge` from 1.1.
- Produces: `ClassicyAppearanceLayout["window"].resizeOffset?: "inset" | "grab"`, absent meaning `"inset"`. No shipped package sets it. In `ClassicyWindow.tsx`, `resizeInsetRef` becomes `useRef<number | readonly [number, number] | null>(null)`.

- [ ] **Step 1: Write the failing tests** — Schema, in `ClassicyAppearancePackageSchema.test.ts`, on the file's own smallest valid package: `it("accepts window.resizeOffset and refuses another value")`: `"grab"` and `"inset"` parse and keep the key; `"pointer"` fails with an issue whose path is `["layout", "window", "resizeOffset"]`. Window, in `ClassicyWindow.resizeSize.test.tsx`, rendered and measured the way that file's existing grow-box tests do: `it.each` over the four `growBoxCorner` values, `"keeps the %s corner under the pointer under resizeOffset grab"`: under a package whose layout sets `resizeOffset: "grab"`, press `.classicyWindowResizer` 6 px inside the corner, release without moving, and the stored size is the size before; press again, move by `(45, 31)` away from the anchored corner, release, and the stored size is the size before plus `[45, 31]`. `it("adds --window-resize-inset when the key is absent")`: the same press and release with no move, under a package without the key, stores the pointer's distance from the anchored corner plus the inset on each axis, as the file's existing inset test (the one that sets 9 px) expects.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL: the schema drops the unknown key, and the grab test stores the size plus the inset. — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx`
- [ ] **Step 3: Add the key to the type and the schema** — In `ClassicyAppearancePackage.ts`, after `dragFeedback`, with a doc comment that says what each value does and that an absent key is `"inset"`. In the schema, after the `dragFeedback` line: `resizeOffset: z.enum(["inset", "grab"]).optional(),`. The default layout (`ClassicyAppearanceDefaults.ts`) and `classicyLayoutVars` do not change: the key has no CSS variable.
- [ ] **Step 4: Read the key in the window** — Beside the line that reads `layout.window.centering`, read `layout.window.resizeOffset ?? "inset"`. In `startResizeWindow`, after `resizeInsetRef.current` is set from `--window-resize-inset` and only under `"grab"`, set it to `computeClassicyWindowGrabOffset(corner, resizeRectRef.current, pointer, size)`, where `pointer` is the press point in the coordinates `applyResize` passes to `computeClassicyWindowResize`, and `size` is the pair the handler already takes from `drawnWindowSize()` with `resolvedSize` as its fallback (move that read above this line). `applyResize` passes the ref as it does today. Frame-edge and keyboard sizing are not touched.
- [ ] **Step 5: Run them and see them pass** — Expected: PASS, with the other resize files unchanged and green. — `pnpm exec vitest run src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.geometry.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.geometry.store.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.dragBounds.test.tsx`
- [ ] **Step 6: Type-check** — Expected: no error. — `pnpm exec tsc --noEmit -p .`
- [ ] **Step 7: Commit** — Message: `feat(appearance): layout.window.resizeOffset, a resize that follows the grab`. — `git add src/Appearance/ClassicyAppearancePackage.ts src/Appearance/ClassicyAppearancePackageSchema.ts src/Appearance/ClassicyAppearancePackageSchema.test.ts src/SystemFolder/SystemResources/Window/ClassicyWindow.tsx src/SystemFolder/SystemResources/Window/ClassicyWindow.resizeSize.test.tsx`

**Validation:** `pnpm exec vitest run src/Appearance src/SystemFolder/SystemResources/Window`

### 1.3: The key in the reference and the architecture notes

**Files:**
- Modify: `docs/reference/08-03-layout-declarations.md`
- Modify: `docs/reference/08-02-appearance-packages.md`
- Modify: `docs/reference/08-07-css-custom-properties.md`
- Modify: `docs/architecture/windows.md`
- Test: `src/Appearance/ClassicyDocsStructure.repo.test.ts`
- Test: `src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

**Depends on:** 1.2

- [ ] **Step 1: Add the row to the layout declarations** — In `08-03-layout-declarations.md`, after the `window.dragFeedback` row, in that table's three columns: the key `window.resizeOffset` (optional); the values `inset`, `grab`; and what it drives: what a grow-box resize adds to the pointer's distance from the anchored corner. `inset` adds `--window-resize-inset` on both axes. `grab` adds, on each axis, what the window's size differed from that distance by when the grow box was pressed, so the corner stays under the pointer whatever the frame's thickness. In the same file's paragraph on the resize inset, say that `grab` does not read the variable. Name no operating system: the key is the framework's.
- [ ] **Step 2: Add the key to the other three files** — In `08-02-appearance-packages.md`, add `window.resizeOffset?` to the list of window keys after `window.dragFeedback?`; never between `window.finderAlerts?` and `window.alertPosition?`, which a test pins as one literal. In `08-07-css-custom-properties.md`, at both places that describe `--window-resize-inset`, add that a package with `resizeOffset: "grab"` does not read it. In `docs/architecture/windows.md`, where the grow-box resize is described, add a paragraph: the two modes, `computeClassicyWindowGrabOffset`, that the offset is measured once at the press, and that the key exists for packages whose frame is not a thin even border.
- [ ] **Step 3: Run the documentation checks** — Expected: PASS: no broken link or anchor, and the pinned literals intact. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`
- [ ] **Step 4: Commit** — Message: `docs(reference): window.resizeOffset`. — `git add docs/reference/08-03-layout-declarations.md docs/reference/08-02-appearance-packages.md docs/reference/08-07-css-custom-properties.md docs/architecture/windows.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

### 1.4: Reading Mac OS 8.5's icon families

**Files:**
- Create: `packages/appearance/platinum/bin/icns.ts`
- Create: `packages/appearance/platinum/bin/systemIcons85.ts`
- Create: `packages/appearance/platinum/bin/export-85-icons.mjs`
- Create: `packages/appearance/platinum/bin/dump-85-resources.py`
- Test: `packages/appearance/platinum/bin/icns.test.ts`
- Test: `packages/appearance/platinum/bin/systemIcons85.test.ts`

**Depends on:** none

**Interfaces:**
- Consumes: System 7's development tools, imported by relative path and never copied: `readResources`, `findResource`, `decodeIconList`, `decodeIcon8` and `standardClut8` from `packages/appearance/system7/bin/macResources.mjs`, and `encodePng` from `packages/appearance/system7/bin/png.mjs`. Read both modules' doc comments for their arguments.
- Produces: In `bin/icns.ts`: `export function readIcnsElements(data: Uint8Array): Map<string, Uint8Array>` (an icon family's elements by their four-character type; it throws an `Error` for data that does not start with `icns` or whose element runs past the end) and `export function decodeIcnsImage(elements: Map<string, Uint8Array>): { width: number; height: number; pixels: Uint8Array } | null` (32 by 32, RGBA, from `il32` with `l8mk`; `null` when either element is missing). In `bin/systemIcons85.ts`: `export interface SystemIcon85 { key: string; file: string; ids: readonly number[] }` (`key` is a path in the icon tree, `file` a path under `assets/img/icons/`, `ids` Mac OS's icon ids in order of preference); `export const SYSTEM_ICONS_85: readonly SystemIcon85[]`; `export const NOT_IN_MAC_OS_85: readonly string[]` (keys of rows the disk does not hold; empty until 1.5 fills it); `export function referenceName(file: "System Resources" | "System" | "Finder", type: string, id: number): string`. The script `bin/export-85-icons.mjs <dump> [--check]` and the script `bin/dump-85-resources.py <disk image> <out>`.

- [ ] **Step 1: Write the failing tests** — `icns.test.ts`, on icon families built in the test: the four bytes `icns`, a 4-byte big-endian length of the whole, then elements of a 4-byte type, a 4-byte length that counts its own 8 bytes, and the data. `it("reads the elements of an icon family")`: a family of `il32` and `l8mk` gives a map with those two keys and each one's data. `it("refuses data that is no icon family")`: other first four bytes throw, and so does an element whose length runs past the end. `it("unpacks runs and literals")`: an `il32` whose red channel is seven runs of 130 (`0xFF`) and one of 114 (`0xEF`) of the byte 9, whose green is `0x7F` and 128 bytes of 1, eight times, and whose blue is as its red, with an `l8mk` of 1,024 bytes of 255, decodes to 32 by 32 with every pixel `[9, 1, 9, 255]`. `it("decodes the 32-pixel image with its mask")`: an `il32` whose channels are each seven runs of 130 (`0xFF`) and one of 114 (`0xEF`), red 255, green 128 and blue 0, with an `l8mk` of 0, 128 and then 1,022 bytes of 255: the result is 32 by 32, its first pixel `[255, 128, 0, 0]`, its second `[255, 128, 0, 128]` and its last `[255, 128, 0, 255]`. `it("reads an image stored unpacked")`: an `il32` of exactly 4,096 bytes is four bytes a pixel with the first unused, so a pixel stored as `[0, 1, 2, 3]` under a mask of 255 is `[1, 2, 3, 255]`. `it("gives nothing for a family without the pair")`: a family with `il32` and no `l8mk` gives `null`, and so does one with `l8mk` alone. `systemIcons85.test.ts`: `it("holds 55 rows")`. `it("names each key, each file and each id once")`. `it("puts each file under its group's folder")`: every `file` matches `^system/(folders|files|drives|network)/[a-z0-9]+(-[a-z0-9]+)*\.png$`, its folder is the second segment of its `key`, and every `key` starts with `system.`. `it("keeps what Mac OS 8.5 lacks among its rows")`: every entry of `NOT_IN_MAC_OS_85` is the `key` of a row. `it("names a reference file as the folder's other files are named")`: `referenceName("System Resources", "icns", -3987)` is `system-resources-icns-3987.png`; `("System", "icl8", -20725)` gives `system-icl8-20725.png`; `("Finder", "icl8", 500)` gives `finder-icl8-500.png`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, neither module exists. — `pnpm --filter @classicy/appearance-platinum exec vitest run bin/icns.test.ts bin/systemIcons85.test.ts`
- [ ] **Step 3: Implement `icns.ts`** — Each of the three channels is packed on its own, red then green then blue: a control byte under 128 is followed by that many plus one literal bytes; a control byte of 128 or more is followed by one byte, repeated the control byte minus 125 times. An element whose length is the size squared times four is not packed. The mask element is one byte a pixel and becomes the alpha. The module imports nothing.
- [ ] **Step 4: Write the table** — `SYSTEM_ICONS_85`, 55 rows, written here as key and ids (a second id, after "then", is the same icon's id in an earlier system). Under `system.folders`, at 32 pixels: `private` -3994, `owned` -3980, `dropBox` -3979, `shared` -3978, `printMonitor` -3975, `recentServers` -3964, `readMe` -3963, `sounds` -3961, `scriptingAdditions` -3959, `internetPlugIns` -3958, `languageSupport` -3957, `sharedLibraries` -3956, `printerDrivers` -3954, `printerDescriptions` -3953, `voices` -3952, `controlPanelsDisabled` -3951, `extensionsDisabled` -3950, `startupItemsDisabled` -3949, `shutdownItemsDisabled` -3948, `systemExtensionsDisabled` -3947, `workgroup` -3812, `user` -3811, `applicationsProtected` -3773, `speakableItems` -20724, `appearance` -20723, `suitcaseDeskAccessory` -3805 then 15750, `suitcaseFont` -3804 then 15500. Under `system.files`, at 32 pixels: `deskAccessory` -3991, `moverObject` -3969, `sharedLibrary` -3967 then 3967, `component` -3850, `controlPanel` -3824, `fontTrueType` -3808 then 14501, `fontBitmap` -3807 then 14500, `keyboardLayout` -3806 then 14750, `clippingSound` -3803 then 29013, `clippingText` -3802 then 29012, `clippingPicture` -3801 then 29011, `clipping` -3800 then 29010. Under `system.drives`, at 32 pixels: `floppyAppleII` -3831, `removable` -3817, `diskImage` -20800, `pcCard` -20799. Under `system.network`, at 32 pixels: `appleTalkZone` -20796, `ftpServer` -20795, `afpServer` -20793, `ipFileServer` -20731, `appleTalk` -20726, `locationGeneric` -20739, `locationNews` -20738, `locationMail` -20737, `locationFile` -20736, `locationAppleShare` -20735, `locationFtp` -20734, `locationHttp` -20733. A row's `file` is `system/<group>/` and the key's last segment in kebab-case with `.png`: `dropBox` gives `system/folders/drop-box.png`, `floppyAppleII` gives `system/drives/floppy-apple-ii.png`. `referenceName` lowers the file's name, puts a hyphen for its space, then the type and the id's digits without the sign, and `.png`. The names follow what each icon stands for in Mac OS's Icon Services; they become public API of the core, so change none without the owner (see Next Steps).
- [ ] **Step 5: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/appearance-platinum exec vitest run bin/icns.test.ts bin/systemIcons85.test.ts`
- [ ] **Step 6: Write the script that reads the disk** — `dump-85-resources.py <disk image> <out>`, run as `python3 -I`. With machfs it opens the HFS volume, and with macresources it reads the resource forks of `System Folder:System`, `System Folder:System Resources` and `System Folder:Finder`. For each resource of type `icns`, `ICN#` or `icl8` it writes `<out>/<file name>/<type>/<id>.bin`, naming each type's folder and each file as `readResources` in System 7's `macResources.mjs` reads them. It refuses an output directory that exists and is not empty, writes nowhere else, treats the image as data only, and prints each file's count per type. Its header comment names the versions `packages/appearance/platinum/resources/README.md` gives (machfs 1.3, macresources 1.2) and says that the image and the dump are never committed.
- [ ] **Step 7: Write the export script** — `node packages/appearance/platinum/bin/export-85-icons.mjs <dump> [--check]`, where `<dump>` is the directory the Python script wrote. For each row of `SYSTEM_ICONS_85` and each of its ids in order, the first of these that exists is the row's picture: the `icns` resource of that id in `System Resources`, then in `System`, decoded with `decodeIcnsImage`; then, in `System` and then in `Finder`, the `icl8` with its `ICN#` mask, decoded with `decodeIcon8` in `standardClut8`, as System 7's export decodes them. Every picture is 32 by 32, and none is scaled. The picture is encoded once with `encodePng` and the same bytes are written twice: to `packages/appearance/platinum/resources/mac-os-8.5-icons/<referenceName>` and to `assets/img/icons/<row.file>`. For each row it prints the line for `FROM_RESOURCES` in the form that list has (`graded` for a picture from an `icns` family, `1-bit` for one from `icl8`) and the row for the README's table; for a row with no resource it prints the key under the heading `not in Mac OS 8.5` and writes nothing. It also prints every pair of rows whose pictures are equal pixel for pixel. Under `--check` it writes nothing and exits with 1 when a file on disk differs from what it would write. It resolves its paths from its own location, so it runs from any directory, and it never reads a path from the dump as anything but data.
- [ ] **Step 8: Type-check and format** — Expected: no error and no Biome finding. — `pnpm exec tsc --noEmit -p . && pnpm exec biome check packages/appearance/platinum/bin`
- [ ] **Step 9: Commit** — Message: `chore(platinum): tools that read Mac OS 8.5's icon families`. — `git add packages/appearance/platinum/bin`

**Validation:** `pnpm --filter @classicy/appearance-platinum exec vitest run bin/icns.test.ts bin/systemIcons85.test.ts`

### 1.5: The new icon declarations and their art

**Files:**
- Create: `assets/img/icons/system/<group>/<file>.png`
- Create: `packages/appearance/platinum/resources/mac-os-8.5-icons/<reference file>.png`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts`
- Modify: `packages/appearance/platinum/bin/systemIcons85.ts`
- Modify: `packages/appearance/platinum/resources/README.md`
- Modify: `packages/appearance/platinum/src/assets/platinumIconShadows.test.ts`
- Modify: `packages/appearance/system7/src/assets/system7Icons.ts`
- Modify: `docs/system7-asset-inventory.md`
- Modify: `packages/appearance/windows98/src/assets/windows98Icons.ts`
- Modify: `packages/appearance/windows98/src/assets/windows98Assets.test.ts`
- Modify: `docs/windows98-asset-inventory.md`
- Test: `packages/appearance/platinum/src/assets/platinumSystemIcons85.test.ts`
- Test: `src/Appearance/ClassicyCoreAssets.test.ts`
- Test: `packages/appearance/system7/src/assets/system7Assets.test.ts`

**Depends on:** 1.4

**Interfaces:**
- Consumes: `SYSTEM_ICONS_85`, `NOT_IN_MAC_OS_85`, the export script and the disk script from 1.4.
- Produces: A leaf in the core's `ClassicyIcons` for every row of `SYSTEM_ICONS_85` that Mac OS 8.5 holds (up to 55), each `icon("<row.file>")`, in the groups `system.folders`, `system.files`, `system.drives` and `system.network`, which the tree had before: no group is added. `NOT_IN_MAC_OS_85` filled with the keys left out. Because the core registers its whole tree for the default package, Platinum draws the new art with no change to its own registration; System 7 and Windows 98 decide each key in their reuse maps and inventories. Nothing in the core's own desktop reads the new keys yet: they are for packages, hosts and file entries that name them.

- [ ] **Step 1: Write the failing test** — `platinumSystemIcons85.test.ts`, reading the core's tree as `platinumIconShadows.test.ts` beside it does. `it("declares every icon Mac OS 8.5 holds")`: for each row whose key is not in `NOT_IN_MAC_OS_85`, the tree has a non-empty string at `key`, `assets/img/icons/<file>` is a PNG of the row's size on both sides, and exactly one file of `resources/mac-os-8.5-icons/` has the same bytes. `it("declares nothing Mac OS 8.5 lacks")`: for each key in `NOT_IN_MAC_OS_85` the tree has nothing at that path and no file is at the row's `file`. `it("adds no group")`: the groups under `system` are the ones the tree had before this work.
- [ ] **Step 2: Run it and see it fail** — Expected: FAIL, the tree has nothing at `system.folders.private`. — `pnpm --filter @classicy/appearance-platinum exec vitest run src/assets/platinumSystemIcons85.test.ts`
- [ ] **Step 3: Read Mac OS 8.5's resources, outside the repository** — The disk is the one `packages/appearance/platinum/resources/README.md` names under `mac-os-8.5-icons/`: Infinite Mac's "Mac OS 8.5 HD" image. That section says where it was fetched from but not how its pieces are listed, so read that from the site's own emulator page, and fetch the image into a new, empty directory that is not under the worktree. In a Python virtual environment of its own with machfs 1.3 and macresources 1.2, run the disk script with `python3 -I`, giving it the image and a second new directory. The image and the dump are never committed. If the image cannot be had this way, stop and ask the owner for a Mac OS 8.5 installation: never take a picture from another system release, from a Kaleidoscope scheme or from the web.
- [ ] **Step 4: Run the export and look at every picture** — Run `node packages/appearance/platinum/bin/export-85-icons.mjs <dump>` and keep its output. Make one contact sheet of the files it wrote, each beside its key, and read it against the table. A picture that does not show what its key says (the table's meanings were read from schemes, not from this disk) is not renamed or kept: remove its two files, put its key in `NOT_IN_MAC_OS_85` with a comment that says what the picture shows, and tell the owner. Two rows the script reports as equal pixel for pixel stay two declarations with equal files, as `suitcase-system.png` and `suitecase-system.png` are; they then need one decision in System 7 and one in Windows 98, since they share a URL.
- [ ] **Step 5: Record what was read** — In `bin/systemIcons85.ts`, put every key the export listed under `not in Mac OS 8.5` in `NOT_IN_MAC_OS_85`, with a comment that says the disk was searched. In `resources/README.md`, add the printed rows to the table of `mac-os-8.5-icons/`, add to its text how the image's pieces were listed, and that `bin/export-85-icons.mjs --check` verifies the rows of `SYSTEM_ICONS_85`. In `platinumIconShadows.test.ts`, add the printed lines to `FROM_RESOURCES`, so each new file is compared with its reference file as the others are.
- [ ] **Step 6: Declare the keys in the core tree** — In `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts`, add one leaf for each declared row, `icon("<row.file>")`, to its group. A comment over the new leaves of each group says that they were added together and that the default package's pictures for them are Mac OS 8.5's. The tree is the framework's: name Mac OS 8.5 only as where the default package's picture comes from. Add no file by hand, and none for a key in `NOT_IN_MAC_OS_85`: the core's asset test refuses a leaf without a file and a file without a leaf.
- [ ] **Step 7: Decide each new key in System 7** — System 7's test wants one inventory row for every leaf of the core tree. Under the inventory's Fallback rule, add each declared key to `SYSTEM7_ICON_REUSE` in `system7Icons.ts`, or leave it to the core: the folders reuse `system.folders.directory`; the two suitcases reuse `system.folders.suitcase`; `system.files.deskAccessory` reuses `system.files.application`; the other new files and the seven `system.network.location*` keys reuse `system.files.document`; `floppyAppleII` and `diskImage` reuse `system.drives.floppy`; `removable` and `pcCard` reuse `system.drives.disk`; `ftpServer`, `afpServer` and `ipFileServer` reuse `system.drives.networkDrive`, as `system.network.fileServer` does; `appleTalkZone` and `appleTalk` are concept glyphs and stay with the core. Add one row for each key to `docs/system7-asset-inventory.md`, in the form of the rows around it: a reuse row's Source starts with the key it reuses in backticks, a `core` row says why. System 7's own pictures for these kinds are a later change (see Next Steps).
- [ ] **Step 8: Decide each new key in Windows 98** — The same decisions in `WINDOWS98_ICON_REUSE` in `windows98Icons.ts`, with `system.files.file` where System 7 has `system.files.document`: every other target is the same key. In `windows98Assets.test.ts`, raise the count in `leaves every other key to the core's image` from 102 by the number of declared keys left to the core (2 when Mac OS 8.5 holds them all). In `docs/windows98-asset-inventory.md`, add one row for each key in the tree's order, and correct the count of keys in the section's first sentence and the `reuse` and `core` counts of its table (53 and 2 more when all 55 are declared).
- [ ] **Step 9: Run the four asset tests and see them pass** — Expected: PASS: the core names only files that exist and ships no unread image; Platinum's new test and its `FROM_RESOURCES` comparisons; System 7's inventory has a row for every leaf; Windows 98 follows without a collision. — `pnpm exec vitest run src/Appearance/ClassicyCoreAssets.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets bin && pnpm --filter @classicy/appearance-system7 exec vitest run src/assets/system7Assets.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/assets/windows98Assets.test.ts`
- [ ] **Step 10: Run the whole suite, the type check and the build** — Expected: PASS. A test elsewhere that counts or lists the tree's keys names itself here: correct its count, and say so in the section's report. The build shows what the new art adds to the core's bundle: note the size of `dist/` before and after for the pull request. — `pnpm test && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm build:source`
- [ ] **Step 11: Commit** — One commit, so no package's tests are red between two commits. Message: `feat(icons): declarations for the system icons Mac OS 8.5 holds, with its art`. Confirm with `git status --short` that neither the disk image nor the dump is in the worktree. — `git add assets/img/icons/system src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts packages/appearance/platinum/bin/systemIcons85.ts packages/appearance/platinum/resources packages/appearance/platinum/src/assets packages/appearance/system7/src/assets/system7Icons.ts packages/appearance/windows98/src/assets docs/system7-asset-inventory.md docs/windows98-asset-inventory.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyCoreAssets.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets bin && pnpm --filter @classicy/appearance-system7 exec vitest run src/assets/system7Assets.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/assets/windows98Assets.test.ts`

### 1.6: The icon declarations in the reference

**Files:**
- Modify: `docs/reference/05-asset-registries.md`
- Test: `src/Appearance/ClassicyDocsStructure.repo.test.ts`
- Test: `src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

**Depends on:** 1.5

- [ ] **Step 1: Describe the declared kinds** — In `05-asset-registries.md`, in the list where "Document icons by type" stands, add an item with the bold lead "Kinds of system icon". It says: `system` declares one icon for each kind of thing a desktop shows, in the groups `folders`, `files`, `drives` and `network`, and this release adds kinds to each of them. Give three of the new keys of each group as examples and say that the tree in `ClassicyIcons.ts` is the full list. A package registers its own picture for any of them, and a key the active package does not register draws the default package's. Nothing in the core's own desktop reads the new keys yet: they are there for packages, hosts and file entries that name them. Name no operating system as the feature's owner: Mac OS 8.5 is named only as the source of the default package's pictures.
- [ ] **Step 2: Run the documentation checks** — Expected: PASS. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`
- [ ] **Step 3: Commit** — Message: `docs(reference): the kinds of system icon`. — `git add docs/reference/05-asset-registries.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

### 1.7: The icons each package draws, in Storybook

**Files:**
- Create: `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts`
- Create: `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx`
- Modify: `docs/reference/05-asset-registries.md`
- Modify: `storybook/README.md`
- Test: `src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts`
- Test: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 1.5, 1.6

**Interfaces:**
- Consumes: From `src/Appearance/ClassicyAssetRegistry.ts`: `useClassicyAssetTree("icons")` (the default package's tree under the active package's, under the active theme's variant), `resolveClassicyIcon(path)` (the `ClassicyIconLeaf`, `{ src, small? }`, the active package draws at a path, or `undefined` when the path is a group or nothing) and `resolveClassicyOwnAsset("icons", path)` (the active package's own picture, or `undefined` when the picture comes from the default package). Storybook's package switch: the toolbar's Appearance Package, and `parameters.classicy.appearancePackage`, which pins a story to one package; `storybook/.storybook/StorybookPackages.ts` lists the ids `platinum`, `system7` and `windows98`.
- Produces: In `ClassicyIconCatalog.internal.ts`: `export interface ClassicyIconCatalogRow { key: string; src: string; small: string | null; own: boolean }`; `export function classicyIconCatalogRows(tree: ClassicyAssetTree, resolve: (key: string) => ClassicyIconLeaf | undefined, isOwn: (key: string) => boolean): ClassicyIconCatalogRow[]` (one row for each icon, in the tree's order, `key` its dotted path); `export function classicyIconCatalogGroups(rows: readonly ClassicyIconCatalogRow[]): { group: string; rows: ClassicyIconCatalogRow[] }[]` (`group` is a key without its last segment). The Storybook page "Appearance/Icons" with the stories `ActivePackage`, `Platinum`, `System7` and `Windows98`.

- [ ] **Step 1: Write the failing tests** — `ClassicyIconCatalog.internal.test.ts`, on trees written in the test. `resolve` is a function of the test that gives `{ src }` for a path whose node is a string, the node itself for a path the test names as an icon with a small image, and `undefined` for any other path. `it("lists every leaf by its dotted path, in the tree's order")`: `{ system: { folders: { directory: "a.png", fonts: "b.png" }, error: "c.png" } }` gives the keys `system.folders.directory`, `system.folders.fonts` and `system.error`. `it("reads an icon with a small image as one row")`: with `directory` as the object `{ src: "a.png", small: "a16.png" }` and `resolve` giving that object for `system.folders.directory`, there is one row for it, with `src: "a.png"` and `small: "a16.png"`, and no row `system.folders.directory.src` or `system.folders.directory.small`; a plain leaf gives `small: null`. `it("asks which node is an icon and does not read its shape")`: a group whose only keys are `src` and `small`, for which `resolve` gives `undefined`, is walked as a group and gives the rows `<group>.src` and `<group>.small`. `it("marks the pictures the package supplies itself")`: with `isOwn` true for `system.error` alone, that row has `own: true` and the others `false`. `it("groups rows by the key without its last segment")`: the groups are `system.folders` with two rows and `system` with one, in the order of their first rows. `it("lists the keys a package adds")`: a tree with `windows98: { start: "s.png" }` beside `system` has a row `windows98.start`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, the module does not exist. — `pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts`
- [ ] **Step 3: Implement the two functions** — The walk asks `resolve` at every node: a node it gives a leaf for is an icon, gets one row and is not walked into; any other node is walked into when it is an object and skipped when it is not. The node's own shape decides nothing, because the registry keeps an icon that has a small image as an object of a class it does not export, which looks like a group of two keys. The two functions are pure and import only types. The file's name ends in `.internal.ts`, as `ClassicyIconImage.internal.tsx` beside it does, so the generated barrel leaves it out: it serves the Storybook page and is no public API. Confirm after `pnpm build:source` that no `index.ts` names it.
- [ ] **Step 4: Write the page** — `ClassicyIconCatalog.stories.tsx`, titled `Appearance/Icons`. One component draws the list of the package that is active: it reads the tree with `useClassicyAssetTree("icons")` and gives `classicyIconCatalogRows` the registry's `resolveClassicyIcon` as `resolve` and, as `isOwn`, whether `resolveClassicyOwnAsset("icons", key)` gives a source, at render and never at module scope. Each group is a table under a heading. A row has the picture at 32 pixels, the small picture at 16 where the leaf has one, the key in a monospaced face, and the word "own" or "default" (a word, not a color alone). A line above the tables gives the package's id and three counts: the keys, the pictures the package supplies itself, and the pictures it takes from the default package. Four stories: `ActivePackage` follows the toolbar's Appearance Package; `Platinum`, `System7` and `Windows98` each pin their package with `parameters.classicy.appearancePackage`. A doc comment stands above `const meta` and above each story, as the documentation check wants of every story file. The page's comment says what the list is for: to see which icons a package draws itself and which it takes from the default package, and to find a key by its picture. The page names no operating system as the feature's owner.
- [ ] **Step 5: Run the tests, the type checks and Storybook's build** — Expected: PASS, and the build ends without an error. — `pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm build:storybook`
- [ ] **Step 6: Look at the page under each package** — Start Storybook, open "Appearance/Icons" and read the three pinned stories. Every key 1.5 declared is in each. Under Platinum, which is the default package, every key is "own" and the new ones show Mac OS 8.5's pictures. Under System 7 and under Windows 98, each new key the package reuses a generic icon for is "own" with that picture, and `system.network.appleTalk` and `system.network.appleTalkZone` are "default". Stop the server you started, and no other. — `pnpm storybook`
- [ ] **Step 7: Name the page in the documentation** — In `docs/reference/05-asset-registries.md`, end the item "Kinds of system icon" with one sentence: Storybook's page "Appearance/Icons" lists every key with the picture each package draws. In `storybook/README.md`, name the page where the file lists the pages of the Appearance group, if it lists them. Run the two documentation checks of 1.6 again.
- [ ] **Step 8: Commit** — Message: `feat(storybook): the icons each package draws`. — `git add src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.ts src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.stories.tsx docs/reference/05-asset-registries.md storybook/README.md`

**Validation:** `pnpm exec vitest run src/SystemFolder/SystemResources/Icon/ClassicyIconCatalog.internal.test.ts`

### 1.8: System art keys for the four other badges

**Files:**
- Modify: `src/Appearance/ClassicyAssetRegistry.ts`
- Modify: `packages/appearance/platinum/src/assets/platinumAssets.test.ts`
- Modify: `packages/appearance/system7/src/assets/system7Assets.test.ts`
- Modify: `packages/appearance/windows98/src/assets/windows98Assets.test.ts`
- Modify: `docs/system7-asset-inventory.md`
- Modify: `docs/windows98-asset-inventory.md`
- Modify: `docs/reference/05-asset-registries.md`
- Test: `src/Appearance/ClassicyAssetRegistry.test.ts`
- Test: `src/Appearance/ClassicySystem7AssetInventory.repo.test.ts`
- Test: `packages/appearance/windows98/src/assets/windows98Inventory.test.ts`

**Depends on:** 1.5, 1.7

**Interfaces:**
- Consumes: From `src/Appearance/ClassicyAssetRegistry.ts`: the union `ClassicySystemArtKey`, which holds `aliasBadge`, and `SYSTEM_ART_FORMS`, the record that says how each key is drawn. `registerClassicySystemArt` warns about a key outside the union, so a package cannot register a badge the union does not name. Sections 1.5 and 1.7 change four of this section's files (the two inventories, Windows 98's asset test and the reference): this section comes after them, so that no two sections edit one file at a time.
- Produces: Four more members of `ClassicySystemArtKey`: `sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge`, each an `"image"` in `SYSTEM_ART_FORMS`. Nothing in the core reads them, and Platinum, System 7 and Windows 98 register none of them: the owner ruled on 2026-12-29 that these badges are registered, and drawn only where a file entry records the state, and then that the locked badge, whose state an entry does record, stays registered only as well.

- [ ] **Step 1: Write the failing test** — In `ClassicyAssetRegistry.test.ts`, beside the test of a key outside `ClassicySystemArtKey`, with the same `warnings()` helper and `NODE_ENV` stubbed to `development`. `it("takes the four other badges as system art")`: `registerClassicySystemArt("test-pack", { sharedBadge: "s.png", mountedBadge: "m.png", lockedBadge: "l.png", scriptBadge: "c.png" })` logs no warning; `resolveClassicyAsset("systemArt", key, "test-pack")` gives each key its file; and `resolveClassicyAsset("systemArt", "lockedBadge", "platinum")` is `undefined`, because the core registers no picture of its own for them.
- [ ] **Step 2: Run it and see it fail** — Expected: FAIL, a warning calls `sharedBadge` an unknown system-art key. — `pnpm exec vitest run src/Appearance/ClassicyAssetRegistry.test.ts`
- [ ] **Step 3: Add the four keys** — In `ClassicyAssetRegistry.ts`, add `sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge` to `ClassicySystemArtKey` after `aliasBadge`, and to `SYSTEM_ART_FORMS` as `"image"`. One comment above the four members says what they are (the badge of a shared item, of a mounted one, of a locked one and of one with a script attached), that a package may register a picture for each, and that nothing in the core reads them yet. Add no reader, no component and no field of a file entry.
- [ ] **Step 4: Classify the keys in the three packages' tests** — Platinum: `PLATINUM_REGISTERS` in `platinumAssets.test.ts` is a record over the union, so it needs the four: each `false`. System 7: the test "registers every ClassicySystemArtKey" in `system7Assets.test.ts` leaves the four out of its filter, as it leaves out `helpButtonPressed`, and its comment gains the reason: no package draws these badges yet and the default package registers none, so nothing of another package can show through. Windows 98: the test "leaves every other key to the default package" in `windows98Assets.test.ts` counts the keys the package does not register. Raise the number it expects by four (it was 49 on 2026-12-29: read the number that stands there) and give the reason in the comment above it.
- [ ] **Step 5: Add the rows to the two inventories** — `docs/system7-asset-inventory.md`, section "System art": four rows written as the row of `helpButtonPressed` is, with the decision `core`, a dash in the first column and in the two file columns, and the source "None: nothing draws this badge yet, and the default package registers none". `docs/windows98-asset-inventory.md`, section "System art": four rows with the decision `default`, a dash in the two columns after it, and the note "read by nothing yet". If either file states a count of system art keys, raise it by four.
- [ ] **Step 6: Describe the keys in the reference** — In `docs/reference/05-asset-registries.md`, the sentence that counts the members of `ClassicySystemArtKey` (60 on 2026-12-29) counts four more; the number of keys Platinum registers does not change. After the table that follows it, add one sentence: `sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge` are badges a package may register beside `aliasBadge`; nothing draws them yet, and no package of this repository registers them. Name no operating system as the feature's owner.
- [ ] **Step 7: Run the checks** — Expected: PASS. If `tsc` names another record over `ClassicySystemArtKey` that lacks the four keys, classify them there as not registered and say so in the section's report. — `pnpm exec vitest run src/Appearance/ClassicyAssetRegistry.test.ts src/Appearance/ClassicySystem7AssetInventory.repo.test.ts src/Appearance/ClassicyDocsStructure.repo.test.ts && pnpm exec tsc --noEmit -p . && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets/platinumAssets.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run src/assets/system7Assets.test.ts && pnpm --filter @classicy/appearance-windows98 exec vitest run src/assets/windows98Assets.test.ts src/assets/windows98Inventory.test.ts src/Windows98OtherPackages.test.ts`
- [ ] **Step 8: Commit** — Message: `feat(core): system art keys for the shared, mounted, locked and script badges`. — `git add src/Appearance/ClassicyAssetRegistry.ts src/Appearance/ClassicyAssetRegistry.test.ts packages/appearance/platinum/src/assets/platinumAssets.test.ts packages/appearance/system7/src/assets/system7Assets.test.ts packages/appearance/windows98/src/assets/windows98Assets.test.ts docs/system7-asset-inventory.md docs/windows98-asset-inventory.md docs/reference/05-asset-registries.md`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyAssetRegistry.test.ts`

## Phase 2: The package, the read stage and the sheet

### 2.1: The workspace package

**Files:**
- Create: `packages/kaleidoscope-converter/package.json`
- Create: `packages/kaleidoscope-converter/tsconfig.build.json`
- Create: `packages/kaleidoscope-converter/vitest.config.ts`
- Create: `packages/kaleidoscope-converter/vitest.registration.config.ts`
- Create: `packages/kaleidoscope-converter/LICENSE`
- Create: `packages/kaleidoscope-converter/src/version.ts`
- Modify: `pnpm-workspace.yaml`
- Modify: `pnpm-lock.yaml`
- Modify: `vitest.config.ts`
- Modify: `biome.json`
- Modify: `.gitignore`
- Test: `packages/kaleidoscope-converter/src/version.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: The package `@classicy/kaleidoscope-converter` at the root's version, with `bin: { "classicy-kaleidoscope-converter": "bin/classicy-kaleidoscope-converter.js" }`, `exports: { ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" } }`, `files: ["bin", "dist", "vendor", "README.md", "LICENSE", "THIRD_PARTY_NOTICES"]`, `engines.node: "^20.19.0 || >=22.12.0"`, `dependencies: { "@khawkins98/scriptoscope": "0.11.0", "pngjs": "^7.0.0" }` and `devDependencies` on `@classicy/classicy` and `@classicy/appearance-platinum` as `workspace:*`. Two vitest projects: `kaleidoscope-converter` (Node, `vitest.config.ts`) and `kaleidoscope-converter-registration` (jsdom, `vitest.registration.config.ts`, only `test/registration/**`). In `src/version.ts`: `export const TOOL_VERSION: string` (the package's own version, read from `../package.json` with `createRequire(import.meta.url)`) and `export const SCRIPTOSCOPE_VERSION = "0.11.0"`.

- [ ] **Step 1: Write the failing test** — `src/version.test.ts`: `it("is the package's and the root's version")`: `TOOL_VERSION` equals the `version` of the package's `package.json` and of the root's. `it("pins Scriptoscope exactly")`: the manifest's dependency is the string `0.11.0`, and `SCRIPTOSCOPE_VERSION` equals the `version` in the installed `@khawkins98/scriptoscope/package.json`. `it("is the scoped package with one command")`: `name`, `bin`, `files`, `engines.node` and `publishConfig.access` (`public`) have the values above, `license` is `Unlicense`, and `files` has no entry that starts with `test` or `scripts`.
- [ ] **Step 2: Write the manifest and the configs** — Copy `author`, `repository.url`, `license` and `publishConfig` from `packages/create-classicy/package.json`, with `repository.directory` `packages/kaleidoscope-converter`; copy its `LICENSE`. Scripts: `build` is `tsc -p tsconfig.build.json && node scripts/buildInherited.ts dist/inherited.css && node scripts/verifyDist.ts`; `prepack` is `pnpm run build`; `test` is `vitest run && vitest run --config vitest.registration.config.ts`; `check:pixels`, `check:schemes` and `check:host` run `node scripts/checkPixels.ts`, `checkSchemes.ts` and `checkHost.ts`. `tsconfig.build.json`: `target` `ES2022`, `module` and `moduleResolution` `NodeNext`, `lib` `["ES2023", "DOM"]`, `types` `["node"]`, `rootDir` `src`, `outDir` `dist`, `declaration`, `strict`, `skipLibCheck`, `rewriteRelativeImportExtensions`, `erasableSyntaxOnly` and `verbatimModuleSyntax` true; it includes `src` and excludes `src/**/*.test.ts` and `src/testing`. The Node project: `environment: "node"`, `testTimeout: 30000`, `globalSetup: ["./test/globalSetup.ts"]` (2.5 writes it; leave the line out until then), `exclude` of `**/node_modules/**`, `dist/**`, `.work/**` and `test/registration/**`, `server.deps.external` of `[/\/vendor\/stuffit-wasm\//]` so the decoder loads its `.wasm` as it does under Node, and the `silent` line of `packages/create-classicy/vitest.config.js`. The jsdom project is `packages/appearance/platinum/vitest.config.ts` with the name changed, `include: ["test/registration/**/*.test.ts"]`, and one more alias, `@classicy/appearance-platinum` to `packages/appearance/platinum/src/index.ts`.
- [ ] **Step 3: Wire the workspace** — Add `'packages/kaleidoscope-converter'` to `pnpm-workspace.yaml`. In the root `vitest.config.ts`, add `"./packages/kaleidoscope-converter"` and `"./packages/kaleidoscope-converter/vitest.registration.config.ts"` to `projects`. In `biome.json`, add `"!!packages/kaleidoscope-converter/vendor"` to `files.includes`. In `.gitignore`, add `packages/kaleidoscope-converter/.work` and `packages/kaleidoscope-converter/src/inherited.css`. Then install, which adds the package to `pnpm-lock.yaml`. — `pnpm install`
- [ ] **Step 4: Run the test and see it pass** — Expected: PASS, three tests. The registration project has no test yet and is not run here. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/version.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): the converter's workspace package`. — `git add packages/kaleidoscope-converter/ pnpm-workspace.yaml pnpm-lock.yaml vitest.config.ts biome.json .gitignore`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/version.test.ts`

### 2.2: The StuffIt decoder and the Reference scheme

**Files:**
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.mjs`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.ts`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/index.d.mts`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.mjs`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/dist/munbox.wasm`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/LICENSE.munbox`
- Create: `packages/kaleidoscope-converter/vendor/stuffit-wasm/SOURCE.md`
- Create: `packages/kaleidoscope-converter/THIRD_PARTY_NOTICES`
- Create: `packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc`
- Create: `packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/NOTICE.md`
- Test: `packages/kaleidoscope-converter/test/thirdParty.test.ts`

**Depends on:** 2.1

**Interfaces:**
- Produces: The decoder, importable from `src/` and from `dist/` as `../vendor/stuffit-wasm/index.mjs`: `decodeArchive(bytes: Uint8Array | ArrayBuffer): Promise<ArchiveEntry[]>` with `ArchiveEntry { name: string; type: number; creator: number; forkType: 0 | 1; bytes: Uint8Array }`. Bytes that are no archive come back as one entry with `forkType: 0`, an empty `name` and `type: 0`. The fixture at `test/fixtures/scriptoscope-reference/scheme.rsrc` (189,449 bytes).

- [ ] **Step 1: Write the failing test** — `test/thirdParty.test.ts`: `it.each` over a table of path and SHA-256, `"is %s as Scriptoscope has it at the pinned commit"`: `vendor/stuffit-wasm/index.mjs` `2191f98e6811dda68fab94129660e23e2c441ef334c0a58664ddf80a73fbea91`; `vendor/stuffit-wasm/index.d.ts` and `vendor/stuffit-wasm/index.d.mts` both `0488f86166da6a6d16bc4798d2dd65735c5ccef23dcf347094d36b47d30f7ede`; `vendor/stuffit-wasm/dist/munbox.mjs` `3d73c750cd12ca559cf556933687caf1b97e481a759f71086dbb98d82cd64d28`; `vendor/stuffit-wasm/dist/munbox.wasm` `e4bada7d71b4f4503da6283bb12c359011b099eaf55aaaa9293e6affa8ad2502`; `vendor/stuffit-wasm/LICENSE` `c5022b4c2d16e1b99b3fd8f302ae323c1e78e6a74e848f5988469295cf83dda5`; `vendor/stuffit-wasm/LICENSE.munbox` `13616bd9134ba59387a03782a6a44e76bf409d1ab23cdb49d658f4f2e22d8eab`; `test/fixtures/scriptoscope-reference/scheme.rsrc` `7a56bf429f21f26dc63ce19c7bf1ac19787dcd317a2f1398e7b58b033fc89eb7`. `it("names both licenses and the source")`: `THIRD_PARTY_NOTICES` holds `stuffit-wasm`, `Ken Hawkins`, `munbox`, `dafo123` and the commit `7154905b7d2f9f0f87ed58ccec81a371139d591e`; `SOURCE.md` and the fixture's `NOTICE.md` hold the commit too.
- [ ] **Step 2: Run it and see it fail** — Expected: FAIL, no such file. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/thirdParty.test.ts`
- [ ] **Step 3: Fetch the eight files at the pinned commit** — From `https://raw.githubusercontent.com/khawkins98/scriptoscope/7154905b7d2f9f0f87ed58ccec81a371139d591e/`: `tools/sit-wasm/index.mjs`, `tools/sit-wasm/index.d.ts` (saved twice, the second time as `index.d.mts`, which is how TypeScript finds the types of a relative `.mjs` import), `tools/sit-wasm/dist/munbox.mjs`, `tools/sit-wasm/dist/munbox.wasm`, `tools/sit-wasm/LICENSE`, `tools/sit-wasm/munbox/LICENSE` (saved as `LICENSE.munbox`) and `authoring/schemes/scriptoscope/scheme.rsrc`. Download each to a scratch directory first, compare its SHA-256 with the table, and only then copy it in. Change no byte of any of them.
- [ ] **Step 4: Write the notices** — `SOURCE.md`: the repository, the commit, the directory (`tools/sit-wasm`, package `stuffit-wasm` 0.1.0), that the files are unchanged, and that `index.d.mts` is a second copy of `index.d.ts`. `THIRD_PARTY_NOTICES`: for `stuffit-wasm` and for munbox, the name, the copyright line and the whole MIT text of each license file, and the commit. The fixture's `NOTICE.md`: its name (Scriptoscope Reference), its authors (Scriptoscope contributors), that Scriptoscope's `meta.json` marks it first-party work under the repository's license, the MIT text copied from the repository's `LICENSE` at the commit, the source URL `https://github.com/khawkins98/scriptoscope/tree/main/authoring/schemes/scriptoscope`, the commit, the SHA-256, and that it is test data which the package does not publish.
- [ ] **Step 5: Run it and see it pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/thirdParty.test.ts`
- [ ] **Step 6: Commit** — Message: `chore(kaleidoscope): vendor the StuffIt decoder and the Reference scheme fixture`. Check that Biome leaves `vendor/` alone (`pnpm exec biome check packages/kaleidoscope-converter`). — `git add packages/kaleidoscope-converter/vendor packages/kaleidoscope-converter/THIRD_PARTY_NOTICES packages/kaleidoscope-converter/test`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/thirdParty.test.ts`

### 2.3: Pixels

**Files:**
- Create: `packages/kaleidoscope-converter/src/pixels.ts`
- Test: `packages/kaleidoscope-converter/src/pixels.test.ts`

**Depends on:** 2.1

**Interfaces:**
- Produces: `export interface Image { width: number; height: number; data: Uint8ClampedArray }` (RGBA, rows from the top). `export interface Rect { x: number; y: number; w: number; h: number }`. `export const MAX_IMAGE_PIXELS = 4_194_304`. `export function createImage(width: number, height: number): Image` (transparent; a `RangeError` for a side that is negative or not an integer, or for more pixels than the cap; a side of 0 is allowed). `export function fromPixels(source: { width: number; height: number; data: ArrayLike<number> }): Image` (a copy, under the same cap). `export function crop(image: Image, rect: Rect): Image` (clipped to the image). `export function paste(target: Image, source: Image, x: number, y: number): void` (copies, clipped, no blending). `export function differingPixels(a: Image, b: Image, masks?: Rect[]): number`. `export function equalImages(a: Image, b: Image): boolean`. `export function encodePng(image: Image): Uint8Array` (pngjs, `PNG.sync.write`, 8-bit RGBA). `export function dataUri(image: Image): string` (`data:image/png;base64,...`).

- [ ] **Step 1: Write the failing tests** — `it("clips a crop to the image")`: a crop of a 4 by 2 image at `{ x: -1, y: 0, w: 3, h: 1 }` is 2 wide. `it("counts pixels whose color differs")`: two 2 by 2 images that differ in one pixel give 1; a mask over that pixel gives 0. `it("treats two clear pixels as equal whatever their color")`: alpha 0 in both, different RGB, gives 0. `it("counts every pixel of the larger image when the sizes differ")`: 2 by 2 against 3 by 2 gives 6. `it("writes the same PNG twice")`: two `encodePng` calls on one image give equal bytes that start with the PNG signature, and `PNG.sync.read` gives the pixels back. `it("refuses an image over the cap and allows an empty one")`: `createImage(4096, 1025)` throws a `RangeError`; `createImage(0, 5)` has no data. `it("writes a data URI in ASCII")`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, the module does not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/pixels.test.ts`
- [ ] **Step 3: Implement the module** — Relative imports in this package end in `.ts`; `pngjs` is imported as `import { PNG } from "pngjs"`, as `bin/check-dialog-rings.ts` does.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/pixels.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): images, crops, pixel counts and PNG output`. — `git add packages/kaleidoscope-converter/src/pixels.ts packages/kaleidoscope-converter/src/pixels.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/pixels.test.ts`

### 2.4: The read stage

**Files:**
- Create: `packages/kaleidoscope-converter/src/read.ts`
- Create: `packages/kaleidoscope-converter/src/testing/macBinary.ts`
- Test: `packages/kaleidoscope-converter/src/read.test.ts`

**Depends on:** 2.2, 2.3

**Interfaces:**
- Consumes: `decodeArchive` and `ArchiveEntry` from 2.2; `Image`, `fromPixels`, `MAX_IMAGE_PIXELS` from 2.3; Scriptoscope's `loadKaleidoscopeScheme(bytes, { encodeAssets: false })` (its `assets` is a list of `{ path, rgba, width, height }`) and `loadOwnedKaleidoscopeScheme(bytes)`.
- Produces: `export const MAX_INPUT_BYTES = 33_554_432`. `export type SchemeReadErrorCode = "not-a-scheme" | "several-schemes" | "no-such-entry" | "too-large"`. `export class SchemeReadError extends Error { code: SchemeReadErrorCode; entries: string[] }`. `export function chooseSchemeEntry(entries: ArchiveEntry[], entry?: string): ArchiveEntry | null` (`null` for bytes that were no archive). `export interface SchemeSource { name: string; sha256: string; fork: Uint8Array; loaded: LoadedTheme; owned: OwnedTheme; asset(path: string): Image | null; element(cicnId: number): { key: string; element: ChromeElement; image: Image } | null; dispose(): void }`, where `element` finds the chrome element whose `sourceCicnId` is the id (Kaleidoscope's resource ids are the same in every scheme; its labels are not) and `image` is its art. `export async function readScheme(bytes: Uint8Array, options?: { entry?: string; fileName?: string }): Promise<SchemeSource>`. In `src/testing/macBinary.ts`: `export function macBinary(name: string, type: string, creator: string, resourceFork: Uint8Array): Uint8Array`.

- [ ] **Step 1: Write the MacBinary builder for the tests** — A MacBinary II file with an empty data fork: a 128-byte header (byte 1 the name's length, the name from byte 2, the type at 65, the creator at 69, the resource fork's length as a big-endian 32-bit number at 87, 129 at bytes 122 and 123, and at 124 the big-endian CRC-16 of bytes 0 to 123 with the polynomial 0x1021 and a start value of 0), then the fork, padded with zeros to a multiple of 128. The decoder read a file built this way on 2026-12-28 and returned the name, the type and the fork unchanged.
- [ ] **Step 2: Write the failing tests** — With the fixture's bytes. `it("reads a raw resource fork")`: `readScheme(bytes, { fileName: "scheme.rsrc" })` gives `name` `scheme`, the SHA-256 of 2.2, a manifest whose window types include `document-window`, and `fork` equal to the input. `it("finds an element by Kaleidoscope's resource id")`: `element(-10239)` has a 20 by 20 image; `element(-1)` is `null`. `it("reads a scheme inside a MacBinary file")`: `macBinary("Reference Scheme", "Colr", "Acid", bytes)` gives `name` `Reference Scheme` and the same `fork`. `it("refuses bytes that are no scheme")`: 4096 bytes of the value 7, the first 1000 bytes of the fixture, and no bytes at all each reject with a `SchemeReadError` whose code is `not-a-scheme`, never with another error type. `it("refuses a file over the size cap before decoding it")`: `MAX_INPUT_BYTES + 1` zero bytes reject with `too-large`. `chooseSchemeEntry`, on entry lists written in the test: one pass-through entry gives `null`; one `Colr` resource fork gives it; two give `several-schemes` with both names in `entries`; two with `entry: "Scheme Two"` give the second, matched on the whole name or on its last path segment; `entry: "Nope"` gives `no-such-entry` with the names; a resource fork named `Icon\r` beside one untyped resource fork gives the untyped one; data forks alone give `not-a-scheme`.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, `readScheme` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts`
- [ ] **Step 4: Implement the read stage** — Order: the size cap; `decodeArchive` (a rejection becomes `not-a-scheme`, its message kept as the cause); `chooseSchemeEntry`, which takes the resource forks whose type is `Colr` (0x436F6C72) or, when there is none, every resource fork whose name's last segment is not `Icon\r`; then both loaders on the fork, any throw from either becoming `not-a-scheme`. A decoded asset with more pixels than `MAX_IMAGE_PIXELS` is `too-large`. `name` is the chosen entry's last path segment; for a raw fork, `fileName` without its directory and extension; else `scheme`. `dispose` calls the owned theme's `dispose`.
- [ ] **Step 5: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): read a scheme from a resource fork or an archive`. — `git add packages/kaleidoscope-converter/src/read.ts packages/kaleidoscope-converter/src/read.test.ts packages/kaleidoscope-converter/src/testing`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/read.test.ts`

### 2.5: Platinum's rules, compiled once under a placeholder

**Files:**
- Create: `packages/kaleidoscope-converter/src/inherited.scss`
- Create: `packages/kaleidoscope-converter/src/inherited.ts`
- Create: `packages/kaleidoscope-converter/scripts/buildInherited.ts`
- Create: `packages/kaleidoscope-converter/test/globalSetup.ts`
- Modify: `packages/kaleidoscope-converter/vitest.config.ts`
- Test: `packages/kaleidoscope-converter/src/inherited.test.ts`

**Depends on:** 2.1

**Interfaces:**
- Produces: `export const INHERITED_PLACEHOLDER = "kaleidoscope-placeholder"` and `export function loadInheritedCss(): string` in `src/inherited.ts`, which reads `./inherited.css` beside the module: `dist/inherited.css` in the built package, and `src/inherited.css` (git-ignored) under vitest, written by `test/globalSetup.ts` before any test runs. `export function compileInherited(): string` in `scripts/buildInherited.ts`; run as `node scripts/buildInherited.ts <out-file>` it writes that file. The compiled text is `@layer classicy.package { @layer inherited { ... } }`, every rule under `.classicyDesktop[data-classicy-appearance=kaleidoscope-placeholder]`.

- [ ] **Step 1: Write the failing tests** — `src/inherited.test.ts`, compiling `packages/appearance/platinum/src/styles/platinum.scss` the way `storybook/.storybook/MirroredPackage.test.ts` does (`sass.compile` with `style: "expanded"` and `new sass.NodePackageImporter()`). `it("compiles to one classicy.package block holding one inherited layer")`. `it("is Platinum's compiled sheet, without the screen savers, under the placeholder")`: with every line's leading white space removed from both, the body of the `inherited` layer equals Platinum's layer body up to its first `.classicySaver` rule, with `[data-classicy-appearance=platinum]` replaced by the placeholder's selector. This pins the include list and its order. `it("names the placeholder only in the scope selector")`: the count of `kaleidoscope-placeholder` equals the count of `[data-classicy-appearance=kaleidoscope-placeholder]`. `it("needs nothing beside itself")`: no `url(` that is not a `data:` URI, no `@font-face`, no `@import`, no `!important`, and no character outside ASCII.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `loadInheritedCss` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/inherited.test.ts`
- [ ] **Step 3: Write the sheet, the script and the setup** — `src/inherited.scss` has every `@use` and every `@include` of `platinum.scss`, in its order, except the screen savers' partial and its `@at-root` block; each partial is `@use`d as `pkg:@classicy/appearance-platinum/scss/...` and the wrapper as `pkg:@classicy/classicy/scss/package`, as `storybook/.storybook/mirrored.scss` writes them. The includes sit in `@layer inherited { ... }` inside `@include package.classicy-package("kaleidoscope-placeholder") { ... }`; Sass moves the nested layer out of the scope rule. `compileInherited` compiles it with the same two options as the test. `test/globalSetup.ts` exports `setup()`, which writes `src/inherited.css`; add it to the Node project's `globalSetup`.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS; the sheet is about 1 MB. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/inherited.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): Platinum's rules compiled under a placeholder id`. `src/inherited.css` is ignored and must not be staged. — `git add packages/kaleidoscope-converter/src/inherited.scss packages/kaleidoscope-converter/src/inherited.ts packages/kaleidoscope-converter/src/inherited.test.ts packages/kaleidoscope-converter/scripts/buildInherited.ts packages/kaleidoscope-converter/test/globalSetup.ts packages/kaleidoscope-converter/vitest.config.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/inherited.test.ts`

### 2.6: The layered sheet and the art store

**Files:**
- Create: `packages/kaleidoscope-converter/src/emit/sheet.ts`
- Test: `packages/kaleidoscope-converter/src/emit/sheet.test.ts`

**Depends on:** 2.3, 2.5

**Interfaces:**
- Consumes: `INHERITED_PLACEHOLDER` from 2.5; `Image`, `encodePng`, `dataUri`, `equalImages` from 2.3.
- Produces: `export interface Rules { reset: string; scheme: string }`: plain CSS text for the two sub-layers, every selector already written under the package scope. `export function scopeOf(id: string): string`, `.classicyDesktop[data-classicy-appearance="<id>"]`, the id in double quotes. `export function mergeRules(list: Rules[]): Rules`. `export function assembleSheet(inheritedCss: string, id: string, rules: Rules): string`. `export class ArtStore { add(name: string, image: Image): string; files(): Map<string, Uint8Array> }`: `add` returns `url("data:image/png;base64,...")`, and `files` maps `art/<name>.png` to the PNG.

- [ ] **Step 1: Write the failing tests** — On a five-line inherited text written in the test, with one rule under the placeholder. `it("puts the three sub-layers in one classicy.package block, in order")`: the output has `@layer classicy.package {` once, and `@layer inherited`, `@layer reset`, `@layer scheme` each once, in that order. `it("quotes the id in the scope")`: for the id `1138` the output has `[data-classicy-appearance="1138"]`, has no `kaleidoscope-placeholder`, and `scopeOf("1138")` is that scope. An attribute value without quotes may not start with a digit, and a rule with such a selector is dropped by the browser. `it("refuses what a package sheet may not hold")`: a rule with `!important`, a rule with a character outside ASCII, and an inherited text without the placeholder each throw. `ArtStore`: `add("push-button", image)` returns a `url("data:image/png;base64,` string; `files()` has `art/push-button.png`, which decodes to the image; the same name with other pixels is stored as `art/push-button-2.png`; the same name and pixels twice is stored once.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, the module does not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/sheet.test.ts`
- [ ] **Step 3: Implement the module** — `assembleSheet` checks that the inherited text starts with `@layer classicy.package {`, replaces every `[data-classicy-appearance=kaleidoscope-placeholder]` with the quoted scope attribute, and inserts `@layer reset { ... }` and `@layer scheme { ... }` before the block's last brace. An empty sub-layer is still written, so the order of the three never depends on the scheme.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/sheet.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): the layered sheet and the art store`. — `git add packages/kaleidoscope-converter/src/emit`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/sheet.test.ts`

## Phase 3: Window frames

### 3.1: Sampling a window from Scriptoscope

**Files:**
- Create: `packages/kaleidoscope-converter/src/sample.ts`
- Test: `packages/kaleidoscope-converter/src/sample.test.ts`

**Depends on:** 2.4

**Interfaces:**
- Consumes: `SchemeSource` from 2.4 (`loaded.manifest.windowTypes`, `loaded.assets`), `Image` and `Rect` from 2.3; Scriptoscope's `composeWindowChrome(cicn, windowType, contentW, contentH, options)` and `PixelBuffer`.
- Produces: `export type WindowStateName = "active" | "inactive"`. `export interface Cell { edge: "top" | "bottom" | "left" | "right"; src: Rect; a: Rect; b: Rect; wide: Rect; odd: Rect }`. `export interface Composition { image: Image; insets: { top: number; right: number; bottom: number; left: number }; fullWidth: number; fullHeight: number; titleRect: Rect; widgets: { role: "close" | "zoom" | "collapse"; rect: Rect }[] }`. `export interface FrameSamples { typeName: string; state: WindowStateName; collapsed: boolean; template: Image; a: Composition; b: Composition; wide: Composition; odd: Composition; cells: Cell[]; compose(contentW: number, contentH: number, extra?: { titleWidthPx?: number; pressedWidget?: "close" | "zoom" | "collapse" }): Composition }`. `export const FRAME_SIZES = { a: [300, 200], b: [520, 340], odd: [301, 200], title: 60, wideTitle: 90 } as const`. `export function sampleWindow(source: SchemeSource, typeName: string, state: WindowStateName, collapsed: boolean): FrameSamples | { builtIn: true } | null`.

- [ ] **Step 1: Write the failing tests** — With the fixture read through `readScheme`. `it("composes the document window at the four sample sizes")`: `sampleWindow(source, "document-window", "active", false)` has `a.fullWidth - a.insets.left - a.insets.right === 300`, `b` likewise `520`, `odd` likewise `301`, and `wide.titleRect.w - a.titleRect.w === 30`. `it("pairs every placed cell across the four compositions")`: every cell has the four rects and an `edge` among the four sides (cells whose edge is `widget` or `popup` are left out). `it("composes a collapsed window with no content height")`: for `"collapsed-document-window"` with `collapsed: true`, `a.fullHeight === a.insets.top + a.insets.bottom`, and `a.fullWidth` grows by 220 from `a` to `b`. `it("returns null for a type the scheme lacks")` and `it("reports a built-in frame")`: a manifest copy whose type has `model: "corner-sprite"` gives `{ builtIn: true }`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `sampleWindow` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/sample.test.ts`
- [ ] **Step 3: Implement `sampleWindow`** — The template is the asset at `type.chrome[state]`, as a `PixelBuffer`. The pressed widget strip is `source.element(-14298)` for a type whose name holds `utility` and `source.element(-14330)` for every other, passed as `widgetCicn` (`null` when the scheme has none). Each composition calls `composeWindowChrome(template, type, w, collapsed ? 0 : h, { cinf: type.cinf ?? null, titleWidthPx, active: state === "active", collapsed, altWidgets: /utility/.test(typeName), widgetCicn, ...extra })` and copies the result into a `Composition` (the buffer through `fromPixels`, `frame` as `insets`). A type with no art for `state` gives `null`. When the four placement lists differ in length, throw `new Error("the cell list changes with the window size")`; 3.5 turns that into an approximate frame.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS, every test in the file. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/sample.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): sample a window frame from Scriptoscope`. — `git add packages/kaleidoscope-converter/src/sample.ts packages/kaleidoscope-converter/src/sample.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/sample.test.ts`

### 3.2: The frame model: runs, fills and the title group

**Files:**
- Create: `packages/kaleidoscope-converter/src/models/frame.ts`
- Create: `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts`
- Test: `packages/kaleidoscope-converter/src/models/frame.test.ts`

**Depends on:** 3.1

**Interfaces:**
- Consumes: `FrameSamples`, `Cell`, `Composition` from 3.1; `Image`, `Rect`, `crop`, `differingPixels` from 2.3.
- Produces: `export type FillMode = "solid" | "tile" | "tile-end" | "stretch"`. `export interface Run { image: Image; length: number }`. `export interface Fill { image: Image; mode: FillMode; period: number }`. `export interface Side { lead: Run | null; trail: Run | null; fills: Fill[]; between: Run[]; approximate?: string }` (`between[i]` is the fixed piece after `fills[i]`; its length is `fills.length - 1`). `export interface TitleGroup { anchor: "center" | "start"; lean: number; capBefore: Run | null; capAfter: Run | null; plate: Fill }`. `export interface TopSide { lead: Run | null; trail: Run | null; before: Side | null; after: Side | null; title: TitleGroup | null; approximate?: string }` (`before` and `after` are the fills on each side of the title group, with no lead or trail of their own; a frame with no title plate, a dialog's or an alert's, has `title: null`, its whole middle in `before`, and `after: null`). `export interface Widget { role: "close" | "zoom" | "collapse"; rect: Rect; pinned: "start" | "end"; fromEnd: number; pressed: Image }`. `export interface FrameState { insets: Composition["insets"]; barHeight: number; titleRect: Rect; top: TopSide; bottom: Side | null; left: Side | null; right: Side | null; widgets: Widget[] }`. `export type CellKind = "lead" | "trail" | "grow" | "plate" | "float"`. `export function classifyCells(cells: Cell[], axis: "x" | "y", fullA: number, fullB: number): (Cell & { kind: CellKind; start: number; length: number })[]`. `export function fillMode(composition: Image, template: Image, cell: Cell, axis: "x" | "y"): FillMode | null`. `export function fitFrameState(samples: FrameSamples): FrameState`. In `src/testing/syntheticFrame.ts`: `export function syntheticSamples(spec: SyntheticSpec): FrameSamples`, which draws a frame in memory from a list of cells per side (each `{ kind, length, pixels: "solid" | "stripes" | "ramp", mode? }`) at the four sample sizes, with no scheme and no Scriptoscope.

- [ ] **Step 1: Write the synthetic frame builder and its own test** — `syntheticSamples` lays the cells of each side out as Kaleidoscope does for the simple case: lead cells from the start, trail cells from the end, the title group centered over the free space with a half pixel floored, each grow cell filled by its `mode`. Colors come from a fixed table keyed by cell index, so two cells never share a pixel value. `it("draws what its spec says")`: a top side `lead 10, grow tile 4, plate, grow tile 4, trail 12` at content width 300 has the lead's first pixel at x 0 and the trail's last at `fullWidth - 1`.
- [ ] **Step 2: Write the failing model tests** — One `it` per case, each on `syntheticSamples`: `classifies a cell that stays at the start as lead and one that stays at the end as trail`; `classifies a cell whose length follows the window as grow and one whose length follows the title as plate`; `classifies a fixed cell beside the plate as float` (a title cap); `reads a one-pixel grower as solid`; `reads a grower tiled from its start as tile`; `reads a grower whose last tile is whole as tile-end`; `reads a grower sampled by floor(x * period / length) as stretch`; `cuts the lead run from the composition, not from the template` (a spec whose first cell starts at x 1 gives a lead run whose first column is the composition's column 0); `measures the title's lean from the even and the odd width and keeps the larger`; `gives the title group the anchor "start" when no grower precedes it`; `fits a top side with no plate as one plain side with title null`; `takes each control box's place and the end it follows` (a box at the same x in `a` and `b` is `pinned: "start"`, one at the same distance from the right is `"end"` with that distance as `fromEnd`).
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, `fitFrameState` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`
- [ ] **Step 4: Implement classification and fill detection** — A cell is `absent` (dropped) when its length is 0 in `a` and `b`; `plate` when its length differs between `a` and `wide` and not between `a` and `b`; `grow` when it differs between `a` and `b`; `lead` when its start is the same in `a` and `b`; `trail` when its distance from the side's end is the same; else `float`. `fillMode` compares the composed pixels of the cell in `a` with the template cell three ways and returns the first that matches every pixel: `tile` (`along % period`), `tile-end` (`(along + back) % period` with `back = (period - length % period) % period`), `stretch` (`floor(along * period / length)`); `solid` when the period is 1; `null` when none matches.
- [ ] **Step 5: Implement `fitFrameState`** — Per side: strip the leading `lead` cells and the trailing `trail` cells; the rest is the middle. A plain side accepts a middle of one `grow`. The top side accepts `(grow)? (float)* plate (float)* (grow)?`, or one `grow` with no plate. Pinned runs are cropped from composition `a` between the side's own start and the first middle cell (and from the last middle cell to the side's end), and compared with the same crop of `b` shifted by the size difference. The lean is `(group start - first middle start) - (last middle end - group end)`, the larger of its values in `a` and `odd`. Each widget's pressed image is the widget's rect cropped from `samples.compose(300, 200, { pressedWidget: role })`. A side that has another shape, a fill whose mode is `null`, or a pinned run that differs between `a` and `b` sets that side's `approximate` to a sentence naming the reason; 3.5 fills such a side in.
- [ ] **Step 6: Run them and see them pass** — Expected: PASS, every test in the file. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope): fit a frame model to sampled windows`. — `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/testing`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 3.3: Several fills on one side

**Files:**
- Modify: `packages/kaleidoscope-converter/src/models/frame.ts`
- Modify: `packages/kaleidoscope-converter/src/testing/syntheticFrame.ts`
- Test: `packages/kaleidoscope-converter/src/models/frame.test.ts`

**Depends on:** 3.2

**Interfaces:**
- Consumes: `Side`, `fitFrameState`, `syntheticSamples` from 3.2.
- Produces: `export function fillLengths(free: number, count: number): number[]`, the length of each of `count` fills that share `free` pixels: `floor((free + i) / count)` for fill `i`, so the remainder goes to the last ones. `fitFrameState` accepts a middle of `grow (float grow)*` on a plain side and on each side of the title group, and records the fixed pieces as `between`.

- [ ] **Step 1: Write the failing tests** — `it("shares the free space equally and gives the remainder to the last fills")`: `fillLengths(10, 3)` is `[3, 3, 4]`, `fillLengths(11, 3)` is `[3, 4, 4]`, `fillLengths(9, 3)` is `[3, 3, 3]`, `fillLengths(0, 2)` is `[0, 0]`. `it("fits a side with two fills and a fixed piece between")`: a synthetic left side `lead 8, grow solid, float 6, grow solid, trail 8` gives `fills.length === 2`, `between.length === 1`, `between[0].length === 6` and no `approximate`. `it("marks a side whose fills do not follow the equal-share rule")`: a synthetic side whose first fill takes two thirds sets `approximate`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `fillLengths` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`
- [ ] **Step 3: Implement the rule and its check** — After classification, the fitted lengths of the grow cells in `a`, `b` and `odd` must equal `fillLengths(free, count)` at each size, where `free` is the side's length less its lead, trail and `between` runs (and, on the top side, less the title group, halved by the anchor and the lean). When they do not, the side is approximate with the reason "its fills do not share the space equally".
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): several fills on one frame side`. — `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/testing`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`

### 3.4: Drawing a model and checking it against Scriptoscope

**Files:**
- Create: `packages/kaleidoscope-converter/src/models/drawFrame.ts`
- Create: `packages/kaleidoscope-converter/src/check.ts`
- Test: `packages/kaleidoscope-converter/src/models/drawFrame.test.ts`
- Test: `packages/kaleidoscope-converter/src/check.test.ts`

**Depends on:** 3.3

**Interfaces:**
- Consumes: `FrameState`, `fillLengths` from 3.2 and 3.3; `FrameSamples.compose` from 3.1; `differingPixels` from 2.3.
- Produces: `export function drawFrameState(state: FrameState, contentWidth: number, contentHeight: number, titleWidth: number): Image`, the frame as the emitted CSS will draw it, the content area and the title text's rect left transparent. `export const CHECK_SIZES: readonly (readonly [number, number])[] = [[405, 300], [521, 375], [200, 120], [640, 333]]`. `export interface Check { status: "exact" | "approximate"; differingPixels: number; checkedSizes: string[]; reason?: string }`. `export function checkFrameState(state: FrameState, samples: FrameSamples): Check`, which composes at each of `CHECK_SIZES` with title width 60, masks the content area and `titleRect`, and sums `differingPixels`.

- [ ] **Step 1: Write the failing tests** — `drawFrame.test.ts`: `it("draws a synthetic frame it was fitted from, at the fitted size")` (0 differing pixels against `samples.a.image` outside the content and title rects) and `it("draws it at a size it was not fitted from")` (0 against `syntheticSamples(spec)` rebuilt at 405 by 300). `check.test.ts`: `it("finds the fixture's document window exact")`: `checkFrameState(fitFrameState(s), s)` for active and inactive `document-window` has `status: "exact"`, `differingPixels: 0` and `checkedSizes` of four entries; `it("counts the pixels of a model that is wrong")`: the same model with its bottom fill's image replaced by one of another color gives `status: "approximate"` and `differingPixels > 0`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `drawFrameState` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/drawFrame.test.ts src/check.test.ts`
- [ ] **Step 3: Implement `drawFrameState` to the rules the CSS follows** — These rules are the contract between this function and 3.6, and each is a line of that section's CSS. Lead runs are drawn at the side's start and trail runs at its end. A fill covers only its own stretch of the side and never runs under a pinned run, so a run's clear pixels stay clear. `solid` and `tile` start at that stretch's start, `tile-end` is placed so that its last tile is whole, and `stretch` is sampled as a browser scales a pixelated image, at pixel centers: `floor((x + 0.5) * period / length)`. Scriptoscope stretches by `floor(x * period / length)`; where the two differ the check counts the pixels and the side is approximate, which is the truth about what the page will show. Fill lengths come from `fillLengths`. The title group's left edge is `lead + floor((free + lean) / 2)` for the anchor `center`, where `free` is the bar's width less lead, trail and the group's width, and `lead` for the anchor `start`. The plate is stretched over the title's width between its caps. Widgets are not drawn pressed. The side fills (`left`, `right`) run from `insets.top` to the bottom inset; the bottom side spans the full width.
- [ ] **Step 4: Implement `checkFrameState`** — A model whose side has `approximate` set is reported as approximate with that reason whatever the pixel count.
- [ ] **Step 5: Run them and see them pass** — Expected: PASS, both files. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/drawFrame.test.ts src/check.test.ts`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): check a frame model against Scriptoscope`. — `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/check.ts packages/kaleidoscope-converter/src/check.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/drawFrame.test.ts src/check.test.ts`

### 3.5: A side that does not fit, and the built-in frame

**Files:**
- Modify: `packages/kaleidoscope-converter/src/models/frame.ts`
- Modify: `packages/kaleidoscope-converter/src/models/drawFrame.ts`
- Test: `packages/kaleidoscope-converter/src/models/frame.test.ts`

**Depends on:** 3.4

**Interfaces:**
- Consumes: `fitFrameState`, `Side.approximate`, `syntheticSamples`.
- Produces: `fitFrameState` never throws for a sliced frame: a side it cannot fit comes back as lead run, trail run and one `tile` fill cut from the middle of composition `a`, with `approximate` set. `export function fitWindow(source: SchemeSource, typeName: string, collapsedTypeName: string | null): WindowModel`, with `export interface WindowModel { typeName: string; builtIn: boolean; active: FrameState | null; inactive: FrameState | null; collapsed: { active: FrameState; inactive: FrameState | null } | null; checks: Check[] }`.

- [ ] **Step 1: Write the failing tests** — `it("keeps the ends of a side it cannot fit and tiles its middle")`: a synthetic bottom side `lead 10, grow tile 4, float 5, grow stretch 7, trail 10` whose fills break the equal-share rule gives a `Side` with `lead.length === 10`, `trail.length === 10`, one fill of mode `tile` whose period is the middle's length in `a`, and `approximate` set. `it("keeps the title bar's ends when its middle does not fit")`: the top side likewise, with `title.plate` cut from the composition made with `titleWidthPx: 0` and `title.capBefore === null`. `it("falls back when the cell list changes with the size")`: samples whose `sampleWindow` threw that error give the same shape on every side. `it("uses the active art for a state the scheme has no art for")`: `fitWindow` on a source whose `document-window` has no `chrome.inactive` gives `inactive: null`, an active model as before, and a check `{ status: "approximate", reason: "the scheme has no inactive art for this window" }`. `it("models a built-in frame as no frame")`: `fitWindow` on a manifest copy whose type has `model: "corner-sprite"` gives `builtIn: true`, `active: null` and one check `{ status: "approximate", reason: "Kaleidoscope's built-in frame" }`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL on the five new tests. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`
- [ ] **Step 3: Implement the fallback and `fitWindow`** — The fallback finds the pinned ends from pixels, not cells: the longest prefix and suffix of the side's strip that are equal in compositions `a` and `b` (aligned to the start and to the end). `fitWindow` fits and checks the active and inactive states, and the collapsed type's when `collapsedTypeName` names a type the scheme has.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/frame.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): approximate a frame side that does not fit`. — `git add packages/kaleidoscope-converter/src/models`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models`

### 3.6: The CSS of one window kind

**Files:**
- Create: `packages/kaleidoscope-converter/src/emit/frameCss.ts`
- Test: `packages/kaleidoscope-converter/src/emit/frameCss.test.ts`

**Depends on:** 3.5, 2.6

**Interfaces:**
- Consumes: `WindowModel` from 3.5; `Rules`, `ArtStore` and `scopeOf` from 2.6.
- Produces: `export interface WindowKind { selector: string; titleBar: boolean }`: the kind's selector, and whether the core shows a title bar for it (it shows none for a dialog or an alert that cannot be moved). `export function frameRules(model: WindowModel, scope: string, kind: WindowKind, art: ArtStore): Rules`: `scope` is `scopeOf(id)`, and every selector of the result starts with `${scope} ${kind.selector}`. A model with `builtIn: true` gives two empty texts: its window keeps Platinum's frame, which the theme of 7.1 colors.

- [ ] **Step 1: Write the failing tests** — On the fixture, with `scope = scopeOf("kaleidoscope-test")`. For `document-window` and the kind `{ selector: ".classicyWindow.classicyWindowDocument:not(.classicyWindowModal)", titleBar: true }`: `it("sets the window's padding to the frame's side and bottom insets and keeps content-box sizing")`: the rule for the window has `padding: 0 <right>px <bottom>px <left>px` with the model's insets, and no `box-sizing`. `it("publishes the title bar's height to the core")`: `--window-contents-chrome-height: <insets.top>px`. `it("turns the core's title rounding into a floor")`: `.classicyWindowTitle` has `left: -0.25px`, and the two flexible areas have `left: var(--classicy-title-snap, 0px)`. `it("sizes the title fills on whole pixels, with a fallback")`: the left fill has `width: 100%` followed by `width: round(down, 100%, 1px)` in the same rule, the right one `round(up, 100%, 1px)`. `it("places each control box and its pressed picture")`: one rule per widget with `[data-classicy-control="<role>"]`, `left` or `right` by `pinned`, and an `:active` rule under `.active`. `it("draws the inactive and the collapsed states")`: rules under `.inactive`, `.collapsed` and `.collapsed.inactive`; collapsed, `height` and `--window-collapsed-height` are the collapsed model's top inset plus its bottom inset, and `padding-bottom` is 0. `it("keeps a window that cannot be resized wider than its fixed runs")`: `min-width` is the larger of the top and the bottom side's lead plus trail (plus the title's caps on the top side), less the two side insets, and never below 0. The core writes its own smallest size on a resizable window as an inline style, which wins over this rule; no theme value sets it. `it("clears what Platinum paints on the same parts")`: the reset text holds, under the kind, `border: 0; box-shadow: none` on the window; `inset: auto; width: auto; height: auto` on its `::before` and `::after`; `box-shadow: none; flex-shrink: 1` on `.classicyWindowControlBox`; `border: 0; background: none; box-sizing: content-box` on the close, zoom and collapse boxes; `background: none` on the title's two flexible areas; `will-change: auto` on the title text; `box-shadow: none` on the contents. `it("holds no !important and no selector outside its window")`. For `dialog` and the kind `{ selector: ".classicyWindow.classicyWindowModal.classicyWindowModalFixed:not(.classicyWindowRed)", titleBar: false }`: `it("draws a top side with no title on the window itself")`: the padding has the top inset as its first value, there is no rule for `.classicyWindowTitleBar`, and the window's `::after` has `top: 0`. `it("keeps a shown title bar over a top side with no plate")`: the same model with `titleBar: true` has `padding-top: 0`, a `.classicyWindowTitleBar` rule whose `height` is the top inset and whose `background` is `none`, and the control boxes placed.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `frameRules` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts`
- [ ] **Step 3: Implement `frameRules`** — Layout, as the spike proved it for the document window. The fixed runs of the top side are backgrounds of `.classicyWindowTitleBar`, which gets `padding: 0 <trail>px 0 <lead>px` and side margins of minus the frame's side insets. The fills before and after the title are the `::before` of `.classicyWindowTitleLeft` and `.classicyWindowTitleRight` (and the background of `.classicyWindowTitleCenter`, which the core renders when the title is empty). The caps and the plate are backgrounds of `.classicyWindowTitleText`, whose side padding is the caps' lengths; the title's `<p>` gets `margin-top`, `height` and `line-height` from `titleRect`. The bottom side is the window's `::before` (`left: 0; right: 0; bottom: 0; height: <bottom inset>`); the left and right sides are layers of the window's `::after` (`top: <top inset>; bottom: <bottom inset>`). Both pseudo-elements are `content: ""; position: absolute; z-index: -1; box-sizing: border-box; pointer-events: none` in every state: a modal window has none from Platinum, and Platinum removes a document window's while it is inactive, dragged or resized. Each takes a `padding` of its runs' lengths; a run is a `no-repeat` layer on the `border-box` and a fill is a layer on the `content-box` (`background-origin` and `background-clip` per layer), so no fill shows through a run. Where the left and the right side have runs of different lengths, the shorter run is lengthened with its own fill to the longer one's length, and the fill's start is moved back by the same amount so its tiles keep their place. A top side with `title: null` is drawn as further layers of `::after`, which then starts at `top: 0`. Under `titleBar: false` the window's `padding-top` is the top inset and no title bar rule is written; under `titleBar: true` the title bar lies over that side, clear, at the top inset's height, with the control boxes placed as for any kind. A `tile` fill is `repeat-x` or `repeat-y` from the start, `tile-end` from the end, `stretch` and `solid` are `no-repeat` at `100%` of the fill's stretch. With several fills on a side, fill `i` is a layer of size `round(down, calc((100% - <fixed total>px + <i>px) / <count>), 1px)` placed after the fills and fixed pieces before it; a `tile` fill among them is drawn stretched and the side is marked approximate, because one box cannot clip a tiled layer. Collapsed, the same rules come from the collapsed type's model: the bottom side stays on `::before` and the side layers are dropped. Every rule that draws art has `image-rendering: pixelated`. The title text keeps `font-family: var(--ui-font-chrome, var(--ui-font))` and takes its color from the type's `titleSamples[state].text.displayRgb` when present.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): the CSS of a converted window frame`. — `git add packages/kaleidoscope-converter/src/emit/frameCss.ts packages/kaleidoscope-converter/src/emit/frameCss.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts`

## Phase 4: A converted package, windows only

### 4.1: The part table and the report

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts.ts`
- Create: `packages/kaleidoscope-converter/src/report.ts`
- Create: `packages/kaleidoscope-converter/src/testing/sources.ts`
- Test: `packages/kaleidoscope-converter/src/parts.test.ts`
- Test: `packages/kaleidoscope-converter/src/report.test.ts`

**Depends on:** 3.6

**Interfaces:**
- Consumes: `SchemeSource` from 2.4; `Check` from 3.4; `WindowKind` from 3.6; `Rules` from 2.6; `Image` from 2.3.
- Produces: In `src/report.ts`: `export const REPORT_GENERATOR = "@classicy/kaleidoscope-converter"`. `export type PartStatus = "exact" | "approximate" | "unchecked" | "not-converted" | "unused"`. `export interface PartReport { part: string; status: PartStatus; reason?: string; differingPixels?: number; checkedSizes?: string[] }`. `export interface Report { generator: typeof REPORT_GENERATOR; versions: { tool: string; scriptoscope: string }; scheme: { name: string; file: string; sha256: string }; package: { id: string; name: string }; parts: PartReport[]; icons: { declared: { id: number; paths: string[]; systemArt: string | null }[]; own: { id: number; key: string }[]; controlArt: number[] } }`. `export function partReport(part: string, checks: Check[]): PartReport` (approximate if any check is, with the first reason, the summed pixel count and the sizes; exact otherwise). `export function approximateParts(report: Report): PartReport[]`. `export function summarize(report: Report): string`. `export function isConverterReport(value: unknown): value is Report`. In `src/parts.ts`: `export interface WindowRow { part: string; windowType: string; collapsedType: string | null; kind: WindowKind | null; growBox: readonly [inactive: number, active: number] | null }`; `export const WINDOW_ROWS: readonly WindowRow[]`, the nine window rows of the part table in Architecture, in its order. `export interface ElementRow { part: string; forms: Readonly<Record<string, number>>; unused: Readonly<Record<string, number>> }` (a form's name to Kaleidoscope's resource id). `export interface Form { image: Image; element: ChromeElement }`. `export function formsOf(source: SchemeSource, row: ElementRow): Record<string, Form | null>`. `export function unusedReports(source: SchemeSource, row: ElementRow): PartReport[]` (one `unused` entry named `<part>#<form>` for each unused form the scheme has). `export interface PartModel { part: string; states: readonly string[]; draw(state: string, width: number, height: number): Image | null }`. `export interface Converted { rules: Rules; reports: PartReport[]; models: PartModel[]; measurements: Record<string, Record<string, number>> }`. `export type ConvertPart = (source: SchemeSource, scope: string, art: ArtStore) => Converted | Promise<Converted>` (Scriptoscope's control compositors return promises). In `src/testing/sources.ts`: `export function withoutElements(source: SchemeSource, ids: number[]): SchemeSource` and `export function withWindowType(source: SchemeSource, typeName: string, change: ((type: WindowType) => WindowType) | null): SchemeSource` (`null` removes the type); both return a copy and leave the source alone. `export async function guarded(parts: readonly string[], convert: () => Converted | Promise<Converted>): Promise<Converted>`: the converter's result, or, when it throws or rejects, no rules, no models, no measurements and one report for each of `parts`, `not-converted` with the reason `could not be converted: <the error's message>`. In `icons`, `declared` lists each icon placed on a declaration of the icon tree or registered as system art, `own` each icon registered under the package's own key, and `controlArt` the ids of control art kept in icon resources, which is not registered; each list is sorted by id, and together they hold every icon id of the scheme once. `export const UNDRAWN_SYSTEM_ART: readonly string[]`, which is `["sharedBadge", "mountedBadge", "lockedBadge", "scriptBadge"]`: system art a package registers that the core does not draw yet.

- [ ] **Step 1: Write the failing tests** — `parts.test.ts`: `it("lists the nine window rows in the table's order")`: the `part` values are `window.document`, `window.movable-modal`, `window.dialog`, `window.alert`, `window.movable-alert`, `window.utility-titled`, `window.utility-untitled`, `window.utility-side`, `window.popup`; the last two have `kind: null`; `window.dialog` and `window.alert` have `kind.titleBar === false` and every other kind has `true`. `it("names every part once")`. `it("finds a row's forms by resource id")`: `formsOf(source, { part: "t", forms: { normal: -10239, gone: -1 }, unused: {} })` on the fixture has a 20 by 20 `normal.image` and `gone: null`. `it("reports an unused form only when the scheme has it")`: `unusedReports(source, { part: "t", forms: {}, unused: { strip: -8283, none: -1 } })` is `[{ part: "t#strip", status: "unused" }]`. `report.test.ts`: `it("makes a part approximate when one check is")`: `partReport("x", [exactCheck, { status: "approximate", differingPixels: 7, checkedSizes: ["405x300"], reason: "r" }])` is `{ part: "x", status: "approximate", reason: "r", differingPixels: 7, checkedSizes: [...] }`. `it("summarizes by status")`: the text names the scheme, the id and the count of each status, and lists each approximate, unchecked and not-converted part with its reason on a line of its own. `it("knows its own reports")`: `isConverterReport` is true for a report and false for `{}`, `null`, a string and an object whose `generator` is another name. The source helpers: `withoutElements(source, [-10239]).element(-10239)` is `null` while `source.element(-10239)` is not. `it("turns a converter that throws into reports")`: `guarded(["x", "y"], () => { throw new Error("boom") })` resolves to two reports, `x` and `y`, each `not-converted` with the reason `could not be converted: boom`, with empty rules, no models and no measurements; a converter that rejects gives the same; a converter that returns is passed through unchanged.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, the modules do not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/report.test.ts`
- [ ] **Step 3: Implement the three modules** — The selectors, window types and grow box ids of `WINDOW_ROWS` are copied from the table in Architecture. `summarize` returns plain text with no color codes. `guarded` lives in `src/parts.ts`. It is what keeps one part's failure from ending a conversion: 4.3 runs every converter through it. `UNDRAWN_SYSTEM_ART` lives in `src/report.ts`: the README of 4.2 and the icon table of 7.2 read it. When the core draws one of those badges, its key leaves the list.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/report.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): the part table and the report`. — `git add packages/kaleidoscope-converter/src/parts.ts packages/kaleidoscope-converter/src/parts.test.ts packages/kaleidoscope-converter/src/report.ts packages/kaleidoscope-converter/src/report.test.ts packages/kaleidoscope-converter/src/testing/sources.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts.test.ts src/report.test.ts`

### 4.2: The files of a converted package

**Files:**
- Create: `packages/kaleidoscope-converter/src/emit/packageFiles.ts`
- Test: `packages/kaleidoscope-converter/src/emit/packageFiles.test.ts`

**Depends on:** 4.1

**Interfaces:**
- Consumes: `Report` from 4.1; `ArtStore` from 2.6; `Image` and `dataUri` from 2.3; `TOOL_VERSION` from 2.1.
- Produces: `export interface ThemeOverrides { windowColors: Partial<Record<"frame" | "border" | "borderOutset" | "borderInset", number>>; measurements: Record<string, Record<string, number>>; wallpaper: Image | null }` (colors are 24-bit integers, as a theme holds them). `export const EMPTY_THEME: ThemeOverrides`. `export interface IconEntry { path: string; image: Image; small: Image | null }` (`path` is a path in the icon tree, such as `system.folders.directory`). `export interface PackageInput { id: string; name: string; slug: string; sheet: string; art: ArtStore; theme: ThemeOverrides; icons: IconEntry[]; systemArt: Record<string, Image>; report: Report }`. `export function packageFiles(input: PackageInput): Map<string, string | Uint8Array>`, with the keys `package.json`, `index.js`, `index.d.ts`, `styles.js`, `report.json`, `README.md`, then `art/<name>.png` sorted by name. `export function escapeMarkdown(text: string): string`.

- [ ] **Step 1: Write the failing tests** — With a small input written in the test (id `kaleidoscope-test`, slug `test`, a two-rule sheet, one piece of art). `it("writes the files of a converted package in a fixed order")`. `it("names the package for its slug and keeps it private")`: `package.json` parses to `name` `classicy-appearance-test`, `version` `1.0.0`, `private: true`, `type` `module`, `sideEffects: true`, `exports` `{ ".": { "types": "./index.d.ts", "import": "./index.js" } }`, and `peerDependencies` on `@classicy/classicy` and `@classicy/appearance-platinum`, both `~<major>.<minor>.0` of `TOOL_VERSION`. `it("exports the id with its literal type")`: `index.d.ts` is `export declare const appearancePackageId: "kaleidoscope-test";` and a line break. `it("writes the sheet as a default export")`: `styles.js` is `export default ` followed by the sheet through `JSON.stringify`, a semicolon and a line break. `it("lets no name become code or markup")`: with the name `</script>"; alert(1) //`, a line break, a backtick and `${x}`: `index.js` holds the name only as `JSON.stringify(name)` gives it, both modules pass `node --check` (written to a temporary directory with the `package.json`), and in `README.md` the name has no `<`, no backtick and no line break. `it("registers what a converted package registers")`: `index.js` imports `@classicy/appearance-platinum` before anything else, then names from `@classicy/classicy` and the sheet; it holds `resizeOffset: "grab"`, `registerClassicyAppearancePackage(` once, and `registerClassicyWallpapers(` only when the theme has a wallpaper. `it("gives the same bytes for the same input")`. `it("says whose the art is")`: the README names the scheme, the file and its SHA-256, shows the import line, lists the report's parts by status with each reason, lists where each icon went (each declared path, each system art key, with the words `registered, not drawn` after a key of `UNDRAWN_SYSTEM_ART`, and each of the package's own keys with the id it came from), says that the art belongs to the scheme's author and that the package is not to be published, and says to convert again after an upgrade of Classicy to a new minor version.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `packageFiles` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/packageFiles.test.ts`
- [ ] **Step 3: Implement `packageFiles`** — Every string from the scheme (the name, the file's name) reaches a module only through `JSON.stringify` and the README only through `escapeMarkdown`. `index.js`, in this order: the import of Platinum; `const base = getClassicyAppearancePackage("platinum")`, with a thrown `Error` that names both packages when it is missing; `registerClassicyWallpapers(id, [{ name: "Desktop Pattern", file: "desktop-pattern.png", src }])` when there is a wallpaper; `registerClassicyAssets("icons", id, tree)` when there are icons, the tree built from the entries' paths with a leaf of `{ src, small }` where an entry has a small image and the bare `src` where it has none; `registerClassicySystemArt(id, art)` when there is system art; the theme, which is `base.defaults` with the id `<id>-default`, the name, `package: id`, `color.window` overlaid with `windowColors`, each family of `measurements` overlaid on Platinum's, and, with a wallpaper, `desktop` overlaid with `{ backgroundImage: "desktop-pattern.png", backgroundRepeat: "repeat", backgroundPosition: "top left", backgroundSize: "auto" }`; and `registerClassicyAppearancePackage({ ...base, id, name, css, defaults: theme, presets: [theme], layout: { ...base.layout, window: { ...base.layout.window, resizeOffset: "grab" } } })`. Art is inlined as `data:` URIs. JSON is written with two spaces and a final line break, and no file holds a date. The README says that a host reads one of the package's own icons by its key with `useClassicyAsset`, as any registered icon.
- [ ] **Step 4: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/packageFiles.test.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): the files of a converted package`. — `git add packages/kaleidoscope-converter/src/emit/packageFiles.ts packages/kaleidoscope-converter/src/emit/packageFiles.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/packageFiles.test.ts`

### 4.3: The conversion function

**Files:**
- Create: `packages/kaleidoscope-converter/src/convert.ts`
- Create: `packages/kaleidoscope-converter/src/naming.ts`
- Create: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Create: `packages/kaleidoscope-converter/src/parts/index.ts`
- Create: `packages/kaleidoscope-converter/src/index.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`
- Test: `packages/kaleidoscope-converter/src/naming.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.guard.test.ts`

**Depends on:** 4.2, 2.4

**Interfaces:**
- Consumes: `readScheme`, `SchemeSource`, `SchemeReadError` from 2.4; `fitWindow` from 3.5; `frameRules` from 3.6; `drawFrameState` from 3.4; `scopeOf`, `mergeRules`, `assembleSheet`, `ArtStore` from 2.6; `loadInheritedCss` from 2.5; `packageFiles`, `EMPTY_THEME` from 4.2; `WINDOW_ROWS`, `guarded`, `Converted`, `ConvertPart`, `PartModel` and the report types from 4.1.
- Produces: In `src/naming.ts`: `export const RESERVED_IDS = ["platinum", "system7", "windows98", "kaleidoscope-placeholder"] as const`; `export function slugOf(name: string, sha256: string): string`; `export function validateId(id: string): void`. In `src/parts/windows.ts`: `export const convertWindows: ConvertPart`. In `src/parts/index.ts`: `export const PARTS: readonly { rows: readonly ElementRow[]; convert: ConvertPart }[]`, which starts as the windows alone; each section of phase 6 adds one entry. In `src/convert.ts`: `export interface ConvertOptions { id?: string; name?: string; entry?: string; strict?: boolean; fileName?: string }`; `export interface Conversion { id: string; name: string; slug: string; files: Map<string, string | Uint8Array>; report: Report; rules: Rules; models: PartModel[] }`; `export class ConversionError extends Error { code: "invalid-id" | "reserved-id" | "strict"; report?: Report }`; `export async function convertSource(source: SchemeSource, options?: ConvertOptions): Promise<Conversion>`; `export async function convertKaleidoscopeScheme(bytes: Uint8Array, options?: ConvertOptions): Promise<Conversion>`, which reads, converts and disposes of the source. `src/index.ts` exports the two functions, `ConvertOptions`, `Conversion`, `ConversionError`, `SchemeReadError`, the report types and `TOOL_VERSION`, and nothing else.

- [ ] **Step 1: Write the failing tests** — `naming.test.ts`: `it("makes a slug of ASCII letters and digits")`: with a SHA-256 that starts `1a2b3c4d`: `slugOf("Crayon OS!", sha)` is `crayon-os`, `slugOf("1138", sha)` is `1138`, `slugOf("  Thème Ünïcode  ", sha)` is `theme-unicode`. `it("falls back to the file's hash for a name with no ASCII letter or digit")`: `slugOf("日本語", sha)`, `slugOf("***", sha)` and `slugOf("", sha)` are each `1a2b3c4d`. `it("refuses an id a package cannot have")`: `validateId("Bad Id")`, `validateId("-a")` and `validateId("")` throw a `ConversionError` with the code `invalid-id`; each of `RESERVED_IDS` throws `reserved-id`; `validateId("1138")` and `validateId("kaleidoscope-crayon-os")` return. `convert.test.ts`, on the fixture: `it("converts the document window exactly")`: `convertKaleidoscopeScheme(bytes, { fileName: "scheme.rsrc", name: "Scriptoscope Reference" })` has the id `kaleidoscope-scriptoscope-reference`, the slug `scriptoscope-reference`, and a report whose `window.document` part is `exact` with `differingPixels: 0`; `report.scheme` holds the file's name and the SHA-256 of 2.2; `report.versions` holds `TOOL_VERSION` and `SCRIPTOSCOPE_VERSION`. `it("takes the name from the file when none is given")`: without `name` the name is `scheme` and the id `kaleidoscope-scheme`. `it("reports every window row")`: the report has one entry for each of the nine parts; `window.utility-untitled` is `not-converted` with the reason `the scheme has no art for it`; `window.utility-side` and `window.popup` are `not-converted` with the reason `Classicy has no such window`. `it("writes a sheet with three sub-layers under the quoted scope")`: `styles.js` evaluates to a sheet with `@layer classicy.package {` once, `@layer inherited`, `@layer reset` and `@layer scheme` in that order, `[data-classicy-appearance="kaleidoscope-scriptoscope-reference"]`, no `kaleidoscope-placeholder`, no `!important` and no character outside ASCII. `it("gives the same files twice")`: two conversions have the same keys and the same bytes under each. `it("refuses an id before any work")`: `{ id: "platinum" }` rejects with `reserved-id`. `it("refuses a strict conversion with an approximate part")`: `convertSource(withWindowType(source, "document-window", type => ({ ...type, model: "corner-sprite" })), { strict: true })` rejects with a `ConversionError` whose code is `strict` and whose `report` has `window.document` as `approximate` with the reason `Kaleidoscope's built-in frame`; without `strict` it resolves. `it("keeps one model for each converted window")`: `models` has a `window.document` entry whose `draw("active", 405, 300)` is an image. `convert.guard.test.ts`, with `./parts/index.ts` mocked by `vi.mock` to one entry whose one row is `x` and whose converter throws `boom`: `it("goes on when a part cannot be converted")`: `convertSource(source)` resolves, and its report has `x` as `not-converted` with the reason `could not be converted: boom`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, the modules do not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts`
- [ ] **Step 3: Implement the naming rules** — `slugOf`: `name.normalize("NFKD")`, combining marks (`\p{M}`) removed, lowercased, every run of characters outside `a-z0-9` turned into one hyphen, hyphens trimmed from both ends; an empty result is the first eight characters of the SHA-256. `validateId` tests the core's own rule, `/^[a-z0-9]+(-[a-z0-9]+)*$/`.
- [ ] **Step 4: Implement `convertWindows` and the conversion** — `convertWindows` walks `WINDOW_ROWS`, each row inside `guarded([row.part], ...)`: a row with `kind: null` is `not-converted` (`Classicy has no such window`) when the scheme has the type and is left out of the rules either way; a row whose type the scheme lacks is `not-converted` (`the scheme has no art for it`); every other row goes through `fitWindow(source, row.windowType, row.collapsedType)` and `frameRules(model, scope, row.kind, art)`, its report comes from `partReport(row.part, model.checks)`, and its model draws through `drawFrameState` with a title width of 60 (the states are `active`, `inactive`, `collapsed`). `convertSource`: the display name is `options.name ?? source.name`; the slug is `slugOf` of it; the id is `options.id ?? "kaleidoscope-" + slug`, validated first; then every entry of `PARTS` in order, each run through `guarded` with its rows' part names and awaited, `mergeRules`, `assembleSheet(loadInheritedCss(), id, rules)`, the report with its parts in `PARTS` order, the strict rule (any `approximate` part throws, with the report), and `packageFiles` with `EMPTY_THEME`, no icons and no system art until phase 7. The windows' entry of `PARTS` has no element rows: `{ rows: [], convert: convertWindows }`.
- [ ] **Step 5: Run them and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): convert a scheme's windows into a package`. — `git add packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/src/convert.guard.test.ts packages/kaleidoscope-converter/src/naming.ts packages/kaleidoscope-converter/src/naming.test.ts packages/kaleidoscope-converter/src/parts packages/kaleidoscope-converter/src/index.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/naming.test.ts src/convert.test.ts src/convert.guard.test.ts`

### 4.4: The command and the write stage

**Files:**
- Create: `packages/kaleidoscope-converter/src/cli.ts`
- Create: `packages/kaleidoscope-converter/src/write.ts`
- Create: `packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js`
- Create: `packages/kaleidoscope-converter/scripts/convert.ts`
- Test: `packages/kaleidoscope-converter/src/cli.test.ts`
- Test: `packages/kaleidoscope-converter/src/write.test.ts`

**Depends on:** 4.3

**Interfaces:**
- Consumes: `convertKaleidoscopeScheme`, `ConversionError`, `Conversion` from 4.3; `SchemeReadError` from 2.4; `summarize`, `approximateParts`, `isConverterReport` from 4.1.
- Produces: In `src/write.ts`: `export class WriteError extends Error { code: "exists" | "not-a-converted-package" | "failed" }`; `export async function writePackage(files: Map<string, string | Uint8Array>, target: string, options: { force: boolean }): Promise<void>`. In `src/cli.ts`: `export interface CliIo { cwd: string; stdout(text: string): void; stderr(text: string): void; convert?: typeof convertKaleidoscopeScheme }` (`convert` is for the tests, which pass their own); `export async function main(argv: string[], io: CliIo): Promise<number>`, the exit code: 0 for a written package or a printed report, 1 for input the tool refuses, 2 for `--strict` with an approximate part. `bin/classicy-kaleidoscope-converter.js` calls `main` from `../dist/cli.js`; `scripts/convert.ts` calls it from `../src/cli.ts`, for the tests and checks that run from source.

- [ ] **Step 1: Write the failing write-stage tests** — In a fresh temporary directory per test. `it("writes every file, with its directories")`. `it("refuses a target that exists")`: an existing empty directory and an existing file each reject with `exists`, and are untouched. `it("replaces a converted package under force")`: a target that holds a `report.json` for which `isConverterReport` is true is replaced, and a file of the old package that the new one lacks is gone. `it("refuses under force a directory that is not a converted package")`: a target with a `notes.txt` and no `report.json`, and one whose `report.json` is `{}`, each reject with `not-a-converted-package`, and `notes.txt` is still there with its text. `it("leaves the target as it was when a write fails")`: a file key of `../escape.txt` rejects with `failed`; the old package is whole, no temporary directory is left beside it, and nothing was written outside the target's parent.
- [ ] **Step 2: Write the failing command tests** — Through `main`, with `io` that collects both streams and a temporary `cwd` holding a copy of the fixture as `Reference.rsrc`. `it("converts into ./classicy-appearance-<slug> by default")`: `["Reference.rsrc"]` returns 0, and `classicy-appearance-reference/index.js` holds `kaleidoscope-reference`. `it("takes --out, --id and --name")`. `it("prints the report and writes nothing under --report")`: stdout parses as the report and `cwd` holds only the scheme. `it("exits with 1 and writes nothing for ...")`, an `it.each`: a file that does not exist; a file of 4096 bytes of the value 7 (stderr says it is not a Kaleidoscope scheme); no file argument; an option it does not know; `--id "Bad Id"`; `--id platinum`; an `--out` that exists without `--force`; `--force` on a directory that is not a converted package. `it("lists the schemes of an archive that holds several")`: with `io.convert` set to a function that rejects with `several-schemes` and two names, stderr names both and `--entry`, and the code is 1. `it("exits with 2 and writes nothing for --strict with an approximate part")`: with `io.convert` set to a function that rejects with the `strict` error and a report, stdout holds the summary. `it("prints usage for --help and the version for --version")`, each with code 0.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, the modules do not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/write.test.ts src/cli.test.ts`
- [ ] **Step 4: Implement `writePackage`** — The target must not exist, or, under `force`, must be a directory whose `report.json` passes `isConverterReport`. The files go into a new directory made with `mkdtemp` beside the target (`.<name>-` and six characters); a key that is absolute or has a `..` segment is refused. Then the old directory, if any, is renamed aside, the new one renamed to the target, and the old one removed; on any failure the temporary directory is removed and a directory renamed aside is put back.
- [ ] **Step 5: Implement `main` and the two entry files** — Parse with `parseArgs` from `node:util` (`allowPositionals`, `strict`): the strings `out`, `id`, `name`, `entry`; the booleans `strict`, `force`, `report`, `help`, `version`. One positional, the file. `fileName` is the file's base name; the default target is `classicy-appearance-<slug>` under `io.cwd`. On success print `summarize(report)`, the path written and the import line. Each error prints one sentence to stderr and never a stack; a `SchemeReadError` prints its entries one to a line. Both entry files are three lines: the import, the call with `process.argv.slice(2)`, `process.cwd()` and the two streams, and `process.exitCode`.
- [ ] **Step 6: Run them and see them pass** — Expected: PASS, both files. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/write.test.ts src/cli.test.ts`
- [ ] **Step 7: Run the command from source on the fixture** — Expected: the summary, with `window.document` exact, and a directory of eight or more files under `.work/try`. — `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/convert.ts test/fixtures/scriptoscope-reference/scheme.rsrc --name "Scriptoscope Reference" --out .work/try --force`
- [ ] **Step 8: Commit** — Message: `feat(kaleidoscope): the classicy-kaleidoscope-converter command`. — `git add packages/kaleidoscope-converter/src/cli.ts packages/kaleidoscope-converter/src/cli.test.ts packages/kaleidoscope-converter/src/write.ts packages/kaleidoscope-converter/src/write.test.ts packages/kaleidoscope-converter/bin packages/kaleidoscope-converter/scripts/convert.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/write.test.ts src/cli.test.ts`

### 4.5: A converted package registers

**Files:**
- Create: `packages/kaleidoscope-converter/test/registration/globalSetup.ts`
- Create: `packages/kaleidoscope-converter/test/registration/registers.test.ts`
- Modify: `packages/kaleidoscope-converter/vitest.registration.config.ts`

**Depends on:** 4.4

**Interfaces:**
- Consumes: `scripts/convert.ts` from 4.4; `setup` of `test/globalSetup.ts` from 2.5; the registration project of 2.1.
- Produces: A converted Reference package under `.work/registration/`, written before the registration project's tests run, and the jsdom test that imports it. Phase 7 adds its theme, wallpaper and icon assertions to the same file.

- [ ] **Step 1: Write the setup** — `test/registration/globalSetup.ts` exports `setup()`: it calls the `setup` of `test/globalSetup.ts`, then runs `scripts/convert.ts` on the fixture with `process.execPath` and `execFileSync` (`--name "Scriptoscope Reference" --id kaleidoscope-reference --out .work/registration --force`), and throws with the command's stderr when the exit code is not 0. Add it to `globalSetup` in `vitest.registration.config.ts`.
- [ ] **Step 2: Write the failing test** — `registers.test.ts` imports `../../.work/registration/index.js` once, in a `beforeAll`. `it("registers under its id")`: `appearancePackageId` is `kaleidoscope-reference` and `getClassicyAppearancePackage("kaleidoscope-reference")` has the name `Scriptoscope Reference`. `it("registers Platinum too")`. `it("passes the package schema")`: `ClassicyAppearancePackageSchema.safeParse` of the registered package succeeds (the schema is imported through the `@/` alias, as Platinum's own tests import the core's internals). `it("keeps Platinum's layout and adds the resize key")`: `layout.window.resizeOffset` is `grab`, and every other layout key equals Platinum's. `it("has one theme, its own")`: `defaults.package` is the id, `presets` has one entry, and the theme passes `ClassicyPackageThemeSchema`. `it("carries its sheet")`: `css` starts with `@layer classicy.package {` and holds the quoted scope.
- [ ] **Step 3: Run it** — Expected: PASS, six tests. If the import fails on a path alias, the alias is missing from `vitest.registration.config.ts`: fix it there, not in the written package. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration/registers.test.ts`
- [ ] **Step 4: Run both projects from the root** — Expected: the two projects `kaleidoscope-converter` and `kaleidoscope-converter-registration` both green. — `pnpm exec vitest run --project kaleidoscope-converter --project kaleidoscope-converter-registration`
- [ ] **Step 5: Commit** — Message: `test(kaleidoscope): a converted package registers under jsdom`. — `git add packages/kaleidoscope-converter/test/registration packages/kaleidoscope-converter/vitest.registration.config.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration`

## Phase 5: The browser check and every window kind

### 5.1: The pixel check in a browser

**Files:**
- Create: `packages/kaleidoscope-converter/scripts/host/index.html`
- Create: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Create: `packages/kaleidoscope-converter/scripts/host/vite.config.ts`
- Create: `packages/kaleidoscope-converter/scripts/lib/hostPage.ts`
- Create: `packages/kaleidoscope-converter/scripts/checkPixels.ts`
- Create: `packages/kaleidoscope-converter/scripts/findLeaks.ts`
- Create: `packages/kaleidoscope-converter/src/models/fills.ts`
- Modify: `packages/kaleidoscope-converter/src/models/drawFrame.ts`
- Test: `packages/kaleidoscope-converter/src/models/fills.test.ts`

**Depends on:** 4.5

**Interfaces:**
- Consumes: `convertSource`, `Conversion.models` and `Conversion.rules` from 4.3; `sampleWindow` and `FrameSamples.compose` from 3.1; `assembleSheet`, `ArtStore` from 2.6; `differingPixels`, `encodePng` from 2.3; `PARITY_CHROMIUM_ARGS`, `loadPlaywright`, `launchParityBrowser` and `shootUntilStable` from `bin/parity/parityBrowser.ts`; a core and a Platinum that are built (`pnpm build:source`).
- Produces: In `src/models/fills.ts`: `export function drawFill(fill: Fill, length: number, thickness: number, axis: "x" | "y"): Image` and `export function fillLayer(fill: Fill, url: string, axis: "x" | "y"): string` (one `background` layer), the one pair every model draws and writes its fills with; `drawFrameState` and `frameRules` call them. `check:pixels`, run as `node scripts/checkPixels.ts [--scheme <file>] [--part <name>] [--browser chromium|firefox] [--keep]`: it exits with 0 when no part reported as `exact` shows a different pixel and every gesture holds, and with 1 otherwise. `node scripts/findLeaks.ts [--part <name>]` prints, for each element of each converted part, the paint properties Platinum still sets there. The host page takes `?show=window&part=<part>&state=<active|inactive|collapsed>&w=<content width>&h=<content height>&title=<text>`, `?show=controls` and `?show=fills`, and with `&inherited=off` loads the package's second form, whose `inherited` layer is empty.

- [ ] **Step 1: Move the fills into one module, test first** — `fills.test.ts`: `it.each` over `solid`, `tile`, `tile-end` and `stretch`, at the lengths 7, 40 and 41 with a period of 4: `drawFill` gives the pixels 3.4 describes for that mode (for `stretch`, `floor((x + 0.5) * 4 / length)`), and `fillLayer` gives `repeat-x` from the start for `tile`, from the end for `tile-end`, and `no-repeat` at `100%` of the stretch for `solid` and `stretch`. Then move the code out of `drawFrame.ts` and `frameCss.ts` and run the three files; the frame tests must pass unchanged. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models src/emit/frameCss.test.ts`
- [ ] **Step 2: Write the host** — A Vite and React app under `scripts/host/`, built with `base: "./"` into `.work/pixels/host`. `main.tsx` imports the converted package through the alias `converted-package`, which the config points at `.work/pixels/package/index.js`, and its second form through `converted-package-bare`. It renders `<Classicy startupScreen={false} defaultMuted defaultState={{ System: { Manager: { Appearance: { packageId } } } }}>` with one app, opened by a dispatched `ClassicyAppOpen`. Under `show=window` the app has one window of the asked kind, size, state and title: a document window and a second one in front of it for `inactive`; `modal`, `movable={false}` and `type="error"` for the modal kinds; a `ClassicyAlert` for the movable alert; a utility window with the `utilityTitle` prop and a title, and one without the prop (the class `.classicyWindowUtilityTitled` comes from that prop on a utility window with a title, not from a layout key); `collapsed` set through the window's own collapse box. Under `show=controls` one document window holds every control the part table names, in every state the table lists, each in an element with `data-check="<part>|<state>"` and a fixed size. Under `show=fills` the page draws, with `fillLayer`, each fill mode at the lengths of the unit test, each in an element with `data-check="fill|<mode>|<length>"`. React, Vite and its React plugin resolve from the workspace root, as the package's scripts resolve `sass`.
- [ ] **Step 3: Write the page helper** — `scripts/lib/hostPage.ts`: `export async function openHost(conversion: Conversion, options: { browser: "chromium" | "firefox" }): Promise<{ page(query: string): Promise<Page>; close(): Promise<void> }>`. It writes `conversion.files` to `.work/pixels/package`, and the second form (the same files with a sheet assembled from an inherited text of one empty rule, under the id `<id>-bare`) to `.work/pixels/package-bare`; builds the host with Vite's `build`; serves it with Vite's `preview` on a free port of `127.0.0.1`; launches one browser through `launchParityBrowser` at a device pixel ratio of 1; and in `close` stops the browser and the server, in a `finally`.
- [ ] **Step 4: Write `checkPixels.ts`** — In order. Fills: each `data-check="fill|..."` element is shot and compared with `drawFill`; a difference fails the run and names the mode and the length, because every model's claim rests on it. Windows: for each window model and each of its states, at each of `CHECK_SIZES`, open the window page, wait with `shootUntilStable`, shoot the window's outer box, read the title text's width from the page, and compare with `samples.compose(w, h, { titleWidthPx })`, leaving out the content area, `titleRect` and every pixel the composition leaves clear. Controls: each `data-check` element is shot and compared with its model's `draw(state, width, height)`. Gestures, on the document window at 405 by 300: a drag by the title of (37, 23) moves the window by (37, 23); pressing the grow box at its center and moving by (45, 31) grows the content by exactly (45, 31), with no jump; the zoom box grows the window and restores it; the collapse box leaves a window as tall as the collapsed frame; the close box removes it. Print one line per part and state: the part's reported status, the pixels compared and the pixels different. Under `--keep`, or for any difference, write `<part>-<state>-<size>.classicy.png`, `.reference.png` and `.diff.png` under `.work/pixels/out`.
- [ ] **Step 5: Write `findLeaks.ts`** — It opens the same page twice, with and without `&inherited=off`, and for every element under each converted part's root, and its `::before` and `::after`, lists the computed properties that differ, among: the border widths, styles, colors and radii; `box-shadow`; `outline`; the `background` longhands; `filter`, `opacity`, `clip-path`, `transform`; `box-sizing`, `flex-shrink`; and, on pseudo-elements, `content`, the insets, `width` and `height`. A property on that list is what Platinum still paints on a part the scheme draws: it belongs in that part's reset, unless the part's own rules set it.
- [ ] **Step 6: Build the core, then run the check on the document window** — Expected: the fills all equal; `window.document` active, inactive and collapsed at four sizes with 0 pixels different; the five gestures hold. When the workspace's Playwright has no browser installed, set `PARITY_PLAYWRIGHT` as `bin/parity/README.md` describes. Run it under `nice -n 15`, and never two browsers at once. — `pnpm build:source && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part window.document`
- [ ] **Step 7: Commit** — Message: `test(kaleidoscope): the browser pixel check and the leak finder`. The `.work` directory is ignored and must not be staged. — `git add packages/kaleidoscope-converter/scripts packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/emit/frameCss.ts`

**Validation:** `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part window.document`

### 5.2: Dialogs, alerts and movable modals

**Files:**
- Modify: `packages/kaleidoscope-converter/src/emit/frameCss.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Test: `packages/kaleidoscope-converter/src/emit/frameCss.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`

**Depends on:** 5.1

**Interfaces:**
- Consumes: `frameRules`, `WindowKind` from 3.6; `convertWindows` from 4.3; `check:pixels` and `findLeaks` from 5.1.
- Produces: The four modal rows converted and exact on the fixture: `window.movable-modal`, `window.dialog`, `window.alert`, `window.movable-alert`. `frameRules` takes a second reset list for a modal kind.

- [ ] **Step 1: Write the failing tests** — `convert.test.ts`: `it("converts the four modal kinds of the fixture exactly")`: each of the four parts is `exact` with `differingPixels: 0`. `frameCss.test.ts`, for `dialog`: `it("clears what Platinum paints on a modal window")`: the reset holds, under the kind, `border: 0; box-shadow: none; background: none` on the window, `content: none` on the `::before` and `::after` of `.classicyWindowTitleBarModal` and of `.classicyWindowContentsModal`, `background: none; box-shadow: none` on `.classicyWindowTitleBarModal`, and `border-top: 0; box-shadow: none` on `.classicyWindowContentsModal`. `it("draws no control box where the core renders none")`: the rules of `alert` have no `[data-classicy-control]` selector.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL on the reset test; the statuses may already be exact. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts`
- [ ] **Step 3: Add the modal reset, then finish it from the page** — A modal window has no zoom box; an alert has no box and no grow box. Run the leak finder for each of the four parts and add every property it lists to that kind's reset, until it lists none that the kind's own rules do not set. Expected at the end: no line for the four parts. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --part window.dialog`
- [ ] **Step 4: Run the tests and the pixel check** — Expected: PASS, and 0 pixels different for the four parts in each state the core draws. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part window.dialog --part window.alert --part window.movable-modal --part window.movable-alert`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): dialog, alert and movable modal frames`. — `git add packages/kaleidoscope-converter/src/emit packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts`

### 5.3: Utility windows and the grow boxes

**Files:**
- Modify: `packages/kaleidoscope-converter/src/emit/frameCss.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/windows.ts`
- Test: `packages/kaleidoscope-converter/src/emit/frameCss.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`

**Depends on:** 5.2

**Interfaces:**
- Consumes: `WindowRow.growBox` from 4.1; `SchemeSource.element` from 2.4; `withoutElements`, `withWindowType` from 4.1.
- Produces: `window.utility-titled` converted and exact on the fixture, with its collapsed form. One more report part per row that has a grow box, named `<row part>.grow-box`, always `exact` when the scheme has the art: a sprite needs no check. A row that is not converted has no grow box part. `export function growBoxRules(row: WindowRow, model: WindowModel, source: SchemeSource, scope: string, art: ArtStore): Rules` in `frameCss.ts`.

- [ ] **Step 1: Write the failing tests** — `convert.test.ts`: `it("converts the titled utility window exactly")`. `it("reports each grow box the scheme has")`: `window.document.grow-box` and `window.movable-modal.grow-box` are `exact`; `window.utility-titled.grow-box` is `not-converted` with the reason `the scheme has no art for it`, since the fixture lacks ids -14302 and -14301. `it("uses the active grow box where the inactive one is missing")`: on `withoutElements(source, [-14334])` the part is `approximate` with the reason `no inactive art; the active art is used`. `frameCss.test.ts`: `it("places the grow box on the content area's corner")`: under the kind, `.classicyWindowResizer` has the art's `width` and `height` (16 by 16 on the fixture), `right` and `bottom` of the frame's right and bottom insets, the active art as its `background`, and the inactive art under `.classicyWindowResizerDimmed`; the reset has `content: none` on its `::before`. `it("draws the utility window's boxes from its own pressed strip")`: the pressed art of a utility kind comes from id -14298.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `growBoxRules` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts`
- [ ] **Step 3: Implement the grow box and finish the utility kinds** — Scriptoscope's window composition leaves the content area clear, so the grow box's place is not checked against it: it is the content area's bottom right corner, where Mac OS drew it. Under a package whose `growBoxCorner` is another corner the core moves the resizer itself; write the offsets for `bottom-right` only, which is Platinum's. Then run the leak finder for the two utility parts as in 5.2 (the fixture has no utility window without a title; the wider check of 8.1 exercises that kind). — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/findLeaks.ts --part window.utility-titled`
- [ ] **Step 4: Run the tests and the whole pixel check** — Expected: PASS; every window part of the fixture at 0 pixels different; the grow box gesture still exact. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts`
- [ ] **Step 5: Commit** — Message: `feat(kaleidoscope): utility window frames and grow boxes`. — `git add packages/kaleidoscope-converter/src/emit packages/kaleidoscope-converter/src/parts/windows.ts packages/kaleidoscope-converter/src/convert.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/emit/frameCss.test.ts src/convert.test.ts`

## Phase 6: Controls and menus

### 6.1: The nine-slice, the strip and the sprite

**Files:**
- Create: `packages/kaleidoscope-converter/src/models/slice.ts`
- Create: `packages/kaleidoscope-converter/src/models/strip.ts`
- Create: `packages/kaleidoscope-converter/src/emit/controlCss.ts`
- Modify: `packages/kaleidoscope-converter/src/check.ts`
- Test: `packages/kaleidoscope-converter/src/models/slice.test.ts`
- Test: `packages/kaleidoscope-converter/src/models/strip.test.ts`
- Test: `packages/kaleidoscope-converter/src/emit/controlCss.test.ts`
- Test: `packages/kaleidoscope-converter/src/check.test.ts`

**Depends on:** 5.1

**Interfaces:**
- Consumes: `Fill`, `FillMode` from 3.2; `drawFill`, `fillLayer` from 5.1; `Check` from 3.4; `ArtStore` from 2.6; `Form` from 4.1. `fromPixels` from 2.3.
- Produces: In `src/models/slice.ts`: `export interface NineSlice { image: Image; insets: { top: number; right: number; bottom: number; left: number }; edges: { top: FillMode; right: FillMode; bottom: FillMode; left: FillMode }; center: FillMode | "none" }`. `export function fitNineSlice(a: Image, wider: Image, taller: Image): NineSlice | null`, from three compositions of one part, `null` when they do not fit one nine-slice. `export function sliceFromRecord(image: Image, slice: { corner: number; tile: boolean } | null): NineSlice`. `export function drawNineSlice(slice: NineSlice, width: number, height: number): Image`. In `src/models/strip.ts`: `export interface Strip { lead: Image; trail: Image; fill: Fill; axis: "x" | "y" }`. `export function stripFromArt(image: Image, axis: "x" | "y"): Strip`. `export function drawStrip(strip: Strip, length: number): Image`. `export function placeSprite(drawn: Image, sprite: Image, composed: Image, axis: "x" | "y"): { offset: number; differingPixels: number }`. In `src/check.ts`: `export const UNCHECKED_REASON = "Scriptoscope has no drawing to check it against"`; `export function checkDrawn(draw: (width: number, height: number) => Image, compose: (width: number, height: number) => Image | null, sizes: readonly (readonly [number, number])[]): Check | null`, `null` when `compose` gives `null`: the part is then `unchecked`. In `src/emit/controlCss.ts`: `export function rule(scope: string, selector: string, declarations: string[]): string`; `export function sliceDeclarations(slice: NineSlice, art: ArtStore, name: string): string[]`; `export function spriteDeclarations(image: Image, art: ArtStore, name: string): string[]`; `export function textColor(form: Form | null): string | null`; `export const KEEP_BOX: readonly string[]`; `export function pickForm(forms: Record<string, Form | null>, wanted: string, nearest: string): { form: Form | null; borrowed: boolean }`; `export const BORROWED_REASON = (wanted: string, nearest: string) => string` (`no <wanted> art; the <nearest> art is used`). Also in `src/check.ts`: `export async function tryCompose(run: () => Pixels | Promise<Pixels>): Promise<Image | null>`, with `type Pixels = { width: number; height: number; data: ArrayLike<number> }`: the composition as an `Image`, or `null` when the compositor throws or rejects.

- [ ] **Step 1: Write the failing model tests** — On art drawn in the test. `slice.test.ts`: `it("fits a nine-slice from three compositions and draws a fourth")`: a slice with insets 4, 5, 3, 6 and uniform edges, drawn at 40 by 20, 57 by 20 and 40 by 31, is fitted with those insets and `solid` edges, and `drawNineSlice` at 73 by 26 equals it. `it("reads a tiled edge")`: a top edge with a period of 4 is `tile`. `it("returns null for three pictures that are no nine-slice")`. `it("takes its insets from the record's corner")`: `sliceFromRecord(art20, { corner: 4, tile: false })` has insets of 4 and stretched edges; a corner of 15 on that art is held to 9; `null` gives insets of 0 and a center that stretches. `it("makes an edge with equal pixels along its length solid")`. `it("draws a corner over a tiled edge, as the page does")`: with a clear pixel in a corner and a tiled edge, the drawing shows the tile through it. `strip.test.ts`: `it("cuts square ends and a fill from a strip")`: 33 by 16 on the `x` axis gives two 16 by 16 ends and a one-pixel `solid` fill. `it("finds where a sprite lies on a strip")`: `placeSprite` returns the offset the test pasted the sprite at, and 0. `check.test.ts`: `checkDrawn` is `null` without a reference, exact with the sizes when every pixel agrees, and approximate with the count when one does not. `it("reads a compositor that fails as no drawing")`: `tryCompose` gives the image for a function that returns pixels, and `null` for one that throws `document is not defined` and for one that rejects.
- [ ] **Step 2: Write the failing CSS tests** — `controlCss.test.ts`: `rule(scope, ".a", ["b: c", "d: e"])` is `<scope> .a { b: c; d: e }` and a line break. `rule(scope, ".a, .b:has(.c)", ["d: e"])` throws, since a selector with `:has()` stands in a rule of its own (Constraints, the browser floor), and `rule(scope, ".b:has(.c)", ["d: e"])` does not. `sliceDeclarations` writes one `background` of nine layers for a slice with four insets and a center, corners first, each `no-repeat`, a `tile` edge as `repeat-x` or `repeat-y` placed at the corner's end, with `background-origin: border-box`, `background-clip: border-box` and `image-rendering: pixelated`. `spriteDeclarations` writes `background`, `width` and `height`. `textColor` gives `rgb(39 37 30)` for a form whose text sample is `39,37,30` and `null` without one. `KEEP_BOX` is `border-color: transparent`, `border-radius: 0`, `box-shadow: none`, `background-color: transparent`, `background-image: none`. `pickForm` returns the wanted form, or the nearest with `borrowed: true`.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, the modules do not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/slice.test.ts src/models/strip.test.ts src/emit/controlCss.test.ts src/check.test.ts`
- [ ] **Step 4: Implement them** — `fitNineSlice`: the left inset is the count of leading columns equal in `a` and `wider`, the right inset the count of trailing ones, top and bottom likewise from `a` and `taller`; when the two meet, both give way until one column or row is left between them. Each edge's mode is read as 3.2 reads a fill's. `sliceFromRecord`: `corner` on all four sides, held under half the art; `tile` or `stretch` by the record's flag. Kaleidoscope's record also has a side thickness, which the model does not need: the band and the body beside it are one cell here. `drawNineSlice` draws what `sliceDeclarations` writes: the center, then the edges, then the corners over them, a tiled edge running the part's whole length from the corner's end. A reset built on `KEEP_BOX` keeps a part's box: a border stays, clear, and the art is laid on the border box. Every converter of this phase calls a compositor through `tryCompose`. A part none of whose fitting compositions could be made is built with `sliceFromRecord` and is `unchecked` with `UNCHECKED_REASON`; so is a part that was fitted but has no composition to check against.
- [ ] **Step 5: Run them and see them pass** — Expected: PASS, four files. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models/slice.test.ts src/models/strip.test.ts src/emit/controlCss.test.ts src/check.test.ts`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): nine-slice, strip and sprite models`. — `git add packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/emit/controlCss.ts packages/kaleidoscope-converter/src/emit/controlCss.test.ts packages/kaleidoscope-converter/src/check.ts packages/kaleidoscope-converter/src/check.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models src/emit/controlCss.test.ts src/check.test.ts`

### 6.2: Push buttons and bevel buttons

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/buttons.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Test: `packages/kaleidoscope-converter/src/parts/buttons.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/buttons.fallback.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: The models and helpers of 6.1; `formsOf`, `unusedReports`, `ElementRow`, `ConvertPart` from 4.1; Scriptoscope's `composeButton(owned, { minWidth, height, default, pressed, disabled })` and `composeBevelButton(owned, { minWidth, height, on, pressed, disabled, small })`, both of which return a promise.
- Produces: `export const BUTTON_ROWS: readonly ElementRow[]` (the rows `button.push`, `button.default-ring`, `bevel-button.small`, `bevel-button.normal`, `bevel-button.large` of the part table) and `export const convertButtons: ConvertPart`, added to `PARTS`.

- [ ] **Step 1: Write the failing tests** — On the fixture. `it("converts the push button exactly, in three states")`: `button.push` is `exact`; the scheme rules have a rule for `button.classicyButton`, one for `.classicyButton:active:not(:disabled), .classicyButton.pressed, .classicyButton.classicyButtonKeyActive`, and one for `.classicyButton:disabled`, each with a `background` and a `color` (`rgb(39 37 30)` for the normal one). `it("draws the default ring outside the button")`: `button.default-ring` is `exact`; `.classicyButton.default::before` has `inset: -4px` and `pointer-events: none`, and `.classicyButton.default:disabled::before` has the inactive ring. `it("keeps the button's box")`: the reset for `.classicyButton` is `KEEP_BOX`. `it("converts the small and the normal bevel button exactly and reports the large one as unchecked")`: `bevel-button.large` has the reason `UNCHECKED_REASON`. `it("maps the bevel button's states")`: rules for `.pressed`, `.checked`, `.checked.pressed`, `.disabled`, `.checked.disabled`, under `.classicyBevelButtonBevelSmall`, `.classicyBevelButtonBevelLarge` and neither; `.mixed` shares the `.checked` rule. `it("borrows the normal art for a missing pressed form")`: on `withoutElements(source, [-10238])`, `button.push` is `approximate` with the reason `no pressed art; the normal art is used`. `it("leaves a part the scheme has no art for")`: on `withoutElements(source, [-10239, -10238, -10240])`, `button.push` is `not-converted` and no rule names `.classicyButton`. `buttons.fallback.test.ts`, with Scriptoscope's `composeButton` mocked by `vi.mock` to throw `document is not defined` and every other export kept: `it("builds the button from its record when the compositor fails")`: `button.push` is `unchecked` with the reason `UNCHECKED_REASON`, the rule for `button.classicyButton` still has a `background`, and the bevel buttons are converted as before. Checked against `main` at `e4d8e4074`, after pull request 419. The selectors named here are the core's and Platinum's: the states are `:active`, `.pressed`, `.classicyButtonKeyActive`, `.default` and `:disabled`. Platinum draws the default ring as a `box-shadow`, and neither sheet uses a pseudo-element of a push button, so `::before` is free for the ring. The core gives a push button its least size: `min-height: var(--button-height)` on `.classicyButton`, and `min-width: var(--button-min-width)` on one that is neither `.classicyButtonShapeSquare` nor `.classicyButtonSmall`. Where a browser supports `text-box-trim`, Platinum cuts the line of a title that is text alone down to its capitals, on `.classicyButton:not(:has(*))`, and holds the button's height there with a `min-height` and a `padding-block` of its own. One declaration of the package's `reset` or `scheme` sub-layer would replace all of these (Constraints, the sizes rule). `it("leaves the button's size to the core and to Platinum")`: no reset rule and no scheme rule of `button.push` or `button.default-ring` declares `min-width`, `min-height`, `width`, `height`, `padding`, `padding-block`, `line-height` or `text-box` on `.classicyButton` itself.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertButtons` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/buttons.test.ts src/parts/buttons.fallback.test.ts`
- [ ] **Step 3: Implement the push button and its ring** — Compose each state at 80 by 20, 121 by 20 and 80 by 33, and check at 97 by 27. A composition is larger than the button by the ring's room (88 by 28 for 80 by 20): the button is the bounding box of the opaque pixels of the composition made without `default`. The ring is what `default: true` adds: the default composition with every pixel cleared that equals the plain one's. Its outset is the ring's room; it is drawn on `.classicyButton.default::before`, and the button gets `position: relative`. The rules give the button no `min-width` and no `min-height` (step 1): the core's and Platinum's stand, and art made for a button of 20 rows has insets under them. A button narrower than its two side insets draws its corners over each other, which is accepted.
- [ ] **Step 4: Implement the bevel buttons** — The base selector is Platinum's: `button.classicyBevelButton:not(.classicyHelpButton, .classicyApplicationSwitcherButton, .classicyControlStripModule)`. `small: true` composes the small set and its absence the normal one, each at 60 by 24, 97 by 24 and 60 by 41, checked at 83 by 33. The compositor has no option for the large set, which comes from `sliceFromRecord`.
- [ ] **Step 5: Run the tests and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/buttons.test.ts src/parts/buttons.fallback.test.ts`
- [ ] **Step 6: Show the part on the host's controls page and run the pixel check** — Add each state the rows list to the controls page, with its `data-check`. Run the leak finder for the part and move what it lists into the part's reset, as in 5.2. Expected: 0 pixels different between the page and each model's drawing. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part button.push --part button.default-ring --part bevel-button.small --part bevel-button.normal --part bevel-button.large`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope): push buttons, the default ring and bevel buttons`. — `git add packages/kaleidoscope-converter/src/parts/buttons.ts packages/kaleidoscope-converter/src/parts/buttons.test.ts packages/kaleidoscope-converter/src/parts/buttons.fallback.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/buttons.test.ts src/parts/buttons.fallback.test.ts`

### 6.3: Check boxes, radio buttons, little arrows and disclosure triangles

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/smallControls.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Test: `packages/kaleidoscope-converter/src/parts/smallControls.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: The helpers of 6.1; `formsOf`, `unusedReports` from 4.1.
- Produces: `export const SMALL_CONTROL_ROWS: readonly ElementRow[]` (the rows `checkbox`, `checkbox.alternate`, `radio`, `little-arrows`, `disclosure`) and `export const convertSmallControls: ConvertPart`, added to `PARTS`. Every part here is a sprite, so it is `exact` whenever the scheme has its art.

- [ ] **Step 1: Write the failing tests** — On the fixture. `it("draws the check box from nine sprites")`: `checkbox` is `exact`; `input.classicyCheckbox` has `width: 13px; height: 13px` and the off art; the on art is under `:checked, .checked`, the mixed art under `.mixed`, the pressed forms under `:active`, the disabled forms under `:disabled, .disabled`; `.classicyCheckbox::after` has `content: none` in the reset. `it("draws the radio button on its wrapper")`: the art is on `.classicyRadioInputWrapper`, with `.checked`, `.disabled`, `:active` and `:has(.classicyRadioInput.mixed)`; the reset clears the border and the background of `input.classicyRadioInput`. `it("draws the little arrows as one picture")`: `.classicyLittleArrows` is 13 by 23 with the normal art, the pressed arts under `:has(.classicyLittleArrowsButton:first-child:active:not(:disabled))` and `:has(.classicyLittleArrowsButtonDown:active:not(:disabled))`, the inactive art under `.disabled`; the two buttons are clear and their `img` has `visibility: hidden`. `it("draws the disclosure triangle closed and open")`: `svg.classicyTriangle.classicyTriangleRightClosed` has the right-pointing art at 12 by 12 and `transform: none`, `.classicyTriangleRightOpen` the down-pointing art, each with its pressed form under `.classicyDisclosureHeader:active`; the svg's children have `visibility: hidden`. `it("leaves the X check box to the plain art when the scheme has no alternate forms")`: on the fixture `checkbox.alternate` is `not-converted` and no rule names `.classicyCheckboxX`; on a source given the three alternate forms, the rules for `.classicyCheckboxX` hold them. `it("draws the inactive triangles in an inactive window")`: under `.classicyWindowContentsDimmed`, `.classicyTriangleRightClosed` has the inactive closed art and `.classicyTriangleRightOpen` the inactive open art, each as one picture with `transition: none`. `it("turns the triangle through the scheme's frames")`: the rules hold one `@property --<id>-triangle-turn` with `syntax: "<integer>"`, `inherits: false` and `initial-value: 0`; `.classicyTriangleRightClosed` sets the property to 0 and `.classicyTriangleRightOpen` to 4, each with `transition: --<id>-triangle-turn 150ms steps(5, jump-none)` and `background-position-x: calc(var(--<id>-triangle-turn) * -12px)`; the closed class's art is a sheet of five 12 by 12 cells (the closed triangle, the closing frames from the third to the first, the open triangle), and the open class's art is the closed triangle, the opening frames from the first to the third, and the open triangle. `it("draws a triangle without frames as two pictures")`: on `withoutElements(source, [-10109, -10108, -10107, -10101, -10100, -10099])` each class has its one picture and no `@property` rule is written; a scheme with some of the six frames and not all is treated as having none, and the part's reason says so. `it("borrows the off art for a scheme with no mixed check box")`: `approximate`, with `BORROWED_REASON("mixed", "off")`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertSmallControls` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts`
- [ ] **Step 3: Implement the four parts** — The triangle classes for the left, up and down forms keep Platinum's drawing: Kaleidoscope has art for the right-pointing and the down-pointing triangle only. A check box and a radio button keep their label and focus outline; only the box is replaced. The turn is a transition of a registered custom property and never an animation: a transition runs only when the class changes, so a triangle that is first drawn open does not play it. The pressed and the inactive rules each show one picture: they set `background-position-x: 0`, and the inactive ones `transition: none`. The inactive rules follow the others in the sheet. The `@property` rule is named with the package id because it cannot be scoped, as the progress bar's keyframes are (6.5), and stands in the package's layer block beside them; an engine that does not honor it shows the end state at once. The pace, 150 milliseconds for the five cells, is an assumption of design `0025-azx`.
- [ ] **Step 4: Run the tests and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts`
- [ ] **Step 5: Show the part on the host's controls page and run the pixel check** — Add each state the rows list to the controls page, with its `data-check`. Run the leak finder for the part and move what it lists into the part's reset, as in 5.2. Expected: 0 pixels different between the page and each model's drawing. The inactive triangles are shot in a second window of the page that is not the active one. Then click a triangle in Chromium, and in Firefox where it is installed, and confirm that the frames play on the click and not when the page is first drawn; if an engine ignores the `@property` rule inside the layer block, say so in the section's report. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part checkbox --part checkbox.alternate --part radio --part little-arrows --part disclosure`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): check boxes, radio buttons, little arrows and disclosure triangles`. — `git add packages/kaleidoscope-converter/src/parts/smallControls.ts packages/kaleidoscope-converter/src/parts/smallControls.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/smallControls.test.ts`

### 6.4: Scroll bars

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/scrollBars.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Test: `packages/kaleidoscope-converter/src/parts/scrollBars.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: `stripFromArt`, `drawStrip`, `placeSprite` from 6.1; Scriptoscope's `composeScrollbar(owned, { orientation, length, value, state, pressedPart })`, with `state` among `normal`, `pressed`, `disabled`, `inactive` and `pressedPart` among `up`, `down`, `pageUp`, `pageDown`, `thumb`. It draws a bar 16 pixels thick with one arrow at each end and a thumb of fixed length.
- Produces: `export const SCROLL_BAR_ROWS: readonly ElementRow[]` (the rows `scroll-bar.horizontal`, `scroll-bar.vertical` and `scroll-bar.small`, the last with unused forms only) and `export const convertScrollBars: ConvertPart`, added to `PARTS`. Its `measurements` are `{ window: { scrollbarSize: <the strip's thickness> } }`.

- [ ] **Step 1: Write the failing tests** — On the fixture. `it("converts both bars exactly")`: both parts are `exact`, each checked at the lengths 120 and 201 in these compositions: `disabled` against the nothing-to-scroll strip, `inactive` against the inactive strip, `normal` at the values 0, 0.5 and 1 with the thumb placed by `placeSprite`, and `pressed` with each of `up`, `down` and `thumb`. `it("sets the bar's thickness through the theme")`: `measurements.window.scrollbarSize` is 16. `it("puts one arrow at each end")`: under `.classicyScrollBarHorizontal`, `[data-classicy-part="scroll-arrow-start"]` has `order: 10` and the strip's first 16 by 16 pixels, `[data-classicy-part="scroll-arrow-end"]` its last; each has its pressed art under `.pressed`. `it("tiles the track")`. `it("fixes the thumb's length")`: `[data-classicy-part="scroll-thumb"]` under the horizontal bar has `min-width: 23px; max-width: 23px` and the thumb's art, and under the vertical bar `min-height: 23px; max-height: 23px`; the pressed thumb is under `.dragging`. `it("draws a bar with nothing to scroll and an inactive bar")`: `.classicyScrollBar.fits` takes the nothing-to-scroll strip; `.classicyScrollBar.inactive` takes the inactive strip and its thumb has `visibility: hidden`. `it("lists the double-headed and the small forms as unused")`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertScrollBars` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts`
- [ ] **Step 3: Implement the bars** — A strip is an arrow, the track and the other arrow: its two ends are squares of the bar's thickness. The thumb is a child of the bar, not of the track, and the core sizes it between the `min-` and `max-` lengths a package gives in `px`: equal limits make it Kaleidoscope's fixed thumb. The ghost thumb is the art of `[data-classicy-part="scroll-drag-outline"]`. The scroll corner keeps Platinum's look. Reset: `KEEP_BOX` on the track, the thumb, the two arrows.
- [ ] **Step 4: Run the tests and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts`
- [ ] **Step 5: Show the part on the host's controls page and run the pixel check** — Add each state the rows list to the controls page, with its `data-check`. Run the leak finder for the part and move what it lists into the part's reset, as in 5.2. Expected: 0 pixels different between the page and each model's drawing. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part scroll-bar.horizontal --part scroll-bar.vertical`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): scroll bars`. — `git add packages/kaleidoscope-converter/src/parts/scrollBars.ts packages/kaleidoscope-converter/src/parts/scrollBars.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/scrollBars.test.ts`

### 6.5: Sliders and progress bars

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/sliders.ts`
- Create: `packages/kaleidoscope-converter/src/parts/progress.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Test: `packages/kaleidoscope-converter/src/parts/sliders.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/progress.test.ts`

**Depends on:** 6.4

**Interfaces:**
- Consumes: The models of 6.1; Scriptoscope's `composeSlider(owned, { orientation, length, value, state, pressedPart, variant })` (`variant` among `nonDirectional`, `pointsDownOrRight`, `pointsUpOrLeft`; a length of 32 or more) and `composeProgress(owned, { length, value, state, indeterminate, phase })` (`value` from 0 to 1, `phase` from 0 to 255; a bar 14 pixels tall); `source.loaded.manifest.patterns` and `source.asset`.
- Produces: `export const SLIDER_ROWS`, `export const convertSliders: ConvertPart`, `export const PROGRESS_ROWS`, `export const convertProgress: ConvertPart`, all added to `PARTS`: the six slider rows and the rows `progress` and `progress.indeterminate`. The sliders' `measurements` are `{ slider: { thumbAlong, thumbAcross, channel, tickWidth, tickHeight } }` from the art.

- [ ] **Step 1: Write the failing slider tests** — On the fixture. `it("converts the six sliders exactly")`: each checked at the lengths 120 and 201, the track against the composition with the thumb placed by `placeSprite`, in the states `normal`, `pressed` with `thumb`, and `disabled`. `it("finds each thumb in the sheet")`: the thumbs' art holds four cells along its long side (15 by 16 each on the fixture); the normal, the pressed and the disabled cell are the ones equal to the thumb in the three compositions, and the fourth is the ghost. `it("writes one rule for each engine's thumb")`: `::-webkit-slider-thumb` and `::-moz-range-thumb` never share a selector list, and each has the cell as `background`, its size, `border: 0`, `box-shadow: none` and `transform: none`. `it("maps the five thumb shapes")`: `.classicySliderIndicatorDown`, `Up` and `Nondirectional` without `.classicySliderInputVertical`; `Right`, `Left` and `Nondirectional` with it. `it("sets the thumb and the channel through the theme")`: `thumbAlong: 15`, `thumbAcross: 16`, `channel: 8`, `tickWidth: 1`, `tickHeight: 4`. `it("undoes the dimming filter")`: `.classicySlider.disabled` has `filter: none` and the inactive track.
- [ ] **Step 2: Write the failing progress tests** — `it("converts the progress bar exactly")`: checked at the lengths 160 and 233 and the values 0 and 1. `it("draws the frame and the track under the fill")`: `progress[value]::-webkit-progress-bar`, and the `progress` element for Firefox, have the frame's nine-slice and a `padding` of the frame's inset (3 on the fixture); `::-webkit-progress-value` and `::-moz-progress-bar` have the full section tiled from the left; the bar's height is 14 pixels. `it("steps the indeterminate bar through the scheme's patterns")`: `progress.indeterminate` is `exact`; the rules hold one `@keyframes` named `<id>-progress` with one key per step (eight on the fixture), a `step-end` animation of it on `.classicyProgressIndeterminate progress` that sets a custom property, and a fill whose `background-position` reads that property over a sheet of the steps stacked in one image. `it("draws the inactive bar in an inactive window")`: the frame, the track and the fill of a composition in the state `inactive` are the art under `.classicyWindowContentsDimmed`, fitted and checked at the same lengths and values as the active ones, and `progress` is `exact` only when both states are. `it("steps the inactive indeterminate bar through its own patterns")`: under the same class, a second sheet from the phases composed in the state `inactive`, and a second `@keyframes`, `<id>-progress-inactive`, when its steps differ in number from the active bar's; `progress.indeterminate` is `exact` only when both states are.
- [ ] **Step 3: Run them and see them fail** — Expected: FAIL, the modules do not exist. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts`
- [ ] **Step 4: Implement the sliders** — The track is a nine-slice fitted from compositions made at three lengths with the thumb's cells cleared. The base sheet turns the up, left and right thumbs with `transform`; the scheme has art for each direction, so the turn is undone. Ticks are the art of `.classicySliderTick`, the inactive tick under `.classicySliderTicks.disabled`; the ghost cell is the art of `.classicySliderGhost`.
- [ ] **Step 5: Implement the progress bars** — The frame is fitted from compositions at the value 0; the fill's origin in a composition at the value 1 gives the inset. For the indeterminate bar, compose the phases 0 to 63, keep the frames that differ in the order they first appear, and check that they repeat: that order is the animation's, at the pace of one step every eighth of a second. The keyframes are named with the package id because an `@keyframes` rule cannot be scoped. Where the core slides the stripes by script (`.classicyProgressSlideByScript`), the rules are the same: the animation is on the `progress` element and reads nothing of the core's. The inactive state is composed the same way, with `state: "inactive"`: Scriptoscope then reads the scheme's inactive frame, fill and track and its inactive step patterns, and draws what Kaleidoscope draws where a scheme lacks them. Its rules sit under `.classicyWindowContentsDimmed`, the class the core gives the contents of a window that is not the active one, and follow the active ones in the sheet.
- [ ] **Step 6: Run the tests and see them pass** — Expected: PASS, both files. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts`
- [ ] **Step 7: Show both on the controls page and run the pixel check** — As in 6.2. The indeterminate bar is shot with its animation paused at the first step. Expected: 0 pixels different. The inactive bars are shot in a second window of the page that is not the active one. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part slider.horizontal --part slider.vertical --part slider.down --part slider.up --part slider.right --part slider.left --part progress --part progress.indeterminate`
- [ ] **Step 8: Commit** — Message: `feat(kaleidoscope): sliders and progress bars`. — `git add packages/kaleidoscope-converter/src/parts packages/kaleidoscope-converter/scripts/host/main.tsx`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/sliders.test.ts src/parts/progress.test.ts`

### 6.6: Tabs, the window header and lists

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/tabsAndLists.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Test: `packages/kaleidoscope-converter/src/parts/tabsAndLists.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: The models of 6.1; Scriptoscope's `composeTab(owned, { selected })`, which draws a tab without a label at one width (18 pixels on the fixture) and needs a browser for a label, and `composeListHeader(owned, { columns: [{ label: "", width }], height })`. `composeHeaderSurface` cannot run without a browser.
- Produces: `export const TAB_AND_LIST_ROWS` and `export const convertTabsAndLists: ConvertPart`, added to `PARTS`: the rows `tabs.large`, `tabs.small`, `tabs.pane`, `window.header`, `list.header`, `list.colors`, `desktop.text` and `dialog.colors`.

- [ ] **Step 1: Write the failing tests** — On the fixture. `it("reports the tabs, their pane and the header band as unchecked")`: `tabs.large`, `tabs.small`, `tabs.pane` and `window.header` have the status `unchecked` and the reason `UNCHECKED_REASON`. `it("cuts a tab from the one size Scriptoscope draws")`: `.classicyTabButtonWrapper` has the rear tab as three layers (two ends of the record's corner and a middle) and the composition's height (21 on the fixture), `.selected` the front tab and its height (22); the small set is under `.classicyTabsSizeSmall`; the reset has `clip-path: none` and `background-image: none`. `it("maps the tab's states")`: the pressed forms under `:active`, the disabled ones under `:has(.classicyTabButton:disabled)`. `it("draws the pane and the header band from their records")`: `.classicyTabsHolder` has the pane's nine-slice on a clear border, and the disabled pane's under `.classicyWindowContentsDimmed`, the contents of a window that is not the active one; `.classicyWindowHeader` has the Finder header's, with the inactive art under `.classicyWindowHeaderDimmed` and `content: none` on its two pseudo-elements. `it("converts the list header exactly")`: `list.header` is `exact`, fitted at 100 by 18, 157 by 18 and 100 by 23 and checked at 131 by 21, on `th.classicyTableColumnHeader`. `it("writes the list's colors")`: `list.colors` is `exact`; `.classicyTableContainer` and `.classicyScrollArea.classicyListBox` have the list background and its text color, `td.classicyTableCell.classicyTableCellSorted` the sort color, and the rows' borders the divider's color. `it("writes the desktop text's colors")`: `.classicyDesktopIcon p` has `color` and `background` from id -9552, and the selected label is left to the core. `it("reports a color the scheme lacks as not converted")`: `dialog.colors` on the fixture, which has neither -9776 nor -9775. Checked against `main` at `e4d8e4074`, after pull request 420, which redrew Platinum's tab control. The core clips `.classicyTabButtonWrapper` with a `clip-path` and gives it a `background-color`; Platinum sets `clip-path: none`, `display: flex` and a `background` of its own drawing on it, and a `height` on both `.classicyTabButtonWrapper` and the `.classicyTabButton` inside it, for the plain size, `.classicyTabsSizeSmall` and `.classicyTabsSizeLarge`. So the two reset declarations stand, and each rule that gives a wrapper its height gives the button inside it the same height. `it("gives a tab's button the tab's height")`: `.classicyTabButton` has `height: 21px` and `.classicyTabButton.selected` has `height: 22px`, as their wrappers have. Platinum laps the strip over the pane with a negative `margin-bottom` on `.classicyTabButtonsRow` (a negative `margin-top` under `.classicyTabStripBottom`), and turns a bottom strip's wrapper and button upside down with `transform: scaleY(-1)`. `it("laps the strip over the pane by the front tab's extra rows")`: `.classicyTabButtonsRow` has `margin-bottom: -1px`; under `.classicyTabStripBottom` it has `margin-top: -1px` and `margin-bottom: 0`, and `.classicyButtonsHolder` has `align-items: flex-end`. The core has no disabled tab: the only `.classicyTabButton` that can be disabled is a scroll arrow at the end of its travel, whose wrapper is `.classicyTabButtonWrapper.classicyTabScrollWrapper`. The disabled forms are therefore what such an arrow shows, and their `:has()` rule stands alone (Constraints, the browser floor). Platinum paints the pane on `.classicyTabsHolder` over the core's border, makes `.classicyTabActiveContent` clear, and gives a group box's title on the pane the pane's face, on `.classicyTabsHolder .classicyControlGroupLegend`. `it("gives a group box's title on the pane the pane's color")`: that selector has a `background-color`, the color of the middle pixel of the pane's art.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertTabsAndLists` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts`
- [ ] **Step 3: Implement the tabs, the pane and the header** — A tab is the composition itself, cut in three: there is no second width to check it at, so it is `unchecked`, and the report's reason says why. The large set serves the medium and the large size of Classicy's tabs. The front tab is taller than the rear ones by the difference of the two compositions and covers the pane's top edge by it. The disabled pane is built from its own record, as the normal pane is, and is `unchecked` with it. The wrappers of one strip stand in `.classicyButtonsHolder` with their tops level, so the front tab's extra rows hang below the rear tabs' feet, and the strip's lap puts exactly those rows over the pane's top edge. Under `.classicyTabStripBottom` Platinum's `transform` turns the scheme's art with the tab; there the holder aligns its wrappers at their far edge, so the extra rows reach up into the pane. Kaleidoscope has no tab strip below a pane: the turned art is this plan's reading of one. A height or a lap these rules set replaces Platinum's for every tab size (Constraints, the sizes rule), so the small set's rules under `.classicyTabsSizeSmall` give their own heights and their own lap.
- [ ] **Step 4: Implement the lists and the colors** — A color part reads `colorSamples.background.displayRgb` and `colorSamples.text.displayRgb` of its element. The icon view's background (id -9551) goes on the element that paints a Finder icon view: start at `.classicyFileBrowserFill:not(.classicyFileBrowserFillList)` and confirm in the page which box paints it before writing the rule; if none does, report `list.colors#iconView` as `not-converted`. The dialog and alert box colors (id -9776, the active form) go on `.classicyWindowContentsModal` under each of the four modal kinds: never on the theme's `color.system`, which also colors menus. The inactive form (id -9775) is unused, since the core keeps a modal window active.
- [ ] **Step 5: Run the tests and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts`
- [ ] **Step 6: Show the part on the host's controls page and run the pixel check** — Add each state the rows list to the controls page, with its `data-check`. Run the leak finder for the part and move what it lists into the part's reset, as in 5.2. Expected: 0 pixels different between the page and each model's drawing. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part tabs.large --part tabs.small --part tabs.pane --part window.header --part list.header --part list.colors --part desktop.text`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope): tabs, the window header and list colors`. — `git add packages/kaleidoscope-converter/src/parts/tabsAndLists.ts packages/kaleidoscope-converter/src/parts/tabsAndLists.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/tabsAndLists.test.ts`

### 6.7: Menus, the menu bar and pop-up menus

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/menus.ts`
- Modify: `packages/kaleidoscope-converter/src/parts/index.ts`
- Modify: `packages/kaleidoscope-converter/scripts/host/main.tsx`
- Test: `packages/kaleidoscope-converter/src/parts/menus.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: `sliceFromRecord`, `sliceDeclarations`, `spriteDeclarations`, `textColor`, `UNCHECKED_REASON` from 6.1. Scriptoscope has no compositor for a menu or a pop-up button that draws from the scheme.
- Produces: `export const MENU_ROWS` and `export const convertMenus: ConvertPart`, added to `PARTS`: the rows `menu-bar`, `menu`, `menu.solo` and `popup-menu`, each `unchecked`.

- [ ] **Step 1: Write the failing tests** — On the fixture. `it("reports the four parts as unchecked")`. `it("draws the menu bar and its titles")`: `ul.classicyDesktopMenu` has the bar's nine-slice; `.classicyDesktopMenu > li.classicyMenuItem.open` and the same under `.classicyMenuItemBalloonAnchor` have the selected title's art and its text color (`rgb(255 255 255)`). `it("draws a menu, its selection and its divider")`: `.classicyMenu, .classicySubMenu` have the pull-down background on a clear border; `li.classicyMenuItem:not(.disabled).hover` and `.open` inside them have the selected item's art and text color; `hr.classicySeparator.classicySeparatorHorizontal` inside them has `border: 0`, the divider's height (2 on the fixture) and its art. `it("draws contextual menus and pop-up lists from the solo set")`: `.classicyContextMenu, .classicyContextSubMenu, .classicyPopUpMenuList` take ids -12234, -12233 and -12232, the highlight under `.classicyPopUpMenuListItemHighlight`. `it("draws the pop-up button in two parts")`: `.classicyPopUpMenu` has the text part's nine-slice, `.classicyPopUpMenuIndicator` the arrow part's with the glyph centered over it; `.open` takes the pressed forms and `.disabled` the disabled ones; `.classicyPopUpMenuSizeSmall` and `Mini` take the small glyph, and `Mini` the arrow-only art. `it("clears the menu's own shadow and bevel")`: the reset has `content: none` on the `::before` and `::after` of the four menu boxes. `it("draws the Application menu's grip")`: `.classicyDesktopMenuAppSwitcherGrip` has the grip's art (id -12231) at the art's own size and `.classicyDesktopMenuAppSwitcherGrip.pressed` the pressed art (id -12230); the reset clears the background layers Platinum draws there; on a source without the two forms the grip has no rule and keeps Platinum's. Checked against `main` at `e4d8e4074`, after pull request 419. The state classes `open` and `disabled` are on `.classicyPopUpMenu` itself; `open` is also on `.classicyPopUpMenuIndicator`, and `disabled` on `button.classicyPopUpMenuButton`. Platinum now paints an open indicator a second time: `.classicyPopUpMenuIndicator.open` has a `background-color`, a `border-left-color`, a `box-shadow` and a `::before` that draws the arrows again, turned white by a `filter`. `it("clears the open indicator's second drawing")`: the reset has `content: none` on `.classicyPopUpMenuIndicator.open::before`, and `KEEP_BOX` on `.classicyPopUpMenuIndicator`. The core gives the open list the button's width in `--classicy-pop-up-menu-button-width`; Platinum sets the list's `min-width` from it and the `min-height` of the list's rows from `--menu-row-height`. The rules of `popup-menu` and `menu.solo` declare neither (Constraints, the sizes rule).
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertMenus` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/menus.test.ts`
- [ ] **Step 3: Implement the menus and the pop-up menu** — Menu text keeps Platinum's font and takes its color from the background element's text sample; a disabled item keeps Platinum's dimming. The menu bar keeps its height: the nine-slice follows it. A `.classicyMenuItem` title that is not open takes the menu bar item's art only when that art has an opaque pixel. The grip is the element with `data-classicy-part="switcher-grip"`. It is a sprite: its `width` is the art's, the art is centered in the bar's height and not repeated. Confirm in the page that the Application menu's title keeps its place beside it.
- [ ] **Step 4: Run the tests and see them pass** — Expected: PASS. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/menus.test.ts`
- [ ] **Step 5: Show the part on the host's controls page and run the pixel check** — Add each state the rows list to the controls page, with its `data-check`. Run the leak finder for the part and move what it lists into the part's reset, as in 5.2. Expected: 0 pixels different between the page and each model's drawing. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part menu-bar --part menu --part menu.solo --part popup-menu`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): menus, the menu bar and pop-up menus`. — `git add packages/kaleidoscope-converter/src/parts/menus.ts packages/kaleidoscope-converter/src/parts/menus.test.ts packages/kaleidoscope-converter/src/parts/index.ts packages/kaleidoscope-converter/scripts/host/main.tsx`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/menus.test.ts`

## Phase 7: Theme, pattern, icons and the whole scheme

### 7.1: The theme and the desktop pattern

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/theme.ts`
- Modify: `packages/kaleidoscope-converter/src/convert.ts`
- Modify: `packages/kaleidoscope-converter/test/registration/registers.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/theme.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`

**Depends on:** 6.7

**Interfaces:**
- Consumes: `ThemeOverrides` from 4.2; `Converted.measurements` of every part; `source.loaded.manifest.headerColors` (`active` with `frame`, `fill`, `lightTinge`, `darkTinge` as `#rrggbb`) and `manifest.patterns["desktop-pattern"].asset`.
- Produces: `export function convertTheme(source: SchemeSource, measurements: Record<string, Record<string, number>>[]): { theme: ThemeOverrides; reports: PartReport[] }`, with the parts `theme.colors` and `desktop.pattern`. `convertSource` passes it every part's measurements and gives the result to `packageFiles` in place of `EMPTY_THEME`.

- [ ] **Step 1: Write the failing tests** — `theme.test.ts`, on the fixture: `it("takes the window colors from the header colors")`: `windowColors` is `{ frame: 0xf4f0e6, border: 0x27251e, borderOutset: 0xfffdf5, borderInset: 0xcfc7b8 }`, and `theme.colors` is `exact`. `it("takes the desktop pattern as the wallpaper")`: `wallpaper` is the 8 by 8 image of `ppats/ppat-17-desktop-pattern.png`, and `desktop.pattern` is `exact`. `it("keeps Platinum's wallpaper for a scheme without a pattern")`: on a source whose manifest has no `desktop-pattern`, `wallpaper` is `null` and the part is `not-converted`. `it("merges the parts' measurements, a later part over an earlier one")`. `it("holds every measurement inside the theme's range")`: a value of 600 is refused with an `Error` that names the family and the key, since the theme schema allows 0 to 512. `convert.test.ts`: `it("writes the theme the parts ask for")`: the fixture's `index.js` holds `"scrollbarSize": 16` and `desktop-pattern.png`.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertTheme` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts`
- [ ] **Step 3: Implement `convertTheme` and wire it** — A scheme whose header colors are missing leaves `windowColors` empty and reports `theme.colors` as `not-converted`. These four colors are what Platinum still draws with: the frame of a window whose scheme uses Kaleidoscope's built-in frame, and every part the scheme has no art for.
- [ ] **Step 4: Extend the registration test** — Add to `registers.test.ts`: `it("sets the desktop pattern as its wallpaper")`: the theme's `desktop.backgroundImage` is `desktop-pattern.png`, with `repeat`, `top left` and `auto`, and the wallpaper registry lists that file under the package id (read it with the reader `ClassicyAssetRegistry.ts` exports beside `registerClassicyWallpapers`). `it("takes the window colors and the measurements")`: `color.window.frame` is `0xf4f0e6`, `measurements.window.scrollbarSize` is 16, and a measurement no part set equals Platinum's.
- [ ] **Step 5: Run them and see them pass** — Expected: PASS, in both projects. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts && pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration`
- [ ] **Step 6: Commit** — Message: `feat(kaleidoscope): the converted theme and the desktop pattern`. — `git add packages/kaleidoscope-converter/src/parts/theme.ts packages/kaleidoscope-converter/src/parts/theme.test.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/test/registration`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/theme.test.ts src/convert.test.ts`

### 7.2: Icons

**Files:**
- Create: `packages/kaleidoscope-converter/src/parts/icons.ts`
- Create: `packages/kaleidoscope-converter/scripts/convertTestIcons.ts`
- Modify: `packages/kaleidoscope-converter/src/convert.ts`
- Modify: `packages/kaleidoscope-converter/src/testing/sources.ts`
- Modify: `packages/kaleidoscope-converter/test/registration/registers.test.ts`
- Test: `packages/kaleidoscope-converter/src/parts/icons.test.ts`
- Test: `packages/kaleidoscope-converter/src/convert.test.ts`

**Depends on:** 7.1, 1.5, 1.8

**Interfaces:**
- Consumes: `IconEntry` from 4.2; `Report["icons"]` from 4.1, and `UNDRAWN_SYSTEM_ART` from its `src/report.ts`; the declarations of 1.5 and the four badge keys of 1.8, and `SYSTEM_ICONS_85` and `NOT_IN_MAC_OS_85` from `packages/appearance/platinum/bin/systemIcons85.ts`, which only the tests import; `source.loaded.iconIndex`, a list of `{ id, type, size, depth, file, masked }` with `type` among `icl8`, `icl4`, `ics8`, `ics4`, whose art is the asset `icons/<file>`, already cut by its mask when `masked` is true.
- Produces: `export interface IconRow { ids: readonly number[]; paths: readonly string[]; systemArt?: string; size: 32 | 16 }` (`ids` in order of preference; `size` is the declaration's); `export const ICON_TABLE: readonly IconRow[]`; `export function ownIconKey(id: number): string` (`kaleidoscope.icons.n3999` for -3999, `kaleidoscope.icons.p128` for 128, `kaleidoscope.icons.p0` for 0); `export const CONTROL_ART_RANGES: readonly (readonly [number, number])[]`, which is `[[-14336, -14315], [-10240, -10197]]`; `export function convertIcons(source: SchemeSource): { icons: IconEntry[]; systemArt: Record<string, Image>; aliasBadgeBox: { x: number; y: number; width: number; height: number } | null; report: Report["icons"] }`. `convertSource` puts `report` in `report.icons`, gives `icons` and `systemArt` to `packageFiles`, and writes one scheme rule from `aliasBadgeBox`. The four other badges are in `systemArt` too, each cut to its own box; no rule is written for them. In `src/testing/sources.ts`: `export function withIcons(source: SchemeSource, icons: { id: number; type: "icl8" | "icl4" | "ics8" | "ics4"; image: Image; masked?: boolean }[]): SchemeSource`.

- [ ] **Step 1: Write the failing tests** — With `withIcons` and 32 by 32 and 16 by 16 images drawn in the test. `it("puts a system icon on its declaration")`: id -3999 as `icl8` gives one entry, `system.folders.directory`, and `report.declared` is `[{ id: -3999, paths: ["system.folders.directory"], systemArt: null }]`. `it("gives an icon its 16-pixel form as the small image")`: -3999 and -3983 with an `ics8` each have `small` set; with the `icl8` alone `small` is `null`. `it("prefers the 8-bit form and falls back to the 4-bit one")`: with `icl8` and `icl4` the image is the `icl8`; with `icl4` alone it is the `icl4`; with `ics8` and `ics4` the small image is the `ics8`. `it("takes an icon without a mask as it is")`: an entry with `masked: false` keeps every pixel opaque. `it("never puts a small picture on a 32-pixel declaration")`: -3999 with an `ics8` alone gives no entry at `system.folders.directory` and one at `kaleidoscope.icons.n3999`, and `report.own` is `[{ id: -3999, key: "kaleidoscope.icons.n3999" }]`. `it("cuts the alias badge to the box of its opaque pixels")`: -20789 as a 32 by 32 `icl8` whose only opaque pixels are a 9 by 9 box at x 0, y 23 gives `systemArt.aliasBadge` as that 9 by 9 image and `aliasBadgeBox` as `{ x: 0, y: 23, width: 9, height: 9 }`; a picture with no opaque pixel gives no `aliasBadge`, a `null` box, and its id under the package's own key. `it("registers the four other badges as system art, cut the same way")`: -20788, -20787, -20786 and -20740, each a 32 by 32 `icl8` whose only opaque pixels are a 7 by 7 box at x 0, y 25, give `systemArt.sharedBadge`, `systemArt.mountedBadge`, `systemArt.lockedBadge` and `systemArt.scriptBadge`, each that 7 by 7 image; `report.declared` has a line for each, with `paths: []` and its key as `systemArt`; none of the four ids is in `report.own`; and `aliasBadgeBox` is `null`, since the source has no alias badge and no rule is written for the others. One of the four with no opaque pixel is registered under the package's own key, as the alias badge's picture is. `it("has a row for every badge the core does not draw yet")`: the `systemArt` keys of `ICON_TABLE` include every key of `UNDRAWN_SYSTEM_ART`. In `convert.test.ts`, `it("gives the badge element the box's size and place")`: the sheet of a source with that badge has a rule for `.classicyDesktopIconAliasBadge` with `width: calc(var(--desktop-icon-size) * 9 / 32)`, the same `height`, `left: calc(var(--desktop-icon-size) * 0 / 32)` and `bottom: calc(var(--desktop-icon-size) * 0 / 32)`; a source without the badge has no such rule. `it("takes the first of a row's ids the scheme holds")`: 14000 alone gives `system.files.sound`; with -3810 and 14000 the declaration has -3810's image and 14000 is under `kaleidoscope.icons.p14000`. `it("registers every path of a row")`: -4000 gives `system.files.file` and `system.files.document`; -3968 gives `system.folders.fonts` and `system.folders.folderFonts`. `it("registers the Trash as system art and under Platinum's paths")`: -3993 gives `systemArt.trashEmpty` and the path `system.trash.empty`; -3984 `trashFull` and `system.trash.full`. `it("takes the Apple menu's picture from the 16-pixel form")`: -16386 with both forms gives `systemArt.appleMenu` the `ics8`, with the `ics8` alone the `ics8`, and with the `icl8` alone the `icl8`; it has no path. `it("registers an id no row names under the package's own key")`: -12345 is at `kaleidoscope.icons.n12345` and 128 at `kaleidoscope.icons.p128`, each in `report.own`. `it("counts control art kept in icon resources and registers none of it")`: -14330 and -10230 as `ics8` alone give no entry and `report.controlArt` is `[-14330, -10230]`; -14330 with an `icl8` is an icon, under its own key. `it("places every icon id once")`: for a source with -3999, -3823, 14000, -12345 and -14330 (the last as `ics8` alone), the ids of `report.declared`, `report.own` and `report.controlArt` together are those five, each once. `it("takes no declaration from the scheme")`: every path of the result is a path of `ICON_TABLE` or starts with `kaleidoscope.icons.`. On the table: `it("names each id once and each path once")`. `it("has a row for every icon read from Mac OS 8.5")`: for each row of `SYSTEM_ICONS_85` whose key is not in `NOT_IN_MAC_OS_85`, `ICON_TABLE` has a row of size 32 with those `ids` and the paths `[key]`; and no row has a path in `NOT_IN_MAC_OS_85`. The registration test below names `system.folders.private`: if 1.5 left it undeclared, use another declared row and say so in the section's report. On the fixture itself: `report.declared` is empty, `report.own` is `[{ id: -16455, key: "kaleidoscope.icons.n16455" }]`, the scheme's own icon, and `report.controlArt` is empty.
- [ ] **Step 2: Run them and see them fail** — Expected: FAIL, `convertIcons` is not exported. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts`
- [ ] **Step 3: Write the table** — `ICON_TABLE` has three kinds of row. First, 50 rows on declarations the core had before this work, all of size 32, written here as ids (in order of preference) and paths: -4000 `system.files.file` and `system.files.document`; -3999 `system.folders.directory`; -3998 `system.drives.floppy`; -3996 `system.files.application`; -3995 `system.drives.disk`; -3992 `system.desktop.desktop`; -3989 `system.files.edition`; -3988 `system.drives.rom`; -3987 `system.drives.cdrom`; -3985 `system.files.stationaryBlack`; -3983 `system.folders.system` and `system.folders.folderSystem`; -3982 `system.folders.appleMenuItem` and `system.folders.folderApple`; -3981 `system.folders.startupItems`; -3977 `system.folders.folderLdap`; -3976 `system.folders.controlPanels`; -3974 `system.folders.preferences` and `system.folders.folderPreferences`; -3973 `system.folders.extensions` and `system.folders.folderExtensions`; -3972 `system.network.fileServer`; -3971 `system.files.preferences`; -3970 `system.folders.suitcase`; -3968 `system.folders.fonts` and `system.folders.folderFonts`; -3966 `system.folders.recentDocuments`; -3965 `system.folders.recentApplications`; -3962 `system.folders.controlStrip`; -3960 `system.folders.help`; -3955 `system.folders.textEncodings`; -3946 `system.folders.assistant`; -3945 `system.folders.utilities`; -3944 `system.folders.applicationSupport`; -3943 `system.folders.extras`; -3942 `system.folders.contextualMenuItems`; -3851 `system.controlStrip.moduleFile`; -3832 `system.drives.floppyPc`; -16482 then -3828 `system.macos`; -3822 then 0 `system.error`; -3821 then 2 `system.warn`; -3820 then 1 `system.info`; -3810 then 14000 `system.files.sound`; -3809 then 12500 `system.files.internationalization`; -3774 `system.folders.folderSystemProtected`; -20803 `system.folders.languageAndRegion`; -20801 `system.folders.internetSearchSites`; -20797 `system.folders.scripts`; -20792 `system.folders.colorsyncProfiles`; -20744 `system.folders.internet`; -20729 `system.folders.favorites`; -16509 `system.clipboard`; -16506 `system.files.settingsSync`; -16494 `system.folders.suitcaseSystem` and `system.folders.suitecaseSystem`; -16415 `system.extension`. A row with two paths names two keys the tree keeps for one kind. Second, nine rows with system art: -3993 `system.trash.empty` and `trashEmpty`, and -3984 `system.trash.full` and `trashFull`, of size 32 (Platinum registers the two paths; the core does not declare them); -3997 `openFolderIcon` and -20789 `aliasBadge`, of size 32 and with no path; -20788 `sharedBadge`, -20787 `mountedBadge`, -20786 `lockedBadge` and -20740 `scriptBadge`, of size 32 and with no path (the keys of 1.8, which nothing draws yet: the owner ruled on 2026-12-29 that a scheme's badges are registered, and drawn only where a file entry records the state); and -16386 `appleMenu`, of size 16 and with no path, since a scheme often holds the Apple menu's picture at 16 pixels only. Third, one row for each row of `SYSTEM_ICONS_85` that 1.5 declared (up to 55), all of size 32, with the same ids and the one path: copy them from that table, which the test compares. A key in `NOT_IN_MAC_OS_85` gets no row, so a scheme's icon of that id goes under the package's own key. The nine small signs, the privilege signs and the user signs have no row either, by the owner's ruling of 2026-12-29: a scheme's pictures for them go under the package's own key (see Next Steps).
- [ ] **Step 4: Write `convertIcons`** — Group the index by id. An id's large form is its `icl8`, else its `icl4`; its small form is its `ics8`, else its `ics4`. Walk `ICON_TABLE`: a row takes the first of its ids that has a form the row can use. A row of size 32 needs the large form; a row of size 16 takes either. The entry for each of the row's paths is the large form with the small form as `small`, or, for a row of size 16 with no large form, the small form alone. System art is the large form, except `appleMenu`, which is the small form where the id has one. The alias badge is cut first. Mac OS keeps a badge as a 32 by 32 picture that is empty but for one corner (in the 1138 scheme the arrow fills a 9 by 9 box at the left of the bottom edge), and the core draws `aliasBadge` whole, at a quarter of the icon's size in its bottom-left corner: uncut, the arrow would be a speck. So `systemArt.aliasBadge` is the picture cut to the box of its opaque pixels, and `aliasBadgeBox` is that box. From the box `convertSource` writes one rule in the scheme layer for `.classicyDesktopIconAliasBadge`: `width` and `height` are the box's, and `left` and `bottom` its distance from the picture's left and bottom edges, each as `calc(var(--desktop-icon-size) * <pixels> / 32)`. Put one alias on the desktop of the check host's page (5.1) and confirm there that the arrow has the scheme's size and place. The four other badges are cut the same way, each to the box of its own opaque pixels, so that a package holds all five in one form. No rule is written for them and nothing is put on the check host's page: the core has no element that draws them. Their boxes are not kept: when the core draws one of these badges, the converter is run again with the rule that element needs. Every id no row took is then placed: an id inside `CONTROL_ART_RANGES` with no large form is Kaleidoscope 1 control art kept in an icon resource, goes to `report.controlArt` and is not registered; any other id gets one entry at `ownIconKey(id)`, built as a row of size 16 builds it, and a line in `report.own`. The three report lists are sorted by id, and `declared` holds one line for each row taken, with its id, its paths and its system art key or `null`. The package's own keys sit under a namespace no core key uses, as Windows 98 keeps its own leaves under `windows98.`; the written package's README lists them (4.2).
- [ ] **Step 5: Extend the registration test** — The Reference scheme has no system icon, so the jsdom test registers a second package: the setup converts a source built with `withIcons` (ids -3999 and -3993 in both sizes, -3994 and -12345 as `icl8`) through `scripts/convertTestIcons.ts`, a ten-line script that calls `convertSource` and `writePackage` into `.work/registration-icons`. `it("registers its icons under its id")`: the icon registry gives that package's image for `system.folders.directory`, with its small image, and Platinum's for `system.files.application`. `it("registers an icon on a new declaration")`: `system.folders.private` is the package's image under the package and the core's under Platinum. `it("registers its own keys")`: `kaleidoscope.icons.n12345` resolves under the package and to nothing under Platinum. `it("registers the Trash as system art")`. `it("registers a badge the core does not draw")`: the setup's source also holds -20786 as `icl8`; `resolveClassicyAsset("systemArt", "lockedBadge", <the package's id>)` is the package's image, under Platinum it is `undefined`, the registration logs no warning, and the rendered desktop holds no element whose image is that picture. `it("names only paths the core declares")`: every path of `ICON_TABLE` is a leaf of the core's `ClassicyIcons` or one of `system.trash.empty` and `system.trash.full`, and every `systemArt` of the table is a key the core's system art registry takes.
- [ ] **Step 6: Run them and see them pass** — Expected: PASS, in both projects. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts src/convert.test.ts && pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts test/registration`
- [ ] **Step 7: Commit** — Message: `feat(kaleidoscope): every icon a scheme holds, registered`. — `git add packages/kaleidoscope-converter/src/parts/icons.ts packages/kaleidoscope-converter/src/parts/icons.test.ts packages/kaleidoscope-converter/src/convert.ts packages/kaleidoscope-converter/src/convert.test.ts packages/kaleidoscope-converter/src/testing packages/kaleidoscope-converter/test/registration packages/kaleidoscope-converter/scripts/convertTestIcons.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/parts/icons.test.ts`

### 7.3: The Reference scheme, whole and strict

**Files:**
- Create: `packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Depends on:** 7.2, 5.3

**Interfaces:**
- Consumes: `convertKaleidoscopeScheme` with `strict: true`; every row of the part table.
- Produces: The test that pins what the tool makes of the fixture. Nothing later may weaken it without the owner.

- [ ] **Step 1: Write the test** — `it("converts the Reference scheme with --strict")`: the conversion resolves. `it("reports no part as approximate")`. `it("pins the parts it cannot check")`: the `unchecked` parts are exactly `bevel-button.large`, `tabs.large`, `tabs.small`, `tabs.pane`, `window.header`, `menu-bar`, `menu`, `menu.solo` and `popup-menu`, each with a reason. `it("pins the parts it does not convert")`: the `not-converted` parts are exactly `window.utility-untitled`, `window.utility-side`, `window.popup`, `window.utility-titled.grow-box`, `checkbox.alternate` and `dialog.colors`. `it("reports every other part as exact")`. `it("names every unused form from a row")`: each `unused` entry is `<part>#<form>` for a form in some row's `unused` map. `it("has a report entry for every row of the table")`. `it("registers the scheme's own icon under the package's key")`: `report.icons` is `{ declared: [], own: [{ id: -16455, key: "kaleidoscope.icons.n16455" }], controlArt: [] }`, and `index.js` registers an icon at that key. `it("writes only ASCII, scoped, unforced CSS")`: in the sheet's `reset` and `scheme` layers every rule starts with the quoted scope or is an `@keyframes` named with the id, and there is no `!important`.
- [ ] **Step 2: Run it** — Expected: PASS. If a part is approximate, the fault is in that part's model or rules: fix it there. If a part cannot be exact in CSS, stop and tell the owner which part, how many pixels differ and why; do not move it to another list in this test on your own. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/fixtureReport.test.ts`
- [ ] **Step 3: Run the whole pixel check, in Chromium and where installed in Firefox** — Expected: every part reported `exact` at 0 pixels different, the fills equal, the five gestures hold. Keep both outputs for the pull request. The Chromium run keeps every shot (`--keep`): the shots of the nine unchecked parts go to the owner with the hand-over, since no check vouches for how those parts look. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --keep && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --browser firefox`
- [ ] **Step 4: Commit** — Message: `test(kaleidoscope): the Reference scheme converts with --strict`. — `git add packages/kaleidoscope-converter/test/fixtureReport.test.ts`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec vitest run test/fixtureReport.test.ts`

## Phase 8: Wider checks, release wiring and documentation

### 8.1: The 18 example schemes

**Files:**
- Create: `packages/kaleidoscope-converter/scripts/checkSchemes.ts`
- Create: `packages/kaleidoscope-converter/scripts/schemes.lock.json`

**Depends on:** 7.3

**Interfaces:**
- Consumes: `convertKaleidoscopeScheme` from 4.3; Scriptoscope's repository at the commit `7154905b7d2f9f0f87ed58ccec81a371139d591e`, whose `themes/` directory has 18 scheme directories: 13 hold a `scheme.sit` only and 5 a `scheme.rsrc`.
- Produces: `check:schemes`, run as `node scripts/checkSchemes.ts [--only <name>]`: it downloads each scheme of the lock into `.work/schemes/<name>/` unless a file with the locked SHA-256 is already there, converts each without `strict`, and prints one line per scheme. It exits with 1 when a download does not match the lock or a conversion throws. `scripts/schemes.lock.json`: a list of `{ name, path, bytes, sha256 }`, sorted by name.

- [ ] **Step 1: Write the lock** — List `themes/` at the pinned commit (`gh api "repos/khawkins98/scriptoscope/git/trees/7154905b7d2f9f0f87ed58ccec81a371139d591e?recursive=1"`), take `scheme.rsrc` where a directory has one and `scheme.sit` where it does not, download each from `raw.githubusercontent.com` at that commit into a scratch directory of its own, and record its length and SHA-256. The lock has 18 entries, 13 of them `.sit`. No scheme file is committed: the lock holds names and digests only.
- [ ] **Step 2: Write the script** — It requests nothing but the lock's paths at the pinned commit, and treats every byte it downloads as data: it never runs or imports anything from `.work/schemes`. Each line: the scheme's name, whether its windows use Kaleidoscope's built-in frame, the count of parts per status, the count of icons on declarations, under the package's own keys and counted as control art, the pixels that differ in its approximate parts, and the seconds the conversion took. After the lines: the totals, and each `approximate` and `not-converted` reason with the number of schemes that have it.
- [ ] **Step 3: Run it** — Expected: 18 schemes converted, none thrown. Keep the output for the pull request. A thrown conversion is a bug in the tool: find the cause first, and add a test for it on a synthetic source in the section that owns the code; an example scheme is never copied into the tests. The spike found five schemes with the built-in frame and six whose document window has several fills on a side, so approximate window parts are expected in the first and none in the second. The icon counts show which ids of real schemes still have no declaration: list the ids that five or more schemes hold under their own keys, for the owner. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts`
- [ ] **Step 4: Commit** — Message: `test(kaleidoscope): the on-demand check of Scriptoscope's example schemes`. Confirm with `git status --short` that nothing under `.work` is staged. — `git add packages/kaleidoscope-converter/scripts/checkSchemes.ts packages/kaleidoscope-converter/scripts/schemes.lock.json`

**Validation:** `pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts --only crayon-os`

### 8.2: The build, the published files and a fresh host

**Files:**
- Create: `packages/kaleidoscope-converter/scripts/verifyDist.ts`
- Create: `packages/kaleidoscope-converter/scripts/checkHost.ts`
- Create: `packages/kaleidoscope-converter/README.md`
- Modify: `package.json`
- Test: `packages/kaleidoscope-converter/src/version.test.ts`

**Depends on:** 7.3

**Interfaces:**
- Consumes: The `build` script of 2.1; `compileInherited` from 2.5; `packages/create-classicy/scripts/checkTemplate.js` as the model for a host built from packed packages.
- Produces: A `build` that fails when `dist/` or the tarball is wrong, and is part of the root's `build:source`. `check:host`, run as `node scripts/checkHost.ts`: it packs the core and Platinum, converts the fixture, installs the three into a new Vite and React app in a temporary directory, and builds it.

- [ ] **Step 1: Write `verifyDist.ts`** — After the TypeScript build it fails, naming the reason, unless: `dist/cli.js`, `dist/index.js`, `dist/index.d.ts` and `dist/inherited.css` exist; `dist/inherited.css` equals `compileInherited()`; `dist/` has no `*.test.*` file and no `testing` directory; the list of `npm pack --dry-run --json` holds `bin/classicy-kaleidoscope-converter.js`, `vendor/stuffit-wasm/index.mjs`, `vendor/stuffit-wasm/dist/munbox.wasm`, `THIRD_PARTY_NOTICES`, `LICENSE` and `README.md`, and nothing under `test/`, `scripts/`, `src/` or `.work/`; `node bin/classicy-kaleidoscope-converter.js --version` prints `TOOL_VERSION`; and the built command converts the fixture with `--strict --report` and exits with 0.
- [ ] **Step 2: Build** — Expected: the build ends with no message from `verifyDist.ts`. The README the tarball needs is written in 8.4; until then create it with one line, so the list is whole. — `pnpm build:source && pnpm --filter @classicy/kaleidoscope-converter build`
- [ ] **Step 3: Add the package to the root's build** — In the root `package.json`, add `&& pnpm --filter @classicy/kaleidoscope-converter build` to `build:source`, after the Windows 98 package's build and before `pnpm verify:host-types`. Add to `src/version.test.ts`: `it("is built by the root's build:source")`, which reads the root manifest and looks for that text. CI's fifth check then builds the tool on every pull request. — `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/version.test.ts`
- [ ] **Step 4: Run the built command under the oldest Node versions it claims** — Expected: the same report under both as under Node 24. The spike ran Scriptoscope's compositors and the decoder under Node 20.11.1, so no failure is expected; if one appears, raise `engines.node` to the lowest version that works and say so in the README, instead of working around it. — `mise exec node@20.19.0 -- node packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc --report > /dev/null && mise exec node@22.12.0 -- node packages/kaleidoscope-converter/bin/classicy-kaleidoscope-converter.js packages/kaleidoscope-converter/test/fixtures/scriptoscope-reference/scheme.rsrc --report > /dev/null && echo both ran`
- [ ] **Step 5: Write and run `checkHost.ts`** — The host's entry imports the converted package's `index.js` and renders `<Classicy>`; its `vite.config` has the one setting every Classicy host needs (the Classicy packages left out of dependency pre-bundling) and nothing for the converted package. Expected: `vite build` succeeds and the built CSS or JavaScript holds the quoted scope of the converted id. The temporary directory is removed at the end, also after a failure. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkHost.ts`
- [ ] **Step 6: Commit** — Message: `build(kaleidoscope): check the built tool, its tarball and a fresh host`. — `git add packages/kaleidoscope-converter/scripts/verifyDist.ts packages/kaleidoscope-converter/scripts/checkHost.ts packages/kaleidoscope-converter/src/version.test.ts packages/kaleidoscope-converter/README.md package.json`

**Validation:** `pnpm build:source`

### 8.3: Release wiring

**Files:**
- Modify: `.github/workflows/push.yml`
- Modify: `bin/syncPackageVersions.ts`
- Modify: `bin/npm-bootstrap-trusted-publishing.sh`
- Test: `bin/syncPackageVersions.test.ts`
- Test: `bin/classicyReleaseWorkflow.test.ts`
- Test: `bin/npmBootstrapTrustedPublishing.test.ts`

**Depends on:** 8.2

**Interfaces:**
- Consumes: How `create-classicy` is released: its version step and its publish step in `push.yml`, its entry in `CLASSICY_LOCKSTEP_PACKAGE_DIRS`, and its lines in the bootstrap script.
- Produces: `@classicy/kaleidoscope-converter` set to the shared version and published by the same workflow run as the other packages.

- [ ] **Step 1: Extend the three tests first** — In each file, beside the assertion that names `create-classicy`, add the same assertion for the new package: `syncPackageVersions.test.ts`: `packages/kaleidoscope-converter` is a lockstep directory and `--check` reports it when its version differs; `classicyReleaseWorkflow.test.ts`: the workflow has a version step for the package (`npm pkg set version=... --prefix packages/kaleidoscope-converter`, committed as `ci: set @classicy/kaleidoscope-converter to $VERSION [skip ci]`), lists its directory in the `DIRS` of the trusted-publishing check, and has a publish step for it after the wait for the core on npm; `npmBootstrapTrustedPublishing.test.ts`: the script has a `first_release_for` case and a default manifest for it. Expected: FAIL in all three. — `pnpm exec vitest run bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`
- [ ] **Step 2: Make the three changes** — Copy `create-classicy`'s lines in each file and change the name and the directory; change nothing else in the workflow. The publish step runs the package's `prepack`, which builds it. Then run `pnpm sync:versions --check`. Expected: no difference reported. — `pnpm sync:versions --check`
- [ ] **Step 3: Run the tests and see them pass** — Expected: PASS. — `pnpm exec vitest run bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`
- [ ] **Step 4: Commit** — Message: `ci: release @classicy/kaleidoscope-converter with the other packages`. The package's first publication needs trusted publishing set up for its name on npm, which only the owner can do: note it for the pull request (see Next steps), and do not run the bootstrap script. — `git add .github/workflows/push.yml bin/syncPackageVersions.ts bin/npm-bootstrap-trusted-publishing.sh bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`

**Validation:** `pnpm exec vitest run bin/syncPackageVersions.test.ts bin/classicyReleaseWorkflow.test.ts bin/npmBootstrapTrustedPublishing.test.ts`

### 8.4: Documentation

**Files:**
- Create: `packages/kaleidoscope-converter/AGENTS.md`
- Create: `packages/kaleidoscope-converter/CLAUDE.md`
- Create: `docs/RELEASE-NOTES-4.8.md`
- Modify: `packages/kaleidoscope-converter/README.md`
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/APPEARANCE-PACKAGES.md`
- Modify: `docs/architecture/theming.md`
- Modify: `docs/architecture/overview.md`
- Modify: `docs/architecture/build.md`
- Modify: `docs/HOSTING.md`
- Modify: `docs/README.md`
- Modify: `docs/UPGRADING.md`
- Modify: `src/Appearance/ClassicyDocsStructure.repo.test.ts`
- Test: `src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Depends on:** 8.2

- [ ] **Step 1: Add the package to the documentation checks first** — In `ClassicyDocsStructure.repo.test.ts`, add `packages/kaleidoscope-converter/AGENTS.md` to the list of package guides and `packages/kaleidoscope-converter/README.md` to `READABLE_GUIDES`. Expected: FAIL, no such guide. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts`
- [ ] **Step 2: Write the package's README** — For a host author who has a scheme file and has never seen this repository. In this order: what the tool does, in two sentences; the command, with one example; what comes out and the one import line that loads it; the options, as the design's table; the report and its five statuses, with what `unchecked` means and what `--strict` fails on; what is not converted (windows Classicy has no kind for, cursors, fonts, sounds) and what is borrowed (a mixed bevel button takes the on art); the limits: exact at a device pixel ratio of 1, a stretched fill a browser samples differently, a window narrower than its frame's fixed pieces, Scriptoscope as the reference and not a Macintosh; a Content Security Policy needs an inline style element and `img-src data:`; convert again after an upgrade of Classicy to a new minor version; whose the art is, and that a converted package is private for that reason; the Node versions; the third-party notices. It follows the rules the readable-guide checks enforce. It also says where a scheme's icons go: every icon is registered, on the system's declaration for its kind or under the package's own key `kaleidoscope.icons.<n or p><digits>`, which the report and the written package's README list; control art kept in icon resources is not an icon and is not registered.
- [ ] **Step 3: Write the package's AGENTS.md and CLAUDE.md** — `CLAUDE.md` imports `AGENTS.md`, as the other packages' do. `AGENTS.md`: the seven stages and the module of each; the part table's place (`src/parts.ts` and `src/parts/`) and how to add a row; the three sub-layers and what belongs in a reset; the rule that a model's drawing is what the page draws, proved by the fills page; the commands (the two vitest projects, `build`, `check:pixels`, `check:schemes`, `check:host`, the leak finder); the pins that change together (`SCRIPTOSCOPE_VERSION` with the dependency, the commit with the digests of `vendor/` and the fixture); that `vendor/` and the fixture are never edited; that no example scheme is ever committed. It names `ICON_TABLE` too: how to add a row, and that a new declaration in the core comes first, with its art from Mac OS 8.5's files and never from a scheme.
- [ ] **Step 4: Update the repository's own documents** — Root `AGENTS.md`: the count of packages (six), a row in the package table, the commands for the package's tests, build and three checks. Root `README.md`: a row in Packages. `docs/APPEARANCE-PACKAGES.md`: a section, "Converting a Kaleidoscope scheme", with the command, what the package it writes is, and a link to the tool's README; name Kaleidoscope and Mac OS only where the fact is theirs. `docs/architecture/theming.md`: the `inherited`, `reset` and `scheme` sub-layers of a converted package's sheet and why a higher sub-layer needs no `!important`. `docs/architecture/overview.md` and `build.md`: the sixth package, its place in `build:source`, its two test projects, its on-demand checks. `docs/HOSTING.md`: one line on `img-src data:` for a converted package. `docs/README.md`: the new guide. Write American English.
- [ ] **Step 5: Write the release notes** — `docs/RELEASE-NOTES-4.8.md`, in the form of `docs/RELEASE-NOTES-4.0.md`, and a row in the table of `docs/UPGRADING.md`: the new package and its command; `layout.window.resizeOffset`, with the statement that a package that does not set it is unchanged; the new system icon declarations by group, with the statement that a package which registers none of them draws the default package's picture, and that System 7 and Windows 98 reuse their generic icons for them; nothing to do for an existing host. The file is named for the minor version the owner releases this in: if that is not 4.8, rename it before the merge.
- [ ] **Step 6: Run the documentation checks and the linter** — Expected: PASS, and no Biome finding in the files touched. — `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts && pnpm exec biome check packages/kaleidoscope-converter docs AGENTS.md README.md`
- [ ] **Step 7: Commit** — Message: `docs: the Kaleidoscope scheme converter`. — `git add packages/kaleidoscope-converter/README.md packages/kaleidoscope-converter/AGENTS.md packages/kaleidoscope-converter/CLAUDE.md AGENTS.md README.md docs/APPEARANCE-PACKAGES.md docs/architecture/theming.md docs/architecture/overview.md docs/architecture/build.md docs/HOSTING.md docs/README.md docs/UPGRADING.md docs/RELEASE-NOTES-4.8.md src/Appearance/ClassicyDocsStructure.repo.test.ts`

**Validation:** `pnpm exec vitest run src/Appearance/ClassicyDocsStructure.repo.test.ts src/Appearance/ClassicyAppearanceDocs.repo.test.ts`

### 8.5: Verification, the requests to Scriptoscope and delivery

**Depends on:** 8.1, 8.3, 8.4

- [ ] **Step 1: Run CI's five checks** — Expected: each ends without an error. Biome is run on the paths this branch touched, not on the whole repository, whose formatting has drifted elsewhere. — `pnpm exec biome check packages/kaleidoscope-converter src/SystemFolder/SystemResources/Window src/Appearance bin docs && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test && pnpm build:source && pnpm --filter classicy-example build`
- [ ] **Step 2: Run the three on-demand checks once more, from a clean build** — Expected: the pixel check with 0 pixels different for every exact part; 18 schemes converted; the fresh host built. Keep the three outputs. — `nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkSchemes.ts && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkHost.ts`
- [ ] **Step 3: Draft the three requests** — In `packages/kaleidoscope-converter/.work/scriptoscope-requests.md`, which git ignores, one short issue text each, for the owner to send to Scriptoscope's author under the owner's name: publish the StuffIt decoder on npm, or decode `.sit` under Node in the published build; export `composeProceduralFrameChrome` with a title width the caller gives; and let the compositors that need a browser run without one and take a width from the caller: the check box, the radio button, a labeled tab and push button, the header surface, and a scheme-driven menu and pop-up button. Each says what the converter does today without it. Post nothing, and name no person with an `@`.
- [ ] **Step 4: Ask for the final review** — One reviewer on the whole branch against the design `0025-azx` and this plan, told to change nothing and to run no command that alters git or deletes files. Fix what it finds that is real; each fix gets its test.
- [ ] **Step 5: Hand over** — Tell the owner: the branch and its commits, the results of the three on-demand checks, the list of `unchecked` and `not-converted` parts of the fixture, the drafts' path, and the two things only the owner can do (Next steps). Push and open the pull request only when the owner says so; never merge it. Include the kept shots of the unchecked parts, under `packages/kaleidoscope-converter/.work/pixels/out`.

**Validation:** `pnpm test && pnpm build:source`

## Acceptance Criteria

- [ ] CI's five checks pass on the branch: `pnpm lint`, `pnpm exec tsc --noEmit -p .`, `pnpm storybook:typecheck`, `pnpm test`, and `pnpm build:source && pnpm --filter classicy-example build`.
- [ ] With `layout.window.resizeOffset` absent, every resize test that existed before this work passes unchanged, and Platinum, System 7 and Windows 98 do not set the key.
- [ ] The Reference scheme converts with `--strict` and exit code 0. `test/fixtureReport.test.ts` holds the `unchecked` and `not-converted` lists this plan gives, or a list the owner agreed to.
- [ ] `check:pixels` in Chromium: every part reported `exact` shows 0 different pixels, the fills are equal, and the five gestures hold, among them a grow by (45, 31) that lands exactly. The Firefox result is reported where Firefox is installed.
- [ ] `check:schemes`: each of the 18 schemes matches its locked SHA-256 and converts without a throw; the counts per scheme are kept for the pull request.
- [ ] `check:host`: a new Vite app with the packed core, the packed Platinum package and a converted package builds.
- [ ] A converted package's sheet is one `@layer classicy.package` block with the three sub-layers in order, every rule scoped, no `!important` and ASCII only; the same input gives the same bytes twice.
- [ ] The built command runs under Node 20.19.0 and under Node 22.12.0.
- [ ] The package's tarball holds `bin`, `dist` with `inherited.css`, `vendor`, `README.md`, `LICENSE` and `THIRD_PARTY_NOTICES`, and no fixture, test or script.
- [ ] The documentation named in 1.3, 1.6, 1.7 and 8.4 is written and the two documentation checks pass.
- [ ] The three request drafts exist in `packages/kaleidoscope-converter/.work/scriptoscope-requests.md`, which git ignores, and nothing was posted.
- [ ] Every declaration added to the core's icon tree has a file equal byte for byte to its reference copy under Platinum's `resources/mac-os-8.5-icons/`, and a decision in System 7's and in Windows 98's inventory; the asset tests of the core and of the three Appearance Packages pass.
- [ ] A converted package registers every icon its scheme holds: `report.icons` places each icon id once, on a declaration, under `kaleidoscope.icons`, or as control art that is not registered.
- [ ] Storybook's page "Appearance/Icons" lists every icon key with the picture each of the three shipped packages draws, and says for each whether the package supplies it or the default package does.
- [ ] In an inactive window a converted package draws the scheme's inactive progress bar, disclosure triangles and tab pane, and a disclosure triangle steps through the scheme's frames when it is clicked and not when it is first drawn.
- [ ] A scheme's alias badge shows on a desktop alias at the scheme's size and place.
- [ ] A scheme's shared, mounted, locked and script badges are registered as system art under its package, nothing draws them, and the package's README says so; Platinum, System 7 and Windows 98 register none of the four.
- [ ] The diff holds no scheme file but the Reference fixture, no converted package, no art cut from a scheme, no disk image and no resource dump.

## Self-Review

| Requirement | Delivered by |
|---|---|
| One Appearance Package per scheme, written as a private npm package with its art inlined | 4.2, Steps 1 and 3 |
| The whole scheme: every window kind, the controls, the menus, the pattern and the icons | 5.2, 5.3, 6.2 to 6.7, 7.1 and 7.2 |
| A new workspace package released at the shared version | 2.1, Step 2; 8.3, Step 2 |
| A part that cannot be exact is drawn from the scheme's own art and listed in the report | 3.5, Step 3; 4.1, Step 3; 6.1, Step 4 |
| The core's optional resize key, absent meaning today's inset | 1.1, Step 3; 1.2, Steps 3 and 4 |
| The Reference scheme committed as the fixture; the 18 examples fetched on demand at a pinned commit | 2.2, Step 3; 8.1, Steps 1 and 2 |
| The StuffIt decoder bundled with its two MIT notices | 2.2, Steps 3 and 4; 8.2, Step 1 |
| Scriptoscope's compositors are the reference; a part falls back to its own art and slice record | 3.1, Step 3; 6.1, Step 4; 6.6, Step 3; 6.7, Step 3 |
| Three sub-layers in one `@layer classicy.package` block | 2.5, Step 3; 2.6, Step 3 |
| Platinum's rules compiled once under a placeholder, pinned by a test | 2.5, Steps 1 and 3 |
| Every part reported with a status, and `--strict` failing on an approximate part | 4.1, Step 3; 4.3, Step 4; 4.4, Step 5; 7.3, Step 1 |
| A part the scheme has no art for keeps Platinum's look | 4.3, Step 4; 6.2, Step 1 |
| Scriptoscope pinned to an exact version | 2.1, Step 2 |
| The package's name, directory and command | 2.1, Step 2; 4.4, Step 5 |
| A converted package has one theme | 4.2, Step 3; 7.1, Step 3 |
| A built-in frame keeps Platinum's frame in the scheme's colors and is reported as approximate | 3.5, Step 3; 3.6, Step 3; 7.1, Step 3 |
| The browser check and the 18-scheme check run on demand, not in CI | 5.1, Step 4; 8.1, Step 2; 8.2, Step 5 |
| Requests to Scriptoscope's author are drafted and none is posted | 8.5, Step 3 |
| The command's options: `--out`, `--id`, `--name`, `--entry`, `--strict`, `--force`, `--report` | 4.4, Steps 2 and 5 |
| The conversion exported as a function | 4.3, Step 4 |
| The seven stages, each a module with its own tests | 2.4, 4.1, 3.1, 3.2, 3.4, 4.2 and 4.4 |
| The part table with each row's selectors | Architecture; 4.1, Step 3; 6.2 to 6.7, Step 1 |
| Forms Classicy does not draw are listed as unused | 4.1, Step 3; 6.4 and 6.7, Step 1; 6.6, Step 4 |
| Text on a converted part takes the element's sampled text color | 6.1, Step 2; 6.2, Step 1 |
| The frame model: lead and trail runs, four fill modes, several fills on a side, the title group, the boxes, padding and collapsed insets | 3.2, Steps 4 and 5; 3.3, Step 3; 3.6, Step 3 |
| A side that does not fit keeps its runs and tiles its middle | 3.5, Step 3 |
| Plain percentages where a browser has no CSS `round()` | 3.6, Step 3 |
| A sprite sets the theme knob for its part's size | 6.4, Step 3; 6.5, Step 1; 7.1, Step 3 |
| A state the scheme lacks takes its nearest art and is approximate | 6.1, Step 2; 6.2, Step 1 |
| The theme: header colors, wallpaper and measurements | 7.1, Step 3 |
| Icons: the id table, the 32-pixel form with the 16-pixel form as its small image, and the package's own key for an id with no row | 7.2, Steps 3 and 4 |
| The alias badge is cut to its opaque box and the badge element sized to it | 7.2, Steps 1 and 4 |
| The four other badges are registered as system art and drawn by nothing | 1.8, Steps 1 and 3; 7.2, Steps 1, 3 and 5; 4.2, Step 1 |
| Storybook lists the icons each package draws | 1.7, Steps 4 and 6 |
| The inactive progress bar, triangles and tab pane are drawn in an inactive window | 6.3, 6.5 and 6.6, Step 1 |
| A disclosure triangle steps through the scheme's frames | 6.3, Steps 1 and 3 |
| Every icon a scheme holds is exported and registered | 7.2, Steps 1 and 4; 7.3, Step 1 |
| A declaration in the core for each kind of system icon that had none, with Mac OS 8.5's own picture | 1.4, Step 4; 1.5, Steps 3 to 6 |
| System 7 and Windows 98 decide each new key | 1.5, Steps 7 and 8 |
| The Application menu's grip is drawn from the scheme | 6.7, Steps 1 and 3 |
| The written files: `package.json`, `index.js`, `index.d.ts`, `styles.js`, `art/`, `report.json` and `README.md` | 4.2, Step 3 |
| The report lists the versions, the file's SHA-256 and where each icon id went | 4.1, Step 3; 4.3, Step 1; 7.2, Step 4 |
| Workspace wiring, the build and the check of `dist/` | 2.1, Step 3; 8.2, Steps 1 to 3 |
| Release wiring | 8.3, Step 2 |
| Third-party notices, and the fixture's own notice | 2.2, Step 4 |
| Documentation | 1.3, Steps 1 and 2; 1.6, Step 1; 1.7, Step 7; 8.4, Steps 2 to 5 |
| Error: the file is not a scheme, or is an archive without one | 2.4, Step 2; 4.4, Step 2 |
| Error: an archive with several schemes asks for `--entry` | 2.4, Step 2; 4.4, Step 2 |
| Error: the output exists, and `--force` replaces it only when the new one is whole | 4.4, Steps 1 and 4 |
| Error: an invalid or reserved id is refused before any work | 4.3, Steps 1 and 3 |
| Error: a compositor throws and the conversion goes on | 6.1, Step 1; 6.2, Step 1 |
| Error: a part that cannot be converted at all is reported with the reason | 4.1, Step 1; 4.3, Step 1 |
| Error: a failure while writing leaves the target as it was | 4.4, Step 1 |
| Edge: odd window widths and the half-pixel rule | 3.2, Step 2; 3.6, Step 1 |
| Edge: a window smaller than its frame's fixed runs | 3.6, Step 3 |
| Edge: an icon with no 8-bit form or no mask | 7.2, Step 1 |
| Edge: a 16-pixel picture alone never fills a 32-pixel declaration | 7.2, Step 1 |
| Edge: control art kept in icon resources is counted and not registered | 7.2, Step 1 |
| Edge: an icon Mac OS 8.5 does not hold gets no declaration | 1.5, Steps 4 and 5; 7.2, Step 3 |
| Edge: a name an id cannot hold | 4.3, Step 1 |
| Security: size caps on the file and on each decoded image | 2.3, Step 1; 2.4, Step 2 |
| Security: the name written with `JSON.stringify`, the art encoded again, and nothing written outside the target | 4.2, Step 1; 2.6, Step 3; 4.4, Step 1 |
| Security: each downloaded scheme compared with a committed SHA-256 | 8.1, Step 1 |
| Test: the fixture converts with `--strict` | 7.3, Step 1 |
| Test: the written package registers under jsdom and passes the schemas | 4.5, Step 2; 7.1, Step 4; 7.2, Step 4 |
| Test: a MacBinary file built around the fixture | 2.4, Steps 1 and 2 |
| Test: pixels in a browser, the five gestures, and Firefox where installed | 5.1, Steps 4 and 6; 7.3, Step 3 |
| Test: a fresh host built from packed packages | 8.2, Step 5 |
| The oldest supported Node versions, which the design left to this plan | 2.1, Step 2; 8.2, Step 4 |

**Placeholder scan:** Every step was read for "TBD", "TODO", "as appropriate", "handle edge cases", "similar to" and for a step with no checkable result: none found. Three kinds of step tell the implementer to read a fact from the running page before writing a rule: the modal reset list (5.2), each control's reset (6.2 to 6.7, Step 5 or 6) and the icon view's background (6.6, Step 4). Each names the tool that gives the answer (`findLeaks.ts`, the host page) and says what to do with each outcome. A fourth kind reads a fact from Mac OS 8.5's disk: which of the 55 icons it holds and what each shows (1.5, Steps 3 to 5), with the script that answers and what to do with a missing or a wrong picture. Types were compared across sections: every name a section consumes is produced by an earlier one, and `ConvertPart` returns `Converted | Promise<Converted>` everywhere because Scriptoscope's control compositors return promises.
**Residual risk:** Twelve risks remain.

- **Length.** The plan is about four and a half times as long as its design. It holds no function bodies: the length is test names with their assertions, selectors, resource ids and measured sizes, for 42 sections. A reader who finds a step that only restates its test may shorten it.
- **Unchecked parts.** Menus, the pop-up button, tabs, the tab pane, the window header band and the large bevel button are converted without a reference drawing, and `--strict` lets them pass. The browser check proves the page draws the model, not that the model is what Kaleidoscope drew, so a scheme can pass `--strict` while one of these parts looks wrong. Until the owner rules otherwise, the guard is a person: 7.3 keeps the shots of these parts for the hand-over.
- **The pop-up button's forms.** In the schemes read, ids -8208 to -8200 carry no label. Their meaning here follows the order every other group has (inactive, normal, pressed) and the three art sizes; the controls page shows whether it is right.
- **Stretched fills.** A stretched fill with a period over one pixel can differ from Scriptoscope's drawing at some lengths, because a browser samples at pixel centers. Such a part is `approximate`, and the Reference scheme has none, so the first real case will come from the 18-scheme check.
- **Layout facts confirmed only in the page.** The grow box's place, the padding a browser gives the progress bar's pseudo-elements, the heights of the two tab sizes and which element paints the icon view are read from the running host, not from the source. Each has a step that checks it.
- **A window smaller than its frame.** No theme knob sets a window's smallest size: the core writes an inline minimum on a window that can be resized, and it wins. The converted rules set `min-width` for the kinds that cannot be resized; a resizable window narrower than its two runs draws them overlapped.
- **Icons.** The fixture has one icon, which no row names, so the icon tests use synthetic icons and the 18-scheme check is the first to convert real ones. What each of the 55 new rows stands for was read from the names and pictures in the example schemes; 1.5 reads each against Mac OS 8.5's own picture, and a row that does not match is left out and reported.
- **Mac OS 8.5's disk.** The repository says where its 48 reference icons came from but holds no script that fetched the image, and the site may serve it differently now. If the image cannot be had, 1.5 stops for the owner, and 7.2 then has no rows of its third kind until it is.
- **The weight of the new art.** The core inlines every picture of its icon tree, so up to 55 more, roughly 75 KB of PNG at the size of today's files and a third more once inlined, reach every host, whichever package it loads. 1.5 measures it. Registering the pictures from the Platinum package alone would spare the other hosts, but the declarations would then have no default picture in the core.
- **The new names.** 55 keys become public API of the core, and two inventories and three packages' tests follow them from then on. A rename after the merge is a breaking change, so the owner reads the list before 1.5 starts.
- **`main` moves.** On 2026-12-29 the plan was checked against `main` at `e4d8e4074` (4.7.7): every file a section changes is there, none it creates is, and every class, custom property and core identifier it names is there. Sections 6.2, 6.6 and 6.7 were then corrected for pull requests 419 and 420. If `main` has moved when a section of phase 6 starts, read Platinum's sheet for that control first: those sections follow Platinum's rules most closely.
- **Phase 8 and the release.** The release workflow publishes the new package only after npm knows it, which needs the owner's trusted-publishing setup before the merge.

## Next Steps

1. To start: read design `0025-azx`, then Constraints, then section 1.1. Run the sections one at a time in the plan's order: they share one worktree and one branch, and that order satisfies every dependency. A section is done when its validation passes, its commit holds only its files, and its story's acceptance criteria are checked.
2. The owner decides four things, each before the section named: the 55 key names (before 1.5), whether `--strict` fails on an `unchecked` part (before 4.3; until then this plan's answer, no, stands), npm trusted publishing (before the merge), and the three requests to Scriptoscope's author (after 8.5). Sections 1.1 to 1.4 and 2.1 to 4.2 need none of them.
3. Owner, before work starts on 1.5: read the 55 keys of 1.4, Step 4. They become public API of the core's icon tree, and the pictures behind them are Mac OS 8.5's.
4. Owner, before work starts on 4.3: decide whether `--strict` also fails on an `unchecked` part. This plan lets such a part pass, because Scriptoscope 0.11.0 cannot draw nine parts of any scheme and `--strict` would then fail for every scheme, the fixture included. If the answer is yes, three places change: the strict rule in 4.3 (Step 4), the exit code text in 4.4, and 7.3, whose fixture test can then no longer convert with `--strict` and pins the report instead.
5. Owner, before the merge: set up npm trusted publishing for `@classicy/kaleidoscope-converter`. Section 8.3 adds the package to the bootstrap script, but only the owner runs it.
6. Owner: release this as a minor version, and rename `docs/RELEASE-NOTES-4.8.md` if the minor released is another.
7. Owner: send, change or drop the three requests drafted in `packages/kaleidoscope-converter/.work/scriptoscope-requests.md`.
8. Each section has a story, created on 2026-12-29: `0267-nmt` (section 1.1) to `0309-syw` (section 8.5), in the plan's order. A story's title starts with its section's number ("Kaleidoscope 6.2: ..."), all 43 carry the tag `kaleidoscope`, and each is linked to its section and depends on the stories of the sections its section depends on. Move a story and its section together as work goes on, so progress shows outside this plan. A section added later gets a story the same way.
9. After the merge: when Scriptoscope exports the built-in frame's function or a compositor that runs without a browser, a short plan moves the parts concerned from `approximate` or `unchecked` to checked.
10. After the merge: System 7's and Windows 98's own pictures for the new keys (this plan has them reuse a generic icon), each a story of its own.
11. Draft design `0027-oi2` holds the parts a scheme has and the core lacks, which the owner approved on 2026-12-29: the side-titled utility window, the pop-up window, small scroll bars, double-headed scroll bars and the alternate zoom box. When the core has one of them, a short plan adds its rows to the part table here; until then this plan reports them as it did.
12. Story `0266-u86` holds the nine small signs (sort order, grid, keep arranged, padlocks, arrows, help) for a later update, as the owner asked on 2026-12-29.
13. The four other badges stay registered and not drawn (1.8 and 7.2), the locked badge too: the owner's rulings of 2026-12-29. Drawing one belongs to the design of the feature that gives it a state, or, for the lock, to a design that says which locks count.
