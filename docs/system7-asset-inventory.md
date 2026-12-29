# System 7 asset inventory

Every icon, system-art key, cursor, alert sound and window color the System 7 Appearance Package (`@classicy/appearance-system7`, plan 0018-dbd §2.1, design 0017-6me) needs from System 7.5, and exactly which file to export for each. Work down the tables and tick `[ ]` to `[x]` as files land. Rows whose Done cell is "—" need nothing from you.

**Fallback rule.** Where System 7 would show its own generic icon for a thing it lacked, the key reuses that generic (an extension newer than 7.5 gets the generic extension, an unknown document the generic document, a DVD the CD-ROM). The core image is kept only for Classicy-specific UI glyphs, brands, and things with no file-kind meaning. Classicy's own apps (software that exists only in Classicy, such as Pager, News, Radio and the Usenet reader) keep their icons as Classicy brands.

`src/Appearance/ClassicySystem7AssetInventory.repo.test.ts` reads the keys from the code and fails if any icon key, `ClassicySystemArtKey` or `ClassicyCursorRole` is missing here, so a key added later shows up as a test failure, not a blank image.

## Summary

| Section | Rows | Your work |
| --- | --- | --- |
| Icons | 356 keys | 66 export (up to 4 WebP files each; the Map control panel's world map is a picture, one file at both depths); 143 reuse and 147 core need nothing. Every ID is settled (each row's Source); five exports became reuses, their files not in the 7.5.5 install |
| System art | 66 keys | the export and crop rows |
| Cursors | 13 roles | 3 exports (`CURS` 1, 2, 4) |
| Sounds | 6 alerts | Done: 5 sampled `snd ` written as WAV, Simple Beep rendered from its synthesizer commands, and one copy (plan 0018-dbd §4.2) |
| Window colors | `wctb` and `cctb` | Done: both tables read, 6 screen colors sampled, the color theme's tokens mapped (plan 0018-dbd §4.2) |
| Reference crops | 1 | one screenshot crop of the Control Strip |

## Export conventions

**Source files.** Work on copies of the System 7.5 files (System, Finder, control panels, extensions, applications from the install disks), never on a running System Folder. ResEdit 2.1 or Resorcerer in an emulator (Infinite Mac, Basilisk II) works; any tool that shows a resource's raw pixels is fine.

**Target root:** `packages/appearance/system7/src/assets/`. The icons, the art and the wallpapers are lossless WebP, the cursors PNG (plan 0019-fb7 §6.5: the export once wrote PNGs, converted by `bin/convert-images-to-webp.ts`; the scripts below write WebP).

| Folder | Holds | Pixels from |
| --- | --- | --- |
| `icons/color/32/` | 32×32 color icons (the base tree) | `icl8` pixels, `ICN#` mask |
| `icons/color/16/` | 16×16 color icons | `ics8` pixels, `ics#` mask |
| `icons/bw/32/` | 32×32 1-bit icons (the `bw` variant) | `ICN#` image and mask |
| `icons/bw/16/` | 16×16 1-bit icons | `ics#` image and mask |
| `art/color/` | color system art (the base tree) | the resource or crop named in the row |
| `art/bw/` | 1-bit system art (the `bw` variant) | the same, from a Black & White screen |
| `cursors/` | 16×16 cursors (one set for both themes) | `CURS` image and mask |
| `sounds/system7/sprites/` | alert sounds, one WAV per sprite id | `snd ` resources |

Reference crops for art the implementer draws go to `packages/appearance/system7/resources/reference/` (never published).

**Four files per exported icon.** An icon row marked export is four WebP files with the File name: `icons/color/32/`, `icons/color/16/`, `icons/bw/32/`, `icons/bw/16/`. The Resources column says which families exist:

- `ICN#` `icl8` `ics#` `ics8`: all four files.
- No `ics#` in the file: skip both 16 px files (the 32 px image is scaled down).
- No `icl8` in the file: `icons/color/32/` gets the `ICN#` image (System 7 draws the 1-bit icon on color screens); likewise `ics#` for 16 px.
- `ics#` `ics8` only (Control Strip modules): the two 16 px files only.
- `ICON` (alert icons): 32 px only and 1-bit. Put the image in both `icons/bw/32/` and `icons/color/32/`; if the System file also has a `cicn` of the same ID, use it for `icons/color/32/`. `ICON` has no mask: export white as opaque white.
- `icl4`/`ics4` exist too; skip them, the 8-bit families supersede them.

**File names** are the key path in kebab case: dots become hyphens, a hyphen goes before each capital and before a run of digits, everything lowercase, leading underscores dropped. `system.folders.controlPanels` → `system-folders-control-panels.webp`; `system.files._1292` → `system-files-1292.webp`. Every File cell already holds the name; copy it.

**Image rules (all files):**

- Exactly the native size (32×32, 16×16, or the crop named). No scaling, smoothing, anti-aliasing, dithering or color correction.
- Formats: the icons, the art and the wallpapers are lossless WebP (`exact`), the cursors PNG.
- No color profile or metadata, so the stored values are the exact System colors: a WebP is a single `VP8L` chunk (no `VP8X`, `ICCP`, `EXIF` or `XMP`); a cursor PNG has no `iCCP`, `gAMA`, `cHRM` or `sRGB` chunk.
- Mask to transparency: mask bit 0 is fully transparent, 1 is fully opaque. No partial alpha anywhere.
- 1-bit files (`bw`, cursors): every pixel is opaque black `#000000`, opaque white `#FFFFFF` or transparent.
- Color files: the exact `icl8`/`ics8` colors (the System 8-bit palette), RGBA.
- Crops: from 1x screenshots of System 7.5 in an emulator at 100% with no scaling filter. Color crops with Monitors set to 256 colors; B&W crops with Monitors set to Black & White. Crop exactly the pixels the row names.

**Cursors.** From each `CURS`: image 1 + mask 1 is black, image 0 + mask 1 is white, image 0 + mask 0 is transparent, and image 1 + mask 0 (which inverts the screen) is black, since a PNG cannot invert. Write the hotspot in the Hotspot cell as (x, y): ResEdit's `CURS` editor shows it; in the raw resource it is the last four bytes, v then h, so x = h and y = v.

**Sounds.** The file name is the sprite id (`ClassicyAlertSimpleBeep.wav`); the audio pipeline (`bin/make_audio_sprites.sh`) builds the sprite sheet from the folder. Each `snd ` is one of two kinds:

- **Sampled** (it holds a sampled-sound buffer; most alerts): write it as WAV (PCM) at its stored depth and channel count (8-bit mono for the 7.5 alerts). A 22.254 kHz sound (Apple's rate, 22254.54 Hz) is written with a WAV rate of 22254 Hz; a 11.127 kHz one as 11127 Hz. No resampling, normalizing, trimming or fades.
- **Synthesized** (a format 1 `snd ` with only note or square-wave commands and no sampled data; Simple Beep is one): there are no samples to export. The export script plays its commands through a square-wave synthesizer into WAV at 22,050 Hz, mono, 16-bit, the sound's length exactly (below, "Reproducing the files"). Recording the emulator's output at the same format, trimmed to the sound with no fades or normalizing, is the fallback.

### Decisions

| Decision | Meaning | Your work |
| --- | --- | --- |
| export | Exported from a resource in a System 7.5 file | Export the files |
| crop | Cut from a 1x System 7.5 screenshot | Crop the files |
| draw | Drawn by the implementer, or copied from the named Platinum file | None |
| core | The package registers the core icon tree's existing image; only for Classicy UI glyphs, brands, and concept or hardware glyphs with no file-kind meaning (the Fallback rule) | None |
| reuse | The package registers another row's file under this key | None |

### Finding an ID marked "to confirm"

- **Generic system icons** (the negative IDs quoted from Apple's `Icons.h`) are in the System file. If one is missing there, look in Finder under the same ID.
- **An application, control panel, extension or desk accessory's own icon:** open the file, open its `BNDL`, find the `FREF` for the file's own type (`APPL`, `cdev`, `INIT`, `appe`, `dfil`, …) and follow its local ID to the `ICN#` ID. Applications usually use 128, control panels -4064, desk accessories the first ID their driver owns (-16000 for Calculator's `DRVR` 12). The `icl8`, `ics#` and `ics8` share that ID.
- **A document icon:** the same `BNDL`, following the `FREF` for the document's type (`TEXT`, `PICT`, `MooV`, …).
- **Unsure which one it is:** ResEdit's `icl8` list shows thumbnails; pick by eye.
- Write the ID you used over "ID to confirm" in the Source cell, so the export can be repeated.

## Reproducing the files

The files were made from the owner's System 7.5.5 install (2026-11-12), with no emulator: the resources are read straight from the files, the crops come from the reference screenshots (`docs/system7-reference-screenshots.md`; the crops read the 7.5 set, committed in `packages/appearance/system7/resources/screenshots/7.5/`, whose crops match the committed art pixel for pixel; the 7.5.5 set was removed and is kept in the git tag `archive/system7-7.5.5-screenshots`). Nothing below is committed but the images (WebP, the cursors PNG) and the sounds; the raw resources, BMPs and the archive stay outside the repo.

1. **Extract the install** so each file's resource fork sits beside it as an AppleDouble file (`unar -forks visible <archive>`, which writes `<name>.rsrc`).
2. **Build resource_dasm** (github.com/fuzziqersoftware/resource_dasm, with its `phosg` dependency; `cmake . && make`).
3. **Export the raw resources**, decompressed (SimpleText, Script Editor and parts of the System file are compressed; resource_dasm expands them):

   ```
   resource_dasm --index-format=as/ad --skip-decode --save-raw=yes \
     --filename-format=txdirs \
     --target-type=ICN%23 --target-type=icl8 --target-type=ics%23 \
     --target-type=ics8 --target-type=ICON --target-type=CURS \
     --target-type=BNDL --target-type=FREF \
     --target-type=snd%20 --target-type=wctb --target-type=cctb \
     <extracted archive> <raw>
   ```

4. **Decode the pictures** the export reads, which resource_dasm renders, into one folder: the System file's (the startup panel, `PICT` -16501 and -16503), `resource_dasm --index-format=as/ad --target-type=PICT "<extracted>/System Folder/System.rsrc" <decoded>`, and the Map control panel's world map (`PICT` -4064), `resource_dasm --index-format=as/ad --target-type=PICT "<extracted>/System Folder/Control Panels/Map.rsrc" <decoded>`.
5. **Run the export**: `node packages/appearance/system7/bin/export-assets.mjs "<raw>/<archive folder>" <decoded> packages/appearance/system7/resources/screenshots/7.5`. It writes every icon, the exported and cropped system art, the cursors and the alert sounds' WAV sources into `packages/appearance/system7/src/assets/`, prints each cursor's hotspot, each sound's format, and the System file's `wctb` 0 and `cctb` 0 by part, and rewrites the same bytes on a rerun. Its tables (`ICONS`, `ALERTS` and `PARTS` in the script) are each row's Source: file, resource type and ID.
6. **Build the sound pack's sprite sheet**: `pnpm build:audio`, whose second step is `./bin/make_audio_sprites.sh ./packages/appearance/system7/src/assets/sounds ./packages/appearance/system7/src/assets/sounds wav ogg,m4a ,` (the WAVs in `sounds/system7/sprites/`, the two formats (ogg first, m4a for Safari), and `,`, a loop list naming no sprite: System 7's alerts never loop). It writes `system7.{ogg,m4a}`, `system7.json` and the `system7.sprites.sha256` stamp beside the sprites, encoding bit-exact, and skips the encode while the stamp matches. The sheet, its JSON, the stamp and the WAVs are committed, as Platinum's are.

How the script decodes and writes (`bin/macResources.mjs`, the repo's `bin/classicyWebp.ts`, `bin/png.mjs`):

- `ICN#`/`ics#`: the image, then the mask; mask 0 is transparent, image 1 black, 0 white. `icl8`/`ics8`: one byte per pixel into the standard 8-bit color table (`clut` 8, in ROM, so computed: the 6×6×6 cube from white, then the red, green, blue and gray ramps, then black), masked by the family's `ICN#`/`ics#`. Checked against resource_dasm's own decode of every System icon: identical.
- `ICON`: 32 px 1-bit, white opaque. `CURS`: image, mask, then the hotspot as v, h; image 1 under mask 0 (the I-beam's inverting pixels) is black.
- `snd ` (`bin/macSound.ts`, after Inside Macintosh: Sound): a format 1 resource lists its data types (synthesizer id, init option) and its commands (`cmd`, `param1`, `param2`). A sampled alert is a `bufferCmd` whose offset points at a standard sound header (`encode` 0): the samples are written as stored, 8-bit unsigned mono, at the header's rate rounded down to a whole number (11127 and 22254 Hz); checked against resource_dasm's own decode, sample for sample. Simple Beep (`snd ` 1) is the square-wave synthesizer (id 1) running `timbreCmd` 90, `ampCmd` 224, `freqCmd` 69 (A, 440 Hz), then twelve 20 ms waits (`waitCmd` 40 half-milliseconds) with the amplitude stepping down 224, 200, 192, 184, 176, 168, 160, 144, 128, 96, 64, 32 and to 0: 240 ms. Apple documents the timbre only at its ends (0, "a clear tone"; 254, "a buzzing tone"); the waveform is System 7.5.5's Sound Manager's own, recorded playing Simple Beep on Infinite Mac's Quadra 650 (`capture-references.mjs beep`): a plain 8-bit square whatever the timbre, half of each cycle at 127 + amplitude / 8 and half at 127 - amplitude / 8, high first (224: 155 and 99; under 8, silence at 128). The script plays that into 8-bit unsigned mono at 22,050 Hz, the commands' 240 ms. Against the recording (below), every steady sample of the recording is one the render draws for that step, its steps come in the render's order, and its frequency agrees within 0.1% (440.0 Hz); what differs is the timing: the emulator runs the commands on its sound buffers' schedule, so it holds the first step about 100 ms, steps every 16 to 36 ms after it, sometimes passes a step over, and lasts 331 ms, and it interpolates one or two samples at each edge (its 22,254.5 Hz stream resampled to 22,050).
- `wctb`/`cctb`: color tables (`ColorTable`) whose entry values are part codes, read like a `clut`, printed as the high byte of each channel.
- The icons, their selected renderings and the art are lossless WebP from 8-bit RGBA (`encodeClassicyWebp(img, { lossless: true })`, the pinned WebAssembly libwebp the one-time conversion used, so a rerun writes the same bytes on any machine), one `VP8L` chunk with no profile or metadata; the cursors are 8-bit RGBA PNGs with no ancillary chunks at all (no `iCCP`, `gAMA`, `cHRM` or `sRGB`), unfiltered. Either way the stored values are the exact System colors.
- Crops are read from the screenshots' raw pixels; each row's Source gives the file, the position and what is made transparent.
- The SVGs in `art/` (the transparent stand-ins, the halftone, the menu check and dash, the dither checker) and the `.txt` pixel art in `pixelart/` are hand-written; the Sad Mac is Platinum's image, `art/sad-mac.webp`, decoded and written again by the script without the ICC profile Platinum's file carries (its VP8L chunk byte for byte), and the resize cursors are Platinum's files, re-encoded by the script.

### Desktop pattern and Control Strip

§3.7 drew the desktop pattern and the Control Strip from System 7.5.5's own resources, decoded by resource_dasm into scratch folders outside the repo, and `packages/appearance/system7/bin/export-pixel-art.mjs` (Node, like the export script; its BMP reader, `bin/bmp.mjs`, is the export script's) writes the committed files from them, the same bytes on a rerun:

```
resource_dasm --index-format=as/ad --target-type=ppat "<extracted>/System Folder/System.rsrc" <system>
resource_dasm --index-format=as/ad "<extracted>/System Folder/Control Panels/Control Strip.rsrc" <control-strip>
node packages/appearance/system7/bin/export-pixel-art.mjs <system> <control-strip>
```

The Control Strip panel is decoded unfiltered, every resource type. The strip itself is drawn by code (`WDEF` -4048), so its pictures and small icons are its only art:

- `PICT` -4044 (color) and -4043 (1-bit), 61 × 24: the panel's picture of the strip's right end, the Sound module, a dimmed scroll arrow's recessed cell and the tab. Its left four columns fade the picture in and are not the strip's.
- `PICT` -4046 (color) and -4048 (1-bit), 17 × 73: the Sound module's pop-up slider, its track on the pop-up's face; `PICT` -4045 and -4047, 17 × 10, its thumb.
- `ics#`/`ics8` -4045: the collapse box; -4046 and -4047: the right and left scroll arrows, enabled in the left 8 columns and dimmed in the right 8 (one bitmap for both in `ics#`); -4043 and -4044 are a module's drag outline, which Classicy does not draw.
- `ppat` -4048: a 50% gray pattern for dragging.

**Desktop pattern.** System `ppat` 16 is the 7.5 default desktop pattern, an 8 × 8 50% checker whose (0, 0) cell is dark. Its pixel map holds `#5F5F5F` and `#9F9F9F`, which a 256-color screen draws as the color table's `#666666` and `#AAAAAA` (`color-desktop-menubar-icons.png`, MWD 4); the script writes those, as `wallpapers/desktop-gray.webp`. Its 1-bit pattern (resource_dasm's `_bitmap`) is the black-and-white checker (CIC "default 1-bit desktop pattern"), `wallpapers/desktop-gray-bw.webp`. Both are opaque 8 × 8 lossless WebP files, registered under their identity filenames `desktop-gray.png` and `desktop-gray-bw.png` (`system7WallpaperFile` maps each to its file) as the package's wallpapers "Gray" and "Gray (Black & White)" (`SYSTEM7_WALLPAPERS`, `assets/system7Assets.ts`) and named by "System 7 Color" and "System 7" as their desktop picture, repeated from the top left.

**Control Strip crops**, each a rectangle of the decoded BMP (width × height at x, y):

| Rows | Source | Crop | Clear |
| --- | --- | --- | --- |
| `control-strip-tab`, `-tab-bw` | `PICT` -4044, -4043 | 17 × 24 at 44, 0 | right of each row's last outline pixel (the picture goes on past the tab's point) |
| `control-strip-scroll-right`, `-right-disabled` | `ics8` -4046 | 8 × 10 at 0, 0 and at 8, 0 | the icon's clear pixels |
| `control-strip-scroll-left`, `-left-disabled` | `ics8` -4047 | 8 × 10 at 0, 0 and at 8, 0 | the icon's clear pixels |
| `control-strip-scroll-right-bw`, `-left-bw` | `ics#` -4046, -4047 | 8 × 10 at 0, 0 | the icon's clear pixels |
| `control-strip-collapse`, `-collapse-bw` | `ics8`, `ics#` -4045 | 8 × 8 at 0, 0 | none |
| `popup-slider-track` | `PICT` -4046 | 10 × 68 at 4, 3 | the pop-up's face, `#CECECE` (System 7's pop-up panel draws its own) |
| `popup-slider-track-bw` | `PICT` -4048 | 10 × 68 at 4, 3 | left of each row's first outline pixel and right of its last |
| `popup-slider-thumb`, `-thumb-bw` | `PICT` -4045, -4047 | 15 × 10 at 1, 0 | left of each row's first outline pixel and right of its last |

An outline pixel is `#000000`, `#212121` or `#222222`. `control-strip-module-arrow` is Platinum's rows (the picture's module draws the same 4 × 8 black triangle) and is not written by the script.

**Colors.** The 1-bit rows use `K`, `W` and clear only. The color rows map every color the pictures and icons hold onto System 7 Color's pixel-art tokens, nearest first; the slider's pictures hold the 16-bit values of the same grays:

| Color | Where | Token | Draws (System 7 Color) |
| --- | --- | --- | --- |
| `#000000` | outlines, the tab's lines | `K` | `#000000` |
| `#FFFFFF` | highlights | `W` | `#FFFFFF` |
| `#CCCCCC`, `#CECECE` | the face | `2`: System 7's sheet sets it to `controlStrip.face` in the strip and a module's pop-up | `#CCCCCC` |
| `#DDDDDD` | the dimmed arrows' fill | `1` (system-01) | `#DDDDDD` |
| `#AAAAAA`, `#ADADAD` | the slider's channel and shadow | `4` (system-04) | `#AAAAAA` |
| `#888888` | the arrows' fill, the tab's lower edge | `5` (system-05) | `#888888` |
| `#555555` | the dimmed arrows' outline, the collapse box, the tab's dots | `7` (system-07) | `#555555` |
| `#444444` | the tab's lowest row | `m`: System 7's sheet sets it to `controlStrip.darkEdge` in the strip | `#444444` |
| `#CCCCFF`, `#CECEFF` | the collapse box's and the slider's highlight | `b` (theme-02) | `#CCCCFF` |
| `#222222`, `#212121` | the slider's outline | `K` | `#000000` |
| `#313163` | the slider track's inner ring (`#333366` on a 256-color screen) | `n` | `#333366`: System 7's sheet sets `n` to theme-07 |

The script stops on any other color. The face and the tab's lowest row are System 7's own colors (package color families, plan 0018-dbd Batch F-b): no System 7 Color palette slot holds `#CCCCCC` or `#444444`, so the strip drew them `#BBBBBB` and `#555555` before. Compared with the strip as drawn (shots of `Appearance/System 7/Desktop`): the 1-bit cell, tab and slider match the pictures exactly (AE 0); in color only the slider's 16-bit values differ (the pictures hold `#CECECE` for the screen's `#CCCCCC`, and so on). The `m` row was set by hand in `control-strip-tab.txt` from this table (the script's table now maps `#444444` to `m`, so a rerun writes the same row); the decoded pictures were not at hand to rerun it.

### Selected color icons

A selected color icon is drawn the way System 7.5 drew it, through a darkened copy of its color table in the 256-color screen's colors (story 0197-s0z), which no CSS filter reproduces, so each one is pre-rendered: `icons/selected/<16|32>/<stem>.webp` beside every `icons/color/<16|32>/<stem>.webp`, written by `packages/appearance/system7/bin/selectedIcons.mjs` (run directly, from the committed color icons; `export-assets.mjs`'s icon export calls the same transform). The rule:

1. Darken (IconUtils.c, `MakeClut` and `Darken`): every 16-bit component halved; unless the color is gray (components within 512 of each other), the smallest component and the smaller of the other two halved again, so the value halves and the saturation stays. Apple's IconDimming sample (`DimColor`) describes the same rule.
2. Draw in the screen's color (the Color Manager's inverse table, resolution 4 bits a component): the 8-bit system table's entry whose cell (each component's top four bits) is nearest the darkened color's cell, the lower index on a tie. So `#CCCCFF` darkens to `#3333/#3333/#7FFF`, cell 3, 3, 7, and draws `#333366` (cell 3, 3, 6), not the RGB-nearer `#333399`.

Checked against every color pair the captures show both ways: the Sound control panel's twelve colors (`color-menu-help-and-selected-icon.png`, its icon at 280, 123) and AppleShare's six (`color-chooser-dimmed-default-button.png`, 132, 93); the Sound icon's file is AE 0 against the capture. The package registers each pair for its base look (System 7 Color) with `registerClassicySelectedIconImages` (`SYSTEM7_SELECTED_ICON_IMAGES`, `assets/system7Assets.ts`), and its stylesheet drops the half-black overlay over them; the 1-bit theme (the `bw` variant) registers none, so its icons invert, as before.

To find an ID: the script `bundleIcons` (in `bin/macResources.mjs`) lists a file's `BNDL` as file type → icon ID, which is how every "ID to confirm" was settled.

## Icons

Every leaf of the core icon tree (`src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts`). Every icon key a bundled app or component reads by name is in the tree; the test checks that too. Under the Fallback rule, every application, document, control panel, extension, folder, drive or Control Strip module System 7.5 lacked reuses the System 7 generic for its kind; "core" rows (UI glyphs, brands, concept and hardware glyphs) keep the core tree's image, never an empty one. The Source cell of each core row names which of those it is.

### Classicy

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `classicy.logo` | Classicy wordmark (About box, Logo screen saver) | core | Brand (Classicy) | — | — |
| — | `classicy.bg` | Earth photo behind About This Computer | core | Classicy UI glyph (About box background picture) | — | — |

### Applications

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `applications.internetExplorer.app` | Internet Explorer application | reuse | `system.files.application` (System 7's generic application) | — | — |
| — | `applications.internetExplorer.apple` | Apple logo (web viewer toolbar) | core | Brand (Apple logo) | — | — |
| — | `applications.internetExplorer.documentWarn` | IE document with a warning badge | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.document` | IE HTML document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.downloadingFileAnimated` | Download in progress (animated) (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.downloadingFile` | Download in progress (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.forward` | Forward arrow (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.forwardOn` | Forward arrow, pressed (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.backward` | Back arrow (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.backwardOn` | Back arrow, pressed (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.loaderAnimated` | Throbber (animated) (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.loader` | Throbber (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.refresh` | Refresh arrow (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.refreshOn` | Refresh arrow, pressed (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.clipboard` | Clipboard (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.compass` | Compass (favorites) (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.documentDownload` | Download document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentFolder` | Document in a folder | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentHome` | Home page document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentLink` | Link document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentMoveToFolder` | Move-to-folder document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentNews` | News document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentShortcut` | Internet shortcut document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentShortcutEdit` | Edit shortcut document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentSound` | Sound document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.documentWarning` | Warning document | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.internetExplorer.editor` | HTML editor (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.favorites` | Favorites (compass) (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.favoritesOn` | Favorites, pressed (compass) (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.find` | Find (magnifier) (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.globe` | Globe (the web viewer's app icon and URL shortcuts) | core | Concept glyph with no file-kind meaning; one key serves both an application and a shortcut file, so neither generic fits it | — | — |
| — | `applications.internetExplorer.logo` | Internet Explorer logo | core | Brand (Microsoft) | — | — |
| — | `applications.internetExplorer.mailbox` | Mailbox (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.news` | News (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.preferences` | IE preferences (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.print` | Printer (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.internetExplorer.search` | Search (web viewer toolbar) | core | Classicy UI glyph | — | — |
| — | `applications.netscape.loaderAnimated` | Netscape throbber (animated) | core | Classicy UI glyph (a loading throbber) | — | — |
| — | `applications.netscape.loader` | Netscape throbber | core | Classicy UI glyph (a loading throbber) | — | — |
| — | `applications.pager.app` | Pager application | core | Classicy brand (Classicy-only app) | — | — |
| — | `applications.news.app` | News reader application | core | Classicy brand (Classicy-only app) | — | — |
| — | `applications.pictureViewer.app` | Picture Viewer application | reuse | `applications.simpletext.app` (SimpleText was System 7.5's picture viewer; Picture Viewer arrived with QuickTime 3, after 7.5) | — | — |
| — | `applications.radio.app` | Radio application | core | Classicy brand (Classicy-only app) | — | — |
| — | `applications.registerWithApple.app` | Register with Apple application | reuse | `system.files.application` (System 7's generic application) | — | — |
| — | `applications.setupAssistant.setupAssistant` | Mac OS Setup Assistant application | reuse | `system.files.application` (System 7's generic application) | — | — |
| [x] | `applications.stickies.app` | Stickies application | export | Stickies (Apple Menu Items), ID 128 (`APPL` in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `applications-stickies-app.webp` |
| — | `applications.stickies.controlButtonSprites` | Stickies window button sprite sheet | core | Classicy UI glyph (a sprite sheet) | — | — |
| [x] | `applications.stickies.notes` | Stickies notes | export | Stickies (Apple Menu Items), ID 129 (`notz`, the Stickies file, in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `applications-stickies-notes.webp` |
| — | `applications.stickies.stack` | Stack of sticky notes | reuse | `applications.stickies.notes` (the Stickies file) | — | — |
| — | `applications.stuffit.app` | StuffIt application | reuse | `system.files.application` (System 7's generic application) | — | — |
| — | `applications.stuffit.compressing` | StuffIt application, compressing | reuse | `system.files.application` (System 7's generic application) | — | — |
| — | `applications.stuffit.file` | StuffIt archive | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `applications.usenet.app` | Usenet reader application | core | Classicy brand (Classicy-only app) | — | — |
| — | `applications.usenet.search` | Usenet search | core | Classicy UI glyph | — | — |
| — | `applications.usenet.server` | Usenet server | core | Classicy UI glyph | — | — |
| — | `applications.systemProfiler.app` | Apple System Profiler application | reuse | `system.files.application` (System 7's generic application) | — | — |
| [x] | `applications.simpletext.app` | SimpleText application | export | SimpleText (Apple Extras), ID 128 (`APPL` in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `applications-simpletext-app.webp` |
| [x] | `applications.calculator.app` | Calculator desk accessory | export | Calculator (Apple Menu Items), ID -16000 (`dfil`, the desk accessory file, in its `BNDL`: a desk accessory's own resources are numbered from -16000) | `ICN#` `icl8` `ics#` `ics8` | `applications-calculator-app.webp` |
| — | `applications.findFile.app` | Find File application | core | The core tree's image, Find File's own 8-bit color icon (Platinum's `resources/app-icons/applications/Find File-3.png`, from Mac OS 8.1's Find File; story 0227-815): System 7.5 has Find File, but its 7.5.5 export (ID 128, `APPL` in its `BNDL`) is still to be made, an open question | — | — |

### Control panels

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `controlPanels.appearanceManager.app` | Appearance control panel | export | Color control panel (its nearest System 7.5 counterpart: window and highlight colors), ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-appearance-manager-app.webp` |
| — | `controlPanels.appearanceManager.backgroundCenter` | Wallpaper position glyph: center | core | Classicy UI glyph | — | — |
| — | `controlPanels.appearanceManager.backgroundFill` | Wallpaper position glyph: fill | core | Classicy UI glyph | — | — |
| — | `controlPanels.appearanceManager.backgroundScale` | Wallpaper position glyph: scale | core | Classicy UI glyph | — | — |
| — | `controlPanels.appearanceManager.backgroundTile` | Wallpaper position glyph: tile | core | Classicy UI glyph | — | — |
| — | `controlPanels.appearanceManager.file` | Appearance theme file | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| — | `controlPanels.appearanceManager.preferences` | Appearance preferences file | reuse | `system.files.preferences` (generic preferences) | — | — |
| — | `controlPanels.appleMenuOptions.app` | Apple Menu Options control panel | core | The core tree's image, Apple Menu Options' own color control panel icon (Platinum's `resources/app-icons/unclassified/A/Apple Menu Options-8.png`; story 0226-a6f): System 7.5 has the panel, but its 7.5.5 export (ID -4064, as for the other control panels) is still to be made, an open question | — | — |
| [x] | `controlPanels.controlStripManager.app` | Control Strip control panel | export | Control Strip control panel, ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-control-strip-manager-app.webp` |
| [x] | `controlPanels.dateTimeManager.dateTimeManager` | Date & Time control panel | export | Date & Time control panel, ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-date-time-manager-date-time-manager.webp` |
| — | `controlPanels.easyOpen.app` | Mac OS Easy Open control panel | core | The core tree's image, Mac OS Easy Open's own color control panel icon as Mac OS 8.1 ships it (Platinum's `resources/app-icons/control-panels/Mac OS Easy Open-2.png`; finder round 3): System 7.5 has Macintosh Easy Open's control panel (`resources/app-icons/control-panels/Macintosh Easy Open Setup.png`), whose 7.5.5 export is still to be made, an open question | — | — |
| [x] | `controlPanels.keyboard.app` | Keyboard control panel | export | Keyboard control panel, ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-keyboard-app.webp` |
| [x] | `controlPanels.location.app` | Location Manager control panel | export | Map control panel (its nearest System 7.5 counterpart), ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-location-app.webp` |
| [x] | `controlPanels.location.map` | World map picture (Location panel) | export | Map control panel (the Location panel's nearest System 7.5 counterpart, as for `controlPanels.location.app`), its own world map, `PICT` -4064: a 360 × 180 picture, black land on white, one image at both depths, decoded by resource_dasm (step 4 of "Reproducing the files") | `PICT` | `control-panels-location-map.webp` |
| [x] | `controlPanels.soundManager.app` | Sound control panel (also the menu-bar sound widget) | export | Sound control panel, ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-sound-manager-app.webp` |
| — | `controlPanels.soundManager.extension` | Sound Manager extension | reuse | `system.extension` (the Sound Manager extension's generic, below) | — | — |
| — | `controlPanels.soundManager.preferences` | Sound preferences file | reuse | `system.files.preferences` (generic preferences) | — | — |
| — | `controlPanels.soundManager.sound33` | Speaker at one third volume | core | Classicy UI glyph | — | — |
| — | `controlPanels.soundManager.sound66` | Speaker at two thirds volume | core | Classicy UI glyph | — | — |
| — | `controlPanels.soundManager.soundMute` | Speaker, muted | core | Classicy UI glyph | — | — |
| — | `controlPanels.soundManager.soundOff` | Speaker, off (menu-bar widget) | core | Classicy UI glyph | — | — |
| — | `controlPanels.soundManager.soundOn` | Speaker, on (menu-bar widget) | core | Classicy UI glyph | — | — |
| [x] | `controlPanels.soundManager.stt` | Speech recognition (ear) | export | Speech control panel (7.5.5's PlainTalk panel), ID -4047, its ear icon (the panel's own -4064 is a mouth). No small family: the 32 px image scales | `ICN#` `icl8` | `control-panels-sound-manager-stt.webp` |
| [x] | `controlPanels.soundManager.tts` | Text to speech (face) | export | Speech Manager (Extensions), ID -4064 (`INIT`) | `ICN#` `icl8` `ics#` `ics8` | `control-panels-sound-manager-tts.webp` |

### System: Control Strip modules

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.controlStrip.appearance` | Control Strip Appearance module (16 px) | reuse | `system.controlStrip.moduleFile` (the generic Control Strip module: a module System 7.5 lacked shows as a module, not an extension) | — | — |
| — | `system.controlStrip.cd` | Control Strip CD module (16 px) | reuse | `system.controlStrip.moduleFile` (the generic Control Strip module: a module System 7.5 lacked shows as a module, not an extension) | — | — |
| [x] | `system.controlStrip.fileSharing` | Control Strip File Sharing module (16 px) | export | File Sharing module (Control Strip Modules (Disabled), 7.5.5), ID 257, the folder its strip draws while sharing is on (128 is the module file's icon) | `ics#` `ics8` | `system-control-strip-file-sharing.webp` |
| [x] | `system.controlStrip.moduleFile` | Control Strip module file (32 px) | export | Monitor Resolution module (Control Strip Modules), ID 128 (`sdev`): no module file is generic, and this one's glyph, a small monitor, is the plainest | `ICN#` `icl8` `ics#` `ics8` | `system-control-strip-module-file.webp` |
| — | `system.controlStrip.screenSaver` | Control Strip Screen Saver module (16 px) | reuse | `system.controlStrip.moduleFile` (the generic Control Strip module: a module System 7.5 lacked shows as a module, not an extension) | — | — |
| [x] | `system.controlStrip.sleep` | Control Strip Sleep Now module (16 px) | export | Sleep Now module (Control Strip Modules (Disabled), 7.5.5), ID 256, its strip glyph (128 is the module file's icon) | `ics#` `ics8` | `system-control-strip-sleep.webp` |
| [x] | `system.controlStrip.sound` | Control Strip Sound Volume module (16 px) | export | Sound Volume module (Control Strip Modules), ID 256, its strip glyph (128 is the module file's icon) | `ics#` `ics8` | `system-control-strip-sound.webp` |
| — | `system.controlStrip.soundOff` | Control Strip Sound module, sound off (16 px) | reuse | `system.controlStrip.sound` (the 7.5 Sound Volume module has one icon) | — | — |

### System: colors

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `system.colors.extension` | Color Picker extension | export | Color Picker (Extensions), ID 128 (`INIT`) | `ICN#` `icl8` `ics#` `ics8` | `system-colors-extension.webp` |
| — | `system.colors.pickerCmyk` | CMYK picker | core | Classicy UI glyph | — | — |
| — | `system.colors.pickerCrayon` | Crayon picker | core | Classicy UI glyph | — | — |
| — | `system.colors.pickerHex` | HTML (hex) picker | core | Classicy UI glyph | — | — |
| — | `system.colors.pickerHls` | HLS picker | core | Classicy UI glyph | — | — |
| — | `system.colors.pickerHsv` | HSV picker | core | Classicy UI glyph | — | — |
| — | `system.colors.pickerRgb` | RGB picker | core | Classicy UI glyph | — | — |

### System: desktop and display

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `system.desktop.desktop` | Desktop | export | System, ID -3992 (`kDesktopIconResource`): the System has only the small family, so the 16 px image is drawn at every size | `ics#` | `system-desktop-desktop.webp` |
| — | `system.display.brightness` | Brightness glyph (sun) | core | Classicy UI glyph | — | — |
| — | `system.display.contrast` | Contrast glyph | core | Classicy UI glyph | — | — |

### System: drives

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `system.drives.cdrom` | CD-ROM disc | export | System, ID -3987 (`kGenericCDROMIconResource`): only the small family (the 32 px CD icon is the CD-ROM driver's), so the 16 px image is drawn at every size | `ics#` | `system-drives-cdrom.webp` |
| [x] | `system.drives.disk` | Hard disk (startup disk) | export | System, ID -3995 (`kGenericHardDiskIconResource`), small family only (the 32 px hard disk is the disk driver's): the 32 px files are the Macintosh HD icon from `color-desktop-menubar-icons.png`, the 32 × 32 cell at 584,28, the gray desktop made transparent (1-bit, the same in both themes) | crop (32 px), `ics#` | `system-drives-disk.webp` |
| — | `system.drives.driveExternal` | External hard disk | reuse | `system.drives.disk` (System 7 has one hard disk icon) | — | — |
| — | `system.drives.dvdAudio` | DVD-Audio disc | reuse | `system.drives.cdrom` (System 7's optical disc) | — | — |
| — | `system.drives.dvdVideo` | DVD-Video disc | reuse | `system.drives.cdrom` (System 7's optical disc) | — | — |
| — | `system.drives.dvd` | DVD disc | reuse | `system.drives.cdrom` (System 7's optical disc) | — | — |
| — | `system.drives.floppyMac` | Macintosh floppy disk | reuse | `system.drives.floppy` | — | — |
| [x] | `system.drives.floppyPc` | PC (DOS) floppy disk | export | PC Exchange (Control Panels), ID -4048, the DOS floppy it mounts. No small family: the 32 px image scales | `ICN#` `icl8` | `system-drives-floppy-pc.webp` |
| [x] | `system.drives.floppy` | Floppy disk | export | System, ID -3998 (`kFloppyIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-drives-floppy.webp` |
| — | `system.drives.internetDrive` | Internet drive | reuse | `system.drives.networkDrive` (System 7's remote volume) | — | — |
| [x] | `system.drives.networkDrive` | Network (AppleShare) volume | export | System, ID -3972 (`kGenericFileServerIconResource`), small family only: the 32 px files are the file server icon from `color-desktop-menubar-icons.png`, the 32 × 32 cell at 584,80, the gray desktop made transparent (1-bit, the same in both themes) | crop (32 px), `ics#` `ics8` | `system-drives-network-drive.webp` |
| — | `system.drives.raid` | RAID volume | reuse | `system.drives.disk` (System 7's hard disk) | — | — |
| — | `system.drives.rom` | ROM disk | reuse | `system.drives.disk` (System 7's hard disk) | — | — |
| — | `system.drives.floppyAppleII` | Apple II floppy disk | reuse | `system.drives.floppy` (System 7's floppy disk) | — | — |
| — | `system.drives.removable` | Removable disk | reuse | `system.drives.disk` (System 7's hard disk) | — | — |
| — | `system.drives.diskImage` | Disk image | reuse | `system.drives.floppy` (System 7's floppy disk) | — | — |
| — | `system.drives.pcCard` | PC Card | reuse | `system.drives.disk` (System 7's hard disk) | — | — |

### System: extensions

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `system.extensions.appleGuide` | Apple Guide extension (also the Apple Guide app) | export | Apple Guide (Extensions), ID 128 (`INIT`) | `ICN#` `icl8` `ics#` `ics8` | `system-extensions-apple-guide.webp` |
| [x] | `system.extensions.appleShare` | AppleShare extension | export | AppleShare (Extensions), ID -4080 (`RDEV`, the icon the Chooser shows) | `ICN#` `icl8` `ics#` `ics8` | `system-extensions-apple-share.webp` |
| — | `system.extensions.appleVision` | AppleVision extension (boot parade) | reuse | `system.extension` (System 7 shows the generic extension) | — | — |
| — | `system.extensions.contextMenus` | Contextual Menu extension | reuse | `system.extension` (System 7 shows the generic extension) | — | — |
| — | `system.extensions.dateAndTime` | Date & Time extension | reuse | `controlPanels.dateTimeManager.dateTimeManager` | — | — |
| [x] | `system.extensions.ethernet` | Ethernet extension | export | EtherTalk Phase 2 (Extensions), ID 128 (`adev`) | `ICN#` `icl8` `ics#` `ics8` | `system-extensions-ethernet.webp` |
| — | `system.extensions.fmRadio` | FM radio extension (boot parade) | reuse | `system.extension` (System 7 shows the generic extension) | — | — |
| — | `system.extensions.quickdraw` | QuickDraw extension | reuse | `system.extension` (QuickDraw GX is not in the 7.5.5 install: System 7 shows the generic extension) | — | — |
| [x] | `system.extensions.quicktime` | QuickTime extension | export | QuickTime™ (Extensions), ID -19071 (`INIT`) | `ICN#` `icl8` `ics#` `ics8` | `system-extensions-quicktime.webp` |
| — | `system.extensions.quicktimeMpeg` | QuickTime MPEG extension | reuse | `system.extension` (System 7 shows the generic extension) | — | — |
| — | `system.extensions.screensaver` | Screen Saver extension | reuse | `system.extension` (System 7 shows the generic extension) | — | — |
| — | `system.extensions.soundManager` | Sound Manager extension | reuse | `system.extension` (7.5.5's Sound Manager is in the System file, with no extension of its own: the generic extension) | — | — |

### System: files

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.files._1292` | Flowchart document | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| — | `system.files._1294` | Yellow note stack document | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| [x] | `system.files.application` | Generic application | export | System, ID -3996 (`kGenericApplicationIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-application.webp` |
| [x] | `system.files.document` | Generic document | export | System, ID -4000 (`kGenericDocumentIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-document.webp` |
| [x] | `system.files.edition` | Edition file | export | System, ID -3989 (`kGenericEditionFileIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-edition.webp` |
| — | `system.files.fileInvisible` | Invisible file (dotted outline) | reuse | `system.files.document` (System 7's generic document; Classicy's file browsers dim invisible files themselves) | — | — |
| — | `system.files.filePc` | PC file | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| [x] | `system.files.fileText` | Text document | export | SimpleText, ID 129 (`TEXT` in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-file-text.webp` |
| — | `system.files.file` | Plain file | reuse | `system.files.document` | — | — |
| — | `system.files.internationalization` | International (flags) file | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| [x] | `system.files.note` | Note Pad file | export | Note Pad (Apple Menu Items), ID 129 (`npad` in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-note.webp` |
| [x] | `system.files.photo` | Picture document | export | SimpleText, ID 131 (`PICT` in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-photo.webp` |
| [x] | `system.files.preferences` | Generic preferences file | export | System, ID -3971 (`kGenericPreferencesIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-preferences.webp` |
| [x] | `system.files.script` | Script | export | Script Editor (Apple Extras, AppleScript), ID 129 (`osas`, the compiled script, in its `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-script.webp` |
| — | `system.files.settingsSync` | Settings sync file | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| — | `system.files.slideshow` | Slide show document | reuse | `system.files.document` (System 7 shows the generic document) | — | — |
| [x] | `system.files.sound` | Sound file | export | Finder, ID 14000, the sound file (`sfil`) icon; the System's own `BNDL` has no `sfil` | `ICN#` `icl8` `ics#` `ics8` | `system-files-sound.webp` |
| [x] | `system.files.stationaryBlack` | Generic stationery | export | System, ID -3985 (`kGenericStationeryIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-files-stationary-black.webp` |
| — | `system.files.deskAccessory` | Desk accessory | reuse | `system.files.application` (System 7's generic application) | — | — |
| — | `system.files.moverObject` | Object in a suitcase | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.sharedLibrary` | Shared library | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.component` | Component | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.controlPanel` | Control panel | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.fontTrueType` | TrueType font | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.fontBitmap` | Bitmap font | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.keyboardLayout` | Keyboard layout | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.clippingSound` | Sound clipping | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.clippingText` | Text clipping | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.clippingPicture` | Picture clipping | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.files.clipping` | Clipping | reuse | `system.files.document` (System 7's generic document) | — | — |

### System: folders

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `system.folders.appleMenuItem` | Apple Menu Items folder | export | System, ID -3982 (`kAppleMenuFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-apple-menu-item.webp` |
| — | `system.folders.applicationSupport` | Application Support folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.applications` | Applications folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.assistant` | Assistants folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.colorsyncProfiles` | ColorSync Profiles folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.compressed` | Compressed folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.contextualMenuItems` | Contextual Menu Items folder | reuse | `system.folders.directory` (generic folder) | — | — |
| [x] | `system.folders.controlPanels` | Control Panels folder | export | System, ID -3976 (`kControlPanelFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-control-panels.webp` |
| — | `system.folders.controlStrip` | Control Strip Modules folder | reuse | `system.folders.directory` (generic folder) | — | — |
| [x] | `system.folders.directory` | Generic folder | export | System, ID -3999 (`kGenericFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-directory.webp` |
| [x] | `system.folders.extensions` | Extensions folder | export | System, ID -3973 (`kExtensionsFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-extensions.webp` |
| — | `system.folders.extras` | Apple Extras folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.favorites` | Favorites folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.folderApple` | Folder with an Apple | reuse | `system.folders.appleMenuItem` | — | — |
| — | `system.folders.folderExtensions` | Extensions folder (alternate) | reuse | `system.folders.extensions` | — | — |
| — | `system.folders.folderFlip` | Open folder | reuse | `system.folders.directory` (the 7.5.5 System has no open-folder icon, -3997: the Finder fills the folder with the open-icon pattern) | — | — |
| — | `system.folders.folderFonts` | Fonts folder (alternate) | reuse | `system.folders.fonts` | — | — |
| — | `system.folders.folderLdap` | LDAP folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.folderPreferences` | Preferences folder (alternate) | reuse | `system.folders.preferences` | — | — |
| [x] | `system.folders.folderPrinters` | Printers folder | export | System, ID -3975 (`kPrintMonitorFolderIconResource`, PrintMonitor Documents) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-folder-printers.webp` |
| — | `system.folders.folderSystemProtected` | Locked System Folder | reuse | `system.folders.system` | — | — |
| — | `system.folders.folderSystem` | System Folder (alternate) | reuse | `system.folders.system` | — | — |
| [x] | `system.folders.fonts` | Fonts folder | export | System, ID -3968 (`kFontsFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-fonts.webp` |
| — | `system.folders.help` | Help folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.internet` | Internet folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.internetSearchSites` | Internet Search Sites folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.languageAndRegion` | Language & Region folder | reuse | `system.folders.directory` (generic folder) | — | — |
| [x] | `system.folders.preferences` | Preferences folder | export | System, ID -3974 (`kPreferencesFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-preferences.webp` |
| [x] | `system.folders.recentApplications` | Recent Applications folder | export | Drawn for Classicy on the generic folder, -3999 (the 7.5.5 System has no Recent Applications folder; the 1-bit image is the color one's 1-bit rule: lavender white, the tab's line black) | `ICN#` `icl8` | `system-folders-recent-applications.webp` |
| [x] | `system.folders.recentDocuments` | Recent Documents folder | export | Drawn for Classicy on the generic folder, -3999 (the 7.5.5 System has no Recent Documents folder; the 1-bit image is the color one's 1-bit rule: lavender white, the tab's line black) | `ICN#` `icl8` | `system-folders-recent-documents.webp` |
| — | `system.folders.scripts` | Scripts folder | reuse | `system.folders.directory` (generic folder) | — | — |
| [x] | `system.folders.startupItems` | Startup Items folder | export | System, ID -3981 (`kStartupFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-startup-items.webp` |
| [x] | `system.folders.suitcaseSystem` | System file (suitcase with a Mac) | export | System, ID -16494 (`zsys` in the System's `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-suitcase-system.webp` |
| [x] | `system.folders.suitcase` | Suitcase (font or DA suitcase) | export | Finder, ID 15500, the font suitcase (`FFIL`); the 7.5.5 System has no -3970 | `ICN#` `icl8` `ics#` `ics8` | `system-folders-suitcase.webp` |
| — | `system.folders.suitecaseSystem` | System suitcase (misspelled duplicate key) | reuse | `system.folders.suitcaseSystem` | — | — |
| [x] | `system.folders.system` | System Folder | export | System, ID -3983 (`kSystemFolderIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-folders-system.webp` |
| — | `system.folders.textEncodings` | Text Encodings folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.utilities` | Utilities folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.private` | Private folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.owned` | Folder the user owns | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.dropBox` | Drop box folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.shared` | Shared folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.printMonitor` | PrintMonitor Documents folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.recentServers` | Recent Servers folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.readMe` | Read Me folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.sounds` | Sounds folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.scriptingAdditions` | Scripting Additions folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.internetPlugIns` | Internet Plug-Ins folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.languageSupport` | Language support folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.sharedLibraries` | Shared libraries folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.printerDrivers` | Printer drivers folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.printerDescriptions` | Printer Descriptions folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.voices` | Voices folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.controlPanelsDisabled` | Control Panels (Disabled) folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.extensionsDisabled` | Extensions (Disabled) folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.startupItemsDisabled` | Startup Items (Disabled) folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.shutdownItemsDisabled` | Shutdown Items (Disabled) folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.systemExtensionsDisabled` | System Extensions (Disabled) folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.workgroup` | Workgroup folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.user` | User folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.applicationsProtected` | Locked Applications folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.speakableItems` | Speakable Items folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.appearance` | Appearance folder | reuse | `system.folders.directory` (generic folder) | — | — |
| — | `system.folders.suitcaseDeskAccessory` | Desk accessory suitcase | reuse | `system.folders.suitcase` (System 7's suitcase) | — | — |
| — | `system.folders.suitcaseFont` | Font suitcase | reuse | `system.folders.suitcase` (System 7's suitcase) | — | — |

### System: network

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `system.network.chooser` | Chooser | export | Chooser (Apple Menu Items), ID -15904 (`dfil`) | `ICN#` `icl8` `ics#` `ics8` | `system-network-chooser.webp` |
| — | `system.network.controlpanelInternet` | Internet control panel | reuse | `system.files.document` (System 7's generic for a control panel with no icon, as `system.quicktime.controlPanel`) | — | — |
| — | `system.network.crypto` | Encryption | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.fileServer` | File server | reuse | `system.drives.networkDrive` (the same -3972 server icon) | — | — |
| — | `system.network.globeAnimated` | Spinning globe (animated) | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.globe` | Globe | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.internetConfig` | Internet Config application | reuse | `system.files.application` (System 7's generic application) | — | — |
| — | `system.network.internetServices` | Internet services | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.internet` | Internet | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.ldapDirectory` | LDAP directory | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.modem` | Modem | core | Hardware glyph with no file-kind meaning | — | — |
| [x] | `system.network.networkLocal` | Local network | export | Network control panel, ID -4064 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `system-network-network-local.webp` |
| — | `system.network.networkPublic` | Public network | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.sslInvalid` | Invalid certificate | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.sslWeb` | Secure web | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.ssl` | Lock (secure) | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.terminal` | Terminal | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.usenet` | Usenet | core | Concept glyph with no file-kind meaning | — | — |
| [x] | `system.network.userDirectory` | User directory (person with a folder) | export | Users & Groups control panel, ID 128 (`cdev`) | `ICN#` `icl8` `ics#` `ics8` | `system-network-user-directory.webp` |
| — | `system.network.appleTalkZone` | AppleTalk zone | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.ftpServer` | FTP server | reuse | `system.drives.networkDrive` (System 7's file server) | — | — |
| — | `system.network.afpServer` | AppleShare (AFP) server | reuse | `system.drives.networkDrive` (System 7's file server) | — | — |
| — | `system.network.ipFileServer` | File server reached over IP | reuse | `system.drives.networkDrive` (System 7's file server) | — | — |
| — | `system.network.appleTalk` | AppleTalk | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.network.locationGeneric` | Internet location | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.network.locationNews` | Internet location: news | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.network.locationMail` | Internet location: mail | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.network.locationFile` | Internet location: a file | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.network.locationAppleShare` | Internet location: an AppleShare server | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.network.locationFtp` | Internet location: FTP | reuse | `system.files.document` (System 7's generic document) | — | — |
| — | `system.network.locationHttp` | Internet location: a web page | reuse | `system.files.document` (System 7's generic document) | — | — |

### System: QuickTime

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.quicktime.backwardButton` | Step back button | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.cc` | Closed captions badge | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.controlPanel` | QuickTime Settings control panel, drawn as System 7's generic control panel | reuse | `system.files.document` (neither the System nor the Finder holds a generic control panel icon: a file with no icon of its own shows the generic document) | — | — |
| — | `system.quicktime.extension` | QuickTime extension (alternate) | reuse | `system.extensions.quicktime` | — | — |
| — | `system.quicktime.forwardButton` | Step forward button | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.fullscreenButton` | Full screen button | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.movieStationary` | Movie stationery | reuse | `system.files.stationaryBlack` (a stationery pad whose application has no stationery icon gets System 7's generic stationery; stationery-ness is what the icon says) | — | — |
| [x] | `system.quicktime.movie` | QuickTime movie document | export | SimpleText, ID 133 (`MooV` in its `BNDL`): MoviePlayer is not in the 7.5.5 install | `ICN#` `icl8` `ics#` `ics8` | `system-quicktime-movie.webp` |
| — | `system.quicktime.pauseButton` | Pause button | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.playButton` | Play button | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.player` | Movie player application | reuse | `system.files.application` (MoviePlayer is not in the 7.5.5 install: System 7's generic application) | — | — |
| — | `system.quicktime.splash` | QuickTime splash logo | core | Brand (QuickTime) | — | — |
| — | `system.quicktime.thumbSlider` | Seek slider thumb | core | Classicy UI glyph (the movie controller) | — | — |
| — | `system.quicktime.volumeSlider` | Volume slider thumb | core | Classicy UI glyph (the movie controller) | — | — |

### System: rich-text editor toolbar

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.richTextEditor.menubar.alignCenterActive` | Toolbar button: Align center, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignCenterDepressed` | Toolbar button: Align center, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignCenterOff` | Toolbar button: Align center, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignLeftActive` | Toolbar button: Align left, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignLeftDepressed` | Toolbar button: Align left, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignLeftOff` | Toolbar button: Align left, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignRightActive` | Toolbar button: Align right, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignRightDepressed` | Toolbar button: Align right, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.alignRightOff` | Toolbar button: Align right, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.boldActive` | Toolbar button: Bold, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.boldDepressed` | Toolbar button: Bold, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.boldOff` | Toolbar button: Bold, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.capsActive` | Toolbar button: Caps, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.capsDepressed` | Toolbar button: Caps, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.capsOff` | Toolbar button: Caps, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.indentActive` | Toolbar button: Indent, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.indentOff` | Toolbar button: Indent, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.italicActive` | Toolbar button: Italic, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.italicDepressed` | Toolbar button: Italic, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.italicOff` | Toolbar button: Italic, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.orderedListActive` | Toolbar button: Numbered list, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.orderedListDepressed` | Toolbar button: Numbered list, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.orderedListOff` | Toolbar button: Numbered list, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.outdentActive` | Toolbar button: Outdent, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.outdentOff` | Toolbar button: Outdent, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.ruleActive` | Toolbar button: Horizontal rule, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.ruleOff` | Toolbar button: Horizontal rule, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.search` | Toolbar button: search | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.underlineActive` | Toolbar button: Underline, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.underlineDepressed` | Toolbar button: Underline, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.underlineOff` | Toolbar button: Underline, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.unorderedListActive` | Toolbar button: Bulleted list, active | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.unorderedListDepressed` | Toolbar button: Bulleted list, pressed | core | Classicy UI glyph (the rich-text toolbar) | — | — |
| — | `system.richTextEditor.menubar.unorderedListOff` | Toolbar button: Bulleted list, off | core | Classicy UI glyph (the rich-text toolbar) | — | — |

### System: security

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.security.id` | ID card | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.security.key` | Key | core | Concept glyph with no file-kind meaning. The key's System 7 home, PowerTalk's Key Chain, is not in the 7.5.5 install (the archive holds no PowerTalk, Key Chain or AOCE file), so there is no counterpart to export | — | — |

### System: Sherlock

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.sherlock.searchData` | Search data | reuse | `system.sherlock.sherlock` (Find File) | — | — |
| — | `system.sherlock.searchFiles` | Search files | reuse | `system.sherlock.sherlock` (Find File) | — | — |
| — | `system.sherlock.search` | Search (PDF viewer find) | reuse | `system.sherlock.sherlock` (Find File) | — | — |
| [x] | `system.sherlock.sherlock` | Sherlock (find) | export | Find File (Apple Menu Items, System 7.5's find), ID 128 (`APPL`) | `ICN#` `icl8` `ics#` `ics8` | `system-sherlock-sherlock.webp` |

### System: tag colors

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.tags.colors.aqua` | Tag swatch: aqua | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.black` | Tag swatch: black | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.blue` | Tag swatch: blue | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.fuchsia` | Tag swatch: fuchsia | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.gray` | Tag swatch: gray | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.green` | Tag swatch: green | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.lime` | Tag swatch: lime | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.maroon` | Tag swatch: maroon | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.navy` | Tag swatch: navy | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.olive` | Tag swatch: olive | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.purple` | Tag swatch: purple | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.red` | Tag swatch: red | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.silver` | Tag swatch: silver | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.teal` | Tag swatch: teal | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.white` | Tag swatch: white | core | Classicy UI glyph (a tag swatch) | — | — |
| — | `system.tags.colors.yellow` | Tag swatch: yellow | core | Classicy UI glyph (a tag swatch) | — | — |

### System: other

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `system.appleBlackOnWhite` | Black Apple logo on white | core | Brand (Apple logo) | — | — |
| — | `system.appleWhiteOnBlack` | White Apple logo on black | core | Brand (Apple logo) | — | — |
| — | `system.bigSwitchOff` | Power switch, off | core | Classicy UI glyph | — | — |
| — | `system.bigSwitchOn` | Power switch, on | core | Classicy UI glyph | — | — |
| — | `system.shutDown` | Power switch, off (the Windows shell's Shut Down dialog) | core | Classicy UI glyph | — | — |
| [x] | `system.clipboard` | Clipboard file | export | System, ID -16509 (`CLIP` in the System's `BNDL`) | `ICN#` `icl8` `ics#` `ics8` | `system-clipboard.webp` |
| — | `system.comport1` | COM1 serial port | core | Hardware glyph with no file-kind meaning | — | — |
| — | `system.comport2` | COM2 serial port | core | Hardware glyph with no file-kind meaning | — | — |
| [x] | `system.error` | Stop alert icon | export | System, ID 0 (`kStopIcon`). 1-bit, no mask, no small size. The System has no `cicn` 0: color alerts draw the 1-bit icon (`color-alert-stop-pagesetup.png`) | `ICON` (`cicn` if present) | `system-error.webp` |
| [x] | `system.extension` | Generic extension (puzzle piece) | export | System, ID -16415 (`kGenericExtensionIconResource`) | `ICN#` `icl8` `ics#` `ics8` | `system-extension.webp` |
| [x] | `system.help` | Help (Finder Preferences) | export | Apple Guide (Extensions), ID 130 (the Guide file, `help`): -20271 is not in the 7.5.5 System | `ICN#` `icl8` `ics#` `ics8` | `system-help.webp` |
| [x] | `system.info` | Note alert icon | export | System, ID 1 (`kNoteIcon`). 1-bit, no mask, no small size. The System has no `cicn` 1 | `ICON` (`cicn` if present) | `system-info.webp` |
| — | `system.internet` | Internet (hand and globe) | core | Concept glyph with no file-kind meaning | — | — |
| — | `system.macClassic` | Macintosh Classic with mouse | reuse | `system.mac` (the compact Mac machine icon) | — | — |
| — | `system.macWink` | Winking compact Mac | core | Hardware glyph with no file-kind meaning | — | — |
| [x] | `system.mac` | Compact Macintosh (About This Computer, file dialogs) | export | System, ID -16482, the compact Mac | `ICN#` `icl8` `ics#` `ics8` | `system-mac.webp` |
| [x] | `system.macos` | Finder / Mac OS face (Finder's application icon, desktop) | export | Finder (System Folder), ID 3967, the Finder's own icon (a hand inserting a disk); the System's ID 3, which its `BNDL` gives `FNDR`, `ZSYS`, `FDOC` and `gbly` alike, is the generic compact Mac, the same image as `system.mac` | `ICN#` `icl8` `ics#` `ics8` | `system-macos.webp` |
| — | `system.macosSvg` | Mac OS face logo, vector (Platinum startup screen) | core | Brand (Mac OS logo) | — | — |
| — | `system.pig` | Piggy bank | core | Concept glyph with no file-kind meaning | — | — |
| [x] | `system.printer` | Printer | export | LaserWriter 8 (Extensions), ID -4096 (`PRER`, the icon the Chooser shows) | `ICN#` `icl8` `ics#` `ics8` | `system-printer.webp` |
| [x] | `system.question` | Document with a question mark | export | System, ID -5696, the document with a "?" (`help` in the System's `BNDL`); -16506, which Icons.h names the generic query document, is a database query form. 1-bit only: the color files are the `ICN#` and `ics#` images | `ICN#` `ics#` | `system-question.webp` |
| — | `system.shockwave` | Shockwave logo | core | Brand (Macromedia) | — | — |
| — | `system.systemResources` | System Resources file | reuse | `system.folders.suitcaseSystem` (the System file) | — | — |
| [x] | `system.warn` | Caution alert icon | export | System, ID 2 (`kCautionIcon`). 1-bit, no mask, no small size. The System has no `cicn` 2 (`color-alert-caution-savechanges.png` draws the 1-bit icon) | `ICON` (`cicn` if present) | `system-warn.webp` |
| — | `system.windows` | Windows logo | core | Brand (Microsoft) | — | — |

### UI

| Done | Key | Depicts | Decision | Source | Resources | File |
| --- | --- | --- | --- | --- | --- | --- |
| — | `ui.halftoneLarge` | Pre-boot screen dither | core | Classicy UI glyph | — | — |
| — | `ui.menuDropdownArrowUp` | Menu scroll-up arrow | core | Classicy UI glyph | — | — |
| — | `ui.cursors.hand` | Hand cursor image (PDF viewer pan) | core | Classicy UI glyph | — | — |

## System art

Every `ClassicySystemArtKey` (`src/Appearance/ClassicyAssetRegistry.ts`; Platinum's registrations are in `packages/appearance/platinum/src/assets/platinumAssets.ts`, `art/platinumArt.ts` and `pixelart/platinumPixelArt.ts`). A host that loads only System 7 must find every key, so each has a decision. Color art is the base tree, 1-bit art the `bw` variant; "same as color" means one file serves both themes. HIG page numbers are the printed pages of the System 7 HIG (1995).

| Done | Key | What | Decision | Source | Color file | B&W file |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | `appleMenu` | Apple menu title glyph | crop | Color: System `ics8` -16386, the rainbow Apple the color menu bar draws (it is the screenshot's apple at 15,1, pixel for pixel), exported with its `ics#` mask; B&W: Chicago's apple character, which the 1-bit menu bar draws, the 16 × 16 cell at 15,1 of `bw-desktop-menubar-icons.png`, white made transparent. Both 16 × 16, the glyph where the menu bar draws it | `art/color/apple-menu.webp` | `art/bw/apple-menu.webp` |
| — | `sadMac` | Sad Mac on the crash screen | draw | ROM art, the same on every Mac: Platinum's image (`art/sad-mac.webp`), written again by the script without Platinum's ICC profile | — | — |
| [x] | `startupLogo` | Startup screen logo | export | The 7.5.5 "Mac OS" startup panel: System PICT -16503 (256 colors) and -16501 (B&W), cropped to the panel's black frame (225 × 143) | `art/color/startup-logo.webp` | `art/bw/startup-logo.webp` |
| — | `bootScreen` | A package's own full-screen boot screen | core | None: System 7 starts up on the startup screen's panel and extensions parade, and the default package registers none, so nothing draws it | — | — |
| [x] | `trashEmpty` | Trash, empty (desktop icon) | export | System, ID -3993 (`kTrashIconResource`): `icl8` with the `ICN#` mask for color, `ICN#` for B&W, 32 px only (the desktop's Trash icon is the only reader; no 16 px file) | `art/color/trash-empty.webp` | `art/bw/trash-empty.webp` |
| [x] | `trashFull` | Trash, full (desktop icon) | export | System, ID -3984 (`kFullTrashIconResource`): `icl8` with the `ICN#` mask for color, `ICN#` for B&W, 32 px only (the desktop's Trash icon is the only reader; no 16 px file) | `art/color/trash-full.webp` | `art/bw/trash-full.webp` |
| — | `aliasBadge` | Alias arrow over an alias's icon | draw | System 7 has no alias badge: aliases show only an italic name. A transparent 32×32 SVG (implementer) | — | — |
| [x] | `helpButton` | Help button glyph (round help button) | export | The Help (Balloon Help) menu's title, the balloon with a "?" (HIG p.52): System `ics8` -16490 for color, `ics#` -16490 for B&W, each the menu bar's title pixel for pixel (at 580,2 in both screenshots) | `art/color/help-button.webp` | `art/bw/help-button.webp` |
| — | `aboutLogo` | About This Computer logo | core | `classicy.logo`, as Platinum registers it | — | — |
| — | `aboutBackground` | About box background | draw | No consumer today; About This Macintosh is plain white: an 8×8 white SVG (implementer) | — | — |
| [x] | `windowStripes` | Title-bar racing stripes (active window) | crop | A repeating tile, 16 px wide × 15 px tall, from an active document window's title bar in a 1x screenshot. Count the window's top frame line as row 0: take rows 2 to 16, so the frame lines and the color bar's 1 px highlight and shadow rows are out (the package draws those); the six stripes land on tile rows 2, 4, 6, 8, 10 and 12. Columns: 16 px from the middle of the stripe run between the close box and the title, clear of both gaps. Black stripes in B&W, gray in color, the face (#EEEEEE, white) made transparent: the ink alone, which System 7 uses as the mask of a layer of its stripe token (`_Window.scss`), so the stripes stay whole pixels at any zoom. Platinum's consumer repeats its own across each stripe band. Cropped at 80,83 from `color-finder-window-fits-active.png` and `bw-finder-window-fits-active.png` | `art/color/window-stripes.webp` | `art/bw/window-stripes.webp` |
| — | `windowStripesRed` | Red title-bar stripes (Platinum variant) | reuse | `windowStripes` (System 7 has no red variant; nothing reads it) | — | — |
| [x] | `windowUtilityTexture` | Utility window (windoid) drag-bar texture | crop | A 3 × 3 tile, not 4 × 4: System 7.5's floating window drag region is one dot in every 3 × 3 (rows 4, 7 and 10 below the frame line, docs/system7-reference-screenshots.md, MWD 6). Cropped at 108,97 from `color-floating-appleguide.png` and `bw-floating-appleguide.png`, the dot top left, the face (#EEEEEE, white) made transparent: the dot alone, which System 7 masks its dot token with | `art/color/window-utility-texture.webp` | `art/bw/window-utility-texture.webp` |
| [x] | `windowGrip` | Size box glyph (window grow box) | crop | The whole size box cell, glyph and face, from an active window with both scroll bars in a 1x screenshot: every pixel inside its four 1 px lines (the vertical scroll bar's left line, the horizontal scroll bar's top line, the window frame's right and bottom lines); all four lines out. The consumer expects the cell: Platinum's `resizer.svg` fills the whole resizer box as its background. Cropped at 413,283 (14 × 14) from `color-finder-window-fits-active.png` and `bw-finder-window-fits-active.png` | `art/color/window-grip.webp` | `art/bw/window-grip.webp` |
| — | `windowDither` | Control-box dither (Platinum) | draw | System 7 control boxes have no dither: a transparent 2×2 SVG (implementer) | — | — |
| — | `windowControlBoxPressed` | Pressed control box's face (Platinum) | reuse | `windowDither` (System 7 draws its boxes' pressed look itself; nothing reads it) | — | — |
| — | `windowUtilityControlBox` | Floating window's control box face (Platinum) | reuse | `windowDither` (System 7 draws its windoid's box itself; nothing reads it) | — | — |
| — | `windowUtilityControlBoxPressed` | Pressed floating window's control box face (Platinum) | reuse | `windowDither` (nothing reads it under System 7) | — | — |
| [x] | `zoomGlyph` | Zoom box glyph | crop | The glyph only, at its place in the box: crop the 11×11 zoom box from an active window's title bar in a 1x screenshot with its outer 1 px frame line in, then make the frame ring and the face (and, in color, the bevel pixels) transparent, keeping only the inner square's right and bottom edge lines. Platinum's consumer lays the glyph over the whole box (`.classicyWindowZoomBox::after`, `zoom.svg`) and the package draws the box frame and face. Cropped at 408,85 from `color-finder-window-fits-active.png` (the inner square's lines at x 6, y 2–6 and y 6, x 2–6) and `bw-finder-window-fits-active.png` (x 6, y 1–6 and y 6, x 1–6) | `art/color/zoom-glyph.webp` | `art/bw/zoom-glyph.webp` |
| — | `collapseGlyph` | Collapse box glyph | draw | System 7 has no collapse box (the package hides it): a transparent 11×11 SVG (implementer) | — | — |
| [x] | `submenuArrow` | Hierarchical menu triangle | crop | The solid black right-pointing triangle: crop it from an item with a submenu (Apple menu ▸ Recent Applications, Apple Menu Options) in a 1x screenshot, tight to the triangle. Cropped at 189,73 (6 × 11) from `color-menu-hierarchical-controlpanels.png`, white made transparent | `art/color/submenu-arrow.webp` | same as color |
| [x] | `popupArrows` | Pop-up menu indicator | crop | The single solid black down triangle (HIG p.87): crop it tight from a pop-up menu (the Monitors or Sound control panel) in a 1x screenshot. Cropped at 369,125 (11 × 6) from `color-dialog-standardfile-open.png`, white made transparent | `art/color/popup-arrows.webp` | same as color |
| [x] | `sliderThumb` | Slider thumb | crop | No Toolbox slider (HIG p.214); crop the thumb of the Sound control panel's volume slider in a 1x screenshot. Cropped at 163,112 (23 × 11) from `color-controlpanel-sound-slider.png`, the white outside its outline made transparent | `art/color/slider-thumb.webp` | same as color |
| — | `sliderThumbRect` | Rectangular slider thumb | reuse | `sliderThumb` (System 7 has one slider look) | — | — |
| — | `sliderStrikes` | Grip strikes on a slider thumb | draw | System 7 thumbs have no strikes: a transparent 2×2 SVG (implementer) | — | — |
| — | `tabOutline` | Tab control outline | draw | System 7 has no tab control: a flat 1 px black outline of the base sheet's trapezoid, as an SVG (implementer) | — | — |
| — | `halftone` | Open-icon fill pattern (a mask) | draw | Fig 8-1's 1-in-4 dot dither as an 8×8 `currentColor` SVG, as Platinum's `halftone.svg` (implementer) | — | — |
| — | `halftoneLarge` | Pre-boot screen dither | core | `ui.halftoneLarge`, as Platinum registers it | — | — |
| — | `quickTimeThumbSlider` | QuickTime controller seek thumb | core | `system.quicktime.thumbSlider` (QuickTime draws its own controller) | — | — |
| — | `quickTimeVolumeSlider` | QuickTime controller volume thumb | core | `system.quicktime.volumeSlider` (QuickTime draws its own controller) | — | — |
| — | `controlStripTab` | Control Strip tab | draw | Pixel-art rows transcribed from the 7.5.5 Control Strip control panel (Control Strip 1.3.1, the strip Mac OS 8 kept) by its own picture of the strip's right end, `PICT` -4044 (color) and -4043 (1-bit), columns 44-60: its outline and dots as drawn, the colors in System 7 Color's nearest tokens (see "Desktop pattern and Control Strip" under Reproducing the files); the 1-bit rows are the `bw` variant. No reference crop was made | — | — |
| — | `controlStripTabRight` | Control Strip tab, docked right | draw | Pixel-art rows read from the 7.5.5 strip docked right, `*-755-controlstrip-right.png` (the capture script's `controlstripright` scene), columns 487-503: its own art, not the left tab mirrored (the grip a column apart), each color the token `controlStripTab` gives it; the 1-bit rows are the `bw` variant | — | — |
| — | `newFolderGlyph` | Standard File's New button folder | draw | Pixel-art rows read from 7.5's Save box, `*-dialog-standardfile-save.png`, columns 452-467, rows 159-171: the 1-bit folder outline the New button draws after its word, black at both depths | — | — |
| — | `openFolderIcon` | Standard File's open folder (the pop-up's folder shown) | crop | Cropped from 7.5's Save box, `*-dialog-standardfile-save.png` at 209,77 (16 x 16, the icon's rect: four columns inside the pop-up's frame, two rows under its top), its black outline kept and every other pixel clear: black at both depths | `art/color/open-folder-icon.webp` | same as color |
| — | `fileDialogFolderIcon` | Standard File's list folder (a folder row's small icon) | draw | The 16 px folder icon (`icons/{color,bw}/16/system-folders-directory.webp`) moved up two rows, its bottom two rows clear: Standard File draws its folder two rows higher in an 18-pixel row than the Finder (`*-755-dialog-standardfile-layout.png`, Apple Extras and System Folder: ink two rows under the row's top, the 16 x 16 shape AE 0 once aligned) | `art/color/file-dialog-folder-icon.webp` | `art/bw/file-dialog-folder-icon.webp` |
| — | `navShortcuts` | Navigation Services' Shortcuts button art | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navFavorites` | Navigation Services' Favorites button art | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navRecent` | Navigation Services' Recent button art | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navRecentDimmed` | Navigation Services' Recent button art, dimmed (Recent empty) | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navNetwork` | Navigation Services' Shortcuts menu Network icon | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navConnectServer` | Navigation Services' Shortcuts menu Connect to Server… icon | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navNewFolder` | Navigation Services' New button folder | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `navGrip` | Navigation Services' size box grip | draw | System 7.5 has no Navigation Services (Mac OS 8.5's file dialogs; its own is Standard File, `fileDialog.kind` unset): a transparent 16×16 SVG, `art/navigation-services.svg`, shared by the eight keys (implementer) | — | — |
| — | `controlStripCollapse` | Control Strip collapse box | draw | Pixel-art rows transcribed from the panel's `ics8` -4045 (color) and `ics#` -4045 (1-bit, the `bw` variant), as `controlStripTab`'s | — | — |
| — | `controlStripScrollLeft` | Control Strip scroll arrow, left | draw | Pixel-art rows transcribed from the panel's `ics8` -4047, its left 8 columns (color), and `ics#` -4047 (1-bit), as `controlStripTab`'s | — | — |
| — | `controlStripScrollLeftDisabled` | Control Strip scroll arrow, left, dimmed | draw | Pixel-art rows transcribed from the panel's `ics8` -4047, its right 8 columns (color); in 1-bit the arrow itself, `ics#` -4047, as the panel's 1-bit picture draws a dimmed arrow | — | — |
| — | `controlStripScrollRight` | Control Strip scroll arrow, right | draw | Pixel-art rows transcribed from the panel's `ics8` -4046, its left 8 columns (color), and `ics#` -4046 (1-bit), as `controlStripTab`'s | — | — |
| — | `controlStripScrollRightDisabled` | Control Strip scroll arrow, right, dimmed | draw | Pixel-art rows transcribed from the panel's `ics8` -4046, its right 8 columns (color); in 1-bit the arrow itself, `ics#` -4046, as `controlStripScrollLeftDisabled`'s | — | — |
| — | `controlStripModuleArrow` | Control Strip module pop-up arrow | draw | Pixel-art rows, copied from Platinum's: the panel's picture of the strip (`PICT` -4044) draws the same black 4 × 8 triangle, so one set serves both themes | — | — |
| — | `popUpSliderTrack` | Pop-up slider track (Control Strip sound) | draw | Pixel-art rows transcribed from the panel's picture of the pop-up slider, `PICT` -4046 (color) and -4048 (1-bit, the `bw` variant, its channel the 50% checker), the 10 × 68 track at 4,3, its face made clear (the pop-up's own face draws it) | — | — |
| — | `popUpSliderThumb` | Pop-up slider thumb | draw | Pixel-art rows transcribed from the panel's `PICT` -4045 (color) and -4047 (1-bit, the `bw` variant), the 15 × 10 thumb at 1,0 | — | — |
| — | `menuCheck` | Menu check mark | draw | Chicago's ✓, from the Label menu (`color-menu-pulldown-label.png`, 9 × 8 at 156,24), as a 1-bit SVG (implementer) | — | — |
| — | `menuDash` | Menu dash (mixed state) | draw | Chicago's – : a 1-bit SVG of the Chicago 12 glyph (implementer) | — | — |
| — | `triangle` | Alias of `submenuArrow` | reuse | `submenuArrow` | — | — |
| — | `downArrow` | Alias of `popupArrows` | reuse | `popupArrows` | — | — |
| — | `ditherChecker` | The dither vocabulary's 50% checker tile (a mask: dimmed text and controls, dotted rules; HIG p.60, p.62) | draw | A 2×2 `currentColor` SVG with two opaque diagonal cells, as Platinum's `halftone.svg` (implementer). The `bw` theme sets `dither.tileSize` to 2 and the color theme leaves it 0, so one file serves both | — | — |
| — | `helpMenuTitle` | Help menu title (the menu bar draws it in place of the word Help) | reuse | `helpButton` (its file is this glyph, the balloon with a "?" from the menu bar, HIG p.52, fig 4-2) | — | — |
| — | `startMenuBanner` | The Windows shell's Start menu banner | core | None: System 7 has no taskbar or Start menu, and the default package registers none, so nothing draws it | — | — |
| — | `taskbarPreview` | Taskbar Properties' Taskbar Options preview (the Windows shell's) | core | None: System 7 has no taskbar, and the default package registers none, so nothing draws it | — | — |
| — | `taskbarPreviewShadow` | The same preview's ButtonShadow mask | core | None, as `taskbarPreview` | — | — |
| — | `findAnimation` | Find: All Files' search animation (the Windows shell's `find.window` "filesOrFolders") | core | None: System 7 offers Find File, and the default package registers none, so nothing draws it | — | — |
| — | `helpButtonPressed` | A held Help button's icon (Platinum's, Mac OS 8.5's darkened question mark) | core | None: only Platinum's stylesheet reads it (`--classicy-art-help-button-pressed`), so System 7 draws nothing from it; its Help button keeps its own glyph pressed | — | — |
| — | `sharedBadge` | A shared item's badge | core | None: nothing draws this badge yet, and the default package registers none | — | — |
| — | `mountedBadge` | A mounted item's badge | core | None: nothing draws this badge yet, and the default package registers none | — | — |
| — | `lockedBadge` | A locked item's badge | core | None: nothing draws this badge yet, and the default package registers none | — | — |
| — | `scriptBadge` | The badge of an item with a script attached | core | None: nothing draws this badge yet, and the default package registers none | — | — |

## Cursors

Every `ClassicyCursorRole`. One set serves both themes (the pointer stays black, HIG p.260). System 7.5's System file holds `CURS` 1 (I-beam), 2 (crosshair), 3 (plus) and 4 (watch); the arrow is QuickDraw's, in ROM. Classicy has no plus role, so `CURS` 3 is not exported. Export rows: 16×16 PNG plus the hotspot.

| Done | Role | What | Decision | Source | File | Hotspot (x, y) |
| --- | --- | --- | --- | --- | --- | --- |
| — | `arrow` | Standard pointer | draw | QuickDraw's `arrow` (ROM; no `CURS`). The bitmap is unchanged in Mac OS 8: copy Platinum's `cursor-arrow.svg` pixels (implementer) | `cursors/arrow.png` | (1, 1) |
| [x] | `watch` | Busy | export | System, `CURS` 4 (`watchCursor`) | `cursors/watch.png` | (8, 8) |
| — | `hand` | Grabber / pan (PDF viewer) | core | `ui.cursors.hand` (the classic pointing hand), as Platinum registers it | — | (8, 8) as the stylesheets use it |
| [x] | `ibeam` | Text insertion | export | System, `CURS` 1 (`iBeamCursor`) | `cursors/ibeam.png` | (7, 4) |
| [x] | `crosshair` | Crosshair | export | System, `CURS` 2 (`crossCursor`) | `cursors/crosshair.png` | (5, 5) |
| — | `resizeLr` | Resize left-right (split view, column) | draw | System 7 has none: copy Platinum's `cursor-resize-lr.png` (a 1-bit cursor in the same style; implementer) | `cursors/resize-lr.png` | (8, 8) |
| — | `resizeUd` | Resize up-down | draw | System 7 has none: copy Platinum's `cursor-resize-ud.png` (implementer) | `cursors/resize-ud.png` | (8, 8) |
| — | `resizeNwse` | Resize diagonal ↖↘ | draw | System 7 has none, nor does Platinum: draw a 1-bit diagonal double arrow in the same style (implementer) | `cursors/resize-nwse.png` | (8, 8) |
| — | `resizeNesw` | Resize diagonal ↗↙ | draw | System 7 has none, nor does Platinum: draw a 1-bit diagonal double arrow in the same style (implementer) | `cursors/resize-nesw.png` | (8, 8) |
| — | `resizeU` | Resize up only | draw | System 7 has none: copy Platinum's `cursor-resize-u.png` (implementer) | `cursors/resize-u.png` | (8, 8) |
| — | `resizeD` | Resize down only | draw | System 7 has none: copy Platinum's `cursor-resize-d.png` (implementer) | `cursors/resize-d.png` | (8, 8) |
| — | `resizeL` | Resize left only | draw | System 7 has none: copy Platinum's `cursor-resize-l.png` (implementer) | `cursors/resize-l.png` | (8, 8) |
| — | `resizeR` | Resize right only | draw | System 7 has none: copy Platinum's `cursor-resize-r.png` (implementer) | `cursors/resize-r.png` | (8, 8) |
| — | `help` | Contextual Help pointer (Windows' What's This?) | none | System 7 has no What's This? mode (its help is Balloon Help, with no pointer of its own), so the role stays unregistered and never shows | — | — |
| — | `notAllowed` | Windows' Unavailable pointer (a drag over a place that refuses it) | none | System 7 has no such pointer (a refused drop showed the arrow); only the Windows 98 package's stylesheet reads the role, so it stays unregistered and never shows | — | — |
| — | `appStarting` | Windows' Working in Background pointer (the arrow with a small hourglass) | none | System 7 has no such pointer (the watch alone); only the Windows 98 package's stylesheet reads the role, so it stays unregistered and never shows | — | — |

## Sounds

The System 7.5 alert sounds from the System file's `snd ` resources, as the package's sound pack (pack id `system7`, `src/assets/sounds/system7.ts`). The System file holds exactly these six named `snd ` resources (its other two, -16504 and -32512, are unnamed and not alerts); the pack's `alerts` list them by these names, Simple Beep the `defaultAlert`.

| Done | Sprite id | Sound | Source | File | Notes |
| --- | --- | --- | --- | --- | --- |
| [x] | `ClassicyAlertSimpleBeep` | Simple Beep | System, `snd ` 1 "Simple Beep" (square-wave synthesizer commands, rendered as the 7.5.5 Sound Manager plays them: 8-bit, 22,050 Hz) | `sounds/system7/sprites/ClassicyAlertSimpleBeep.wav` | The pack's default alert |
| [x] | `ClassicyAlertDroplet` | Droplet | System, `snd ` 6 "Droplet" (sampled, 8-bit, 11,127 Hz) | `sounds/system7/sprites/ClassicyAlertDroplet.wav` | |
| [x] | `ClassicyAlertIndigo` | Indigo | System, `snd ` 7 "Indigo" (sampled, 8-bit, 22,254 Hz) | `sounds/system7/sprites/ClassicyAlertIndigo.wav` | |
| [x] | `ClassicyAlertQuack` | Quack | System, `snd ` 5 "Quack" (sampled, 8-bit, 11,127 Hz) | `sounds/system7/sprites/ClassicyAlertQuack.wav` | |
| [x] | `ClassicyAlertSosumi` | Sosumi | System, `snd ` 9 "Sosumi" (sampled, 8-bit, 11,127 Hz) | `sounds/system7/sprites/ClassicyAlertSosumi.wav` | |
| [x] | `ClassicyAlertWildEep` | Wild Eep | System, `snd ` 8 "Wild Eep" (sampled, 8-bit, 11,127 Hz) | `sounds/system7/sprites/ClassicyAlertWildEep.wav` | |
| [x] | `ClassicyBeep` | Simple Beep | A byte-identical copy of `ClassicyAlertSimpleBeep.wav` | `sounds/system7/sprites/ClassicyBeep.wav` | The beep HyperCard's `beep` plays |

Not exported, so a System 7-only host has no sprite for them and stays silent where they play (a host that also loads Platinum plays Platinum's):

- Platinum's other alerts: `ClassicyAlertBonk`, `ClassicyAlertGrowl`, `ClassicyAlertTabitha` (a stored choice of one of them plays the pack's default alert, Simple Beep, plan 0018-dbd §1.3).
- `ClassicyBoot`: the startup chime is in ROM, not the System file.
- `ClassicyEmailMailError`, `ClassicyEmailMailSent`, `ClassicyEmailNewMail`, `ClassicyEmailNoMail`, `ClassicyThump`, `ClassicyClick`: no System 7.5 counterpart.
- The interface feedback sounds (`ClassicyButtonClick*`, `ClassicyMenu*`, `ClassicyWindow*`, `ClassicyTab*`, `ClassicyInputRadio*`): System 7 had none (design 0017-6me).

## Window colors

The color theme's window, frame-control and scroll-bar colors come from System 7.5's Standard color tables; they replace the colors measured from the HIG PDF where they differ (design 0017-6me, open question "Exact window colors").

Read from the System file's `wctb` 0 and `cctb` 0 (they hold the tinge entries: the Standard scheme) by the export script, as the high byte of each 16-bit channel. The Measured column is provisional, from the HIG PDF figures (color-managed: every lavender there reads lighter and grayer than on screen). Theme token is the color theme's slot (`system7.json`, preset `system7-color`) that holds the part's color as System 7.5 draws it.

The tables do not hold every color on screen: their black and white entries (title bar, hilite, arrows, thumb) are the ends of ramps the window and control definitions draw between them in the 8-bit color table's grays (#EEEEEE, #DDDDDD, #BBBBBB, #AAAAAA, #888888, #777777, #555555, all multiples of #111111), and the two tinges, #CCCCFF and #333366, are the ends of a lavender ramp they draw in thirds (#CCCCFF, #9999CC, #666699, #333366: every tinge the 256-color captures show). Those computed colors are read from the captures; a row names the slot that holds them.

| Done | Table | Part | Name | Colors | Measured (provisional) | System 7.5 value | Theme token |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [x] | `wctb` | 0 | `wContentColor` | Window content | `#FFFFFF` | `#FFFFFF` | `window.document` |
| [x] | `wctb` | 1 | `wFrameColor` | Window frame | `#000000` | `#000000` | `window.border` |
| [x] | `wctb` | 2 | `wTextColor` | Title text | `#000000` | `#000000` | `window.title` |
| [x] | `wctb` | 3 | `wHiliteColor` | Title-bar highlight (stripes, 1-bit era) | — | `#000000` | — (the 1-bit stripes; in color they are computed, `system-06` #777777) |
| [x] | `wctb` | 4 | `wTitleBarColor` | Title-bar background | `#F5F5F5` | `#FFFFFF` | — (computed: the title bar is #EEEEEE, `theme-01`) |
| [x] | `wctb` | 5 | `wHiliteColorLight` | Racing stripes, light | — | `#FFFFFF` | — |
| [x] | `wctb` | 6 | `wHiliteColorDark` | Racing stripes, dark | `#A8A8A8` | `#000000` | — (computed: the stripes, `system-06` #777777) |
| [x] | `wctb` | 7 | `wTitleBarLight` | Title-bar top-left highlight | `#D6D8EA` | `#FFFFFF` | — (the title bar's highlight is the light tinge, `theme-02`) |
| [x] | `wctb` | 8 | `wTitleBarDark` | Title-bar bottom edge | `#B2B5D4` | `#000000` | — (the title bar's bottom edge is the tinge's 2/3 step #9999CC, `window.borderInset`, `theme-03`) |
| [x] | `wctb` | 9 | `wDialogLight` | Dialog frame band, light | `#D6D8EA` | `#CCCCFF` | `theme-02` (the dialog frame's light band; its gray band #BBBBBB is `system-02`) |
| [x] | `wctb` | 10 | `wDialogDark` | Dialog frame band, dark | `#898BB2` | `#000000` | — (the dialog frame's dark band is the tinge's 1/3 step #666699, `theme-04`) |
| [x] | `wctb` | 11 | `wTingeLight` | Frame tinge, light (box and frame highlight) | `#D6D8EA` | `#CCCCFF` | `theme-02`, `window.borderOutset` |
| [x] | `wctb` | 12 | `wTingeDark` | Frame tinge, dark (box outline, scroll-arrow outline) | `#46528B` | `#333366` | `theme-07` |
| [x] | `cctb` | 0 | `cFrameColor` | Scroll-bar frame | `#000000` | `#000000` | `window.border` |
| [x] | `cctb` | 1 | `cBodyColor` | Scroll track and arrow-box face | `#ECECEC` | `#FFFFFF` | — (computed: the track and arrow boxes are #DDDDDD, `system-01`) |
| [x] | `cctb` | 2 | `cTextColor` | Control text | `#000000` | `#000000` | `black` |
| [x] | `cctb` | 3 | `cThumbColor` | Scroll box face | `#CDCDCD` | `#FFFFFF` | — (computed: the scroll box face is #AAAAAA, `system-04`) |
| [x] | `cctb` | 4 | `cFillPatColor` | Fill pattern color | — | `#555555` | — |
| [x] | `cctb` | 5 | `cArrowsColorLight` | Scroll arrow fill, light | `#D6D8EA` | `#FFFFFF` | — (the arrows' fill is the tinge's 2/3 step #9999CC, `theme-03`) |
| [x] | `cctb` | 6 | `cArrowsColorDark` | Scroll arrow outline, dark | `#46528B` | `#000000` | — (the arrows' outline is the dark tinge, `theme-07`) |
| [x] | `cctb` | 7 | `cThumbLight` | Scroll box highlight | `#D6D8EA` | `#FFFFFF` | — (the scroll box highlight is the light tinge, `theme-02`) |
| [x] | `cctb` | 8 | `cThumbDark` | Scroll box shadow | `#46528B` | `#000000` | — (the scroll box shadow is the dark tinge, `theme-07`) |
| [x] | `cctb` | 9 | `cHiliteLight` | Pressed part, light | — | `#FFFFFF` | — |
| [x] | `cctb` | 10 | `cHiliteDark` | Pressed part, dark | — | `#000000` | — |
| [x] | `cctb` | 11 | `cTitleBarLight` | Title-bar light (shared with the window) | — | `#FFFFFF` | — |
| [x] | `cctb` | 12 | `cTitleBarDark` | Title-bar dark | — | `#000000` | — |
| [x] | `cctb` | 13 | `cTingeLight` | Control tinge, light | `#D6D8EA` | `#CCCCFF` | `theme-02` |
| [x] | `cctb` | 14 | `cTingeDark` | Control tinge, dark | `#46528B` | `#333366` | `theme-07` |

Part codes are Apple's (`Windows.h`, `Controls.h`; `cctb` part 4, which the table holds, is `cFillPatColor`). The colors the window and control definitions compute, not read from a table, are sampled from the 1x 256-color reference captures (`color-*.png`), raw pixel values.

| Done | Element | Where to sample | Measured (provisional) | Sampled value |
| --- | --- | --- | --- | --- |
| [x] | Racing stripes | An active window's title bar | `#A8A8A8` | `#777777` (`system-06`) |
| [x] | Inactive window frame | A window behind another | `#828282` | `#555555` (`system-07`) |
| [x] | Inactive title text | The same window's title | `#B4B4B4` | `#888888` (`system-05`) |
| [x] | Scroll track dither dots | An active scroll bar's gray area | `#A8A8A8` on `#ECECEC` | `#777777` on `#DDDDDD` (`system-01`) |
| [x] | Close and zoom box face | An active window's close box | `#CDCDCD` | `#AAAAAA` (`system-04`) |
| [x] | Desktop | The default color desktop | `#CACACA` | a 1 px checkerboard of `#666666` and `#AAAAAA`, System `ppat` 16 at 256 colors (the desktop pattern, not a table color): the color theme's desktop picture `desktop-gray.png` (see "Desktop pattern and Control Strip" under Reproducing the files), over its flat desktop color `#AAAAAA`, the pattern's light cell; the 1-bit theme's is `desktop-gray-bw.png` over white |

## Reference crops

For art the implementer draws from System 7.5's look rather than exports. Same crop rules as above.

| Done | File | What to crop |
| --- | --- | --- |
| [ ] | `resources/reference/control-strip.png` | The Control Strip, expanded with at least three modules showing and both scroll arrows (one dimmed if possible), then collapsed to its tab, in one image, from a System 7.5 setup with Control Strip installed (PowerBook install), at 256 colors. Not made: §3.7 drew the strip from the Control Strip panel's own pictures of it (`PICT` -4043 to -4048, see "Desktop pattern and Control Strip" under Reproducing the files) instead |

The package's own `icon` (shown in the Appearance Manager's Themes tab) uses the `system.folders.suitcaseSystem` color 32 px file; nothing extra to export.
