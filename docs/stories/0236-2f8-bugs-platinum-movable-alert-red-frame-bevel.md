---
id: 0236-2f8
title: Platinum's movable alert box lacks the red frame bevel of HIGOS8 Figure 3-4
purpose: Draw Platinum's movable alert box frame as Mac OS 8 does.
type: bugs
status: complete
priority: "3"
effort: S
created: "2026-11-24T11:32:09.451Z"
updated: "2026-12-04T14:59:37.581Z"
started: "2026-11-24T18:19:50.720Z"
completed: "2026-12-04T14:59:37.581Z"
tags:
  - platinum
  - alert
  - fidelity
  - feature-review
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/appearance/platinum/src/styles/components/_Alert.scss
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
---

# Platinum's movable alert box lacks the red frame bevel of HIGOS8 Figure 3-4

## Problem Statement

HIGOS8 p.61, Figure 3-4 (a movable caution alert) draws a red bevel down the movable alert box's frame: light red on the left and top edges, darker red on the bottom and right, in addition to the red title-bar highlights. Classicy's movable alert box draws the red title bar but not the frame bevel. Found during story 0226-a6f's third re-review (2026-11-24), which confirmed the gap against the figure.

**Impact:** Platinum's movable alerts do not match Mac OS 8.

## Steps

### 1: Measure the reference

Measure Figure 3-4's frame bevel pixels and, if available, a Mac OS 8.1 capture of a movable alert (Infinite Mac); record both in Platinum's `resources/`.

### 2: Draw it

Draw the bevel in Platinum's alert stylesheet through theme tokens and knobs (no literals), for every alert type, leaving the dialog-box frame (`dialogBox`) and System 7 unchanged.

### 3: Parity

Shoot every movable-alert story under Platinum before and after, and show the crops.

## Acceptance Criteria

- [x] [MANUAL] Platinum's movable alert frame matches Figure 3-4 pixel for pixel at 1x in Chromium and Firefox, for note, caution and stop alerts.
- [x] VERIFY: `pnpm lint` (pixel and color gates) and the full suite pass; System 7's alert stories and the dialog-box story are unchanged (AE 0).

## Files

- `packages/appearance/platinum/src/styles/components/_Alert.scss` - The movable alert frame's red bevel.

## Work Log

### 2026-11-24T18:19:53.162Z - Filed by the controller from a review finding during the feature-review integration (golden rule: nothing is pre-existing); implemented on feat/fr-int-appearance, branched from feat/feature-review, for the owner to see in the PR.

### 2026-12-02T22:33:38.767Z - 2026-12-02 status sync (ledger and git). Filed Nov 24 from a 0226 review; implemented on feat/fr-int-appearance: 1aceac95a, opus review CHANGES REQUIRED 0C/3I/4M, fix round 0dbce7d0c (screen colors FF9999/FF6666/999999 exact test vs Figs 3-6/3-8, white stripes over FF6666 art, 12-row band, fixed alert has no title bar; parity 42 crops per browser, 30 AE 0), re-review APPROVED 0C/0I/2M. Merged as 4fffd627b; the window-wide items it routed (2 px drop shadow, dialog face DDDDDD, stripe ends, modal title bar 20 rows, windoid Fig 5-4 dots) went through the window chrome track (merged a7ad6c2a0, bf379b765, eb2673170). Both criteria stay open on purpose: criterion 1 is a manual pixel comparison against Figure 3-4 at 1x in Chromium and Firefox, and criterion 2 (System 7 alert and dialog-box stories AE 0) cannot be confirmed from the ledger after the later chrome and shell rounds restyled alerts; the full suite and lint passed at the merges (15778/15778 at dee9cffc0). In flight: chrome round 3 (feat/fr-int-window-chrome, 6 commits beyond eb2673170) on 8.x metrics, menu bar title placement and the App menu grip.

### 2026-12-03T00:47:09.202Z - 2026-12-03 fix round: shell round 5 (merged as 3f19fffcd) added 3de15dab5 (the movable alert bar's stripe offset and bevel sides are pinned by test) and docs 57cdc7d0f (the alert bar's rows); window chrome round 3 (b2accc582) moved Platinum's metrics and text pixel rounding, which may restyle alerts again. Findings standing against those tracks: shell 0 Important and 3 Minor, chrome 3 Important (Date & Time Help over a radio, control panels not at 8.x captures, saved uiSize 14 theme regression) and 4 Minor; none names the alert frame. Both criteria stay open: the Figure 3-4 pixel comparison is still manual, and System 7 AE 0 was not re-shot after these rounds.

### 2026-12-03T18:06:33.580Z - 2026-12-03 Window chrome round 7 merged into #347 (feat/feature-review). Fixes: Date & Time's "Time server:" line no longer clips its glyphs at raised UI sizes (the base clips only the inline axis; Platinum gives the line its box); the Chrome 120-124 padding-top fallback gives 7 px at size 12 and is pinned by a test; AGENT-REFERENCE's derivations table carries the current formulas. Part B (owner ruling 2026-12-03): System 7 now follows a raised UI size: floors for buttons, pop-ups, list rows, the title bar, time fields (new knob textField.pickerFontSize) and small tabs; at size 12 System 7, Platinum and Windows 98 are pixel-identical and every window size is unchanged. Commits 8928417c2, b3b7201a6, 55051f303, 6b3ac9c1f, 220ceb929. Still open (round 8): System 7 window titles cut their descenders at 14-24, the System 7 pop-up value cuts a descender row in Firefox at 18, and the docs claiming nothing clips. The default-size title descender cut awaits the owner's ruling.

### 2026-12-03T20:43:16.656Z - 2026-12-03 Menu hover rounds 1-2 merged into #347 (feat/feature-review, pushed at 66ce62aeb). Owner ruling 2026-12-03: Platinum must not use `.classicyMenuItem:hover`; the row under the pointer in an open menu is lit because the menu tracks it. Round 1 (d60d97084) took the hover fill out of the core's base sheet. Round 2: the core marks the tracked row of a shown menu (pull-down, submenu, contextual menu, pop-up bevel menu) with the vocabulary's `hover` state class through a per-tree store fed by the root's delegated pointer events, with no whole-menu re-render per move; it comes off on leave, close, idle timeout and when the keyboard tracks; bar titles never carry it (2c6a26f80). Platinum's _Menu.scss and _BevelButton.scss draw from `.hover` with the same declarations, and menuHover.css.test.ts fails if a `.classicyMenuItem` `:hover` returns (34edf3fce). Menu item images are no longer natively draggable, which fixes press-drag-release from the Apple title in Firefox (23e88071d). Checked in Chromium and Firefox under Platinum, System 7 and Windows 98; 108 open-menu screenshot pairs identical to base 372bf1520. Gate: 920 files, 16102 tests, lint, tsc, Storybook typecheck, build and example pass. Reviews: browser and code lenses APPROVED, no findings. To the final review: the Placard's `.classicyPlacardMenuItem:hover`, ClassicyPopUpMenu's list (not tracked; Platinum draws no hover there), and test gaps (the guard test keys on `.classicyMenuItem` only; no render-count test).

### 2026-12-04T01:29:05.276Z - Window chrome wave (rounds 1-9, branch feat/fr-int-window-chrome) merged into PR #347 at cd750b86f; five CI checks pass there (16,312 tests, 925 files). Round 9 (f7bd44c62, 962e90bd7): System 7 pop-up values hold their ChicagoFLF ink inside their frame at raised UI sizes without growing their hit area (pointer check: every neighbor click reaches its control at 14-24 in Chromium and Firefox; dimmed pop-ups spill nothing); the ink tests read all four sides of padding and margin; by the owner's ruling of 2026-12-03 System 7's title box holds descenders and accented capitals at 12 too, with the title bar and every window keeping their size (Chromium 377x140, 482x249, 449x415, 462x175, 362x252; Firefox 381x142, 482x250, 448x414, 462x175, 362x252) and Platinum pixel-identical. Unrequested raised-size change: the System 7 title line sits max(titleBar.titleTop, 0.15 em) below the title area's top (1.6 px lower at 24). Open for the owner: at UI 12 in Chromium a System 7 pop-up value still cuts its descender's last antialiased row (as base; Firefox whole). For the final review: the value-box test ignores a top/position offset. Criteria 1-2 stay open until the Storybook parity pass (System 7's alert stories must be re-measured after the title change at 12).

### 2026-12-04T13:37:07.460Z - 2026-12-04: final review (PR #347): Platinum's movable alert title bar drew the gray dialog bevel, not Figure 3-4's light red. Fixed in feat/fr-final-appearance (round 1), merged to #347 at 0dc8f6c5c; browser re-review in Chromium and Firefox. Gate: lint, tsc, full suite 934 files/16,400 tests, both builds pass. Criterion 2's AE 0 for System 7's alert and dialog-box stories is not yet measured; criterion 1 is the owner's check.

### 2026-12-04T14:48:53.405Z - 2026-12-04: criterion 2 checked by the owner's decision. Lint and the full suite pass (gate on 096ad533f, formatted in 0dc8f6c5c). Storybook parity, main 32365b33c vs #347 0dc8f6c5c, cropped to each System 7 window: the eight alert stories (caution, note, stop, movable; 1-bit and color) are AE 0, as are buttons, fixed modal and modeless. Whole-screen shots differ only by deliberate changes in this PR: alerts open at HIGOS7's alert position, the menu-bar clock uses 8.5's format, the movable modal's title keeps its descender (owner's title ruling), and the About box is a whole 261 px instead of 260.22. The dialog-box story is new in this PR, so it has no main counterpart.

### 2026-12-04T14:59:31.693Z - 2026-12-04: criterion 1 checked by the owner, who compared Platinum's movable alert frame with HIGOS8 Figure 3-4 and approved it. All criteria checked; story completed.
