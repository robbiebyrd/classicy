---
id: 0029-baf
title: Converter menus from Scriptoscope's menu reading
type: dsgn
status: pending
priority: "3"
effort: M
created: "2027-01-01T00:13:09.188Z"
updated: "2027-01-01T01:01:13.010Z"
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

**Problem:** The converter of plan 0026-dxy draws menus from a scheme's Kaleidoscope 2 art only. Six of the 18 example schemes keep their menu colors and pop-up buttons in Kaleidoscope 1's format, and those stay Platinum's. Five schemes have a pattern on their menus, and it is not drawn. No converted menu part can be called exact, because the pinned Scriptoscope (0.11.0) draws no menu to compare with.

**Approach:** Move to Scriptoscope 0.13.0 when it is on npm, take the old menu colors from its `readMenuAppearance`, draw patterns, borders and dividers in our own style sheet by the rules of its contract, and check the pop-up button against its `composePopupButton`.

---

# Part 1 — Design

## Current State

Read on 2027-01-01: the comment of 2026-12-30 on Classicy's issue 417, the documents it links to, and the menu resources of the Reference scheme and the 18 example schemes.

**Scriptoscope.** Pull request 709 was merged on 2026-12-30. It goes out with 0.13.0, which is prepared but not on npm: the release check on its `main` failed (its issue 721). The newest version on npm is 0.12.0. Both new functions are marked experimental, are asynchronous and run in Node:

- `readMenuAppearance(theme)` returns the menu bar, the dropdown and the divider as colors and art, for both generations of Kaleidoscope, and a list of resources that it could not use. It draws nothing.
- `composePopupButton(theme, { label, pressed, disabled, minWidth, height, fontSize })` draws the closed pop-up button to pixels. Without a label it is the face alone. It returns `null` when the scheme has no art for that state.

**How good the pop-up button is.** Scriptoscope's author compared it with captures of real Kaleidoscope 2.3.1 on System 7.5.5: apart from the label, 17 of 19 schemes match exactly. Measured were a height of 20 and widths of 140, 144 and 224. This makes it the first menu part with evidence from a real Mac.

**To look at:** the [live example](https://khawkins98.github.io/scriptoscope/examples/menu-bar/) shows working menus with a scheme picker.

**The contracts** hold every rule: [menu appearance](https://github.com/khawkins98/scriptoscope/blob/main/docs/spec/engine/menu-appearance.md) and [pop-up button](https://github.com/khawkins98/scriptoscope/blob/main/docs/spec/engine/popup-button.md).

**What the 18 schemes hold:**

| Schemes | Menu bar and menus | Pop-up button |
|---|---|---|
| platinum-8, slimes, system7-nostalgia-silver, black-platinum, apple-platinum-2 | Kaleidoscope 1's colors only | Kaleidoscope 1's one-piece art only |
| apple-lisa | Kaleidoscope 1's colors, and a newer divider | Kaleidoscope 1's one-piece art only |
| crayon-os | newer art, with patterns | the newer text section, with no arrow section |
| the other 11 | newer art; 1990, animals, evolution and monkey-paradise have patterns | newer art |

**Scriptoscope's issue 715** splits the work: Scriptoscope reads and draws scheme art, and the host owns opening, closing, keyboard, focus and commands. Its maintainer accepted the split and waits for one answer from Classicy: would the converter use functions that draw whole menu parts? Story `0342-6p4` holds the draft of that answer.

**The converter** (`packages/kaleidoscope-converter/src/parts/menus.ts`) converts the menu bar, menus, `menu.solo` and the pop-up menu from Kaleidoscope 2's art. For an old scheme, `OLD_ART` only recognizes the ids and the report names them. `BODY_PATTERN_REASON` in `src/models/face.ts` is the note on a pattern that is not drawn. It uses none of the loader options that changed in 0.13.0, and not `renderWindow`, whose frame for a collapsed window changed.

**Kaleidoscope 1's colors, as the contract gives them** (x, y):

| Resource | Size | Fill | Ink | Shadow | Divider rows |
|---|---|---|---|---|---|
| -12288, bar and titles | 20 by 8 | (8, 1) | (8, 2) | (8, 3) | (8, 4), (8, 5) |
| -12287, selected title and row | 8 by 4 | (1, 0) | (2, 1) | (6, 3) | |
| -12272, dropdown | 8 by 4 | (1, 0) | (2, 1) | (6, 3) | |

## Decisions

- **Wait for Scriptoscope 0.13.0 on npm, and move the pin from 0.11.0 straight to it.** — The converter pins an exact published version. A commit of an unreleased branch cannot be a dependency of a published package.
- **Change the version, the digests and the recorded commit together, and run `check:pixels` in both browsers on the Reference scheme and on 1138 before any other change.** — The converter's AGENTS.md asks for it. A difference that comes from the new version must not be mixed with one from our own change.
- **Take Kaleidoscope 1's menu colors from `readMenuAppearance`, not from our own reading of the pixels.** — Scriptoscope owns reading, by the split of its issue 715. Some schemes keep these colors under a clear mask, which its loader already handles.
- **Never mix the two generations within the bar or within the dropdown.** — The contract's rule: a group uses the newer art only when all its faces are there, and otherwise the old colors. The divider is chosen on its own, so apple-lisa keeps its newer one.
- **Draw patterns, borders and dividers in our style sheet, by the contract's rules.** — Scriptoscope draws no menu, and a menu's size is known only in the page.
- **Check the pop-up button against `composePopupButton`, without a label, and let the result replace `unchecked` in the report.** — It is the first drawing of a menu part that runs without a browser, and it was compared with real Kaleidoscope.

### Rejected alternatives

- **Read Kaleidoscope 1's colors with our own code now** — The code would be thrown away when the release is out, and two readings could differ.
- **Install Scriptoscope from its main branch** — The converter is a published package and pins published versions.

## Design

### The move to Scriptoscope 0.13.0

`SCRIPTOSCOPE_VERSION`, the dependency, the digests in `test/thirdParty.test.ts`, `scripts/schemes.lock.json` and every other place that holds the commit.

Also try its StuffIt reading under Node. Our copy in `vendor/` is the decoder on its `main`, byte for byte. If the package reads all 18 example schemes as the copy does, the copy can go, except for what request 5 of story `0342-6p4` is about: a BinHex file with an empty data fork still fails there.

### Old menu colors

For the six schemes of the table. The bar, its titles, the dropdown, the selected title and row, and the divider take their colors from `readMenuAppearance`.

- A scheme with no -12272 takes the dropdown's colors from -12288. system7-nostalgia-silver is the one.
- The report says that the colors come from the old format, and names what the function lists under `issues`.

### Patterns and borders

- **Pattern:** it covers the whole surface, and the border is drawn over it. The border's picture is clear where the surface shows. 1990, animals, crayon-os and monkey-paradise have patterns on the menu bar too, not only on menus.
- **Border:** a tiled one repeats its whole middle. An untiled one extends the first column, or row, of its middle, where a CSS stretch spreads the whole middle. Look at which untiled menu art has a middle that is not one color along its length, and draw that from its first column.

### Dividers

- Untiled: the two ends, and the first middle column, C, between them.
- Tiled: column C + (i mod (W - 2C)) for column i of the middle, where W is the art's width. With a middle of 0 the space between the ends stays empty.
- Old format: the two rows of color of -12288.
- Measures to test with: the bar is 20 pixels high and a row 16. The divider is element -12235.

### Pop-up button

- `check:pixels` and the converter compare the face with `composePopupButton`: normal, pressed and disabled, at the three measured widths.
- **The one-piece art, -8224 to -8222, 30 by 15,** for the six old schemes. The contract gives the source of every column and row: the ends are copied, column 3, column 11 and row 4 are extended, the divider is columns 8 to 10, and the arrow is a block of 10 by 6.
- **A text section with no arrow section** covers the whole button (measured). That is crayon-os, whose pop-up menu is reported as not converted today.
- beos-r503 has both kinds of art. The newer one is used.
- The arrow-only buttons and the small arrows stay unchecked: Scriptoscope's author has not seen when Kaleidoscope draws them.

### Art with no record of its slices

Push buttons in apple-platinum-2, black-platinum, platinum-8, slimes and system7-nostalgia-silver, and the tab pane of apple-platinum-2, are stretched whole today, which the report says. Kaleidoscope has a default record for such art (`cinf` 0). Find out what it holds and use it.

### Error Handling

A scheme file is untrusted input. What `readMenuAppearance` returns is checked like every other value before it is written into a style sheet, and the limits on size and colors stay in front of it. It reports an unusable resource and goes on. `composePopupButton` rejects when art fails to decode: that state is then reported, and the other parts are converted.

### Edge Cases

- What an old scheme lacks stays Platinum's, and the report names it.
- Faint text: Scriptoscope hands on the scheme's own colors and leaves contrast to the host. The converter keeps Platinum's text color where a scheme's does not show on its ground. The same rule holds for the old colors, unless the owner decides otherwise.
- windows-95 gives a disabled pop-up button's label the button's own gray, so it cannot be seen, as in the original.
- `menu.solo` (-12234 to -12232) is not read by `readMenuAppearance`. It stays as it is.
- Both functions are experimental, so their shape may change in a minor version. The exact pin covers that.

## Testing

- **Unit:** the colors of an old bar, dropdown and selected row, from a small made-up scheme; the dropdown with no -12272; each divider rule at two widths; an untiled border whose middle is not one color.
- **By hand:** `check:pixels` on Reference and the 18 schemes in Chromium, and on Reference in Firefox.
- **New test material:** Castle, Brickworks, Bonn and Midnight 2027, four schemes that Scriptoscope's author made and published. All four convert today.
- `test/fixtureReport.test.ts` is not weakened without the owner. A part that goes from unchecked to exact makes it stricter.

## Scope

**In scope:**

- Scriptoscope 0.13.0
- Kaleidoscope 1's menu colors
- Patterns, borders and dividers of menus
- The pop-up button's check, its one-piece art and a button with no arrow section
- Art that has no record of its slices

**Out of scope:**

- How menus open, close and take the keyboard — The core has this, and a scheme holds nothing for it.
- A menu drawn by Scriptoscope — It waits for the answer on its issue 715.
- The Application Switcher's grip — Scriptoscope does not read it, and nobody has asked for it.

## Open Questions

- [ ] Should Scriptoscope draw whole menu parts to pixels? The converter would use it to check menus. The recommendation is yes. The draft answer is in story 0342-6p4 and has not been sent. — Robbie Byrd
- [ ] Should Escape close an open menu? Under Platinum and System 7 it does not today. This is the core's behavior and not the converter's, so it may belong in a story of its own. — Robbie Byrd
- [ ] Is a faint text color that the scheme chose kept, or replaced with Platinum's, in the old menus too? — Robbie Byrd
