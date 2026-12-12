---
id: 0232-tj2
title: Share a theme by link
purpose: Let a user send a theme as a link that opens, validated and with consent, in another Classicy desktop.
type: feat
status: complete
priority: "4"
effort: S
created: "2026-11-24T05:14:43.740Z"
updated: "2026-12-12T18:38:31.558Z"
started: "2026-11-24T05:22:08.494Z"
completed: "2026-12-12T18:37:56.096Z"
tags:
  - appearance
  - themes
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
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile.ts
      - src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx
      - src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx
      - docs/AGENT-REFERENCE.md
  web:
    comparison: https://github.com/saschb2b/react-ui-os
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
---

# Share a theme by link

## Problem Statement

A user who builds a theme in the Appearance Manager can save it as a theme file, but cannot send it as a link. react-ui-os's website theme editor puts the theme in the URL (`#theme=<base64>`), and validates almost nothing when it loads one.

Classicy already validates theme files (`ClassicyThemeSchema`, `parseClassicyThemeFile`) and has shipped fflate since 3.7, so a compact, validated link is cheap.

**Impact:** Sharing a theme means exchanging files.

## Steps

### 1: Define the format

`#classicy-theme=<base64url(deflate(theme file JSON))>`, written by the existing theme-file writer in `ClassicyThemeFile.ts`, with a size cap.

### 2: Copy a link

A Copy Theme Link button in the Themes tab copies the current page's URL with the fragment.

### 3: Open a link

An opt-in `ClassicyDesktop` prop, off by default, since the host decides whether its URLs import themes. On load with the fragment, parse it through `parseClassicyThemeFile`, ask with an alert before adding the theme, then dispatch `ClassicyDesktopImportTheme` and remove the fragment.

### 4: Refuse what a link must not do

Ask before using a remote http(s) wallpaper from a link, so a link cannot make the viewer's browser fetch an arbitrary URL unasked. Refuse a theme for an uninstalled package, as Load Theme… does. Show an alert for an oversized or corrupt fragment.

### 5: Turn it on in Storybook and the example

Enable it in Storybook and the example app, and document it.

## Acceptance Criteria

- [x] VERIFY: Tests cover a round trip (copy, then open), the consent alert, the remote-wallpaper prompt, an uninstalled package, an oversized fragment, a corrupt fragment, and that a desktop without the prop ignores the fragment.
- [x] [MANUAL] A link copied from the example's Appearance Manager opens in another browser profile, asks, and adds the theme as a custom theme.
- [x] `docs/AGENT-REFERENCE.md` documents the format, the prop and the safeguards.

## Files

- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile.ts` - Encode and decode the link fragment.
- `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes.tsx` - The Copy Theme Link button.
- `src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.tsx` - The opt-in prop and the import on load.
- `docs/AGENT-REFERENCE.md` - Theme links.

## Work Log

### 2026-11-24T07:19:30.763Z - Implemented on feat/fr-themes-guide: 281747248, 001b4078b; fix round 1 (Fable review: I1 alerts behind the startup screen, 9 minors): 9afc9e94f, 0ea06e05f, 3778c6d50; fix round 2 (re-review APPROVED; copy-of-a-copy naming observed on Mac OS 8.1, preBootScreen test): 9e20fc8f4. CI five pass at 3778c6d50 (607 files, 9212 tests). Research: HIGOS8 p.23 and p.72 (Cancel default on the left), Mac OS 8.1 Finder duplicate naming on Infinite Mac. Criteria 1 and 3 done; criterion 2 is the owner's manual check (scripted Chromium and Firefox runs passed as supporting evidence; Safari not runnable here).

### 2026-12-02T22:33:27.504Z - 2026-12-02 status sync (ledger and git). Since Nov 24: fable review CHANGES REQUIRED (I1 alert behind startup screen) fixed in 9afc9e94f (naming: a taken name gets a suffix, never its own number incremented), 0ea06e05f, 3778c6d50; re-review APPROVED; round 2 9e20fc8f4 (copy-of-copy naming matches 8.1 Finder). Merged first in the integration (Nov 24 14:20, clean, hash not in the ledger), with the startup-hold unified into one boot hold (b5363674e, 87a3ba8ab), and carried through 9672e6533, bf379b765, dee9cffc0, eb2673170, 44aa5afaf. Cancel-default stays on the left per HIGOS8 p.72. Rule breach noted at the time: implementer rm -rf'd its own scratch screenshot dir. Criteria 1 and 3 done; criterion 2 (link opens in another browser profile and adds a custom theme) remains the owner's. Theme links carry every knob (System 7's longest 4175 chars); the guard was raised rather than dropping defaults (PR note). Nothing in flight.

### 2026-12-03T04:25:19.320Z - 2026-12-03 fix round (window chrome round 4, merged as a37acccba): 4a3e2da59 changed the theme file format to version 3, which converts every Platinum theme saved before this version (uiSize becomes round(uiSize x 6/7), so 14 becomes 12 and 72 becomes 62), and theme files, and so theme links, are now written as version 3 that older builds refuse. Reviewers for the track: browser lens CHANGES_REQUIRED, code lens CHANGES_REQUIRED. Finding standing against this change, queued for the next round: Important, theme format 3 shrinks every non-default Platinum UI size from a released build by 1/7 on a premise the reviewer found false for every release (ClassicyThemeFormat.internal.ts). The link's own tests and criteria are unchanged; no criterion changed state.

### 2026-12-03T13:09:27.137Z - 2026-12-03 fix round (window chrome round 5, merged into feat/feature-review at a9e556dbd, pushed to #347; full CI gate green: 909 files, 16,004 tests): 39796e653 answers the standing Important finding against theme format 3: it now reads only Platinum's old default UI size 14 as 12 and keeps every other size, so a saved non-default UI size is no longer shrunk by 1/7 (ClassicyThemeFormat.internal.ts, ClassicyThemeFile.ts, tests and docs updated). Theme files and links are still written as version 3. Also in the round, e8a340456 added the core derivation --ui-font-line-height (ClassicyThemeDerivations.ts). The link's own tests and criteria are unchanged; no criterion changed state.

### 2026-12-03T14:57:24.010Z - Window chrome round 6 merged into PR #347 at 5ea2e2273: at raised UI sizes (14-24) the Appearance Manager's Save Theme…, Load Theme… and Copy Theme Link buttons wrap their row instead of running past their buttons; at the default size the row is unchanged under Platinum, System 7 and Windows 98. Round 7 (System 7 at raised UI sizes, per the owner's ruling) is under way.

### 2026-12-12T18:38:31.558Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
