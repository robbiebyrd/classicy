---
id: 0030-puz
title: OS/2 Warp Appearance Package
type: drft
status: pending
priority: "3"
effort: XL
created: "2027-01-02T04:17:29.472Z"
updated: "2027-01-02T04:25:15.638Z"
tags:
  - appearance-package
  - os2
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  plans:
    - ["0017-6me", "included"]
    - ["0020-w98", "included"]
---

# OS/2 Warp Appearance Package

## Summary

**Goal:** A new Appearance Package, `@classicy/appearance-os2warp`, makes the Classicy desktop look, and where the design says so behave, like IBM OS/2 Warp.

**Problem:** Classicy draws Mac OS 8, System 7 and Windows 95/98. A host that wants the third major desktop of that period, OS/2's Workplace Shell, has no package to load.

---

# Part 1 — Design

## Current State

**The package contract covers the look.** A package registers themes, a layout, a stylesheet in `@layer classicy.package`, icons, system art, cursors, fonts, wallpapers and sounds (`docs/reference/08-02-appearance-packages.md`). Color families, font families, app names, disk name and path display are package data (`packages/appearance/windows98/src/index.ts`).

**The nearest shell is Windows 98's.** `ClassicyTaskbar` already docks to any edge (`Desktop.taskbar.edge`) and has a status area and a clock. Windows can minimize, maximize, size from every edge and carry their own menu bar, each behind a layout flag (`docs/architecture/windows-shell.md`). Two limits in `src/Appearance/ClassicyAppearancePackageSchema.ts` matter here: a taskbar requires `menuBar.placement: "window"`, and `window.collapse: "minimize"` requires a taskbar, because only a taskbar button restores a minimized window.

**What Warp 4 looked like**, seen in the [Toasty Tech captures](https://toastytech.com/guis/os24.html): the WarpCenter bar along the top, with the OS/2 button, tray icons, drive space and clock; windows with a system-menu icon at the left and three buttons at the right; a menu bar in each window; the Window List; a blue desktop bitmap; the Shredder. **Warp 3** ([captures](https://toastytech.com/guis/os23.html)) has a flat teal desktop and the floating LaunchPad. The [OS/2 Museum](https://www.os2museum.com/wp/os2-history/os2-warp-4/) records the changes between them: WarpCenter replaced LaunchPad, the icons became isometric, the system font became WarpSans and notebooks gained colored tabs.

**Colors disagree between sources.** The [`WinSetSysColors` reference](https://www.edm2.com/index.php/WinSetSysColors) gives a teal active title (64, 128, 128). The Warp 4 captures show a violet-blue one (`#2900AD`), on a display with a reduced palette. Measured captures decide, not the reference table.

**Related work.** Pull request 423 (open) adds optional layout keys and 55 icon kinds to the core, so a new package has more keys to cover once it merges.

## Decisions

- **The model is OS/2 Warp 4, September 1996.** — Robbie, 2027-01-02. Its WarpCenter bar is close to the taskbar Classicy has, and a Warp 3 theme can be added later.

### Rejected alternatives

- **Warp 3 as the model.** — Robbie chose Warp 4. Its LaunchPad resembles no existing part of Classicy.
- **Both releases as two themes of one package.** — Robbie chose Warp 4. A theme can not change a package's layout, so one release would have the wrong launcher.

## Open Questions

- [ ] Depth: the look alone, or the Workplace Shell's behavior too (WarpCenter, Window List, minimized windows, mouse button 2)? — Robbie
- [ ] Art: may the package carry IBM's own icons, cursors, sounds and bitmaps, as the Windows 98 package carries Microsoft's, or is everything redrawn? — Robbie
- [ ] Font: how is WarpSans supplied?
- [ ] Base: does the work start from main, or wait for pull request 423?
- [ ] Testing: which captures are the reference, and who can run Warp to make them?
