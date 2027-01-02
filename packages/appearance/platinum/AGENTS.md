# AGENTS.md: @classicy/appearance-platinum

Platinum, the Mac OS 8 look, as an Appearance Package: its stylesheet, its
twenty-one themes, art, cursors, fonts, wallpapers, sound pack, feedback
hooks and twelve screen savers. A host imports it once at its entry. Read
the root [`AGENTS.md`](../../../AGENTS.md) first; this file adds what is
particular to Platinum. The package's own description is
[`README.md`](README.md).

## Commands

```bash
pnpm --filter @classicy/appearance-platinum exec vitest run   # its tests
pnpm --filter @classicy/appearance-platinum build             # vite build + verify:dist (build the core first)
```

## Rules

- It reaches the core only as `@classicy/classicy`
  (`PlatinumSourceImports.test.ts`), and the core never imports it.
- The look lives here, not in the core: one `@layer classicy.package` block
  scoped to `[data-classicy-appearance="platinum"]`, built by
  `src/styles/platinum.scss` from one `components/_<Name>.scss` partial per
  component, in `dist/classicy.css` bundle order (Tabs and ScrollArea after
  Desktop). The `platinum-*` mixins are `src/styles/_mixins.scss`,
  `_scrollbars.scss` and `_assets.scss`.
- When a look declaration moves here, every base declaration that must still
  beat it moves too: anything in `classicy.package` beats all of
  `classicy.base`.
- No literal `px` or color: pixel-matched surfaces read a knob from
  `src/platinum.json`'s `defaults.measurements`, emitted as
  `--<family>-<key>`.
- Small scroll bars are the normal bar's rules at other sizes: one rule in
  `components/_ScrollArea.scss` points the bar's four variables at the
  `scrollbar.small*` knobs. Never write a second set of bar rules.
- A utility window's title bar down its left side (`window.sideTitleBar` in
  `src/platinum.json`) is drawn in `components/_Window.scss` on the window's
  class, `classicyWindowUtilitySide`, for every side-titled window. The
  Application Switcher's horizontal palette is one of them:
  `_ApplicationSwitcher.scss` holds only the palette's own rules, none for
  the side bar.
- Every registration is made under `const PLATINUM = "platinum"`; assets go
  through `src/assets/platinumAssets.ts`. Art is SVG or WebP, cursors PNG
  (`art/alias.png` the one PNG art), emitted byte for byte to
  `dist/assets/`; the halftone mask is the one `?inline` import.
- The hooks (`src/hooks.ts`) are deeply frozen: compose a new object to
  build on them.
- Screen savers register with `packages: ["platinum", "system7"]`, prefix
  keyframes and classes `classicySaver*`, set `cursor` only from
  stylesheets, and leave the reduced-motion pause rule last in
  `src/styles/_screenSavers.scss`.
- Platinum draws Mac OS 8.5 where 8.5 has the part, else 8.1, measured
  against `resources/` (never published).
- The window's controls: the zoom box draws the window's `zoomMode` from the
  core's `data-classicy-zoom-mode`, one line across for `vertical` and one
  down for `horizontal` (`platinum-zoom-glyph-vertical`, `-horizontal`), in a
  document window and in a utility window.
- The pop-up window (`layout.window.popup`) is
  `components/_WindowPopup.scss`, included last in `_Window.scss`'s own
  mixin: its root draws nothing, the bar draws the tab and the frame's top,
  the contents and the header strip draw the sides as shadows, and an open
  window's `::before`, a clear layer, takes presses on the frame, which the
  core lets through. Lines are measured from the captures
  `platinum-85-popup-*.png` and pinned in `popupWindow.css.test.ts`; a rule
  of the document window's chrome leaves the class out. The vertical bar of a
  window without a header, which no capture shows, starts under the handle.

## Where to read more

- [`docs/architecture/theming.md`](../../../docs/architecture/theming.md):
  packages, knobs, assets, Platinum's window chrome.
- [`docs/architecture/windows.md`](../../../docs/architecture/windows.md)
  and
  [`docs/architecture/menus-and-keyboard.md`](../../../docs/architecture/menus-and-keyboard.md):
  the chrome and menus it draws.
- [`docs/architecture/desktop-and-shell.md`](../../../docs/architecture/desktop-and-shell.md):
  the screen savers.
- [`docs/architecture/build.md`](../../../docs/architecture/build.md): its
  build and dist check.
- [`resources/README.md`](resources/README.md): the reference captures.
