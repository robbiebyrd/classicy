---
id: 0238-l3l
title: Apple Guide's body text in an open serif that looks like New York
purpose: Apple Guide's copy should be set in a serif like Mac OS 8's New York 12, using an openly licensed look-alike.
type: feat
status: complete
priority: "3"
created: "2026-12-04T00:55:21.244Z"
updated: "2026-12-04T13:37:12.259Z"
started: "2026-12-04T13:36:50.505Z"
completed: "2026-12-04T13:36:54.082Z"
tags:
  - feature-review
  - owner-rulings-2026-12-03
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
---

# Apple Guide's body text in an open serif that looks like New York

## Problem Statement

Mac OS 8's Apple Guide set its copy in New York 12; Classicy drew it in the body family. Owner ruling of 2026-12-03: bundle an openly licensed look-alike, since no openly licensed copy of New York exists.

## Steps

### 1: Bundle the face

Add Classicy Schoolbook 12 to Platinum's fonts, with its license and provenance beside it.

### 2: Wire the typography family

Add the optional theme typography family appleGuideBody, emitted as --apple-guide-body-font, read by the guide body with a fallback to the body family; default it from Platinum's defaults.

### 3: Show it in the Fonts tab

Add an Apple Guide Font row to the Appearance Manager's Fonts tab while the theme resolves to a guide face; System 7 sets none.

## Acceptance Criteria

- [x] Platinum bundles an openly licensed serif for the guide body, with its license and provenance shipped beside it.
- [x] An optional theme typography family `appleGuideBody`, emitted as `--apple-guide-body-font`; the guide body reads it, falling back to the body family.
- [x] A Platinum theme saved without the field (an existing Custom theme) still gets the face from Platinum's defaults.
- [x] The Appearance Manager's Fonts tab shows an "Apple Guide Font" row while the theme resolves to a guide face, aligned with the other rows.
- [x] System 7 sets no guide face (its guide draws in its body family).

## Work Log

### 2026-12-04T00:55:44.509Z - Face: Classicy Schoolbook 12 — X.Org font-adobe-75dpi 1.0.4 New Century Schoolbook 12 bitmaps (regular, bold, italic, bold italic) under Adobe/DEC's permissive notice, renamed, one square per pixel, New York 12 line metrics; no openly licensed copy of New York exists (the FontStruct recreation is non-commercial only). Platinum ships 23 faces; license in ClassicySchoolbook12-LICENSE.txt (package.json files) and a row in src/assets/fonts/README.md. Rounds: d967c3e09 (1), e6f0505af/5b4be3cc4/25df80d60 (2: package-default fallback, Fonts row grid, Manager wiring tests), 6bb1a6274/a0206a9ea/c7f5d7a2f (3: comments, two tests). Verified in Chromium and Firefox under Platinum (built-in and old custom theme) and System 7. Merged into PR #347 at 8129c9da5; five CI checks pass (16,308 tests). For the final review: useFontsTab's appleGuideBody default reads the field only (the Manager passes the resolved value); no cross-package test with both packages registered; ClassicyDesktop's getThemeVars memo does not key on typography registration.

### 2026-12-04T13:37:12.259Z - 2026-12-04: merged to PR #347 (8129c9da5, Platinum's fonts note lists Classicy Schoolbook 12); final review left nothing for it. Completed.
