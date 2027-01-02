# @classicy/kaleidoscope-converter

This command turns a Kaleidoscope scheme into an Appearance Package for
[Classicy](https://github.com/robbiebyrd/classicy), a React framework that
draws classic desktops in the browser. The package draws your app's desktop
with the scheme's window frames, controls, menus, icons and desktop pattern.

Three words used on this page:

- A **scheme** is a file for Kaleidoscope, a program that changed how Mac OS
  looked in the late 1990s. It holds the pictures of every window and control.
- An **Appearance Package** is a look for Classicy: an npm package that an
  app imports once.
- The **host** is your app, the one that shows the Classicy desktop.

## Convert a scheme

Run the command in your host's folder, and give it the scheme file:

```sh
npx @classicy/kaleidoscope-converter 1138.rsrc
```

It writes a folder, `classicy-appearance-1138`, and prints a summary of what
it converted, then the line that imports the package.

The file can be a raw resource fork (often named `.rsrc`), or a StuffIt
(`.sit`), BinHex, MacBinary or Compact Pro file that holds one. When an
archive holds several schemes, the command lists them and converts none until
you choose one with `--entry`. The largest file it reads is 32 MiB, and that is
also the most an archive may unpack to.

**If the command says an archive cannot be read,** the archive is damaged, or
StuffIt compressed it in a way the converter does not know. Unpack it with
another program, and give the command the scheme's own resource fork, or the
scheme in a MacBinary or BinHex file.

Use the converter at the version of Classicy your host has. For Classicy
4.8.0, that is `npx @classicy/kaleidoscope-converter@4.8.0`.

## Use the package

The folder is a small npm package. Your host also needs `@classicy/classicy`
and `@classicy/appearance-platinum`, Classicy's Mac OS 8 look, which draws
every part the scheme does not. Install the folder:

```sh
npm install ./classicy-appearance-1138
```

Then import it once, at your app's entry, before you render:

```js
import "classicy-appearance-1138";
```

That line registers the look, under the id `kaleidoscope-1138`, and loads
Platinum too. A first visit draws Platinum whenever it is loaded, so to start
in the scheme, name its id:

```tsx
import { Classicy } from "@classicy/classicy";
import { appearancePackageId } from "classicy-appearance-1138";

<Classicy
  defaultState={{
    System: { Manager: { Appearance: { packageId: appearancePackageId } } },
  }}
/>;
```

A returning visitor keeps the look they last chose. The person at the desktop
can switch between the looks you load in the Appearance control panel.

**Keep the folder inside your host's folder.** npm installs a folder as a
link, and from outside the host a bundler may not find Platinum through that
link. If you keep the package elsewhere, install a copy of it with
`npm install --install-links <folder>`.

A Vite host excludes `@classicy/classicy` and `@classicy/appearance-platinum`
from `optimizeDeps`, as every Classicy host on Vite does
([Hosting Classicy](https://github.com/robbiebyrd/classicy/blob/main/docs/HOSTING.md#bundlers)).
The converted package needs no setting of its own.

### What is in the folder

Everything the package needs is in these files. All its pictures are inside
the JavaScript, so there is nothing else to copy or serve.

| File | What it holds |
|---|---|
| `package.json` | The package's name, and the versions of Classicy it works with |
| `index.js`, `index.d.ts` | The code that registers the look, and its types |
| `styles.js` | The stylesheet |
| `report.json` | What became of each part, as data |
| `README.md` | The same report in words, and where each icon went |
| `files.json` | The list of the other files, which [`--force`](#options) reads before it replaces the folder |
| `art/` | The pictures as PNG files, for you to look at. Nothing loads them |

`styles.js` holds a copy of Platinum's rules beside the scheme's, so it is
large: 1.7 MB for the Reference scheme this tool is tested with, or about
130 KB compressed with gzip.

### Let a scheme draw your buttons

Your app needs no new code. Its bevel buttons and push buttons take the
scheme's art as they are, as long as your own CSS leaves their faces alone.

**Choose the bevel width by the button's job.** A scheme has separate art for
each `bevelWidth` of a `ClassicyBevelButton`. The looks that ship with Classicy
draw all three alike, so a wrong choice shows only here.

| `bevelWidth` | Use it for |
|---|---|
| `"small"` | Tools in a palette or a toolbar, and tiny controls |
| `"medium"`, the default | Ordinary buttons |
| `"large"` | A button that holds a picture |

**Let the button draw its own face.** Your CSS wins over the scheme's, in every
state of the button. These get in the way:

- `background` or `background-image` hides the art.
- A `border` with a color covers the art's edge.
- `box-shadow` is drawn over the art.
- `border-radius` rounds off the art's corners.
- `color` replaces the scheme's text color, on a pressed or disabled button
  too.

Size, padding, margin, position and font are safe. The art stretches to any
size, but a button smaller than the art's corner pieces has them overlap.

```css
/* Before */
.toolButton {
  width: 24px;
  height: 24px;
  color: #000;
  background: #ccc;
  border: 1px solid #888;
}

/* After */
.toolButton {
  width: 24px;
  height: 24px;
}
```

Look also for rules that reach a button through a `data-` attribute, a role such
as `[role="radio"]`, or a plain `button` inside a wrapper. A search for the
component's own class will not find them.

## Options

The command takes one file and these options:

| Option | Meaning |
|---|---|
| `<file>` | The scheme, or an archive that holds one |
| `--out <dir>` | Where the package is written. Default: `./classicy-appearance-<slug>` |
| `--id <id>` | The package's id. Default: `kaleidoscope-<slug>` |
| `--name <name>` | The name shown for the look. Default: the scheme's name inside the archive, or the file's name without its extension |
| `--entry <name>` | Which scheme of an archive to convert, when it holds several: its name, or its number in the list the command prints |
| `--strict` | Fail if any part is approximate |
| `--force` | Replace a package that this tool wrote and nobody changed |
| `--report` | Print the report as JSON and write no package |
| `--help` | Print the options |
| `--version` | Print the version |

The `<slug>` is the look's name in lowercase letters and digits, with a hyphen
in place of anything else: "Crayon OS" becomes `crayon-os`. An id you give has
the same form, and at most 64 characters. When the slug would make the default
id too long, or one that is reserved, the id is cut to fit and ends in eight
characters of the file's SHA-256.

**A name with accents or symbols can arrive damaged.** In a StuffIt, MacBinary
or Compact Pro file the converter reads only the plain ASCII characters of a
scheme's name, and shows `�` for each other one. The command tells you, and you
give the look its right name with `--name`. In a list of schemes, choose such
a one by its number.

**`--force` replaces only what this tool wrote.** The old folder must be a
converted package, with nothing in it but the files the tool wrote, as it
wrote them. If you added a file or changed one, the command refuses, names the
file, and deletes nothing. Move your file away, or delete the folder
yourself, and run it again. A `node_modules` folder in there, or a file your
system adds, counts as an added one.

The old folder is replaced only when the new one is whole. If you stop the
command while it writes, it can leave a folder beside the package whose name
starts with a period, such as `.classicy-appearance-1138-x7Kq2a`. If the
package itself is missing, run the command again. Then delete the leftover.

The command's exit code says how it ended:

- `0`: the package was written, or the report printed.
- `1`: it refused the input or could not write the package. It says why: the
  file is not a scheme, say, or the folder already exists.
- `2`: `--strict` found an approximate part, and nothing was written.

## Read the report

A scheme can hold art that Classicy cannot draw exactly, or that it does not
draw at all. The report says what became of each part, with one of five
statuses:

| Status | What it means | With `--strict` |
|---|---|---|
| `exact` | Drawn as the scheme has it, at every size checked | Passes |
| `approximate` | Drawn from the scheme, with a difference. The report gives the reason, or how many pixels differ | Fails |
| `unchecked` | Drawn from the scheme's art, with nothing to compare it with | Passes |
| `not-converted` | The scheme has no art for the part, or it could not be converted. It keeps Platinum's look | Passes |
| `unused` | The scheme has this form of a part, and Classicy does not draw it. A line that starts with `other-elements` counts art that belongs to no part of Classicy's | Passes |

**What "exact" is measured against.** The tool compares its drawing with
[Scriptoscope](https://github.com/khawkins98/scriptoscope)'s, a program that
reads Kaleidoscope schemes and draws them. A part that is a plain picture or a
color is taken from the scheme as it is, and counts as exact.

**Colors are the scheme's own.** Scriptoscope lightens every color, to show on
today's screens what an old Macintosh's screen showed. The tool takes that
back, so a package has the colors that the scheme's file holds, as a screenshot
of Kaleidoscope has them. Each of a color's red, green and blue can be 1 off,
out of 255.

**What "unchecked" means for you.** For some parts the tool has no drawing of
Scriptoscope's to compare its own with. Scriptoscope cannot draw tabs and the
pane under them, the menu bar, menus and pop-up menus outside a browser. The
pop-up window, small scroll bars and pairs of scroll arrows are unchecked
[for a reason of their own](#five-parts-a-window-can-ask-for). All of these may
be right, but only you can tell: look at them in the running desktop.

Look twice where the report says the art "is stretched whole". Some older
schemes have push buttons or a tab pane with no note of where their pictures
are cut. Kaleidoscope had a default for these, whose values we don't know. So
the whole picture is stretched, and its thin outline can become a wide band.

**When to use `--strict`.** Expect approximate parts: a real scheme often has
[many of them](#limits). Some differ by a few pixels, and others lack a state
the artist left out. `--strict` is for a script that must stop when a scheme
does not convert exactly.

## What is not converted

Some of a scheme has no place in Classicy, and some of Classicy has no art in
a scheme.

**Not converted.** The converter does not draw these from a scheme:

- the scroll bar's ghost thumb;
- the colors of a dialog or an alert that is not in front;
- a pattern behind the menu bar, a menu, a pop-up menu's button, a tab or the
  pane under the tabs, or in the line between a list's rows: its background
  color is used;
- the pressed and the disabled art of a bevel button in its mixed state:
  Classicy draws such a button as mixed, or as disabled.

**Not in a scheme.** Cursors, fonts and sounds stay Platinum's. Platinum's
screen savers are not offered with a converted look.

**Borrowed.** Where a scheme lacks one state of a part, the nearest one takes
its place, and the part is `approximate`. A window with no rolled-up form is
not such a part: it keeps the title bar it has open, as Kaleidoscope had it,
and is checked like the rest. These are not counted as a difference:

- A slider or a progress bar with a state missing. Scriptoscope draws another
  state's art there too, and the part is compared with that drawing.
- Two forms that few schemes have. Without art for it, a bevel button in its
  mixed state uses the art for "on", and a disclosure triangle that points
  left stays Platinum's.
- The label of a button whose art names no color for it. It is white on a dark
  face and black on a light one, or a gray when the button is disabled, by the
  rule Scriptoscope has for such a bevel button.
- Forms that Kaleidoscope had no art for. The disclosure triangles that point
  up and down stay Platinum's. The corner where two scroll bars meet has the
  scheme's window color.

Contextual and pop-up menus have art of their own in a scheme. Without it they
are drawn with the art of the other menus.

**Kaleidoscope's own frame.** Some schemes have no window art and used a frame
built into Kaleidoscope. Their windows keep Platinum's frame, in the scheme's
window colors, and are `approximate`.

### Five parts a window can ask for

Classicy draws these where an app, or the person at the desktop, asks for them.
A utility window also has small scroll bars by itself, unless its app asks for
normal ones. Many schemes lack the art for some of the five. The report has a
line for each, so read it before you rely on one:

- **The pop-up window**, which rests on the desktop's bottom edge behind a
  tab, needs the scheme's pop-up window frame. Without it, the whole window is
  Platinum's. The grow boxes in its two top corners are a part of their own:
  where the scheme has no pictures for them, they are Platinum's.
- **The utility window with its title bar down the left side** needs the
  scheme's frame for that window. Without it, the window is Platinum's. Its
  grow box needs a picture that few schemes have, and is Platinum's otherwise.
- **Small scroll bars** need the scheme's small bar and small thumb, both
  across and down. Without them there are none: a utility window gets
  Platinum's bars at 7 pixels, narrower than under Platinum itself, and
  anything else that asks for small bars gets the scheme's normal ones. A
  window's small bars end where the scheme's grow box begins, or start under it
  in a pop-up window, so it covers no arrow. A grow box that is larger than the
  scheme's normal bars are thick still covers a part of their last arrows.
- **A pair of arrows at each end of a scroll bar** needs the scheme's
  double-headed arrows. Without them, each of its single arrows is drawn at
  both ends. A converted look starts with one arrow at each end; the person
  chooses the pair in the Appearance control panel's Themes tab, as "Both at
  each end".
- **The zoom box of a window that zooms one way** needs the scheme's picture of
  the alternate zoom boxes, which has one for each direction. Document windows
  and utility windows have a picture each, and many schemes have only the first.
  A window without its picture shows the scheme's plain zoom box. With
  Kaleidoscope's own frame it keeps Platinum's zoom boxes, which do show the
  direction. The example schemes do not agree on which of the two boxes comes
  first in the picture, so look at yours: each may show the line meant for the
  other direction.

Small bars and pairs of arrows also need the scheme's normal scroll bars. When
neither of those is converted, every bar is Platinum's.

**Three of them are unchecked.** Scriptoscope draws no small scroll bar and no
pair of arrows. It draws a pop-up window with a tab of one width, and never
closed. The tool can compare that window's frame, but not its tab at every
width. So the pop-up window is `unchecked` when its frame matches and its tab
could be read, and `approximate` otherwise.

## Icons

Every icon in the scheme is registered with Classicy, in one of two places:

- **An icon Classicy knows** (a folder, a disk, the Trash) takes that icon's
  place, wherever Classicy draws it.
- **Any other icon** goes under a key of the package's own:
  `kaleidoscope.icons.n<digits>` for a negative resource id and
  `kaleidoscope.icons.p<digits>` for the rest. The icon with id -16455 is
  `kaleidoscope.icons.n16455`.

The report and the written package's README list every icon with its place.
To draw one that has a key of its own, read it by that key in a component:

```tsx
const icon = useClassicyAsset("icons", "kaleidoscope.icons.n16455");
```

Classicy's own desktop does not draw every icon it knows: some are there for
your apps and files to name. Five pictures are registered and not drawn at
all: the open folder, and the badges for an item that is shared, mounted,
locked or has a script.

A badge without a mask would cover the icon it marks. It gets a key of its own,
Platinum's badge stays, and the report names it under `badgesWithoutMask`.

Older schemes also keep pictures of scroll arrows and check boxes among their
icons. Those are not icons: the report lists them, and they are not
registered.

## Limits

Know these before you rely on a converted look:

- **Few schemes convert exactly.** A real scheme often has many approximate
  parts, sometimes more than exact ones. Read the report, and look at the
  desktop, before you rely on the look.
- **Exact means at 100%.** On a high-density display, or a zoomed page, the
  pictures are scaled with hard edges, and pixels may not line up.
- **Stretched art can differ by a pixel.** A browser and Scriptoscope pick
  different pixels when they stretch a picture. Such a part is `approximate`.
- **A very narrow window overlaps its own frame.** That happens when it is
  narrower than the fixed pieces at the two ends of its frame.
- **A finished progress bar can end a pixel short.** That happens only when its
  `max` is neither 100 nor 1, and its width is not a whole number of pixels.
- **A status bar's pattern can be out of step.** The one along the bottom of a
  window can start the scheme's pattern at another place than the strip at the
  top does.
- **Set the text color wherever you paint a background.** On a dialog, a tab
  pane or a header band your app's words take the scheme's text color, which
  can be white. If you paint a light box of your own there and set no `color`
  on it, those words can vanish. The converter cannot see such a box. Two
  places keep black words, so give those a light color: a window with a
  `backgroundColor`, and the title of a `ClassicyControlGroup` whose
  `backgroundColor` is written out, such as `#fff`. A window whose
  `backgroundColor` is `var(--color-system-03)`, Platinum's gray for dialogs, is
  not one of them: it gets the color and the words of the scheme's dialogs.
- **Disabled words can be faint.** They keep Classicy's middle gray on every
  background, and a scheme whose dialogs, panes or lists are a middle tone
  hardly shows it.
- **A window may show a box that it lacks.** Some of Classicy's windows have
  no close, zoom or collapse box. Where the scheme has a piece of the title bar
  for each box, the bar is drawn without it. Where the boxes are part of the bar
  itself, or of a side of the frame that reaches up into it, Kaleidoscope showed
  them on every window, and so does the package: a press on one that the window
  lacks does nothing. The report names those boxes, and says so where a window
  shows one only while it is open, or only while it is rolled up. A frame can
  also match with all its boxes and not without one; the report then says which
  box is missing.
- **The reference is Scriptoscope, not a Macintosh.** Where Scriptoscope draws
  a scheme differently from Kaleidoscope, so does the converted package.
- **Firefox before version 121** shows the plain form of a few states: a mixed
  radio button, a pressed little arrow, the track of a scroll bar while it is
  held, the track of a highlighted slider that has a ghost thumb, and a tab
  row's scroll arrow that can go no further. A window that lacks a box shows
  the title bar of one that has them all. Where the icons in a Finder window
  run past its edge, the part you scroll to does not get the scheme's
  background color.
- **Chrome and Edge before version 125, and Firefox before 118,** can draw the
  fills beside a window's title up to a pixel off at some widths, because they
  cannot round a length in a style sheet.
- **Firefox before version 128, and Safari before 16.4,** open and close a
  disclosure triangle without the scheme's turning frames.

## Content Security Policy

If your site sends a Content Security Policy, it must allow two things for a
converted package:

- **An inline style element.** The package puts its stylesheet in the page as
  a `<style>` element, and has no `.css` file to link instead.
- **`data:` images.** The policy's `img-src` needs `data:`, as in
  `img-src 'self' data:`, since every picture is inside the stylesheet or the
  code.

[Hosting Classicy](https://github.com/robbiebyrd/classicy/blob/main/docs/HOSTING.md#strict-content-security-policy)
says what the rest of Classicy needs.

## After you upgrade Classicy

Convert the scheme again whenever you move to a new minor version of Classicy
(from 4.8 to 4.9, say). The package holds a copy of Platinum's rules from the
version it was made with, and a newer Classicy may have parts those rules do
not cover. Its `package.json` accepts only the minor version it was made for,
so your package manager can warn you.

Convert with `--force` to replace the old package. It refuses if you
[added or changed a file](#options) in there.

## Whose art it is

The art in a scheme belongs to the person who drew it, and so does the art in
the package made from it. That is why a converted package is marked
`"private": true`: npm refuses to publish it. Read the scheme's own terms
before you put it on a public site.

## Requirements

The command runs on Node.js `^20.19.0 || >=22.12.0`: version 20 from 20.19 on,
or version 22.12 and later. It needs no other program, not even one to open
most StuffIt files.

You can also call the conversion from a script. It takes the file's bytes, and
gives the package's files and the report without writing anything:

```js
import { readFile } from "node:fs/promises";
import { convertKaleidoscopeScheme } from "@classicy/kaleidoscope-converter";

const { files, report } = await convertKaleidoscopeScheme(
  await readFile("1138.rsrc"),
  { fileName: "1138.rsrc" },
);
```

## Licenses

The converter is in the public domain, under the [Unlicense](LICENSE). It
includes a StuffIt decoder made of two other people's work, both under the MIT
license: [`THIRD_PARTY_NOTICES`](THIRD_PARTY_NOTICES) has their notices.
Scriptoscope, which npm installs beside it, is under the MIT license too.
