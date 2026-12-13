# @classicy/appearance-system7

System 7, the classic Mac OS look, as an Appearance Package for
[Classicy](https://github.com/robbiebyrd/classicy). An Appearance Package
is a look for the Classicy desktop; this one makes it System 7.5.

It draws System 7.5 in two themes, one black and white and one color, with
System 7.5's own icons, art, cursors, desktop pattern and alert sounds.

The core, `@classicy/classicy`, registers no Appearance Package. Without one,
`ClassicyDesktop` shows a message telling you to load one instead of the
desktop. Import this package once, at your app's entry, to register System 7:

```ts
import "@classicy/appearance-system7";
```

`@classicy/classicy` is a peer dependency. Install both, at the same version:

```sh
pnpm add @classicy/classicy @classicy/appearance-system7
```

A host may load System 7 alone or beside Platinum
(`@classicy/appearance-platinum`). The person at the desktop switches
between them in the Appearance Manager. A host that loads both installs all
three packages at one version and bumps them together (see "Beside other
packages", below).

The package ships its type declarations (`bundler`, `node16` and `nodenext`
resolution).

## What it ships

This is what you get when you import the package: two themes, the layout
and look of System 7.5, and the art, sounds and fonts that go with them.

- **Two themes.**
  - **System 7** (id `system7`, the package's defaults): every color is
    black or white. It draws the package's `bw` asset variant (the 1-bit
    icons and art), and it dims text and controls by dithering them through
    a 50% checker.
  - **System 7 Color** (id `system7-color`): the Standard window colors,
    lavender frames and true grays, read from System 7.5's `wctb` and
    `cctb` color tables. It draws the color assets, and it dims text in
    plain gray.
- **Its layout.** The grow box is at the bottom right, the menu bar is on
  the screen (20 px high) and desktop icons fill from the top right. Scroll
  bars scroll on release, and they stay drawn in document windows and lists
  whose content fits.
- **Its look**, one stylesheet in the package layer:
  - windows: the frame and drop shadow, the racing stripes, the close, zoom
    and size boxes (no collapse box: System 7 had none), inactive windows,
    the floating window's title bar, the Finder's window header and the
    standalone frame;
  - menus: the white menu bar under the screen's rounded corners, its Apple
    and Help titles drawn as their art (inverted with an open title's
    highlight in black and white, unchanged in color), pull-down,
    hierarchical and pop-up menus with inverted highlights, dimmed items and
    dotted or gray dividers, checkmarks, the blink of a chosen item, and a
    long pop-up's scroll triangles;
  - dialogs: the modal double frame (no title bar on a fixed modal, the
    striped bar on a movable one), alerts on the HIG's grid, and push
    buttons with the default ring;
  - controls, black on white in both themes: checkboxes, radio buttons,
    little arrows, sliders, outline triangles, text fields, scrolling lists
    with an inverted selection, dotted group boxes and separators, the
    progress bar, and flat bevel buttons, placards and image wells;
  - scroll bars: arrows at both ends, the 25% dotted track, the fixed square
    scroll box (with grip ridges in color), hollow arrows when there is
    nothing to scroll, the outline alone in an inactive window, and the
    outline a dragged box leaves in place (black under the track's dots),
    scrolling on release;
  - the desktop: icons with opaque Geneva labels that invert when selected,
    the desktop pattern, the startup screen, the Control Strip in the 7.5
    Control Strip panel's own art, and the Appearance Manager's panel.
- **Icons, system art and cursors** from System 7.5:
  - 63 icons exported, in color and in 1-bit, at 32 and 16 px where System 7
    had both;
  - every system art key and every cursor role, so a host that loads
    System 7 alone draws no blank art.

  Where System 7 had no icon for something, the key reuses the System 7
  generic it would have shown (the generic document, application, folder or
  extension). Classicy's own glyphs and brands keep the core's images.
- **Wallpapers.** System 7.5's default desktop pattern (System `ppat` 16, a
  50% checkerboard) as "Gray" (#666666 and #AAAAAA) and "Gray (Black &
  White)", each theme's desktop picture.
- **A sound pack**, `system7`: System 7.5's alert sounds, Droplet, Indigo,
  Quack, Simple Beep (the default), Sosumi and Wild Eep. System 7 had no
  interface feedback sounds, so the package's hooks play none.
- **The screen savers.** The twelve After Dark savers Platinum ships, offered
  under System 7 too, Bouncing Ball by default.
- **Fonts.** Chicago (ChicagoFLF), Geneva (regular, bold and italic) and
  Monaco. They are byte-identical copies of the vector faces Platinum ships,
  so a host that loads both packages writes each of these faces once, in
  the element of whichever package registered it first. Small interface
  text is 9 px (`--ui-font-size-small: 9px`, the theme knob
  `uiText.smallFontSize`).

## Exports

The package has three kinds of entry point. Most hosts need only the first, and
only for its side effect: importing it registers the look.

- `.`: the package entry, with types. It comes as the ES bundle for
  `import`, and as the UMD bundle under two names:
  `dist/appearance-system7.umd.cjs` for Node's `require()` (and `main`) and
  `dist/appearance-system7.umd.js` for a `<script>` tag or a CDN (`unpkg`,
  `jsdelivr`).
  - It registers itself when it runs, so under Next.js's App Router import
    it from a client module
    ([Hosting](https://github.com/robbiebyrd/classicy/blob/main/docs/HOSTING.md#nextjs-app-router)).
  - Importing it registers System 7, its fonts, its assets, its sound pack
    and the screen savers.
  - It also exports the names listed below.
- `./scss/*`: the package's SCSS, for a host that compiles part of the look
  itself: `pixel` and the `components/*` partials. `system7.scss` ships
  compiled and is not for host compilation. It loads the savers'
  stylesheets from Platinum's source, which neither package's tarball
  holds, through `_screenSavers.scss`; the tarball leaves that file out for
  the same reason.
- `./classicy-system7.css` and `./classicy-system7.fonts.css`: the look and
  the fonts as stylesheets, for hosts whose Content-Security-Policy blocks
  inline `<style>` (below).

The names the package entry exports, for a host that wants to read or reuse
part of the package:

- `SYSTEM7_APPEARANCE_PACKAGE_ID`: the package's id.
- `system7Json`: the themes, layout and knobs, deep-frozen and typed with
  the core's types, as `System7Json`.
- `system7SoundPack`: the sound pack.
- `system7AppearanceHooks`: its one hook, a chosen menu item's.

It exports no saver component and no logo registry: import those from
`@classicy/appearance-platinum` if you need them.

The fonts, the art, the wallpapers, the saver art and the sound sheet are
files in `dist/assets/`, loaded as `new URL("assets/…", import.meta.url)`.
The fonts' origins, rights and changes are in the package's
`src/assets/fonts/README.md`.

A Vite host keeps the packages out of the dev server's dependency
pre-bundle, which would break those URLs:

```ts
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: ["@classicy/classicy", "@classicy/appearance-system7"],
  },
})
```

List `@classicy/appearance-platinum` there too when the host loads it.

## Strict CSP

Read this if your site's Content Security Policy forbids inline styles.
The package injects its look as `<style id="classicy-appearance-system7">`
and its fonts as `<style id="classicy-fonts-system7">`. Under a policy that
blocks inline `<style>`, link the three stylesheets first in `<head>`, in this
order: the core's, then this package's two.

```html
<link rel="stylesheet" href="/node_modules/@classicy/classicy/dist/classicy.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-system7/dist/classicy-system7.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-system7/dist/classicy-system7.fonts.css">
```

Serve this package's `dist/assets/` beside them, and allow it in `font-src`.
Allow `data:` in `img-src` as well, for two reasons:

- A dimmed icon (a hidden application's in the Application menu, a disabled
  list row's) is drawn on a canvas and shown from a `data:` URL.
- A few masks and glyphs are inline `data:` images.

A policy whose `img-src` omits `data:` shows a broken image in place of the
dimmed icon, or no mask.

**With Platinum loaded too.** Link Platinum's two stylesheets as well (its
README says how). Platinum's fonts stylesheet already holds this package's
five faces (the same files), so such a host may leave this package's fonts
stylesheet out.

Linking both is harmless, though:

- The five shared faces are then declared twice, with identical descriptors
  and each package's own URL (`assets/Geneva-normal-normal.woff2` in both,
  resolved against its own stylesheet).
- A browser uses the last rule defined for identical descriptors (CSS
  Fonts) and requests only that file, so nothing downloads twice.
- Measured with both sheets linked, in either order: Firefox 157 and
  Chromium 143 made one request per shared face, all from the last-linked
  sheet. When those files returned 404, both fell back to the earlier
  sheet's files.
- Safari is unmeasured (WebKit does not launch on the measuring host) and
  rests on the same CSS Fonts rule.
- The five `.woff2` files are byte-identical in the two packages, so link
  order changes the URL, never the glyphs.

The package linked last supplies those five files, so serve its
`dist/assets/`. The two stylesheets are not deduplicated at build time
because each must stand alone for a host that loads one package, which needs
all of its faces under its own URLs.

Link the files; do not import `classicy-system7.fonts.css` through your own
bundler. Vite inlines the small Monaco font as a `data:` URL, which
`font-src 'self'` blocks. Linking (copied, or served from `node_modules`) is
recommended; otherwise set `build.assetsInlineLimit: 0` or allow
`font-src data:`.

## Beside other packages

Read this if your host loads System 7 and Platinum together.

Both packages register the same twelve screen savers from one module, which
offers each under `platinum` and `system7`. They also share one registry of
Logo saver images. Install the core and both packages at the same version.

**Mixing versions of the two Appearance Packages is unsupported.** With an
older Platinum, two things can go wrong:

- the savers can end up offered under `platinum` only;
- the Logo saver's image registries diverge, so a logo registered through
  Platinum's `registerClassicyScreenSaverLogo` may never show.

## Design notes

These notes explain two decisions behind the package: a control System 7
never had, and what the package takes from Platinum.

- **Tabs.** System 7.5 had no tab control (tabs came with Mac OS 8), so
  there is no original to copy. The package's tabs are invented from
  System 7's own vocabulary: 1 px black lines on a white face, in both
  themes, the chosen tab opening into the panel.
- **The Platinum boundary.** The package reaches the core only as
  `@classicy/classicy`. The saver source stays in Platinum, and System 7
  bundles exactly two of its files:
  - the saver registration module (`screenSavers/platinumScreenSavers.ts`,
    from `src/index.ts`);
  - its stylesheet index (`screenSavers/_platinumScreenSavers.scss`, from
    `src/styles/_screenSavers.scss`).

  `System7SourceImports.test.ts` pins both. System 7's sheet ends with its
  own reduced-motion pause rule for the savers, as Platinum's does.

## References and asset sources

This part records where the package's art and sounds come from, and what
its look was measured against.

**The assets.** Every icon, piece of art, cursor, the desktop pattern and
the alert sounds were extracted from a Mac OS 7.5.5 install, read straight
from its resource forks with no emulator:

- `bin/export-assets.mjs` and `bin/export-pixel-art.mjs` decode the raw
  resources (exported by resource_dasm) into the committed images (lossless
  WebP, the cursors PNG) and WAVs. A rerun rewrites the same bytes.
- Simple Beep, which System 7 plays from its square-wave synthesizer, is
  rendered from the resource's own commands, in the square wave the 7.5.5
  Sound Manager was recorded drawing.
- The commands, the waveform and each file's source resource are in
  [`docs/system7-asset-inventory.md`](../../../docs/system7-asset-inventory.md)
  in the repository.

**The measurements.** The reference screenshots the looks were measured
against are System 7.5 and 7.5.5 running on
[Infinite Mac](https://infinitemac.org). `bin/capture-references.mjs`
replays the capture recipe, and records Simple Beep to check the render
against. The screenshots are indexed in
[`docs/system7-reference-screenshots.md`](../../../docs/system7-reference-screenshots.md).

### Evidence

[`EVIDENCE.md`](https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/system7/EVIDENCE.md)
records where each value the package draws came from. Each has one row: the
System 7.5 capture or resource it was read from, and the theme value that
holds it. A test fails when a row and the package disagree.

## Developing

This package lives in the Classicy repository, at
`packages/appearance/system7`. Two things to know before you run it:

- Its tests run against the workspace core's source.
- Its build needs the core's built declarations, so build the core first.
  The root `pnpm build:source` builds the core, Platinum and System 7, in
  order.

`build` runs the package's dist check, `bin/verify-dist.mjs`, after
`vite build`:

```sh
pnpm --filter @classicy/appearance-system7 exec vitest run
pnpm --filter @classicy/appearance-system7 build
```

`pnpm build:audio` rebuilds the sound pack's sprite sheet from
`src/assets/sounds/system7/sprites/`.

## License

This software is provided free and in the public domain under
[The Unlicense](https://unlicense.org/). See [LICENSE](LICENSE).

Apple maintains the copyright on the icons, art, cursors, desktop pattern,
sounds and interface components System 7 reproduces.
