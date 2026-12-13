# AGENTS.md: @classicy/appearance-system7

System 7.5, in black and white and in color, as an Appearance Package. Read
the root [`AGENTS.md`](../../../AGENTS.md) first; this file adds what is
particular to System 7. The package's own description is
[`README.md`](README.md).

## Commands

```bash
pnpm --filter @classicy/appearance-system7 exec vitest run    # its tests
pnpm --filter @classicy/appearance-system7 build              # vite build + verify:dist (build the core first)
```

## Rules

- It reaches the core only as `@classicy/classicy`. The one Platinum module
  it imports is `screenSavers/platinumScreenSavers.ts`, by relative import,
  re-exporting none of it (`System7SourceImports.test.ts`); its own
  `src/styles/_screenSavers.scss` loads Platinum's saver index
  (`screenSavers/_platinumScreenSavers.scss`), the only Platinum stylesheet
  it loads.
  Its `dist/types` declare nothing of Platinum's.
- Its look is its own `@layer classicy.package` block; it lays every dither
  from the window (`patternOrigin`).
- Its art, icons and wallpapers are WebP and its cursors PNG, emitted byte
  for byte. Only its seven masks are inlined: the dither checker, both
  variants' title-bar stripes and windoid dots, and the 1-bit Apple and Help
  titles' inversion masks.
- The exporters `bin/export-assets.mjs` and `bin/export-pixel-art.mjs`
  write WebP through the root's `bin/classicyWebp.ts`.
- Measure and verify against System 7.5, and report where 7.5.5 differs;
  re-extracting art from 7.5.5 is separate work.
- In Storybook only its own stories register it
  (`storybook/.storybook/system7.ts`).

## Where to read more

- [`docs/architecture/theming.md`](../../../docs/architecture/theming.md):
  packages, layout declarations, knobs, assets.
- [`docs/architecture/build.md`](../../../docs/architecture/build.md): its
  build and dist check.
- [`docs/system7-asset-inventory.md`](../../../docs/system7-asset-inventory.md)
  and
  [`docs/system7-reference-screenshots.md`](../../../docs/system7-reference-screenshots.md):
  where its art and its references come from.
