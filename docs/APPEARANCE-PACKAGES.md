# Appearance Packages

Classicy's framework, `@classicy/classicy`, draws structure only. Every
bevel, border, gradient, icon, cursor, font, sound and screen saver is an
**Appearance Package**'s, and so is much of how the desktop behaves (where
the menu bar is, how windows collapse and zoom, what the file dialog is).
Three ship with Classicy, at the framework's version:

| Package | Look | README |
|---|---|---|
| `@classicy/appearance-platinum` | Mac OS 8 (Platinum), with 8.5's menus, file dialog and Finder alerts | [packages/appearance/platinum](../packages/appearance/platinum/README.md) |
| `@classicy/appearance-system7` | System 7.5, in black and white and in color | [packages/appearance/system7](../packages/appearance/system7/README.md) |
| `@classicy/appearance-windows98` | Windows 95 and 98, with the Windows shell | [packages/appearance/windows98](../packages/appearance/windows98/README.md) |

## Platinum

`@classicy/appearance-platinum` is Mac OS 8's Platinum look: 21 themes, its
art, cursors, fonts (Charcoal, Chicago, Geneva, Apple Garamond and more)
and wallpapers, its sound pack and twelve After Dark screen savers. Where a
feature exists in Mac OS 8.5 it is drawn as 8.5 draws it (the menu bar and
menus, the Navigation Services file dialog, the Finder's movable alerts, the
Application Switcher); elsewhere it follows 8.0 and 8.1.

```sh
pnpm add @classicy/classicy @classicy/appearance-platinum
```

```tsx
import "@classicy/appearance-platinum";
```

## System 7

`@classicy/appearance-system7` draws System 7.5, in black and white
("System 7") and in color ("System 7 Color"), with System 7.5's own icons,
art, cursors, desktop pattern and alert sounds, the Standard File dialog and
the same twelve screen savers as Platinum. Use it alone or beside the other
packages:

```sh
pnpm add @classicy/classicy @classicy/appearance-system7
```

```tsx
import "@classicy/appearance-platinum"; // optional
import "@classicy/appearance-system7";
```

Its README has its exports and its strict-CSP stylesheets.

## Windows 98

`@classicy/appearance-windows98` draws Windows 95 and 98 on Classicy's
structure: gradient title bars with Minimize, Maximize and Close at the
right, two-pixel bevels from the system colors, checkered scroll-bar tracks
with an arrow at each end, raised menus and rectangular controls, in the
thirty-three color schemes of Windows 98's Display control panel ("Windows
Standard", Brick, Desert, Rainy Day, the High Contrast schemes, …, each read
from Windows 98 SE's own scheme data) and "Windows 95", each a recoloring of
one stylesheet.

Through its layout it is the Windows 95/98 shell too: a taskbar with the
Start menu, a button per window, the status area and the clock in place of
the Mac menu bar and Control Strip; a menu bar in each window; Minimize to
the taskbar, Maximize to the work area, sizing from every edge, the window
pop-up menu and titled dialogs; access keys and Windows' menu keyboard;
Explorer's selection, commands, Properties, Cut, Copy and Paste and drags in
the Finder; Find: All Files in place of Find File; Notepad's documents;
WinHelp, What's This? and ToolTips. Every such behavior is an optional
layout key only this package declares, so Platinum and System 7 keep theirs.

It ships Windows 98's own icons, Recycle Bin, shortcut overlay, Windows logo
and cursors, and a pixel recreation of MS Sans Serif as its font. It shows
the bundled apps, the Trash and the startup disk by Windows 98's names
(Notepad, Display, ToolBook, Recycle Bin, My Computer, the disk as "(C:)",
…), and plays Windows 98's own sounds where its default sound scheme did
(The Microsoft Sound at startup, Ding, Chord, and Recycle when the Trash is
emptied). The Desktop tab offers Windows 98's nineteen wallpapers and
nineteen desktop patterns (drawn black over the scheme's desktop color, as
Windows drew them), and the Screen Saver panel its screen savers: Flying
Through Space, Flying Windows, Mystify Your Mind, Curves and Colors,
Scrolling Marquee, 3D Pipes (WebGL) and Blank Screen, the default, each with
its own options.

```sh
pnpm add @classicy/classicy @classicy/appearance-windows98
```

```tsx
import "@classicy/appearance-platinum"; // optional
import "@classicy/appearance-windows98";
```

Its README has its themes, exports, strict-CSP stylesheets and every asset's
source.

## Choosing and combining packages

- **Load one or several.** Import each package you want once, at your app's
  entry. Every package registered is offered in the Appearance control
  panel (its Themes and Packages tabs) and in the Control Strip's
  Appearance module, and the user switches between them there.
- **Install them at one version, and bump them together.** All Classicy
  packages are released together; mixing versions is unsupported (Platinum
  and System 7 share the screen savers' registration). A Vite host lists
  every package it loads in `optimizeDeps.exclude`
  ([Hosting](HOSTING.md#bundlers)).
- **The first look.** A first visit draws Platinum when it is registered,
  else the first package registered. To start in another, seed
  `defaultState={{ System: { Manager: { Appearance: { packageId: "windows98" } } } }}`
  (`create-classicy --appearance windows98,platinum` does this for you). A
  returning visitor's saved choice wins.
- **What a switch keeps.** A switch changes the look and the package's
  behaviors, not the user's data: files, apps and their state, window
  places and each package's custom themes stay. Desktop icons go to the same
  column and row of the new package's icon grid (Windows 98 lays icons out
  from the top left, Mac OS from the top right), so switching back returns
  each where it was. The startup disk keeps a name the user gave it, and
  shows each package's default name otherwise.
- **Display names are display only.** A package may show an app by another
  name or icon (Windows 98 shows HyperCard as ToolBook); ids, action types,
  paths and analytics keep the app's own name.

## Writing a package

A package is a registration (`registerClassicyAppearancePackage`) of themes,
a layout, a stylesheet in `@layer classicy.package` and assets. The
reference is [`AGENT-REFERENCE.md`](AGENT-REFERENCE.md) §8, "Appearance
Packages", "Layout declarations" and "Package knob families"; Storybook's
`mirrored` package (`storybook/.storybook/MirroredPackage.ts`) is a working
template.
