# @classicy/appearance-windows98

Windows 95 and 98, the classic Windows look and shell, as an Appearance
Package for [Classicy](https://github.com/robbiebyrd/classicy). An
Appearance Package is a look for the Classicy desktop; this one makes it
Windows.

It changes two things:

- **The shell.** In place of the screen menu bar and Control Strip that
  Platinum and System 7 draw, it gives the desktop Windows' own shell: a
  taskbar along the bottom of the screen with the Start button, a button
  for each open window and the clock, and a menu bar in each window.
- **The chrome.** It draws Windows 98's own: gradient title bars with
  Minimize, Maximize and Close at the right, two-pixel bevels from the
  system colors, dithered scroll-bar tracks with an arrow at each end,
  raised menus and rectangular controls. It comes in every color scheme of
  Windows 98's Display control panel, High Contrast included.

The core, `@classicy/classicy`, registers no Appearance Package. Without one,
`ClassicyDesktop` shows a message telling you to load one instead of the
desktop. Import this package once, at your app's entry, to register Windows 98:

```ts
import "@classicy/appearance-windows98";
```

`@classicy/classicy` is a peer dependency. Install both, at the same version:

```sh
pnpm add @classicy/classicy @classicy/appearance-windows98
```

A host may load Windows 98 alone or beside Platinum
(`@classicy/appearance-platinum`) and System 7
(`@classicy/appearance-system7`). The person at the desktop switches
between them in the Appearance Manager. A host that loads several installs
them all at one version and bumps them together.

The package ships its type declarations (`bundler`, `node16` and `nodenext`
resolution).

## What it ships

This is the short list of what you get. Each item is described in full,
with its sources, in
[`DESIGN.md`](https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/windows98/DESIGN.md#what-it-ships-in-detail).

- **Thirty-four themes**: the thirty-three color schemes of Windows 98 SE's
  Display control panel, each read from its `SHELL2.INF` (Windows Standard,
  id `windows98`, is the default), and Windows 95.
- **The Windows shell**: the taskbar and Start menu in place of the menu bar
  and the Control Strip, a menu bar in each window, the status area and the
  shell's dialogs.
- **Its layout**: Windows' window, menu, keyboard, mouse and selection
  behavior, each through a layout flag, so the other packages are
  unchanged.
- **Its windows**: Minimize to the taskbar, Maximize, sizing from any edge,
  the window pop-up menu and titled dialogs.
- **Its desktop**, which works as Explorer's did, and **its folder
  windows' status bar** in place of the Finder's header.
- **Its Help menus** (Help Topics, What's This?, About), **its documents**,
  kept as Notepad and Explorer kept them, and **its text**, edited as
  Windows 98 edited it.
- **Its wizards and Help**, **its ToolTips and status bar** (Windows'
  timing), and **its menus, message boxes, colors and pointers**.
- **Its look**, one stylesheet in the package layer, and **its knobs**, in
  the Appearance Manager's Options tab.
- **High Contrast**: the four High Contrast schemes in three sizes, and the
  whole look in the user's system colors when the browser forces colors.
- **Windows theme files**: Load Theme… reads a Windows `.theme` file while
  Windows 98 is active.
- **Disabled toolbar images**, embossed as Windows draws them.
- **Windows 98's sounds**, from its CD, where its default sound scheme
  played them.
- **Its fonts**: two recreations of MS Sans Serif 8 pt, "R95 Sans Serif"
  and "Pixelated MS Sans Serif", picked per font in the Fonts tab.
- **Windows 98's icons and system art**, **document icons**, **cursors**,
  **wallpapers and desktop patterns**, read from its CD.
- **Windows 98's names** for the bundled apps, the Trash and the startup
  disk.
- **Windows 98's fatal-exception screen** as its crash screen, in place of
  the Sad Mac.
- **Windows 98's screen savers**, offered under Windows 98 only.

## Exports

The package has three kinds of entry point. Most hosts need only the first, and
only for its side effect: importing it registers the look.

- `.`: the package entry, with types. It comes as the ES bundle for
  `import`, and as the UMD bundle under two names:
  `dist/appearance-windows98.umd.cjs` for Node's `require()` (and `main`)
  and `dist/appearance-windows98.umd.js` for a `<script>` tag or a CDN
  (`unpkg`, `jsdelivr`).
  - It registers itself when it runs, so under Next.js's App Router import
    it from a client module
    ([Hosting](https://github.com/robbiebyrd/classicy/blob/main/docs/HOSTING.md#nextjs-app-router)).
  - Importing it registers Windows 98, its icons, system art, cursors,
    wallpapers, desktop patterns and fonts, its sound pack (Windows 98's
    sounds) and its screen savers.
  - It also exports the names listed below.
- `./scss/*`: the package's SCSS, for a host that compiles the look
  itself: `bevels`, `pixel`, `screenSavers` and the `components/*`
  partials, and `windows98`, the whole sheet. A host may compile it through
  `pkg:@classicy/classicy/scss/*`. The package loads nothing of another
  package's, and the screen savers' index,
  `src/screenSavers/_windows98ScreenSavers.scss`, ships beside the SCSS for
  it.
- `./classicy-windows98.css` and `./classicy-windows98.fonts.css`: the look
  and the fonts as stylesheets, for hosts whose Content-Security-Policy
  blocks inline `<style>` (below).

The names the package entry exports, for a host that wants to read or reuse
part of the package:

- `WINDOWS98_APPEARANCE_PACKAGE_ID`: the package's id.
- `windows98Json`: the themes, layout, knobs, color families and font
  labels, deep-frozen and typed with the core's types, as `Windows98Json`.
- `windows98SoundPack`: the sound pack.
- `windows98AppearanceHooks`: its one hook, a chosen menu item's, deeply
  frozen.
- `readWindows98ThemeFile`: the `.theme` reader Load Theme… uses.
- `WINDOWS98_SYSTEM_ART`: the system art it registers.
- `WINDOWS98_CURSORS`: its cursors by role, each with its hotspot.
- `WINDOWS98_CURSOR_ADDITIONS`: the Unavailable and Working in Background
  pointers.
- `WINDOWS98_FILE_TYPE_ICON_FILES`: the document icon files it registers by
  file type.
- `WINDOWS98_APPS` and `WINDOWS98_DESKTOP_ICONS`: its `apps` and
  `desktopIcons`.
- `WINDOWS98_WALLPAPERS` and `WINDOWS98_DESKTOP_PATTERNS`: each wallpaper's
  and pattern's label and identity filename, and a wallpaper's CD bitmap
  and size or a pattern's eight bytes.
- Each screen saver's component and options schema
  (`ClassicyScreenSaverFlyingWindows` and `FlyingWindowsConfigSchema`, and
  so on), with `WINDOWS98_SCREEN_SAVER_IDS` and
  `WINDOWS98_DEFAULT_SCREEN_SAVER`. With these a host can offer a saver
  under another package by registering it again with that package's id
  added.

One setting matters for a Vite host. The fonts, the art, the icons, the
cursors, the wallpapers, 3D Pipes' texture and the sound sheet are files in
`dist/assets/`, loaded as `new URL("assets/…", import.meta.url)`. A Vite
host keeps the packages out of the dev server's dependency pre-bundle,
which would break those URLs:

```ts
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: ["@classicy/classicy", "@classicy/appearance-windows98"],
  },
})
```

List `@classicy/appearance-platinum` and `@classicy/appearance-system7`
there too when the host loads them.

## Strict CSP

Read this if your site's Content Security Policy forbids inline styles.
The package injects its look as `<style id="classicy-appearance-windows98">`
and its fonts as `<style id="classicy-fonts-windows98">`. Under a policy that
blocks inline `<style>`, link the stylesheets first in `<head>`, in this
order: the core's, then this package's look, then its fonts.

```html
<link rel="stylesheet" href="/node_modules/@classicy/classicy/dist/classicy.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-windows98/dist/classicy-windows98.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-windows98/dist/classicy-windows98.fonts.css">
```

Serve this package's `dist/assets/` beside them. Allow `data:` in `img-src`
as well: a dimmed icon (a disabled list row's, for one) is drawn on a canvas
and shown from a `data:` URL.

## Design notes

These notes explain three decisions behind the package: what it takes from
Windows and what stays Classicy's, how it draws, and where its colors come
from.

- **Windows structure, through the layout.** The package's layout asks
  Classicy for Windows' shell and window behavior: menu bars in windows,
  the taskbar and its Start menu, Minimize to the taskbar, Maximize, sizing
  from any edge, the window pop-up menu and titled dialogs.

  The rest is Classicy's, shared by every package:

  - The desktop keeps its icons, the Trash and the startup disk.
  - A dialog blocks the whole desktop, the taskbar included, where Windows
    leaves the taskbar usable under an application's dialog.
  - ALT+TAB, ALT+ESC and the Windows key belong to the browser and the
    computer, as does CTRL+ESC on a Windows computer.

  A window's state travels between packages. A window minimized here is
  collapsed (window-shaded) under Platinum and System 7, a shaded document
  window is minimized here, and a maximized one is zoomed there.
- **Windows' bitmaps where Windows drew bitmaps, tokens where it drew in
  the scheme's colors.** The icons, the Start flag, the Recycle Bin, the
  shortcut overlay, the Windows logo, the wallpapers and the cursors are
  Windows 98's own images, and the desktop patterns its own bytes.

  Other marks Windows drew with the Marlett font in the scheme's colors:
  the title-bar buttons' marks, the scroll arrows, the checkmark, the radio
  ring, the pop-up and menu arrows and the slider's thumb. Here those are
  one-pixel rectangles placed on a grid (`--pixel-unit`), inked in theme
  tokens, so each color scheme draws them in its own colors. The scroll
  track's checker is a two-color `repeating-conic-gradient` of the face and
  highlight tokens.
- **Where the schemes come from.** Windows 98 Second Edition's own
  `SHELL2.INF` (in `PRECOPY2.CAB` of the Windows 98 SE CD, "Copyright (c)
  1994-1998 Microsoft Corporation"). Its `[schemes.reg]` section writes all
  thirty-three schemes under `HKCU\Control Panel\Appearance\Schemes`, each
  a 520-byte blob (a NONCLIENTMETRICS, the icon font and 29 COLORREFs).
  Each is decoded and mapped onto Classicy's palette:

  - ButtonHilight, ButtonLight, ButtonFace, ButtonShadow and ButtonDkShadow
    are `system` 1, 2, 3, 5 and 7 (4 and 6 the grays between).
  - Window is the document color, WindowText the ink, WindowFrame the
    outline, Hilight the highlight and Background the desktop color.
  - The title-bar, HilightText, InfoWindow, ButtonText, GrayText, Scrollbar
    and border colors are the package's color families.
  - The sizes are knobs, and the fonts the theme's font rows.

  Two departures, both Windows 98 as it runs:

  - Windows Standard keeps USER's built-in caption gradients (the INF
    stores the scheme flat).
  - An MS Sans Serif size is the one GDI draws. MS Sans Serif is a bitmap
    face of 11, 13, 16, 18, 24 and 32 px; a request between two is drawn in
    the smaller, and one below 11 in the 11 px face.

  The 3.7 schemes came from a third-party Windows 8 pack and differed in
  gradients, palettes, Hilight colors and every font.

## References and asset sources

The look was checked against these; keep them at hand for later work on the
package.

- [98.css](https://jdan.github.io/98.css/) (jdan): the CSS recipes for the
  bevels, the title-bar buttons' marks and the controls, and the woff2
  files of the `"Pixelated MS Sans Serif"` face the package ships (lou's
  FontStruct recreation of MS Sans Serif, under "Asset sources").
- [R95 Fonts](https://github.com/React95/R95-fonts) (React95): the TrueType
  conversion of Windows 95's MS Sans Serif behind `"R95 Sans Serif"`.
- [os-gui](https://os-gui.js.org) (1j01): Windows 98's menus and windows,
  and the `.theme` file format the importer reads.
- Windows 98 Second Edition's `SHELL2.INF`: the thirty-three color schemes,
  colors, sizes and fonts, which every scheme here is read from (Microsoft's
  data; decoded, not copied as a file).
- [React95](https://storybook.react95.io/) and
  [windows98-ui](https://windows98-ui.netlify.app): component galleries to
  compare states against.
- [Chicago95](https://github.com/grassmunk/Chicago95) (grassmunk and
  contributors): a Windows 95 desktop theme for Linux with a large body of
  Windows 9x-era imagery (icons, cursors, wallpapers, the boot and
  shutdown screens), fonts and sounds, and the metrics behind them. The
  theme is GPL-3.0, and its Windows-derived artwork remains Microsoft's, so
  it is a reference for shapes, sizes and palettes; nothing from it ships
  in this package.
- Wine's `user32` and `comctl32` (`msgbox.c`, `uitools.c`, `button.c`,
  `scroll.c`, `trackbar.c`, `progress.c`, `listbox.c`), whose drawing code
  documents Windows 95/98's pixel-level behavior: the centered message-box
  buttons, the pressed default button, the focus rectangle's inset, the
  indeterminate checkbox, the inverted page area of a held scroll bar.

### Asset sources

This part records where each shipped file came from, one table per
folder, so that anyone can check a file against its original.

Every image (but the package's own icon, `windows98.svg`), cursor, sound
and screen saver the package ships is Windows 98 Second Edition's own, read
from the English Windows 98 SE CD (archive.org item
`windows-98-second-edition_202103`). How they were read:

- The CD's install cabinets (`WIN98_21.CAB` to `WIN98_74.CAB`, `BASE4` to
  `BASE6`, `PRECOPY1` and `PRECOPY2`) were unpacked with `cabextract`.
- Its sounds were taken as they are, and each binary's `RT_GROUP_ICON`,
  `RT_GROUP_CURSOR` and `RT_BITMAP` resources written out unchanged.
- An icon file is the group's 32 px or 16 px image at the group's highest
  color depth (256 colors where the group has one), its AND mask made
  alpha. Every file is a lossless WebP of those pixels
  (`bin/classicyWebp.ts`), with no color profile.
- The clones of [98.js](https://github.com/1j01/98) (1j01),
  wieslawsoltes/win98 and lolstring/window98-html-css-js, and alexh's
  vintage-icons set behind win98icons.alexmeub.com, were read to find and
  cross-check them. Where one carries a re-encoded copy, the CD's bytes
  were taken.

`src/assets/icons/`:

| Files | Windows 98 SE resource | What Windows used it for |
| --- | --- | --- |
| `actmovie-0-32.webp`, `actmovie-0-16.webp` | `actmovie.exe` icon group 0 | ActiveMovie Control |
| `calc-SC-32.webp`, `calc-SC-16.webp` | `calc.exe` icon group SC | Calculator |
| `comctl32-20480-16.webp` | `comctl32.dll` icon group 20480 | Stop icon with its 16 px image (the message icons' small form) |
| `comctl32-20481-16.webp` | `comctl32.dll` icon group 20481 | Information icon with its 16 px image |
| `comctl32-20482-16.webp` | `comctl32.dll` icon group 20482 | Exclamation icon with its 16 px image |
| `deskcp16-40-32.webp`, `deskcp16-40-16.webp` | `deskcp16.dll` icon group 40 | Display (Control Panel) |
| `explorer-100-32.webp`, `explorer-100-16.webp` | `explorer.exe` icon group 100 | My Computer (CLSID DefaultIcon Explorer.exe,0) |
| `explorer-101-32.webp`, `explorer-101-16.webp` | `explorer.exe` icon group 101 | Windows Explorer (the program) |
| `explorer-103-32.webp`, `explorer-103-16.webp` | `explorer.exe` icon group 103 | Desktop (Show Desktop, desktop.scf) |
| `iesetup-102-32.webp`, `iesetup-102-16.webp` | `iesetup.dll` icon group 102 | Internet Options (Control Panel "Internet") |
| `iexplore-32528-32.webp`, `iexplore-32528-16.webp` | `iexplore.exe` icon group 32528 | Internet Explorer (the program, desktop icon) |
| `iexplore-32529-32.webp`, `iexplore-32529-16.webp` | `iexplore.exe` icon group 32529 | HTML document (htmlfile) |
| `iexplore-32540-32.webp`, `iexplore-32540-16.webp` | `iexplore.exe` icon group 32540 | JPEG image (jpegfile, IE 5) |
| `inetcpl-1323-32.webp`, `inetcpl-1323-16.webp` | `inetcpl.cpl` icon group 1323 | Users (Control Panel) |
| `intl-101-32.webp`, `intl-101-16.webp` | `intl.cpl` icon group 101 | Regional Settings (Control Panel) |
| `kodakimg-128-32.webp`, `kodakimg-128-16.webp` | `kodakimg.exe` icon group 128 | Imaging (Kodak Imaging for Windows) |
| `kodakimg-129-32.webp`, `kodakimg-129-16.webp` | `kodakimg.exe` icon group 129 | Imaging document (Imaging.Document DefaultIcon KodakImg.Exe,1): an image file's icon |
| `main-200-32.webp`, `main-200-16.webp` | `main.cpl` icon group 200 | Keyboard (Control Panel) |
| `mmsys-99-32.webp`, `mmsys-99-16.webp` | `mmsys.cpl` icon group 99 | Multimedia (Control Panel) |
| `mmsys-110-32.webp`, `mmsys-110-16.webp` | `mmsys.cpl` icon group 110 | Sounds (Control Panel); its 16 px image is the taskbar's volume icon |
| `modem-1000-32.webp`, `modem-1000-16.webp` | `modem.cpl` icon group 1000 | Modems (Control Panel) |
| `mplayer2-110-32.webp`, `mplayer2-110-16.webp` | `mplayer2.exe` icon group 110 | Media Player (Start > Programs > Accessories > Entertainment) |
| `mshtml-2664-32.webp`, `mshtml-2664-16.webp` | `mshtml.dll` icon group 2664 | Internet Shortcut (.url) |
| `msimn-2-32.webp`, `msimn-2-16.webp` | `msimn.exe` icon group 2 | Outlook Express |
| `msinfo32-128-32.webp`, `msinfo32-128-16.webp` | `msinfo32.exe` icon group 128 | System Information |
| `notepad-2-32.webp`, `notepad-2-16.webp` | `notepad.exe` icon group 2 | Notepad (the program) |
| `password-1000-32.webp`, `password-1000-16.webp` | `password.cpl` icon group 1000 | Passwords (Control Panel) |
| `pifmgr-1-32.webp` | `pifmgr.dll` icon group 1 | MS-DOS Prompt / MS-DOS program |
| `quartz-100-32.webp`, `quartz-100-16.webp` | `quartz.dll` icon group 100 | Video clip (.avi/.mov, ActiveMovie) |
| `quartz-200-32.webp`, `quartz-200-16.webp` | `quartz.dll` icon group 200 | Sound clip (.wav, the MediaType.Icon Media Player registered): an audio file's icon |
| `regwizc-117-32.webp`, `regwizc-117-16.webp` | `regwizc.dll` icon group 117 | Registration Wizard |
| `scrnsave-100-32.webp`, `scrnsave-100-16.webp` | `scrnsave.scr` icon group 100 | Screen saver (Blank Screen, the generic .scr icon) |
| `shell32-1-32.webp`, `shell32-1-16.webp` | `shell32.dll` icon group 1 | Unknown file type (Windows logo on a page); shell32.dll index 0 |
| `shell32-2-32.webp`, `shell32-2-16.webp` | `shell32.dll` icon group 2 | Document (a file of a registered type with no icon of its own) |
| `shell32-3-32.webp`, `shell32-3-16.webp` | `shell32.dll` icon group 3 | Application (an .exe with no icon); comfile |
| `shell32-4-32.webp`, `shell32-4-16.webp` | `shell32.dll` icon group 4 | Folder (Folder/Directory DefaultIcon shell32.dll,3) |
| `shell32-5-32.webp`, `shell32-5-16.webp` | `shell32.dll` icon group 5 | Open folder (Explorer tree, Look in list) |
| `shell32-7-32.webp`, `shell32-7-16.webp` | `shell32.dll` icon group 7 | 3.5" floppy drive |
| `shell32-8-32.webp`, `shell32-8-16.webp` | `shell32.dll` icon group 8 | Removable disk drive |
| `shell32-9-32.webp`, `shell32-9-16.webp` | `shell32.dll` icon group 9 | Hard disk drive (Drive DefaultIcon shell32.dll,8) |
| `shell32-10-32.webp`, `shell32-10-16.webp` | `shell32.dll` icon group 10 | Network drive |
| `shell32-12-32.webp`, `shell32-12-16.webp` | `shell32.dll` icon group 12 | CD-ROM drive |
| `shell32-14-32.webp`, `shell32-14-16.webp` | `shell32.dll` icon group 14 | Entire Network (globe) |
| `shell32-17-32.webp`, `shell32-17-16.webp` | `shell32.dll` icon group 17 | Printer |
| `shell32-18-32.webp`, `shell32-18-16.webp` | `shell32.dll` icon group 18 | Network Neighborhood (desktop icon, CLSID DefaultIcon shell32.dll,17) |
| `shell32-21-32.webp`, `shell32-21-16.webp` | `shell32.dll` icon group 21 | Documents (Start menu, recent documents) |
| `shell32-23-32.webp`, `shell32-23-16.webp` | `shell32.dll` icon group 23 | Find (Start menu); Find Files or Folders |
| `shell32-24-32.webp`, `shell32-24-16.webp` | `shell32.dll` icon group 24 | Help (Start menu, Windows Help) |
| `shell32-26-32.webp`, `shell32-26-16.webp` | `shell32.dll` icon group 26 | Suspend / Stand by (Start menu) |
| `shell32-30-32.webp` | `shell32.dll` icon group 30 | Shortcut overlay arrow (drawn over a shortcut's icon) |
| `shell32-32-32.webp`, `shell32-32-16.webp` | `shell32.dll` icon group 32 | Recycle Bin, empty (CLSID DefaultIcon Empty shell32.dll,31) |
| `shell32-33-32.webp`, `shell32-33-16.webp` | `shell32.dll` icon group 33 | Recycle Bin, full (CLSID DefaultIcon Full shell32.dll,32) |
| `shell32-37-32.webp`, `shell32-37-16.webp` | `shell32.dll` icon group 37 | Program group folder (Start menu folders) |
| `shell32-38-32.webp`, `shell32-38-16.webp` | `shell32.dll` icon group 38 | Printers folder |
| `shell32-39-32.webp`, `shell32-39-16.webp` | `shell32.dll` icon group 39 | Fonts folder |
| `shell32-40-32.webp`, `shell32-40-16.webp` | `shell32.dll` icon group 40 | Taskbar (Taskbar & Start Menu properties) |
| `shell32-44-32.webp`, `shell32-44-16.webp` | `shell32.dll` icon group 44 | Favorites folder |
| `shell32-137-32.webp`, `shell32-137-16.webp` | `shell32.dll` icon group 137 | Control Panel folder |
| `shell32-151-32.webp`, `shell32-151-16.webp` | `shell32.dll` icon group 151 | Configuration settings (.ini; inifile DefaultIcon shell32.dll,-151) |
| `shell32-152-32.webp`, `shell32-152-16.webp` | `shell32.dll` icon group 152 | Text document (.txt; txtfile DefaultIcon shell32.dll,-152) |
| `shell32-153-32.webp`, `shell32-153-16.webp` | `shell32.dll` icon group 153 | MS-DOS batch file (.bat; batfile DefaultIcon shell32.dll,-153) |
| `shell32-154-32.webp`, `shell32-154-16.webp` | `shell32.dll` icon group 154 | System file (.dll/.drv/.sys/.vxd; DefaultIcon shell32.dll,-154) |
| `shell32-156-32.webp`, `shell32-156-16.webp` | `shell32.dll` icon group 156 | Font file, TrueType (.ttf; shell32.dll,-156) |
| `sndrec32-15-32.webp`, `sndrec32-15-16.webp` | `sndrec32.exe` icon group 15 | Wave sound document (.wav; SoundRec DefaultIcon sndrec32.exe,1) |
| `sndvol32-303-16.webp` | `sndvol32.exe` icon group 303 | Volume, muted (the taskbar's volume icon while muted), 16 px |
| `themes-101-32.webp`, `themes-101-16.webp` | `themes.cpl` icon group 101 | Desktop Themes (Control Panel); .theme files |
| `timedate-200-32.webp`, `timedate-200-16.webp` | `timedate.cpl` icon group 200 | Date/Time (Control Panel) |
| `user-101-32.webp` | `user.exe` icon group 101 | Exclamation (MB_ICONEXCLAMATION), 32 px |
| `user-102-32.webp` | `user.exe` icon group 102 | Question (MB_ICONQUESTION), 32 px |
| `user-103-32.webp` | `user.exe` icon group 103 | Stop / hand (MB_ICONSTOP), 32 px |
| `user-104-32.webp` | `user.exe` icon group 104 | Information (MB_ICONINFORMATION), 32 px |
| `user-105-32.webp`, `user-105-16.webp` | `user.exe` icon group 105 | Windows logo (IDI_WINLOGO): 32, 22, 16, 14, 12 and 10 px |
| `wab32-IDI_ICON_ABOOK-32.webp`, `wab32-IDI_ICON_ABOOK-16.webp` | `wab32.dll` icon group IDI_ICON_ABOOK | Address Book |
| `welcome-102-32.webp`, `welcome-102-16.webp` | `welcome.exe` icon group 102 | Welcome to Windows 98 |
| `browseui-bitmap-265-cell-0.webp` | `browseui.dll` bitmap 265, 20 x 20 cell 0 | Internet Explorer 5's toolbar, Back (at rest, gray) |
| `browseui-bitmap-265-cell-1.webp` | `browseui.dll` bitmap 265, 20 x 20 cell 1 | Internet Explorer 5's toolbar, Forward (at rest, gray) |
| `browseui-bitmap-265-cell-3.webp` | `browseui.dll` bitmap 265, 20 x 20 cell 3 | Internet Explorer 5's toolbar, Refresh (at rest, gray) |
| `browseui-bitmap-266-cell-0.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 0 | Internet Explorer 5's toolbar, Back (under the pointer, in color) |
| `browseui-bitmap-266-cell-1.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 1 | Internet Explorer 5's toolbar, Forward (under the pointer, in color) |
| `browseui-bitmap-266-cell-3.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 3 | Internet Explorer 5's toolbar, Refresh (under the pointer, in color) |
| `browseui-bitmap-266-cell-4.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 4 | Internet Explorer 5's toolbar, Home (under the pointer, in color) |
| `browseui-bitmap-266-cell-5.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 5 | Internet Explorer 5's toolbar, Search (under the pointer, in color) |
| `browseui-bitmap-266-cell-6.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 6 | Internet Explorer 5's toolbar, Favorites (under the pointer, in color) |
| `browseui-bitmap-266-cell-7.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 7 | Internet Explorer 5's toolbar, Print (under the pointer, in color) |
| `browseui-bitmap-266-cell-9.webp` | `browseui.dll` bitmap 266, 20 x 20 cell 9 | Internet Explorer 5's toolbar, Edit (under the pointer, in color) |
| `wvlogo.webp` | `C:\WINDOWS\WEB\wvlogo.gif` | Web View's sky, the backdrop of a folder window's title (About This Computer's banner) |

`src/assets/art/`:

| File | Windows 98 SE resource | What it is |
| --- | --- | --- |
| `explorer-bitmap-143.webp` | `explorer.exe` bitmap 143 | the Start button's flag (the Apple menu's title), drawn 16 x 16; its `#C0C0C0` ground made clear |
| `explorer-bitmap-157.webp` | `explorer.exe` bitmap 157 | the Start menu's "Windows98" banner (21 x 233, 4-bit), every pixel kept, drawn at the banner's foot with its first row stretched above it |
| `shell32-bitmap-130.webp` | `shell32.dll` bitmap 130 | the About Windows box's "Microsoft Windows" logo (the startup and About logo); its `#C0C0C0` ground made clear |
| `windows98.svg` | drawn for the package | the package's own icon in the Appearance Manager: a window on the teal desktop |

`src/assets/cursors/`: `user.exe`'s `RT_GROUP_CURSOR` resources, each 32 x
32 and 1-bit, as an RGBA PNG with no ancillary chunk (black, white, clear;
a pixel that inverted the screen drawn black), registered at the hotspot the
resource declares:

| File | Windows 98 SE resource | Windows' name | Roles | Hotspot |
| --- | --- | --- | --- | --- |
| `user-cursor-100.png` | `user.exe` cursor 100 | Normal Select | `arrow` | 0, 0 |
| `user-cursor-101.png` | `user.exe` cursor 101 | Text Select | `ibeam` | 15, 16 |
| `user-cursor-102.png` | `user.exe` cursor 102 | Busy | `watch` | 16, 16 |
| `user-cursor-103.png` | `user.exe` cursor 103 | Precision Select | `crosshair` | 15, 16 |
| `user-cursor-105.png` | `user.exe` cursor 105 | Diagonal Resize 1 | `resizeNwse` | 16, 16 |
| `user-cursor-106.png` | `user.exe` cursor 106 | Diagonal Resize 2 | `resizeNesw` | 16, 16 |
| `user-cursor-107.png` | `user.exe` cursor 107 | Horizontal Resize | `resizeLr`, `resizeL`, `resizeR` | 16, 16 |
| `user-cursor-108.png` | `user.exe` cursor 108 | Vertical Resize | `resizeUd`, `resizeU`, `resizeD` | 15, 16 |
| `user-cursor-110.png` | `user.exe` cursor 110 | Unavailable | `notAllowed` | 15, 15 |
| `user-cursor-111.png` | `user.exe` cursor 111 | Working in Background | `appStarting` | 0, 0 |
| `user-cursor-112.png` | `user.exe` cursor 112 | Help Select | `help` | 5, 7 |
| `user-cursor-114.png` | `user.exe` cursor 114 | Link Select | `hand` | 5, 0 |

`src/assets/sounds/windows98/sprites/`: the CD's WAVs, unchanged, each
renamed to the sprite it plays (`pnpm build:audio` encodes them into
`windows98.ogg` and `windows98.m4a`). Every one installs to
`C:\WINDOWS\MEDIA`; the events are mapped as the CD's `MMOPT.INF` and
`MOTOWN.INF` map Windows 98's default scheme. Eight are byte for byte
98.js's `audio/` copies, and winhistory.de's `o98.wav` and
`win98logoff.wav` are The Microsoft Sound and `logoff.wav`; 98.js's
`START.WAV` is a re-encode, so the CD's original is used.

| Files | Windows 98 SE file | What Windows played it for |
| --- | --- | --- |
| `ClassicyBoot.wav` | `The Microsoft Sound.wav` (`logon.wav` in `WIN98_54.CAB`) | Start Windows |
| `ClassicyAlertDing.wav`, `ClassicyBeep.wav` | `ding.wav` (`WIN98_70.CAB`) | Default sound |
| `ClassicyAlertChord.wav`, `ClassicyAlertExclamation.wav` | `chord.wav` (`WIN98_70.CAB`) | Asterisk, Critical Stop, Exclamation, Question |
| `ClassicyAlertChimes.wav` | `chimes.wav` (`WIN98_70.CAB`) | (no event in the default scheme) |
| `ClassicyAlertLogoff.wav` | `logoff.wav` (`WIN98_71.CAB`, `WIN98_72.CAB`) | Exit Windows |
| `ClassicyAlertNotify.wav`, `ClassicyEmailNewMail.wav` | `notify.wav` (`WIN98_72.CAB`) | New Mail Notification |
| `ClassicyAlertRecycle.wav`, `ClassicyTrashEmpty.wav` | `recycle.wav` (`WIN98_72.CAB`) | Empty Recycle Bin |
| `ClassicyAlertStart.wav` | `start.wav` (`WIN98_55.CAB`, 4-bit ADPCM) | Internet Explorer's Start Navigation |
| `ClassicyAlertTada.wav` | `tada.wav` (`WIN98_73.CAB`) | (no event in the default scheme) |

`src/assets/wallpapers/`: the CD's wallpaper bitmaps (`WIN98_22.CAB`),
every pixel kept, each named for the long name Setup installed it under
(`shell.inf` installs the first eleven with Windows, `applets.inf`'s Desktop
Wallpaper component seven more, and `copy2.inf` copies `setup.bmp` to the
Windows folder):

| File | Label | Windows 98 SE file | Installed by |
| --- | --- | --- | --- |
| `black-thatch.webp` | Black Thatch | `thatch2.bmp` (`WIN98_22.CAB`), 31 x 30, 1-bit | Windows (`shell.inf`) |
| `blue-rivets.webp` | Blue Rivets | `rivets2.bmp` (`WIN98_22.CAB`), 16 x 16, 4-bit | Windows (`shell.inf`) |
| `bubbles.webp` | Bubbles | `bubbles.bmp` (`WIN98_22.CAB`), 64 x 64, 4-bit | Windows (`shell.inf`) |
| `carved-stone.webp` | Carved Stone | `egypt.bmp` (`WIN98_22.CAB`), 32 x 32, 4-bit | Windows (`shell.inf`) |
| `circles.webp` | Circles | `circles.bmp` (`WIN98_22.CAB`), 32 x 32, 1-bit | Windows (`shell.inf`) |
| `clouds.webp` | Clouds | `clouds.bmp` (`WIN98_22.CAB`), 640 x 480, 8-bit | Desktop Wallpaper |
| `forest.webp` | Forest | `forest.bmp` (`WIN98_22.CAB`), 256 x 256, 8-bit | Desktop Wallpaper |
| `gold-weave.webp` | Gold Weave | `gator.bmp` (`WIN98_22.CAB`), 256 x 256, 4-bit | Desktop Wallpaper |
| `houndstooth.webp` | Houndstooth | `hounds.bmp` (`WIN98_22.CAB`), 27 x 25, 4-bit | Windows (`shell.inf`) |
| `metal-links.webp` | Metal Links | `mesh.bmp` (`WIN98_22.CAB`), 200 x 180, 8-bit | Desktop Wallpaper |
| `pinstripe.webp` | Pinstripe | `pstripe.bmp` (`WIN98_22.CAB`), 30 x 32, 4-bit | Windows (`shell.inf`) |
| `red-blocks.webp` | Red Blocks | `3dblocks.bmp` (`WIN98_22.CAB`), 54 x 96, 4-bit | Desktop Wallpaper |
| `sandstone.webp` | Sandstone | `sand.bmp` (`WIN98_22.CAB`), 256 x 256, 4-bit | Desktop Wallpaper |
| `setup.webp` | Setup | `setup.bmp` (`WIN98_22.CAB`), 640 x 480, 8-bit | Windows folder (`copy2.inf`) |
| `stitches.webp` | Stitches | `weave2.bmp` (`WIN98_22.CAB`), 96 x 96, 4-bit | Desktop Wallpaper |
| `straw-mat.webp` | Straw Mat | `bamboo.bmp` (`WIN98_22.CAB`), 30 x 32, 4-bit | Windows (`shell.inf`) |
| `tiles.webp` | Tiles | `redtile.bmp` (`WIN98_22.CAB`), 32 x 32, 4-bit | Windows (`shell.inf`) |
| `triangles.webp` | Triangles | `pyramid2.bmp` (`WIN98_22.CAB`), 16 x 16, 4-bit | Windows (`shell.inf`) |
| `waves.webp` | Waves | `halftone.bmp` (`WIN98_22.CAB`), 32 x 32, 1-bit | Windows (`shell.inf`) |

and the desktop patterns, which are no files in Windows: `shell.inf`'s
`[patterns.inis]` writes each as eight bytes to `control.ini [Patterns]`,
drawn here as an 8 x 8 tile, a 1 bit black and a 0 bit clear:

| File | Label | Rows (decimal, top to bottom) |
| --- | --- | --- |
| `pattern-bricks.webp` | Bricks Pattern | 187 95 174 93 186 117 234 245 |
| `pattern-buttons.webp` | Buttons Pattern | 170 125 198 71 198 127 190 85 |
| `pattern-cargo-net.webp` | Cargo Net Pattern | 120 49 19 135 225 200 140 30 |
| `pattern-circuits.webp` | Circuits Pattern | 82 41 132 66 148 41 66 132 |
| `pattern-cobblestones.webp` | Cobblestones Pattern | 40 68 146 171 214 108 56 16 |
| `pattern-colosseum.webp` | Colosseum Pattern | 130 1 1 1 171 85 170 85 |
| `pattern-daisies.webp` | Daisies Pattern | 30 140 216 253 191 27 49 120 |
| `pattern-dizzy.webp` | Dizzy Pattern | 62 7 225 7 62 112 195 112 |
| `pattern-field-effect.webp` | Field Effect Pattern | 86 89 166 154 101 149 106 169 |
| `pattern-key.webp` | Key Pattern | 254 2 250 138 186 162 190 128 |
| `pattern-live-wire.webp` | Live Wire Pattern | 239 239 14 254 254 254 224 239 |
| `pattern-plaid.webp` | Plaid Pattern | 240 240 240 240 170 85 170 85 |
| `pattern-rounder.webp` | Rounder Pattern | 215 147 40 215 40 147 213 215 |
| `pattern-scales.webp` | Scales Pattern | 225 42 37 146 85 152 62 247 |
| `pattern-stone.webp` | Stone Pattern | 174 77 239 255 8 77 174 77 |
| `pattern-thatches.webp` | Thatches Pattern | 248 116 34 71 143 23 34 113 |
| `pattern-tile.webp` | Tile Pattern | 69 130 1 0 1 130 69 170 |
| `pattern-triangles.webp` | Triangles Pattern | 135 7 6 4 0 247 231 199 |
| `pattern-waffles-revenge.webp` | Waffle's Revenge Pattern | 77 154 8 85 239 154 77 154 |

`src/screenSavers/`: the savers are ports of the CD's `.scr` files
(`bezier.scr` and `scrnsave.scr` in `WIN98_51.CAB`; `ssflywin.scr`,
`ssmarque.scr`, `ssmyst.scr`, `sspipes.scr` and `ssstars.scr` in
`WIN98_52.CAB`), their options and defaults read from each file's dialog,
string table and `control.ini` reader, their drawing from its timer
handler. Two take data from the CD:

| File | Windows 98 SE source | What it is |
| --- | --- | --- |
| `Pipes/pipes-texture.webp` | `sspipes.scr` resource 100/99, a 100 x 100 24-bit bitmap | 3D Pipes' own texture, red and white stripes, for Textured pipes |
| `FlyingWindows/wingdingsFlag.ts` | `wingding.ttf` (`WIN98_53.CAB`), glyph 225 (character 0xFF) | the Windows logo Flying Windows drew, the font's TrueType outline written as an SVG path; Wingdings is Microsoft's, designed by Charles Bigelow and Kris Holmes |

`src/assets/fonts/`: Windows 98's MS Sans Serif (`sserife.fon`) is a
bitmap font no browser loads, so the package ships two recreations of it.

R95 Sans Serif is Windows 95's MS Sans Serif 8 pt at 96 dpi
(`SSERIFE.FON`), as [R95 Fonts](https://github.com/React95/R95-fonts)
(Gabriel Daltoso, React95; commit `6a08e43`) converted it to TrueType
(`R95-sans-serif-vga-8pt.ttf`, kept in the repository as
`resources/fonts/`, never published). Its README: "The original bitmap data
is Copyright Microsoft Corp. 1987. All rights reserved. The conversion
tooling in this repository is released under the MIT License."
`bin/convert-r95-font.ts` rebuilds the two faces from it: an 11 px em (R95's
em is the 13 px cell), GDI's simulated bold (each glyph again one pixel
right) and no stand-ins for the 26 characters the font never drew; a test
rebuilds them and compares their tables with the files.

| File | Face | Original | Notices |
| --- | --- | --- | --- |
| `R95SansSerif-normal-normal.woff2` | `"R95 Sans Serif"`, normal | R95 Fonts' `sources/sans-serif/96dpi/8pt/R95-sans-serif-vga-8pt.ttf` | `r95-readme.txt` |
| `R95SansSerif-bold-normal.woff2` | `"R95 Sans Serif"`, bold | the same, overstruck | `r95-readme.txt` |

Pixelated MS Sans Serif is not Microsoft's: these are
[98.css](https://github.com/jdan/98.css)'s woff2 conversions (`fonts/converted`)
of its recreation by FontStruct user "lou", as copied, unchanged, by
wieslawsoltes/win98's `assets/`, renamed only. They are licensed
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), and their
readme and license files, which must accompany them, ship beside them:

| File | Face | Original | Notices |
| --- | --- | --- | --- |
| `PixelatedMSSansSerif-normal-normal.woff2` | `"Pixelated MS Sans Serif"`, normal | ["MS Sans Serif"](https://fontstruct.com/fontstructions/show/1384746) by lou (98.css `ms_sans_serif.woff2`) | `font-readme.txt`, `font-license.txt` |
| `PixelatedMSSansSerif-bold-normal.woff2` | `"Pixelated MS Sans Serif"`, bold | ["MS Sans Serif Bold"](https://fontstruct.com/fontstructions/show/1384862) by lou (98.css `ms_sans_serif_bold.woff2`) | `font-bold-readme.txt`, `font-bold-license.txt` |

### Evidence

[`EVIDENCE.md`](https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/windows98/EVIDENCE.md)
lists the values the package draws one row each, with Windows' name for
each, its source and the theme value that holds it, checked by a test.

## Developing

This section is for working on the package itself. It lives in the
Classicy repository, at `packages/appearance/windows98`.

Its tests run against the workspace core's source. Its build needs the
core's built declarations, so build the core first. (The root
`pnpm build:source` builds the core, Platinum, System 7 and Windows 98, in
order.) `build` runs the package's dist check, `bin/verify-dist.mjs`, after
`vite build`:

```sh
pnpm --filter @classicy/appearance-windows98 exec vitest run
pnpm --filter @classicy/appearance-windows98 build
```

`pnpm build:audio` rebuilds the sound pack's sprite sheet from
`src/assets/sounds/windows98/sprites/` (Windows 98's WAVs, one per sprite,
named by its id).

There are two ways to see the package running:

- `pnpm storybook` shows the package under **Appearance/Windows 98**: its
  schemes and controls, and **Shell**, the Windows shell on a desktop. The
  Shell stories cover the taskbar, the Start menu, the status area, window
  menu bars, maximized and minimized windows, the system menu, message
  boxes, Shut Down, Run, Taskbar Properties and a docked taskbar, each
  opened as a user would open it.
- `pnpm preview` runs the example app, which loads this package beside
  Platinum and System 7. Choose Windows 98 in the Appearance control
  panel's Packages tab to drive the shell with real apps. Its Demo app has
  a Quick Launch button (`showInQuickLaunch`), its Demo Extension a status
  indicator in the notification area (a `ClassicyMenuBarExtension`), and
  its desktop a `userName`, so the Start menu offers Log Off Guest....

## License

Three sets of terms apply, to three kinds of thing:

- **The code and stylesheets** are provided free and in the public domain
  under [The Unlicense](https://unlicense.org/). See [LICENSE](LICENSE).
- **Microsoft's work.** Microsoft maintains the copyright on the Windows 95
  and 98 icons, bitmaps, cursors, sounds, wallpapers, screen savers, the
  Wingdings outline and the interface the package reproduces (under "Asset
  sources" above). Classicy uses them under the fair use doctrine, as it
  uses Apple's Mac OS art under Platinum and System 7. They are not covered
  by the Unlicense.
- **Two fonts.** The two font faces in `src/assets/fonts/` are lou's
  FontStruct recreations of MS Sans Serif, licensed
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), not the
  Unlicense. Their readme and license files ship with them.
