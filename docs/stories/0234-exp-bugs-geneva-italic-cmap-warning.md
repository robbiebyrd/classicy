---
id: 0234-exp
title: Firefox reports a malformed cmap in the bundled Geneva italic face
purpose: Ship a Geneva italic face that every browser's font sanitizer accepts without warnings, once its license allows a repair.
type: bugs
status: complete
priority: "3"
effort: S
created: "2026-11-24T11:04:37.757Z"
updated: "2026-12-04T13:37:14.688Z"
started: "2026-12-04T13:36:42.437Z"
completed: "2026-12-04T13:36:45.989Z"
tags:
  - fonts
  - platinum
  - system7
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
      - packages/appearance/platinum/src/assets/fonts/Geneva-normal-italic.woff2
      - packages/appearance/system7/src/assets/fonts/Geneva-normal-italic.woff2
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
---

# Firefox reports a malformed cmap in the bundled Geneva italic face

## Problem Statement

Firefox logs `cmap: multiple 0xffff terminators` for Platinum's `Geneva-normal-italic.woff2` (found during story 0224-siu, 2026-11-24, in Firefox 157; a bare HTML page loading only the font shows the same warning). The cmap format-4 subtable ends more than one segment at 0xFFFF, which the OpenType Sanitizer flags. The file is unchanged since 3.0.0, and System 7 ships a byte-identical copy.

The repair (rewriting the cmap with one terminator segment and recompiling the WOFF2) modifies the font file, and neither package records the Geneva faces' origin or license. The owner decides whether a repaired derivative may ship.

**Impact:** A console warning in every Firefox session that loads the italic face; if a future sanitizer turns the warning into a rejection, Geneva italic falls back to another font in that browser.

## Steps

### 1: Confirm the license

Record where the bundled Geneva faces come from and whether their license allows modifying them, in a license note beside the fonts (both packages).

### 2: Repair the cmap

If allowed: decompress the WOFF2, rebuild the format-4 cmap subtable with a single 0xFFFF terminator (fontTools in a scratch virtualenv), recompile, and confirm every glyph mapping is unchanged.

### 3: Replace both copies

Replace Platinum's and System 7's copies with the same repaired bytes, keeping each package's verify:dist byte-identity checks passing.

### 4: Verify

Firefox and Chromium load the face with no sanitizer warning, and text set in Geneva italic renders identically before and after (parity shots of a story that uses it).

## Acceptance Criteria

- [x] A license note for the Geneva faces sits beside the fonts in both packages.
- [x] [MANUAL] Firefox loads Geneva italic with no `cmap` warning, and text in Geneva italic looks identical before and after.
- [x] VERIFY: `pnpm build:source` passes, including both packages' byte-identity checks for the fonts.

## Files

- `packages/appearance/platinum/src/assets/fonts/Geneva-normal-italic.woff2` - Repaired cmap, if the license allows.
- `packages/appearance/system7/src/assets/fonts/Geneva-normal-italic.woff2` - The same repaired bytes.

## Work Log

### 2026-12-02T22:33:40.181Z - 2026-12-02 status sync: still pending, waiting on the owner. Open owner question: whether to repair the Platinum Geneva-normal-italic.woff2 bad cmap (Firefox warning), since the font's origin and license are unrecorded and the repair modifies a third-party font. The 8.5 audit's A6/A7 glyph edits are held on the same license question (reviews/audit-85/owner-held.md). No status change.

### 2026-12-03T23:56:24.459Z - Merged into feat/feature-review at efd58541a (PR #347); the five CI checks passed (16,262 tests, 923 files, lint, tsc, Storybook typecheck, build:source, example build). Geneva italic's cmap is repaired (no Firefox OTS warning), with byte-identical copies in Platinum and System 7. Added Geneva 9 regular and bold strikes with 8.5's y (V shape), i and l (no flag), used at UI size 11 only. License notes sit at src/assets/fonts/README.md in both packages. Tests pin the glyphs, the bold y and the byte-identical copies. Commits through 10a8b790b (round 1), 8a5976e45, a11eb26a5. Remaining for the final review: a test that pins the doc wording (section 4.1, "UI size 11").

### 2026-12-04T13:37:14.688Z - 2026-12-04: merged to PR #347 (efd58541a); a CodeQL alert in its fonts-note test (incomplete regex escaping, #60) fixed in 3353324cd. Completed.
