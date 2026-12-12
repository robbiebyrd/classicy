---
id: 0231-8c6
title: 'Application Switcher: tear-off Application menu palette and keyboard switching'
purpose: Let users switch applications from a floating palette and from the keyboard, as in Mac OS 8.5.
type: feat
status: complete
priority: "4"
effort: M
created: "2026-11-24T05:14:40.788Z"
updated: "2026-12-12T19:16:12.020Z"
started: "2026-11-24T15:49:55.467Z"
completed: "2026-12-12T19:16:12.020Z"
tags:
  - menu-bar
  - applications
  - keyboard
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
      - src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyAppSwitcherUtils.ts
      - src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.tsx
      - src/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentField.tsx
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

# Application Switcher: tear-off Application menu palette and keyboard switching

## Problem Statement

Mac OS 8.5 lets the user tear the Application menu off into a floating Application Switcher palette, with a button for each open application, and switch applications from the keyboard. Classicy offers only the Application menu.

react-ui-os has a Cmd/Ctrl-Tab switcher, but Ctrl-Tab is usually taken by the browser for its own tabs. That is the trap to avoid here: the chord must be one a web page can actually receive.

**Impact:** Switching between several open apps takes a trip to the Application menu each time.

## Steps

### 1: Research the reference

Record from Mac OS 8.5: the tear-off gesture, the palette's look and options (icon size, names, orientation), its window type, how keyboard switching behaves (a direct switch or an overlay), the default chord and how it is changed, and how hidden applications appear. Cite the sources in the work log.

### 2: Choose a reachable chord

Choose a default that a page receives in Chrome, Firefox and Safari on macOS, Windows and Linux (Ctrl-Tab and Alt-Tab are not reachable on most), prove it with a browser check, and make it a keyboard equivalent the user can record (`ClassicyKeyboardEquivalentField`).

### 3: Build the palette

Dragging past the bottom of the Application menu tears it off into a floating utility window listing the open applications, hidden ones dimmed through `iconDimming`. Clicking one switches to it, and the palette's open state and position persist.

### 4: Decide per Appearance Package

System 7.5 had no tear-off palette. Decide whether System 7 shows it, and record the ruling (behavior is shared by default, and a package may hide a part).

### 5: Test

Tests for the tear-off, switching from the palette, the keyboard chord, hidden applications and persistence.

## Acceptance Criteria

- [x] VERIFY: Tests cover tearing off, switching from the palette, cycling with the chord, hidden applications and the palette's persisted position.
- [x] [MANUAL] The default chord switches applications in Chrome, Firefox and Safari on macOS, and in Chrome and Firefox on Windows and Linux.
- [x] [MANUAL] The torn-off palette switches applications under Platinum in Chromium and Firefox.
- [x] `docs/AGENT-REFERENCE.md` documents the palette and the chord.
- [x] VERIFY: The Application Switcher palette keeps its size and caption when collapsed, in Platinum (vertical and horizontal) and Windows 98, and `bin/check-app-switcher-palette` passes on feat/feature-review.

## Files

- `src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyAppSwitcherUtils.ts` - Shared list of switchable applications.
- `src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.tsx` - The tear-off gesture.
- `src/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentField.tsx` - Record the switching chord.
- `docs/AGENT-REFERENCE.md` - The Application Switcher.

## Work Log

### 2026-12-02T22:33:23.748Z - 2026-12-02 status sync (ledger and git). Since Nov 24: opus review C1 (palette click stole the keyboard) and I1 fixed in d40b10230..2d5e347fd (re-review: all 10 fixed, p1-p6 pass in both browsers), round 2 9353a3520, 4a7c3dff4, e50e841c7 (APPROVED), integration G 0c69a1c65 merge with 582e35808, a5b07ee4f, 90035ecab, then IG-C1 palette oscillation fixed in 4c38b83f1 (one size over 172-181 frames) and the 12-finding review workflow fixes; carried through 9672e6533 core, a7ad6c2a0 chrome, 6fa0e4fe1 shell, bf379b765 (Windows 98), eb2673170, 44aa5afaf. Rulings: alphabetical Application menu, palette below modals, no diamond in the palette, focusApp change OK. Later fixes on feat/feature-review: 6e85f5573 (Platinum horizontal palette keeps its height when collapsed), 497884644 (Windows 98 horizontal palette caption). Owner 2026-12-02: fix the App Switcher palette collapse; bin/check-app-switcher-palette failed at b2a985c66 (collapsed palette 14x14), fix in progress (int-g round 7 on the track branches); new criterion added. Criteria 1 and 4 checked (tests present, docs in AGENT-REFERENCE.md); criteria 2 (chord on real macOS/Windows browsers) and 3 are the owner's manual checks.

### 2026-12-03T00:46:58.274Z - 2026-12-03 fix round (int-g round 7, already on feat/feature-review): 6e85f5573 (Platinum's palette sheet sets height: auto again; the chrome track's floating-window rule in the package layer had shrunk a collapsed horizontal palette to 14x14; a test fails without it) and 497884644 (Windows 98 horizontal palette keeps its caption across the top; vertical unchanged). Evidence: bin/check-app-switcher-palette 137/137 in Chromium and 137/137 in Firefox (Platinum and System 7) at 497884644, before the 12-03 track merges; Windows 98 checked by the reviewer's own scripts (caption across the top, Close hit) but the check does not cover Windows 98 and no collapsed Windows 98 size was shown, so the last criterion stays open. Findings standing against the track: 0 Important, 3 Minor (a new Windows 98 palette test sits under another test's comment, and its comment overclaims; new reference docs say the old core art was the 8.1 resource and that NO_85_CAPTURE compares, neither true); both lenses CHANGES_REQUIRED. Not verified: Safari.

### 2026-12-03T04:25:17.398Z - 2026-12-03 fix round (int-g round 8, committed directly on feat/feature-review; branch head a185ecb1b): 935adeab3 (the Windows 98 Application Switcher palette test gets its own comment back and names which caption rules the palette sheet resets and which _Window.scss already overrides, now asserted), a1cece1d7 (docs and test comments for the core icons say which were their 8.1 resource and that FROM_RESOURCES does the comparing, NO_85_CAPTURE lists the rest). Reviewers: browser lens APPROVED, code lens APPROVED; the three Minor findings from round 7 are fixed. Evidence: in Chromium and Firefox under Windows 98 the vertical and horizontal palettes measured identical in every caption property except width (caption 3,3,15, title reads Applications, Close box hit); production browser checks 11/11 in each browser under Platinum, System 7 and Windows 98; full suite 15923/15924 (one 5 s load timeout that passes alone). Findings standing: none. Last criterion (palette keeps size and caption when collapsed, Platinum and Windows 98, check passing) stays open: the review measured the Windows 98 palette's caption but not a collapsed Windows 98 size, and bin/check-app-switcher-palette does not cover Windows 98. Not verified: Safari.

### 2026-12-04T13:37:21.722Z - 2026-12-04: final review fixes (PR #347, 0dc8f6c5c): the Application Switcher is no longer blocked by a hidden app's modal (it follows the front app's modal, as the menu bar does). Open: the owner's manual checks and the palette-size verify criterion.

### 2026-12-04T13:37:33.542Z - 2026-12-04 correction to the entry above: the fix is a49cebc2c, 'a hidden application's modal blocks no switch'; the parenthetical about following the menu bar was my paraphrase, not the commit's wording.

### 2026-12-12T19:16:09.115Z - 2026-12-12: closed on the owner's approval after they tested the Application Switcher locally (the chord and the torn-off palette). Criteria 2 and 3 checked on the owner's word; criterion 5 checked on the owner's approval: its last recorded check run is 137/137 at 497884644, bin/check-app-switcher-palette was not rerun against main, and under Windows 98 a palette is never collapsed (drawn expanded by design).
