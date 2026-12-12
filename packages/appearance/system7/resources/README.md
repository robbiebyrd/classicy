# About this directory

Reference material for the System 7 Appearance Package, kept in the
repository and never published (it is not in the package's `files`).

## `screenshots/7.5/`

System 7.5 (1994) as Infinite Mac runs it (its "System 7.5" disk on a
Quadra 650, 640 x 480), the package's reference release, captured as the
7.5.5 set below is:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5 --disk "System 7.5"
```

The 181 files the index lists without `755` in their names (`depth-*` at
the depths after Black & White); in every `bw-` and `depth-` file a 48 x 24
corner of the Monitors control panel shows at 592,456, because the 7.5
emulator crashes if Monitors is closed ("How to reproduce" in the index).

## `screenshots/7.5.5/`

System 7.5.5 as Infinite Mac runs it (its "System 7.5.5" disk on a Quadra
650, 640 x 480), captured from the emulator's own framebuffer, with no
browser scaling, smoothing or color management, by
`bin/capture-references.mjs`:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5.5
node packages/appearance/system7/bin/capture-references.mjs beep packages/appearance/system7/resources/screenshots/7.5.5
```

Each file is indexed, with what it shows, its depth, the region of each
element and the question it settled, in
[docs/system7-reference-screenshots.md](../../../../docs/system7-reference-screenshots.md)
("System 7.5.5"). `color-` files are at 256 colors (the Color control
panel's Standard window color, Black & White highlight), `bw-` files at
Black & White, `755-depth-*` at the other depths;
`755-simple-beep-recording.wav` is Simple Beep as the Sound Manager plays
it. [EVIDENCE.md](../EVIDENCE.md) cites them by name.

The run is deterministic up to the clock in the menu bar and the pointer's
place, so a rerun replaces the files with equivalent ones.

`bin/export-assets.mjs` crops some of the package's art from the 7.5 set
(its third argument is that folder); every crop of the committed set matches
the committed art pixel for pixel.
