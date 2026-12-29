---
id: 0027-oi2
title: Core parts a Kaleidoscope scheme has and Classicy lacks
type: drft
status: pending
priority: "3"
created: "2026-12-29T01:43:14.617Z"
updated: "2026-12-29T01:43:26.638Z"
tags:
  - appearance
  - kaleidoscope
  - windows
  - controls
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
---

# Core parts a Kaleidoscope scheme has and Classicy lacks

## Summary

**Goal:** Classicy draws the parts a Kaleidoscope scheme has art for and the core has no place for today, as features any Appearance Package can use, so that the converter of design 0025-azx can convert them.

**Problem:** A scheme holds art for two window kinds, two more forms of the scroll bar, a second zoom box and four more icon badges that Classicy cannot draw. The converter reports them as not converted or unused, and a host sees Platinum's look there, or nothing. The owner approved building them on 2026-12-29.

**Approach:** Not settled: this is a draft. Each part is a change to the core with a decision for each shipped Appearance Package, and a layout flag or prop that, absent, keeps today's behavior.

---

# Part 1 — Design

## Current State

Read on 2026-12-29, on `main` at `a51b31bba`.

- **Side-titled utility window.** A scheme has the window types `side-floating-utility-window` and `collapsed-side-utility`. The core's utility window has its title bar on top only: the `utilityTitle` prop gives `.classicyWindowUtilityTitled`. A utility window is always drawn active.
- **Pop-up window.** A scheme has the window type `popup-window`. The core has no window docked to an edge of the screen.
- **Small scroll bars.** A scheme has 22 small forms (ids -8270 to -8249). The core draws one thickness, from the theme's scroll bar knob.
- **Double-headed scroll bars.** A scheme has four forms for each direction (ids -8284 to -8281 and -8276 to -8273). The core draws one arrow at each end.
- **Alternate zoom box.** A scheme has "Alternate Zoom Box Widgets" (id -14329, and -14297 for a utility window). Scriptoscope 0.11.0 does not draw them, and when Kaleidoscope shows them is not established. The core marks a zoomed window.
- **Badges.** The core has one badge, the `aliasBadge` system art: an 8 by 8 picture in Platinum, drawn at a quarter of the icon's size in its bottom-left corner, on the desktop, and in windows under `layout.icon.aliasBadge: "everywhere"`. Mac OS 8.5 has four more badges of the same kind (shared -20788, mounted -20787, locked -20786, script -20740), each a 32-pixel picture that is empty but for one corner. The file model has a `_badge` field that nothing draws, and no field that says an entry is locked, shared, mounted or a script.
- **What the converter does meanwhile.** Plan 0026-dxy reports the two window types as not converted and the scroll bar forms as unused, does not read the alternate zoom box, and registers the four badge pictures under the package's own key.

## Decisions

- **The side-titled utility window, the pop-up window, small scroll bars, double-headed scroll bars and the alternate zoom box are built.** — The owner's ruling on 2026-12-29, after seeing what each takes.
- **The four other badges are drawn by the same mechanism as the alias badge.** — The owner's suggestion on 2026-12-29. Mac OS 8.5 itself keeps the five as badges of one kind.
- **The privilege signs and the user signs are not built.** — The owner's ruling on 2026-12-29: skip them.
- **The nine small signs (sort order, grid, keep arranged, padlocks, arrows, help) are a later update.** — The owner's ruling on 2026-12-29. Story 0266-u86 holds them.

## Open Questions

- [ ] Pop-up window: is it only a kind a host or app asks for, or does the Finder also dock a window that is dragged to the bottom edge of the screen, as Mac OS 8 does? — Owner
- [ ] Side-titled utility window: which prop or window type asks for it, and what do System 7 and Windows 98 draw for it? — Owner
- [ ] Small scroll bars: which windows get them (a prop on the scroll area, utility windows by default), and what do System 7 and Windows 98 draw? — Owner
- [ ] Double-headed scroll bars: a layout key a package sets, or also a setting a person changes in the Appearance control panel? — Owner
- [ ] Alternate zoom box: when does Kaleidoscope show it? A source is needed before it can be designed; if it is the box of a zoomed window, the converter can draw it with CSS alone. — Claude
- [ ] Badges: which field of a file entry asks for each badge, and are the four new pictures system art keys beside `aliasBadge`? — Owner
- [ ] One implementation plan for all of these, or one for each part, and in which order? — Owner
