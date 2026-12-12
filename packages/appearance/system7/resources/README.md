# About this directory

Reference material for the System 7 Appearance Package, kept in the
repository and never published (it is not in the package's `files`).

## `screenshots/7.5/`

System 7.5 (1994) as Infinite Mac runs it (its "System 7.5" disk on a
Quadra 650, 640 x 480), the package's reference release, captured with:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5 --disk "System 7.5"
```

The 181 files in it (`depth-*` at
the depths after Black & White); in every `bw-` and `depth-` file a 48 x 24
corner of the Monitors control panel shows at 592,456, because the 7.5
emulator crashes if Monitors is closed ("How to reproduce" in the index).

## `screenshots/7.5.5/` (removed)

The System 7.5.5 set (its "System 7.5.5" disk on a Quadra 650; 98 files, the
PNGs and `755-simple-beep-recording.wav`) was removed from the tree. It is kept
in the git tag `archive/system7-7.5.5-screenshots`; restore it with:

```sh
git checkout archive/system7-7.5.5-screenshots -- packages/appearance/system7/resources/screenshots/7.5.5
```

To capture it again, run the same tool into that directory:

```sh
node packages/appearance/system7/bin/capture-references.mjs run packages/appearance/system7/resources/screenshots/7.5.5
node packages/appearance/system7/bin/capture-references.mjs beep packages/appearance/system7/resources/screenshots/7.5.5
```

[EVIDENCE.md](../EVIDENCE.md) and the code comments cite its files by name;
those files are in the tag.

`bin/export-assets.mjs` crops some of the package's art from the 7.5 set
(its third argument is that folder); every crop of the committed set matches
the committed art pixel for pixel.
