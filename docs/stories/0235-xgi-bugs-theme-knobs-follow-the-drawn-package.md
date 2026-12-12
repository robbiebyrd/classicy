---
id: 0235-xgi
title: A theme drawn under another Appearance Package loses that package's layout knobs
purpose: Make any theme draw correctly under whichever Appearance Package is active, by completing its knobs from the drawn package's defaults.
type: bugs
status: complete
priority: "2"
effort: M
created: "2026-11-24T11:32:06.294Z"
updated: "2026-12-12T18:38:36.983Z"
started: "2026-11-24T18:19:41.437Z"
completed: "2026-12-12T18:38:02.243Z"
tags:
  - appearance
  - themes
  - system7
  - platinum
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
      - src/Appearance/ClassicyTheme.ts
      - src/Appearance/ClassicyCoreTheme.ts
      - docs/AGENT-REFERENCE.md
      - CLAUDE.md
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

# A theme drawn under another Appearance Package loses that package's layout knobs

## Problem Statement

`getThemeVars` completes a theme's measurements from `classicyThemeMeasurementDefaults(theme.package)`: the core floor, then the theme's own package's defaults. When the drawn package differs from the theme's package (a Platinum theme chosen while System 7 draws, which `ChangeTheme` allows), the drawn package's stylesheet reads knobs the theme never had. Found during story 0225-ci7 on 2026-11-24: System 7's stylesheet reads 156 of its own knobs without a fallback, so a Platinum theme drawn under System 7 loses most of System 7's layout. The opposite direction was closed in 0225-ci7 by putting Platinum's 18 structural reads on the core floor, which is the wrong tool for System 7's geometry.

**Impact:** Choosing another package's theme draws a broken desktop.

## Steps

### 1: Reproduce both directions

In a test and in the example, draw System 7's color theme under Platinum and Platinum's default theme under System 7; list every knob each stylesheet reads that the drawn theme does not emit.

### 2: Complete from the drawn package

Complete a theme's measurements key by key from the core floor, then the drawn (active) package's defaults, then the theme's own values, so the drawn package's structural knobs are always present and the theme's own edits still win. Keep `withoutDefaultThemeMeasurements` storing only the theme's own edits (never the drawn package's filled values).

### 3: Gate it

Extend the knob-read test from 0225-ci7 (`ClassicyPlatinumKnobReads.test.ts`) to every registered package against every other package's themes.

### 4: Document

Update CLAUDE.md's theming paragraph and AGENT-REFERENCE §8 to state the completion order.

## Acceptance Criteria

- [x] VERIFY: A test draws every registered package's themes under every registered package and finds no knob a stylesheet reads without a fallback missing from the variables.
- [x] VERIFY: A test shows a theme's own edits still win over the drawn package's defaults, and that persistence stores only the theme's own edits.
- [x] [MANUAL] In the example, a Platinum theme under System 7 and a System 7 theme under Platinum both draw complete desktops in Chromium and Firefox.

## Files

- `src/Appearance/ClassicyTheme.ts` - Complete measurements from the drawn package's defaults.
- `src/Appearance/ClassicyCoreTheme.ts` - Completion order helper, if it lives here.
- `docs/AGENT-REFERENCE.md` - The completion order.
- `CLAUDE.md` - The completion order.

## Work Log

### 2026-11-24T18:19:43.588Z - Filed by the controller from a review finding during the feature-review integration (golden rule: nothing is pre-existing); implemented on feat/fr-int-appearance, branched from feat/feature-review, for the owner to see in the PR.

### 2026-12-02T22:33:34.782Z - 2026-12-02 status sync (ledger and git). Filed Nov 24 from a 0225 review finding and implemented on feat/fr-int-appearance: 97f603668, then fable review CHANGES REQUIRED 1C/3I/4M (C1 knob equal to its own default dropped under another package; I1 Platinum color theme under System 7 took 1-bit defaults) fixed in c4eb7a0b6 (measurementPins explicit-edit record, optional foreignThemeDefaults, System 7 names its color preset) and 008f3b456 (N1-N3, a foreign theme's assetVariant selects the drawing package's variant art), re-reviews APPROVED. Merged into feat/feature-review as 4fffd627b (full suite 10645 at 008f3b456). Criteria 1 and 2 checked: ClassicyPackageKnobReads.test.ts ('a theme drawn under any registered package', 'what wins') and ClassicyThemeMeasurementPins.test.ts (own edits win, persistence stores only own edits, byte-compare vs 1aceac95a; 15/24 new tests fail without the record). Criterion 3 (example, both directions, Chromium and Firefox) is the owner's; the review's Chromium+Firefox probe passed 10/10 at c4eb7a0b6. Nothing in flight.

### 2026-12-12T18:38:36.983Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
