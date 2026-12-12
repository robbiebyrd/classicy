---
id: 0238-b8t
title: Windows 95 and 98 start up on their own boot screens, not the extensions parade
purpose: Show Windows' boot screen in place of the Mac OS startup panel and icon parade under the Windows 98 package.
type: feat
status: complete
priority: "3"
effort: S
created: "2026-12-03T04:30:00.000Z"
updated: "2026-12-12T18:40:43.810Z"
started: "2026-12-12T18:40:20.352Z"
completed: "2026-12-12T18:40:43.810Z"
tags:
  - windows98
  - startup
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
      - src/SystemFolder/SystemResources/Boot/ClassicyStartupScreen.tsx
      - src/Appearance/ClassicyAssetRegistry.ts
      - packages/appearance/windows98/src/assets/windows98Assets.ts
      - packages/appearance/windows98/src/assets/art/boot-windows98.gif
      - packages/appearance/windows98/src/assets/art/boot-windows95.gif
---

# Windows 95 and 98 start up on their own boot screens, not the extensions parade

## Problem Statement

Under the Windows 98 package the startup screen drew the Mac OS startup panel (restyled as a Windows dialog) with its progress bar; Windows never showed an extensions parade, and it booted on its own full-screen logo (LOGO.SYS).

## Acceptance Criteria

- [x] A new system-art key, `bootScreen`: while the active package registers its own, `ClassicyStartupScreen` draws that image alone over the whole screen (`classicyStartupScreenImage`), with no panel, progress bar or parade, keeping the boot sound, `duration` and the once-per-session gating.
- [x] Windows 98 registers its animated boot screen (a GIF, 640 x 480, its bar running along the bottom), and the Windows 95 theme names a `windows95` asset variant that registers Windows 95's; both ship byte for byte (`verify:dist` allows GIFs in `art/`).
- [x] Platinum and System 7 register none and draw the panel and the parade exactly as before.

## Work Log

### 2026-12-12T18:40:40.409Z - 2026-12-12 status audit: reopened and closed again to fix validation (criteria rewritten as checked items, progress entries without step headings removed); the service stamps completed with today's date (originally closed 2026-12-03).
