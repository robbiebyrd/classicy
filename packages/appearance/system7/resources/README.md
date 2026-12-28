# About this directory

Reference material for the System 7 Appearance Package: captures of System
7.5 that the package is measured against. It is kept in the repository and
never published, because it is not in the package's `files`.

[The capture index](../../../../docs/system7-reference-screenshots.md) says
what each capture shows, and [`EVIDENCE.md`](../EVIDENCE.md) lists the
values measured from them.

## `screenshots/7.5/`

System 7.5 (1994) as Infinite Mac runs it, from its "System 7.5" disk on a
Quadra 650 at 640 x 480. This is the package's reference release. The
captures are made with:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5 --disk "System 7.5"
```

The folder holds 181 files: `color-*` at 256 colors, `bw-*` at Black &
White, and `depth-*` at the depths after Black & White.

In every `bw-` and `depth-` file a 48 x 24 corner of the Monitors control
panel shows at 592,456. The 7.5 emulator crashes if Monitors is closed, so
the script leaves it open, as
[How to reproduce](../../../../docs/system7-reference-screenshots.md#how-to-reproduce)
in the index explains.

## `screenshots/7.5.5/` (removed)

The System 7.5.5 set was removed from the tree. It came from Infinite Mac's
"System 7.5.5" disk on a Quadra 650, and held 98 files: the PNGs and
`755-simple-beep-recording.wav`. It is kept in the git tag
`archive/system7-7.5.5-screenshots`. Restore it with:

```sh
git checkout archive/system7-7.5.5-screenshots -- packages/appearance/system7/resources/screenshots/7.5.5
```

To capture it again, run the same tool into that directory:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5.5
node packages/appearance/system7/bin/capture-references.mjs beep packages/appearance/system7/resources/screenshots/7.5.5
```

[`EVIDENCE.md`](../EVIDENCE.md) and the code comments cite the set's files
by name. Those files are in the tag.

`bin/export-assets.mjs` crops some of the package's art from the 7.5 set,
which is the folder its third argument names. Every crop of the committed
set matches the committed art pixel for pixel.
