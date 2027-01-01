---
id: 0029-baf
title: Converter menus from Scriptoscope's menu reading
type: dsgn
status: pending
priority: "3"
effort: M
created: "2027-01-01T00:13:09.188Z"
updated: "2027-01-01T00:13:15.982Z"
tags:
  - kaleidoscope
  - converter
  - menus
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  web:
    issue: https://github.com/robbiebyrd/classicy/issues/417
    scriptoscope-issue-715: https://github.com/khawkins98/scriptoscope/issues/715
    scriptoscope-pr-709: https://github.com/khawkins98/scriptoscope/pull/709
  plans:
    - ["0026-dxy", "depends"]
---

# Converter menus from Scriptoscope's menu reading

## Summary

**Goal:** A converted scheme has its own menu colors, patterns, dividers and pop-up buttons in every scheme that holds them, and the report can say how exact they are.

**Problem:** The converter of plan 0026-dxy draws menus from a scheme's Kaleidoscope 2 art only. Six of the 18 example schemes keep their menu colors in Kaleidoscope 1's format, and those menus stay Platinum's. Five schemes have a pattern on the menu's body, and it is not drawn. All converted menu parts are reported as unchecked, because the pinned Scriptoscope (0.11.0) draws no menu to compare with.

**Approach:** Move to the Scriptoscope release that holds its pull request 709, take the old menu colors from its `readMenuAppearance`, draw body patterns and dividers in our own style sheet, and check the pop-up button against its `composePopupButton`.

---

# Part 1 — Design

## Current State

Read on 2026-12-31 and 2027-01-01.

**Scriptoscope.** Pull request 709 was merged on 2026-12-30. It is in no release yet: the newest is 0.12.0, from before the merge. It adds two functions:

- `readMenuAppearance(theme)` returns the menu bar, the dropdown and the divider as colors and art, for both generations of Kaleidoscope. It draws nothing.
- `composePopupButton(theme, {label, pressed, disabled, minWidth, height, fontSize})` draws a pop-up button to pixels and runs in Node. It also reads the one-piece art, ids -8224 to -8222.

The option `opaqueCicnIds` is gone there: every load prepares the palettes.

**Scriptoscope's issue 715** splits the work: Scriptoscope reads and draws scheme art, and the host owns opening, closing, keyboard, focus and commands. Its maintainer accepted the split and waits for one answer from Classicy: would the converter use functions that draw whole menu parts?

**The converter** (`packages/kaleidoscope-converter/src/parts/menus.ts`) converts the menu bar, menus, `menu.solo` and the pop-up menu from Kaleidoscope 2's art. For an old scheme, `OLD_ART` only recognizes the ids and the report names them. `BODY_PATTERN_REASON` in `src/models/face.ts` is the note on a body pattern that is not drawn.

**Kaleidoscope 1's menu colors, as Scriptoscope reads them:**

| Resource | Where the colors are |
|---|---|
| -12288, 20 by 8 | fill (8,1), ink (8,2), shadow (8,3), divider rows (8,4) and (8,5) |
| -12287, selected, 8 by 4 | (1,0), (2,1), (6,3) |
| -12272, the dropdown | the same places |

## Decisions

- **Wait for the Scriptoscope release that holds pull request 709, expected as 0.13.0, and move the pin from 0.11.0 straight to it.** — The converter pins an exact published version. A commit of an unreleased branch cannot be a dependency of a published package.
- **Change the version, the digests and the recorded commit together, and run `check:pixels` in both browsers on the Reference scheme and on 1138 before any other change.** — The converter's AGENTS.md asks for it. A difference that comes from the new version must not be mixed with one from our own change.
- **Take Kaleidoscope 1's menu colors from `readMenuAppearance`, not from our own reading of the pixels.** — Scriptoscope owns reading, by the split of its issue 715. One reading of these colors is enough.
- **Draw body patterns and dividers in our style sheet, by the rules below.** — Scriptoscope draws no menu, and a menu's size is known only in the page.
- **Check the pop-up button against `composePopupButton`, and let its result replace `unchecked` in the report.** — It is the first drawing of a menu part that runs without a browser.

### Rejected alternatives

- **Read Kaleidoscope 1's colors with our own code now** — The code would be thrown away when the release is out, and two readings could differ.
- **Install Scriptoscope from its main branch** — The converter is a published package and pins published versions.

## Design

### The move to the new Scriptoscope

`SCRIPTOSCOPE_VERSION`, the dependency, the digests in `test/thirdParty.test.ts`, `scripts/schemes.lock.json` and every other place that holds the commit. The calls that pass `opaqueCicnIds` drop it.

Also try its StuffIt reading under Node. If it reads all 18 example schemes as our copy in `vendor/` does, the copy can go.

### Old menu colors

For the six schemes that have only Kaleidoscope 1's menus: platinum-8, slimes, system7-nostalgia-silver, black-platinum, apple-lisa and apple-platinum-2. The bar, its titles, the dropdown, the selected row and the divider take their colors from the table above. The report says that the colors come from the old format.

### Body patterns and dividers

- **Body pattern:** 1990, animals, crayon-os, evolution and monkey-paradise.
- **Divider:** art without tiling is widened at the first middle column, C. Tiled art takes column C + (i mod (W - 2C)) for column i of the middle, where W is the art's width.
- **Measures to test with:** the bar is 20 pixels high and a row 16. The divider is element -12235.

### Pop-up button check

`check:pixels` compares the button with `composePopupButton`: normal, pressed and disabled, at several widths. The one-piece art -8224 to -8222 is converted as well, where a scheme has only that.

### Art with no record of its slices

Push buttons in apple-platinum-2, black-platinum, platinum-8, slimes and system7-nostalgia-silver, and the tab pane of apple-platinum-2, are stretched whole today, which the report says. Kaleidoscope has a default record for such art (`cinf` 0). Find out what it holds and use it.

### Error Handling

A scheme file is untrusted input. What `readMenuAppearance` returns is checked like every other value before it is written into a style sheet, and the limits on size and colors stay in front of it.

### Edge Cases

- A scheme with both generations of menu art keeps using the newer one.
- Some old schemes hold only part of the colors. What is missing stays Platinum's, and the report names it.
- Faint text: the converter keeps Platinum's text color where a scheme's does not show on its ground. The same rule holds for the old colors, unless the owner decides otherwise.

## Testing

- **Unit:** the colors of an old bar, dropdown and selected row, from a small made-up scheme, and each divider rule at two widths.
- **By hand:** `check:pixels` on Reference and the 18 schemes in Chromium, and on Reference in Firefox.
- **New test material:** four schemes that Scriptoscope's author made and published since 0.11.0. All four convert today.
- `test/fixtureReport.test.ts` is not weakened without the owner. A part that goes from unchecked to exact makes it stricter.

## Scope

**In scope:**

- The new Scriptoscope version
- Kaleidoscope 1's menu colors
- Menu body patterns and dividers
- The pop-up button's check and its one-piece art
- Art that has no record of its slices

**Out of scope:**

- How menus open, close and take the keyboard — The core has this, and a scheme holds nothing for it.
- A menu drawn by Scriptoscope — It waits for the answer on its issue 715.
- The Application Switcher's grip — Scriptoscope does not read it, and nobody has asked for it.

## Open Questions

- [ ] Should Scriptoscope draw whole menu parts to pixels? The converter would use it to check menus, which are unchecked today. The recommendation is yes, and a reply is drafted but not sent. — Robbie Byrd
- [ ] Should Escape close an open menu? Under Platinum and System 7 it does not today. This is the core's behavior and not the converter's, so it may belong in a story of its own. — Robbie Byrd
- [ ] Is a faint text color that the scheme chose kept, or replaced with Platinum's, in the old menus too? — Robbie Byrd
