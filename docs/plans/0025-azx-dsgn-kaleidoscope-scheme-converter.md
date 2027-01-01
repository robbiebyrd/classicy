---
id: 0025-azx
title: 'Kaleidoscope scheme converter: one Appearance Package per scheme'
type: dsgn
status: pending
priority: "3"
created: "2026-12-28T18:28:10.205Z"
updated: "2026-12-29T04:39:48.417Z"
tags:
  - appearance
  - kaleidoscope
  - tooling
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
  web:
    issue417: https://github.com/robbiebyrd/classicy/issues/417
    scriptoscope: https://github.com/khawkins98/scriptoscope
---

# Kaleidoscope scheme converter: one Appearance Package per scheme

## Summary

**Goal:** A command-line tool turns one Kaleidoscope scheme file into one Classicy Appearance Package that a host imports like any other, drawing the scheme's window frames, controls, menus, icons and desktop pattern. Every icon the scheme holds is registered, and the core declares each kind of system icon it lacked.

**Problem:** A host author who wants a Kaleidoscope scheme as a Classicy look has no supported path. Scriptoscope can read scheme files, but the one demo that shows a scheme in Classicy (issue 417) paints a canvas over each window, overrides Platinum's sheet with 27 `!important` declarations and loads Scriptoscope at run time.

**Approach:** At conversion time the tool asks Scriptoscope's compositors to draw each part at a few sizes, fits a small model to what they drew, checks the model against them, and writes CSS for Classicy's existing markup in a cascade layer above a copy of Platinum's rules. Nothing of Scriptoscope runs in the page.

---

# Part 1 — Design

## Current State

A spike on 2026-12-28 (scratch files only, nothing in this repository) showed the approach works for document windows:

- A Node script of about 500 lines calls three Scriptoscope exports at build time (`loadKaleidoscopeScheme`, `PixelBuffer`, `composeWindowChrome`), composes each window at a few sizes, sorts the frame's pieces into fixed, stretching and title-following ones, cuts the art and writes CSS for Classicy's existing window markup. The rest of the look is Platinum's own Sass compiled under the new package id, as `storybook/.storybook/mirrored.scss` does.
- For two schemes (Scriptoscope's Reference scheme and 1138) the converted document window matched Scriptoscope's own render pixel for pixel in Chromium: 60 captures, 1,162,722 frame pixels, none different. Title text and the content area were left out of the comparison.
- No change to the core, no Scriptoscope at run time, no `!important`.
- Of the 19 schemes checked (Reference plus the 18 in Scriptoscope's repository), 5 use Kaleidoscope's built-in frame and carry no frame art. Of the 14 with frame art, 6 document windows fit the spike's frame model, 2 need only a title at the left end, and 6 have sides with several stretching segments (equal shares, the remainder to the last segments).
- Each converted package repeats Platinum's whole sheet, about 0.95 MB parsed (39 to 46 KB gzipped); the scheme's own rules and art are 35 to 46 KB.
- The spike's package imports `@classicy/appearance-platinum` and spreads its registered package under a new id, so a host that loads a converted package has Platinum registered too. Fonts, cursors, sounds and every icon the scheme does not replace come from Platinum through the asset registries' fallback.
- Resizing works, but the corner jumps when the grow box is grabbed: asked for (+45, +31), got (+50, +28) and (+52, +27). The core's resize adds one fixed number on both axes (`--window-resize-inset`, 5 px under Platinum), which fits a thin frame.
- `packages/create-classicy` is the precedent for a command-line package in this workspace.

Two ways to combine Platinum's rules with the scheme's were tried:

- **Dropping Platinum's partial** for a component the scheme draws (the first spike). Platinum's `Window` partial is one unit for every window kind, so dropping it left dialogs, alerts and palettes unstyled.
- **Keeping every Platinum partial in a lower cascade sub-layer** (`inherited`), with the scheme's rules in a higher one (`scheme`) and a short `reset` sub-layer between them. Sass moves a nested `@layer` out of the package's scope rule, so the compiled sheet is still one `@layer classicy.package` block. A higher sub-layer wins whatever the specificity, so no `!important` is needed. A browser script that compared the computed styles of the two variants listed what Platinum still painted on the document window: borders, box shadows and backgrounds on eight parts, `box-sizing` and `flex-shrink` on the control boxes, and the size and insets of the window's two pseudo-elements. A reset of eight short rules removed them, and the Reference scheme matched again: 30 captures, 714,886 pixels, none different. The sheet grows by Platinum's `Window` and `Button` rules (1,034,434 bytes against 960,684).

What a scheme holds, read from the 1138 scheme with Scriptoscope 0.11.0:

- 223 chrome elements: window frames of every kind with their pressed widget strips and grow boxes; push and bevel buttons; check boxes and radio buttons; scroll bars (both directions, two sizes, single and double arrows, pressed, inactive, nothing to scroll, ghost thumbs); sliders; progress indicators; tabs in two sizes; little arrows; disclosure triangles; pop-up arrow glyphs; the menu bar, menu items, the selected item, menu backgrounds and the divider line; list view colors; dialog and alert colors; the Finder header. Each element carries its art and a slice record (corner and side sizes, tile or stretch).
- 13 window types: document window, dialog, movable modal, alert, movable alert, pop-up window, three utility windows (titled, side-titled, untitled), and the collapsed forms of the document window and the three utility windows.
- 11 patterns (the desktop pattern, the utility pattern, the steps of the indeterminate progress bar), header colors for active and inactive windows, and 308 icons under 86 of Mac OS's system icon ids (the document, the folder, the Trash empty and full, the System Folder and its special folders, disks, badges), each at 32 and 16 pixels in 8-bit and 4-bit color.
- No cursors: Scriptoscope's decode returns none and its source names no cursor resource. No fonts and no sounds.

Scriptoscope's side (0.11.0 is the latest on npm; its repository was read at commit `7154905`):

- Its control compositors run under Node on a scheme's bytes (`loadOwnedKaleidoscopeScheme`): the push button without a label, the bevel button, both scroll bars, the slider, the progress bar, the tab, the disclosure triangle, the grow box and the list header all compose. The check box, the radio button and a labeled push button fail with `document is not defined`: they make a canvas. Found while planning (2026-12-28): it has no compositor that draws a menu, the menu bar, a pop-up button or the tab pane from a scheme; the bevel button's has no option for the large set; a tab composes at one width, and its label needs a browser; the header surface needs a browser. Every control compositor returns a promise.
- The built-in frame (schemes with no frame art) is drawn by `renderWindow`, which builds DOM elements. The function underneath it, `composeProceduralFrameChrome`, needs no DOM but is not exported.
- The published build decodes a raw resource fork (`.rsrc`) under Node but not StuffIt (`.sit`). Its decoder is a self-contained directory in its repository (`tools/sit-wasm`, package name `stuffit-wasm`, MIT, a 62 KB WebAssembly file wrapping munbox, also MIT). It reads StuffIt, BinHex, MacBinary and Compact Pro, ran under Node in the spike, and is not on npm.
- Of its 18 example schemes, 13 are `.sit` only and 5 are `.rsrc`.
- The published build has no export that writes a scheme file. The Reference scheme is built from code in its repository (`authoring/schemes/scriptoscope/`), is 189 KB, and is first-party under the repository's MIT license (`meta.json`). The 18 schemes under `themes/` are community work: Scriptoscope's `LICENSE` says each keeps its author's terms. Most say "freeware" with no written redistribution grant, Apple Lisa forbids redistributing its icons, two say "All Rights Reserved", and only Crayon OS grants redistribution in writing.

Classicy's side:

- Platinum has one Sass partial per component (45, among them Window, WindowFrame, Button, BevelButton, Checkbox, RadioInput, ScrollArea, Slider, ProgressBar, Tabs, LittleArrows, PopUpMenu, Menu, MenuBar, Table, ListBox, Icon, Desktop). `platinum.scss` and `storybook/.storybook/mirrored.scss` each list the 49 includes in the same order, and `MirroredPackage.test.ts` pins that the mirrored sheet's body is Platinum's. `platinum.scss` also loads the screen savers' partial, which reads a file the published package does not ship; `mirrored.scss` does not load it.
- The window kinds are document, modal (fixed or movable, with the alert trait), and utility (titled or untitled). There is no side-titled utility window and no pop-up window.
- Classicy draws its own scroll bars as `data-classicy-part` elements a package styles (`docs/architecture/controls.md`, "Scroll Bars"). The core also has a disclosure control, a window header band, table column headers with a selected state, and menu separators.
- The core publishes `--classicy-title-snap` on the title area (`docs/reference/04-01-windows.md`), which the spike's title rules read.
- A package's `css` is not validated at registration; its `layout` is validated by a strict schema (`ClassicyAppearancePackageSchema.ts`). An asset source may be a `data:` URI or a URL; icons, wallpapers and system art register under a package id and fall back to Platinum's.
- Classicy supports Chrome and Edge 120+, Safari 16.2+ and Firefox 113+ (`docs/HOSTING.md`, "Browser support").
- The root has `sass`, `pngjs` and `playwright` as development dependencies. `pnpm-workspace.yaml` lists `packages/*/*` and `packages/create-classicy`; `push.yml` sets and publishes each package's version, and `bin/syncPackageVersions.ts` does the same locally.
- A titled utility window is a utility window given the `utilityTitle` prop and a title; the class `.classicyWindowUtilityTitled` comes from the prop. The Application menu's grip is an element of the core's menu bar (`.classicyDesktopMenuAppSwitcherGrip`, with a `pressed` state).

Icons, read on 2026-12-28 after the owner's ruling on them:

- The 19 schemes hold 235 different icon ids between them. A scheme holds between 46 and 160 ids (the Reference scheme holds one, its own). Most ids are Mac OS's own, the same in every scheme: the generic document and folder, the special folders, file kinds, disks, servers, badges, and 16-pixel marks for list views and sharing windows.
- The core's icon tree (`ClassicyIcons.ts`) declares a system icon for about 50 of those ids. About 80 more kinds that schemes hold have no declaration: 27 special folders and suitcases, 12 file kinds, 4 drives, 12 network places, 4 badges, and 21 16-pixel marks, privilege signs and user signs.
- Some ids are no kind at all: a scheme's own icon (id -16455), ids no source names, and control art that Kaleidoscope 1 kept in 16-pixel icon resources (scroll arrows, check boxes, window boxes: 45 of the 83 ids in the "Platinum 8" scheme).
- The core inlines every picture of its tree into its bundle (294 files, 355 KB) and registers the whole tree for the default package, so Platinum draws a new declaration's picture with no registration of its own. An `icons` leaf may carry a small image, drawn at 16 pixels and under. A package may register leaves under a namespace of its own, as Windows 98 does under `windows98.`.
- Tests hold the tree to its files: the core's asset test wants a file for every leaf and a leaf for every file; Platinum's compares 48 core pictures with reference copies read from Mac OS 8.5's disk image (`packages/appearance/platinum/resources/mac-os-8.5-icons/`, read with machfs and macresources from Infinite Mac's "Mac OS 8.5 HD" image; no script of that reading is in the repository); System 7's and Windows 98's want a decision for every leaf, in `docs/system7-asset-inventory.md` and `docs/windows98-asset-inventory.md`.
- The "Platinum 8" scheme (Russell Silver Jr., 1998, freeware) was read as a source of base pictures. It holds 25 of Mac OS's system icons, of which 8 are among the roughly 90 kinds without a picture here, and it draws them in Mac OS 8.0's flat 256-color style: on the 13 ids it shares with the core's Mac OS 8.5 art, 466 to 932 of each icon's 1,024 pixels differ. Its own notes call it its author's rendition of Platinum, not a copy of the system's files.

## Decisions

- **One Appearance Package per scheme.** — The owner's choice on 2026-12-28, over one shared package whose schemes are themes. It is what the spike built and it works today; the cost is Platinum's sheet repeated in each package.
- **The design covers the whole scheme: window frames, every control, menus, patterns and icons.** — The owner's choice on 2026-12-28, over a first version with frames and push buttons only. Cursors are not part of it: a scheme holds none.
- **Every icon a scheme holds is exported as a Classicy icon and registered, and the core gains a system-level declaration for each kind of icon that had none.** — The owner's ruling on 2026-12-28. It replaces this design's first form, which listed an id with no path in the report and registered nothing for it. A converted package then shows the scheme's icon wherever a host draws that kind, and the declarations serve every package.
- **No declaration is added for the nine small signs, the privilege signs or the user signs: the first version adds up to 55 declarations, all 32-pixel pictures in groups the tree already has.** — The owner's rulings on 2026-12-29, which narrow the ruling above: skip the privilege and user signs; and skip the small signs and file them as a later update (story `0266-u86`). A scheme's pictures for these ids go under the package's own key.
- **The four other badges (shared, mounted, locked, script) are registered as system art beside the alias badge, and nothing draws them.** — The owner's ruling on 2026-12-29: register them, and use one only where the file system records its state. The core gains four system art keys (`sharedBadge`, `mountedBadge`, `lockedBadge`, `scriptBadge`) that no shipped package registers and nothing reads; a converted package registers its scheme's pictures under them. Read on `main` that day: a file entry records no sharing, no mounting and no attached script. It records a lock (`_readOnly`), and the owner ruled the same day that the locked badge stays registered only as well.
- **The default picture of a new declaration is Mac OS 8.5's own, read from its disk image as the repository's 48 reference icons were.** — The owner's choice on 2026-12-28, over the "Platinum 8" Kaleidoscope scheme they first named, once the comparison in Current State was shown: that scheme has 8 of the roughly 90 pictures needed, in Mac OS 8.0's style, beside a tree whose other art is Mac OS 8.5's.
- **A declaration is added only for an icon Mac OS 8.5 holds and whose kind is known; any other icon id of a scheme is registered under the package's own key, `kaleidoscope.icons.n<digits>` or `kaleidoscope.icons.p<digits>`.** — Assumed: a declaration needs a name and a default picture, and an id nothing names has neither. The scheme's own icon and the ids of applications are such ids. The report lists each with its key.
- **Control art that Kaleidoscope 1 kept in icon resources is counted in the report and not registered.** — Assumed: 16-pixel pictures of scroll arrows and check boxes are not icons, and registering them would add dozens of leaves no host can use. The rule is narrow: two id ranges, and a 16-pixel form only.
- **An icon's 16-pixel form is its leaf's small image, on every leaf; a 16-pixel picture alone never fills a 32-pixel declaration.** — Assumed: the registry takes a small image on any leaf, so the first form's "only where the tree has a small-icon entry" has no reason left; and a small picture scaled up would look worse than the default one, so it goes under the package's own key.
- **The new pictures live in the core's icon tree, with the declarations.** — Assumed from "system-level": the core's own test refuses a leaf without a file, and a declaration with no default picture would draw nothing under any package that does not register it. The cost is about 75 KB more art in every host's bundle.
- **System 7 and Windows 98 reuse their own generic icon of the kind for a new key, and keep the core's picture for a concept glyph.** — Assumed: it is the Fallback rule both inventories already state. Their own pictures for these kinds are left for later.
- **Storybook gains a page that lists every icon key with the picture each shipped package draws.** — The owner's request on 2026-12-29. It is where a person sees the new declarations, and it shows for each key whether the package supplies the picture or takes the default package's.
- **A scheme's alias badge is cut to the box of its opaque pixels, and one rule gives the core's badge element that box's size and place.** — Assumed: Mac OS keeps a badge as a 32-pixel picture that is empty but for one corner, and the core draws its badge picture whole, at a quarter of the icon's size. Measured on the 1138 scheme, the arrow is 9 by 9 pixels of a 32 by 32 picture, so uncut it would be drawn at about a quarter of its size.
- **The forms a scheme has for an inactive window are drawn: the progress bar, the disclosure triangles and the tab pane.** — The owner's approval on 2026-12-29. The core already marks the contents of a window that is not the active one, so these are rules of the converted sheet and need no change to the core.
- **A disclosure triangle steps through the scheme's turning frames when it opens and closes.** — The owner's approval on 2026-12-29. Assumed: a transition of a registered custom property that lasts 150 milliseconds, so that a triangle first drawn open does not play it; an engine without `@property` shows the end state at once.
- **The side-titled utility window, the pop-up window, small scroll bars, double-headed scroll bars and the alternate zoom box are built in the core, under a design of their own (`0027-oi2`).** — The owner's approval on 2026-12-29. Assumed for the split: each is a feature of the core that every shipped package must answer for, with choices this design does not hold. Until one lands, the converter reports its art as not converted or unused.
- **The tool is a new package in this workspace, beside `packages/create-classicy`, released at the shared version.** — The owner's choice on 2026-12-28, over a repository of its own and over Scriptoscope's demo repository. The converter writes CSS for Classicy's own markup and copies Platinum's rules, so here its tests break in the same pull request that changes either.
- **A part the tool cannot reproduce exactly is drawn from the scheme's own art as closely as CSS allows, and listed in the report.** — The owner's choice on 2026-12-28, over keeping Platinum's look for that part and over refusing the scheme. A converted package then looks like its scheme everywhere; the cost is parts that can be subtly wrong, so the report must say which ones and by how much.
- **The core gains one optional window layout key that makes a resize follow the pointer from where the grow box was grabbed; converted packages set it.** — The owner's choice on 2026-12-28, over leaving the core alone and over changing the resize for every package. Absent, the core keeps today's fixed inset, so Platinum, System 7 and Windows 98 do not change, which is the repository's rule for a layout flag. One number cannot fix it from CSS: the Reference scheme would need 0 px across and 8 px down, 1138 would need -2 and 9, and both change with the point of the grab.
- **The tests that always run use Scriptoscope's Reference scheme, committed as a fixture; an on-demand check downloads the 18 example schemes at a pinned commit into an ignored folder.** — The owner's choice on 2026-12-28, over fetching every scheme at test time and over committing example schemes. The Reference scheme is Scriptoscope's own work under MIT and was made to exercise every part; the example schemes keep their authors' terms, so none of them is committed here.
- **The tool bundles Scriptoscope's StuffIt decoder, with its two MIT notices.** — The owner's choice on 2026-12-28, over waiting for a fix in Scriptoscope and over calling an extractor the user has installed. Most schemes come as `.sit` (13 of the 18 examples), so without it few people could use the tool, and the wider check could cover only 5 schemes.
- **Scriptoscope's compositors are the reference: the tool samples what they draw and never applies a scheme's placement rules itself.** — The spike's method. Kaleidoscope's rules stay in one place, a new rule in Scriptoscope needs no change here, and every part is checked against the same reference. Where a compositor cannot run under Node, the tool falls back to the part's own art and slice record.
- **The 55 new icon keys keep the names the implementation plan lists (1.4).** — The owner approved all 55 on 2026-12-29. They are public API once merged, so a rename needs the owner.
- **The scheme's rules sit in a cascade sub-layer above a copy of Platinum's rules, with a reset sub-layer between.** — The second spike. Every part the scheme does not draw stays as Platinum draws it, a converted part wins whatever Platinum's specificity, and the converter does not depend on how Platinum splits its partials.
- **A converted package keeps the core's and Platinum's sizes, and sets a size only where the scheme has one.** — The package's sub-layers follow the core's layer and the copy of Platinum's rules, so one size declaration there replaces every size rule of that part, whatever its selector: a push button would lose its least height and width. The scheme sets a scroll bar's thickness, a sprite's size, a tab's height and a window's smallest size; a push button, a pop-up menu and a menu row keep theirs. Found on 2026-12-29, when the implementation plan was checked against `main` after pull requests 419 and 420.
- **A state the core marks only on a child element is keyed with `:has()`, in a rule of its own.** — The owner's ruling of 2026-12-29, asked against adding state classes to the core: Firefox 113 to 120, which the core supports, cannot read `:has()` and drops the whole rule it stands in, so such a rule holds no other selector, and those browsers show the part's plain form (a mixed radio button, a pressed little arrow, a tab scroll arrow at the end of its travel). The core's own sheets give every `:has()` a fallback; a converted package has none to give, since the state is nowhere else in the markup.
- **The tool ships Platinum's rules already compiled, under a placeholder id; it compiles no Sass at conversion time.** — The tool then needs no Sass compiler and no Classicy source at run time, and a conversion is a text substitution plus the scheme's own rules. A test pins that the copy is Platinum's compiled sheet.
- **Every converted part is checked at conversion time where Scriptoscope can draw it, and reported as exact, approximate, unchecked or not converted.** — The owner chose to approximate, so the report is what tells a host author where. A part Scriptoscope cannot draw under Node is converted from its own art and slice record and reported as `unchecked`: there is nothing to compare it with, and calling it approximate would say a difference was measured.
- **`--strict` makes an approximate part an error and lets an unchecked part pass.** — The owner's ruling of 2026-12-29, asked against failing on them: Scriptoscope 0.11.0 cannot draw nine parts of any scheme, so a `--strict` that failed on them would fail for every scheme and could not be how the tests assert that the fixture converts exactly. The cost is that a scheme can pass `--strict` while one of those parts looks wrong. The owner has not ruled on this: see Open Questions.
- **A part the scheme has no art for keeps Platinum's look.** — Kaleidoscope left such parts to the system too. This is not an approximation and is not reported as one.
- **Scriptoscope is a dependency of the tool pinned to an exact version.** — It is before 1.0 and its render is the reference the tests compare against; an upgrade is a deliberate change with the pixel checks run again.
- **The package is `@classicy/kaleidoscope-converter`.** — The owner's choice on 2026-12-28, over `@classicy/kaleidoscope`: the name says what the package does, and leaves the shorter one free.
- **Its directory is `packages/kaleidoscope-converter` and its command is `classicy-kaleidoscope-converter`.** — Assumed: both follow from the package's name, and nothing else in the design depends on them.
- **The tool writes a directory that is a private npm package, with all art inlined as `data:` URIs.** — Assumed: plain modules with no file references load under any bundler with no setting, and `private` stops an accidental publish of an author's art.
- **A converted package has one theme.** — Assumed: Platinum's other twenty themes recolor only what Platinum draws and would clash with a scheme's fixed art.
- **A scheme that uses Kaleidoscope's built-in frame gets Platinum's frame in the scheme's window colors, reported as approximate.** — Assumed: it follows the owner's rule for parts that cannot be reproduced. The function that draws that frame without a browser is not exported by Scriptoscope; a request for it is drafted.
- **The browser pixel check and the 18-scheme check run on demand, not in CI.** — Assumed: `pnpm parity:*` and `create-classicy`'s `check:template` are run the same way, and CI has no browser job today.
- **Requests to Scriptoscope's author are drafted for the owner to send, and none blocks the first version.** — Assumed: replies to outside contributors go out under the owner's name.

### Rejected alternatives

- **Painting frames at run time with Scriptoscope (the issue-417 demo's approach)** — It needs a canvas per window, `!important` against Platinum's sheet and Scriptoscope in every host's bundle, and the frame is not part of the window's own box.
- **One shared "Kaleidoscope" package whose schemes are themes** — The owner chose one package per scheme. It would need art and geometry per theme, which themes do not carry.
- **A repository of its own, or Scriptoscope's demo repository** — The owner chose this workspace. Elsewhere a change to Classicy's markup or Platinum's rules would break the converter unseen.
- **A first version with window frames and push buttons only** — The owner chose the whole scheme.
- **The "Platinum 8" Kaleidoscope scheme as the source of Platinum's base icons** — The owner's first instruction, which they changed to Mac OS 8.5's own files: the scheme has 8 of about 90 pictures, in Mac OS 8.0's style, and is its author's rendition and not the system's art.
- **Listing an icon id with no path in the report and registering nothing for it** — This design's first form. The owner ruled that every icon is exported and registered.
- **Registering the new pictures from the Platinum package alone** — Hosts of the other packages would not carry them, but a declaration would then have no default picture in the core, which is not what "system-level" asks and what the core's asset test refuses.
- **A declaration for every icon id any scheme holds, named or not** — A key needs a meaning to be public API; an id nothing names gets the package's own key instead.
- **Keeping Platinum's look for a part that cannot be reproduced, or refusing the scheme** — The owner chose to approximate.
- **Leaving the core's resize alone, or changing it for every package** — The owner chose a layout key. The first leaves a visible jump; the second moves Platinum's, System 7's and Windows 98's grab by a few pixels.
- **No real scheme in the tests, fetching every scheme, or committing example schemes** — The owner chose the committed Reference scheme with the examples fetched on demand.
- **Waiting for Scriptoscope to decode `.sit` under Node, or calling an installed extractor** — The owner chose to bundle the decoder.
- **Dropping Platinum's partial for each component the scheme draws** — It left every other window kind unstyled, and ties the converter to how Platinum splits its partials.
- **Compiling Platinum's Sass at conversion time (as the spike did)** — It puts a Sass compiler and two packages' sources in the tool's run time for a result that is the same for every scheme.
- **Reading each element's slice record and applying Kaleidoscope's placement rules in the tool** — It would be a second implementation of what Scriptoscope already does, with no reference to check it against.
- **A headless browser inside the tool, to sample what Scriptoscope draws only with a DOM** — A browser is a heavy dependency for a command-line tool; the parts concerned have a fallback.
- **Art as files the package references by URL** — Each bundler handles such references differently, and a Vite host would have to exclude the package from pre-bundling.

## Design

### The package and its command

`packages/kaleidoscope-converter` is `@classicy/kaleidoscope-converter`: a Node command-line tool, written in TypeScript and built to `dist/`, under the Unlicense. It targets the Node versions `create-classicy` supports (`^20.19.0 || >=22.12.0`); the spike ran Node 24 only, so the implementation plan runs the built command under the two oldest.

```sh
npx @classicy/kaleidoscope-converter "1138.sit" --out ./appearance-1138
```

| Option | Meaning |
|---|---|
| `<file>` | The scheme: a raw resource fork (`.rsrc`), or a StuffIt, BinHex, MacBinary or Compact Pro file that holds one |
| `--out <dir>` | Where the package is written. Default: `./classicy-appearance-<slug>` |
| `--id <id>` | The package id. Default: `kaleidoscope-<slug>`, the slug made from the display name |
| `--name <name>` | The display name. Default: the name of the archive's entry, else the file's name. A scheme holds no name of its own |
| `--entry <name>` | Which file of an archive to convert, when it holds several schemes |
| `--strict` | Fail if any part is approximate |
| `--force` | Replace an existing output directory, which must be a package this tool wrote |
| `--report` | Write nothing but the report, to standard output |

The package also exports the conversion as a function (bytes and options in, a map of files and the report out), which the command and the tests call.

At run time it depends on Scriptoscope (exact version) and a PNG encoder. The StuffIt decoder is a copy inside the package. It does not depend on the core, on Platinum or on Sass at run time: Platinum's rules are a file in its `dist/`.

### The stages of a conversion

Data moves one way through seven stages. Each stage is a module with its own tests.

1. **Read.** The file's bytes go to the StuffIt decoder if they are an archive, which gives the scheme's resource fork. The fork goes to Scriptoscope's two loaders: one gives the manifest, the art and the icons, the other the object its control compositors take.
2. **Plan.** The part table (below) is matched against the manifest. The result is a list of jobs: this Classicy part, from this window type or these elements, in these states.
3. **Sample.** For each job the tool calls Scriptoscope's compositor at several sizes and in each state, and keeps the pixel buffers.
4. **Fit.** A model is fitted to the samples: a fixed sprite, a nine-slice, or a frame (below).
5. **Check.** The tool draws the model itself, in memory, at a size it did not fit with, and counts the pixels that differ from Scriptoscope's drawing at that size. None: the part is exact. Some: approximate, with the count. Where Scriptoscope has no drawing of the part there is no check, and the part is unchecked.
6. **Emit.** Each model becomes CSS rules and PNG art. The theme, the icons, the registration module, the package's `package.json`, its README and the report are written from the same data.
7. **Write.** Everything goes to a temporary directory beside the target, which is renamed into place only when every file is written.

### The part table

One table in the tool says which part of a scheme lands on which part of Classicy. Each row names the Classicy component and the selectors of its parts, the scheme's window type or element labels, the states, the sampler, the model, and what the reset layer must clear on those selectors.

| From the scheme | Classicy component | Model |
|---|---|---|
| Document window, dialog, movable modal, alert, movable alert, titled and untitled utility window, and the collapsed forms | Window (each kind and its collapsed state) | Frame |
| Window widgets and their pressed forms, the grow box | Window (close, zoom and collapse boxes, the resizer) | Sprite |
| Push button | Button | Nine-slice |
| Bevel buttons (three sizes, off and on) | BevelButton | Nine-slice |
| Check boxes and radio buttons | Checkbox, RadioInput | Sprite |
| Scroll bar tracks, arrows and thumbs | ScrollArea (its `data-classicy-part` elements) | Sprite and nine-slice |
| Slider track and thumb | Slider | Sprite and nine-slice |
| Progress frame, full section and track; the indeterminate steps; each active and inactive | ProgressBar | Nine-slice; the steps as animation frames |
| Tabs, front and rear, and the pane with its disabled form | Tabs | Nine-slice |
| Little arrows | LittleArrows | Sprite |
| Disclosure triangles, with their inactive forms and turning frames | The disclosure control | Sprite; the frames as a sheet stepped by a transition |
| Pop-up arrow glyphs | PopUpMenu | Sprite |
| Menu bar, menu item, selected item, menu backgrounds, divider line, the Application menu's grip | MenuBar, Menu, the menu separator, the grip | Nine-slice, sprite and colors |
| List view background and text, sort column, separator, list header | Table, ListBox | Colors and nine-slice |
| Finder header | The window header band | Nine-slice |
| Dialog and alert box colors, icon view background, desktop text color | The modal window's contents, the icon view, the desktop icons' labels | Colors |
| Side-titled utility window, pop-up window | None yet: design `0027-oi2` adds them to the core | Not converted, reported |

The implementation plan lists each row's selectors. A row whose part turns out to have no element in the core's markup becomes `not-converted`.

A scheme often has more forms of a part than Classicy draws (small scroll bars, arrows at both ends). The tool converts the forms Classicy's layout draws and lists the others as unused, until the core draws them (design `0027-oi2`).

Text on a converted part takes its color from the element's own sampled text color.

### Window frames

A frame is four sides, each fitted from compositions at three content sizes (an even width, a larger one, an odd one) and two title widths.

- A side is a **lead run** pinned to its start, a **trail run** pinned to its end, and one or more **fills** between. Runs are cut from the composition itself, not from the scheme's cells, so an edge that starts a pixel in comes out right.
- A fill is solid, tiled from the start, tiled from the end, or stretched; the mode is read from the pixels. Several fills on one side share the free space equally with the remainder going to the last ones, which CSS `round()` expresses.
- The top side also has the **title group**: the plate behind the title and its caps, which follow the title's width, centered or at the left end as the scheme has it. Kaleidoscope floors a half pixel where the core rounds it up; the rules turn the core's `--classicy-title-snap` into a floor, as the spike did.
- The close, zoom and collapse boxes are sprites at the places the compositor reports, each with its pressed form.
- The frame's thickness becomes the window's padding, and the window keeps the core's content-box sizing, so the core's size, zoom and collapse math is unchanged.
- Each kind is fitted active and inactive, and collapsed where the scheme has that form. A collapsed frame can have its own insets; the rules use them.

In CSS: the fixed runs are backgrounds on the title bar, the fills are pseudo-elements of the title's two flexible areas, the bottom edge and the sides are the window's two pseudo-elements, and the grow box is the resizer. The markup is the core's own.

A side the model cannot fit keeps its lead and trail runs exact and tiles the composition's middle strip between them. It is reported as approximate.

A scheme with Kaleidoscope's built-in frame has no frame art. Its windows keep Platinum's frame, drawn in the scheme's window colors, and are reported as approximate.

### Controls and menus

- **A part with one size** (a check box, a scroll arrow, a little arrow) is a sprite per state, read from the element's art. Where a theme knob sets that part's size, the converted theme sets the knob to the art's size, so the layout around it follows.
- **A part Classicy sizes from its content** (a push button, a tab, a menu) is a nine-slice. The tool composes it at two sizes, takes the corners and edges from the first and checks the second.
- **States.** Each state Classicy draws (pressed, disabled, inactive, on, mixed) takes the scheme's art for that state. A state the scheme lacks takes its nearest one (the normal art for a missing pressed or disabled form) and is reported as approximate. A state Kaleidoscope itself has no art for (a mixed bevel button) takes the nearest art too, and is not an approximation: the package's README lists these.
- **Inactive windows.** The core gives the contents of a window that is not the active one the class `.classicyWindowContentsDimmed`, unless the window asks not to be dimmed. The scheme's inactive art for the progress bar (its frame, fill and track, and its indeterminate steps), for the disclosure triangles and for the tab pane are rules under that class. The core has no disabled tab, so the pane's disabled art has no other use. One inactive form has no place: the core draws a modal window as active whatever has the focus, so the inactive dialog and alert box colors are listed as unused.
- **The triangle's turn.** A scheme has three frames between the closed and the open triangle, for each direction. The closed and the open state each get a sheet of five cells and a transition that steps through them, driven by one registered custom property; the pressed and the inactive forms show one picture. A transition runs only when the state changes, so nothing plays when a triangle is first drawn. A scheme that lacks any of the six frames gets the two pictures alone.
- **A compositor that fails or needs a browser.** The tool builds the nine-slice from the element's own art and slice record and reports the part as unchecked, unless the part is a sprite, which needs no compositor and stays exact.
- **Menus** take the menu bar's and the menu's backgrounds, the selected item's art and the divider line; their text keeps Platinum's font.
- **Scroll bars** take the scheme's single-arrow forms: one arrow at each end, a thumb of the art's fixed length, and the bar's thickness through the theme's scroll bar knob. The double-headed and the small forms are unused until the core draws them (design `0027-oi2`).

### The stylesheet

The package's sheet is one `@layer classicy.package` block holding three sub-layers, lowest first:

1. `inherited`: Platinum's rules under the new package id. The tool's build compiles them once from Platinum's partials, in `platinum.scss`'s order and without the screen savers' partial, with a placeholder where the id goes. A conversion replaces the placeholder.
2. `reset`: for each converted part, what Platinum paints there and the scheme does not replace: borders, box shadows, backgrounds, and the few sizes and insets Platinum sets on pseudo-elements. The declarations come from the part table.
3. `scheme`: the rules the conversion wrote.

Every rule is scoped under `.classicyDesktop[data-classicy-appearance="<id>"]`, as the package contract asks. The id is written in quotes: an attribute value without them may not start with a digit, and `1138` is a scheme's name. There is no `!important`. The art is in the sheet as `data:` URIs, drawn with `image-rendering: pixelated`.

The screen savers' rules are not copied: the converted package imports Platinum, whose own sheet carries them outside any package scope.

In a browser without CSS `round()` the fills that use it fall back to plain percentages, which can be a pixel off at odd widths.

### Theme, desktop pattern and icons

- **Theme.** The package's one theme is Platinum's default theme with: the scheme's header colors as the window colors; the desktop pattern as its wallpaper, tiled from the top left; and the measurement knobs the converted sprites set. The dialog, list, icon view and desktop text colors are rules in the sheet and not theme colors: the theme's system colors also color menus.
- **Pattern.** The desktop pattern is registered as the package's wallpaper. A scheme without one keeps Platinum's.
- **Icons.** Every icon the scheme holds is registered under the package id. A table in the tool gives Mac OS's icon ids their paths in the core's icon tree, on the declarations the core had and on the ones this design adds (below). An icon's 32-pixel form (8-bit, else 4-bit), cut by its mask, is the leaf's image, and its 16-pixel form the leaf's small image. A 32-pixel declaration is never given a 16-pixel picture alone. Where Mac OS used two ids for one kind over the years, the newer system's id wins. The Trash, the open folder, the alias badge, the four other badges and the Apple menu are registered as system art; the alias badge is first cut to the box of its opaque pixels, and one rule of the sheet gives the core's badge element that box's size and place, in proportion to the icon's size. The four other badges are cut the same way and get no rule, since nothing draws them, and the written package's README says of each that it is registered and not drawn. An id the table has no row for, or whose row could not take it, is registered under the package's own key (the small signs, the privilege signs and the user signs are such ids), `kaleidoscope.icons.n<digits>` for a negative id and `kaleidoscope.icons.p<digits>` otherwise. Control art kept in icon resources (16-pixel forms only, in two id ranges) is counted and not registered.
- **Fonts, cursors and sounds** are Platinum's, through the registries' fallback.

### The package the tool writes

| File | Holds |
|---|---|
| `package.json` | The name `classicy-appearance-<slug>`, `"private": true`, `"type": "module"`, peer dependencies on `@classicy/classicy` and `@classicy/appearance-platinum` at the minor version it was converted for |
| `index.js`, `index.d.ts` | Imports Platinum, then registers the package: Platinum's registered layout (with the resize key), hooks and help menu under the new id and name, the sheet, the theme, the wallpaper and the icons. Exports the id |
| `styles.js` | The sheet, as a string |
| `art/` | The cut art as PNG files, for a person to look at. Nothing loads them |
| `report.json` | What was converted, approximated and left out (below) |
| `README.md` | The scheme's name, the file it came from, how to import the package, the report in words, and that the art belongs to the scheme's author |

A host imports it once at its entry, like any Appearance Package: `import "./appearance-1138/index.js";`, or installs the directory as a local dependency. It needs no bundler setting.

A converted package holds a copy of Platinum's rules from the tool's version. After an upgrade of Classicy to a new minor version the scheme is converted again; the peer range makes the package manager say so.

### The report

`report.json`, and a summary on the terminal, list every row of the part table with one status:

- `exact`: the model drew what Scriptoscope drew at every size checked.
- `approximate`: with the reason (a side that did not fit, a missing state, the built-in frame, a model that differs from Scriptoscope's drawing) and the number of pixels that differed.
- `unchecked`: converted from the element's own art and slice record, or from the one size Scriptoscope draws; Scriptoscope has no drawing to check it against. On the Reference scheme these are the large bevel button, both tab sizes and their pane, the window header band, the menu bar, both menu sets and the pop-up button.
- `not-converted`: Classicy has no such part, or the scheme has no art for it.
- `unused`: a form of a part Classicy does not draw.

It also lists where each icon id went (on a declaration or as system art, under the package's own key, or counted as control art), the tool's and Scriptoscope's versions, and the file's SHA-256. The written package's README repeats the icon lists.

### The core's resize key

`layout.window` gains one optional key (working name `resizeOffset`, `"inset"` or `"grab"`):

- Absent or `"inset"`: as today. The size is the pointer's distance from the anchored corner plus `--window-resize-inset`.
- `"grab"`: when the grow box is pressed, the core measures on each axis how far the window's content size is from the pointer's distance to the anchored corner, and adds that for the whole gesture. The corner stays where it was under the pointer, whatever the frame's thickness.

`computeClassicyWindowResize`'s inset argument takes a pair as well as one number. The key is added to the layout type and its strict schema, to AGENT-REFERENCE §8, "Layout declarations", and to `docs/architecture/windows.md`. Resizing from a frame edge and from the keyboard is untouched. Only converted packages set the key.

### The core's icon declarations

The core's icon tree gains a leaf for each kind of system icon that schemes hold and it lacked, up to 55: 27 under `system.folders` (special folders such as the drop box, the shared folder, the sounds folder and the disabled-items folders, and the font and desk accessory suitcases), 12 under `system.files` (the desk accessory, the control panel, the shared library, fonts, the keyboard layout, clippings), 4 under `system.drives` and 12 under `system.network` (servers, the AppleTalk zone, internet locations). Each is a 32-pixel picture in a group the tree already had; no group is added. The implementation plan lists every key with Mac OS's id.

Schemes also hold 21 pictures this design declares nothing for, by the owner's rulings of 2026-12-29: nine small signs (the sort order, the grid, keep arranged, the padlocks, two arrows, help), eight privilege signs and four user signs.

The four other badges (shared, mounted, locked, script) are no icons of the tree. The core gains a system art key for each, beside `aliasBadge`: `sharedBadge`, `mountedBadge`, `lockedBadge` and `scriptBadge`. No shipped package registers them and nothing reads them; each shipped package's test over the system art keys and its inventory record that. A converted package registers its scheme's four pictures under them.

- **Only what Mac OS 8.5 holds.** A key is declared only when Mac OS 8.5's own files hold its icon. What each id stands for was read from the schemes; each picture is checked against its key when it is read, and one that does not match is left out and reported to the owner.
- **Where the pictures come from.** A small tool in the Platinum package reads Mac OS 8.5's disk image outside the repository and decodes each icon as Mac OS 8.5 draws it: an icon family's 32-bit image with its 8-bit mask, else the 8-bit icon with its 1-bit mask. It writes each picture twice, as the core's file and as a reference copy beside the 48 the repository already holds, and a test keeps the two equal. The disk image is never committed. No picture comes from another system release, from a scheme or from the web.
- **What the other packages draw.** The core registers its tree for the default package, so Platinum draws the new pictures as they are. System 7 and Windows 98 each record a decision for every key: a folder, file, suitcase, drive or server reuses that package's generic icon of the kind, and the two concept glyphs (the AppleTalk zone and AppleTalk itself) keep the core's picture.
- **What draws them.** Nothing in the core's own desktop reads the new keys yet. They are there for packages to register and for hosts, apps and file entries to name.
- **Where a person sees them.** Storybook gains a page, "Appearance/Icons", that lists every icon key in its group with the picture the active package draws, the small picture where the leaf has one, and whether the package supplies the picture or takes the default package's. One story follows the toolbar's package and three are pinned to Platinum, System 7 and Windows 98. The list is built from the registry at render, so a package's own keys (Windows 98's under `windows98.`) show under that package.
- **The names** follow what each icon stands for in Mac OS's Icon Services and become public API of the core.

### Workspace, release and documentation

- **Workspace.** `pnpm-workspace.yaml` lists `packages/kaleidoscope-converter`. Its tests are one more Node project of the root's `pnpm test`. Its build compiles the TypeScript and Platinum's rules and checks its `dist/` (the command runs, the fixture is not in the tarball, the notices are).
- **Release.** `push.yml` and `bin/syncPackageVersions.ts` set and publish it at the shared version, as they do `create-classicy`. npm must know the package before its first release, so the owner sets up its trusted publishing before the merge.
- **Third-party material.** The StuffIt decoder is copied into the package with its license, munbox's license and the Scriptoscope commit it came from, and is named in a `THIRD_PARTY_NOTICES` file that is published. The Reference scheme sits under the package's test fixtures with a notice naming its license, source and commit, and is not published.
- **Documentation.** The package gets a README and an `AGENTS.md`. `docs/APPEARANCE-PACKAGES.md` gains a section on converting a scheme; `docs/architecture/theming.md` records the three sub-layers; `AGENTS.md`'s package table and commands, `docs/architecture/overview.md` and `docs/architecture/build.md` gain the sixth package; the reference's part on asset registries gains the kinds of system icon; the release notes name the tool, the layout key and the new declarations.

### Requests to Scriptoscope

Three requests are drafted for the owner to send to its author. The tool works without any of them.

1. Publish the StuffIt decoder on npm, or make the published build decode `.sit` under Node, so the copy here can become a dependency.
2. Export `composeProceduralFrameChrome` with a title width the caller gives, so built-in frames can be sampled like any other.
3. Let the compositors that need a browser run without one, and add ones for the parts that have none (a menu, the menu bar and a pop-up button drawn from the scheme, the tab pane, the header surface, a tab at a width the caller gives, the large bevel button), so those parts can be checked.

### Error Handling

- **The file is not a scheme**, cannot be read, or is an archive with no scheme in it: the tool prints why, writes nothing and exits with 1.
- **An archive holds several schemes:** the tool lists them and asks for `--entry`; it converts nothing.
- **The output directory exists:** the tool refuses unless `--force` is given. With it, the old directory is replaced only after the new one is whole. `--force` refuses a directory that does not hold this tool's `report.json`, so a mistyped path deletes nothing.
- **`--id` is not a valid package id**, or is the id of a shipped package: refused before any work.
- **A compositor throws for a part:** the part falls back as "Controls and menus" says and is reported; the conversion goes on.
- **A model cannot be fitted at all** (art with no pixels, a slice record that does not fit its art): the part keeps Platinum's look and is reported as `not-converted` with the reason.
- **`--strict` and an approximate part:** the tool prints the report, writes nothing and exits with 2.
- **A failure while writing:** the temporary directory is removed and the target is left as it was.

### Edge Cases

- **Odd window widths.** Covered by the frame model's third sample size and the half-pixel rule.
- **A window smaller than its frame's fixed runs.** The lead and trail runs would overlap. No theme knob sets a window's smallest size: the core writes its own minimum inline on a window that can be resized, and that wins. The rules set a `min-width` from the runs for the kinds that cannot be resized; a resizable window narrower than its runs draws them overlapped.
- **A stretched fill at a length that is not a multiple of its period.** A browser samples a pixelated image at pixel centers and Scriptoscope at each pixel's start, so the two can differ by a pixel here and there. The model draws as the browser does, the check counts the difference, and the part is approximate.
- **A title wider than the window.** The core shortens the title by its own rule, not Kaleidoscope's. Title text is never compared.
- **Device pixel ratios other than 1 and zoomed pages.** The art is drawn pixelated. Exactness is claimed at a ratio of 1 only.
- **Icons with no 8-bit form or no mask.** The 4-bit form is used; an icon with no mask is opaque.
- **An icon with a 16-pixel form only, for a 32-pixel declaration.** It is registered under the package's own key, and the declaration keeps the default picture.
- **Both of Mac OS's ids for one kind in one scheme** (a sound file as -3810 and as 14000). The newer system's id takes the declaration and the other goes under the package's own key, so no picture is dropped.
- **An icon Mac OS 8.5 does not hold.** No declaration is added for it; a scheme's icon of that id goes under the package's own key.
- **Two new declarations with one picture in Mac OS 8.5.** Both are declared, with equal files, and System 7 and Windows 98 give both the same decision, since equal files share one URL.
- **A scheme's name with characters an id cannot hold.** The slug keeps letters and digits and joins them with hyphens; an empty slug falls back to the file's SHA-256, shortened.
- **Two converted packages in one host.** Each is scoped by its id, so they do not meet. Each carries its own megabyte of Platinum's rules.
- **A host that also edits the theme.** The Appearance control panel's colors change what Platinum still draws, not the scheme's art.
- **A package converted for an older Classicy.** A component added since has no rule in its `inherited` layer and is drawn without a look until the scheme is converted again.
- **The reference is Scriptoscope, not a Macintosh.** Where Scriptoscope differs from Kaleidoscope on Mac OS, so does the converted package.

## Considerations

- **Security:** A scheme file is untrusted input. It is parsed by Scriptoscope and, for an archive, by the bundled WebAssembly decoder, inside the tool's own process; the tool caps the size of the file and of any decoded image before it allocates. Nothing from the scheme reaches the output as code: its name is written with `JSON.stringify`, the id is validated, and every piece of art is encoded again as a PNG by the tool, so no string from the file becomes a URL or a selector. The tool writes only inside `--out` and makes no network request. The on-demand 18-scheme check downloads from Scriptoscope's repository at a pinned commit and compares each file with a SHA-256 committed here.
- **Performance:** A conversion composes each part a handful of times and has not been timed for a whole scheme; the spike's one window kind took seconds. A converted sheet is about 1 MB parsed, of which all but the scheme's own rules and art is Platinum's copy, and a host that loads Platinum and one converted package holds both. The art inlined as base64 is a third larger than its files. The new declarations add up to 55 pictures to the core's bundle, roughly 75 KB as files, for every host, whichever package it loads.
- **Compatibility:** A converted package runs where Classicy does. Under a Content Security Policy it needs an inline style element, as any package registered with `css` does, and `img-src data:` for its art. The new icon keys are additions: a package or host that registers none of them is unchanged, and no existing key is renamed.
- **Licensing:** The tool ships no scheme and no scheme art. A converted package holds its scheme author's art, which is why it is written as private and why its README says whose it is. The new default pictures are Apple's, read from Mac OS 8.5 as the icons already in the core were.

## Testing

Tests that always run (vitest, Node, part of `pnpm test`):

- **Frame model.** Synthetic frames built in code, one per case: each fill mode, a title at the center and at the left end, several fills on one side, a collapsed frame with other insets, an edge that starts a pixel in.
- **Nine-slice and sprite models.** Synthetic elements, with and without a tile flag, and a missing state.
- **The fixture converts exactly.** The Reference scheme converts with `--strict`: every part's model draws what Scriptoscope draws at the sizes checked. A test pins which of its parts are unchecked and which are not converted, so neither list can grow unseen.
- **The sheet.** One `@layer classicy.package` block; the three sub-layers in order; every rule under the package scope; no `!important`; ASCII only. The `inherited` layer is Platinum's compiled body under the id, and its include list is `platinum.scss`'s.
- **The written package.** Its module registers under jsdom, the package passes `ClassicyAppearancePackageSchema`, the theme passes the theme schema, the wallpaper and the icons (on a declaration, on a new declaration, and under the package's own key) are in the registries, and the same input gives the same bytes twice.
- **Icons.** The Reference scheme has one icon, its own, which goes under the package's own key, so the other icon tests build their icons in code: each rule of the Icons paragraph, and that the report places every icon id once. A test keeps the tool's table and the Platinum package's list of Mac OS 8.5 icons the same. The 18-scheme check is the first to convert real icons, and prints how many of each scheme's went where.
- **The core's icon declarations.** The decoder of icon families is tested on families built in code. Each new file equals its reference copy from Mac OS 8.5; the core's asset test, System 7's inventory test and Windows 98's inventory test hold with the new keys.
- **The badge keys.** The registry takes the four keys without a warning and gives nothing for them under the default package. A converted package registers its scheme's pictures under them, its README says that they are not drawn, and its page shows none of them.
- **The icon list.** The functions that turn the registry's tree into the page's rows are tested on trees built in code, among them an icon with a small image, which the registry keeps as an object; the page itself is covered by Storybook's type check and build and by the check that every story has a description.
- **Inactive forms and the triangle's turn.** The rules for an inactive window and the triangle's two sheets are pinned on the fixture, which holds every such form; a scheme built in code without the turning frames gets two pictures and no transition.
- **The command.** Each case under Error Handling, the options, and that a failed run leaves the target untouched.
- **Archives.** A MacBinary file built in the test around the fixture's resource fork, and a file that is no archive and no scheme. No StuffIt writer exists to build a `.sit` from the fixture, so real `.sit` files are covered by the 18-scheme check below, 13 of whose schemes are `.sit`.
- **The core's resize key.** With `"grab"` the corner stays under the pointer on both axes from every grow-box corner; absent, every existing resize test gives the numbers it gives today; the schema accepts the key and refuses another value.

Checks run on demand:

- **Pixels in a browser.** A script converts the fixture, builds a small host, and in Chromium (with the parity checks' flags) shoots each converted part in each state at several sizes, the inactive forms in a window that is not the active one, comparing with Scriptoscope's composition pixel by pixel. Exact parts must show no different pixel. An unchecked part is compared with the model's own drawing, which proves the page draws the model and not that the model is right; its shots are kept for a person to look at. It also moves, resizes, zooms, collapses and closes a window, and asserts that the resize follows the pointer with no jump. It runs in Firefox where one is installed.
- **The 18 example schemes.** A script downloads them at the pinned commit into an ignored folder, converts each, and prints how many parts were exact, approximate and not converted per scheme. Nothing it downloads is committed.
- **A fresh host.** A script installs a converted package and the packed workspace packages into a new Vite app and builds it, as `create-classicy`'s `check:template` does for a template.

The pull request that lands the tool reports the results of the three on-demand checks.

## Scope

**In scope:**

- The `@classicy/kaleidoscope-converter` package and its `classicy-kaleidoscope-converter` command
- Conversion of window frames, controls, menus, the desktop pattern, colors and icons, with the report
- New declarations in the core's icon tree for up to 55 kinds of system icon it lacked, with Mac OS 8.5's pictures, the tool that reads them, and System 7's and Windows 98's decisions for each
- A Storybook page that lists the icons each shipped package draws
- Four system art keys in the core for the shared, mounted, locked and script badges, which a converted package registers and nothing draws
- The inactive forms of the progress bar, the disclosure triangles and the tab pane, and the triangle's turning frames
- StuffIt, BinHex, MacBinary and Compact Pro input through the bundled decoder
- The core's resize layout key, with its tests and reference
- The fixture, the always-run tests and the three on-demand checks
- Workspace and release wiring, and the documentation named above
- Three drafted requests to Scriptoscope's author

**Out of scope:**

- Running Scriptoscope in the page — the design exists to avoid it
- Drawing Kaleidoscope's built-in frame exactly — it waits on Scriptoscope exporting the function that draws it
- Side-titled utility windows, pop-up windows, small scroll bars, double-headed scroll bars and the alternate zoom box — approved on 2026-12-29 and designed in `0027-oi2`, since each is a new feature of the core; the converter gains their rows when the core has them
- Drawing the four other badges (shared, mounted, locked, script) — they are registered only, by the owner's rulings of 2026-12-29, the locked badge too, though a file entry records the lock
- The nine small signs — story `0266-u86`, a later update by the owner's ruling
- The privilege signs and the user signs — skipped by the owner's ruling of 2026-12-29
- The inactive dialog and alert box colors — the core draws a modal window as active whatever has the focus
- System 7's and Windows 98's own pictures for the new icon keys — they reuse a generic icon until someone exports theirs
- Components of the core's own desktop that read the new keys — the declarations come first
- A declaration for an icon id nothing names — it goes under the package's own key
- Cursors, fonts and sounds — a scheme holds none
- Publishing converted packages, or a gallery of them — the art is each scheme author's
- A base other than Platinum (System 7, Windows 98) — Kaleidoscope ran on Platinum's system
- One shared copy of Platinum's rules for several converted packages — it needs a way for one package to extend another in the core
- A linked stylesheet and art as files for hosts with a strict Content Security Policy — the shipped packages' own strict-CSP sheets are the model if it is wanted later
- Converting in the browser, or at run time — the tool is a build step
- Mac OS Appearance Manager theme files and other theme formats — another decoder and another design
- Exactness at device pixel ratios other than 1
- A CI job for the browser checks

## Open Questions

None. The owner answered the last two on 2026-12-29: `--strict` lets an unchecked part pass, and the 55 icon key names are approved.
