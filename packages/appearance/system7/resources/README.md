# About this directory

Reference material for the System 7 Appearance Package, kept in the
repository and never published (it is not in the package's `files`).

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

## The 7.5 set

The 7.5 captures (every file in the index without `755` in its name) were
made by hand on Infinite Mac's "System 7.5" disk, before the capture script
existed, and are not in the repository. The index keeps their description;
`bin/export-assets.mjs` crops some of the package's art from them, so that
export cannot be rerun until they are captured again.
