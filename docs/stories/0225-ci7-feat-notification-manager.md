---
id: 0225-ci7
title: 'Notification Manager: let apps and hosts ask for the user''s attention'
purpose: Give apps and hosts a period-accurate way to signal the user from anywhere, as the Mac OS Notification Manager did.
type: feat
status: complete
priority: "3"
effort: M
created: "2026-11-24T05:14:22.978Z"
updated: "2026-12-12T18:38:19.002Z"
started: "2026-11-24T05:22:00.914Z"
completed: "2026-12-12T18:37:36.805Z"
tags:
  - notifications
  - menu-bar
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
      - src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.tsx
      - src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyAppSwitcherUtils.ts
      - src/SystemFolder/ControlPanels/SoundManager/ClassicyAlertSounds.ts
      - docs/AGENT-REFERENCE.md
      - docs/BUILDING-APPS.md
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
  "6":
    status: pending
---

# Notification Manager: let apps and hosts ask for the user's attention

## Problem Statement

Classicy gives an app or a host no way to ask for attention while the user is elsewhere: a finished download, a new message, the end of a background job. Mac OS answered this with the Notification Manager (Inside Macintosh: Processes, the Notification Manager chapter: `NMInstall`, `NMRemove`). A request may mark the application's name in the Application menu with a diamond (◆), make an icon blink in the menu bar, play a sound, and show an alert with a message. The mark stays until the request is removed, typically when the application comes to the front.

The comparable library react-ui-os ships a `notify()` callable from anywhere, with toasts, a Notification Center and dock badges. Classicy should offer the same reach in the period form.

**Impact:** Hosts such as rt911 have no sanctioned way to tell a user that something happened in an app that is not in front.

## Steps

### 1: Research the reference

From Inside Macintosh: Processes and Mac OS 8 screenshots, record with page citations: the mark and where it appears, which menu-bar icon the request's icon alternates with and how fast, the sound, the alert's text and button, how several requests queue, and what happens when the application comes forward. Write the findings to the work log before building.

### 2: Add the API

`classicyNotify({ appId, message?, mark?, icon?, sound?, onResponse? }): string` and `removeClassicyNotification(id)`, plus a `useClassicyNotifications()` hook. Use a module store read through `useSyncExternalStore`, like the Control Strip registry, so it can be called from anywhere, outside React included. Requests are session state and are never persisted.

### 3: Draw the surfaces

The ◆ mark beside the app in the Application menu, drawn by each package (Platinum and System 7) as a CSS-escaped glyph; the blinking menu-bar icon; the sound, played through the sound manager at the alert volume and silent when muted; and the alert, a `ClassicyAlert` shown one at a time, calling `onResponse` after OK.

### 4: Removal

A request stays until it is removed. Implement and document whether bringing the app forward removes its mark, as the reference does.

### 5: Decide script access

Decide whether HyperCard stacks may post notifications (a scriptable action through the untrusted allowlist) and record the ruling. The default is no.

### 6: Document and demonstrate

Add a Storybook story and an example-app demo, and document the API in `docs/AGENT-REFERENCE.md` and `docs/BUILDING-APPS.md`.

## Acceptance Criteria

- [x] VERIFY: Tests cover posting a request, the ◆ mark, the blinking icon, the sound at the alert volume (and silence when muted), alerts shown one at a time, removal by id, and removal when the app comes forward if the research confirms it.
- [x] The blinking stops, and the icon shows steadily, for users who prefer reduced motion.
- [x] [MANUAL] In the example app, a notification from a background app marks its name with ◆, blinks its icon and shows the alert, under Platinum and System 7, in Chromium and Firefox.
- [x] The API is documented in `docs/AGENT-REFERENCE.md` and `docs/BUILDING-APPS.md`.

## Files

- `src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.tsx` - The blinking icon and the mark.
- `src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyAppSwitcherUtils.ts` - Carry the ◆ mark on Application menu items.
- `src/SystemFolder/ControlPanels/SoundManager/ClassicyAlertSounds.ts` - Play a notification's sound.
- `docs/AGENT-REFERENCE.md` - The Notification Manager API.
- `docs/BUILDING-APPS.md` - How an app posts a notification.

## Work Log

### 2026-11-24T12:12:34.068Z - Implemented on feat/fr-app-menu: f81dd128b, dabc619a9. Review (I1 desktop lock when the alert's owner quits/hides; 10 minors) -> round 1: 5c6c5edb1 (pure sound reducer), 504e6ffcf, ff037b3cc, 0a75504f5 (Charcoal check and diamond bitmaps), 76fe8f529. Fable re-review (S1 public reducer contract, S2 boot alert gain, D1) -> round 2: dca534d27 (deprecated compatible ClassicySoundStateEventReducer), 3b1651320, d2994f6a7, bcb15f229, dad2fa056 (8.1 captures in platinum resources/), e6dc70846, 788b70a56 (checkbox mark); round 3: 6444928bc, deaf4affd (no-audio info), 0ef5a808a (checkbox box per 8.1 and Figure 2-8; 24 Platinum stories change), 7eb9eeea5 (18 Platinum-only knob reads on the core floor). Fable re-review 2 (A1, N1, C1) -> round 4: b79fa45fa, 04463ae02, 1317d9796; re-review 3 (N2) -> d508af6dd; controller read d508af6dd and re-ran the SoundManager suite (151 pass). CI five pass at 1317d9796 (9278 tests). Blink rate 1 s from Apple's System 7.1 Notification Manager source; HyperCard may not post notifications. Found and filed: reverse knob gap 0235-xgi. Integration: notification controller must read useFrontAppId() (Track F). Criterion 3 (manual) is the owner's.

### 2026-12-02T22:32:55.446Z - 2026-12-02 status sync (ledger and git). Since Nov 24: review rounds opus then fable (I1 desktop lock, sound reducer purity and S1 compat wrapper, ◆/✓ Charcoal bitmaps, checkbox per 8.1, slider knob gap 7eb9eeea5 putting 18 Platinum reads on the core floor, A1 no-audio, N1 host ClassicySoundSet, C1 checkbox metrics, N2 host pack id d508af6dd); final state complete except the manual check. Merged into feat/feature-review in the first integration step (Nov 24 14:20, merge hash not in the ledger); later knob-floor totals and fidelity rounds rode merges 9672e6533, a7ad6c2a0, 6fa0e4fe1, bf379b765 (Windows 98), eb2673170 and 44aa5afaf (#350 sound fixes). Criteria 1, 2, 4 done; criterion 3 (example app, both packages, both browsers) is the owner's. Nothing in flight on this story.

### 2026-12-03T00:47:07.022Z - 2026-12-03 fix round (window chrome round 3, merged as b2accc582): 6e1cd7bba (the Apple title is a small icon's cell, so a notification's icon moves nothing); the track's other commits (a12fcfb5c, a738e5db6, d967fa0f1, 7270bc3a4, f286a7243) move Platinum to Mac OS 8.x metrics. Findings standing against the track: 3 Important (new Date & Time layout puts Help over the Menu Bar Clock's On radio; control panels other than Date & Time not at their 8.x captures and two differ between browsers; a saved custom theme with the old uiSize 14 now draws titles, menus and dialog text in smoothed Charcoal at 14 px) and 4 Minor. Both lenses CHANGES_REQUIRED. None of the findings names the Notification Manager; no criteria changed.

### 2026-12-12T18:38:19.002Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
