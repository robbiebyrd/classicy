# Release notes: 4.8

4.8.0 is a minor release. It adds a command that turns a Kaleidoscope scheme
into an Appearance Package, 55 more kinds of system icon, four more system art
keys, and a layout key for how a window resizes. A host that changes nothing
looks and behaves as it did: see
[What changes without asking](#what-changes-without-asking).

## Converting a Kaleidoscope scheme

Kaleidoscope was a program that changed how Mac OS looked, and people drew
many looks for it, called schemes. A sixth package,
`@classicy/kaleidoscope-converter`, turns one scheme file into one Appearance
Package. Run it in your host's folder:

```sh
npx @classicy/kaleidoscope-converter 1138.rsrc
npm install ./classicy-appearance-1138
```

Then import the package once, at your app's entry:

```ts
import "classicy-appearance-1138";
```

**What you get.** A private npm package that draws the scheme's window
frames, controls, menus, icons and desktop pattern. Platinum draws the rest,
so the host needs `@classicy/appearance-platinum` too. A report says which
parts match the scheme exactly, which differ and by how much, and which were
not converted. With `--strict` the command fails when a part is only
approximate.

**What it reads.** A raw resource fork, or a StuffIt, BinHex, MacBinary or
Compact Pro file that holds one. It runs on Node.js `^20.19.0 || >=22.12.0`.

**What to know.** The art belongs to the scheme's author, which is why the
package is marked private. Convert the scheme again when you move to a new
minor version of Classicy. The
[converter's README](../packages/kaleidoscope-converter/README.md) has every
option, how to read the report, and the limits.

## More kinds of system icon

**The new icons.** The icon tree's `system` has 55 new keys, for kinds of
folder, file, disk and network place that Mac OS 8.5 had an icon for and
Classicy did not. An app, a file entry or a package can name them:

| Group | New keys | Among them |
|---|---|---|
| `system.folders` | 27 | `dropBox`, `shared`, `sounds`, `printMonitor`, `extensionsDisabled`, `suitcaseFont` |
| `system.files` | 12 | `controlPanel`, `sharedLibrary`, `fontTrueType`, `keyboardLayout`, `clippingText` |
| `system.drives` | 4 | `removable`, `diskImage`, `pcCard`, `floppyAppleII` |
| `system.network` | 12 | `ftpServer`, `afpServer`, `appleTalkZone`, `locationHttp`, `locationMail` |

**What each package draws.** Platinum draws Mac OS 8.5's own pictures. System 7
and Windows 98 reuse their generic icon for the kind, a plain folder for a
special folder, say, and keep Mac OS 8.5's picture for the two AppleTalk icons.
A package that registers none of the new keys draws the default package's
pictures, which are Mac OS 8.5's too.

**Where they show.** Nothing on Classicy's own desktop uses the new keys yet.
Storybook's page "Appearance/Icons" shows every icon key with the picture each
package draws. See
[AGENT-REFERENCE §5](reference/05-asset-registries.md#registering).

**Four badges.** A package can also register system art for the badge of an
item that is shared, mounted, locked or has a script (`sharedBadge`,
`mountedBadge`, `lockedBadge` and `scriptBadge`). No shipped package registers
them, and nothing draws them yet.

## A resize that follows the pointer

A package can now say how a window follows its grow box, with the optional
layout key `window.resizeOffset`:

- `"inset"` is how it has always worked, and what a package that does not set
  the key keeps. The window's size is the pointer's distance from the opposite
  corner plus one fixed amount, which suits a thin frame.
- `"grab"` keeps the corner where it was under the pointer when the grow box
  was pressed. A window with a thick or uneven frame then does not jump at the
  first move.

Platinum, System 7 and Windows 98 do not set it, so their windows resize as
they did. Every converted Kaleidoscope scheme sets `"grab"`. See
[AGENT-REFERENCE §8, "Layout declarations"](reference/08-03-layout-declarations.md#layout-declarations).

## What changes without asking

An existing host has nothing to do for any of this:

- **The look and the behavior stay the same** under Platinum, System 7,
  Windows 98 and a package of your own.
- **The framework is a little larger.** The 55 pictures are inside
  `@classicy/classicy`, so every host carries them: about 75 KB more in its
  ES bundle, or 46 KB compressed with gzip.
- **The converter is not part of a page.** You run it yourself, and no other
  package depends on it.
