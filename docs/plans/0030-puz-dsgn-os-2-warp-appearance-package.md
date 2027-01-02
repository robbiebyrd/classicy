---
id: 0030-puz
title: OS/2 Warp Appearance Package
type: dsgn
status: pending
priority: "3"
effort: XL
created: "2027-01-02T04:17:29.472Z"
updated: "2027-01-02T19:54:06.542Z"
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

**Related work.** Pull request 423 (open) adds optional layout keys and 55 icon kinds to the core, and this work is based on its branch, so the new package covers them from the start.

## Decisions

- **The model is OS/2 Warp 4, September 1996.** — Robbie, 2027-01-02. Its WarpCenter bar is close to the taskbar Classicy has, and a Warp 3 theme can be added later.
- **The package copies Warp 4's look and its main shell: the WarpCenter bar along the top, the Window List, and minimized windows that return from that list.** — Robbie, 2027-01-02. These are the parts people recognize Warp by.
- **Each new behavior is an optional layout flag in the core; absent, it keeps today's behavior.** — The repository's hard rule, so Platinum, System 7 and Windows 98 do not change.
- **The interface font is Workplace Sans, Alex Taylor's outline recreation of WarpSans, at 11 px.** — Assumed: its [2009 release notes](https://www.os2world.com/cms/index.php/past-news/84-news/80-software/16921-) put it under the SIL Open Font License, so it can ship with its notice. The license text and the match with WarpSans are checked before it is added.
- **The package ships IBM's own Warp 4 icons, pointers, sounds and desktop bitmap.** — Robbie, 2027-01-02. The other packages do the same with Apple's and Microsoft's art, and an inventory records each file's source.
- **The files come from the Internet Archive's English evaluation disc of Warp 4 ([`IBMOS2Warp49.023EvalEnglish`](https://archive.org/details/IBMOS2Warp49.023EvalEnglish)), which also runs in the emulator for reference captures.** — Robbie, 2027-01-02. The Windows 98 art was read from an Internet Archive disc too.
- **WarpCenter is the core's existing taskbar with new optional keys, not a second bar component.** — Assumed: `ClassicyTaskbar` already has docking, the reserved band, the status area, the clock and keyboard focus. A second component would repeat all of it.
- **Every open window is reached through a new core Window List, behind a layout flag.** — It is how Warp finds hidden windows, and no existing part does it. WarpCenter shows no button for each window.
- **Every new core component is styled in every Appearance Package: Platinum, System 7, Windows 98 and OS/2 Warp.** — Robbie, 2027-01-02. Here that is the Window List. Only Warp turns it on by itself, but it is exported, so a host can show it under any package.
- **Minimizing keeps its present meaning: the window is hidden and its state is kept.** — Warp's default was to hide too ([Toasty Tech](https://toastytech.com/guis/os24.html)). The Minimized Window Viewer is an option of Warp's that is left out.
- **The Trash is shown as the Shredder, but still keeps files until it is emptied.** — Assumed: Warp's Shredder deleted at once. Losing a visitor's files because they changed the theme would be wrong.
- **Mouse button 1 still drags icons.** — Assumed: Warp used button 2, but on the web that button is expected to open a menu, and the chosen shell did not include it.
- **One theme, Warp 4's default colors, ships first. The color schemes on the disc follow as presets if they can be read exactly.** — Assumed: each scheme is a recoloring of one stylesheet, as in the Windows 98 package.
- **The work is based on pull request 423's branch, `feat/core-parts`, and does not wait for its merge.** — Robbie, 2027-01-02. That branch changes the same layout schema and adds 55 icon kinds that a new package must cover.

### Rejected alternatives

- **A disc of Robbie's own.** — Robbie chose the Internet Archive's copy. It would be a certain source, but the art would wait for it.
- **Redrawing all art.** — Robbie chose IBM's originals. Redrawing is slower and never an exact match.
- **A new WarpCenter component beside the taskbar.** — It would duplicate the taskbar's docking, band, tray and clock, and each fix would be made twice.
- **Package checks in the core (`if os2warp`).** — The repository forbids them. A behavior is a layout flag that any package can declare.
- **The look alone.** — Robbie chose the shell too. It would put Warp's colors on a desktop that works like Windows 98.
- **The full Workplace Shell (settings notebooks, tear-off templates, work areas).** — Robbie chose the main shell. These change how files and apps work.
- **Warp 3 as the model.** — Robbie chose Warp 4. Its LaunchPad resembles no existing part of Classicy.
- **Both releases as two themes of one package.** — Robbie chose Warp 4. A theme can not change a package's layout, so one release would have the wrong launcher.

## Design

### The package

`packages/appearance/os2warp`, published as `@classicy/appearance-os2warp`, id `os2warp`, name "OS/2 Warp 4". It follows `packages/appearance/windows98`: `src/index.ts` registers the assets, sounds and font and then the package; `src/os2warp.json` holds the theme, layout, knobs, color families and font families; `src/os2warpApps.ts` holds the display names; `src/styles/os2warp.scss` is one `@layer classicy.package` block that includes one partial per component. It reaches the core only as `@classicy/classicy` and imports nothing from another package.

### Layout

Declared with keys that exist: `menuBar.placement: "window"`, `window.collapse: "minimize"`, `window.zoom: "maximize"`, `window.titleDoubleClick: "zoom"`, `window.frameEdges: "resize"`, `window.systemMenu: true`, `dialog.caption: "titled"`, `desktop.iconGridOrigin: "top-left"`, `scrollBar.fitsBars: "shown"`. Keys whose only value is `"windows"` (`menu.keys`, `finder.commands`, `files.names` and others) bring Windows wording or rules. Each is declared only where a capture or IBM's documentation shows that Warp did the same.

### WarpCenter (core: new keys of `layout.taskbar`)

| Key | Warp 4 | Absent |
|---|---|---|
| `taskbar.defaultEdge` | `"top"` | `"bottom"` |
| `taskbar.windowButtons` | `false` | `true`: a button for each window |
| `taskbar.startTooltip` | the OS/2 button's own text | "Click here to begin." |

An edge that the user chose by dragging (`Desktop.taskbar.edge`) wins over `defaultEdge`. The OS/2 button opens the existing Start menu. Quick Launch stands in for WarpCenter's tray of objects, and the status area and clock follow at the right. In the captures the bar is 22 px high, its last row a black line.

### Window List (core: new `layout.windowList` flag)

A new `ClassicyWindowList`, mounted by `ClassicyDesktop` only under the flag. It is a small window that lists every open primary window by title, hidden ones included, with the windows of one app indented under it as the capture shows. It reads the window registry (`Window/ClassicyWindowRegistry.internal.ts`) and sends its `activate` and `restore` commands, so a window comes back by the same path that a taskbar button uses.

- **Opened by** a WarpCenter button, by Ctrl+Esc where the browser lets that key through, and by pressing both mouse buttons on the desktop. Under this flag Ctrl+Esc opens the list and not the Start menu.
- **Used by** the arrow keys and typing a title; Enter or a double-click goes to the window and closes the list; Escape closes it.
- **Kept out of** its own list, the saved state and the analytics page titles.

`ClassicyWindowList` is public: a host passes `open` and `onClose` and can show it under any package, with or without the flag. Each package therefore draws it:

| Package | How the list is drawn |
|---|---|
| Platinum | its list box and its highlight color, in its own window frame |
| System 7 | its flat list with the inverted selection, in black and white and in color |
| Windows 98 | its sunken list and Selected Items color, in every color scheme; also the bar's Window List button, since this package draws the taskbar |
| OS/2 Warp 4 | from the captures |

Mac OS 8, System 7 and Windows 98 had no such window, so there is nothing to measure. Each package reuses the knobs and colors of its own list box. Platinum and System 7 draw no taskbar, so the bar's button does not appear there. Packages made by the Kaleidoscope converter inherit Platinum's rules, and the plan checks that the list reaches them.

The schema's rule that minimizing needs a taskbar becomes: minimizing needs a taskbar, as today, and either its window buttons or a Window List. `windowButtons: false` without a Window List is refused, since a minimized window would be lost.

### Window frames and controls

Measured from the Toasty Tech capture at 640 x 480: a 4 px beveled frame, a 16 px title bar filled only behind the title, the system-menu icon at its left, and three flat boxes at its right (close, hide, maximize). The scroll bars have arrows at both ends and a ribbed thumb. Menus, push buttons, check boxes, radio buttons, entry fields, sliders, progress bars, lists, trees and dialogs are drawn to match reference captures. Tabs are drawn as Warp 4's notebook tabs, each in its own color from the theme's `notebook` color family.

The captures use a reduced palette (`#CECECE` where the documented gray is `#CCCCCC`, `#2900AD` for the active title). Final colors are read from the system's own defaults on the disc and checked against a true-color capture.

### Art, names, font and sounds

`docs/os2warp-asset-inventory.md` lists every icon, system-art, pointer, wallpaper and sound key Classicy reads, with its source file and resource id or its stated fallback; a test fails when it and the registration disagree. Images are lossless WebP and pointers PNG, as in the other packages. Apps, the Trash and the startup disk take Warp's names where Warp had an equal (Shredder, OS/2 System Editor, Drive C). Workplace Sans ships with its license text.

### Release

A new published package needs the version sync and publish steps in `.github/workflows/push.yml`, the npm trusted-publishing bootstrap (run by Robbie shortly before the merge), `create-classicy`, the host-types check, the Storybook and example wiring, and the README, reference and release notes.

### Error Handling

An invalid layout is refused when the package registers, with a `ClassicyAppearance` log entry, as today. A missing or failed sound or image falls back as the asset registry already does. If the Window List's target window closes while the list is open, its row disappears and the selection moves to the next one.

### Edge Cases

- **Switching packages with windows hidden.** They stay hidden in the saved state. A package that shades instead of minimizing shows them as it does for Windows 98 today; a test covers the switch both ways.
- **A taskbar edge saved under Windows 98.** The setting is shared, so a bar dragged to the bottom stays there under Warp. A bar never moved takes each package's default.
- **No open windows.** The list opens and says so.
- **Touch screens.** There is no second button and no Ctrl key, so the WarpCenter button is the way in.
- **A modal dialog is open.** The Window List does not open, as the Start menu does not.

## Considerations

- **Security:** The disc image and everything extracted from it are untrusted: they are unpacked in an empty directory, and nothing on them is run outside an emulator without network access. Untrusted (HyperCard) actions get no new way to open or change windows.
- **Performance:** Art is emitted as files and not inlined, so a host that does not load the package pays nothing. The core grows by the Window List and the taskbar's keys.

## Testing

- **Unit tests** for each new layout key, present and absent, and for the schema's new rule.
- **Window List tests**: order, hidden windows, keyboard use, both mouse buttons, a window closing while the list is open, and a modal dialog.
- **Package tests** like Windows 98's: registration, full key coverage, source imports, inventory, published files and styles without literal colors or pixels.
- **Unchanged packages**: the visual parity check must show no changed pixel in any existing story of Platinum, System 7 and Windows 98. Their new Window List stories are additions.
- **Every package styles the Window List**: a repository test reads each package's compiled stylesheet and fails when one lacks a rule for a part of the list. Each package also has a story with the list at rest, with a selection, with grouped windows and empty.
- **Visual check**: a Storybook story for each control and a desktop scene, beside captures of Warp 4 from an emulator at the same size. Window frames, menus and controls are compared by pixel; text by eye, since an outline font cannot match a bitmap one exactly.
- **CI's five checks** before each push.

## Scope

**In scope:**

- The Warp 4 look for every control and bundled app that the other packages draw.
- The Window List's look in Platinum, System 7 and Windows 98.
- WarpCenter as a taskbar arrangement, the Window List, and minimized windows that return from it.
- Warp 4's icons, pointers, sounds, desktop bitmap and names, with an inventory.
- Tests, Storybook stories, documentation and release steps for the new package.

**Out of scope:**

- Warp 3, its LaunchPad and its art — Robbie chose Warp 4. A theme can be added later.
- Settings notebooks as a behavior, templates, work areas and dragging with button 2 — Part of the full Workplace Shell, which Robbie turned down.
- The Minimized Window Viewer — An option in Warp, not its default.
- WarpGuide, VoiceType and the Warp boot sequence — Not part of the main shell.
- WarpCenter's drive gauge and system monitors — Classicy's file system has no capacity or free space to show.
- Screen savers — The package offers none at first, and the Screen Saver panel already says so for such a package.

## Open Questions

- [ ] Notebook tab colors, the three title-bar boxes when pressed, and the disabled states: settle each from Warp 4 running in an emulator. — implementer
