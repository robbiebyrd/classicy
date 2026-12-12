---
id: 0233-c79
title: An Apple Guide topic that lists the keyboard equivalents in effect
purpose: Help users discover Classicy's Control and Option keyboard equivalents the period way, through Apple Guide.
type: feat
status: complete
priority: "4"
effort: S
created: "2026-11-24T05:14:46.458Z"
updated: "2026-12-12T18:38:34.201Z"
started: "2026-11-24T06:12:36.730Z"
completed: "2026-12-12T18:37:58.993Z"
tags:
  - apple-guide
  - keyboard
  - help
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
      - src/SystemFolder/Extensions/AppleGuide/AppleGuideTopics.tsx
      - src/SystemFolder/Extensions/AppleGuide/AppleGuide.tsx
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
---

# An Apple Guide topic that lists the keyboard equivalents in effect

## Problem Statement

Classicy's keyboard equivalents use Control and Option, because the browser keeps Command. Users don't expect that, and can only discover the equivalents by reading each menu. react-ui-os generates a keyboard-shortcut overlay from its central keymap. Mac OS 8's way to teach is Apple Guide, and Classicy already has `registerAppleGuideTopic` (`AppleGuideTopics.tsx`).

**Impact:** Keyboard users never find most equivalents.

## Steps

### 1: Check whether topics can be live

Check whether an Apple Guide topic can build its content when it opens, from the live menus. If topics are static only, extend the topic API with a content function.

### 2: Add the topic

A built-in Keyboard Shortcuts topic: the frontmost app's menu items that have keyboard equivalents (from its `appMenu`), the system ones from the desktop and Finder menus (such as Move To Trash, ⌃⌫), and a line on why Control and Option stand in for Command, drawn with `ClassicyKbd`.

### 3: Make it reachable

Offer it from the Help menu.

### 4: Test

Tests that the topic lists the current app's equivalents and changes when another app comes to the front.

## Acceptance Criteria

- [x] VERIFY: Tests cover the topic's list for the frontmost app, the system equivalents, and the list changing when another app comes forward.
- [x] [MANUAL] Help ▸ Keyboard Shortcuts shows the frontmost app's equivalents in the example app, under Platinum and System 7.
- [x] `docs/AGENT-REFERENCE.md` documents the topic (and the topic API change, if step 1 needed one).

## Files

- `src/SystemFolder/Extensions/AppleGuide/AppleGuideTopics.tsx` - Live topic content, if needed, and the new topic.
- `src/SystemFolder/Extensions/AppleGuide/AppleGuide.tsx` - Render live content.
- `docs/AGENT-REFERENCE.md` - The Keyboard Shortcuts topic.

## Work Log

### 2026-11-24T15:06:53.934Z - Implemented on feat/fr-guide-keys: 5a626dd20 (topic + Help item), 7ed535b5c, 6eed2c01c (one Help menu: an app's own Help merges into the standard one; found during 0226-a6f), 0e48b3081, 25b728e19. Seven review rounds (Opus): the structural change is that an extension window without menus floats over the front app, which keeps its menu bar, chords and keyboard (useFrontAppId / frontAppIdOf, ClassicyFrontAppId.ts); windowless apps keep a menu bar (ClassicyApp windowlessMenu; SimpleText no longer re-seeds Untitled); modals never float; one floating layer owned by ClassicyDesktop (no DOM moves; scroll and clicks kept); Help menu per package (About Help / About Balloon Help…), dividers per HIG figures, unique ids per bar; native editing shortcuts marked. Commits through 87625acd0; CI five pass (9212 + 1 skipped RR2-4 test, enabled at integration). Re-review 6 APPROVED; m22/n1/n2 fixed in 746b361e1, 87625acd0 (controller re-ran floating layer, Window and Apple Guide suites: 391 pass). Integration: RR2-4 and n3 at integration; B merge map in rereview3-6. Criterion 2 (manual) is the owner's.

### 2026-12-02T22:33:31.299Z - 2026-12-02 status sync (ledger and git). Since Nov 24: six opus review rounds (extension windows must not take the menu bar, floating guide layer #classicy-floating-layer portal at z 354 with no DOM moves 568e02bf6, windowless app keeps its menu bar via windowlessMenu, front-extension focus RR4-1/RR5-1, m22 746b361e1) ending APPROVED; Track F merged into feat/feature-review (b5363674e, 0245d4f14, 87a3ba8ab, 92d4f6d7b; CI 9416 + 1 skipped, later RR2-4 test enabled a63480ab1). Shell track rounds then reshaped the guide (topics about 349x164 lower-left at layer 99998, 0560e16cc; guide over every modal) and merged as 6fa0e4fe1; carried through bf379b765, eb2673170, 44aa5afaf. Shell leftovers parked for the final review: guide interior sizing, serif face for Apple Guide (owner-held font licensing). In flight: shell round 5 (feat/fr-int-shell, 9 commits beyond eb2673170). Criteria 1 and 3 done; criterion 2 (Keyboard Shortcuts topic in the example, Platinum and System 7) is the owner's.

### 2026-12-03T00:47:00.882Z - 2026-12-03 fix round (shell round 5, merged as 3f19fffcd): 61f67283f (Keyboard Shortcuts' pages on switching applications each fit the guide's six lines), 57cdc7d0f (docs). Same track also fixed the narrow menu bar (08e0848df, 581b2ea86, d2c2ecc35; new clockless fit), Navigation Services pop-ups and Escape on an open pop-up closing the list rather than the dialog in the shared useKeyboardEquivalents hook (81b661036, cafb22928). Findings standing against the track: 0 Important, 3 Minor (AGENT-REFERENCE fit widths untrue in Firefox; the clockless fit never comes back when the clock text narrows; titleFloor untested). Both lenses CHANGES_REQUIRED. Below the titles' floors the bar's right end is clipped (221 px Platinum Chromium, 232 Firefox, 241 System 7 Firefox). No criteria changed.

### 2026-12-12T18:38:34.200Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
