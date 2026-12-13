# AGENTS.md: @classicy/appearance-windows98

Windows 95 and 98 as an Appearance Package: the thirty-three color schemes
of Windows 98 SE and Windows 95, and, through its layout, the Windows 95/98
shell. Read the root [`AGENTS.md`](../../../AGENTS.md) first; this file adds
what is particular to Windows 98. The package's own description is
[`README.md`](README.md); the full design is [`DESIGN.md`](DESIGN.md); the
values it draws, with their sources, are in [`EVIDENCE.md`](EVIDENCE.md).

## Commands

```bash
pnpm --filter @classicy/appearance-windows98 exec vitest run  # its tests
pnpm --filter @classicy/appearance-windows98 build            # vite build + verify:dist (build the core first)
```

## Rules

- It reaches the core only as `@classicy/classicy`, and nothing of
  Platinum's or System 7's (`Windows98SourceImports.test.ts`).
- Every Windows behavior is behind a layout flag in `src/windows98.json`'s
  `layout`, which the core reads; absent, the flag keeps Mac OS 8's
  behavior, so Platinum and System 7 never change. A new behavior gets a new
  flag, never a package check in the core.
- `src/styles/windows98.scss` includes one `components/_<Name>.scss`
  partial per component inside the package wrapper; bevels are
  `_bevels.scss`, pixel art `_pixel.scss`, the savers' sheet
  `_screenSavers.scss` at the layer's root.
- Its art, icons, cursors, sounds and wallpapers are Windows 98 Second
  Edition's own, read from its CD
  ([`docs/windows98-asset-inventory.md`](../../../docs/windows98-asset-inventory.md));
  nothing is inlined in `dist`.
- Measure against Windows 98 SE (captures from its ISO in QEMU) and cite
  Microsoft's _Windows Interface Guidelines_ (in `resources/`) as WIG, by
  chapter and page.
- Its stories register it through `storybook/.storybook/windows98.ts`,
  which also holds the shell stories' scenes.

## Where to read more

- [`docs/architecture/windows-shell.md`](../../../docs/architecture/windows-shell.md):
  the taskbar, Start menu, status area and the layout flags.
- [`docs/architecture/windows.md`](../../../docs/architecture/windows.md):
  minimize, maximize, the sizing border, keyboard Move and Size.
- [`docs/architecture/finder-and-files.md`](../../../docs/architecture/finder-and-files.md):
  Explorer's commands, file transfer, Find: All Files.
- [`docs/architecture/theming.md`](../../../docs/architecture/theming.md):
  packages, color and font families, knobs, assets.
- [`resources/README.md`](resources/README.md): the references.
