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

## Evidence

[`EVIDENCE.md`](https://github.com/robbiebyrd/classicy/blob/main/packages/appearance/platinum/EVIDENCE.md)
lists the values the package draws one row each, with the Mac OS 8.1 or 8.5
capture or HIGOS8 figure it came from and the theme value that holds it,
checked by a test.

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
