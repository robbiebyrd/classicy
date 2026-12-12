# About this directory

Files in this folder are reference sources for the Windows 98 Appearance
Package. They are never published (the package's `files` lists `dist`,
`src/styles`, the README and the license) and never scanned by the SCSS
gates.

- `Microsoft_WindowsInterfaceGuidelines_1995.pdf`: _The Windows Interface
  Guidelines — A Guide for Designing Software_, Microsoft Corporation,
  February 1995 (the pre-release of the Microsoft Press book, ISBN
  1-55615-679, as Microsoft published it on the web and as the University of
  Bremen's software-ergonomics institute reassembled it in 1999; 372 pages).
  The authority for the package's look and behavior, cited as **WIG** by
  chapter, topic and printed page (`WIG Ch.13 "Window Border Style" (p.302)`)
  in `docs/plans/windows-guidelines-audit.md` and in the partials' comments.
  Its chapters 3 (the Windows environment), 6 (windows), 7 (menus, controls
  and toolbars), 8 (secondary windows: dialogs, property sheets, message
  boxes) and 13 (visual design: color, fonts, border styles, layout in
  dialog units) are the ones the package draws from.
- `fonts/R95-sans-serif-vga-8pt.ttf`: R95 Fonts' TrueType conversion of
  Windows 95's MS Sans Serif 8 pt at 96 dpi (`SSERIFE.FON`), by Gabriel
  Daltoso for React95 (https://github.com/React95/R95-fonts, commit
  `6a08e43`, `sources/sans-serif/96dpi/8pt/`), kept as published. The
  bitmaps are Copyright Microsoft Corp. 1987; R95's tooling is MIT.
  `bin/convert-r95-font.ts` rebuilds `"R95 Sans Serif"`'s two faces from it
  (`src/assets/fonts/R95SansSerif-*.woff2`, their notice `r95-readme.txt`).
- `screenshots/windows98/`: Windows 98 Second Edition as it draws itself,
  the package's reference captures (December 2026). Each is QEMU's
  own `screendump` of the guest's framebuffer (PNG, 640 x 480, 24-bit True
  Color, the Cirrus Logic driver; the hardware cursor drawn in), taken by
  [`bin/capture-references.mjs`](../bin/capture-references.mjs) `run` from
  one saved desktop (the `desktop` snapshot): a fresh install from the
  Windows 98 SE CD (archive.org's `windows-98-second-edition_202103`), user
  "Classicy", the Windows Standard scheme, Classic style folders, no
  wallpaper, the clock set to 10 June 1999. Coordinates below are pixels
  from the capture's top-left corner, `x` across, `y` down; "rows" are
  the EVIDENCE rows each one measures ([EVIDENCE.md](../EVIDENCE.md)).

  | File | What it shows | Region | Rows it measures |
  | --- | --- | --- | --- |
  | `desktop.png` | the empty desktop: its icons, the taskbar with Quick Launch and the clock, the pointer parked at (630, 8) | the whole screen; the taskbar y 453-479 | Desktop, Taskbar, Quick Launch, Button bevel (the Start button released), Cursors |
  | `start-menu.png` | the Start menu open (CTRL+ESC), the Start button pressed | the menu x 2-181, y 114-455; the banner x 5-25; the button x 2-55, y 456-477 | Start menu banner, Start menu items, Button bevel (pressed) |
  | `notepad-active.png` | Notepad, active, a line of text typed | the window x 44-523, y 44-364 | 3-D object colors, Window, text and frame, Active caption, Sizing border, Window edge, Sizing frame, Caption, Caption buttons, Bar width, Arrow buttons and thumb, Fields and lists |
  | `notepad-edit-menu.png` | Notepad's Edit menu open, Undo highlighted, Cut to Delete unavailable | the menu x 80-216, y 85-270 | Selection, Menu, Menu frame, Menu separator, Window menu bar |
  | `notepad-selection.png` | Notepad's first line selected (CTRL+HOME, SHIFT+END) | the line's highlight from x 51, y 89-103 | Selection |
  | `notepad-inactive.png` | Notepad inactive under its own Find dialog | the window x 44-523, y 44-364; Find x 93-452, y 205-330 | Sizing border (inactive), Inactive caption (the caption and the menu bar's titles) |
  | `message-box-save.png` | Notepad's "Do you want to save the changes?" message box | Yes x 205-279 (its default ring included), y 274-296 | Focus rectangle |
  | `dialog-run.png` | Start ▸ Run... | the dialog x 5-351, y 285-447 | Fixed (dialog) frame, Push button, Shell dialogs |
  | `dialog-shut-down.png` | Start ▸ Shut Down..., the screen dimmed behind it | the dialog x 158-480, y 100-272 | Shell dialogs, Radio button |
  | `dialog-log-off.png` | Start ▸ Log Off Classicy..., the screen dimmed behind it | the dialog x 176-463, y 164-286 | Shell dialogs |
  | `tooltip-start.png` | the Start button's ToolTip, "Click here to begin." | x 30-126, y 449-465 | ToolTip, Window, text and frame (the WindowFrame line) |
  | `dialog-taskbar-properties.png` | Start ▸ Settings ▸ Taskbar & Start Menu..., Taskbar Options | Always on top's check box x 36-48, y 274-286 | Check box |
  | `dialog-windows-setup.png` | Add/Remove Programs Properties, Windows Setup (`control appwiz.cpl,,2`) | the dialog x 0-410, y 0-451 | none yet (a list view with state images, not a list box) |
  | `dialog-display-background.png` | Display Properties, Background (`control desk.cpl`) | the dialog x 0-447, y 0-447 | none yet |
  | `explorer-my-computer.png` | My Computer in Classic style (View ▸ as Web Page off) | the window x 0-415, y 0-388 | none yet |
