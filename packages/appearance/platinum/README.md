# @classicy/appearance-platinum

Platinum, the Mac OS 8 look, as an Appearance Package for
[Classicy](https://github.com/robbiebyrd/classicy). It holds Platinum's
stylesheet, its themes (21 presets), its art, cursors, fonts and wallpapers,
its sound pack and its twelve screen savers.

The core, `@classicy/classicy`, registers no Appearance Package. Without one,
`ClassicyDesktop` shows a message telling you to load one instead of the
desktop. Import this package once, at your app's entry, to register Platinum:

```ts
import "@classicy/appearance-platinum";
```

`@classicy/classicy` is a peer dependency. Install both, at the same version:

```sh
pnpm add @classicy/classicy @classicy/appearance-platinum
```

A host that auto-bumps its dependencies lists every Classicy package it loads
(the core, this package and, with System 7, `@classicy/appearance-system7`) and moves them
together. The package ships its type declarations (`bundler`, `node16` and `nodenext`
resolution), so a named import type-checks:

```ts
import { platinumAppearanceHooks } from "@classicy/appearance-platinum";
```

## What it ships

- **Twenty-one themes**: the presets of `src/platinum.json`, each completed
  from Platinum's defaults and registered at import.
- **Its stylesheet**: one `@layer classicy.package` block scoped to
  Platinum, holding every bevel, border, gradient and piece of art the
  components draw (`src/styles/`, one partial per component).
- **Its fonts**: twenty-three `.woff2` faces, among them Mac OS 8.5's own
  pixel strikes, Charcoal 12, Geneva 10 and Geneva 9, each plain and bold,
  and Classicy Schoolbook 12 for Apple Guide (see
  [`src/assets/fonts/README.md`](src/assets/fonts/README.md) for each
  face's origin and rights).
- **Its art**: title-bar stripes, control boxes, grips, arrows, the alias
  badge and the rest of the system art, as SVG and WebP; its cursors (PNG)
  and its forty-seven wallpapers (WebP).
- **Its sound pack**: Mac OS 8's interface sounds as one audio sprite (ogg
  and m4a), with Platinum's feedback sounds and menu flash as package hooks.
- **Twelve screen savers**, ported from After Dark (offered under Platinum
  and System 7), and the Logo saver's registry
  (`registerClassicyScreenSaverLogo`).

## Exports

- `.`: the package entry, with types: the ES bundle for `import`, and the
  UMD bundle under two names, `dist/appearance-platinum.umd.cjs` for Node's
  `require()` (and `main`) and `dist/appearance-platinum.umd.js` for a
  `<script>` tag or a CDN (`unpkg`, `jsdelivr`). It registers itself when
  it runs, so under Next.js's App Router import it from a client module
  ([Hosting](https://github.com/robbiebyrd/classicy/blob/main/docs/HOSTING.md#nextjs-app-router)). Importing it
  registers Platinum. It also exports `PLATINUM_APPEARANCE_PACKAGE_ID`,
  `platinumAppearanceHooks`, `platinumSoundPack` and `platinumJson`.
- The screen savers, also exported from `.`: the twelve saver components
  (`ClassicyScreenSaverBouncingBall`, `FadeOut`, `Fish`, `FlyingToasters`,
  `Globe`, `HardRain`, `Logo`, `Messages`, `Messages2`, `Rainstorm`,
  `Spotlight`, `Warp`), their config schemas (`BouncingBallConfigSchema`,
  `FishConfigSchema`, ...) and options components
  (`ClassicyScreenSaverBouncingBallOptions`, `ClassicyScreenSaverLogoOptions`),
  and the Logo saver's registry: `registerClassicyScreenSaverLogo`,
  `unregisterClassicyScreenSaverLogo`, `getClassicyScreenSaverLogo`,
  `listClassicyScreenSaverLogos`, `useClassicyScreenSaverLogos`,
  `resolveClassicyScreenSaverLogo`, `CLASSICY_SCREEN_SAVER_LOGO_IDS`,
  `CLASSICY_SCREEN_SAVER_DEFAULT_LOGO_ID` and the
  `ClassicyScreenSaverLogoDefinition` type. Platinum registers the savers
  under `packages: ["platinum", "system7"]` and names `defaultScreenSaver:
  "bouncing-ball"`. The System 7 package (`@classicy/appearance-system7`)
  bundles the same registration module and offers them too; a host loading
  both installs them at one version (mixing versions of the two Appearance
  Packages is unsupported: the savers can end up offered under `platinum`
  only, or the Logo saver's image registries diverge).
- `./scss/*`: Platinum's SCSS (`mixins`, `scrollbars`, `assets`), for hosts
  and packages that build on its look. It uses the core's vocabulary as
  `pkg:@classicy/classicy/scss/*`, so compile it with Sass's
  `NodePackageImporter`.
  The package also ships `platinum.scss` and the saver partial
  `_screenSavers.scss`; they are not for host compilation (the first ships
  compiled, the second loads saver sheets that are not published).
- `./classicy-platinum.css` and `./classicy-platinum.fonts.css`: the look and
  the fonts as stylesheets, for hosts whose Content-Security-Policy blocks
  inline `<style>` (below).

Platinum's fonts, art, wallpapers and sound sprites are files in
`dist/assets/` (the fonts' origins, rights and changes are in the package's
`src/assets/fonts/README.md`), loaded as `new URL("assets/…", import.meta.url)`. A Vite host
keeps both packages out of the dev server's dependency pre-bundle, which
would break those URLs:

```ts
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: ["@classicy/classicy", "@classicy/appearance-platinum"],
  },
})
```

## Strict CSP

The package injects its look as `<style id="classicy-appearance-platinum">`
and its fonts as `<style id="classicy-fonts-platinum">`. Under a policy that
blocks inline `<style>`, link the three stylesheets first in `<head>`, in this
order: the core's, then this package's two.

```html
<link rel="stylesheet" href="/node_modules/@classicy/classicy/dist/classicy.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.fonts.css">
```

Serve this package's `dist/assets/` beside them, and allow it in `font-src`.
Allow `data:` in `img-src` as well: a dimmed icon (a hidden application's
in the Application menu, a disabled list row's) is drawn on a canvas and
shown from a `data:` URL, and a few masks and glyphs are inline `data:`
images; a policy whose `img-src` omits `data:` shows a broken image there
in place of the dimmed icon, or no mask.

A host that also loads System 7 may link its fonts stylesheet too: the five
faces the two share are declared twice with identical descriptors; the browser
uses the last rule defined and requests only its file (one request per face in
Firefox and Chromium; the earlier sheet's files load if those 404), so none
downloads twice. System 7's README has the detail, Safari's status included.

Link the files rather than importing `classicy-platinum.fonts.css` through your
own bundler: Vite inlines the small Monaco font as a `data:` URL, which
`font-src 'self'` blocks. Linking (copied, or served from `node_modules`) is
recommended; otherwise set `build.assetsInlineLimit: 0` or allow
`font-src data:`.

## Design notes

Platinum draws Mac OS 8.5 where 8.5 has the part, and Mac OS 8.1 where it
does not, pixel for pixel against captures of both and against the Human
Interface Guidelines (HIGOS8) figures:

- **Window chrome**: 8.5's title bar (ridged stripes, 8.1's and 8.5's control boxes,
  the proxy icon only for a window that stands for an item), a whole-pixel
  frame and a one-border-width drop shadow; inactive windows draw 8.1's
  and 8.5's flat frame. Floating windows are 8.5's windoids.
- **Menus and the menu bar**: 8.5's twenty-row bar with its rounded screen
  corners, titles boxed from x 9, rows 16 px, and the theme's accent ramp
  for a title held open.
- **Type**: Charcoal 12 for titles, menus and dialogs and Geneva 10 for a
  floating window's title, drawn as one-pixel strikes of 8.5's own fonts
  unless the theme turns on "Smooth all fonts on screen".
- **Metrics**: Mac OS 8's control sizes (UI type 12, push buttons and pop-up
  menus 20 px tall), each a theme knob, so the Appearance Manager's Fonts and
  Metrics tabs move them.
- **Feedback**: dragging a window draws its outline, and the first click in
  an inactive window only brings it forward.

The full account, with every measurement, is in the repository's
architecture docs:
[theming](https://github.com/robbiebyrd/classicy/blob/main/docs/architecture/theming.md),
[windows](https://github.com/robbiebyrd/classicy/blob/main/docs/architecture/windows.md)
and
[menus](https://github.com/robbiebyrd/classicy/blob/main/docs/architecture/menus-and-keyboard.md).

## References and asset sources

- The Apple Human Interface Guidelines (System 7, 1995; Mac OS 8, 1996 and
  1997) and the reference captures of Mac OS 8.1 and 8.5 the look is
  measured against are in the repository's
  [`resources/`](https://github.com/robbiebyrd/classicy/tree/main/packages/appearance/platinum/resources)
  folder (never published), described in its
  [`README.md`](https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/platinum/resources/README.md).
- The fonts' origins and rights:
  [`src/assets/fonts/README.md`](src/assets/fonts/README.md), shipped with
  the package.
- The screen savers' CSS is ported from
  [after-dark-css](https://github.com/bryanbraun/after-dark-css) (MIT); their
  sprite art is © Berkeley Systems.

### Evidence

[`EVIDENCE.md`](https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/platinum/EVIDENCE.md)
records where each value the package draws came from. Every size and color
has one row: the Mac OS 8.5 or 8.1 capture, or the figure in Apple's
guidelines, that it was read from, and the theme value that holds it. A test
fails when a row and the package disagree.

## Developing

This package lives in the Classicy repository, at
`packages/appearance/platinum`. Its tests run against the workspace core's
source. Its build needs the core's built declarations, so build the core
first (the root `pnpm build:source` builds both, in order); `build` runs the
package's dist check, `bin/verify-dist.mjs`, after `vite build`:

```sh
pnpm --filter @classicy/appearance-platinum exec vitest run
pnpm --filter @classicy/appearance-platinum build
```

The repository's `resources/` folder (the Apple Human Interface Guidelines
and reference art) sits beside this package's source. It is never published.

## License

This software is provided free and in the public domain under
[The Unlicense](https://unlicense.org/). See [LICENSE](LICENSE). Apple
maintains the copyright on the background patterns, icons and interface
components Platinum reproduces.
