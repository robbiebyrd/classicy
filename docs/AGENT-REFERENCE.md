# Classicy — Public API Reference for AI Agents

This document describes the public interface of the `@classicy/classicy` npm package for
coding agents working in **consumer** applications (apps that install and use
Classicy). It covers every UI component, the app registration interface, event
and icon registration, and the other extension seams the package exposes.

Classicy is a React/TypeScript UI framework that replicates the Mac OS 8
(Platinum) interface: a desktop, menu bar, windows, and a full set of
Platinum-styled controls, plus built-in apps (Finder, SimpleText, HyperCard,
PDF Viewer, Movie Player, Picture Viewer, Web Viewer).

- Packages: `@classicy/classicy` (the framework; ES + UMD builds, TypeScript
  types included) and `@classicy/appearance-platinum` (the Platinum look, an
  Appearance Package; ES + UMD builds, types included). Install both at the
  same version.
- License: Unlicense
- Peer dependencies you must install: `react` (18 or 19) and `react-dom`
  (`@types/react` is an optional peer). `zustand`, `immer`,
  `@tanstack/react-table` and `react-player` are the core's own dependencies.
  `@classicy/appearance-platinum` peer-depends on `@classicy/classicy`, so
  both resolve to one copy of the registries.

**Writing an app rather than looking up an API?** Read
[`BUILDING-APPS.md`](BUILDING-APPS.md) instead — it is the narrative,
step-by-step version of §3 here, and covers the failure modes (prefix
collisions, menu memoization, window id collisions, persistence) that this
reference only names.

---

## 1. Installation & Setup

**A new app**: `create-classicy` scaffolds one (Vite + React + TypeScript,
Node `^20.19.0 || >=22.12.0`):

```bash
npm create classicy@latest my-app -- --appearance windows98,platinum --yes
pnpm create classicy my-app --appearance all --yes   # pnpm, yarn, bun, npx: no `--`
```

`create-classicy [directory] [-t react-ts] [-a <ids>|all] [--overwrite] [-y]
[-h] [-v]`. `directory` defaults to `classicy-app` (`.` = here) and should be
empty or hold only `.git` (for one that is not, an interactive run asks
before emptying it, and `--overwrite` empties it without asking, keeping
`.git` either way); the
package name is the directory's, made valid. `-a` takes `platinum`,
`system7`, `windows98`, comma separated, or `all` (default `platinum`): each is
added to `package.json` at the tool's own version (`^<version>`, as
`@classicy/classicy` is), imported in `src/main.tsx` in that order and added
to `vite.config.ts`'s `optimizeDeps.exclude`; when the first is not
`platinum`, `<Classicy>` gets `defaultState={{ System: { Manager: {
Appearance: { packageId: "<first>" } } } }}`, which applies only while the
origin has no saved `classicyDesktopState` (a saved desktop wins, and apps on
one origin, such as `localhost:5173`, share it; state saves 500 ms after a
change, and at once on `pagehide` or when the page turns hidden). In a terminal without `-y` it asks the name, the looks and whether to
empty a directory that is not empty; with `-y` or no terminal it asks nothing,
takes the defaults and fails (exit 1, `create-classicy: <message>`) on a
directory that is not empty without `--overwrite`. The
app's starter is `src/HelloApp/` (component, `registerApp` manifest, icon).
Full reference: `packages/create-classicy/README.md`.

**An existing app**:

```bash
pnpm add @classicy/classicy @classicy/appearance-platinum
pnpm add react react-dom # if the app has no React yet
```

The package was published as `classicy` through 2.x; every specifier is
`@classicy/classicy` now (§5, "Migrating to the scoped packages"). A host that
auto-bumps its dependencies must list every Classicy package it loads
(`@classicy/classicy`, `@classicy/appearance-platinum` and, when it loads
them, `@classicy/appearance-system7` and `@classicy/appearance-windows98`) and
move them together. The core and Platinum exist from 3.0.0, System 7 from
3.5.0, Windows 98 from 3.8.0.

**Import an Appearance Package at the entry.** The core registers none.
Import Platinum once, before rendering; importing it registers Platinum and
its sound pack, assets and fonts:

```tsx
import '@classicy/appearance-platinum'
import { Classicy } from '@classicy/classicy'
```

The System 7 package, `@classicy/appearance-system7` (§8, "System 7"), is
installed and imported the same way, alone or beside Platinum
(`pnpm add @classicy/classicy @classicy/appearance-system7`;
`import '@classicy/appearance-system7'`). A host lists every package it loads
at one version and bumps them together; mixing versions of the two
Appearance Packages is unsupported. Everything below that names Platinum's
files has a System 7 twin: `classicy-system7.css`,
`classicy-system7.fonts.css` (the same Chicago, Geneva and Monaco faces) and
its own `dist/assets/`. The Windows 98 package, `@classicy/appearance-windows98`
(§8, "Windows 98"), is installed and imported the same way; it ships
`classicy-windows98.css`, `classicy-windows98.fonts.css` (its
`"Pixelated MS Sans Serif"` faces) and its `dist/assets/` (its fonts, its
package icon, its art and icons, its cursors, its wallpapers, 3D Pipes'
texture and its sprites).

The desktop fills the window with no host CSS. When it is the page (mounted
in a child of `body`, directly or through up to four wrappers that each hold
nothing else), `classicy.base` gives `html`, `body` and those elements
`height: 100%` and `body` `margin: 0`, at zero specificity, so any host rule
wins (`ClassicyDesktop.scss`). A host embedding the desktop sizes its own
container; a wrapper that holds only that container is sized too, so give it
`height: auto` if it should keep its content's height. Without `:has()`
(Firefox 113–120) the desktop itself is the window's height, capped at its
parent's.

With no package registered, `ClassicyDesktop` draws only
`ClassicyNoAppearancePackage` (a plain "No Appearance Package is loaded"
message that shows the import line; not the Sad Mac), mounts none of its
children, and logs one `classicyLog("error", "Appearance", …)` per page. The
desktop appears as soon as a package registers. In tests, import the package in
the setup file for anything that renders a desktop.

Browser support: Chrome/Edge 120+, Safari 16.2+, Firefox 113+. Theme color
variants are `color-mix()` (Safari 16.2, Firefox 113) and icons use
unprefixed `mask-image` with mask compositing (Chrome 120). In an older
engine those declarations are invalid at computed-value time, so the property
is unset: error title bars lose their tint, icon drag and selection overlays
go transparent.

CSS math newer than the floor (`round()`, `mod()`, `rem()`, `abs()`,
`sign()`, `pow()`, `sqrt()`, `hypot()`, `log()`, `exp()`) always carries a
fallback: an earlier declaration of the same property that calls none (a
browser that cannot parse a value drops the declaration and keeps the
earlier one), or an enclosing `@supports` testing the function. The slider's
ghost and a vertical thumb's centering are rounded to whole pixels where the
browser has `round()` (Chrome 125, Firefox 118) and unrounded before.
`bin/classicyCssFloor.ts` checks it: over every compiled stylesheet in the
repo (`ClassicyBrowserFloor.repo.test.ts`) and in `verify:dist` over every
shipped one (the core's invariant 15, each Appearance Package's invariant 9).

Every export comes from the package root (a flat barrel). Importing it also
installs the stylesheet: the bundle injects `classicy.css` as a
`<style id="classicy-styles">` at the top of `<head>` on first import (once; not
during SSR). The Platinum fonts are files in `@classicy/appearance-platinum`'s
`dist/assets/*.woff2` that the package registers at runtime, so there is
nothing to import:

```ts
// no longer needed: the Platinum package registers its fonts; the import is a deprecated no-op
// import '@classicy/classicy/fonts'
```

Under a Content-Security-Policy that forbids inline `<style>` (a `style-src`
without `'unsafe-inline'`), link the three stylesheets yourself instead:

1. `@classicy/classicy/dist/classicy.css`: structure, which the core's bundle
   otherwise injects as `<style id="classicy-styles">`;
2. `@classicy/appearance-platinum/classicy-platinum.css`: the Platinum look,
   which the Platinum package otherwise injects as
   `<style id="classicy-appearance-platinum">` (see "Cascade layers" below);
3. `@classicy/appearance-platinum/classicy-platinum.fonts.css`: the Platinum
   fonts, which the package otherwise writes as
   `<style id="classicy-fonts-platinum">`.

The first is the core's; the other two are the Platinum package's. Those
specifiers are the two packages' `exports`; a plain `<link>` names the files
where they are, under each package's `dist/`.

Importing them as well as linking them is harmless. Link `classicy.css` **first in
`<head>`**, before any other stylesheet, and the other two right after it:
`classicy.css` and `classicy-platinum.css` each open with the layer order
statement (below), which only fixes the order if no earlier sheet has named a
layer.

```html
<link rel="stylesheet" href="/node_modules/@classicy/classicy/dist/classicy.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.fonts.css">
```

Such a policy must allow `data:` in `img-src` (`img-src 'self' data:`): a
package's `iconDimming` draws a dimmed icon (a hidden application's, a
disabled row's) on a canvas and shows it from `canvas.toDataURL()`
(`ClassicyIconDimming.ts`), with no stylesheet fallback once that URL has
settled, and a few masks and glyphs are inline `data:` images (Platinum's
halftone, System 7's 1-bit menu titles, glyphs in `classicy.css`). Without
it those draw as broken images, or with no mask.

The fonts file holds the `@font-face` rules the runtime writes, generated at
build time from the same face list and rule writer: the thirteen faces of
Charcoal, ChicagoFLF, Geneva, AppleGaramond, Monaco and VCR OSD Mono, with
the same weights, styles and `font-display: swap`. They are unlayered
(`@font-face` ignores layers) and ASCII only. Each `url("assets/<file>.woff2")`
resolves against the stylesheet, so serve the Platinum package's
`dist/assets/` beside it and allow that origin in `font-src`. Its
`verify:dist` fails the build if the file declares any other faces than the
runtime registers, or names a file that is not in `dist/assets/`.

A host that links both packages' fonts stylesheets declares the five faces
they share (ChicagoFLF, Geneva in three styles, Monaco) twice, each with its
own package's `url("assets/<file>.woff2")` and otherwise identical descriptors.
That does not download them twice: among `@font-face` rules of one family with
identical descriptors a browser uses the last one defined (CSS Fonts), and
requests only its file: measured on a host linking both sheets, in either order,
Firefox 157 and Chromium 143 made one request per shared face, all from the
last-linked sheet. If those files fail (a 404), both engines fall back to the
earlier sheet's five files and load them; the five `.woff2` files are
byte-identical between the packages, so link order changes the URL, never the
glyphs. Safari is unmeasured (WebKit does not launch on the measuring host);
it rests on the same CSS Fonts rule. So the package linked last supplies the
five files, and its `dist/assets/` should be served. The sheets are not
deduplicated at build time, since each has to stand alone for a host that loads
one package; `system7Fonts.shared.test.ts` pins that the two rules of a shared
face differ in the URL alone. A host loading both may also simply leave System
7's fonts stylesheet out (Platinum's holds all five). The runtime registration
already writes each shared face once (story 0210-aal).

A host that *imports* `classicy-platinum.fonts.css` through its own bundler
(instead of linking it) has the bundler process the font `url()`s: Vite inlines
the small Monaco font as a `data:` URL, and `font-src 'self'` blocks that. A
strict-CSP host has three ways out. **Link the three stylesheets, copied or
served from `node_modules`, as above: recommended**, since the files keep
their own `url()`s and nothing is inlined. Otherwise set
`build.assetsInlineLimit: 0` in the host's Vite config, or, last, allow
`font-src data:`.

**Vite consumers (breaking change).** Platinum's fonts, art, wallpapers and
sound sprites are files in `@classicy/appearance-platinum`'s `dist/assets/`,
referenced as `new URL("assets/…", import.meta.url)`. Vite's dev server
pre-bundles dependencies into `node_modules/.vite/deps/`, which rewrites those
URLs, so they would come back as the SPA fallback page. Keep both packages out
of the pre-bundle (and `@classicy/appearance-system7`, when the host loads
it):

```ts
// vite.config.ts
export default defineConfig({
    optimizeDeps: {
        exclude: [
            '@classicy/classicy',
            '@classicy/appearance-platinum',
            '@classicy/appearance-system7', // when you load it
            '@classicy/appearance-windows98', // when you load it
        ],
    },
})
```

Excluding them means any CommonJS dependency they pull in may then need to be
listed in `optimizeDeps.include`. Bundlers that handle
`new URL(…, import.meta.url)` (a Vite production build, webpack 5, Rollup with a
URL plugin) need no setting; with any other (plain esbuild, Rollup without such
a plugin), copy each package's `dist/assets/` (Platinum's, and System 7's and Windows 98's when you load them) next to your bundle,
and the core's `dist/sample.mp4` too: the Movie Player's sample movie, the one
asset the core ships as a file (`new URL("sample.mp4", import.meta.url)`).
The PDF viewer's pdf.js worker needs nothing: it is embedded in the core's
bundles (compressed, rebuilt into a `data:` URI when the first PDF opens), so
it is never fetched, on `file:`, CDN and custom-scheme hosts alike. The viewer
uses pdf.js's legacy build, which installs core-js polyfills on the page's
built-in prototypes (`Map`, `Set`, `WeakMap`, `Iterator`,
`Uint8Array.prototype.toBase64` and others) where a method is missing or
nonconforming: in the UMD bundle when it loads, in the ES build when the first
PDF opens.
`import '@classicy/classicy/fonts'` is a deprecated no-op (the Platinum
package registers its fonts), and `dist/fonts.css` no longer exists.

**Source maps and declarations.** Every bundle ships its source map. A map
holds the source text of Classicy's own modules only (3.7): a bundled
third-party module (zod, pdf.js and the core's other bundled dependencies)
and an embedded image, sound or font keep their entry in `sources`, their
names and their mappings, but no text, and are listed in
`x_google_ignoreList`, so DevTools steps over them and a stack trace still
names the vendor file and line. `dist/types` holds no declaration maps
(`.d.ts.map`, 3.7): Go to Definition lands on the declaration.

### Cascade layers (overriding Classicy styles)

The stylesheet (injected or linked) starts by declaring three cascade layers,
then puts every Classicy component rule in the first one:

```css
@layer classicy.base, classicy.package, classicy.user;
@layer classicy.base { /* every component stylesheet, one block per file */ }
```

`classicy.package` is reserved for appearance packages and `classicy.user` for
host overrides; a later layer beats an earlier one whatever the specificity.

**Where the look comes from.** `classicy.css` holds structure only (layout,
sizing, state rules). Every bevel, border, gradient and piece of art is the
active **Appearance Package**'s (§8, "Appearance Packages"). Registering a
package (`registerClassicyAppearancePackage`; the core registers none, so a
host imports one at its entry) writes its compiled CSS into
`<style id="classicy-appearance-<id>">`: directly after `#classicy-styles`
when that element is already there, else at the end of `<head>` (element
order does not matter, because the order statement decides precedence). That CSS is one `@layer classicy.package
{ … }` block, every rule scoped under
`.classicyDesktop[data-classicy-appearance="<id>"]`, and the desktop root
carries `data-classicy-appearance` with the resolved active package's id. So a
package's look applies only inside a desktop running it, and it beats
Classicy's own rules (`classicy.base`) whatever the specificity:

```css
@layer classicy.package {
  .classicyDesktop[data-classicy-appearance="platinum"] .classicyButton { … }
}
```

**Components outside a desktop get structure only.** A `ClassicyButton` (or any
component) rendered on its own page, outside `ClassicyDesktop`, gets structure
but no look. Wrap such components in an element that names the package, and
spread the theme and asset variables the desktop root would publish:

```tsx
<div
    className="classicyDesktop"
    data-classicy-appearance="platinum"
    style={{ ...getThemeVars(getTheme('default')), ...useClassicyAssetVars() }}
>
    <ClassicyButton>OK</ClassicyButton>
</div>
```

(`useClassicyAssetVars` is a hook: call it in the wrapping component.)
Portals fall back to `document.body` when no `#classicyDesktop` element
exists, and such body-level portals are unstyled the same way; give the
wrapper `id="classicyDesktop"` to keep them inside it.

The runtime fonts stylesheet (`<style id="classicy-fonts-platinum">`, written by
`registerClassicyFonts`) is not layered: it holds only `@font-face` rules, which
layers do not affect.

**Consequence for hosts.** Classicy's order statement is the first thing in
`<head>` (the injected `<style>` is inserted at the top), so Classicy's three
layers come first in the layer order. Two kinds of host CSS therefore outrank
*every* Classicy layer, `classicy.user` included, whatever their specificity:

1. **Unlayered CSS.** A host `button { padding: 0 }` now beats Classicy's
   `.classicyButton { padding: … }`. Before, the host rule needed higher
   specificity, or equal specificity and a later position.
2. **Every host layer declared later**, which is all of them. Layered
   frameworks and resets fall here. The canonical case is Tailwind v4: its
   preflight sits in `@layer base` and resets `*{margin:0;padding:0;border:0
   solid}`, which now strips the bevels, padding and borders from every
   Classicy control. The same goes for its `components` and `utilities` layers,
   and for any reset you put in a layer of your own.

To **override** Classicy on purpose, write plain unlayered rules, or put the
overrides in `@layer classicy.user { … }`. That beats `classicy.base` and
`classicy.package` (an appearance package) whatever the specificity, and still
loses to your unlayered CSS and your own layers.

To keep a broad host default from overriding Classicy's components, put it in
**`classicy.base.host`**. That sublayer name is reserved for hosts, and Classicy
never declares or uses it. A sublayer ranks below the rules directly in
`classicy.base`, so Classicy's own rules win there, and the default applies
everywhere else:

```css
@layer classicy.base.host {
  div { overscroll-behavior: none; }  /* Classicy's pop-up list keeps `contain` */
}
```

**Tailwind v4.** `@import "tailwindcss";` is shorthand for four lines that
load Preflight into `@layer base`, which outranks Classicy. Adding a second
Preflight import next to it does not help, because the shorthand still loads its
own copy into `base`. **Replace** `@import "tailwindcss";` with its granular
form, and move only Preflight:

```css
/* replaces @import "tailwindcss"; */
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(classicy.base.host);
@import "tailwindcss/utilities.css" layer(utilities);
```

These file and layer names follow Tailwind's own Preflight page (tailwindcss.com/docs/preflight).
Its utilities still beat Classicy, which is usually what you want from a
`class="…"` on a Classicy element. Your own `@layer base` styles also still
outrank Classicy, so put any meant only for your markup in `classicy.base.host` too.

`!important` reverses the order: an `!important` declaration in
`classicy.base` would beat an unlayered `!important` one, which is why Classicy
ships none. Inline `style` attributes are unaffected by layers.

Package `exports` map:

| Specifier | Resolves to |
|---|---|
| `@classicy/classicy` | ES/UMD bundle + types |
| `@classicy/classicy/dist/classicy.css` | The stylesheet the bundle injects; link it yourself only under a strict CSP |
| `@classicy/classicy/fonts` | Deprecated no-op kept so existing `import '@classicy/classicy/fonts'` lines keep resolving |
| `@classicy/classicy/dist/*` | Anything in dist (the bundles, `classicy.css`, `types/`; no package's files) |
| `@classicy/classicy/scss/*` | Raw SCSS partials (the Classicy vocabulary: states, layout helpers, classicy-package): `@classicy/classicy/scss/vocabulary` (`$classicy-states`, `classicy-state()`; §4.0.1), `@classicy/classicy/scss/layout` (`classicy-px-rect()`, `classicy-no-select`), `@classicy/classicy/scss/package` (`classicy-package($id)`, §8), `@classicy/classicy/scss/color` (`classicy-tint()`, `classicy-shade()`, `classicy-alpha()`; §8, "Color helpers"), `@classicy/classicy/scss/dither` (`classicy-dither-mask`, `classicy-dither-text()`, `classicy-dither-line()`; §8, "Dither vocabulary") |

`@classicy/appearance-platinum`'s `exports` map (3.0; the core's 2.x
`@classicy/classicy/appearance/platinum` and
`@classicy/classicy/appearance/platinum/scss/*` subpaths are gone):

| Specifier | Resolves to |
|---|---|
| `@classicy/appearance-platinum` | ES/UMD bundle + types (`dist/types/index.d.ts`). Importing it registers Platinum; it also exports `PLATINUM_APPEARANCE_PACKAGE_ID`, `platinumAppearanceHooks`, `platinumSoundPack` and `platinumJson`, none of which the core exports. It peer-depends on `@classicy/classicy` and imports it, so it registers into the host's one copy of the registries |
| `@classicy/appearance-platinum/classicy-platinum.css` | The Platinum package's stylesheet (`dist/classicy-platinum.css`), which the package injects; link it after `classicy.css`, only under a strict CSP |
| `@classicy/appearance-platinum/classicy-platinum.fonts.css` | The Platinum fonts' `@font-face` rules (`dist/classicy-platinum.fonts.css`), which the package writes at runtime; link it after `classicy-platinum.css`, only under a strict CSP. The fonts ship as `dist/assets/*.woff2` |
| `@classicy/appearance-platinum/scss/*` | Platinum's SCSS partials for host `@use`: `mixins` (the `platinum-*` mixins), `scrollbars` (`platinum-scrollbars*`), `assets` (`platinum-root-properties`; the `$` art variables are gone, §5). They `@use` the vocabulary as `pkg:@classicy/classicy/scss/*`, so compile them with Sass's `NodePackageImporter` (in Vite, `css.preprocessorOptions.scss.importers`). `platinum-menu-frame` and `platinum-scrollbars` read knob variables (`--menu-frame-*`, `--scrollbar-thumb-grip-*`) that only `getThemeVars` emits, so include them where the theme's variables are set (§5, "Upgrading: package knobs and the pixel-literal purge (Part H)"). The package stylesheet itself (`platinum.scss` and its `components/` partials) is not for host compilation: it ships compiled, injected by the bundle and as `dist/classicy-platinum.css`, and one of its `url()`s points at an asset outside the published files |

### Minimal app

```tsx
import '@classicy/appearance-platinum' // registers the Platinum look; the core draws no desktop without one
import {
    Classicy,
    ClassicyApp,
    ClassicyWindow,
    ClassicyButton,
    registerClassicyIcons,
} from '@classicy/classicy'
import myIcon from './my-icon.png'

// Register custom icons ONCE, at module scope, before rendering.
export const AppIcons = registerClassicyIcons({ demo: { app: myIcon } })

export default function App() {
    return (
        <Classicy>
            <ClassicyApp id="MyApp.app" name="My App" icon={AppIcons.demo.app}>
                <ClassicyWindow id="main" appId="MyApp.app" title="Hello" defaultWindow>
                    <ClassicyButton>OK</ClassicyButton>
                </ClassicyWindow>
            </ClassicyApp>
        </Classicy>
    )
}
```

### Classicy (the one root tag)

`Classicy` (`Classicy.tsx`, type `ClassicyProps`) is
`ClassicyAppManagerProvider` with `ClassicyDesktop` inside it: mount it once,
with your apps as its children. It takes every prop of both, all optional:
the provider's (below) go to the provider, and the desktop's (`children`,
`startupScreen`, `startupDuration`, `preBootScreen`, `startupLogo`,
`startupWordmark`, `bootScreen`, `controlStrip`, `userName`, `onLogOff`,
`sessionLock`, `className`, `style`; §4) go to the desktop, whose root `#classicyDesktop` takes `className` and
`style`. The two sets share no name. It mounts the desktop in the provider's
own commit, so the lazy-mount hazard (the desktop a tick after the provider)
cannot happen. Both components stay exported (their props as
`ClassicyAppManagerProviderProps` and `ClassicyDesktopProps`); nest them
yourself only when something must sit between them.

```tsx
<Classicy defaultMuted disablePDFViewer controlStrip={{ defaultCollapsed: true }}>
    <MyApp />
</Classicy>
```

### ClassicyAppManagerProvider props (root provider)

All optional, and all accepted by `Classicy` too:

| Prop | Type | Default | Purpose |
|---|---|---|---|
| `gaMeasurementIds` | `string[]` | — | Google Analytics measurement ids |
| `gtmContainerId` | `string` | — | Google Tag Manager container |
| `appName` | `string` | `"classicy"` | Analytics app name; also namespaces the persisted user id (`${appName}_user_id`) |
| `eventPrefix` | `string` | `"classicy_"` | Prefix applied to analytics `track()` event names (not pageview paths) |
| `defaultState` | `DeepPartial<ClassicyStore>` | — | Initial store overrides; applied ONCE, and only when nothing was hydrated from localStorage |
| `defaultFileSystem` | `ClassicyFileSystemTree` | — | Seed file system tree |
| `defaultFileSystemMode` | `"merge" \| "exclusive"` | `"merge"` | How the seed combines with stored state |
| `defaultFileSystemSeedMigrations` | `ClassicyFileSystemSeedMigration[]` | — | Corrections applied to a **returning** visitor's persisted tree (see `ClassicyFileSystemSeedMigrations.ts`), after the core's own `DefaultFSSeedMigrations` (skipped in `"exclusive"` mode). Without an `id` an op runs every boot, kept harmless by its guards (`ifData`, or `ifUrl` on `delete`); with one it runs once per storage key, recorded in `localStorage["<key>:seedMigrations"]`, and a fresh seed records it unrun. Give every `add` an id, or a deleted entry returns on the next boot |
| `disableSimpleText`, `disablePDFViewer`, `disableMoviePlayer`, `disablePictureViewer`, `disableHyperCard`, `disableWebViewer`, `disableCalculator` | `boolean` | `false` | Turn off individual built-in apps. `ClassicyDesktop` also clears what a disabled app saved earlier (Apple-menu entry, icon record, open record; `classicyDisabledDefaultAppCleanup`, `ClassicyDisabledDefaultApps.ts`) unless the app is mounted anyway |
| `defaultMuted` | `boolean` | `false` | Boot with sound off (first mount only; not persisted) |

State persists automatically to `localStorage` under the key
`classicyDesktopState` (debounced 500 ms; a pending write is made at once on
`pagehide` and when the page turns hidden, `flushAppManagerPersistence`).

**One tab at a time.** Every tab of a site shares that saved state and the
file system, each writing its whole copy, so `ClassicyDesktop` lets one tab
use the desktop (`sessionLock`, default `true`; `ClassicySessionLock.ts`,
the Web Locks API, lock and `BroadcastChannel` both named
`classicy-desktop-session`). The first tab to mount holds the session and
is the only one that writes the desktop state, the file system tree, its
journal count and seed-migration record, and delivers to file-system
adapters (`isClassicySessionWritable()`); while the lock's answer is
pending nothing mounts and writes wait, landing once it is granted
(`onClassicySessionOwned`). Another tab draws `ClassicySessionElsewhere`
("This desktop is open in another tab", **Use Here**) and writes nothing;
journal entries made while the answer is pending reach the adapters
(`onChange`) once it is granted, and the journal count is saved then.
Use Here (`takeOverClassicySession()`, a promise) asks the holder over the
channel; the holder answers (`ack`), writes what it has pending
(`onClassicySessionReleasing`, each returning `false` when its write failed)
and, if one failed, refuses (`refused`: it keeps the desktop and the promise
rejects with `ClassicySessionTakeoverError`, `reason: "refused"`, which the
screen reports); else it stops writing, waits up to
`CLASSICY_SESSION_HANDOFF_WAIT_MS` (5 s) for adapter calls still running
(`onClassicySessionHandoff`, `settleClassicyFileSystemAdapterHooks`) and
lets the lock go, and the asking tab reloads holding it. A holder that does
not answer within `CLASSICY_SESSION_ACK_TIMEOUT_MS` (2 s; no channel, a
stuck page) has the lock taken (`steal`), and on seeing it taken stops
writing. A tab still running a release from before 3.11 knows no lock and
keeps writing until it is reloaded. Without the Web Locks API, a refused
lock request (writes then go ahead, held ones first), or
`sessionLock={false}` (Storybook passes it), nothing is locked and every tab
writes, the last write winning, as before.
Because persisted state wins over
`defaultState`, clearing that key resets the desktop.

---

## 2. Core Concepts: Store, Dispatch, Events

Classicy has one global Zustand store (`ClassicyStore`) and one event reducer.
Everything — windows, apps, desktop icons, themes, date/time — is driven by
dispatching `{ type: string, ...payload }` actions.

### Reading state

```tsx
import { useAppManager } from '@classicy/classicy'

// ALWAYS use a selector — subscribing to the whole store causes excess re-renders.
const app = useAppManager((s) => s.System.Manager.Applications.apps['MyApp.app'])
```

Store shape (top level):

```ts
interface ClassicyStore {
    System: {
        Manager: {
            Desktop:      // icons, menus, selectBox, disableBalloonHelp, fsVersion, ...
            Sound:        // volume, labels, disabled[]
            Applications: // apps: Record<appId, app>, fileTypeHandlers, focusedAppId
            Appearance:   // availableThemes, customThemes, activeTheme, alertSound, alertVolume
            DateAndTime:  // dateTime, timeZoneOffset, display flags, bounds
            Boot:         // paradeIcons
            Keyboard:     // app/system/global shortcut registries
        }
    }
}
```

Note: the app slice is `System.Manager.Applications` (not `.App`). Each app is
`{ id, name, icon, windows, open, focused?, data?: Record<string, unknown>, ... }` —
`data` is your app's private state bag, written by your event handler.

`windows` is a `Record<windowId, ClassicyStoreSystemAppWindow>` (exported alias
`ClassicyStoreSystemAppWindows`; each entry's `id` equals its key). Read and
write it through the helpers in `ClassicyAppWindows.ts`, all exported from
`@classicy/classicy`. Read helpers accept `undefined` for a missing app:

```ts
getAppWindow(app, id): ClassicyStoreSystemAppWindow | undefined
listAppWindows(app): ClassicyStoreSystemAppWindow[]        // fresh array, insertion order
hasAppWindow(app, id): boolean
countAppWindows(app): number
setAppWindow(app, window): void                            // upsert by window.id; mutates
removeAppWindow(app, id): boolean                          // mutates
updateAppWindow(app, id, patch | ((w) => void)): window | undefined   // mutates
mostRecentAppWindow(windows): window | undefined           // highest zOrder, first on ties
normalizeClassicyAppWindows(value: unknown): ClassicyStoreSystemAppWindows
migrateClassicyState(state): ClassicyStore                 // idempotent, copy-on-write
```

Never branch on list position: integer-like ids (`"2"`) are enumerated first.

#### Upgrading from 0.x

`windows` was an array in 0.x. Replace `app.windows.find((w) => w.id === id)`
with `getAppWindow(app, id)`, iteration with `listAppWindows(app)`,
`.length` with `countAppWindows(app)`, and `push`/`filter`/`map` writes with
`setAppWindow`/`removeAppWindow`/`updateAppWindow`. Saved state needs no
action: on load, `migrateClassicyState` converts every `windows` array into a
record keyed by `id` (entries without a non-empty string id are dropped; on a
duplicate id the later entry wins; anything else becomes `{}`). The same pass
runs on `mergeClassicyState` results, so a 0.x-shaped `defaultState` still
works. There is no array compatibility shim at runtime: hand-built state set
directly with `useAppManager.setState` must use the record.

### Dispatching

```tsx
import { useAppManagerDispatch } from '@classicy/classicy'

const dispatch = useAppManagerDispatch()
dispatch({ type: 'ClassicyAppOpen', app: { id: 'MyApp.app', name: 'My App', icon } })
```

`dispatch(action, trust?)` routes the action through
`classicyDesktopStateEventReducer` inside an immer `produce`. The optional
second argument is `"trusted"` (default) or `"untrusted"` (see §6).

The same `dispatch` function is also exported at module level (the hook just
returns it) — use the bare import in non-React code such as module-scope
registration, file-system adapters, or engine callbacks.

### Event routing (by `type` prefix, in this exact order)

1. Trust gate — untrusted actions that fail the gate are rejected before any handler runs.
2. `ClassicyWindow*` → window operations (focus, move, resize, collapse, zoom)
3. `ClassicyDesktopIcon*` → icon add/selection/interaction
4. `ClassicyDesktop*` → desktop (menus, themes, backgrounds, balloon help toggle)
5. `ClassicyBootParadeIcon*` → boot parade
6. `ClassicyManagerDateTime*` → date/time manager
7. `ClassicyShortcut*` → keyboard shortcut registry
8. **Registered plugin handlers** — first registered prefix that matches wins
   (insertion order, NOT longest-match; register more specific prefixes first)
9. `ClassicyApp*` → generic app lifecycle (open, close, focus, activate)
10. Otherwise: dev-mode "Unhandled action type" warning.

Add `debug: true` to any action to get a `console.group` dump of before/after
state (non-production only).

Common built-in actions:

| Action | Payload | Effect |
|---|---|---|
| `ClassicyAppOpen` | `{ app: { id, name, icon } }` | Open an app |
| `ClassicyAppClose` | `{ app: { id } }` | Close an app |
| `ClassicyAppFocus` | `{ app: { id } }` | Focus an app (and show it, when hidden) |
| `ClassicyAppHide` | `{ app: { id } }` | Hide an open app (the Application menu's Hide <app>, HIG7 p.127): `apps[id].hidden` (session state: `sanitizeStateForPersistence` drops it, so a reload shows every app; `closeApp` clears it), its `ClassicyApp` container `hidden`, its windows mounted, a portaled modal and its scrim `display: none`; any focus (`focusApp`, `focusWindow`, a window opening, the desktop focusing the Finder: `markAppFocused`) shows it; the next shown app (the most recently focused, Finder last) takes the menu bar. No-op for an extension, a closed app or the last shown app |
| `ClassicyAppHideOthers` | `{ app: { id } }` | Hide every other open app (Hide Others); `id` takes the menu bar |
| `ClassicyAppRequestAttention` | `{ app: { id }, window?: { id } }` | Under the Windows shell (a layout with `taskbar`), the app asks for the user's attention (WIG Ch.10 "Message Notification", p.212; Windows' `FlashWindowEx` with `FLASHW_TRAY`): its window `window.id` when that is an open primary window, else its front (highest-`zOrder`) open primary window, a minimized one included, gets the session-only `attention` flag, so its taskbar button flashes (`classicyTaskbarTaskAttention`) until the app is activated (any focus of the app clears every window's flag; a closed window's is cleared; `sanitizeStateForPersistence` strips it). A no-op for the focused app, a closed app, an app with no primary window, and under every package without a taskbar. Not on the untrusted allowlist. `ClassicyWindowOpen` raises it itself for a modal opened in the background (its `background`) |
| `ClassicyAppShowAll` | `{}` | Show every hidden app (Show All) |
| `ClassicyAppRememberFileDialogFolder` | `{ app: { id }, volumeId: string, path: string[] }` | Where the app's file dialog was left (`ClassicyFileDialog` dispatches it as it closes): `apps[id].session.fileDialog`. Session state: kept when the app quits, dropped by `sanitizeStateForPersistence`; a malformed payload or an app not loaded changes nothing |
| `ClassicyAppRememberTab` | `{ app: { id }, tabs: string, index: number }` | The tab a strip last showed (`useClassicySessionTab`): `apps[id].session.tabs[tabs]`, a whole number from 0. Session state, as above |
| `ClassicyWindowOpen` | `{ app: { id }, window: { id, size, minimumSize, position?, autoPosition?, menuBar?, windowType?, collapsable?, modal?, background? } }` | Register (or reopen) a window. A new window opens at `position` as given, `[0, 0]` included. With no `position`, or with `autoPosition: true`, it is cascaded instead: `[30 + 10·n, 30 + 10·n]`, n being the app's window count. An existing window keeps its stored position. `ClassicyWindow` always passes a position (its `initialPosition`, default `[110, 110]`), so it never cascades. `background: true` on a `modal` (which `ClassicyWindow` sends under the Windows shell for a modal an inactive app opens while the user is not interacting with the page, `classicyModalOpensInBackground`) opens it without focus and raises `ClassicyAppRequestAttention` for its app instead, when that succeeds (the shell, an app other than the focused one, a primary window with a button to flash); otherwise it opens focused as always |
| `ClassicyWindowFocus` | `{ app: { id }, window: { id } }` | Focus a window |
| `ClassicyWindowSetScroll` | `{ app: { id }, window: { id }, scroll?: [number, number], caret?: number }` | Record a window's view state on its record (`scroll`, its scroll area's `[scrollLeft, scrollTop]`; `caret`, a document's caret offset), only under a package's `layout.window.restoreViewState` (§8; Windows 98) and only finite, non-negative values (the caret a whole number); otherwise a no-op, so Platinum's and System 7's records never gain the fields. Kept by `sanitizeStateForPersistence`; on the guarded `ClassicyWindow*` floor. Dispatched by `useClassicyWindowViewState`'s callbacks |
| `ClassicyDesktopChangeTheme` | `{ activeTheme: "<themeId>" }` | Switch theme (the active package's loaded built-ins, then its defaults and presets, then custom themes, then other packages' built-ins) |
| `ClassicyDesktopChangeAppearancePackage` | `{ packageId: string }` | Switch the active Appearance Package (`System.Manager.Appearance.packageId`, persisted, default `"platinum"`); activates a copy of the package's default theme unless the active theme already belongs to it (`theme.package`). An unregistered id is a logged no-op; untrusted dispatches never reach it (`ClassicyDesktop*` floor) |
| `ClassicyDesktopChangeColor` | `{ colorKey, index?, color }` or `{ family, key, color }` | Set one theme color, or one of the active package's own colors (forks a built-in into "Custom"; see §8, "Package color families") |
| `ClassicyDesktopChangeMetric` | `{ metricKey, value }` or `{ family, key, value }` | Set one core layout metric, or one knob of the active package (forks a built-in into "Custom"; see §8) |
| `ClassicyDesktopChangeAppearanceOption` | `{ path, value }` | Set one other theme value by allowlisted dotted path, e.g. `"sound.pack"` (forks a built-in into "Custom"; see §8) |
| `ClassicyDesktopChangeFont` | `{ fontType, font }` or `{ family, font }` | Set a core typography family (`ui`, `body`, `header`, `mono`, `digital`, `uiSmall`), or the stack of a package font the active theme holds (`typography.families`; forks a built-in into "Custom"; see §8, "Package font families") |
| `ClassicyDesktopChangeFontSize` | `{ fontType, fontSize }` or `{ family, fontSize }` | Set a core typography size, or a package font's size, 8–72 px (refused with a warning otherwise) |
| `ClassicyDesktopLoadThemes` | `{ availableThemes: ClassicyTheme[] }` | Replace the theme list. Each entry is validated against `ClassicyThemeSchema` like an import (`readClassicyLoadedThemes`; see §8 "Theme files"): missing metric groups are filled, a missing `package` becomes `"platinum"`, undeclared keys are stripped and a registered wallpaper is held by its filename. An invalid entry (a font size outside 8–72, a bad color, an unsafe `backgroundImage`, a non-object) is dropped with a `ClassicyDesktopManager` warning naming its id or index and its first issue; if no entry is valid, the list is left unchanged (one more warning). A theme for an unregistered package is kept |
| `ClassicyDesktopImportTheme` | `{ theme: ClassicyTheme }` | Add a (schema-validated) theme to `customThemes` with a fresh id and activate it. A theme whose `package` is not registered (Platinum included: no package counts as installed until it registers) is refused with a `ClassicyAppearance` warning and `Desktop.errorDialog` `{ title: "Appearance", message }` (see §8 "Theme files") |
| `ClassicyDesktopChangeBackground` | `{ backgroundImage }` | Set wallpaper; a registered wallpaper (its filename, `<package>\|<file>` or its source) is stored by filename when it is the theme's package's, or Platinum's and the theme's package has no file of that name, else as `<package>\|<file>` (`portableClassicyWallpaper(value, theme.package)`; never decided by the active package). A relative or unknown value renders no image; the Desktop tab's Picture field accepts only absolute http(s) URLs (`isClassicyBackgroundPictureUrl`) |
| `ClassicyDesktopSetBalloonHelp` | `{ disableBalloonHelp: boolean }` | Toggle balloon help globally |
| `ClassicyDesktopSetDoubleClickTitleToCollapse` | `{ doubleClickTitleToCollapse: boolean }` | Toggle whether double-clicking a window's title bar collapses it (`System.Manager.Desktop.doubleClickTitleToCollapse`, default `true`; the Appearance control panel's checkbox) |
| `ClassicyDesktopChangeAlertSound` | `{ alertSound: string }` | Set the default alert sound (a `ClassicyAlert*` key) |
| `ClassicyDesktopChangeAlertVolume` | `{ alertVolume: number }` | Set the alert level, 0–100 (clamped, rounded; non-finite ignored) |

Helper functions (exported, callable inside custom handlers): `openApp`,
`closeApp`, `focusApp` / `activateApp`, `deFocusApps`, `focusWindow`,
`loadApp`, `getDefaultAppForFileType`, `pickSuccessorApp`,
`dispatchToPlugin(ds, prefix, action)` (cross-app orchestration without a
direct import; it carries no trust and always reduces as **trusted**, so never
use it for work done on behalf of an untrusted action: reduce that through
`classicyDesktopStateEventReducer(ds, next, trust)` instead). Payload
type-guard predicates (`hasApp`, `hasWindow`, `hasPath`, `hasUrl`, …) are
exported from the action-predicates module.

---

## 3. Building an App

### ClassicyApp (app container)

```tsx
<ClassicyApp
    id="TV.app"                      // unique app id (".app" suffix is convention)
    name="TV"
    icon={AppIcons.demo.app}
    defaultWindow="main"             // window id to open on launch
    showDesktopIcon={false}          // default true — desktop icon on/off
    showInApplicationsFolder={true}  // default true — listing in the derived Applications folder
    showInQuickLaunch                // default false — a Quick Launch button (Windows 98's taskbar)
    desktopIconBalloonHelp="Double-click to watch TV."
    contextMenu={[{ id: 'about', title: 'About TV…' }]}
>
    {/* ClassicyWindow children */}
</ClassicyApp>
```

Full props:

| Prop | Type | Default | Notes |
|---|---|---|---|
| `id` | `string` | — | **required** |
| `name` | `string` | — | **required**. The app's **internal** name, and its display name unless the active Appearance Package overrides it (§8, "App display overrides"). It keys `ClassicyApp${name}OpenFile`/`CloseFile` and every store record, so it never changes with the package |
| `icon` | `string` | — | **required** (URL/data URI). The app's own icon, stored on its records; a package's `apps[id].icon` is shown in its place but never stored |
| `defaultWindow` | `string` | — | window id opened on launch |
| `restoreWindowFocus` | `boolean` | `true` | when the app is focused with no window focused, raise its most recent window (else `defaultWindow`); Finder turns it off so the desktop stays active |
| `showDesktopIcon` | `boolean` | `true` | ignored for extensions (they never get icons) |
| `showInApplicationsFolder` | `boolean` | `true` | independent of `showDesktopIcon` |
| `showInQuickLaunch` | `boolean` | `false` | a button for the app on the Windows shell's Quick Launch toolbar while it is mounted (plan 0020-w98 E1): a runtime mark (`ClassicyQuickLaunchApps.internal.ts`), stored nowhere, read only by the taskbar, which only a layout with `taskbar` (Windows 98) mounts; ignored for extensions |
| `desktopIconBalloonHelp` | `string \| ClassicyIconBalloonHelp` | — | stored on the icon record as given; an untitled balloon is titled at render with the name the icon shows. Omitted, the icon shows the package's `apps[id].description`, else the manifest `description`, resolved at render |
| `addSystemMenu` | `boolean` | — | contribute to the system menu |
| `extension` | `boolean` | — | background app: no windows UI affordances, no icons |
| `globalShortcuts` | `{ shortcut, event, eventData? }[]` | — | honored only for extensions |
| `bootIcon` | `boolean \| string` | — | show in the boot icon parade (string = custom icon) |
| `debug` | `boolean` | `false` | |
| `handlesFileTypes` | `ClassicyFileSystemEntryFileType[]` | — | register as a file-type handler |
| `handlesOwnFiles` | `boolean` | `false` | |
| `contextMenu` | `ClassicyMenuItem[]` | — | app-level right-click menu |
| `noDesktopIcon`, `inApplicationsFolder` | `boolean` | — | **deprecated** aliases; note `noDesktopIcon` alone no longer hides the app from Applications |

Menu/lifecycle hooks for app authors: `useClassicyWindowClose`,
`useClassicyAboutMenu`, `useClassicyHelpMenu`, `useClassicyEditMenu`, plus
menu-item helpers `quitAppHelper`, `quitMenuItemHelper`,
`closeWindowMenuItemHelper`, `closeAllWindowsMenuItemHelper`.
`ClassicyAppIdContext` provides the current app id to descendants.

`useClassicyHelpMenu(appId, items)` (`items` memoized) publishes `items` as
`Desktop.helpMenu[appId]` (`ClassicyDesktopHelpMenuAdd`, removed on unmount by
`ClassicyDesktopHelpMenuRemove`). The one Help menu shows them for the
focused app after the system's items and a divider: the screen bar's
`help-menu` in every package, and, under a taskbar, the Help menu at the end
of each of the app's window bars. They are never hoisted into the Apple menu,
and their chords are claimed in the system scope, as before. A top-level
Help menu in an app's `appMenu` merges into the same menu after them (§4.5,
`ClassicyDesktopMenuBar`), so both ways of publishing help end in one menu.

Text your app draws that names the app (a window title, a proxy icon, an
"Open … Control Panel" item) reads `useClassicyAppIdentity(id, { name, icon })`
(§8, "App display overrides"), never the `name` prop directly; action types,
paths, record lookups and analytics keep the prop.

### App manifest registration — `registerApp`

If your app needs custom state or actions, register a manifest **at module
load** (side-effect import, before rendering):

```ts
import { registerApp } from '@classicy/classicy'
import { z } from 'zod'

export const TVDataSchema = z.looseObject({
    channel: z.number().optional().describe('Currently tuned channel.'),
    muted: z.boolean().optional().describe('Whether TV audio is muted.'),
})
export type TVData = z.infer<typeof TVDataSchema>

registerApp({
    id: 'TV.app',
    description: 'Watches television.',
    prefix: 'ClassicyAppTV',          // action-type prefix routed to `handler`
    handler: tvEventHandler,          // (ds: ClassicyStore, action) => ClassicyStore
    actions: {
        ClassicyAppTVTune: {
            description: 'Tune to a channel.',
            params: z.object({ channel: z.number().int().min(2).max(99) }),
            scriptable: true,         // expose to HyperCard stack scripts (see §6)
        },
    },
    state: TVDataSchema,
})
```

Rules (enforced/warned by the kernel):

- `prefix` and `handler` must be provided **together**; supplying only one
  registers no routing and warns in dev.
- `state` MUST be a `z.looseObject` — the kernel writes undeclared keys (e.g.
  `openFiles` queues) into `apps[id].data`. Top-level fields should be
  `.optional()` (data is empty before the first action). `.describe()` text
  powers balloon help via `describeAppState`.
- Re-registering the same `id` merges **additively**: new prefix+handler pairs
  append (duplicate prefix is a no-op), `actions` merge first-wins, the first
  `state` schema wins (a different second schema warns).
- `scriptable: true` auto-adds the action type to the untrusted allowlist and
  validates script-authored args against `params` before dispatch.
- Dev builds validate `apps[id].data` against the schema after each routed
  action — **warn-only**, never rejects.
- **Opening files from Finder.** Declare `<prefix>OpenFile` (e.g.
  `ClassicyAppTVOpenFile`) in `actions` and Finder's open-with reaches your
  reducer's own case with `{ app: { id }, path }`
  (`routeClassicyAppOpenFile`, `ClassicyAppOpenFileRouting.ts`), reduced by the
  kernel under the trust Finder's own action arrived with. (The dev-mode state
  check above runs for the action that reached Finder, not for the routed
  open.) Without that declaration, or when the kernel would route the type
  elsewhere (another app's earlier, shorter prefix, or a built-in route such
  as `ClassicyDesktop*`), the generic handler queues the path on
  `data.openFiles` and opens the app, as before. Every hand-off Finder makes
  for an open (the routed open, its own generic open, the legacy QuickTime
  document, a URL shortcut's `ClassicyDesktopOpenUrl`) clears the same trust
  check a dispatch of that type would (§6).
- **Handlers get the trust.** The kernel always passes a plugin handler the
  trust it reduced the action under, as the third `AppEventHandler` argument,
  normalized to `"trusted"` or `"untrusted"` (a garbage value arrives as
  `"untrusted"`; `dispatchToPlugin` passes `"trusted"`). A handler that
  reduces a further action on the action's behalf must forward it: pass the
  value it received, or `classicyActionTrustOf(trust)` when the handler may
  be called directly without one, since the reducer's own `"trusted"` default
  would upgrade a missing trust. A handler that never forwards may declare
  only `(ds, action)`.
- **Documents File ▸ New makes** (`creates`, optional; WIG Ch.10 "Supporting
  Creation", pp.199-200, the ShellNew entry): `{ fileType, typeName,
  extension?, data? }[]`, each validated by `ClassicyAppCreatesEntrySchema`
  (`fileType` the made file's `_type`; `typeName` 1–40 characters, title
  case, no surrounding spaces and none of `\ / : * ? " < > |`; `extension` 1–8
  letters or digits, without its dot; `data` the new file's `_data`) and
  dropped with a warning when it fails. Under `layout.finder.commands`
  "windows", Finder's and the desktop's New ▸ list Folder, a separator,
  then every mounted app's types by name (`listClassicyCreatableFileTypes`),
  each making "New <typeName>[.extension]", numbered "(2)"… on a clash, and
  starting its name's edit. Re-registering adds the types not listed yet
  (first wins, by `fileType` and `typeName`). SimpleText declares `{
  fileType: "text_file", typeName: "Text Document", extension: "txt" }`
  (Windows 98's New ▸ Text Document); a package without the key lists none.
- **Verbs on its files' menus** (`verbs`, optional; WIG Ch.10 "Registering
  Commands", pp.200-201, a type's Shell verbs): `{ id, title, action,
  accessKey? }[]`, each validated by `ClassicyAppVerbEntrySchema` (`id` a
  language-independent name, a letter then up to 31 letters, digits, `_` or
  `-`, unique within the app; `title` 1–40 characters, no surrounding
  spaces; `action` an action type the app's own reducer handles; `accessKey`
  one letter or digit of the title) and dropped with a warning when it
  fails. Under `layout.finder.commands` "windows", Finder lists the verbs of
  the app `fileTypeHandlers` names for an item's type, while that app is
  mounted, after Open on the item's menu (in a folder window and on a
  desktop file), and runs one by dispatching `{ type: action, app: { id },
  path }`, trusted, for each selected item of a type that app handles; the
  app's reducer does the rest (opening its window, if it needs one). None
  for a folder or drive. Re-registering adds the verbs whose `id` is not
  listed yet (first wins). No bundled app declares one (Classicy has no
  printing, the WIG's example verb); a package without the key lists none.

Open-with exports (`ClassicyAppOpenFileRouting.ts`, `ClassicyAppManager.ts`):

| Function | Signature | Use |
|---|---|---|
| `routeClassicyAppOpenFile` | `(ds, { id, name }, path, trust) => ClassicyStore` | open `path` in an app from inside a reducer; `trust` is required, and a missing one (untyped caller) counts as untrusted |
| `resolveClassicyAppOpenFileType` | `(appId) => string \| undefined` | the declared `<prefix>OpenFile` the kernel routes to `appId`'s own prefix, or `undefined` for the generic path |
| `classicyGenericOpenFileType` | `(name) => string` | `` `ClassicyApp${name}OpenFile` ``, verbatim from the internal record name (K-D9) |
| `findAppEventHandlerPrefix` | `(actionType) => string \| undefined` | the plugin prefix the kernel routes a type to; `undefined` when none matches or a built-in route takes it |

Read-side helpers:

| Function | Signature | Use |
|---|---|---|
| `getAppManifest` | `(appId) => ClassicyAppManifest \| undefined` | |
| `listAppManifests` | `() => ClassicyAppManifest[]` | |
| `listScriptableActions` | `() => ClassicyScriptableAction[]` | actions exposed to stack scripts |
| `describeAppAction` | `(appId, type) => { title, content } \| undefined` | balloon-ready copy |
| `describeAppState` | `(appId, "dot.path") => { title, content } \| undefined` | field docs from `.describe()` |
| `parseAppData<T>` | `(appId, raw) => T \| undefined` | typed guard for `apps[id].data`; `undefined` on failure — use `parseAppData<TVData>(id, raw) ?? {}` |
| `listClassicyCreatableFileTypes` | `(appIds?: ReadonlySet<string>) => ClassicyCreatableFileType[]` | every registered app's `creates` entries (or only `appIds`'), with their `appId`, sorted by type name without case, a type name two apps declare listed once (the first registered's) |
| `listClassicyAppVerbs` | `(appId) => ClassicyAppVerbEntry[]` | the verbs `appId` registered (`verbs`), in registration order, each frozen; empty when it registered none |

Deprecated but still working: `registerAppEventHandler(prefix, handler)`
(routing only — no manifest, so no balloon help / script discovery / dev
validation) and `registerClassicyUntrustedActionAllowlist(type)` (prefer
`scriptable: true`; still valid for host-reviewed custom effect types with no
manifest).

---

## 4. UI Component Reference

All components are exported from the package root. Shared types used
throughout:

- `ClassicyControlLabelSize = "small" | "medium" | "large"`
- `ClassicyLabelPosition = "above" | "left" | "right" | "below"`
- `ClassicyMenuItem = { id, title?, image?, imageAlt?, icon?, disabled?, checked?, mark?, isDefault?, accessKey?, keyboardShortcut?, event?, eventData?, confirms?, onClickFunc?, menuChildren?, part?, balloon?, ... }` (`balloon` is `{ title?, content, position?, disabledContent? }`: a balloon beside the item while balloons are on, or, under the package's `layout.menu.itemHelp` `"statusBar"` (Windows 98; WIG Ch.12 "Status Bar Messages", pp.276-277), no balloon and `content` as the menus' status text while the item is highlighted, `disabledContent` in its place while the item is disabled (its reason, "Guidelines for Writing Status Bar Messages", p.278), shown by a `ClassicyPlacard` with `menuStatus` (§4.4, §4.5); `accessKey` is the item's access key, one character, read only under the package's `layout.menu.accessKeys` (Windows 98; under Platinum and System 7, which declare none, it is inert: nothing drawn, named or taken), its first match in the title (the key's own case first) wrapped in `<span data-classicy-part="access-key">` (in one `<span>` holding the whole title, so a flex row keeps its spaces), typed to choose the item or, on a bar's title, with Alt to open its menu ("Menu keyboard and press tracking", §4.5), and announced as the item's `aria-keyshortcuts` (`Alt+F` on a bar's title, `O` in a menu); under the package's `layout.menu.accessKeys` `"auto"` an item without one takes the first free character of its title, `""` opting it out; two items of one menu sharing a key (explicit ones) log a development `"Menu"` warning, once per set (`warnClassicyDuplicateAccessKeys`); the bundled apps' menus give Windows 98's letters through `useClassicyBundledAccessKeys()` (`Keyboard/ClassicyAccessKeys.internal.tsx`: the key while the package declares `layout.menu.accessKeys`, else `undefined`, so Platinum's and System 7's menus carry, draw and store none; File F, Edit E, View V, Help H, Special S; About A, New N, Open… O, Close and Close Window C, Save S, Save As… A, Undo U, Cut t, Copy C, Paste P, Clear l, Select All A, Delete D, Next N, Back B, Format o; Quit `""`, unmarked; WIG Appendix B Table B.5, read against Windows 98 SE's own menus); an empty `menuChildren` is a plain item unless the package's `layout.menu.emptySubmenus` is `"placeholder"`, which gives it a submenu of one dimmed "(Empty)" item, id `<id>_empty`, with no access key; `imageAlt` is the `image`'s alt text, defaulting to `title`, for an item drawn as its image alone, as the menu bar's Apple menu is (`"Apple"`) and its Help menu is when the active package registers the `helpMenuTitle` system art; an item with no `title` carries `imageAlt` as the `title` of its analytics events; `part` renders as the item's `data-classicy-part`, never a DOM `part` attribute; an item with `checked` set, `true`, `false` or `"mixed"`, renders as `role="menuitemcheckbox"` with that `aria-checked`, every other item as `role="menuitem"`, so query checkable items by `menuitemcheckbox`; `mark` (default `"check"`) makes a checkable item an option button with `"bullet"`, one choice of an interdependent group: `role="menuitemradio"` with `aria-checked` `true` or `false` (`"mixed"` reads as unchecked there, ARIA 1.2 allowing it on a check box alone) and its gutter span carrying `classicyMenuItemBullet` beside `classicyMenuItemCheck`, so a package draws the Windows Interface Guidelines' round bullet there (WIG Ch.7 "Types of Menu Items" (p.108), Figure 7.5 "Option Button") while Platinum and System 7, keyed on `.classicyMenuItemCheck.checked`, draw their check mark for either kind; `isDefault: true` marks the menu's default item, the command a double-click on the selection runs, emitted as the `default` state class on the item's `<li>`, which the WIG draws in bold (Ch.7 "Types of Menu Items" (pp.108–109), Figure 7.5 "Default Item"; Ch.13 "Font and Size" (p.311)) and Platinum and System 7 read not at all. Finder's View as Icons / View as List are a `"bullet"` group, and the Trash icon's Open is its menu's default item)
- `ClassicyMenuItem.confirms`: the item only asks first, its command showing a warning alert whose button runs it (the Special menu's Empty Trash and Reset PRAM, the Trash icon's Empty Trash; give the title without an ellipsis). `ClassicyMenu` appends "…" to its title (`withClassicyConfirmEllipsis(items, ellipsis)`, exported: Platinum and System 7 read "Empty Trash…" and "Reset PRAM…" byte for byte), unless the package's `layout.menu.confirmEllipsis` is `false` (Windows 98: WIG Ch.7 "Types of Menu Items", pp.107-108, no ellipsis for a command that only confirms; the audit's 1.13; §8).
- `ClassicyIconBalloonHelp = { title?, content, position?, delay? }`

### 4.0 HTML element ⇄ Classicy component map

Inside a Classicy desktop, always prefer the Platinum-styled component over
the raw HTML element it replaces — the component brings theming (CSS
variables), UI sounds, balloon help, keyboard behavior, and store integration
for free. When you would reach for one of these elements, use the component
instead:

| Instead of raw HTML… | Use | Notes |
|---|---|---|
| `<a>` | `ClassicyLink` | renders a real `<a>`; routes clicks through `ClassicyDesktopOpenUrl` with a `disposition` prop (§13); also takes `event`/`eventData` for internal actions |
| `<button>` | `ClassicyButton` | renders a real `<button>`. Latching/toggle/radio/popup buttons: `ClassicyBevelButton` |
| `<input type="checkbox">` | `ClassicyCheckbox` | button-shaped checkbox: `ClassicyBevelButton mode="toggle"` |
| `<input type="radio">` | `ClassicyRadioInput` | one component renders the whole group |
| `<input>` (text, password, email, url, …) | `ClassicyInput` | the `type` prop passes through to the native `<input>` |
| `<input type="number">` | `ClassicySpinner` | `ClassicyLittleArrows` is the bare stepper without the field |
| `<input type="range">` | `ClassicySlider` | |
| `<input type="file">` | `ClassicyFileInput` | inline control (host files); to pick from the Classicy file system use `ClassicyFileOpenDialog` / `ClassicyFileSaveDialog` |
| `<input type="date">` | `ClassicyDatePicker` | |
| `<input type="time">` | `ClassicyTimePicker` | |
| `<input type="color">` | `ClassicyColorPicker` | swatch control that opens `ClassicyColorPickerDialog` |
| `<textarea>` | `ClassicyTextEditor` | renders a real `<textarea>`; markdown/rich editing: `ClassicyRichTextEditor` |
| `<select>` / `<option>` | `ClassicyPopUpMenu` | ARIA combobox + listbox (no native `<select>` under the hood); single-select |
| `<select multiple>` / `<select size>` | `ClassicyListBox` | Platinum List Manager scrolling list; `selectionMode "single" \| "multi"` with ⌘-toggle / Shift-range |
| `<datalist>` (combobox/autocomplete) | `ClassicyComboBox` | editable field + pop-up arrow; filters as you type (`startsWith` \| `contains` \| off), grouped entries supported, `freeText` off = may only hold an option label |
| `<optgroup>` | `ClassicyPopUpMenu` | pass `{ groupLabel, options }` entries in `options` — titled, non-selectable groups |
| `<form>` | `ClassicyForm` | real `<form>`; navigation always prevented, HIG row/dialog layout; `ClassicyFormButtonRow` is the right-aligned Cancel/OK row |
| `<label>` | `ClassicyControlLabel` | |
| `<fieldset>` / `<legend>` | `ClassicyControlGroup` | renders a real `<fieldset>` + `<legend>` |
| `<hr>` | `ClassicySeparator` | renders a real `<hr>`; also vertical |
| `<table>` (interactive data table) | `ClassicyTable` | Platinum list view: sortable/resizable columns, Mac selection conventions; purely presentational tables can stay raw `<table>` styled with theme variables |
| `<progress>` | `ClassicyProgressBar` | adds indeterminate barber-pole / chasing arrows |
| `<meter>` | `ClassicyMeter` | native gauge semantics (`low`/`high`/`optimum` zones), themed; optional LED `segments` |
| `<output>` | `ClassicyOutput` | renders a real `<output>`; `plain` static text or `inset` result well |
| `<kbd>` | `ClassicyKbd` | renders a real `<kbd>`; takes a `shortcut` string in `parseKeyboardShortcut` syntax; `inline` glyph run (what menu items render) or `keycaps` |
| `<details>` / `<summary>` | `ClassicyDisclosure` | `ClassicyTriangle` is the bare disclosure marker |
| nested `<ul>` / `<li>` (interactive) | `ClassicyTree` | for plain static lists keep raw `<ul>` / `<ol>` |
| `<dialog>` (modal) / `window.alert()` | `ClassicyAlert` | app-specific modal dialogs: `ClassicyWindow modal`; About boxes: `ClassicyAboutWindow` |
| `<dialog>` (non-modal) | `ClassicyWindow` | |
| `<menu>` / the old `contextmenu` attribute | `ClassicyMenu`, `ClassicyContextualMenuTarget` | menu-bar items: `ClassicyMenuBarExtension` |
| `title` attribute (tooltip) | `ClassicyBalloonHelp` | |
| `<video>` / `<audio>` | `QuickTimeVideoEmbed` | `type: "video" \| "audio"` |
| `<img>` (droppable image slot) | `ClassicyImageWell` | plain static images: keep raw `<img>` |
| `<img>` + caption (icon with label) | `ClassicyIcon` / `ClassicyDesktopIcon` | |
| `<nav>` (top-level chrome) | `ClassicyDesktopMenuBar` | mounted automatically by `ClassicyDesktop` |
| a `<div>` with `overflow: auto` (a scrolling region) | `ClassicyScrollArea` | the content scrolls natively; Classicy draws the bars (the package's look, in every browser). A raw scroller still gets the package's native-bar styling where the browser allows it (Platinum: WebKit and Chromium only) |

**Classicy-only components with no HTML counterpart** (the desktop metaphor —
there is no raw element to replace): `ClassicyDesktop`, `ClassicyApp`,
`ClassicyWindowFrame`, `ClassicyTabs` (the ARIA `role="tablist"` pattern),
`ClassicySplitView` (nearest ancestor is the obsolete `<frameset>`),
`ClassicyButtonToolbar` / `ClassicyButtonToolbarGroup` (`role="toolbar"`),
`ClassicyPlacard`, `ClassicyPager`, `ClassicyAssistant`,
`ClassicyCrashScreen`, `ClassicyFileBrowser`, `ClassicyBoot` /
`ClassicyStartupScreen`, and the screen savers.

**HTML with no Classicy equivalent** — use the raw element, styled with the
theme CSS variables (§8) so it follows theme changes:

- `<canvas>`, `<svg>`
- `<iframe>` — the Web Viewer is a built-in app, not an embeddable component
- Prose & sectioning: `<h1>`–`<h6>`, `<p>`, `<blockquote>`, `<pre>` / `<code>`, plain `<ul>` / `<ol>`, `<header>` / `<footer>` / `<section>` / `<article>` / `<aside>`

### 4.0.1 Vocabulary: state classes, part attributes, passthrough, layers

The class names and attributes below are the stable contract for styling
Classicy from outside (host CSS, appearance packages, end-to-end tests). They
are generated from `src/Appearance/vocabulary/ClassicyVocabulary.json` into
`ClassicyVocabulary.ts` and `_vocabulary.scss`; never hand-edit those two.

**State classes.** State is one of 16 bare classes set *beside* the
component's root class, never folded into a longer class name and never in a
`data-state` attribute (Classicy emits no `data-state` anywhere):

`active` `inactive` `disabled` `selected` `pressed` `focused` `hover`
`collapsed` `open` `dragging` `error` `default` `checked` `mixed` `expanded`
`fits`

```css
.classicyButton.pressed { … }           /* not .classicyButtonPressed */
.classicyWindow.active { … }            /* .inactive, .collapsed, .dragging, .expanded */
.classicyBevelButton.checked.pressed { … }
```

| Component (root class) | States it sets |
|---|---|
| `ClassicyWindow` (`classicyWindow`; its contents get `collapsed` too) | `active`, `inactive`, `collapsed` (shaded: WindowShade, the store's `collapsed` under every layout but `window.collapse: "minimize"`, where a minimized window carries none and is marked `classicyWindowMinimized` instead, §4.1), `dragging`, `expanded` (zoomed: the store's `zoomed`; the zoom's geometry stays inline, so no base rule reads it. Windows 98 shows Restore in place of Maximize on it, WIG Ch.6 "Maximizing Windows"; Platinum and System 7 read it not at all. Under `window.zoom: "maximize"` a zoomed window is maximized and also carries the part class `classicyWindowMaximized`, §4.1). Under `window.frameEdges: "resize"` a window whose frame sizes it carries the part class `classicyWindowSizingBorder` and draws eight corner arms, `classicyWindowFrameCorner` with `classicyWindowFrameCorner-<corner>-<h\|v>` (§4.1, "Frame-edge sizing"); no other layout emits either |
| `ClassicyWindowTitleBar` (none on its root) | its close box (`classicyWindowCloseBox`): `disabled` while `closeDisabled` draws it unavailable (with `aria-disabled="true"`; under `layout.dialog.caption: "titled"`, a modal that cannot close); its zoom and collapse boxes (`classicyWindowZoomBox`, `classicyWindowCollapseBox`): `disabled` while `zoomDisabled` or `collapseDisabled` draws one unavailable (under `layout.window.zoom: "maximize"`, the box a primary window lacks beside the one it has); only Windows 98 draws them (embossed, never pressed); its help box (`classicyWindowHelpBox`, in a `data-classicy-control="help"` wrapper, drawn only for `onHelp`: Windows' "?" caption button, which only Windows 98 draws) has no state |
| `ClassicyButton` | `default` (`isDefault`), `pressed` (`depressed`) |
| `ClassicyBevelButton` | `checked`, `pressed`, `mixed`, `disabled`, `open` (its menu or panel is showing) |
| `ClassicyCheckbox`, `ClassicyRadioInput` | `checked`, `mixed`, `disabled`, `default` |
| `ClassicyPlacard` | `pressed` (also while its menu is open), `disabled` |
| `ClassicyImageWell` | `selected`, `disabled` |
| `ClassicyIcon` | `selected`, `dragging`, `inactive` (while the window it is drawn in is not the active one, as below) |
| `ClassicyDesktopIcon` | `selected`, `open` (its app is open, or its folder is open in a Finder window), `dragging` |
| `ClassicyControlStrip` | `collapsed`, `dragging` |
| `ClassicyTaskbar` (none on its root) | its Start button (`classicyTaskbarStart`): `open` (the Start menu is open); each window button (`classicyTaskbarTask`): `active` (the active window's, or its app's front window under the app's dialog or palette), `collapsed` (its window is collapsed: minimized under a layout that minimizes), `pressed` (a press held on it), and the part class `classicyTaskbarTaskAttention` while its window asks for attention (`ClassicyAppRequestAttention`; never on the active button); each notification icon (`classicyTaskbarTrayIcon`): `open` (its module's surface is open) |
| `ClassicyMenu` items | `disabled`, `open`, `default` (the item's `isDefault`: the command a double-click runs, which Windows 98 draws bold, such as the window pop-up menu's Close, §4.1; Platinum and System 7 read it not at all) |
| `ClassicyMenu`'s root list (a menu bar's, a contextual menu's, a pop-up bevel button's: the one `<ul>` straight inside its `.classicyMenuWrapper` that a root menu draws) | `focused` while the keyboard, not the pointer, last moved the tree's tracked item (an arrow key, Home, End, a typed letter, F10), until the pointer moves; only under the package's `layout.menu.keys` `"windows"` (Windows 98: Platinum's and System 7's menus take no keyboard navigation and never carry it); select it as `:where(.classicyMenuWrapper > .focused)`. Windows 98 draws the keyboard's item from `:focus-visible` (the Hilight band); under `focused` an item under a resting pointer drops its hover highlight (the base sheet's rule, and Windows 98's own), and Windows 98's rule that tracks the pointer's item alone stands down, so one item is tracked at a time. A menu used with the pointer alone never carries it |
| `ClassicyTabs` tab buttons and their wrappers (`classicyTabButtonWrapper`); `ClassicyListBox` options, `ClassicyTree` nodes, `ClassicyTable` rows and sorted column header, Finder list rows, color picker crayons and modes | `selected` (plus `disabled` where an item can be disabled) |
| `ClassicyTree` (`classicyTree`), `ClassicyTable` (`classicyTableContainer`, the Finder's list included), `ClassicyListBox` (`classicyListBox`) | `inactive` while the window it is drawn in is not the active one (`ClassicyWindowActiveContext`, as `ClassicyScrollArea` reads it; outside a window, never): the tree adds it to its root, a table with `scrollable={false}` to its container, and a scrolling table's or a list box's root is its `ClassicyScrollArea`'s, which carries it already. Windows 98 draws a tree's, a list view's and the Finder's selections in ButtonFace under WindowText there, its icons unblended and with no focus rectangle (comctl32's TVS_/LVS_SHOWSELALWAYS; WIG Ch.13 "Highlighting", p.318), and keeps a list box's Hilight (user32's LISTBOX); Platinum and System 7 read it on none of these roots |
| `ClassicyTable` rows (Finder list rows included) | `focused` on the one focus row, the keyboard cursor: the row last clicked or arrowed to while it is listed, else the first selected row, else the first row; carried whether or not the list has focus, so a package rings it under the container's `:focus` (Windows 98's dotted focus rectangle; Platinum and System 7 read it not at all) |
| `ClassicyPopUpMenu` | `open`, `disabled`; while it is open, its label's root (`classicyControlLabelHolder`) and its indicator (`classicyPopUpMenuIndicator`) carry `open` too |
| `ClassicyDisclosure` (its content element) | `open` |
| `ClassicyFileInput` | `error` |
| `ClassicyInput` (the `<input>`) | `selected` (while it has focus and a selection that runs to its text's end, the whole text or its tail; the `<input>` then carries `--classicy-input-selection-start`, the selection's start in px from its text's left edge, its own scrolling included, and `data-classicy-selection` (`all` from the text's first character, `tail` from a later one), and System 7 highlights the line from there to the field's right edge, as TextEdit did: the whole line a pixel left of the text's pen position, a tail from its first character's) |
| `ClassicySlider`, `ClassicyPopUpSlider`, `ClassicyComboBox`, `ClassicyLink`, `ClassicyOutput`, `ClassicyControlLabel`, `ClassicyColorPicker` swatch, `ClassicyLittleArrows` (`classicyLittleArrows`, while both its arrows are) | `disabled` |
| `ClassicyScrollArea` (`classicyScrollArea`; each bar `classicyScrollBar` and the corner too) | `inactive` (the root, bars and corner, while its window is inactive); on a bar, `fits` (its axis has nothing to scroll: no thumb); `pressed` on a held arrow or track, `dragging` on a dragged thumb; `disabled` on an arrow at the end of its travel (the start arrow while the axis is scrolled to 0, the end arrow while it is at its maximum, within a pixel; both while the axis fits), following every scroll: the arrow the Windows Interface Guidelines have an application disable (Ch.6 "Scroll Arrows", p.87), which Windows 98 embosses and Platinum and System 7 read not at all (a press there scrolls nothing, as before) |
| `ClassicySplitView` divider (`classicySplitViewDivider`) and panes (`classicySplitViewPane`) | `dragging` on the divider from a press to its release, and through the Split command's keyboard mode (Windows 98 draws it in the halftone of a moving split bar, WIG Ch.6 Figure 6.12; Platinum and System 7 read it not at all); `collapsed` on a `splittable` view's closed pane, kept mounted and not drawn (`display: none` in the base sheet) |

Not every declared state has a component row above:

- `active` and `inactive` are set by `ClassicyWindow`, from the window
  manager's focus rather than a prop: the focused window (and every modal) is
  `active`, every other open window `inactive`. `ClassicyScrollArea` sets
  `inactive` on its root and bars from the window it is drawn in (through
  `ClassicyWindowActiveContext`), unless its `inactive` prop says otherwise;
  `ClassicyTree`, an unscrolled `ClassicyTable` and `ClassicyIcon` set it on
  their roots from the same context (the table above).
- `hover` is declared for appearance packages and hosts, but no Classicy
  component sets it and no Classicy rule reads it: Classicy styles hover and
  focus with the `:hover` and `:focus-visible` pseudo-classes, and an
  expanded disclosure or menu is `open`. A package or host may add it itself
  (through `className`), knowing Classicy never toggles it. `focused` is set
  by `ClassicyTable` on its one focus row, and `expanded` by `ClassicyWindow`
  while it is zoomed (both above); no base rule reads either, Windows 98
  reads both.

`aria-*` attributes are still emitted alongside (for example `aria-expanded`
on the Control Strip tab and `aria-pressed` where it applies); style the
class, not the ARIA attribute.

From TypeScript, build a state string with `classicyStateClasses`, keyed by
`CLASSICY_STATE` (type `ClassicyState`). It returns the true states in
vocabulary order, so the same input always yields the same string:

```ts
import { CLASSICY_STATE, classicyStateClasses } from '@classicy/classicy'

CLASSICY_STATE.pressed                                  // "pressed"
classicyStateClasses({ pressed: true, active: true })   // "active pressed"
```

`CLASSICY_COMPONENT` (type `ClassicyComponentName`) maps each component name
to its root class (`CLASSICY_COMPONENT.Button === "classicyButton"`,
`CLASSICY_COMPONENT.Tabs === "classicyTabContainer"`).

From SCSS, `@use "@classicy/classicy/scss/vocabulary"` (the `./scss/*` export points at
`src/Appearance/vocabulary/`) and write state selectors through
`classicy-state()`, which returns `.<state>` and fails the Sass compile for any
name not in `$classicy-states`:

```scss
@use "@classicy/classicy/scss/vocabulary" as v;

.classicyButton#{v.classicy-state(pressed)} { … }   // .classicyButton.pressed
.classicyButton#{v.classicy-state(bogus)} { … }     // compile error: "classicy-state: unknown state bogus"
```

Classicy's own single-state rules are written `:where(.classicyButton).pressed`,
so they weigh (0,1,0), the same as the root rule they modify; a size or shape
modifier declared later still wins over them.

Upgrading from the folded class names (`classicyWindowActive`,
`classicyButtonDepressed`, `data-state`, …)? See "Migrating to the shared
vocabulary" in §5 for the full old → new table.

**Part attributes.** Parts that a skin or a test must find without relying
on Classicy's internal class names carry one of four attributes
(`CLASSICY_PART_ATTRIBUTE` holds the names):

| Attribute | Values | On |
|---|---|---|
| `data-classicy-control` | `close`, `zoom`, `collapse`, `help` | the window title bar's control boxes (`help`: Windows' "?" box, drawn only for `ClassicyWindowTitleBar`'s `onHelp`) |
| `data-classicy-role` | `default`, `cancel`, `other` | every `ClassicyAlert` button (the default button, the `role: "cancel"` button, any other including Help) |
| `data-classicy-drop` | `none`, `move`, `copy`, `link` | the `.classicyDesktop` root while a file drag's outline is shown (`startClassicyFileDrag`, set at run time, under every package): Windows' drop effect under the pointer, `none` while nothing there takes the drop (a window, the menu bar, the Control Strip, a dialog, a target the drag refuses), else what the drop would do, `copy` and `link` only under the package's `layout.transfer.copyModifier` (§8); absent before the drag starts and once it ends, however it ends. No base, Platinum or System 7 rule reads it; Windows 98 draws its pointers from it (the arrow, no-drop, copy, alias) |
| `data-classicy-selection` | `all`, `tail` | a `ClassicyInput`'s `<input>` while it is `selected`: `all` when the selection starts at the text's first character (the whole text), `tail` when it starts at a later one. A tail scrolled so its first character sits at the field's left edge publishes `--classicy-input-selection-start: 0px`, as the whole text does, so this is what tells them apart (System 7 highlights a tail from its first character's pen position, the whole line a pixel left of the text's). Absent while the field is not `selected` |
| `data-classicy-part` | `apple`, `app`, `help`, `switcher`, `extensions`, `clock`, `window-menu-bar`; `modifier-control`, `modifier-option`, `modifier-shift`, `modifier-command`; `access-key`; `scrollbar`, `scroll-arrow-start`, `scroll-track`, `scroll-arrow-end`, `scroll-thumb`, `scroll-corner`, `scroll-drag-outline`, `scroll-accessory-start`, `scroll-accessory-end`; `menu-scroll-up`, `menu-scroll-down`; `taskbar-start`, `taskbar-quick-launch`, `taskbar-tasks-gripper`, `taskbar-tasks`, `taskbar-pager`, `taskbar-tray`; `start-menu-banner`; `list-check` | the taskbar's regions (`ClassicyTaskbar`: the Start button, the Quick Launch toolbar, the window buttons' band's gripper (drawn while Quick Launch shows), the window buttons' list, their up/down control (drawn while they take more than one row), the status area, whose menu bar extensions' region is `extensions` and whose clock (`time.classicyTaskbarClock`) is `clock`, as the screen bar's are); the Start menu's banner (`classicyStartMenuBanner`, drawn only under `taskbar.startBanner`); the menu bar's clusters: Apple menu, each app menu title, Help, the application switcher, the menu-bar extensions and the clock; the root of a window's own menu bar (`ClassicyWindowMenuBar`); each modifier glyph span (`classicyKbdModifier`) a `ClassicyKbd` renders (holding its name and `+` under `layout.menu.shortcutSpelling` `"names"`); the access key's character in a menu title, a menu item, a `ClassicyControlLabel` (and so a check box's or an option button's label), a `ClassicyButton` or a `ClassicyTabs` tab (`accessKey` under `layout.menu.accessKeys`, and the automatic pick under its `"auto"`, tabs excepted; Windows 98 underlines it; never rendered under Platinum or System 7, which declare no access keys); and a `ClassicyScrollArea`'s parts: each bar, its arrow toward the start (up or left) and toward the end, its track, its thumb, the corner where two bars meet, the outline an on-release thumb drag moves (`layout.scrollBar.thumbDrag`, §8), and the holders of the controls a caller puts inside a bar past its arrows (`barAccessories`: `scroll-accessory-start` before the start arrow, `scroll-accessory-end` after the end one, `classicyScrollBarAccessory` with `…Start`/`…End`, ordered 5 and 35 by the base sheet; a `splittable` split view's split box); and a scrolling pop-up or combo box menu's indicators over its first and last rows (§4.3); and a `ClassicyListBox` check list's check box before each row (`list-check`, `checkboxes`, `aria-hidden`; hidden by the base sheet, drawn by Windows 98) |

```ts
document.querySelector('.classicyWindow.active [data-classicy-control="close"]')
document.querySelector('[data-classicy-role="default"]')
document.querySelector('[data-classicy-part="clock"]')
```

These parts are flex items in explicit `order`, so an Appearance Package
rearranges them with CSS `order` alone; see "Layout declarations" in §8. A
scroll bar's arrows and track are ordered 10, 20 and 30 (an arrow at either
end); Platinum orders the start arrow 25 to group both at the end (Mac OS 8's
Smart Scrolling), and back to 10 under `.classicyDesktopSplitArrows`.

**`className` and `style` passthrough.** Every exported component that
renders an element of its own takes `className` and `style` and applies them
to its outermost element (the exceptions, which have none, are listed below).
They are
merged, never replacing anything: `className` is appended after the root and
state classes (`<ClassicyButton className="wide">` renders
`class="classicyButton … wide"`), and `style` is spread after the component's
own inline style, so a consumer key wins over the component's own — custom
properties included — except window geometry and `zIndex`, which the window
and icon states own:

- `ClassicyWindow` keeps its stored geometry over `style`, and drops
  `zIndex` from it (the stacking band belongs to the window manager;
  `ClassicyIcon` and `ClassicyDesktopIcon` drop `zIndex` likewise). The
  dragging, resizing and inactive paint is state-owned: style it through
  `.classicyWindow.dragging` / `.inactive`, not inline.
- Custom properties a component sets on its root (the desktop's theme
  variables, `ClassicyListBox`'s visible-rows count, `ClassicyWindowFrame`'s
  width, the Control Strip's position, an icon's size) are overridden by the
  same key in a consumer `style`, as is any other inline key. On `ClassicyIcon`
  and `ClassicyDesktopIcon` a `left`/`top` in `style` overrides the drag
  position, so the icon stops following its drag.
- The active Appearance Package's decoration (§8, "Package hooks") lands on
  the component's decoration root, the element that carries its state
  classes. Where that is also the passthrough root, the decoration sits
  between the two: its class follows the state classes and comes before the
  consumer's `className` (class order has no effect on the cascade); its
  `style` follows the component's own and loses to the consumer's; its
  `data-*` attributes come before the component's own. Where the decoration
  root is another element, the two never meet, so a consumer `style` cannot
  override a package's: `ClassicyCheckbox` (decoration on
  `input.classicyCheckbox`, passthrough on `.classicyCheckboxHolder`),
  `ClassicySlider` (`input.classicySlider`; `.classicySliderTrackGroup`),
  `ClassicyInput` (`input.classicyInput`; `.classicyInputHolder`),
  `ClassicyPlacard` (`.classicyPlacard`; `.classicyPlacardHolder`),
  `ClassicyComboBox` (`div.classicyComboBox`; `.classicyComboBoxWrapper`),
  `ClassicyRadioInput` and `ClassicyListBox` while a label is shown (the
  control; the label wrapper), `ClassicyMenu` (the list `<ul>`;
  `.classicyMenuWrapper`) and `ClassicyAlert` (`div.classicyAlert`; its
  window). The table in §8 names every decoration root.
- `ClassicyMenu` has two class props. `className` and `style` follow the
  rule above and land on its outermost element, the `.classicyMenuWrapper`
  `<div>`; `navClass` names the list itself, the root `<ul>` that the menu
  frame is drawn on and the items hang from (`classicyDesktopMenu`,
  `classicyContextMenu`). Style or position the list through `navClass`
  (or `.yourWrapper > ul`), not `className`.
- With a label wrapper (`ClassicyMeter`, `ClassicyOutput`,
  `ClassicyProgressBar`, `ClassicyRadioInput`, `ClassicySlider`,
  `ClassicyListBox`), the props land on the wrapper when a label is shown and
  on the control otherwise. Dialog components (`ClassicyAlert`,
  `ClassicyAboutWindow`, the file and input dialogs, `ClassicyEmptyTrashAlert`,
  `AppleGuideWindow`, `ClassicyHelpTopics`, `FinderAboutThisComputer`,
  `FinderPreferences`, `HyperCardDialog`) forward them to their
  `ClassicyWindow`.
- Components whose root changes with their phase apply them to whichever
  root is showing: `ClassicyBootSequence` (the power-on overlay, then the
  default startup screen; a custom `bootScreen` gets neither),
  `PDFViewerDocument` (the loading and error messages, then the viewer),
  `ClassicyDesktop` and `Classicy` (`ClassicyNoAppearancePackage`
  while no Appearance Package is registered, then `#classicyDesktop`) and
  `ClassicyCrashScreen` (only the Sad Mac screen — the boundary has no element
  until a descendant throws). The built-in screen savers (Platinum's) take them through
  `ClassicyScreenSaverProps`; the screen-saver overlay passes none, so they
  matter only to a host rendering a saver itself.
- No passthrough, because there is no root element of their own:
  `ClassicyApp` and every bundled app built on it (`Finder`, `SimpleText`,
  `HyperCard`, `MoviePlayer`, `QuickTimePictureViewer`, `PDFViewer`,
  `WebViewer`, `AppleGuide`, `ClassicyScreenSaver`, the control panels and
  `ClassicyControlPanels`); the providers (`ClassicyAppManagerProvider`,
  `ClassicySoundManagerProvider`, `ClassicyMenuProvider`,
  `ClassicyContextualMenuProvider`); the controllers that render nothing or
  only transient alerts (`ClassicyOpenUrlController`,
  `DriveSetupController`); and the components that render a run of sibling
  elements into their parent (`QuickTimeSeekBar`, `QuickTimeVolumeControl`,
  `ClassicySchemaForm`, `ClassicyScreenSaverConfigForm`,
  `ClassicyWindowSelfPadding`). Style the elements
  those produce
  (windows, desktop icons, controls) instead.

**Cascade layers.** Every Classicy rule is compiled into `@layer classicy.base`
and ships no `!important` (a test enforces it). The order is declared once,
first in `<head>`:

```css
@layer classicy.base, classicy.package, classicy.user;
```

- Unlayered host CSS, and every host layer declared after this statement
  (all of them, Tailwind's included), beat every `classicy.*` layer whatever
  the specificity.
- An appearance package puts its rules in `classicy.package`, so they beat
  Classicy's base rules whatever the specificity.
- Host overrides placed in `classicy.user` beat base and package, but still
  lose to any later host layer and to unlayered host CSS.

The host-side details (the reserved `classicy.base.host` sublayer for resets
that must yield to Classicy, the granular Tailwind v4 import, CSP linking) are
in §1, Cascade layers.

### 4.1 Windows

**`ClassicyWindow`** — a full Platinum window, registered with the window
manager. Must be a descendant of `ClassicyApp`.

| Prop | Type | Default |
|---|---|---|
| `id` * | `string` | — |
| `appId` * | `string` | — |
| `title` | `string` | `""` |
| `icon` / `hideIcon` | `string` / `boolean` | file icon / `false` |
| `closable` / `zoomable` / `collapsable` / `resizable` / `scrollable` | `boolean` | all `true`. `resizable={false}` draws no grow box and marks the root `classicyWindowNoResize` (a window that cannot be sized, which Windows 98 frames as a dialog, WIG Ch.6 "Window Frames"; Platinum and System 7 read it not at all), as `scrollable={false}` marks it `classicyWindowNoScroll`. The collapse box shades the window (WindowShade), or, under `layout.window.collapse: "minimize"`, is Minimize (below; a `modal` or utility window draws none there). The zoom box toggles the standard state, or, under `layout.window.zoom: "maximize"`, is Maximize and Restore (below; a utility window draws none there). The frame's edges move the window, or, under `layout.window.frameEdges: "resize"`, size a resizable window from any edge and corner and do nothing on a non-resizable one (below) |
| `fitsScrollBars` | `boolean` | the package's `layout.scrollBar.fitsBars` for a resizable, non-utility window, else `false`: keep both bars (`fits`) while the content fits |
| `taskbarButton` | `boolean` | `true`: whether the Windows taskbar gives the window a button (WIG Ch.10 "Taskbar Window Buttons", p.211; Ch.8 p.145: secondary windows have none; shell addendum B13). Read only by the taskbar's membership, which only a layout with `taskbar` mounts, so it changes nothing under another package; a modal or a palette has no button whatever it says. Finder Preferences and About This Computer pass `false` |
| `modal` | `boolean` | `false` (under `layout.dialog.caption: "titled"` a modal's caption is always titled, has a Close box and moves it: "Dialog and message box captions", below) |
| `movable` | `boolean` | `true` (modal only; ignored under `layout.dialog.caption: "titled"`, where every modal moves) |
| `onCaptionClose` | `() => void` | — (read only on a `modal` that is not `closable`, under `layout.dialog.caption: "titled"`: what its caption's Close box, the window pop-up menu's Close, ALT+F4 and the icon's double-click run; without it the Close box is drawn unavailable) |
| `defaultWindow` | `boolean` | `false` |
| `initialSize` / `minimumSize` | `[w, h]`, each `number \| "\${number}%"` | `[350, 0]` / `[300, 0]` (0 = auto) |
| `initialPosition` | `[x, y]` — x: `number \| "left" \| "center" \| "right"`, y: `number \| "top" \| "center" \| "bottom"` | `[110, 110]` |
| `windowType` | `"document" \| "utility"` | `"document"` |
| `zoomMode` | `"full" \| "horizontal" \| "vertical"` | `"full"` (ignored under `layout.window.zoom: "maximize"`) |
| `headerVariant` | `"standard" \| "list" \| "status"` | `"standard"` (`"status"`: the header is the window's status bar, WIG Ch.7 p.96, drawn after the contents, `classicyWindowHeaderStatus` with `role="status"`, its children the parts, `classicyWindowStatusPart`; the base sheet keeps it in the flow, a package draws it. Finder's folder windows pass it under `layout.finder.commands` "windows" with Explorer's three parts, `FinderStatusBar.ts`: shell32's "n object(s)", "n object(s) (plus n hidden)" or "n object(s) selected" (from the browser's `onSelectionChange`), the selection's files' size else the folder's own files' (StrFormatByteSize, `classicyFormatByteSize`; folders count nothing), and the zone "My Computer"; under `mac` and absent the header is the Finder's, as before) |
| `header` / `placard` | `ReactNode` | — |
| `appMenu` / `contextMenu` | `ClassicyMenuItem[]` | — (under `layout.window.systemMenu` a right-click on the title bar shows the window pop-up menu instead; `contextMenu` keeps the body, "The window pop-up (system) menu", below) |
| `alwaysOnTop` / `contentFrame` / `dimContents` | `boolean` | `false` / `false` / `true` |
| `analyticsPath` / `analyticsExclude` | `string` / `boolean` | derived / `false` (see §9) |
| `onCloseFunc` | `(id: string) => void` | — |
| `onBeforeClose` | `(id: string) => boolean \| Promise<boolean>` | — (close always proceeds) |
| `idealSize` | `[w, h]`, each `number \| "\${number}%"` | — (zoom fits the content; ignored under `layout.window.zoom: "maximize"`) |
| `hidden` | `boolean` | `false` |
| `growable` | `boolean` | `false` |
| `type` | `"default" \| "error"` | `"default"` |
| `backgroundColor` | `string` | — |
| `initialFocusRef` | `RefObject<HTMLElement \| null>` | — (nothing focused) |
| `contextHelp` | `boolean` | `false` (only a modal that is not an alert offers the "?" box) |

`initialFocusRef` names the element that takes keyboard focus whenever the
window *becomes* the focused window (the store's `focused` flag turning true
while open and expanded — not on every render, so of several restored
windows only the focused one takes it). It is skipped when focus is already
inside the window (an input the user clicked keeps it), re-applied on a
title-bar press in the already-focused window, and focused with
`preventScroll`. For a `modal` window it is the focus trap's initial target
instead. Finder passes its list view's list box (via
`ClassicyFileBrowser`'s `focusTargetRef` / `ClassicyTable`'s `containerRef`)
so arrows and Return work as soon as a folder opens; Explorer's Properties
sheet and Taskbar Properties pass their selected tab, as a property sheet
starts there, so ENTER and ESC reach OK and Cancel at once.

`contextHelp` makes a modeless window offer context-sensitive Help as a
dialog does: under a package whose layout says `balloonHelp.contextHelp`
"whatsThis" (Windows 98) it draws the "?" caption box while its content
holds a described control (WIG Ch.8 "Property Sheets", p.145: Explorer's
Properties and Taskbar Properties pass it, their check boxes described for
What's This? alone by `useClassicyWhatsThisHelp`, so no ToolTip shows on
hover). Absent, only a modal that is not an alert offers it; under any other
package nothing changes.

`onBeforeClose` is a close veto. It runs before every close that goes through
the window (the close box, Escape or ⌘-period on a modal, and, under
`layout.window.systemMenu`, the window pop-up menu's Close, ALT+F4 and a
double-click on the title bar's icon), ahead of
`onCloseFunc`, the close sound and the `ClassicyWindowClose` dispatch. Return
or resolve `false` to keep the window open; a promise is awaited, so it can
show a "Save changes before closing?" alert first. `idealSize` is the
content-box size of the zoomed ("standard") state for `zoomMode="full"`
(HIGOS8 p.104), clamped to the desktop; without it the zoom fits the content.
`hidden` registers the window closed, to be opened later with
`ClassicyWindowOpen`; only the first registration reads it, after which the
store record's `closed` flag wins. `growable` stretches the content area to the
window's full height instead of sizing it to its content. `type="error"` on a
`modal` window makes a fixed alert: it cannot be dragged, beeps when it opens,
and stacks in the red error band above other modals. `movable={false}` on a
`modal` window makes a fixed modal that is not an alert (HIGOS8 p.60's
non-movable modal dialog box; System 7's Standard File, Print, Page Setup):
it cannot be dragged, but it does not beep when it opens, draws the ordinary
modal scrim and stacks in the modal-front band with the other dialogs. An error
modal is fixed whatever `movable` says, and `movable` does nothing on a
non-modal window (a development build logs a `Window` warning, once per
window). The name is the HIG's: a modal is a "movable modal dialog
box" unless it says otherwise, and `ClassicyAlert`'s `movable` reads the same
way (an alert is fixed unless `movable`). Both fixed kinds carry
`classicyWindowModalFixed` on the root (a fixed modal dialog box, which in
System 7 has no title bar, HIG p.190); a movable modal does not, so a package
can drop the title bar of the fixed one only. Both packages drop it for a
`movable={false}` modal: Platinum draws HIGOS8's figure 3-3 (p.60), no title
bar (the drag affordance of a movable modal, p.59) and the items on one
placard-like face inside the window's frame and bevel, with no line across
the top and no second bevel on the contents
(`.classicyWindowModalFixed:not(.classicyWindowRed)`). Platinum's fixed
alert keeps its red title bar. With no title bar, such a modal has no close
or collapse box to show, so pass `closable={false}` (Escape then beeps) and
`collapsable={false}`, and dismiss it with its own buttons. Under a layout
whose `dialog.caption` is `"titled"` (Windows 98) no modal is fixed: neither
kind carries `classicyWindowModalFixed`, and both move by their caption
(below).

**Application-modal dialogs** (`layout.dialog.modality: "application"`, the
shell addendum's B18; WIG Ch.10 "Message Notification", p.212, "Modeless
Interaction", p.214; Ch.8 "Modeless vs. Modal", p.147). Windows 98 disables
a dialog's owner, not the screen (MB_APPLMODAL): such a modal draws no
`classicyWindowModalScrim`, and `useClassicyApplicationModal`
(`Window/ClassicyWindowModality.internal.ts`) marks every other modeless
window of its app (the window registry's entries, re-read as windows
register, each found by its DOM id `${appId}_${windowId}`) `inert`, counted
per element so the last of two stacked dialogs clears it, and listens for
`mousedown` in the capture phase: a press inside an owner window, or one a
browser hands past the inert window to the desktop, a desktop icon or a
window stacked below it at that point (`classicyApplicationModalBlocks`), is
swallowed, beeps (`ClassicySoundPlayError`), focuses the dialog's window and
gives the focus back to the dialog's control focused last (else its first).
Other apps' windows, the desktop, the taskbar and its Start menu (CTRL+ESC
too) stay usable, and while its app is not focused the dialog drops out of
the modal-front band (`classicyWindowModalFront`), so the focused app's
windows come in front of it; the owner's task button stays pressed under it.
An alert of `type="error"` keeps the scrim, and so does a dialog under
`ClassicyWindowModalOwnerContext` `"system"`, which the desktop provides
around `Desktop.errorDialog`, Empty Trash and Reset PRAM and the shell
around Shut Down and Log Off (system modal, above the taskbar); the shell's
Run is under `"taskbar"` (explorer.exe's own window), so it takes no scrim
and disables no app's window. The context is internal: a host's modal is
always its app's. Under any other layout every modal draws its scrim, as
before, and nothing is made inert.

**Dialog and message box captions** (`layout.dialog.caption: "titled"`, the
Windows shell, plan 0020-w98 §6; WIG Ch.8 "Appearance and Behavior", p.145,
Figure 8.1; "Message Boxes", p.164; "Message Box Types", p.166, Figure 8.17).
Only a `modal` window changes; every other window is captioned as always,
and under every other layout a modal is too (`onCaptionClose` read nowhere):
- **Title.** A modal with an empty `title` shows its app's display name
  (`useClassicyAppIdentity`: a package's `apps` override, else the app
  record's name, else the `appId` less `.app`), as a message box's title
  names its context; the root's `aria-label` and the window registry's
  `title` follow it. The desktop's alerts read "Finder". `ClassicyAboutWindow`
  passes "About <name>", as Windows' `ShellAbout` captions its box.
- **Close box.** The caption always draws one: a `closable` modal closes as
  before; a non-closable one runs its `onCaptionClose`; with neither the box
  is drawn unavailable (`ClassicyWindowTitleBar`'s `closeDisabled`: the
  `disabled` state, `aria-disabled="true"`, out of the tab order, no
  handler), as Windows grays the Close of a message box with no Cancel
  (ReactOS's `MessageBoxProc` removes `SC_CLOSE`; Wine's
  `draw_close_button` grays the box for a missing or grayed `SC_CLOSE`, and
  its press does nothing). The window pop-up menu's Close is enabled, and
  the registry's `close` command (ALT+F4, the icon's double-click) runs,
  exactly when the box would close the dialog, so ALT+F4 on a Yes/No alert
  does nothing.
- **Movable.** Every modal moves by its caption (WIG p.145), an alert of
  `type="error"` and a `movable={false}` modal included: neither carries
  `classicyWindowModalFixed`, the drag and the keyboard Move are allowed,
  and the pop-up menu's Move is enabled. An alert keeps its red band
  (`classicyWindowRed`, which Windows 98 draws as any caption) and its beep.
- **The bundled dialogs** pass `onCaptionClose`, each the path its own
  button runs: `ClassicyAlert` presses its `cancel`-role button, else its
  only button (a help button aside), else none, so a Yes/No question's box
  is unavailable (and so while that button is disabled), as `MessageBox`
  maps Close to IDCANCEL, else, with OK alone, to IDOK; `ClassicyFileDialog`
  runs `onCancelFunc` (unavailable without it); `ClassicyInputDialog` and
  `ClassicyKeyboardEquivalentDialog` their Cancel; `ClassicyAboutWindow`
  clicks its own OK button (`.click()` on a ref), so `hideFunc` still gets a
  real click event; `HyperCardDialog` an ask's Cancel (the empty answer), an
  answer's Cancel button, else its only button.
- **Escape is unchanged.** Each dialog's own keyboard equivalents take
  Escape first, as before; a non-closable modal with no Escape of its own
  still beeps, whatever `onCaptionClose` says.

A modal's inner area (`.classicyWindowContentsModalInner`) carries
`classicyWindowContentsSelfPadded` while its content root lays itself out
from the window's edge, padding its own root: `ClassicyAlert`,
`ClassicyInputDialog`, `ClassicyKeyboardEquivalentDialog` and
`ClassicyForm layout="dialog"`. They say so through a context: content calls
`useClassicyWindowSelfPadding(enabled?, rootRef?)`, or a component that
renders the window itself wraps the content it passes in
`<ClassicyWindowSelfPadding rootRef={…}>` (no DOM of its own). With
`rootRef`, the element that pads itself, the claim holds only while that
element is the window's content root, a direct child of its inner area
(`.classicyWindowContentsInner`), the element the old `:has(> …)` matched:
nested deeper among other content, or rendered through a portal, it does not
claim and the window keeps the package's inset. The four dialogs pass their
root. Without `rootRef` the window cannot tell where the claimant is, so the
claim covers its whole content wherever in the tree (portals included) the
caller renders; claim that way only from the content root. Only the nearest
window is marked, only while it is modal, and only while a claimant is
mounted. A package that insets dialog items itself skips those (System 7
does, below); Platinum does not read the class. A host's own self-padding
dialog content claims it the same way.

A scrollable window draws its scroll bars only while its content overflows
(or it has a `placard`, which lives in the bottom gutter), and then draws both
bars, as Mac OS 8 does — the non-scrolling axis shows an empty track (`fits`)
so the grow box keeps its corner. `fitsScrollBars` keeps both bars drawn
always, each in the `fits` state while its axis has nothing to scroll. It
defaults to the package's `layout.scrollBar.fitsBars` (`"shown"` under
System 7, HIG p.160) for a document window, one with a size box
(`resizable`) that is not a utility window, else `false`. A window whose
content is not a document passes `false`: the bundled Movie Player, Picture
Viewer and HyperCard card windows do. Which bars the window needs comes
from its `ClassicyScrollArea`'s `onOverflowChange`; the window observes
nothing itself. Its contents are a `ClassicyScrollArea`
(§4.4): the bars are Classicy's own, drawn by the Appearance Package, and
`inactive` while the window is. Content that fills the window and scrolls itself (a
full-window `<textarea>`, `ClassicySplitView` panes, a pan surface) must pass
`scrollable={false}`, or its inner scrolling counts as overflow and the window
shows a second set of bars beside the inner ones.

The grow box sits in the corner the active Appearance Package's
`layout.window.growBoxCorner` names (Platinum: bottom-right), and a resize
drag keeps the opposite corner fixed (`computeClassicyWindowResize`); with
`layout.menuBar.placement: "window"` a window with an `appMenu` draws it in
its own menu bar under the title bar. See §8, "Layout declarations".

A window keeps to the work area: below the menu bar's band and, while a
taskbar is mounted (the Windows shell, plan 0020-w98), above the taskbar's
band, the taskbar's own measured height. Its opening size (a percentage
height is a share of the room between the two bands), its opening position
(`"center"` centers within that room, `"bottom"` sits on the taskbar), the
clamp that keeps it on screen (re-applied on every render, so a window
drawn before the taskbar measured itself is moved above it at once), the
zoom's standard state and a grow-box drag (stopped at the taskbar's top)
all leave the band out. The exported `resolveSize(size, menuBarHeight?,
bottomBand?)`, `resolvePosition(pos, size, menuBarHeight?, centering?,
bottomBand?)` and `clampWindowPositionToViewport(position, size,
menuBarHeight?, bottomBand?)` take it as an optional last argument, default
0; with no taskbar the window passes 0, so every other package's numbers
are unchanged. Under a layout with a taskbar each mounted window also
re-clamps on a desktop resize (the shell addendum's B14; WIG Ch.10 "Plug
and Play Support", p.213): a `ResizeObserver` on `#classicyDesktop` (the
viewport's `resize` without one) runs the release clamp over the record's
stored position and size and dispatches `ClassicyWindowMove` only when that
moves the window; a maximized window re-applies its work-area rect instead,
and a window being moved or sized, by the pointer or the keyboard, is left
to its gesture. Without a taskbar nothing is observed.

**Minimize** (`layout.window.collapse: "minimize"`, the Windows shell, plan
0020-w98 §5; WIG Ch.6 "Minimizing Windows" and "Restoring Windows", p.85).
The collapse box, named "Minimize" (`ClassicyWindowTitleBar`'s `labels`),
still writes the store's `collapsed` flag, so a window minimized under one
package is shaded under another, but the window is not shaded: it leaves the
screen and keeps its taskbar button. Its root carries
`classicyWindowMinimized` (base rule `display: none`) and none of
WindowShade's drawing (no `collapsed` state, its size and every part kept,
its whole tree mounted, so its children keep their state); it is not
re-centered or measured while hidden. Only a primary window minimizes: a
`modal` or utility window has no taskbar button to come back from, so it
draws no collapse box, its title's double-click does nothing, the reducer
refuses its `ClassicyWindowCollapse` (collapse-all and a host's dispatch
included), and a stored `collapsed` (from a package that shades) is drawn
expanded and kept. A palette is hidden with its app (it carries
`classicyWindowMinimized` too) while its app has an open primary window and
every one is minimized (WIG Ch.8, p.145); an app with palettes only keeps
them. The box's click does not bubble (a click reaching the window's root or
its `ClassicyApp` would activate, and so restore, the window it just
minimized), and a minimize keeps `zoomed`, so a maximized window comes back
maximized. When the focused window minimizes, focus passes to the next window
down, never a minimized one (`classicyVisibleSuccession`), and so it does when
the app's last shown primary window minimizes while one of its palettes holds
the focus, the palette going with it: the app's own front
primary window that is on screen (Classicy draws the focused app's windows
above the others), else the front such window of any other open app that is
not hidden, Finder and extensions included, by `zOrder`, which is a focus
timestamp across apps; else the desktop (Finder focused with no window, its
menus the bar's). `ClassicyWindowClose` and a modal's `ClassicyWindowDestroy`
pass focus on the same way under the flag, so neither restores a minimized
window nor leaves an app focused with no window. Focusing a minimized window
restores it (`focusWindow` clears `collapsed`), as its taskbar button does
and as activating its app (`focusApp`, its last-accessed window) does.
Option-click minimizes every primary window with a box, and expand-all
restores them. Under every other layout (`"shade"`, the default) the box
shades, its click bubbles, a collapse clears `zoomed` and keeps the focus,
a close promotes the app's highest-`zOrder` open sibling (shaded or not), and
focusing a window never touches `collapsed`.

**Maximize and restore** (`layout.window.zoom: "maximize"`, the Windows
shell, plan 0020-w98 §5; WIG Ch.6 "Maximizing Windows" and "Restoring
Windows", pp.84–85). The zoom box, named "Maximize", and "Restore" while the
window is maximized (`ClassicyWindowTitleBar`'s `labels`), still writes the
store's `zoomed` flag, but the window takes the work area, not the standard
state: its content box is the desktop less the menu bar's band (0 under
window placement) and the taskbar's, and its frame lies just outside it
(`classicyMaximizedWindowRect`, below), as Windows grows a maximized
window's rect by its frame, so the caption meets the screen's top and sides
(the desktop's `overflow: hidden` clips the frame; the taskbar covers its
bottom). `zoomMode` and `idealSize` are ignored: Windows has one maximized
state. The zoom carries the rect the window had (`ClassicyWindowZoom`'s
`restore`, its outer left/top and content size), which the reducer stores on
the record as `restoreRect` and deletes when the window un-zooms, whatever
un-zooms it; it is persisted, so Restore survives a reload. While maximized
the root carries `classicyWindowMaximized` (base rule `max-height: none`, so
the height reserve, `--window-max-height-reserve`, does not stop it short of
the taskbar) beside `expanded`; the window is not clamped on screen (its
frame is off it by design), its caption's drag is refused (dragging a
maximized window does nothing in Windows 95/98), its frame edges and grow
box are not drawn, and it is not re-centered as its content resizes; it
takes the work area again on mount (a reload, a package switch: the record
says zoomed, its geometry may be another package's standard state), when it
comes back from a minimize, when the menu bar's or the taskbar's band changes
and when the desktop resizes (a `ResizeObserver` on `#classicyDesktop`, the
viewport's `resize` without one). Restore returns it to the rect this mount
remembers, else the record's `restoreRect` (read under every package, and
only when both pairs are finite numbers), else the rect the window opened
at. A minimize keeps the zoom (`window.collapse: "minimize"`), so it comes
back maximized (Restore, its taskbar button or the window pop-up menu's
Maximize, which a window minimized while maximized offers, Windows
clearing WS_MAXIMIZE as it minimizes); a window maximized while minimized
stores the work area's size once it is drawn again. Minimize and Maximize
come as a pair under the flag: a primary window with one of the two boxes
draws the other unavailable (`ClassicyWindowTitleBar`'s `zoomDisabled` or
`collapseDisabled`: `disabled`, `aria-disabled`, no handler), as Windows
95/98 draws both whenever a window has either, the one it lacks grayed
(Wine's `NC_DrawCaption`: "In win95 the two buttons are always there"; the
Calculator's grayed Maximize); WIG Ch.6 "Title Bar Buttons" (p.80) would
leave an unsupported button out, and the OS as shipped wins. A window with
neither box draws neither. Only a primary window maximizes: a utility window has no
Maximize button (WIG Ch.8 "Palette Windows", p.164, Figure 8.16: Close
alone), so under the flag it draws no zoom box, the registry publishes
`zoomable: false` and refuses `maximize`, and a zoom stored by another
package is drawn as it is, unmaximized; a modal draws no zoom box under any
layout. Under every other layout (`"standard"`, the default) the zoom box
toggles the standard state, the window is clamped and moves and sizes as
always, no `restore` is sent, and only a record that already holds a
`restoreRect` (a window maximized under Windows 98, then the package
switched) is un-zoomed to it; its root never carries
`classicyWindowMaximized`.

The pure `classicyMaximizedWindowRect({ width, height, top, bottomBand,
chrome })` (`ClassicyWindowMaximize.ts`, exported) returns `{ position, size }`:
`position` is `[−chrome.left, top − chrome.top]` and `size` is `[width,
height − top − bottomBand]` (never below 0), for a desktop `width` × `height`,
the menu bar's band `top`, the taskbar's `bottomBand` and the window's
`chrome`, the padding plus border of each side, which
`classicyWindowChromeEdges(el)` measures off the window's computed style
(`{ left, top, right, bottom }`; `classicyWindowChromeSize` is each axis's
sum).

**The caption's double-click** (`layout.window.titleDoubleClick`). Under
`"collapse"` (the default) it collapses the window while the desktop's
`doubleClickTitleToCollapse` preference is on, as always. Under `"zoom"`
(Windows 95/98 as shipped: Wine's `NC_HandleNCLButtonDblClk` sends
`SC_MAXIMIZE` or `SC_RESTORE` when the window has a Maximize box) it runs the
zoom box's toggle on a window that draws one, whatever the preference says
(it stays stored, and applies again under another package), and does nothing
on a window that cannot zoom (`zoomable={false}`, a palette under maximize)
or on a modal's caption: it never falls back to a collapse.

**Frame-edge sizing** (`layout.window.frameEdges: "resize"`, the Windows
shell, plan 0020-w98 §5; WIG Ch.6 "Sizing Borders", p.83). Under `"move"`
(the default) the four frame edges (`classicyWindowFrameEdge-top|right|bottom|left`,
`--window-padding-size` thick) move the window, as the title bar does.
Under `"resize"` a resizable window drawn at its size (not maximized,
shaded or minimized) has a sizing border instead: its root carries
`classicyWindowSizingBorder`, a press on an edge sizes the window from that
edge, and eight corner arms (`classicyWindowFrameCorner
classicyWindowFrameCorner-<corner>-<arm>`, corners `top-left`, `top-right`,
`bottom-left`, `bottom-right`; arm `h` along the top or bottom edge, `v`
along the side) size both edges of their corner. Windows sizes from the
whole frame and nothing inside it, and a corner reaches `SM_CXSIZE` past the
inside of the frame along both of its edges (Wine's `NC_HandleNCHitTest`), so
under the sizing border the base sheet makes each edge and arm the frame's
width, `--window-frame-inset` (4 px under Windows 98, `SM_CXFRAME`), and each
arm `--window-frame-inset` + `--window-title-bar-height` long (22 px), above
the edges and below the grow box; the edges show the registry's `resizeUd`
and `resizeLr` cursors, the arms `resizeNwse` and `resizeNesw`, each falling
back to `ns-resize`, `ew-resize`, `nwse-resize` and `nesw-resize`. A press
(button 1) activates the window ("the action of sizing the window
implicitly makes it active"), takes the pointer's capture, so the edge
keeps its cursor however far the pointer outruns it, and runs the grow
box's gesture (the store's `resizing`, the inline width and height, the
release, a lost pointer stream ending it where it is): the named edges
follow the pointer's travel (`computeClassicyWindowEdgeResize`, §8) and the
others stay, each moving edge stopping at the menu bar's underside or the
screen's left, at the work area's right and bottom (the viewport's right,
the taskbar's top), at `minimumSize`, and at the height the window's
`max-height` (`calc(100% - var(--window-max-height-reserve))`) draws it at
most, so the stored size is the drawn one and the release clamp never moves
a window just sized. A non-resizable window's edges (a fixed border, WIG
Ch.6 "Window Frames", p.76, modals included) neither move nor size it, and
it carries no sizing border; a maximized window draws no edges or arms. Under
every other layout the edges move the window as always and no window
carries `classicyWindowSizingBorder` or draws a corner arm.

**Keyboard Move and Size** (the window registry's `move` and `size`
commands, below, which the Windows 98 shell's window pop-up menu runs; plan
0020-w98 §5; WIG Ch.6 "Moving Windows" and "Sizing Borders", p.83:
"the user can move the window with the keyboard interface by using arrow
keys and pressing the ENTER key"; Windows' `SC_MOVE`/`SC_SIZE` tracking
loop, Wine's `WINPOS_SysCommandSizeMove`, ReactOS's `DefWndDoSizeMove`).
Under every package, each command activates the window and starts a mode
that lasts until ENTER, a button-1 release or a lost pointer stream ends it
where it is, or ESC puts the window back where it started. While it lasts,
capture-phase listeners on the document hold every key press and mouse
button (`ClassicyWindowKeyboardMove.internal.ts`, internal), so menu
shortcuts, dialog keys (a modal's ESC included) and the controls under the
pointer see none of them, and the click that ends a mode presses nothing;
a key's release still reaches the page, as Windows' loop dispatches
`WM_KEYUP`. Only one mode runs on the page at a time. Each arrow moves 8 px
(`CLASSICY_WINDOW_KEYBOARD_STEP`, Wine's step), and the mouse, button held
or not, moves by its travel since its first move (the browser cannot put
the pointer on the caption, as Windows does).
- **Move** (refused for a fixed modal, a maximized window under
  `window.zoom: "maximize"`, a minimized one under `window.collapse:
  "minimize"`, or a palette hidden with its app; a shaded window moves):
  the store's `moving` is set, so the root carries `dragging` and the
  package draws its drag band, as a title-bar drag does. An arrow stops at
  the screen's edges and the menu bar's underside (the arrow back moves at
  once), and the end goes through the release clamp
  (`clampWindowPositionToViewport`).
- **Size** (refused for a window that is not `resizable`, or is maximized,
  shaded, minimized or hidden with its app): the store's `resizing` is set,
  so the root carries `classicyWindowResizing`. The first arrow picks its
  edge (Up the top, Down the bottom, Left the left, Right the right) and
  moves nothing; an arrow across the chosen edge adds its own, making a
  corner (Windows as shipped; Wine's and ReactOS's loops keep the one edge),
  and moves nothing either; every other arrow moves the chosen edges 8 px.
  Before an arrow has, the mouse picks the sizing-border edge or corner it
  crosses (the pointer clamped to the window's rect, as Windows hit-tests
  it: `--window-frame-inset` thick, a corner reaching
  `--window-title-bar-height` past the frame's inside), then sizes it by
  its travel. The edges move through `computeClassicyWindowEdgeResize`
  (§8), stopping where a frame-edge drag stops (the menu bar's underside,
  the screen's left, the work area's right and bottom, `minimumSize`, the
  height `max-height` draws at most). The end stores the size and position
  drawn and, under a layout without `window.zoom: "maximize"`, leaves a
  zoom's standard state as a grow-box resize does; ESC keeps it.

A mode ends where it is before the window carries out any other command,
when it unmounts, and when another path (a host's dispatch) closes,
minimizes or maximizes it, hides it with its app or, sizing, shades it (a
maximized window's rect then wins). Its Window events are the drags'
(`dragStart`, a `change` for each step that moves something, one
`dragEnd`), each detail carrying `input: "keyboard"` and the `dragEnd`'s
`canceled` (true for ESC). Analytics: `track("move")` or `track("resize")`
when it starts.

**The window pop-up (system) menu** (`layout.window.systemMenu: true`, the
Windows shell, plan 0020-w98 §5; WIG Ch.6 "Title Bars", "Title Bar Icons"
and "Title Bar Buttons", pp.76–80; Ch.7 "The Window Pop-up Menu", p.102;
Ch.8, pp.145 and 164; the audit's 6.2, 6.3, 7.10 and 8.7). The menu is the
desktop's one contextual menu, opened with no Help item (a Windows pop-up
menu has none) and taking the keyboard while open (the up and down arrows
walk it, ESC closes it; `useClassicyContextualMenu`, §4.5), and its items
are `classicyWindowSystemMenuItems`'s (below), each running the registry
command of its name, so a box's sounds, analytics, veto and geometry are
the same from the menu:
- **Where it opens.** A right-click anywhere in the window's own title bar,
  its icon and boxes included (Wine's `NC_HandleNCRButtonDown`: the window
  menu on the caption and the system button alike, the OS as shipped over
  p.78's icon menu, since a Classicy window's icon stands for no object),
  at the pointer (1 px below and right of it, as every right-click menu);
  a right-click in the body resolves the window's or its app's
  `contextMenu` as always. A press (button 1) on the title bar's icon,
  which then arms no move, and ALT+SPACE drop it from the caption's
  bottom-left corner exactly, where Wine's `NC_GetSysPopupPos` puts the
  system menu (the system button's square at the caption's left: the
  plan's "the icon's bottom-left" is 2 px in and 1 px up from it), the
  latter with its first item focused; a held press chooses the item it is
  released over, as Windows tracks a menu with the button down, and a press
  while any contextual menu is open (this one included) only closes it, as
  Windows' menu loop eats that click. A window button's right-click on the
  taskbar opens it at the pointer (the registry's `systemMenu` with `at`).
  The window is activated first, unless it is off the screen (minimized,
  or a palette hidden with its app), whose menu opens without restoring it.
- **Items.** A primary window: Restore, Move, Size, Minimize, Maximize, a
  separator, Close; a modal: Move, a separator, Close; a palette
  (`windowType="utility"`): Move, Size, a separator, Close. Enabled as
  Windows enables them (Wine's `MENU_InitSysMenuPopup`): Restore while the
  window is collapsed (minimized, or shaded under a layout that shades) or
  zoomed (maximized under `window.zoom: "maximize"`); Move for a window
  that moves (not a fixed modal), not zoomed and on the screen (a shaded
  window still moves by its title bar; Windows grays Move only while
  maximized, and a minimized window here has nothing on the screen to
  move); Size for a resizable window neither collapsed nor zoomed; Minimize
  with a collapse box and not collapsed; Maximize with a zoom box and not
  zoomed on the screen (a window minimized while maximized offers it beside
  Restore: Windows clears WS_MAXIMIZE as it minimizes, and either brings it
  back maximized); Close when the Close box would close the window (`closable`, or,
  under `dialog.caption: "titled"`, a modal's `onCaptionClose`). Close is the default item (`isDefault`, the
  `default` state, which Windows 98 draws bold; Wine's `SetMenuDefaultItem(…,
  SC_CLOSE)`) and shows ALT+F4 (`"⌥F4"`, drawn in the menu's glyph
  spelling). Item ids are `${appId}_${windowId}_system_<command>`. Each
  carries user.exe's access key (`CLASSICY_WINDOW_SYSTEM_MENU_ACCESS_KEYS`:
  **R**estore, **M**ove, **S**ize, Mi**n**imize, Ma**x**imize, **C**lose;
  audit 4.12, shell addendum B7), typed in the open menu under
  `layout.menu.accessKeys` and `menu.keys: "windows"`. Move and
  Size start the keyboard modes (above).
- **The icon's double-click** closes the window through the Close box's
  path, its `onBeforeClose` veto included, and nothing when it cannot close
  (Wine's `NC_HandleNCLButtonDblClk`: SC_CLOSE for HTSYSMENU, unless Close is
  grayed); the press that ends its first click opens no menu, the
  double-click hides the one the first opened, and it never reaches the
  caption's own double-click.
- **ALT+SPACE and ALT+F4** (WIG App. B, Table B.2, p.358): `ClassicyDesktop`
  binds them on the document only under the flag
  (`useClassicyWindowShellKeys`, internal), for the focused window (the
  focused app's focused, open window, a modal included). ALT+SPACE runs the
  window's `systemMenu` command with no point and prevents the key's
  default when the menu opens, in a text field too (macOS gives Option+Space
  as a non-breaking space; this differs on purpose from the shortcut
  dispatcher, which leaves Option-only chords to a text field); a held
  key's repeats open nothing more. ALT+F4 runs its `close` command, so a
  window that cannot close stays open (Windows ignores ALT+F4 when Close is
  unavailable) and a veto holds, closes any open contextual menu with it,
  and prevents the key's default whenever a window is focused; with none it
  does nothing. Both skip an event already `defaultPrevented` (a menu
  shortcut, a keyboard mode). Windows takes both keys before a page on a
  Windows host (ALT+F4 closes the browser), so they reach Classicy where
  the browser lets them through: macOS delivers them as Option chords.
- **ALT+F6 and ALT+SHIFT+F6** (WIG App. B, Table B.2, p.358, "Switch to the
  next window (modeless-compatible)"; shell addendum B20): under a layout
  with `taskbar` (Windows 98), not keyed on this flag, the same hook
  (`useClassicyWindowShellKeys(systemMenu, { switchWindows })`) activates
  the focused app's next or previous window through its `activate` command:
  of its open, unminimized, non-modal windows, palettes included, in
  ascending `zOrder` (then id), the one after (or before) the focused one,
  wrapping (`classicyWindowShellSwitchTarget`); nothing while a modal is
  focused or with no other window. The key's default is prevented whenever
  an app is focused. Without a taskbar it is not bound.
- Analytics: each opening tracks `contextMenu` with `show: true` (a title
  bar right-click once, as before); no pageview, since the menu is no
  window. Under every other layout a title bar right-click resolves as
  anywhere in the window, the icon is inert (`ClassicyWindowTitleBar` gets
  no icon handler, and its press is the title bar's, a drag), the
  `systemMenu` command reports `false`, and no key is bound.

The pure `classicyWindowSystemMenuItems(state, handlers)`
(`ClassicyWindowSystemMenu.ts`, exported) builds that menu: `state` is
`{ appId, windowId, kind: "document" | "modal" | "utility", minimized,
maximized, offScreen, movable, resizable, minimizable, maximizable,
closable }` (`ClassicyWindowSystemMenuState`; `minimized` is collapsed,
`offScreen` not drawn), `handlers` one function per command
(`ClassicyWindowSystemMenuHandlers`: `restore`, `move`, `size`, `minimize`,
`maximize`, `close`), and it returns the `ClassicyMenuItem[]` above, with
`CLASSICY_WINDOW_SYSTEM_MENU_TITLES` as titles and
`CLASSICY_WINDOW_SYSTEM_MENU_CLOSE_SHORTCUT` (`"⌥F4"`) on Close;
`classicyWindowSystemMenuItemId(appId, windowId, command)` and
`classicyWindowSystemMenuItemIdPrefix(appId, windowId)` spell the ids.

Each mounted window, modals included, also registers in the core's window
registry (`ClassicyWindowRegistry.internal.ts`, internal: not exported), for
a surface that lists windows or acts on one, such as the Windows 98 shell's
taskbar (plan 0020-w98). Its entry holds what the store record does not:
`appId`, `windowId`, `title` (the caption's: under `dialog.caption:
"titled"` an untitled modal's is its app's display name), the resolved
`icon`, `modal`, `windowType`, `closable` (whether its Close closes it:
`closable`, or, under `dialog.caption: "titled"`, a modal's
`onCaptionClose`), `zoomable` (whether it draws a zoom box: `false` for a modal or
utility window under `window.zoom: "maximize"`), `collapsable` (whether it draws a collapse box:
`false` for a modal or utility window under `window.collapse: "minimize"`),
`resizable` and `movable` (`false` for a fixed modal), and `run(command)`, which carries a command out through the
path the window's own box or click takes, so its sounds, analytics, the
`onBeforeClose` veto and the zoom geometry are unchanged: `activate` focuses
it; `minimize` collapses it (`false` without a collapse box, which a modal
or utility window lacks under `window.collapse: "minimize"`, or when already
collapsed); `restore` expands a collapsed window (a minimized one comes back
as it was, maximized included), else un-zooms a zoomed one, then focuses it
(`false` when it is neither; a modal's or palette's ignored collapse under
minimize, or its ignored zoom under maximize, is neither); `maximize` zooms
it (maximizes it under `window.zoom: "maximize"`), then
focuses it (`false` without a zoom box, on a modal, or when already zoomed,
except that a window minimized while maximized, under `window.collapse:
"minimize"`, comes back maximized, as Windows' SC_MAXIMIZE shows it);
`close` runs the close box's path, veto included, or, for a non-closable
modal under `dialog.caption: "titled"`, its `onCaptionClose` (`false` when
it has neither); `move` and `size` start the keyboard Move and Size modes
(above; `false` where a mode is refused, while one is already in effect on
the page, or during a pointer drag of the window), and any other command
ends the window's mode where it is first. `systemMenu` opens the window
pop-up menu (below), at `at` when given (a taskbar button's right-click),
else dropped from the caption with its first item selected, as ALT+SPACE
opens it; it reports `false` under a layout without `window.systemMenu`, and
for a window off the screen (minimized, or a palette hidden with its app)
given no point. `place` (`{ type: "place", position, size?, maximized? }`,
plan 0020-w98 E1: the taskbar's Cascade Windows, Tile Windows and their
Undo, Windows' `CascadeWindows`, `TileWindows` and `SetWindowPlacement`)
moves the window to `position` (its outer top-left, the record's
`position`, rounded) and, when it is resizable, gives its content `size`
(never below `minimumSize`, nor taller than its `max-height`,
`--window-max-height-reserve`, lets CSS draw it, so the stored size is the
drawn one), with no activation and no sound; a maximized
window is restored first, its zoom cleared and the rect it remembered
dropped (the zoom event carries `cause: "resize"`), and with `maximized:
true` a window that can maximize takes the work area afterwards, the rect
given being the one its Restore returns to (stored as `restoreRect`); it
reports `false` for a window not drawn (minimized, shaded, its app hidden,
or a palette hidden with its app), a fixed modal, and one in a keyboard
mode or a pointer drag. The entry's `geometry()` reads, when asked, where a
drawn window is: `rect` (the record's `position` and the content size it is
drawn at), `restoreRect` (while maximized, the rect its Restore returns it
to: this mount's, else `restoreRect`, else the rect it opened at; otherwise
`rect`), `maximized`, `chrome` (each axis's frame padding and border,
summed) and `minimumSize`; `undefined` while it is not drawn. Every command reports `false` while the window is closed. The entry is updated in place when a
published value changes (the window keeps its place in the list) and removed
on unmount; a StrictMode phantom cleanup's stale token removes nothing.
Registering adds no DOM, no attribute and no store field, under every
package.

**`ClassicyWindowFrame`** — presentational chrome only (no store coupling;
usable pre-boot): `title?`, `children` *, `className?`, `width?`. It draws the
window's own title bar (`ClassicyWindowTitleBar`, always focused, with no
control boxes or icon) over its body, inset by the window's frame ring and
ruled off from the body; the `classicyWindowFrameTitleBar` and
`classicyWindowFrameTitleText` classes are gone (see "Migrating to Appearance
Packages", §5).

**`ClassicyWindowTitleBar`** — the title bar both chromes draw, so an
Appearance Package skins one title bar. Presentational: it reads no store and
dispatches nothing; `ClassicyWindow` passes its own handlers in. It merges
`className` and `style` onto its root (`.classicyWindowTitleBar`).

| Prop | Type | Notes |
|---|---|---|
| `title` * | `string` | `""` draws one title-less center band (`classicyWindowTitleCenter`) |
| `icon` / `hideIcon` | `string` / `boolean` | the proxy icon before the title (document variant) |
| `variant` | `"document" \| "utility"` | default `"document"` (side bands around the title); `"utility"` draws the windoid's center band and no title text |
| `modal` | `boolean` | adds `classicyWindowTitleBarModal`; never a zoom box |
| `onClose` / `onZoom` | `() => void` | each draws its box (a `data-classicy-control` wrapper) and is called, with no arguments, by a click, Enter or Space |
| `closeDisabled` | `boolean` | draws the close box unavailable, `onClose` given or not: the `disabled` state, `aria-disabled="true"`, `tabIndex` -1 and no handler (its click, Enter and Space do nothing). `ClassicyWindow` passes it under `layout.dialog.caption: "titled"` for a modal that cannot close (no `closable`, no `onCaptionClose`), as Windows grays an unavailable Close; Windows 98 draws it embossed and unpressable, and Platinum and System 7, which never get it, would draw it as their close box. Without it the box renders as before |
| `zoomDisabled` / `collapseDisabled` | `boolean` | draws the zoom (not on a modal bar) or collapse box unavailable, its handler given or not, as `closeDisabled` draws the close box. `ClassicyWindow` passes one under `layout.window.zoom: "maximize"` for a primary window that has the other box alone, Windows 95/98's Minimize and Maximize pair (Wine's `NC_DrawCaption`); Windows 98 draws it embossed and unpressable. Without them the boxes render as before |
| `onCollapse` | `(e: MouseEvent<HTMLDivElement>) => void` | draws the collapse box; called by its click |
| `onCollapseKey` | `() => void` | Enter or Space on the collapse box; without it those keys click the box |
| `onHelp` | `() => void` | draws the help box, Windows' "?" caption button (a dialog's What's This? button, WIG Ch.8 "Appearance and Behavior", p.145; Ch.12 "Context-Sensitive Help", p.273): `.classicyWindowHelpBox` in a `data-classicy-control="help"` wrapper, last in the DOM (a package places it with `order`; Windows 98 just left of Close), named `"Help"` (`labels.help`), called with no arguments by its click, Enter or Space, named in a tooltip under `buttonTooltips`. Its wrapper also carries `data-classicy-whats-this` (`CLASSICY_WHATS_THIS_COMMAND_ATTRIBUTE`), so a press on it passes through the What's This? mode and its second click ends it. `ClassicyWindow` passes it under `balloonHelp.contextHelp` "whatsThis" (Windows 98) for a `modal` that is not an alert (no `ClassicyWindowAlertTypeContext`: a message box has no "?" button) while its content holds a described control (`classicyHasHelpAnchorWithin`, checked after each commit), starting the mode over the window (`startClassicyWhatsThis`), and likewise for a modeless window given its `contextHelp` prop (a property sheet); every other window and layout gets none. Without it no box is drawn |
| `onTitleMouseDown` / `onTitleDoubleClick` | handlers | on the title area, the drag handle |
| `onIconMouseDown` / `onIconDoubleClick` | `(e: MouseEvent<HTMLDivElement>) => void` | on the proxy icon (`.classicyWindowIcon`), before the title area hears the event (a double-click handler calls `e.stopPropagation()` to keep it from `onTitleDoubleClick`). Without them the icon is inert, and its element carries its class alone. `ClassicyWindow` passes them under `layout.window.systemMenu`: the press opens the window pop-up menu, the double-click closes the window (WIG Ch.6 "Title Bar Icons", p.78) |
| `labels` | `{ close?, zoom?, collapse?, help? }` (`ClassicyWindowTitleBarLabels`) | the boxes' accessible names, each defaulting to `"Close"`, `"Zoom"`, `"Collapse"`, `"Help"`; `ClassicyWindow` names the collapse box `"Minimize"` under `layout.window.collapse: "minimize"`, and the zoom box `"Maximize"`, `"Restore"` while maximized, under `layout.window.zoom: "maximize"` (WIG Ch.6 "Title Bar Buttons", p.80; "Maximizing Windows", p.84) |
| `utilityTitle` | `boolean` | a `"utility"` bar draws its title too: `.classicyWindowTitleText` (no icon, no side bands) before the `.classicyWindowTitleCenter` band. `ClassicyWindow` passes it under `layout.window.utilityTitle: true` (Windows 98: a tool window's small caption carries its title). Without it, or with an empty `title`, a utility bar renders as before; a document bar ignores it |
| `buttonTooltips` | `boolean` | each box names itself (its label) in a tooltip once the pointer has rested on it 500 ms (Windows' automatic delay, Wine's `TTDT_AUTOMATIC`), whatever Balloon Help says (`useClassicyBalloonHelp`'s `force`), below the box, `aria-describedby` pointing at it while shown; a press on the box hides it until the pointer comes back. `ClassicyWindow` passes it under `layout.window.captionTooltips: true`. Without it no box runs the balloon hook, and the boxes render as before |
| `className` / `style` | passthrough | onto the root |

The structure is two SCSS mixins in `Window/ClassicyWindowTitleBar.scss`
(`classicy-window-title-bar`, `classicy-window-title-bar-active`) that
`ClassicyWindow.scss` and `ClassicyWindowFrame.scss` include under their own
roots, so the title bar's selectors are `.classicyWindow .classicyWindowTitleBar …`
or `.classicyWindowFrame .classicyWindowTitleBar …`. Rendered on its own,
outside a `ClassicyWindow` or `ClassicyWindowFrame`, the title bar is
unstyled. Platinum draws the stripes with `platinum-title-bar-stripes` (§5,
"System art"). The control boxes are `role="button"` elements named
`"Close"`, `"Zoom"` and `"Collapse"` (`aria-label`), unless `labels` names
them otherwise.

### 4.2 Buttons & toggles

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyButton` | `isDefault?`, `disabled?`, `depressed?` (draw it held down, e.g. while its menu is open), `onClickFunc?`, `buttonShape? ("rectangle"\|"square")`, `buttonSize? ("medium"\|"small")`, `buttonType?`, `padding?/margin? ("sm"\|"md"\|"lg"\|"xl")` | forwardRef to `<button>`; accepts remaining button HTML attrs. Each `padding` class names its horizontal padding `--classicy-button-padding-inline` (both sides in the base sheet), so a package can move part of it from one side to the other and keep the sum (System 7's `pushButton.labelShift`). `accessKey?` (one character; `""` for none; the remaining chapters' audit's 4.11): read only under the package's `layout.menu.accessKeys` (Windows 98), its first match in the button's text is wrapped in `<span data-classicy-part="access-key">` (Windows 98's `_Button.scss` underlines it), and Alt and the key, in the window holding focus, focuses and clicks the button, as does the key alone from a button, a check box or an option button (one register with `ClassicyControlLabel`'s keys, unique per window, a menu bar's title first outside a modal window, ahead of a ⌥ chord). Under `"auto"` a button given none takes the first free character of its text, except one reading OK or Cancel, which Return and Escape reach (WIG Appendix B Table B.5, p.360: "Avoid assigning access keys to OK and Cancel"). Under Platinum and System 7 a given `accessKey` is the native `accesskey` attribute, as it was |
| `ClassicyBevelButton` | `mode? ("push"\|"toggle"\|"radio"\|"popup")`, `bevelWidth? ("small"\|"medium"\|"large")`, `icon?`, `on?`, `mixed?`, `onChangeFunc?(on)`, `popupArrow? ("small"\|"large")`, `popupDirection? ("horizontal"\|"vertical")`, `menuItems?` (`ClassicyMenuItem[]`), `popupContent?`, `popupTrigger? ("click"\|"hold")`, `popupPlacement? ("below"\|"right")`, `popupAlign? ("start"\|"center")`, `popupAnchorInset?` (`{top?, bottom?, left?, right?}`, or a function of the button returning one, called each time the surface opens), `popupHoldDelayMs? (500)`, `square?` (square bevel, as in a toolbar), `iconAlt?` (the icon's alt text; omit when the button has a text label), `className?` | auto-squares inside a toolbar. With `menuItems` (or `popupContent`, e.g. `ClassicyPopUpSlider`) it opens a Platinum menu below or to the right of itself (HIGOS8 p.32), flipping when there is no room. `click` trigger (default in `popup` mode): quick click = sticky menu, press held past the hold delay = standard press-drag-release menu. `hold` trigger (default in other modes): click keeps the button's own behavior, a long press shows the options (tool palettes), and a press let go anywhere (or lost) before the hold delay opens nothing. Enter/Space or Down Arrow open it from the keyboard. Under `layout.balloonHelp.unlabeledTips` (Windows 98) a button with no text children and an accessible name (`aria-label`, else `iconAlt`) shows that name as its ToolTip, balloon help on or off (§4.8), unless `nameTip={false}` (for a button the package's stylesheet labels with that name: `ClassicyAlert`'s Help button, which Windows 98 draws as a push button reading "Help"); its pop-up menu, outside any window, gives no menu status text (`layout.menu.itemHelp`) |
| `ClassicyBevelButtonPopup` | `id` *, `anchor` * (`{top, bottom, left, right}`), `side` * (`"below"\|"right"`), `buttonRef` *, `onClose` *, `align? ("start"\|"center")`, `menuItems?`, `content?`, `aside?` (`ReactNode`), `menuScrollMargin?` (px), `label?`, `focusFirstItem?`, `keyboard?`, `className?`, `style?` | the surface a pop-up bevel button reveals, usually reached through `ClassicyBevelButton`'s `menuItems` or `popupContent`: a menu (`role="menu"`) or a panel (`role="dialog"`, `classicyBevelButtonPopupPanel`) in a fixed portal on `#classicyDesktop`, placed against `anchor` by `classicyBevelPopupPlacement` inside the menu bounds and closed by a press outside it (not on `buttonRef`), Escape, a scroll or a resize. `aside` is drawn as the surface's first child, before the menu or the panel's content (the Windows Start menu's banner, plan 0020-w98 §3); without it the surface's DOM is unchanged. `menuScrollMargin` is how far its menu's scroll cap (`ClassicyMenu`) keeps the list, and its submenus, from the bounds' bottom: absent, the pop-up menus' 4 px, as before; the taskbar's Start menu and tray pop-ups pass 0, since they sit flush on the taskbar band's top edge, where the bounds end, so a menu that fits there is drawn whole instead of scrolling by those 4 px (plan 0020-w98 §2); the surface's DOM is the same either way. In a menu the arrow keys walk the items shown: an item inside a closed submenu (drawn `display: none`) is passed over. Platinum draws the item the arrows walk to with the highlight the base sheet gives the item under the pointer (`--color-theme-04`, white text) and no browser focus ring, as Mac OS 8 marks the item being chosen only by its highlight (HIGOS8 Ch.4, "Menus"; `_BevelButton.scss`, `.classicyBevelButtonPopup .classicyMenuItem:focus-visible:not(.disabled)`); before 3.8 it drew the browser's ring around the unhighlighted item. `keyboard` makes its menu take the keyboard as Windows' menu loop does (the taskbar's Start menu and tray pop-ups pass it): the arrows walk dimmed items too (Wine's `MENU_MoveSelection` passes over separators alone; `focusFirstItem` then focuses the first item, dimmed or not), Down and Up reach the menu from wherever the focus is (the first item, the last), and the menu never closes for idleness; absent (every other surface), the arrows walk the enabled items from inside the menu and an idle menu closes after 15 seconds (HIGOS8 p.92), as before; a panel ignores it |
| `ClassicyHelpButton` | `onClickFunc?`, `label? ("Help")`, `disabled?`, `nameTip? (true)` (`ClassicyBevelButton`'s: `false` keeps `label` off the `layout.balloonHelp.unlabeledTips` ToolTip; `ClassicyAlert` passes it), `id?`, `className?` | HIG Help button (HIGOS8 p.86): 20 × 21 small-bevel button with the help glyph (system-art key `helpButton`); `label` is the accessible name. Place it lower left aligned with the push buttons (`margin-right: auto` in a right-aligned row), else upper right. `ClassicyAlert`'s `help` button role renders it |
| `ClassicyButtonToolbar` / `ClassicyButtonToolbarGroup` | `children` *, `size? ("large"\|"medium"\|"small")` (toolbar only; default `"large"`), `className?` | auto dividers between groups; roving-tabindex keyboard nav |
| `ClassicyCheckbox` | `id` *, `checked?`, `mixed?`, `disabled?`, `onClickFunc?(checked)`, `label?`, `labelPosition?`, `labelSize?`, `mark? ("check"\|"x")`, `isDefault?` | `mark="x"` draws an ✕ instead of the checkmark, for locales where a checkmark is not acceptable (HIGOS8 p.28); `isDefault` draws the checked box in the theme accent. `accessKey?` is its label's (`ClassicyControlLabel`'s): under the package's `layout.menu.accessKeys`, Alt and the key focuses and toggles the box (the label's underline is Windows 98's `_TextField.scss` label rule) |
| `ClassicyRadioInput` | `name` *, `inputs` * (`{id, label?, checked?, disabled?, accessKey?}[]`), `onClickFunc?(id)`, `align? ("rows"\|"columns")`, `label?` | `align` defaults to `"rows"` (side by side); `"columns"` stacks the buttons in one column. Each input's `accessKey` is its label's (`ClassicyControlLabel`'s): under the package's `layout.menu.accessKeys`, Alt and the key focuses and turns that button on; the group's title labels no control and takes none |
| `ClassicyDisclosure` | `direction?`, `label?`, `labelSize?`, `labelPosition? ("left"\|"right")`, `children` | collapsible section; `labelPosition="left"` puts the text before the triangle (default `"right"`) |
| `ClassicyTriangle` | `direction?`, `open?`, `defaultOpen?`, `onToggle?`, `interactive?` | disclosure triangle primitive |
| `ClassicyLink` | `href?`, `disposition? ("classicy"\|"browser"\|"browser-new")`, `event?`/`eventData?`, `onClickFunc?`, `disabled?` | real `<a>`; plain clicks dispatch `ClassicyDesktopOpenUrl`, modifier/middle clicks fall through to the browser; `event` form dispatches an internal action instead (anchor gets `role="button"`) |

### 4.3 Text & value inputs

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyInput` | `id` *, `onChangeFunc?`, `onEnterFunc?`, `onFocusFunc?`, `labelTitle?`, `labelPosition?`, `placeholder?`, `prefillValue?`, `type?`, `disabled?` | forwardRef to `<input>`; carries the `selected` state while focused with a selection running to its text's end, and `--classicy-input-selection-start` and `data-classicy-selection` (`all` or `tail`) with it (§4.0.1). Under `layout.text.wordSelect` `"trailingSpace"` (§8) a double-click takes the spaces after its word; under `layout.textField.contextMenu` `"edit"` a right-click (or Shift+F10) shows the field's own Edit menu (Undo, Cut, Copy, Paste, Delete, Select All) |
| `ClassicySpinner` | `id` *, `minValue? (0)`, `maxValue?`, `prefillValue?`, `wrap? (false)`, `onChangeFunc?`, `onEnterFunc?` (Return in the field), `labelTitle?` | number field with little arrows. Holding an arrow speeds up tenfold for every 3 s it stays held (steps of 1, 10, 100…). With the field focused, Up and Down Arrow (unmodified) step by one through the same clamp, taking the key's default (the native number field stepped on them too, past the clamp; WIG Ch.7 "Spin Boxes", p.128), each step tracked as `selected` as the field's own change was. Under `layout.textField.contextMenu` `"edit"` (§8) a right-click on the field shows its own Edit menu, Cut, Copy and Delete lit while it holds text (a number field's selection cannot be read). `wrap` cycles a step past `maxValue` round to `minValue` and back (by the range's span, `max - min + 1`, a held arrow's larger steps included; the up-down control's UDS_WRAP, as spin boxes "typically wrap"); a typed value is still clamped, and without `maxValue` the bottom clamps |
| `ClassicyLittleArrows` | `onStep(dir: 1\|-1, heldMs)` *, `disabled?`, `upLabel?`, `downLabel?`, `repeatIntervalMs? (120)`, `focusTarget?: RefObject<HTMLElement>` | standalone stepper, press-and-hold repeat; pair with its content inside a `classicyLittleArrowsGroup` element. A mouse press never takes focus from a focused sibling in the group (the ring and bevel are `:focus-within`); `focusTarget` makes it focus the field instead |
| `ClassicySlider` | `id` *, `value` *, `min?/max?/step?`, `orientation?`, `onChangeFunc?`, `onCommitFunc?(value, { lost })`, `tickInterval?`, `tickLabels?`, `snapToTicks?`, `ghost?`, `indicatorDirection? ("down"\|"up"\|"left"\|"right"\|"nondirectional")`, `highlighted?`, `valueLabel?`, `ariaLabel?` | the thumb points down (horizontal) or left (vertical) by default, or is a pointless knob with `"nondirectional"`; `highlighted` draws the thumb pressed (Platinum); `ghost` draws a ghost indicator that follows the pointer while it drags, and under a package whose layout says `slider.thumbDrag: "onRelease"` (Platinum, §8 "Layout declarations") the indicator stays put meanwhile and the value changes, once, on release (live otherwise; a slider without a ghost always drags live, the HIG's "live feedback"); on a vertical slider the ghost travels up the track, where the indicator lies across it. A mouse or pen press (first button) is the slider's own, not the browser's: its `mousedown` default (the engine's range drag) is prevented, while the `pointerdown`, `mousedown` and `mouseup` still reach the page; a press on the thumb grabs it where it is, so a press that never moves changes nothing, in every engine (Firefox moved the thumb to the pointer on every press), and the value follows the pointer's travel from there, on the step grid; a press on the track puts the thumb's center under the pointer (onRelease: the ghost) and drags from there; the input captures the pointer, so the release reaches it, and a drag that loses the capture, sees a move with the button up or a release only the document hears ends where it is; the value is set through the input's prototype setter with a synthetic `input` event (which `onChangeFunc` receives), and a `change` event is dispatched by hand on a release that moved it. Touch, the keyboard and the wheel stay the browser's. Under a package whose layout says `input.escapeCancels` (§8; Windows 98, WIG Ch.4 "Shortcut Keys", p.27), Escape during a mouse or pen drag puts the value back where the press found it (through the same setter, so `onChangeFunc` hears it), hides the ghost and ends the drag (`dragEnd` with `canceled: true`); its release commits nothing. `valueLabel` is the readout and screen-reader value text (defaults to the number); `ariaLabel` names a slider with no visible label. A vertical slider's track is the horizontal channel turned a quarter, and its length is `--slider-vertical-min-height` (`controlSize × 8`, 96 px under Platinum) in a container with no set height; given a height (`style`, or its container's), the track grows to fill it, less its label and the readout below it, and is never shorter; it is centered in its container, its track nudged onto the pixel grid by `left` (under half a pixel, as a submenu's wrapper; `nudgeClassicyOntoPixelGrid`) after every render. With ticks they run beside the track, and tick labels beside their ticks. The look is the package's: Platinum draws the HIGOS8 figures pixel for pixel (Figures 2-18 and 2-19 at rest: a 7 px etched channel with one-pixel pixel-art ends, a 15 × 16 pixel-art indicator in the theme's lavender ramp lit from the top left, its flat side 3 px past the channel and its point 6 px past it, Figure 2-18's 3 × 8 tick marks; the 1996 draft's Figure 13, a four-gray screenshot whose grays are the ramp's, for the vertical channel and the left-pointing indicator, which is lit from the top left too, not the down one turned; the up- and right-pointing indicators, which no figure draws, lit by the same rule; pressed or highlighted, the same art every ink a step down the ramp, Figure 2-17's tone, since that figure is 2-18's slider resampled a row and a column larger; a pointless knob centered on the channel, turned under the same light on a vertical one; a gray ghost; the `slider` knob family, every placement derived from it), its channel's three flat rows reading `--classicy-slider-track` (an image, e.g. a `linear-gradient`) first, which the color picker sets on its channel sliders. The base sheet resets Firefox's thumb border and 0.5em corner radius, which would clip a package's thumb art round, and raises the track layer (`z-index: 1`, the stack `isolation: isolate`) above the tick rail, so a thumb overhanging the input is never painted under a tick |
| `ClassicyTextEditor` | `content?`, `prefillValue?`, `onChangeFunc?`, `autoHeight?`, `border?`, `labelTitle?`, `fitsScrollBars? (false)`, `initialCaret?` (a character offset, clamped to the text: the caret put back when the editor mounts, without focusing or scrolling the field), `onCaretSettled?(caret)` (the selection's start once it has not moved for 200 ms, when it changed, and once more on unmount while due), `initialScroll?` / `onScrollSettled?` (its scroll area's, the `<textarea>` being the viewport) | plain textarea. The four view-state props are what `useClassicyWindowViewState` hands a document's editor (SimpleText's plain-text windows, under `layout.window.restoreViewState`); absent, the caret starts at the beginning and nothing is reported. `autoHeight` grows the field with its text, at least three control heights: by CSS `field-sizing: content` where the browser has it (Chrome 123), else the editor sets the field's height to its scroll height whenever the text, the field's width or a loaded font changes (Firefox, Safari, Chrome 120–122), and removes it with `autoHeight`. `fitsScrollBars` keeps both bars drawn (`fits`) while the text fits, for a document editor that fills its window; SimpleText passes the package's declaration (`useClassicyFitsScrollBars()`), so its plain-text window keeps its bars under System 7. Under `layout.text.wordSelect` `"trailingSpace"` (§8) a double-click takes the spaces after its word, never a line break; under `layout.textField.contextMenu` `"edit"` a right-click on the `<textarea>` shows its own Edit menu |
| `ClassicyRichTextEditor` | `content` *, `onChangeFunc?(markdown, initialMarkdownNormalize?)`, `editorRef?` | MDXEditor-backed markdown. Its toolbar's tips open in the desktop it is in (a `classicyRichTextEditorPopups` element appended to its root's `.classicyDesktop`, `document.body` outside one, MDXEditor's `overlayContainer`), drawn by the package (§4.8). `onChangeFunc` also hears MDXEditor's own rewrite of the loaded `content`, once, with `initialMarkdownNormalize` `true`, so a caller comparing the text with what it loaded (SimpleText's unsaved check) can tell it from an edit. Under `layout.textField.contextMenu` `"edit"` (§8) a right-click on the text (the content editable, never the toolbar) shows its own Edit menu, the selection put back before each command |
| `ClassicyFileInput` | `id` *, `accept?`, `multiple?`, `maxFiles?`, `maxFileSizeMb?`, `onChangeFunc?(files: File[])` | forwardRef handle `{ addFiles(File[]) }` |
| `ClassicyDatePicker` | `id` *, `onChangeFunc?(date)`, `prefillValue?`, `minValue?/maxValue?` | defaults to the Classicy virtual clock (`DateAndTime.dateTime`); re-syncs when `prefillValue` changes to a different moment |
| `ClassicyTimePicker` | `id` *, `onChangeFunc?(date)`, `prefillValue?`, `minValue?/maxValue?` | defaults to the Classicy virtual clock, like the date picker; re-syncs when `prefillValue` changes to a different moment |
| `ClassicyPopUpMenu` | `id` *, `options` * (`{value, label, icon?}` or `{groupLabel, options}` entries), `selected?`, `onChangeFunc?`, `size? (incl. "mini")`, `label?`, `disabled?` | Platinum select; group entries render `<optgroup>`-style titled, non-selectable runs. A list too long for its space scrolls as Mac OS menus do (HIG7 pp.78, 83), with no scroll bar: an indicator over the first or last row while items lie hidden past that end (`data-classicy-part` `menu-scroll-up` / `menu-scroll-down`, `.classicyPopUpMenuScrollArrow` + `Up`/`Down`, `aria-hidden`, a fixed-position sibling of the list that the package draws), and the list scrolls a row at a time while the pointer rests on one; the wheel over an indicator scrolls it (by rows for a wheel that counts lines), and the keyboard's highlight scrolls it clear of the indicators (scroll padding a row tall). Opened aligned and scrolled, the selection never lands under an indicator: it sits a row in from that end |
| `ClassicyListBox` | `id` *, `options` * (`{value, label, icon?, disabled?}[]`), `selectionMode? ("single"\|"multi")`, `selected?: string[]`, `onChangeFunc?(values)`, `onActivateFunc?(value)` (double-click/Enter), `onActivateSelection?(values)`, `visibleRows?`, `label?`, `accessKey?` (the label's, `ClassicyControlLabel`'s: drawn and taken only under `layout.menu.accessKeys`; Windows 98's Open With gives its list C), `disabled?`, `checkboxes? (false)` | List Manager scrolling list; multi = plain-click replaces, ⌘/Ctrl-click toggles, Shift-click/Shift-arrows extend; selection follows the keyboard. Under the active package's layout (§8, "Layout declarations"; Windows 98 declares all three): `selection.selectOn: "press"` selects at the button-1 press (a plain press on a selected row of a multi list waits for its click to reset the selection to it; a check list toggles at the press; button 2 never selects); `selection.dragRange` selects the rows a press drags across, scrolling toward a pointer past the list's ends; `selection.modifiers: "windows"` makes Control-Shift-click set the anchor's range to the anchor's state, keeping the rest, and a double-click call `onActivateSelection` with the selected values (in the list's order) in place of `onActivateFunc`, where it is given. Under `selection.pageKeys: "move"` Page Up and Page Down select the first or last row shown, or a page further (Shift extends); under `selection.keyboard: "windows"` a multi list's Control, ⌘ or Option with a navigation key moves the focused row without selecting, and Shift+F8 toggles Add mode (`data-classicy-selection-mode="add"` on the `role="listbox"` root; the keys and typing move alone, Space toggles and moves the anchor, Shift extends keeping the rest). Its vertical bar shows while the rows overflow, or always (in the `fits` state while they fit) under a package whose layout says `scrollBar.fitsBars: "shown"` (§8). `checkboxes` (multi only) makes it a multiple selection list box in the WIG's sense (Ch.7 "Extended and Multiple Selection List Boxes", pp.122-123, Figure 7.15): a `<span data-classicy-part="list-check" aria-hidden>` before each row's icon and label (the row's `aria-selected` carries the choice), the root `classicyListBoxCheckboxes`, a plain click or Space toggling that row alone (no range), the arrows, Home, End and typing moving the keyboard row without choosing. The base sheet hides the part, so under Platinum and System 7 the chosen rows highlight as in any multi list; Windows 98 draws the flat check box (a ButtonShadow ring outside a ButtonFace one, the 7 × 7 check while the row is chosen; Ch.13 "Flat Appearance", p.309) and leaves the chosen rows plain. No bundled list uses it: the one list box Classicy ships (the Control Strip control panel's modules) chooses the row to reorder, a single selection. The root carries `inactive` from its scroll area (the states table) |
| `ClassicyComboBox` | `id` *, `options` * (flat options and/or `{groupLabel, options}` groups), `prefillValue?`, `filter? ("startsWith"\|"contains"\|false)`, `freeText? (true)`, `onChangeFunc?(text)`, `onSelectFunc?(value, option)`, `placeholder?`, `label?`, `disabled?` | editable field + arrow; suggestion menu reuses the PopUpMenu look/flip logic and its scroll indicators; focus stays in the input (`aria-activedescendant`). Under `layout.textField.contextMenu` `"edit"` (§8) a right-click on the field shows its own Edit menu |

### 4.4 Labels, grouping, display

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyControlLabel` | `label?` (text or rich content, a `ReactNode`), `labelFor?`, `id?` (the `<label>`'s id, for `aria-labelledby`), `labelSize?`, `icon?`, `direction?`, `disabled?`, `onClickFunc?`, `accessKey?` (one character; `""` for none) | renders nothing when label empty; the row is a focusable `role="button"` only with `onClickFunc`. `accessKey` (WIG Ch.4 "Access Keys" (p.27); Ch.8 "Navigation in Secondary Windows" (pp.148-149); the Windows 98 audit's 8.9), read only under the package's `layout.menu.accessKeys` (inert under Platinum and System 7, which declare none: Mac OS had no access keys): its first match in the label's text (the key's own case first; inside the element of a rich label that holds it) is wrapped in `<span data-classicy-part="access-key">`; Alt and the key, in the window holding focus (its `.classicyWindow`, else the document; with focus on the page, the front modal or active window), focuses the control (`labelFor`'s element, else the row itself when clickable, else the first focusable control among `children`) and, for a check box, an option button or a button, clicks it (a text field's text is selected), as Windows' dialog manager does; the key alone does the same while focus is on a check box, an option button or a button. Labels of one window sharing a key are moved between, none clicked (a development build logs a `"Dialog"` warning, once per set: WIG p.27 asks a key "unique within the scope of its interaction"); a disabled or hidden control is skipped. Alt and the key listens in the capture phase on `window` and `preventDefault`s the key it takes, so it wins over a menu item's Option (⌥) equivalent of the same chord (the remaining chapters' audit's 4.14; WIG Ch.4 "Shortcut Keys", p.27), which the menu-shortcut dispatcher then skips; the key alone listens in the bubble phase, after the focused control's own handler, and never from a tab (a tab control takes letters). Left alone: a key a handler took, Control or Command held, a key a menu bar's title holds outside a modal window (the bar takes it, WIG Ch.7 p.143), focus in a menu or a menu shown on Windows' keyboard, and on a Mac focus in a text entry (Option types a character there). `ClassicyButton`, `ClassicyCheckbox`, `ClassicyRadioInput`'s buttons and `ClassicyTabs`' tabs join the same register (`useClassicyLabelAccessKey`), so a window's keys are unique across all of them. Under the package's `layout.menu.accessKeys` `"auto"` (Windows 98) every label of a focusable control given none takes the first character of its text no other label of its window holds, an explicit key reserved first (labels resolved in document order, again whenever one mounts, unmounts or changes); a label with no key under `"explicit"`, or any label under a package that declares no `layout.menu.accessKeys`, registers nothing |
| `ClassicyControlGroup` | `children` *, `label?`, `title?` (`ReactNode`; overrides `label`), `backgroundColor?` (painted behind the title so it masks the frame line; match the surface the group sits on; default: the package's window face, Platinum `var(--color-system-03)`), `variant? ("primary"\|"secondary")`, `checkboxTitle?`, `popUpMenuTitle?`, `columns?`, `layout? ("default"\|"form")` | fieldset-style group; title can be a checkbox or popup. `layout="form"` is the HIG two-column label/control grid (labels 5px from fields, rows 6px apart; give controls `labelPosition="left"`) |
| `ClassicyControlGroupFormRow` | `children` *, `justify? ("start"\|"end")` | full-width row inside a `layout="form"` group for anything that is not a label/control pair (checkbox, push button, text); `end` puts a button at the group's lower right |
| `ClassicyControlGroupStack` | `children` *, `className?` | column of group boxes 12px frame to frame (`--group-box-gap`); the content of a control panel that is a stack of groups |
| `ClassicySchemaForm` | `schema` * (a zod object), `values` *, `onChange(path, value)` *, `idPrefix` *, `path?` | the rows of a `ClassicyControlGroup layout="form"`, derived from a zod object: number → spinner, boolean → checkbox, enum → pop-up menu, string → text field (label above), a nested object → a titled group on a full-width row laying out its own fields; other types render nothing. A field's label is its `.describe()` text, else the humanized key (`speedSeconds` → "Speed seconds", `classicySchemaFieldLabel`); control ids are `<idPrefix>_<key>` for a top-level key and `<idPrefix>_<path…>.<key>` for a nested one, each segment with `%` and `.` percent-encoded so a key such as `a_b` can never take a nested field's id (`classicySchemaFieldId`); `unwrapClassicySchemaField(field)` peels `.optional()`/`.default()`/`.nullable()`/`.readonly()` and returns `{ schema, description }`, the outermost `.describe()` text winning, which is how the form reads a field's kind and label; `onChange` gets the field's full path. A number field reports its entry clamped to `.min()`/`.max()` (no `.min()`: 0, so a negative entry reports 0) and rounded for `.int()`; an empty or non-numeric entry reports nothing. Display gap (the shared spinner): an `.int()` field keeps showing the fraction typed, and an emptied field shows its minimum, until the next edit or a new value re-syncs it. No root of its own, so no `className`/`style`. The Screen Saver options and the Appearance Manager's Options tab use it |
| `ClassicyForm` | `onSubmitFunc?`, `layout? ("default"\|"dialog")`, children * | real `<form>`; always calls `preventDefault` (never navigates); make the confirming button `isDefault buttonType="submit"` so Enter submits |
| `ClassicyFormButtonRow` | `children` * | HIG dialog button row: right-aligned, `--button-gap`, group-gap above |
| `ClassicySeparator` | `orientation?` | |
| `ClassicyPlacard` | `menuItems?`, `onSelect?(id)`, `onClick?`, `disabled?`, `menuStatus?` | window-corner placard. `menuStatus` makes it the window's status bar for menu help (WIG Ch.12 "Status Bar Messages", pp.276-277, Figure 12.7): under `layout.menu.itemHelp` `"statusBar"` (Windows 98), while a menu is shown and its window is active (or it is in none), it shows the highlighted item's help (`balloon.content`, `balloon.disabledContent` while the item is disabled, nothing for an item with none) in place of its children, until the menu closes (`useClassicyMenuStatusText`, `Menu/ClassicyMenuStatusText.internal.ts`); under any other package it never changes |
| `ClassicyImageWell` | `src?`, `onDrop?(files, e)`, `selected?`, `enabled?` | drag-and-drop image slot |
| `ClassicyProgressBar` | `value?`, `max? (100)`, `indeterminate?`, `autoSwitch?`, `chasingArrows?`, `label?` | barber-pole when indeterminate (its stripes slide by animating the registered `--slide-var`; Safari 16.2–16.3 and Firefox 113–127 have no `@property`: in Safari, which draws the stripes, the bar carries `classicyProgressSlideByScript`, its keyframes stopped, and sets the offset on its `<progress>` from a frame loop along the same path, the period read once when it starts, the `<progress>` marked `data-classicy-paint-only-style` meanwhile so the pattern-origin watcher and the scroll area skip its per-frame writes; Firefox draws no stripes, `::-webkit-progress-value` being the only part they are drawn on, so nothing runs there); with `autoSwitch` an indeterminate bar becomes determinate as soon as it has a `value` |
| `ClassicyMeter` | `value` *, `min?/max? (0/100)`, `low?/high?/optimum?`, `segments?`, `showValue?`, `label?` | native `<meter>` zone semantics: the region holding `optimum` is optimal (theme accent), adjacent is suboptimal (`--color-alert`), two away is bad (`--color-error`); `meterZone()` exported. The zone is the gauge's part class (`classicyMeterOptimal`, `classicyMeterSuboptimal`, `classicyMeterBad`), which a package keys a pattern on so the zone reads without its color (WIG Ch.14 "Visual Disabilities", p.329): Windows 98 lays a WindowText 25% stipple over a suboptimal zone's blocks and the 50% checker over a bad zone's |
| `ClassicyOutput` | `id` *, `value?` or children, `htmlFor?: string[]`, `variant? ("plain"\|"inset")`, `mono?`, `label?`, `disabled?` (dimmed) | real `<output>`; `inset` is the white beveled result well |
| `ClassicyKbd` | `shortcut?` (any `parseKeyboardShortcut` spelling) or children, `variant? ("inline"\|"keycaps")` | real `<kbd>` in canonical glyph order (⌃⌥⇧⌘ + key); each modifier is a `<span class="classicyKbdModifier" data-classicy-part="modifier-<name>">` holding its glyph (inside its own cap in `keycaps`), so the text is unchanged; menu items render their `keyboardShortcut` through it. Under the package's `layout.menu.shortcutSpelling` `"names"` (Windows 98; WIG Ch.7 "Shortcut Keys in Menu Items", p.110) `inline` spells the chord by its keycaps' names joined by `+` with no spaces, "Ctrl+Shift+S" (`formatKeyboardShortcutNames`: ⌃ Ctrl, ⌥ Alt, ⇧ Shift, ⌘ Win, in that order; the key by `classicyKeycapName`: ⌫ Backspace, ⌦ Del, the arrows Up, Down, Left and Right, Escape Esc, Return Enter, Page Up PgUp, a function key as it is, a single character upper-cased), each modifier's span holding its name and the `+` after it; ⌘ is `Ctrl`, in Control's place (first) and once with ⌃, while the package's `layout.keyboard.command` is `"ctrl"` (Windows 98: Command answers to Control alone there), and for `nativeShortcut` (a prop: the browser's own editing key, a menu item's `nativeShortcut`, which `ClassicyMenu` passes) off a Mac whatever it says (WIG Ch.5 "Shortcut Keys for Transfer Operations", pp.67-68: Ctrl+X, Ctrl+C, Ctrl+V), else `Win` (`classicyCommandSpelledCtrl`, `classicyShortcutModifierNames`); `keycaps` keeps the glyphs |
| `ClassicyTabs` | `tabs` * (`{title?, icon?, accessKey?, children}[]`), `size? ("small"\|"medium"\|"large")`, `stripPosition? ("top"\|"bottom")`, `defaultTab? (0)` (the tab selected on mount, clamped), `onTabChange?(index)` | tab height and label type scale; small tabs suit dense panels. `useClassicySessionTab(appId, key)` returns `{ defaultTab, onTabChange }` to spread on it, so the strip reopens, for the rest of the session, on the tab it last showed (WIG Ch.8 p.146, "the last tabbed page"; HIG7 p.146): the Appearance Manager's and Finder Preferences' strips do, under every package. `stripPosition="bottom"` puts the strip under the panel (same DOM order; the stylesheet moves it with `order`, root class `classicyTabStripBottom`); the tabs' outline art still points up. A tab is chosen when the button comes up over it, unless the package's layout says `mouse: "windows"` (§8; Windows 98, whose tab control selects on WM_LBUTTONDOWN, Wine's `TAB_LButtonDown`), where the button-1 press chooses it and the release does nothing; the press is reported (`press`) either way. A tab's `accessKey` (one character), read only under the package's `layout.menu.accessKeys`, is drawn as the `access-key` part in its title (Windows 98's `_Tabs.scss` underlines it) and Alt and the key chooses and focuses the tab, as the arrow keys do (`press`, then `select`); a tab given none takes none, even under `"auto"`, as Windows 98's property sheets' tabs carried none (shell32.dll's "General", no `&`) |
| `ClassicyTree` | `nodes` *, `direction?` (closed triangles' direction; default right), `selectionMode? ("none"\|"single"\|"multi")`, `selectedIds?`, `onSelectNode?`, `onActivateNode?`, `onToggleNode?`, `openIds?` (the open branches: given, expansion is controlled, every click, double-click and key only reporting through `onToggleNode`, so a control outside the tree can open a branch, the Help Topics browser's Open; absent, the tree keeps its own from `defaultOpen`) | hierarchical list; a `disabled` node's `leftIcon` is dimmed by the active package's `iconDimming.disabledItem` rule where it declares one (§8, "Icon dimming"). Keys: Up, Down, Home, End and typing move the keyboard row, ⌘→ / ⌘← (or Control) open and close the focused branch, Return or Space toggles a branch or selects a leaf; under a package whose layout says `tree.keys: "windows"` (§8; Windows 98) a bare Right Arrow also expands a closed branch or moves to an open one's first child, and a bare Left Arrow collapses an open branch or moves to the row's parent (a dimmed branch never toggles; Alt and an arrow stay the browser's). Under `selection.selectOn: "press"` (§8; Windows 98) a selectable leaf or branch fires `onSelectNode` at its button-1 press (`e` the `mousedown`), the click ending it firing nothing and toggling nothing, the second press of a double-click choosing nothing (the double-click still opens or toggles it); button 2 never chooses. Under `selection.pageKeys: "move"` Page Up and Page Down move the keyboard row to the first or last row shown, or a page further, choosing nothing; under `tree.keys: "windows"` Control (or ⌘) with an arrow, Home, End, Page Up or Page Down scrolls the tree's scroller (a row, a row's height sideways, a page, an end) instead, the keyboard row and the selection staying put, so ⌘→ / ⌘← no longer open or close a branch there. The keys come from the public `useListNavigation(rows, options?)` (`options.pageRows`, a page's whole rows, turns the page keys on), which `ClassicyListBox` shares. The root carries `inactive` in an inactive window (the states table) |
| `ClassicyTable` | `columns` * (`{id, title, accessor, render?, sortable?, resizable?, width?, align?}[]`), `rows` *, `getRowId` *, `selectionMode? ("none"\|"single"\|"multi")`, `selected?: string[]`, `onSelectionChange?`, `onActivateRow?`, `onActivateSelection?(ids)` (a double-click's whole selection, under `selection.modifiers: "windows"`), `rowsDrag? (false)` (the rows start drags of their own, so a press dragged across them selects no range), `defaultSort?`, `stickyHeader? (true)`, `rowClassName?`; tree rows: `getSubRows?`, `rowCanExpand?`, `expanded?: string[]`, `onToggleRow?`; handles: `selectionApiRef?` (`{ selectAll, select?(ids), sortBy?(columnId, desc?) }`: `select` makes the rows the selection, the first the anchor and keyboard row; `sortBy` sorts by a column as a click on its title does, a missing or unsortable column changing nothing), `containerRef?` (the focusable list box, e.g. for a window's `initialFocusRef`); `scrollable? (true)` (`false`: the rows scroll in an ancestor, as the Finder's list view does in its window); `sortGroup?(row) → number` (groups the sort keeps together: each level's rows lowest group first, each group sorted in itself, the whole order reversed by a descending sort, as Explorer's folders-first compare; the Finder's list passes folders 0 and files 1 under `layout.fileList.foldersFirst`), `headerPlacement? ("inList"\|"aboveList", "inList")` (`aboveList`: the column titles above the list's scrolling region, in its scroll area's head, its own or, with `scrollable={false}`, the scrolling ancestor's: a copy, `classicyTableDetachedHeader`, `aria-hidden`, taking the container's custom properties, its table and each column as wide as the list's, padded after by the head's room past the viewport so the two scroll as far sideways; the table's own header row stays for assistive technology, laid out with no height, `classicyTableHeaderHidden`; with no scroll area the titles stay in the list) | generic Platinum list view over `@tanstack/react-table` (a core dependency); semantic `<table>` + `aria-sort`; Shift/⌘ selection over the current sorted order; arrows/Home/End/Enter/type-select keyboard. A column resize whose pointer stream is lost (window `blur`, `pointercancel`, page hidden) ends where it is, keeping the width reached. Under the active package's layout (§8, "Layout declarations"; Windows 98 declares all three): `selection.secondaryButton: "select"` selects an unselected row alone at a button-2 `mousedown` (`onSelectionChange` fires then, before the `contextmenu`, so a menu handler above the table reads the new selection) and leaves a selected row's selection as it is; `mouse: "windows"` lets only button 1 start a column resize; `input.escapeCancels` makes Escape mid-resize end it (through TanStack's own release, as a lost stream does) with the columns' widths put back as the press found them. Under `selection.selectOn: "press"` a button-1 press selects an unselected row, or applies any modified press, at once (comctl32's `LISTVIEW_LButtonDown`), a plain press on a selected row waiting for its click to reset the selection to that row; `selection.dragRange` then selects the rows a press drags across unless `rowsDrag`; `selection.modifiers: "windows"` makes Control-Shift-click set the anchor's range to the anchor's state, keeping the rest, and a double-click call `onActivateSelection` with the selected rows shown, in the visual order, in place of `onActivateRow` (not with `selectionMode="none"`). Under `selection.pageKeys: "move"` Page Up and Page Down select the first or last row shown below the pinned titles, or a page further, so the scroll area no longer pages; under `selection.keyboard: "windows"` Space selects the cursor row alone (Control or ⌘ toggling it, Shift extending, in a multi table), a multi table's Control, ⌘ or Option with a navigation key moves the `focused` row without selecting, and Shift+F8 toggles Add mode (`data-classicy-selection-mode="add"` on the container); under `tree.keys: "windows"` the tree rows expand and collapse on the bare Right and Left Arrows in place of ⌘→ / ⌘←. `render(row, expansion)` receives `{ depth, canExpand, isExpanded, toggle, emitDrag? }` so a column can draw its own disclosure (this is how the Finder list view is built); `emitDrag("dragStart" \| "dragEnd", detail?)` reports a drag the cell starts to the Appearance Package from the table's root (§8, "Package hooks"; a `dragEnd` detail must carry `lost`, `ClassicyAppearanceDragEnd`, which the type enforces); always set by the table, optional in the type so a hand-built context still type-checks. One row carries the state `focused`, the keyboard cursor (the row last clicked or arrowed to, else the first selected, else the first), whether or not the list has focus. The sorted column's body cells carry the part class `classicyTableCellSorted`, and the root publishes the sorted header's place from its left edge as `--classicy-table-sorted-start` and `--classicy-table-sorted-width` (px, both `0px` with nothing sorted; measured after each sort or column resize and as the table resizes), so a package can draw the sorted column below the last row too: Platinum draws it in `--color-system-02` in the Finder's list view only (`.classicyFileBrowserViewTableContainer`), cells and the empty list alike, as HIGOS8 Figs. 2-24 and 2-43 (Finder list views) do; generic tables keep one face. The container carries `inactive` in an inactive window (the states table) |
| `ClassicyPager` | `page` *, `pageCount` *, `onPageChange` *, `pageClassName?` (extra class for the page-number cell) | Apple Guide page control |
| `ClassicySplitView` | `children` * (2–3 panes), `direction? ("horizontal"\|"vertical")`, `defaultSizes? (number[], pct, normalized)`, `minPaneSize? (48 px)`, `onResize?(sizes)`, `onResizeCommit?(sizes, { lost })`, `splittable? (false)`, `defaultClosed? ("leading"\|"trailing")`, `onSplitChange?(closed)`, `commandsRef?` (`RefObject<ClassicySplitViewCommands>`: `split()`, `removeSplit()`, `isSplit()`) | resizable pane container; divider is draggable and keyboard-operable (ARIA separator, arrow keys). Max 3 panes — nest split views for grids. Uncontrolled after mount: persist via `onResizeCommit`, restore via `defaultSizes`. A drag whose pointer stream is lost (window `blur`, `pointercancel`, page hidden) ends where it is and commits, with `lost: true` (`ClassicyGestureEnd`; a release or key release passes `false`). The moving divider carries `dragging` from the press to the release (and through the Split command's mode); Windows 98 draws it in the halftone, Platinum and System 7 read nothing for it. `splittable` (two panes only; three warn and stay split) lets the user close and reopen the split, as WIG Ch.6 "Splitting Windows" (pp.92-95) and HIG7 (pp.170-172) describe: dragging the divider to either end of the view (past `minPaneSize`, within the divider's own thickness of the edge, `classicySplitViewClosingPane`) closes the pane it is dragged over, live, reopening if the pointer leaves the end before the release, the split keeping its location before the drag; a double-click on the divider closes the smaller pane. A closed pane stays mounted with `collapsed` (`display: none` in the base sheet); the other pane keeps its scroll bar along the split drawn (`always`) with the split box, `classicySplitViewSplitBox`, in its `barAccessories` at the closed pane's end (the start of the bar, above the up arrow or left of the left arrow, for a closed leading pane; its end for a trailing one): the divider's thickness along the bar (`--window-padding-size`), the bar's width across, the divider's resize cursor and fill; dragging it out reopens the split from that end (never below the minimum), a double-click reopens where the split last was. `onSplitChange` reports the closed pane, or `null`, on each close or reopening (feed it back as `defaultClosed`). `commandsRef`'s `split()` is the WIG's Split command (p.95), for any split view: a closed split opens in the middle, the first divider takes focus and `dragging`, its arrow keys move it, Enter sets it (`onResizeCommit`, `onSplitChange(null)` if it opened) and Escape puts it back as it was (closed again if it was), each returning focus where it was; focus leaving the divider sets it too. `removeSplit()` closes the smaller pane; `isSplit()` says whether the view is split. No bundled app splits a view (none shows two parts of one document): the capability has stories (`Controls/SplitView` `Splittable`, `Appearance/Windows 98` `Splitting`). The split box's look: Platinum the divider's window-frame border, System 7 the HIG's solid black split bar (Figure 5-41), Windows 98 a raised ButtonFace box (Figure 6.11). Under a package whose layout says `mouse: "windows"` (§8; Windows 98) only button 1 drags a divider or the split box (`isClassicyGestureButton`), and under `input.escapeCancels` Escape mid-drag puts the split back as the press found it (closed again if it was), `onResize` hearing the sizes go back, nothing committed and no `onSplitChange` |
| `ClassicyScrollArea` | `children`, `vertical?`/`horizontal? ("auto"\|"always"\|"never", "auto")`, `pairBars?` (either drawn → both), `scrollable? (true)` (`false` clips), `inactive?` (default: its window's), `lineStep? (16)`, `viewportRef?` (`Ref<HTMLElement>`: the area's `<div>`, or a `renderViewport` scroller), `viewportClassName?`, `viewportProps?`, `onScroll?`, `onOverflowChange?({ vertical, horizontal })` (whether the content overflows each axis by more than a pixel, once measured and on each change; `ClassicyWindow` decides its bars from it), `renderViewport?(viewport)` (a scroller of your own, e.g. a `<textarea>`), `head?` (content above the viewport and the vertical bar, the area's full width, scrolled sideways with the viewport: the part `classicyScrollAreaHead`, which the vertical bar starts under; the area also draws one while a descendant asks for it, as a list with `scrollable={false}` does to put its titles there), `onHeadChange?(present)` (whether the head is drawn, once and on each change, and `false` when the area unmounts while drawing one; `ClassicyWindow` marks its header `classicyWindowHeaderAboveHead` from it), `barAccessories?` (`{ vertical?, horizontal? }`, each `{ start?, end? }` nodes: controls inside that bar past its arrows, taking their length from the track, in the `scroll-accessory-start`/`-end` parts, WIG Ch.6 "Placing Adjacent Controls" (p.92); drawn only while the bar is; a split view's split box), `initialScroll?: [number, number]` (`[scrollLeft, scrollTop]` the viewport starts at, read at mount, finite and non-negative only; tried again as the content grows until reached, until the user scrolls, presses or types in the area, or for two seconds), `onScrollSettled?(scroll)` (the viewport's `[scrollLeft, scrollTop]` once no scroll event has come for 200 ms, when it differs from the last reported or `initialScroll`, and once more on unmount while due; never for `initialScroll` put back): a window's view state (`useClassicyWindowViewState`, §8 `window.restoreViewState`), and any `<div>` attribute for the root (forwarded `ref`) | a scrolling area with Classicy's own scroll bars, which an Appearance Package draws (parts and states in §4.0.1). The content scrolls natively in the viewport (wheel, keyboard, touch, selection and accessibility are the browser's), whose own bars are hidden (`scrollbar-width: none` and `::-webkit-scrollbar`); the bars are `aria-hidden` and never take focus. An arrow press scrolls a line and repeats while held, and an arrow at the end of its travel carries `disabled` (§4.0.1: the start arrow at scroll position 0, the end arrow at the maximum, both while the axis fits, set with the thumb on every scroll, so a package can draw it unavailable as WIG Ch.6 "Scroll Arrows" (p.87) asks); a track press pages toward the pointer, repeating until the thumb reaches it (while it pages, the track carries `--classicy-scroll-page-start` and `--classicy-scroll-page-length`, the stretch between the thumb and the arrow on the pointer's side from the track's start, removed when the thumb reaches the pointer or the hold ends, for a package that draws that side alone, as Windows 98 inverts it); dragging the thumb scrolls in proportion, as it goes, or on release when the package's `layout.scrollBar.thumbDrag` is `"onRelease"` (§8, "Layout declarations": the thumb stays put while a `scroll-drag-outline` part follows the pointer, snapping back over the thumb while the pointer is more than the theme's `--scroll-bar-snap-back`, else the bar's thickness times the package's `layout.scrollBar.snapBackScale`, from the bar; Escape cancels it, and the keys and the wheel wait while it is held); under `layout.scrollBar.liveSnapBack` a live drag snaps back the same way, the content returning to where the drag started while the pointer is that far from the bar and following again when it comes back, a release out there leaving it there (Windows, WIG Ch.6 "Scroll Box", p.89); a lost pointer stream ends any of them (an on-release drag scrolling nothing). The viewport is registered (a `WeakMap`, no attribute) for a file drag, which scrolls it a line at a time while the pointer rests within a line step of its edge (`startClassicyFileDrag`, §7); a `scrollable={false}` area is not registered. Content changes (elements, text, and the `class`, `style` and `hidden` attributes) are measured once an animation frame. A root made focusable by its caller scrolls for Page Up/Down, Space, Home/End and the arrows its own `onKeyDown` leaves. Thumb length and position follow Chromium's rules (`computeClassicyScrollThumb`), and each bar sits on the device-pixel grid, so a package draws exactly what the browser drew. Bars are sized by `--window-scrollbar-size`; the thumb's minimum length is the package's `min-height` (vertical) or `min-width` (horizontal), and its maximum the package's `max-height` or `max-width` (the minimum winning, as in CSS; equal limits fix its length, as System 7's square scroll box does); only px lengths count, any other value leaving that limit unset. Windows, list boxes, tables, text editors, split-view panes, the Assistant, file dialogs and the color picker scroll in one |
| `ClassicySpinner` | see inputs | |
| `ClassicyIcon` | `appId` *, `name` *, `icon` *, `label?`, `labelPosition? (below)`, `size?` (px), `onClickFunc?` (open: double-click, Enter or Space; Enter alone under `selection.keyboard: "windows"`), `initialPosition?`, `holder?`, `invisible?`, `snapTo?`/`snapOrigin?`, `positionLocked?`, `dropFolderPath?`, `filePath?`
(→ `data-classicy-file-path`), `onFileDrag?(target, point, outlineTopLeft, moved, effect) → handled` (`moved`: the pointer's travel across the holder, less its scroll, what the icon moves by on `false`; `effect`: the drop's `"move"`, `"copy"` or `"link"`, the last two only under the package's `layout.transfer`, §8), `fileDropEffects?(target) → ClassicyFileDropEffect[]` (with `onFileDrag`: the effects a target takes for what is dragged, `classicyFileDropEffects`, bounding the copy modifier and the transfer menu's items; default the target's own, a move alone into the Trash), `fileDragParts?() → ClassicyFileDragOutlinePart[]` (what the outline traces, read when the drag begins; default the icon's own image and label), `moveBy?: { by, id }` (moves by `by`, snapped to `snapTo`, each time `id` changes, never at mount or while `positionLocked`: icons moved together), `selected?` + `onSelectClick?(e)` (controlled selection) + `onSelectPress?(e)` (with `selected`: every button's press, before any drag it starts, for a caller selecting at the press), `listOption? (false)` (`role="option"` with `aria-selected`, in place of `role="button"`, inside the caller's `role="listbox"`), `tabStop? (true)` (`false`: `tabIndex` -1, for a caller keeping one Tab stop for its icons), `cut? (false)` (an item cut and waiting for a Paste, Explorer's Cut: the root carries `classicyFileCut`, which only a package's stylesheet draws, Windows 98's dither; the file browser's icon view sets it from the file clipboard, §7 "Cut, Copy and Paste"), `renaming?` + `renameText?` (the field's starting text, default `name`: the file browser's icon view passes the shown name when `layout.files.extensions` hides an extension, and puts the extension back) + `onRenameCommit?(name)` / `onRenameCancel?()` | draggable icon (non-desktop surfaces). With `onFileDrag` it drags as a file (dotted outline, can leave its window); return `false` to have it reposition in place instead. Under `layout.transfer.secondaryButton: "menu"` (§8; Windows 98) button 2 drags it too, and its release over a target shows Windows 98 SE's transfer menu (`useClassicyFileDropMenu`), whose choice calls `onFileDrag` with its effect and whose Cancel calls nothing; under `layout.transfer.copyModifier: "ctrl"` Control at the release makes the effect a copy, Control and Shift shortcuts. `dropFolderPath` makes it a drop target. Without `selected` a click toggles its own selected look; with it the icon draws what it is told, hands each click to `onSelectClick`, and reports each change of it to the package as `select` (`ClassicyFileBrowser`'s icon view keeps one selection this way). While `renaming`, the caption is a text field (`classicyIconRename`, structure in the base sheet, frame and colors the package's) holding the name, focused and selected whole: Return or its blur commits once, Escape cancels, and its presses, clicks and keys never reach the icon. Dragged by itself (no `onFileDrag`), it centers under the pointer from the first move, on any button; under a package whose layout says `mouse: "windows"` (§8; Windows 98) only button 1 drags it, and it moves only once the pointer is 4 px from the press (`CLASSICY_MOUSE_DRAG_THRESHOLD`, Windows' SM_CXDRAG), keeping where it was grabbed; under `input.escapeCancels`, Escape mid-drag puts it back where the press found it and ends the drag (`dragEnd` with `canceled: true`). Under `selection.keyboard: "windows"` (§8; Windows 98, WIG Ch.5 "Keyboard Selection", p.43) Space is the Select key and Return alone opens: uncontrolled, Space selects the icon and Control (or ⌘) with it toggles it; controlled, the icon leaves Space to its caller (the key bubbles, as a click goes to `onSelectClick`); `alias?` (a shortcut's icon: under the package's `layout.icon.aliasBadge` `"everywhere"` (Windows 98; §8) the image and a second mask pair carrying the `aliasBadge` system art, `classicyIconMaskOuter classicyIconAliasBadge`, inside a `classicyIconImage` box, as the desktop draws a shortcut; else nothing changes; `ClassicyFileBrowser`'s icon view passes `isAliasKind(_type)`, and its list view puts the badge after a shortcut's row icon in the same box) |

### 4.5 Menus

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyMenu` | `name` *, `menuItems` *, `open?` (whether the list is shown; a submenu's item passes it; omitted, shown on mount: a root menu), `orientation?` (`"horizontal" \| "vertical"`, a root menu's: its items are a menu bar's titles or a menu's items, to the keyboard and the pointer; default `"vertical"` under a `startActive` provider, else `"horizontal"`; a submenu is always vertical) | renders a menu list; a root menu takes press-drag-release, and the keyboard as the package's `layout.menu.keys` says (Return alone under Platinum and System 7, Windows' keys under Windows 98), for its whole tree ("Menu keyboard and press tracking" below); items support submenus via `menuChildren`. `isSubmenu` is deprecated and ignored. A shown list taller than the screen below it is capped so that its border box, padding and border included, ends 4 px above the screen's bottom (the bottom of its bounds: what shows of its desktop, "Where menus open" below; the pop-up menus' `POPUP_MENU_VIEWPORT_MARGIN`, unless a host that sits its menu flush on that edge provides another through the internal `ClassicyMenuScrollMarginContext`, which its submenus read too: only `ClassicyBevelButtonPopup`'s `menuScrollMargin` does, and only the Windows shell passes it) (the cap is a `max-height`, so the list's padding and border, read from its computed style, come off the room; placed on every render, so it follows a host that moves the menu after it mounts, such as a contextual menu flipping up or a bevel button's pop-up; its full height is read from its last laid-out row while uncapped) and scrolls as Mac OS menus do (HIG7 p.78): `classicyMenuListScrolls` (its rows, dividers and balloon anchors keep their height, `flex-shrink: 0`, and a row is as tall as its content unless its package sizes it), no scroll bar, the pop-up menu's indicators (`menu-scroll-up`/`-down`) over its first and last rows, a row per repeat while the pointer rests on one. The cap keeps at least 64 px of rows; a cap that holds all of the rows is no cap. An item's submenu in such a list opens fixed beside the item (the scrolling list would clip it), and a scroll closes it. The list clips its own frame-shadow pseudo-elements, so while capped `ClassicyMenu` renders an `aria-hidden` sibling over the list's box, `.classicyMenuScrollShadow`, absolute in their wrapper (the list's containing block) at the list's offset from the wrapper's padding box, fractions kept, so it moves with the list; on it each package draws its frame's shadow as it draws the frame's own (Platinum's `platinum-menu-frame-shadow` mixin, gap included; System 7's two strips), its transparent border the frame's so its padding edge is the list's, and Platinum lays its inner bevel there too (`platinum-menu-frame-bevel()`, the frame's layers less its face), over the rows, which scroll over the list's padding. That is the bevel-on-sibling contract: a package whose frame has a bevel draws it on `.classicyMenuScrollShadow` (the only surface over the rows), not on the list, so a row scrolled over the list's padding never shows through it. New items with the same number of rows keep the cap and the scroll position; another number measures a capped list again and restores its scroll position, which is forgotten once the list fits. A submenu's wrapper is nudged onto the pixel grid (under half a pixel across): a `position: relative` wrapper by `left`, any other (absolute, or fixed beside its item) by equal and opposite margins, each added in a `calc()` to the value the wrapper carries (a host's `style`, a fixed wrapper's place), which the nudge never replaces; its natural place is read with each nudge put back to that value, and a menu nudges its own wrapper and then its open descendants' in tree order, so a parent moves before its submenu; the contextual menu, a bevel button's pop-up and a pop-up menu's list are placed on whole pixels, and a pop-up's placement measures its room from the rounded edge it is placed by (an aligned pop-up slid back above the screen's bottom margin rounds its top down, so a fractional height never carries it into the margin) |
| `ClassicyMenuProvider` | `children` *, `onClose?`, `startActive?`, `idleTimeoutMs?` (default: the active package's `layout.menuBar.idleTimeoutMs`, else `15000`) | menu interaction state; an open menu closes after `idleTimeoutMs` of inactivity (`0` disables the timeout). `startActive` makes its root `ClassicyMenu` a pop-up (vertical) menu to the keyboard and the pointer; without it the root is a menu bar |
| `useClassicyMenuIdleTimeout()` | → `number` | the idle time-out a provider given no `idleTimeoutMs` uses: the active package's `layout.menuBar.idleTimeoutMs` (Windows 98: `0`, never), else `CLASSICY_MENU_DEFAULT_IDLE_TIMEOUT_MS` (15000, HIGOS8 p.92); re-renders on a package switch. The screen and window menu bars need no prop: their providers read it |
| `ClassicyContextualMenuTarget` | `menuItems` *, `children` | attach a right-click menu to any element. Under the package's `layout.keyboard.contextMenuKey` (Windows 98) Shift+F10 and the Application key open it too, from a focused element inside it ("Menu keyboard and press tracking" below) |
| `ClassicyContextualMenu` | `name` *, `position` *, `menuItems` *, `onClose?`, `flipLeftTo?`, `focusFirstItem?`, `keyboard?`, `anchor?` | low-level; usually not used directly. Placed as below ("Where menus open"), inside what shows of its desktop: at `position` where it fits, else flipped left with its right side at `flipLeftTo` (default `position[0]`, the point; a menu bar extension passes its item's right side) and up when it would pass the bottom, then pinned. Opened from below the bounds' bottom (a point in the Windows shell's taskbar band, where the bounds end: the taskbar's, the clock's, a tray icon's and a window button's menus), it is pinned flush on the band's top edge and its scroll cap keeps no margin there (`ClassicyMenuScrollMarginContext` 0, as the band's own pop-ups' `menuScrollMargin`), so a menu that fits is drawn whole; a point inside the bounds, every point on a desktop with no taskbar, keeps the pop-up menus' 4 px, as before (plan 0020-w98 E1). `focusFirstItem` focuses its first item once placed and gives the focus back, on unmount, to the element that had it; `keyboard` makes it take the keyboard while open (a capture-phase document listener: the up and down arrows walk its items, dimmed ones included, wrapping, from the focused one or, with none, Down from the first and Up from the last; ESC calls `onClose`; neither reaches anything else; every other key passes, so ENTER chooses the focused item) and drops its idle timeout. Both default to `false`. `anchor` (an `Element`) is the element it was opened from: a press on it is not a press outside the menu, so it is left to its owner (a menu opened by a press needs it, since its outside-press listener is in place before that press reaches the document) `onClose` runs on a selection, a click outside, Escape (a level at a time: an open submenu first) or the idle time-out |
| `useClassicyContextualMenu()` | → `{ showContextMenu(items, [x, y], options?), hideContextMenu() }` | imperative API. `options` (`ClassicyContextualMenuOptions`, every key optional; none opens the menu as always): `helpItem` (default: the package's `layout.contextMenu.helpItem`, else `true`; `false` leaves the leading Help item out), `placement` (default: the package's `layout.contextMenu.placement`, else `"click"`: 1 px below and right of the point; `"corner"`: the menu's top-left at the point), `focusFirstItem`, `keyboard`, `anchor` (`ClassicyContextualMenu`'s, above). The Windows shell's window pop-up menu opens with `helpItem: false` and `keyboard: true`, from the title bar's icon with it as the `anchor`. Under a package whose layout says `contextMenu.openOn: "release"` (§8, "Layout declarations"; Windows 98) a `showContextMenu` made while button 2 (or, as a macOS host raises `contextmenu` for it, a Control-press of button 1) is down is held, and the menu opens at that button's `mouseup`, heard on the document in the capture phase; a newer call replaces the held one, and a lost pointer stream or `hideContextMenu` drops it. A Windows host raises `contextmenu` at the release, so the menu opens at once there; under other packages it opens at the call, at the press on macOS and Linux hosts (Mac OS 8's Control-press) |
| `ClassicyDesktopMenuBar` | `className?`, `style?`, `placement? ("screen"\|"window")` | rendered by `ClassicyDesktop`; reads its menus from the store. It draws one Help menu (`help-menu`, the last standard menu) in every package: the system's items (About Balloon Help…, Show/Hide Balloons ⌥H), then, each after a divider, the focused app's registered items (`useClassicyHelpMenu`) and the items of the focused window's own top-level Help menus, which are merged in and not drawn as a second "Help" title (a top-level item with `menuChildren` whose `part` is `"help"`, whose id ends with `_help` or whose title is `"Help"`); the app's About is hoisted into the Apple menu first, and an app item whose `event` is `"ClassicyDesktopSetBalloonHelp"` is dropped, since the system Help has the toggle (HIGOS8 Ch.4 "Help menus", pp.91–92, Figure 4-2; HIG7 "The Help Menu", p.125). Chords keep their scopes: the app scope claims the raw `appMenu`'s, Help's included, and the system scope the Apple menu's, the system Help items' and the registered items'. `placement` defaults to the active package's `layout.menuBar.placement`; `"window"` renders nothing (the bar still runs the keyboard-equivalent dispatcher). The prop affects only this bar: windows draw a `ClassicyWindowMenuBar` when the package layout says `window`, whatever the prop says. So `placement="window"` under Platinum leaves no menus on screen (keyboard equivalents still fire), and `placement="screen"` under a window-placement package draws the screen bar and every window's bar (§8, "Layout declarations") |
| `ClassicyWindowMenuBar` | `appId` *, `windowId` *, `menuItems` *, `className?`, `style?` | a window's own menu bar, rendered by `ClassicyWindow` under its title bar when the package layout's placement is `"window"`; usually not used directly. Under a taskbar (`layout.taskbar`) it ends with a Help menu (`` `${appId}_${windowId}_help-menu` ``, `data-classicy-part="help"`; §8, "Window menu bars"). There the Help menu's system part is `classicyWindowSystemHelpItems`: the screen bar's items without the Show/Hide Balloons toggle (no ⌥H: Windows 98's ToolTips always show, WIG Ch.12 p.276; Start ▸ Settings keeps it), Help Topics (`help-topics`, H) in place of About Balloon Help… under `help.topicWindow` "winhelp", What's This? (`help-whats-this`, W, ⇧F1 drawn) after it under `balloonHelp.contextHelp` "whatsThis", starting the mode over the bar's window; without the keys About Balloon Help… alone; About <display name> last, access key A. The menus before it are `withClassicyWindowsFileMenu`'s: no Special menu (an `appMenu` menu whose id ends `_special` or titled "Special"; its items live in the Start menu and on the Trash's menu), and the File menu (id ending `_file` or titled "File") ending with a divider and Exit, its Quit item (id ending `_quit` or titled "Quit") retitled (access key X) and moved there, or, with no Quit, with Close, its Close Window item (titled so, or id ending `_closew`) retitled (C); a Quit elsewhere reads Exit in place (`withClassicyExitItem`). Root carries `data-classicy-part="window-menu-bar"`; the window root carries `classicyWindowWithMenuBar` while it draws one |
| `useClassicyMenuCloseOnOutsideMouseDown(ref)` | `ref` * (`RefObject<HTMLElement \| null>`) | call inside a `ClassicyMenuProvider`: while its menu bar is active (a title was clicked open), a mouse-down outside `ref`'s element closes the provider's menus. Both menu bars use it; a null ref closes nothing |
| `ClassicyMenuBarExtension` | `id` *, `order?`, `icon?`, `title?`, `menuItems?`, `onClick?` | add a right-side menu bar item (like the clock). Its menu hangs from the item's left side, or, where that would pass the desktop's right edge, with its right side under the item's right side, as a title's pull-down does ("Where menus open"). It portals into `#classicyDesktopMenuExtensions`: the screen bar's region, or, under a package whose layout declares `taskbar`, the taskbar's status area's (`classicyTaskbarTrayExtensions`, beside the notification icons), where its menu, kept to the menu bounds that end at the taskbar's band, is pinned upward above the taskbar and takes the keyboard (the arrows walk it, ESC closes it, no idle close), and the item is a status indicator (WIG Ch.10 "Status Notification", pp.212–213): its `title` is a tooltip after 500 ms whatever Balloon Help says, put away by a press, button 2 opens its menu at the pointer as a pop-up menu (no Help item; nothing without a menu), and a pointer press takes no focus; there it is an icon alone (WIG Ch.10 p.211, a graphic; shell addendum B16): its `icon` at 16 px, or, without one, the active package's generic application icon (`ClassicyIcons.system.files.application`, drawn as the package's image for that key: Windows 98's shell32 #3), its `title` the button's name and tooltip, and its `children` (which may hold text) not drawn; under the screen bar its button carries its class and `aria-label` alone and draws its `children` (else its `icon`), as before; it renders nothing where neither is drawn (window placement with no taskbar), and looks the region up again whenever the layout's placement or its taskbar's presence changes |

**Menu keyboard and press tracking** (WIG Ch.7, pp.97-98, 101, 104-106,
109; HIGOS8 "Sticky Menus", p.92; the Windows 98 audit's 7.1, 7.5 to 7.9
and 7.12). A root `ClassicyMenu` (one rendered with no `open`) owns a
register of its lists and items (`ClassicyMenuTree.internal.ts`) and
handles, for its whole tree, keys that reach it and presses on it. The
press tracking, the submenu time-outs and the idle time-out are every
package's (the last two only as the package's layout declares them);
everything the keyboard does is Windows' and only under the package's
`layout.menu.keys` `"windows"` (Windows 98), its access keys also only
under `layout.menu.accessKeys` and the context-menu keys only under
`layout.keyboard.contextMenuKey` (§8, "Layout declarations"). Mac OS 8's
and System 7's menus had no keyboard navigation, access keys or menu key
(HIGOS8 "Sticky Menus" (p.92), "Contextual Menus" (pp.93-95)), so under
Platinum and System 7, which declare none of the three, a menu takes
Return alone, choosing the focused item as a click does, as it always has;
a pop-up bevel button's menu keeps its own Up/Down walk and Escape
(`ClassicyBevelButtonPopup`), the root list never carries `focused`,
nothing is drawn for an `accessKey`, and Alt, F10, Shift+F10 and the
Application key are left to the browser. Under `"windows"`:

- Roving focus: every item is a `tabIndex={-1}` `<li>`; the keyboard moves
  focus between them (`:focus-visible` is the package's drawing: Windows 98
  draws its Hilight band). A root's items are a menu
  bar's titles (`orientation` `"horizontal"`, the default under a provider
  without `startActive`) or a menu's items (`"vertical"`, the default under
  a `startActive` one: contextual menus, pop-up bevel buttons' menus).
- Up and Down move through a list, wrapping and passing over dividers and,
  unless the package's `layout.menu.disabledItems` is `"browse"` (Windows
  98), dimmed items; on a closed title either opens its menu on the first
  item (Windows selects the first: Wine's `MENU_ShowSubPopup`); on a title
  whose menu is open (opened by a click, focus left on the title) Down
  enters it at its first item, Up at its last. Right opens a submenu on its
  first item, or, on a title or on a leaf of a bar's menu, moves to the next
  title (wrapping), opening its menu on the first item when a menu was open
  on the bar; Left closes a submenu back to its item, or moves to the
  previous title the same way. Home and End go to a list's ends; Return and
  Space do what a click does (a closed submenu opens on its first item; an
  open one closes every menu, as a second click does; a leaf is chosen);
  a letter or digit that is an item's access key acts on it (below);
  any other printable character jumps to the next item, wrapping, whose
  title (else image alt text) starts with it, case-insensitively. Moving off
  an item with an open submenu closes that submenu. Keys with Control or
  Command, and Alt with anything but an access key, are left to their
  owners (the keyboard-equivalent dispatcher).
- Access keys (only under the package's `layout.menu.accessKeys`:
  `ClassicyMenuItem.accessKey` under `"explicit"`, and the automatic pick
  too under `"auto"`, Windows 98; resolved per list, an explicit key
  reserved first, `ClassicyAccessKeys.internal.tsx`):
  typed in a list, Alt held or not (a Windows user keeps Alt down through
  Alt+F, X), the one item holding the key is chosen as Return chooses it (a
  submenu or a title's menu opens on its first item, a leaf runs; a dimmed
  one is only tracked, and only where the package browses dimmed items);
  items sharing it are moved between, from the current one, wrapping, none
  chosen (WIG Ch.4 "Access Keys", p.27). With the bar keyboard-active (a
  title focused, after F10 or Alt alone), a title's key opens its menu.
  Outside the menus, Alt and a title's key (`useClassicyMenuBarAccessKeys`,
  a window `keydown`) opens that title's menu on its first item, and Alt
  pressed and released alone, nothing else pressed between, brings focus to
  the bar's first title and back (closing an open menu), as F10 does (WIG
  Appendix B, Table B.2: "ALT Activate or inactivate menu bar mode"), both
  only on a bar whose titles have access keys and, for a window's bar,
  while its window is active. Alt and a title's key wins over a menu
  item's Option (⌥) keyboard equivalent of the same chord (the remaining
  chapters' audit's 4.14; WIG Ch.4 "Shortcut Keys" (p.27): "avoid ALT+key
  combinations, because they conflict with access keys"): the bar's
  listener runs in the capture phase on `window`, ahead of the
  menu-shortcut dispatcher's `document` listener, and `preventDefault`s
  the key it takes, so the dispatcher, which skips a prevented event, runs
  no ⌥ item for it; a ⌥ chord no title holds still runs its item (⌥W
  Close Window stays bound: Windows' own Ctrl+F4 is the browser's). Left
  alone when focus is in a modal window (`.classicyWindowModal`) the bar
  is not in, in a menu (a bar's title or an open menu: it takes its own
  keys), while a menu on Windows' keyboard is shown (it takes the keys
  typed, `isClassicyMenuShown`), and, on a Mac, Alt and a key in a text
  entry (where Option types a character). A bar without access keys, so
  every bar under Platinum and System 7, leaves Alt to the browser and
  every ⌥ chord to the dispatcher.
- Escape closes one level: a submenu back to its item; a bar's menu back
  to its title, which keeps focus ("leaves its menu title highlighted"); a
  title with nothing open deactivates the bar, focus going back where it
  was before the keyboard (or a title's press) brought it into the menus; a
  pop-up menu closes (its provider's `onClose`), focus going back the same
  way. F10 (no modifier) brings focus to a menu bar's first title, and back
  again: the screen bar, or a window's own bar while its window is active
  (`ClassicyWindowActiveContext`). Alt alone does the same on a bar whose
  titles have access keys (above); elsewhere it is not claimed (browsers
  keep it: Firefox shows its own menu bar). Escape closing an open
  contextual menu is this level's too: under any other layout a contextual
  menu closes as a Mac OS sticky menu does, on a click outside, a choice
  or the idle time-out.
- A root whose menu is shown while focus is outside it (a contextual menu
  opened by the pointer leaves focus on what was clicked; a pop-up bevel
  button's opened by a click, on the button) takes Escape (one level), Up
  and Down (into the deepest shown list, at its first or last item) and an
  access key of the deepest shown list (a key no item holds passes on, so
  typing continues where no item has keys) from the document, in the
  capture phase, before the focused element or a dialog around it sees
  them.
- Focus is given back where it was when the menus close (a selection, a
  close) only after the keyboard has moved it in the menus, so a menu used
  with the pointer alone leaves focus as it always did; a pop-up menu
  unmounting with the keyboard's focus in it gives focus back before its
  items leave the document.
- One item is tracked at a time: while the keyboard last moved the
  tracking, the root list carries the `focused` state (§4.0.1) until the
  pointer moves (a `mousemove` with travel; the browser's re-dispatch over
  content that moved under a resting pointer keeps it), and the keyboard
  picks up from the item under the pointer when the pointer moved last.

Every package, keyboard or not:

- Press-drag-release (`useClassicyMenuPress.internal.ts`; Mac OS 8's
  menus open on the press and choose on the release, HIGOS8 "Sticky Menus"
  (p.92), as Windows' do, WIG Ch.7 (p.97)): a press on a
  menu bar title opens its menu at once (a click no longer has to end
  first), the pointer tracks the items while the button is held (another
  title it crosses opens, as hovering an active bar does); released over an
  enabled item with no submenu, other than the one pressed, that item is
  chosen (`click()`), whatever the press began on (a title, or an item of a
  menu already open); released over the pressed title (a quick click) or
  anywhere else in the tree's menus (a dimmed item, a divider, an item with
  a submenu, another title), a menu the press opened stays open (sticky),
  the click that ends the press swallowed; released off every menu, it
  closes. A press that opened nothing (on an open title, on an item of an
  open menu) released over the item it began on is left to the click, as
  before: a second click on an open title still closes it. A lost pointer
  stream ends the press, closing a menu it opened. A pop-up root's items are
  not titles: a press there opens nothing.
- Submenu time-outs: with the package's `layout.menu.submenuDelayMs`
  (Windows 98: 400, `SPI_GETMENUSHOWDELAY`), a submenu waits that long
  under a resting pointer before it opens, a leave first cancels it, and an
  open one closes that long after the pointer rests on another item of its
  list, unless the pointer comes back to the open item or its submenu
  first (a diagonal drag); a pop-up menu's submenus open on hover too, and a
  dimmed item's never do. Absent (Platinum, System 7): a hovered submenu of
  an active menu opens at once and stays open until another opens or the
  menus close, and a pop-up menu's open on a click. Menu bar titles switch
  at once either way, and a click, Return or an arrow key opens at once.
- The idle time-out: every `ClassicyMenuProvider` given no `idleTimeoutMs`
  reads the package's `layout.menuBar.idleTimeoutMs`
  (`useClassicyMenuIdleTimeout`; absent, 15 s; Windows 98: `0`, never).
- Shift+F10 and the Application key, only under the package's
  `layout.keyboard.contextMenuKey` (Windows 98;
  `useClassicyContextMenuKey.internal.ts`, mounted by
  `ClassicyContextualMenuProvider`), send the focused element a
  `contextmenu` of its own, at the center of its visible box (as Windows
  places an edit control's keyboard pop-up menu: Wine's `edit.c`), which
  every target a right-click reaches resolves innermost first: a
  `ClassicyContextualMenuTarget`, a window's `contextMenu` (from a focused
  element in it), a focused desktop icon's, the desktop's (the desktop
  itself focused). With focus on the page or on the desktop itself (which a
  click inside a window focuses), it goes to where the pointer last went
  down in the desktop, at that point. Keys outside `#classicyDesktop`, a key
  a handler took (`defaultPrevented`) and auto-repeats are left alone; the
  browser's own `contextmenu` for the key (Chrome on Windows fires it on the
  Menu key's keyup) is swallowed for half a second. The menu is the focused
  selection's (the remaining chapters' audit's 4.17, 11.4 and B.6; WIG Ch.4
  "Shortcut Keys", p.28; App. B Tables B.2 and B.3: "the pop-up menu for the
  selected item"; `classicyContextMenuKeySelectionTarget`): in a file view
  (`.classicyFileBrowserFill`) the focused item when it is selected, else
  the view's first selected icon or row, so its `itemContextMenu` answers
  wherever in the view focus is; on the desktop (its root, or a desktop icon
  outside any window, focus on the page included unless the pointer last
  went down in a window) the focused icon when it is selected, else the
  first selected icon; each at the center of the item's icon
  (`classicyContextMenuKeyItemPoint`, kept in the viewport: Explorer's
  LVIR_ICON center, as ReactOS's `CDefView::OnContextMenu` has it, the
  audit's review over L4-H2's lower left). With nothing
  selected there, and in a text field (an icon's rename field included,
  which opens its own menu at its center, Wine's `EDIT_WM_ContextMenu`), the
  element itself. A `contextmenu` the browser raises with no pointer
  position (`isClassicyKeyboardContextMenuEvent`: both coordinates 0 and
  `button` 0 or `detail` 0, the key reaching the page as that event alone)
  is taken (`classicyRedirectKeyboardContextMenu`) and sent the same way.
- Under the package's `layout.balloonHelp.contextHelp` `"whatsThis"`
  (Windows 98) the provider also mounts F1 and Shift+F1
  (`useClassicyContextHelpKeys`) and What's This?'s pop-up, and a
  right-click (or Shift+F10) on a described control in a window that opens
  no menu of its own (nothing called `showContextMenu` for the event) opens
  a menu holding "What's This?" alone, with no Help item (WinHelp's
  HELP_CONTEXTMENU, WIG Ch.12 Figure 12.4; §4.8).
- `ClassicyBevelButtonPopup`'s own Up/Down walk and its document Escape
  listener skip a key the menu already took (`defaultPrevented`): under
  `layout.menu.keys` `"windows"` the menu walks its items (passing dimmed
  ones, as the pop-up did) and closes it; under any other they are the
  pop-up's, as before.
- Under the package's `layout.menu.itemHelp` `"statusBar"` (Windows 98;
  WIG Ch.12 "Status Bar Messages", pp.276-277, Figure 12.7) an item's
  `balloon` draws no balloon; while the item is highlighted (the pointer
  over its own row, or the keyboard's focus) its help is the menus' status
  text (`Menu/ClassicyMenuStatusText.internal.ts`, store-free and
  page-wide: `useClassicyMenuStatusText()` is `null` while no menu giving
  it is shown, else the highlighted item's `balloon.content`, its
  `disabledContent` while it is disabled, or `""`). A root menu marks
  itself while its tree shows (`markClassicyMenuStatusShown`), so the text
  runs from the menu's opening (a bar's title already pointed at gives its
  own) to its closing; `ClassicyMenuStatusContext` (`false` provided by
  `ClassicyBevelButtonPopup` outside any window: the Start menu, the tray,
  the Control Strip) turns it off for a tree. A `ClassicyPlacard` given
  `menuStatus` in the active window shows the text in place of its
  children (MenuHelp's simple mode); no bundled window has one, so the
  capability shows in the `Appearance/Windows 98/ToolTips` story (WordPad's
  messages from the Windows 98 SE CD's wordpad.exe).

**Where menus open** (System 7.5's Menu Manager, measured: its Help menu at
the bar's right end, `*-menu-help-and-selected-icon.png`, and its
Application menu, `*-755-appmenu-open.png`; Mac OS 8.1's Application menu
agrees). Every package, no declaration needed:

- The bounds a menu keeps to, on both axes, are what shows of its desktop:
  the desktop's box (`.classicyDesktop`, the nearest around it) where it
  overlaps the viewport. A desktop embedded in a page ends inside the
  viewport; one wider or taller than the window (a host that fixes its
  size, a scrolled page) is cut to it. With no desktop, one not laid out or
  one wholly off screen, the viewport. While a taskbar is mounted (the
  Windows shell, plan 0020-w98), its band comes off the bottom of that box
  (the desktop's, or the viewport's where it stands in) before the overlap
  is taken, so every menu, pop-up menu, combo box list, contextual menu and
  bevel pop-up flips, scrolls or is pinned above the taskbar rather than
  running under it, as Windows keeps a popup menu to the work area (Wine
  `MENU_ShowPopup`); with no taskbar the box is as described above. A menu
  is measured as painted: its list's border box with its outer `box-shadow`
  and any absolutely placed `::before`/`::after` (every package's frame
  shadow), and a scrolling list's `.classicyMenuScrollShadow`.
- A menu bar's pull-down (the screen bar's and a window's own bar's,
  `menuBar.placement: "window"`) hangs where its package hangs it, under its
  title's left side. One that would pass the bounds' right edge there is
  flipped: its list carries `classicySubMenuFlipLeft`, and it hangs with its
  right side under its title's right side. The base sheet places it
  (`ClassicyDesktopMenuBar.scss`: `right: 0`, and the window padding the
  left side's hang pulls out on the left, `margin-right`, on the right); a
  package whose own rule places pull-downs beats the base layer, so it
  places the flipped one too (System 7's `left: 0` does, and its flipped
  rule is `right: 0`, its frame's right edge on its title's). A window's
  own bar keeps to the same bounds: a window does not clip its menus.
- A submenu flips to its parent's left side by the same test
  (`classicySubMenuFlipLeft`, as before, but against the bounds, not
  `window.innerWidth`, and with its shadow). One that passes an edge on
  both sides goes back to the side it passes by less and is pinned from
  there; a pull-down stays flipped, as the Menu Manager hangs it.
- Down, a shown list taller than the room below it is capped at the
  bounds' bottom and scrolls (the `ClassicyMenu` row), so a desktop's own
  `overflow: hidden` never cuts a pull-down or a submenu off.
- A menu that, placed or flipped, still passes an edge (one wider than the
  room left of its title's right side, one under a title off the bounds'
  left edge, one whose 64 px scroll floor still runs past a short
  desktop's bottom) is pinned inside the bounds: its wrapper is moved across
  and down by equal and opposite inline margins (the box moves whole
  whichever edge its list hangs from; no transform, which would become the
  containing block of a fixed submenu), its left side and top winning when
  it is larger than the bounds. The pixel-grid nudge adds to those margins.
  A capped list's shadow is drawn on `.classicyMenuScrollShadow` (its own
  pseudo-elements are hidden while it scrolls), which `ClassicyMenu`
  renders in the cap's own commit, so the measure that pins it counts the
  shadow.
- The floor: a menu never scrolls to fewer than 64 px of rows. It is a
  chosen constant, `MENU_MIN_SCROLL_HEIGHT` (`ClassicyMenu.tsx`) and
  `POPUP_MENU_MIN_HEIGHT` (`ClassicyPopUpMenuPlacement.ts`), both 64, kept
  so a scrolling menu holds more than its two indicators; what follows is a
  limit only because it is kept. Where a pull-down's floor no longer fits
  below its menu bar (bounds under about 90 px under both packages: the
  bar, the floor, the list's frame and shadow and the 4 px margin), it is
  pinned up over the bar's bottom rows and still shows whole. Where the
  bounds are shorter than the floor itself with its frame and shadow
  (about 70 px), no menu (a pull-down, a submenu, a contextual menu, a
  bevel button's menu, a pop-up or combo box list) can show whole: it is
  pinned with its top at the bounds' top and its bottom cut.
  `bin/check-menus-on-desktop.ts --embed 600x60+200+150` shows it: every
  menu it reports past those bounds starts at their top.
- Contextual menus, menu bar extensions' pull-downs, pop-up menus, combo
  box lists and pop-up bevel buttons' surfaces keep to the same bounds on
  both axes. Across, by the same rule: at their point or under their
  control's left side where they fit, else with their right side at the
  point or under the control's right side, then pinned. Down, each by its
  own rule against the bounds' top and bottom instead of the viewport's: a
  contextual menu below the point, else above it, then pinned; a pop-up's
  aligned or grow placement and a combo box's list
  (`classicyPopUpMenuPlacement` is given the control's place from the
  bounds' top and their height; its 4 px margin holds the list's padding
  and shadow, so a list slid to the bounds' bottom ends its frame 2 px
  above it and its shadow on it; a combo box's list hangs clear of its
  field, so its room below is measured from the field's bottom and above
  from its top), and a list whose 64 px floor still
  passes the bounds (no room for it on either side of its control in a
  very short desktop) is pinned inside once placed
  (`classicyMenuListPinTop`); a bevel pop-up below or beside its
  button, flipping when there is no room, then pinned
  (`classicyBevelPopupPlacement`'s optional sixth argument `bounds`,
  `{ left, top, right, bottom, inkLeft?, inkTop?, inkRight?, inkBottom? }`:
  the box and the shadow's reach past each side; without it, it keeps to
  the viewport as before). Each is placed on whole pixels that keep it
  inside (`classicyMenuWholePixel`), and is as wide as its items wherever
  it is placed (`width: max-content` on `.classicyContextMenuWrapper`,
  `.classicyPopUpMenuList` and a bevel button's menu, so a fixed surface
  near the right edge is not shrunk to the room left, which wrapped its
  items).
- Measured in layout effects, each re-render before paint, so no frame
  shows a menu outside the bounds; again each time it opens, and when its
  desktop changes size while it is open: the outermost open menu (a menu
  bar's pull-down, a contextual menu's root) watches the desktop (a
  `ResizeObserver`, `flushSync`, so the re-placed menu paints in the same
  frame), and each submenu is measured again after the menu it sits in is
  placed (`ClassicyMenuPlacementEpoch`), so it never keeps a place taken
  beside its parent's old one. Pop-up menus, combo boxes and bevel pop-ups
  close on a window resize instead, as before. A capped (scrolling) menu
  keeps its cap, which its top sets, and its fixed scroll indicators follow
  it across (measured after every render while capped; a combo box's after
  typing re-places it).

`node bin/check-menus-on-desktop.ts --port <n> [--embed WxH+L+T]
[storyId ...]` opens, in a served static Storybook's stories (by default
System 7 and Platinum stories with menu bars, submenus, a scrolling
pull-down, pop-ups, a combo box, bevel pop-ups and contextual menus), every
first-level menu-bar menu and its first submenu, its first pop-up menu,
combo box and pop-up bevel button moved to the desktop's bottom-right
corner, and the contextual menu at that corner, and fails when one passes
its bounds on either axis. `--embed` puts the desktop in a W x H box at
(L, T) of the viewport, as a host page embeds it.

`ClassicyMenuItem.link` is analytics only: it is reported with the item's
analytics event, and choosing the item does not navigate. Open a URL with
`onClickFunc` or `event: "ClassicyDesktopOpenUrl"` (§13).

Contextual-menu resolution is target-based, innermost wins:
wrapped control > window `contextMenu` > app `contextMenu` > desktop default
(empty desktop only). Components with custom right-click behavior call
`e.preventDefault()`; every menu layer checks `e.defaultPrevented`.

Keyboard shortcut helpers: `parseKeyboardShortcut`, `formatKeyboardShortcut`,
`keyboardShortcutModifiers` (the set modifiers, in canonical order:
`"Ctrl+Cmd+S"` → `["control", "command"]`), `shortcutMatchesEvent`,
`findMenuItemByShortcut`, `runMenuItemAction`, `useKeyboardEquivalents`,
`useFocusTrap`, `useClassicyShortcutDispatcher`. The one modifier table is
`CLASSICY_MODIFIER_GLYPHS` (`{ control: "⌃", option: "⌥", shift: "⇧",
command: "⌘" }`), keyed by `ClassicyModifierName` and ordered by
`CLASSICY_MODIFIER_ORDER`; every helper and `ClassicyKbd` reads it. Windows'
spelling (`layout.menu.shortcutSpelling` `"names"`) has its own:
`CLASSICY_MODIFIER_KEY_NAMES` (`{ control: "Ctrl", option: "Alt", shift:
"Shift", command: "Win" }`), `classicyKeycapName(key)` (⌫ → `Backspace`,
⌦ → `Del`, `ArrowUp` → `Up`, `Escape` → `Esc`, `Return` → `Enter`, `f5`
→ `F5`, `s` → `S`) and `formatKeyboardShortcutNames(raw, { commandIsCtrl? })`
(`"⌃⇧S"` → `"Ctrl+Shift+S"`; `"⇧⌘Z"` → `"Shift+Win+Z"`, or
`"Ctrl+Shift+Z"` with `commandIsCtrl`), the names
`formatKeyboardShortcut`'s glyphs stand for, from
`classicyShortcutModifierNames(raw, { commandIsCtrl? })`;
`classicyCommandSpelledCtrl({ layout?, nativeShortcut?, mac? })` says
whether ⌘ is spelled `Ctrl` (the package's `layout.keyboard.command`
`"ctrl"`, or a native chord off a Mac). Which key a ⌘ equivalent answers
to is the package's `layout.keyboard.command` (§8), read store-free at call
time by `shortcutMatchesEvent`, `canonicalChordsFromEvent` and
`keyboardShortcutFromEvent` (so the dispatcher, which calls them, follows
with no change): `classicyCommandIsCtrl(layout?)` reads it and
`classicyCommandKeyHeld(e, layout?)` is the test for code matching a ⌘
chord by hand (`useKeyboardEquivalents`' and the keyboard-equivalent
dialog's Command-period, HyperCard's editor): Command or Control by
default, Control without the Windows key (`metaKey`) under `"ctrl"`.
Under the package's `layout.dialog.flushInput` (Windows 98; WIG Ch.10
"Message Notification", p.212; the audit's 10.20; §8)
`useKeyboardEquivalents` takes no key pressed before its dialog showed: it
ignores every auto-repeated keydown, and every keydown stamped before the
hook mounted until a key comes up or a new key goes down, so a Return held
from the command that raised an alert never dismisses it. Absent, any
keydown counts.
The user's own shortcuts (the package's `layout.keyboard.editableShortcuts`,
Windows 98; the audit's 4.15; §8): a bundled menu builder resolves each
item's chord with `useClassicyMenuItemShortcuts()` (a resolver
`(itemId, chord) => chord`, stable while nothing changes) or
`useClassicyMenuItemShortcut(itemId, chord)`
(`Menu/useClassicyMenuItemShortcut.ts`), which return the chord stored for
the stable shortcut id in `System.Manager.Desktop.shortcutOverrides` while
the key is on, else `chord`. The store-free helpers are in
`Menu/ClassicyMenuShortcutOverrides.ts`: `classicyEditableShortcuts(layout?)`,
`isClassicyShortcutOverrideId(id)`, `classicyShortcutOverrideChord(shortcut)`
(the canonical chord, or `""` without Command, Control, Option or a
function key), `classicyShortcutFromChord(chord)` (`"control+o"` → `"⌃O"`),
`validClassicyShortcutOverrides(value)` and
`resolveClassicyMenuItemShortcut(overrides, itemId, chord)`.

### 4.6 Alerts & dialogs

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyAlert` | `label` *, `alertType? ("note"\|"caution"\|"stop")`, `title?`, `message?`, `buttons?` (max 4, `{id, label, role?, onClick?, disabled?, accessKey?}`), `defaultButtonId?`, `movable?`, `onClose?`, `id?`, `appId? ("ClassicyAlert")` | modal alert window; plays the alert sound on opening, sent with its `alertType` (`ClassicySoundPlayError { alertType }`), so a pack's `alertTypeSounds` may give each type its own (§10; Windows 98's Chord). A `role: "help"` button renders as `ClassicyHelpButton`, far left. `defaultButtonId` picks the default (Return) button, overriding `role: "default"`; for a caution about losing data, make it the Cancel button's id. `id` is the window id, needed when two alerts can be open at once. A button's `accessKey` is its `ClassicyButton`'s; omitted, a message box's own buttons take Windows' under a package with access keys (`layout.menu.accessKeys`; user.exe's "&Yes", "&No", "&Retry", "&Abort", "&Ignore", read from the Windows 98 SE CD), OK and Cancel none (Return and Escape reach them, WIG Appendix B Table B.5), others the automatic pick; under Platinum and System 7 none Under `layout.dialog.caption: "titled"` (Windows 98) its caption reads `title`, else the app's display name, it moves whatever `movable` says, and its Close box presses the `cancel`-role button, else the only button (a help button aside), and is drawn unavailable with neither (a Yes/No question) or while that button is disabled (§4.1, "Dialog and message box captions") |
| `ClassicyInputDialog` | `onConfirm(value)` *, `onCancel?`, `id? ("inputDialog")`, `appId?`, `title?`, `prompt?` (text or rich content: a `ClassicyControlLabel` naming the field; or a function of the field's value returning it, as the file dialog's New Folder says why a name is refused under `layout.files.names` "windows"), `initialValue?`, `placeholder?`, `inputType? ("text")`, `confirmLabel? ("OK")`, `cancelLabel? ("Cancel")`, `validate?(value) → boolean`, `icon?` | movable-modal one-field prompt (HIGOS8 p.59), the "New Folder"/"Rename" shape; use it instead of `window.prompt()`. Field focused with its text selected; Return confirms, Escape/⌘-period cancels; the default button dims while `validate` fails (default: non-empty after trimming). Mount to show, unmount from the callbacks to dismiss; must sit inside a `ClassicyApp` Under `layout.dialog.caption: "titled"` its caption's Close box is Cancel |
| `ClassicyKeyboardEquivalentField` | `id` *, `onChange(shortcut)` *, `value?`, `label? ("Current keyboard equivalent")`, `buttonLabel?`, `appId?`, `inUse?` (`{shortcut, name}[]`), `requireCommandKey? (true)`, `validate?(shortcut) → string\|null`, `prompt?`, `description?`, `onHelp?`, `disabled?` | user-definable keyboard equivalent (HIGOS8 pp.120–122): group box showing the equivalent spelled out (`⌃ + ⌘ + S`; by name, `Ctrl+Alt+S`, under the package's `layout.menu.shortcutSpelling` `"names"`, ⌘ `Ctrl` under its `layout.keyboard.command` `"ctrl"`: `spellKeyboardEquivalent(shortcut, layout?)`) and a button opening `ClassicyKeyboardEquivalentDialog`, which captures the next combination. A combination without ⌘ (or a function key), or one in `inUse`, is refused with an alert naming the owner. Pass your app's `appId`. Emits the menu-item form (`"⌃⌘S"`). Under `layout.keyboard.command` `"ctrl"` Control records as ⌘ on any host, a key pressed with the Windows key records nothing, and Windows+period does not cancel |
| `ClassicyKeyboardEquivalentDialog` | `onConfirm(shortcut)` *, `onCancel?`, `initialValue?`, plus the field's rule/text props | the capture dialog on its own; under `layout.dialog.caption: "titled"` its caption's Close box is Cancel |
| `ClassicyFileOpenDialog` | `id` *, `appId` *, `open` *, `volumes` *, `onOpenFunc(selections)` *, `selectionMode?`, `fileTypeFilters?`, `onCancelFunc?`, `title? ("Open")` | always renders System 7.5's Standard File parts (`*-755-dialog-standardfile-layout.png`): the volume's small icon and name (`classicyFileOpenDialogVolume`), Eject (`classicyFileOpenDialogEject`, always dimmed), Desktop (`classicyFileOpenDialogDesktop`: goes to the volume with id `"desktop"`, `desktopVolume(fs)`'s; dimmed without one or on it) and a line (`<hr class="classicyFileOpenDialogDivider">`), before the actions. The base sheet hides all four, so a package shows them (System 7 does). The box is a movable modal unless the package's `layout.fileDialog.frame` is `"fixed"` (§8, "Layout declarations"); its size is the theme's optional `fileDialog.width` x `height` knobs, else 440 x 400; a save box's body also carries `classicyFileDialogSaveBody`. A closed `ClassicyPopUpMenu` draws its selected option's `icon` as the part `classicyPopUpMenuValueIcon`, which the base sheet hides (System 7 shows it) |
| `ClassicyFileSaveDialog` | `id` *, `appId` *, `open` *, `volumes` *, `formats` *, `onSaveFunc(saved)` *, `defaultFileName?`, `onErrorFunc?`, `onCancelFunc?`, `title? ("Save")` || Open and Save: under `layout.dialog.caption: "titled"` the caption's Close box runs `onCancelFunc` (drawn unavailable without it) |
| `ClassicyColorPickerDialog` | `id` *, `open` *, `initialColor?`, `onSelectFunc?(color: number)`, `onCancelFunc?`, `crayons?` | |
| `ClassicyColorPicker` | `id` *, `value?`/`defaultValue?` (int color), `onChangeFunc?(color)`, `labelTitle?` | swatch control that opens the dialog |
| `ClassicyAboutWindow` | `appId` *, `appName` *, `appIcon` *, `hideFunc` *, `appMenu?` (`ClassicyMenuItem[]`, the menu bar while it is focused) | standard About box. `appName`/`appIcon` are the app's own; the heading and icon show the package's display identity for `appId` (§8, "App display overrides"), while its analytics keep `appName`. Under `layout.dialog.caption: "titled"` (Windows 98) it is captioned "About <display name>" (Windows' `ShellAbout` caption) and its caption's Close box clicks OK, so `hideFunc` gets a real click event |
| `ClassicyAssistant` | `pages` * (`{title, content, buttons?, canAdvance?, labelIcon?, accessoryIcon?, accessoryIconSize? ("sm"\|"md"\|"lg")}[]`), `buttons?`, `page?`/`onPageChange?`, `initialPage? (0)` | setup-assistant flow. `page` makes it controlled; `initialPage` is the zero-based starting page when uncontrolled. Per page, `labelIcon` is a small icon left of the title and `accessoryIcon` a decorative icon at the right of the header (default size `"sm"`; `"lg"` overflows the header). The footer moves through the pages with a `ClassicyPager` (its arrows around the page number); under a package whose layout says `assistant.navigation: "buttons"` (§8, "Layout declarations"; Windows 98, a wizard, WIG Ch.12 "Wizard Buttons", p.289) two push buttons stand in `.classicyAssistantNav` in its place, "< Back" (`classicyAssistantBack`, disabled on the first page) and "Next >" (`classicyAssistantNext`, disabled on the last), carrying the access keys B and N under `menu.accessKeys`, through the same handlers, so `canAdvance`, `onPageChange` and the `change` hook hold, and no page number is drawn |

Keyboard-equivalent helpers: `checkKeyboardEquivalent(shortcut, {inUse,
requireCommandKey, current, validate})` (the HIG rules, `null` = OK),
`keyboardEquivalentsInUse(menuItems)` (collect an app's menu shortcuts for
`inUse`), `spellKeyboardEquivalent`, and `keyboardShortcutFromEvent(e)`
(record a keydown as `"⌃⌘S"`; Ctrl records as ⌘ off a Mac).

File dialog volumes: build with `desktopVolume(fs)` or
`fileSystemVolume(fs, drive)` (both exported), or implement
`ClassicyFileDialogVolume { id, label, icon?, list(path), write?(), mkDir?() }`.
The file system volumes' New Folder takes a folder already there under
another case of its name (names are compared without case, §7) and refuses a
file of that name; Save's collision check finds a case-only twin too.

The dialog reopens, for the rest of the session, where its app's dialog was
last left (WIG Ch.8 "Interaction with Other Windows", p.146: "the Open
dialog's current directory"; Mac OS 8's Standard File reopened in the last
folder too), under every package: when it closes, however it closes, it
dispatches `ClassicyAppRememberFileDialogFolder { app: { id }, volumeId, path }`
with the folder shown (flat navigation), the folder Save saves into, or the
selected file's folder or the folder last opened (the tree), kept in
`apps[appId].session.fileDialog` (Open and Save share it; never persisted).
On opening, that volume (while still offered) and folder show: the flat list
lists it, and the tree lists and opens every folder down to it and selects it
as Save's target; a folder gone since (its parent's listing no longer holds
it) falls back as far up as is still there, and a volume no longer offered
to the first volume's top.

Color sub-pickers are individually exported (`ClassicyColorPickerRGB`, `HSV`,
`HLS`, `CMYK`, `Crayon`, `ClassicyColorWheel`) along with conversion utils
(`intToRgb`, `rgbToHsv`, …) and the `MAC_OS_8_CRAYONS` palette. Colors are
plain integers (`0xRRGGBB`).

### 4.7 Desktop & shell

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `Classicy` | every `ClassicyAppManagerProvider` prop (§1) and every `ClassicyDesktop` prop (next row) | `ClassicyAppManagerProvider` around `ClassicyDesktop`, in one tag; `className`/`style` reach `#classicyDesktop` (§1, "Classicy") |
| `ClassicyDesktop` | `children?`, `startupScreen? (true)`, `startupDuration? (4000)`, `startupLogo?`, `startupWordmark?`, `bootScreen?` (`ReactNode`), `preBootScreen?((powerOn) => ReactNode)`, `controlStrip?` (`ClassicyControlStripProps \| false`), `userName?`, `onLogOff?(() => void)`, `sessionLock? (true)` | the desktop surface; mounts the menu bar, the contextual menu provider, the Control Strip (or, under a package whose layout declares `taskbar`, a `ClassicyTaskbar` in its place, given `controlStrip`'s `disabledModules`, `hideModules` for `controlStrip={false}` and `userName`, and the Windows shell's dialogs and power screens, below) and a `ClassicyCrashScreen`. `userName` and `onLogOff` are the Windows shell's (plan 0020-w98 E2) and every other package ignores them: with a `userName` (not blank) the Start menu shows **Log Off <userName>...**, whose Log Off Windows dialog's Yes closes the programs and then runs `onLogOff` (the host's own logon), or, without one, reloads the page into a fresh session with every setting and file kept and no startup screen. **The Windows shell's dialogs** (`ClassicyShellDialogs.internal.tsx`, mounted only under `layout.taskbar`, opened by `ClassicyDesktopShowSystemDialog` from the Start menu; each a modal window of the Finder's, titled, Return its default button and Escape Cancel, Tab kept inside it, its content `div.classicyShellDialog` with `role="dialog"` named by its title, padding itself): **Shut Down Windows** (`classicyShellDialogShutDown`, centered; Windows 98 SE's shell32 dialog 1064: its icon `system.shutDown` (shell32 #136 under Windows 98; a core key whose core image is the power switch), "What do you want the computer to do?" over the radio buttons Stand by, Shut down and Restart (`classicyShellDialogOptions`; `CLASSICY_SHUT_DOWN_CHOICE_LABELS`), opened on the last choice (`Desktop.taskbar.shutDownChoice`, written by `ClassicyDesktopTaskbarSetShutDownChoice { choice }`; Shut down the first time) with that choice focused, then OK, Cancel and Help (H). Help dispatches `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` (the Help Topics browser under `help.topicWindow` "winhelp", else the About Help topic) and leaves the dialog open, as WinHelp opened beside it. Windows 98 SE drew a choice only where the computer could make it: Classicy has no wake events, hibernation, MS-DOS mode or Log off there (Log Off is the Start menu's), so those are left out. **Stand by** blanks the screen (`div.classicyPowerScreen.classicyPowerScreenStandBy`, over everything, the screen saver included, the pointer hidden) until a key or a press wakes the session as it was; **Shut down** closes the programs (`closeClassicySessionPrograms`: `ClassicyAppClose` for each open app that is not an extension or the Finder, whose folder windows stay as Windows 98's Explorer reopens them; then the state is written at once, `flushAppManagerPersistence`) and shows `classicyPowerScreenOff` with `p.classicyPowerScreenMessage` "It's now safe to turn off / your computer." (`role="status"`) until a key or a press powers on: a fresh session with the startup screen (`startClassicyFreshSession("restart")`: the page reloads, settings and files kept); **Restart** closes the programs and starts that fresh session at once. The waking key or press is swallowed (a window capture listener), and the click after it, and a screen saver that started meanwhile is woken with it. Behind Shut Down and Log Off, which are system modal, `div.classicyShellDialogDim` covers the screen, the taskbar included (z-index 358, under the modal scrim), for the package to dim.), **Run** (`classicyShellDialogRun`, in the work area's lower-left corner above the Start button; shell32 dialog 1003: its icon `system.files.application`, "Type the name of a program, folder, document, or Internet resource, and Windows will open it for you." (the shell's name from `taskbar.startBanner.title`, `"Windows"` without one), the Open box (`classicyShellDialogField`, its label `classicyShellDialogFieldLabel` "Open:" in the icon's column, an editable `ClassicyComboBox` `#classicy-run-open` listing the earlier commands, `Desktop.taskbar.runHistory`, most recent first, 26 at most, once without case, written by `ClassicyDesktopTaskbarAddRunCommand { command }` when a command runs; it opens on the last one, its text selected), then OK (dimmed while the box is blank), Cancel and Browse... (an Open dialog titled "Browse", Programs then All Files, whose choice fills the box, quoted when it holds a space). OK runs the command (`classicyResolveRunCommand`, in `ShellExecute`'s order): an http(s) URL through `ClassicyDesktopOpenUrl`; a path (the file system's separator or Windows' `\`, without case, a quoted one unquoted) as a Finder window on a folder or drive (the one open brought forward) or the file through Finder's open; a mounted app that is not an extension by its id (with or without `.app`), its name or the name the active package shows, through `ClassicyAppOpen` (the Finder by a window on the startup disk, as `explorer` opens one); a bare name at the tree's root. A command that names nothing shows Windows' message box (a stop alert captioned with the name: "Cannot find the file '<name>' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.", shell32 string 8449) and the dialog stays. It dims nothing: Windows 98's Run belongs to the taskbar), and **Log Off Windows** (`classicyShellDialogLogOff`, centered; shell32 dialog 1071: its icon `system.security.key`, "Are you sure you want to log off?", Yes (the default) and No). Each lays its icon (`classicyShellDialogIcon`) and body (`classicyShellDialogBody`, its text `classicyShellDialogPrompt`) in a row (`classicyShellDialogTop`) above its buttons (`classicyShellDialogButtons`); the package sizes them. **The desktop under Windows' layout keys** (each read from the active package, absent = Mac OS 8's rule, the shell addendum's section C): its bar's File, Edit and View and its white-space menu are Explorer's under `finder.commands` "windows" (`useClassicyDesktopCommands`, Special following them; Ctrl+X, C and V on its icons); a press on the empty desktop goes by `classicyDesktopSelectPress` (`mouse`, `selection.secondaryButton`, `contextMenu.openOn`, `selection.modifiers`: button 2 may start the rectangle, its menu then opening at the release; a Shift or Control rectangle keeps the selection, `classicyDesktopBoxSelection`), the outline carrying `classicyDesktopSelectEmpty` while it is 0 × 0, and Escape takes the rectangle back under `input.escapeCancels`; the arrows, Home, End, the page keys and Space go to `classicyDesktopKeyCommand` (`selection.iconNavigation`, `selection.keyboard`), the root then a `role="listbox"` with `aria-multiselectable` (`classicyDesktopListboxAttributes`); and a desktop file icon let go on a folder is moved, copied or linked by the drop's effect (`transferClassicyFileSystemItems`), the folder's Finder window brought forward under `transfer.activateDropWindow`. `startupLogo`/`startupWordmark` replace the startup screen's art; `bootScreen` replaces the whole splash (pair it with `hasShownStartupScreenThisSession` / `markStartupScreenShownThisSession` to show it once per session); `controlStrip={false}` hides the strip |
| `ClassicyDesktopIcon` | `appId` *, `appName` *, `icon` *, `kind? ("icon")`, `label?`, `event?`/`eventData?`, `onClickFunc?`, `noLaunch?`, `contextMenu?`, `balloonHelp?`, `filePath?`, `startupDisk? (false)`, `onMoveFilePaths?`, `onOpenFilePath?` | usually created for you by `ClassicyApp`. With `filePath` (icon records carry it, `ClassicyDesktopIconAdd { filePath }`): drive/`directory`/`trash` icons are drop targets; other kinds drag as files — let go on the desktop they move, on a folder `onMoveFilePaths(paths, destination, target, effect)` moves the selection's items (`target` the drop target, its marked element included, for `activateClassicyDropWindow`; `effect` the drop's, `"move"` unless the package's `layout.transfer` made it `"copy"` or `"link"`, §8). `ClassicyDesktop` wires both callbacks. Under `layout.transfer.secondaryButton: "menu"` a file icon drags on button 2 too, ending in Windows 98 SE's transfer menu (`useClassicyFileDropMenu`); under `copyModifier: "ctrl"` Control at the release copies and Control and Shift make shortcuts; a copy or shortcut let go on the desktop itself is made by the icon (`transferClassicyFileSystemItems`), each new icon where its original's outline was let go. Under `layout.transfer.desktopIconDrag: "outline"` (Windows 98) an icon that stands for no file drags as an outline of the selected icons, which stay put until it is let go on the desktop (a folder, drive or the Trash refuses it); Escape or a lost pointer stream leaves them where they were. For `kind: "app_shortcut"` only, the label, image, alt text and mask show the active package's display name and icon for `appId` (other kinds, Finder's drives among them, share `Finder.app` and keep their own); a non-empty `label` still wins. A `trash` icon, and a `drive` icon with `startupDisk` (`ClassicyDesktop` sets it on the first drive's), show the package's `desktopIcons` name, image and balloon copy instead (§8, "Desktop icon overrides"). The balloon is resolved at render: `balloonHelp` as given (untitled, it is titled with the shown name, for every kind), else, for an app shortcut, the package's `apps[appId].description` or the manifest `description`, for the Trash and the startup disk the package's `desktopIcons` description, else the kind's stock copy. Open and analytics payloads carry `appName`/`icon`. Right-clicking selects the icon (collapsing a multiple selection to it) before its `contextMenu` shows; under a package whose layout says `selection.secondaryButton: "select"` (§8; Windows 98, WIG Ch.5 pp.37-38) the button-2 press selects an unselected icon and a right-click on a selected one keeps the whole selection, so its menu acts on every selected icon (Finder's Move To Trash does), the icon still taking focus. A non-file icon follows the pointer from its first move on any button; under `mouse: "windows"` only button 1 drags it (button 2 selects it, the middle button and the others do nothing), and it moves only once the pointer is 4 px from the press, keeping where it was grabbed; under `input.escapeCancels`, Escape mid-drag moves it back where the press found it (`ClassicyDesktopIconMove`, so the selection it carried goes back too), ends the drag (`dragEnd` with `canceled: true`) and swallows the release's click. Under `selection.modifiers: "windows"` (WIG Ch.5 "Selection Adjustment", pp.38-39; App. A Tables A.2, A.3) a button-1 Control- or ⌘-click toggles it, a Shift-click selects the anchor's rectangle to it, both set that rectangle to the anchor's state, through `ClassicyDesktopIconSelect { iconId, mode: "toggle" \| "range" \| "addRange" }` (`classicyDesktopIconSelectMode`); the press's modifiers decide, an unselected icon taking the selection at the press (Table A.3, "CTRL+Press": selects) and a selected one at the click, so a drag from it, a file drag included, carries the selection, and a modified press never collapses the selection. Under `selection.keyboard: "windows"` it is `role="option"` with `aria-selected` (an option of the desktop's list box, `classicyDesktopListboxAttributes`): Space selects it alone (`ClassicyDesktopIconFocus`), Control or ⌘ with Space toggles it, Shift with Space extends to it, Option with Space does nothing, and the key stops there; Enter alone opens it. Under `selection.iconNavigation: "roving"` its `tabIndex` is 0 only while it is the desktop's focus icon (`classicyDesktopFocusIconId`: `Desktop.focusIcon`, else the first icon), else -1, and a press on a selected icon makes it the focus icon (`ClassicyDesktopIconMoveFocus`). Without the keys a modified click selects it alone, Space and Enter open it, and every icon is a Tab stop. A Desktop Folder item's name is edited in place while `startClassicyDesktopIconRename(appId)` (`Desktop/ClassicyDesktopIconRename.internal.ts`, session state outside the store) names it: the label becomes `classicyDesktopIconRename` (structure in the base sheet, Windows 98's list view edit control), Return or a click elsewhere renames the item (`renameClassicyFileSystemItem`, its refusals told as any rename's) and selects its icon under the new name, Escape cancels; Explorer's Rename and New on the desktop start it under `layout.finder.commands` "windows", and F2 on the one selected item under `layout.fileBrowser.keys` "windows". Under `layout.files.extensions: "hideRegistered"` a Desktop Folder item's label and its rename field show the name without a registered type's extension, the rename keeping it (`useClassicyDisplayFileName`). Under `layout.finder.commands: "windows"` Alt+Enter on the focused icon and an Alt double-click on it show its Properties (WIG App. B Table B.2, p.358; Ch.5 "View Shortcuts", p.47): the property sheet of the desktop's selection when the icon is in it, else of its item or application (`classicyDesktopIconPropertiesTarget`, `ClassicyAppFinderPropertiesOpen`), the key's default prevented and the icon not opened; without the key they do what Enter and a double-click do. A file or folder icon whose `filePath` the file clipboard holds as cut (Explorer's Cut, `useClassicyFileCut`, §7 "Cut, Copy and Paste") carries `classicyFileCut` until the Paste, another Cut or Copy, or Escape; only Windows 98's stylesheet draws it (the image blended with the Background) |
| `ClassicyCrashScreen` | `children?` | error boundary → Sad Mac screen; under a package whose layout declares `crashScreen: "fatalException"` (§8; Windows 98) Windows' own fatal-exception screen instead (`CLASSICY_FATAL_EXCEPTION_SCREEN`: VGA text, light gray on blue, " Windows " inverted, vwin32.vxd's message, `classicyCrashScreenFatalException` with its parts `Title`, `Message`, `Line`, `Prompt`; the accessible name says the system crashed and a key restarts it). Either reloads on a click or any key. `ClassicyDesktop` already wraps itself in one, so don't add another around it; use it only for a shell you build without `ClassicyDesktop` |
| `ClassicyBoot` / `ClassicyBootSequence` / `ClassicyStartupScreen` | see source | boot parade; normally managed by `ClassicyDesktop` |
| `ClassicyDesktopMenuWidgetTime` | none | stock menu bar clock widget; the menu bar shows only Time. Its virtual clock (the store's `DateAndTime.dateTime` shifted by `timeZoneOffset`, on wall-clock anchors, standing still while `paused`) ticks each second and writes `dateTime` once a minute (`ClassicyManagerDateTimeSet`), also while `show` hides it; the taskbar's clock runs the same tick (`useClassicyClockTime.internal.ts`) and keeps the store's time where the screen bar is headless |
| `ClassicyDesktopMenuWidgetSound` | `hide?` | **deprecated** — menu-bar mute toggle, no longer mounted. Use the Control Strip's built-in Sound module (`classicy-sound`, registered by `ClassicySoundManagerProvider`). Still exported; logs a one-time `classicyLog` warning in dev builds when mounted. It no longer floats right: the menu bar places its clusters by flex `order`, so mounted in a container that is not a flex row it floats left |
| `ClassicyControlStrip` | `disabledModules?` (module ids), `defaultCollapsed?`, `defaultWidth?`, `className?` | Mac OS 8 Control Strip (HIGOS8 p.125, Figure 6-15): floating strip at the desktop's lower left — collapse box, scroll arrows, modules, draggable tab; widths snap to whole modules. Control-dragging the collapse box moves it up or down and docks it to the left or right edge (the pointer's half of the desktop; mirrored when docked right), stored as `edge`/`bottom` via `ClassicyDesktopControlStripSetPosition {edge: "left"\|"right", bottom}` (px above the desktop's bottom; `computeClassicyControlStripPosition` is the pure placement). `ClassicyDesktop` mounts it (`controlStrip` prop: its props, or `false` to hide). Shows every registered module (below) not in `disabledModules` and not hidden by the user. Collapsed state, width, user-hidden ids and user order persist in `System.Manager.Desktop.controlStrip` (`ClassicyDesktopControlStripSetVisible {visible}`, `…SetCollapsed {collapsed}`, `…SetWidth {width\|null}`, `…SetModuleHidden {moduleId, hidden}`, `…SetModuleOrder {moduleOrder}`); the defaults apply until the user changes them. Under `input.escapeCancels` Escape takes back a Control-drag (the strip stays where it was) or a tab drag (the stored width put back), the release then no click. Its contextual menu: Hide Control Strip, Open Control Strip Control Panel. Under a package whose layout declares `taskbar` it is not drawn: `ClassicyTaskbar` takes its place and draws the same modules as notification icons in its status area (the strip's arrangement, none under `controlStrip={false}`; the strip's `visible` and `hiddenModules` are not read there, since under the shell nothing edits them; button 1 opens a module's `content`, else its `menuItems`, button 2 its `menuItems`, a double-click its `isDefault` item, and its name is a 500 ms tooltip; `ClassicyTaskbar` row, below), while its `visible`, `hiddenModules`, `collapsed`, `width`, `edge` and `bottom` stay stored, unused |
| `registerClassicyControlStripModule(def)` | `id` *, `label` *, `icon` * (string or hook), `appId?`, `order? (100)`, `menuItems?` (array or hook), `content?` (component), `fileIcon?` (its file's 32 px icon; default the core's generic module file icon; a core icon URL, `ClassicyIcons.*`, draws as the active package's, though it misses a later re-registration of its key, §5), `panel?` (`{ id, name, icon, command? }`, the control panel it belongs to, the app `classicyControlStripOpenControlPanelItem` opens) and `trayLabel?` (string or hook) — both read only by the Windows shell's status area (`ClassicyTaskbarTray`, shell addendum B3), never by the Control Strip: there the tray's own copy of the module's item `classicyControlStripOpenControlPanelItemId(panel.id)` (`open-<id>`) is the default (`isDefault`, which a double-click runs), a module with `panel` and no `menuItems` gets a menu of that one command titled `command` (default `Open <name> Control Panel`, access key O under `layout.menu.accessKeys`), and `trayLabel` is the icon's tooltip and name (default the label); Sound's are `panel` SoundManager.app with "Open Volume Controls" and "Volume" / "Volume (muted)" (Windows 98 SE's systray.exe; its "Adjust Audio Properties" left out, as Classicy has one Sound panel; no What's This? in a tray menu, as systray.exe's menus have none), Screen Saver's and Appearance's `panel` their control panels | adds a module; call at module scope. Live (`useSyncExternalStore`). Same `appId` re-registering replaces; another `appId` is ignored with a warning. With `appId`, shown only while that `ClassicyApp` is mounted (`useClassicyMountedApps`). Each module also appears as a file in `System Folder:Control Strip Modules`. A module with `appId` is shown by that app's display name when the active package renames the app (`classicyControlStripModuleLabel(module, overrides)`: the button's `aria-label`, the Control Strip control panel and the module's file name), else by its `label`. Also `unregisterClassicyControlStripModule(id)`, `getClassicyControlStripModule(id)`, `listClassicyControlStripModules()`, `arrangeClassicyControlStripModules(registrations, {disabledModules?, moduleOrder?, mountedApps})`, `classicyControlStripOpenControlPanelItem(dispatch, panelName, app)` (HIG p.125 "Open … Control Panel"; its id is `classicyControlStripOpenControlPanelItemId(app.id)`). Built-in ids: `CLASSICY_CONTROL_STRIP_MODULE_IDS` (`sound` → `classicy-sound`, order 10; `screenSaver` → `classicy-screen-saver`, order 20, owned by `ScreenSaver.app`; `appearance` → `classicy-appearance`, order 30, owned by `AppearanceManager.app`: the active package's themes, checked, and the installed packages when there are two or more) |
| `ClassicyTaskbar` | `disabledModules?` (module ids), `hideModules?`, `userName?`, `className?`, `style?` | the Windows 95/98 taskbar (WIG Ch.3 "The Taskbar", "The Start Button", "Window Buttons", pp.15–16, Figure 3.1; Ch.10 "Taskbar Integration", pp.211–212), a `<nav aria-label="Taskbar">` along the desktop's bottom edge (z-index 355, the Control Strip's band: over windows and palettes, under a modal's scrim). Its presses keep every selection (WIG Ch.5 "Scope of Selection", p.37; the shell addendum's B9): no part of it is `#classicyDesktop` itself, so pressing Start, its menu, a window button (activating, minimizing or restoring the window, which stays mounted while minimized and comes back with its selection), a notification icon or a window menu bar's title leaves `Desktop.selectedIcons` and every Finder window's selection as they were (`ClassicyTaskbar.selection.test.tsx`). `ClassicyDesktop` mounts it in the Control Strip's place, at the same point among its children, only while the active package's layout declares `taskbar` (§8, "Layout declarations"): Windows 98 does (§8, "Windows 98"), Platinum and System 7 do not. Left to right: the Start button (`classicyTaskbarStart`, `data-classicy-part="taskbar-start"`, `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls="classicy-start-menu"` while its menu is open; `open` while the Start menu is open: a press toggles it, and a press that opened it is followed to its release (shell addendum B6; WIG Ch.4 "Mouse Actions", p.24, Ch.7 p.97; `classicyStartPressRelease`): released over an enabled item with no submenu it chooses that item, over the Start button or anywhere else in the menu (a dimmed item, a divider, an item with a submenu, the banner) the menu stays open, off both it closes, and a lost pointer stream closes it choosing nothing; as do Enter, Space and CTRL+ESC anywhere on the page (WIG App. B, Table B.2, p.358: "Access Start button in taskbar"; a held key's repeats do nothing more, and on a Windows host the system takes the key before the page sees it), and Escape closes it, leaving the focus on the button (handed back to it from the menu, and from wherever it was when CTRL+ESC opened the menu, so Tab then moves on through the taskbar, as in Windows 98); nothing opens it while a modal dialog's scrim is open on the desktop, which blocks the taskbar as it blocks the desktop; its label (`span.classicyTaskbarStartLabel`) is `layout.taskbar.startLabel`, `"Start"` when absent (`CLASSICY_TASKBAR_DEFAULT_START_LABEL`), and `classicyTaskbarStartIcon` an empty span the package draws, carrying `classicyTaskbarStartFlag` while the active package registers its own `appleMenu` art (`useClassicyOwnAsset`; Windows 98's Explorer bitmap 143, which its stylesheet draws 16 x 16 from `--classicy-art-apple-menu`, its pixel-art window drawn only without the class; shell addendum B2); its tooltip is Windows 98 SE's "Click here to begin." (`CLASSICY_TASKBAR_START_TOOLTIP`, explorer.exe's string 533) after 500 ms whatever Balloon Help says, `aria-describedby` pointing at it while shown, never while the menu is open and put away by a press or the menu opening by any path; the WINDOWS key is not bound: it is Command on a Mac keyboard, which Classicy leaves to the browser); the window buttons (`ul.classicyTaskbarTasks`, `data-classicy-part="taskbar-tasks"`, "Running windows"), one `<button class="classicyTaskbarTask">` per open primary window, read from the window registry: every mounted `ClassicyWindow` that is neither `modal` nor `windowType="utility"` nor registered with `taskbarButton={false}` (WIG Ch.8, p.145: "secondary windows do not appear on the taskbar"; a modeless secondary window says so with the prop: Finder Preferences and About This Computer, shell addendum B13), whose record is open and whose app is open, extension apps included; and the status area (`div.classicyTaskbarTray`, `data-classicy-part="taskbar-tray"`, a `group` labelled "Notification area": `ul.classicyTaskbarTrayIcons`, then the menu bar extensions' region `ul#classicyDesktopMenuExtensions.classicyDesktopMenuExtensions.classicyTaskbarTrayExtensions`, `data-classicy-part="extensions"`, which `ClassicyMenuBarExtension` portals into while the headless screen bar draws none, then the clock `time.classicyTaskbarClock`, `data-classicy-part="clock"`). A window button draws the window's icon (`classicyTaskbarTaskIcon`) and title (`classicyTaskbarTaskLabel`, its app's display name when the title is empty), cut with an ellipsis; a title cut short is shown whole as a tooltip after 500 ms (Wine's `TTDT_AUTOMATIC`), whatever Balloon Help says (`useClassicyBalloonHelp`'s `force`). States: `active` and `aria-pressed` for the focused, unminimized window, and for the app's front (highest-`zOrder`) unminimized window while one of its modals or palettes holds focus, as Windows keeps an owner's button pressed under its dialog; `collapsed` while the window is collapsed (minimized under a layout that minimizes); `pressed` while a press, or Space, is held on it; and `classicyTaskbarTaskAttention` while the window's record has `attention` (`ClassicyAppRequestAttention`, plan 0020-w98 E3; WIG Ch.10 "Message Notification", p.212, Figure 10.3), never on the active button, until its app is activated: Windows 98 draws it flashing. A click (ReactOS `HandleTaskItemClick`) restores a collapsed window, minimizes the active one (when it has a collapse box) and activates any other, through the window's own commands (the window registry's `restore`, `minimize`, `activate`), decided on the store as it stands; a pointer press takes no focus, and a pointer click runs its command only after a button-1 press released over the same button (shell addendum B6), so a release elsewhere or after a lost pointer stream runs nothing (a click with no press count, Enter or Space, always runs). Button 2 draws no press, activates the window unless it is collapsed, then asks it for its pop-up menu at the pointer (the registry's `systemMenu`, which a window without one refuses), at the release under `contextMenu.openOn: "release"` (shell addendum B11; ReactOS `CTaskSwitchWnd::HandleTaskItemRightClick` activates first, and Windows 98 SE did too, so the window is activated at the right-click). Each window button carries `data-classicy-drop-activate`, so a Finder outline drag (`startClassicyFileDrag`) resting on it for 500 ms brings its window up for the drop (WIG Ch.3 "Window Buttons", p.16: "When the user drags over a taskbar button, the system activates the associated window, allowing the user to drop within that window"; Ch.10 "Taskbar Window Buttons", p.211): it restores a collapsed window and activates any other, the active one included, never minimizing it, through the same registry commands, decided on the store as it stands; the taskbar itself takes no drop (`.classicyTaskbar` blocks drops; §7, "Browse UI"), so a release on it moves nothing, and a release on a window button (`classicy:droprefused`, `CLASSICY_DROP_REFUSED_EVENT`, which `startClassicyFileDrag` sends the `data-classicy-drop-activate` element after `onDrop`) also shows Windows 98 SE's message box (shell addendum B15; `ClassicyDesktopShowSystemDialog { dialog: "taskbarDrop" }`, window id `taskbar_drop`): the stop icon (`alertType="stop"`; explorer.exe calls `ShellMessageBox` with `MB_ICONHAND | MB_OK`), titled "Taskbar" (explorer.exe's string 518, the title it passes there), "You cannot drag an item onto a button on the taskbar." then "However, if you do this without releasing the mouse button, the window will open and you can then drag the item into the window." (string 711; `CLASSICY_TASKBAR_DROP_TITLE`, `CLASSICY_TASKBAR_DROP_MESSAGE`), and OK. The buttons keep the order their windows opened in for the session (those open at mount by `zOrder`; a window opened or reopened later at the end; activating and minimizing move none). The taskbar publishes its root's measured height (`offsetHeight`, again on each resize) as the taskbar band (§4.1, "A window keeps to the work area"), so windows, Clean Up and every menu keep above it, and withdraws it on unmount; each mount owns its own band, the tallest in effect; and it publishes `disabledModules` for the Control Strip control panel, as the strip does. **The status area** (WIG Ch.3 "The Status Area", p.16; Ch.10 "Status Notification", pp.211–212, Figure 10.2) shows the Control Strip's registered modules as notification icons, left to right in the strip's arrangement (`arrangeClassicyControlStripModules`: owners mounted, none in `disabledModules`, the user's `moduleOrder` first), and none under `hideModules` (`classicyTaskbarTrayModules`); the strip's `visible` and `hiddenModules` are not read, because under the shell the Control Strip control panel is Taskbar Properties, so nothing could turn a stored choice back (a strip hidden under Platinum would leave the status area empty for good), and Windows 98's Taskbar Properties has no per-icon choice either; they, and the strip's `collapsed`, `width`, `edge` and `bottom`, stay stored, unused, and apply again under a package that draws the strip. Each module is its own component keyed `id:revision`, so its hook-form `icon` and `menuItems` and its `content` run inside the providers: a `<button class="classicyTaskbarTrayIcon">` with its 16 px icon (`alt=""`), `aria-label` its name (the module's `trayLabel`, else `classicyControlStripModuleLabel`), `aria-haspopup` `"dialog"` for a module with `content`, else `"menu"` for one with `menuItems`, and `open` and `aria-expanded` while its surface is open. Button 1 opens the module's `content` (Sound's slider), else its `menuItems` (Windows 98's own Display indicator opened its menu on a click), as a `ClassicyBevelButtonPopup` (`#classicy-taskbar-tray-<module id>`, `classicyTaskbarTrayPopup` beside `classicyBevelButtonPopup`, and `classicyBevelButtonPopupPanel` for `content`) placed below the icon where there is room, so flipped above it onto the band's top edge, a menu from the icon's left edge and a panel centered on it, its menu drawn whole wherever it fits there (`menuScrollMargin={0}`: no scroll cap held 4 px off the band); when the menu has a default item (`isDefault`, enabled, not a divider or a submenu: `classicyTaskbarTrayDefaultItem`) it opens only once the double-click time (`CLASSICY_TASKBAR_DOUBLE_CLICK_MS`, 500) passes with no second click, so a double-click runs the default alone; a click on an open icon closes its surface; Enter and Space open it at once, its first item or control focused, and Escape hands the focus back; its menu takes the keyboard as Windows' menu loop does (the surface's `keyboard`: Down and Up reach it from wherever the focus is, its dimmed items are walked too, and it never closes for idleness). Button 2 opens `menuItems` at the pointer as a pop-up menu (no Help item, the arrows walking it), or nothing for a module with `content` only, so a module with both shows its control on button 1 and its menu on button 2, as Windows' volume indicator does. A double-click runs the default item (its `onClickFunc`, else its `event` with `eventData`). The menu is the tray's own copy (`classicyTaskbarTrayMenuItems`, shell addendum B3): a module's `panel` makes its "Open … Control Panel" item (`classicyControlStripOpenControlPanelItemId(panel.id)`) the default, and gives a module with no `menuItems` a menu of that one command (Sound's **Open Volume Controls**, bold, access key O: Windows 98 SE's volume icon's menu, less "Adjust Audio Properties", Classicy having one Sound panel); Screen Saver's and Appearance's Open items are their defaults; the module's own list, which the Control Strip draws, is never changed; no tray menu has a What's This? item, as systray.exe's own menus have none (the 1995 text, pp.211–212, asks for one; the OS as shipped wins). The module's name is a tooltip after 500 ms, whatever Balloon Help says (audit 7.28), put away by a press (Sound's "Volume", "Volume (muted)" while muted, its `trayLabel`); a pointer press takes no focus. A menu bar extension in the status area is a status indicator too (`ClassicyMenuBarExtension`): an icon alone, never text (its `icon`, else the package's generic application icon), its `title` its name and tooltip, button 2 opens its menu at the pointer, and its dropped menu takes the keyboard. **The clock** (WIG Ch.3 "The Status Area", p.16; Ch.10, p.211, Figure 10.2; ReactOS `trayclock.cpp`) ends the status area and stays when its modules go: a `<time class="classicyTaskbarClock">` whose `dateTime` is the local date and time shown, to the minute (`2026-11-25T16:37`), and whose `aria-label` is the long date and the time, never a tab stop. It shows the virtual clock's time without seconds in Windows' US short format, `h:mm AM` (`4:37 PM`, `12:05 AM`; LOCALE_STIMEFORMAT `h:mm:ss tt` under TIME_NOSECONDS), or `HH:mm` (`16:37`) under the Date & Time control panel's 24-hour clock (`DateAndTime.militaryTime`); the Mac clock's seconds, day, period and flashing separators are options it ignores, and it is not drawn while `DateAndTime.show` is false. It turns with the minute, and writes `DateAndTime.dateTime` once a minute as the menu bar's clock does (`useClassicyClockTime.internal.ts`, shared with `ClassicyDesktopMenuWidgetTime`), hidden or not, so the store keeps time under a headless screen bar. Its tooltip, after 500 ms whatever Balloon Help says and put away by a press, is the long date in Windows' US long date format, `dddd, MMMM dd, yyyy` (`Wednesday, November 25, 2026`; `Thursday, November 05, 2026`, the day in two digits as Windows 98's English (United States) LOCALE_SLONGDATE spells it, Wine `enu.nls`). A click does nothing and a pointer press takes no focus; a double-click opens the Date & Time control panel (`DATE_AND_TIME_MANAGER_APP_ID`, as `DATE_AND_TIME_MANAGER_APP_NAME`); button 2 opens the taskbar's own menu (below) led by **Adjust Date/Time** (`taskbar-adjust-date-time`, its default item, `isDefault`, which a package draws bold) and a divider, as Windows 98's clock menu has it, with no Toolbars ▸ (the status area is not the band site); it is the taskbar's one menu, so its Undo is the background's. **Its own menu** (plan 0020-w98 E1; Windows 98 SE's explorer.exe menu 205 under the band site's Toolbars ▸, browselc.dll's menu 268): button 2 on the taskbar's background (the bar; the band site: Quick Launch around its buttons, the grippers, the window buttons' list around its buttons and its up/down control; the status area around its icons) opens a pop-up menu (`ClassicyTaskbarMenu.internal.ts`, `classicyTaskbarMenuItems`, no Help item): over the band site only, **Toolbars ▸** (`taskbar-toolbars`) holding **Quick Launch** (`taskbar-toolbar-quick-launch`), checked while the toolbar shows, which hides or shows it (`ClassicyDesktopTaskbarSetQuickLaunch { visible }`, stored as `System.Manager.Desktop.taskbar.quickLaunch`; absent, shown, as Windows 98 installs it; Address, Links, Desktop and New Toolbar… are left out: Classicy has no address bar, Links folder or folder toolbars), and a divider; then **Cascade Windows**, **Tile Windows Horizontally** and **Tile Windows Vertically** (`taskbar-cascade`, `taskbar-tile-horizontally`, `taskbar-tile-vertically`; disabled while no window is shown), which arrange the shown window buttons' windows (`classicyTaskbarArrangeTargets`: not minimized, their app not hidden; palettes and dialogs, which have no button, stay put) in the work area (the desktop less the menu bar's and the taskbar's bands) as Windows' `CascadeWindows` and `TileWindows` do (ReactOS `mdi.c`; `ClassicyTaskbarArrange.internal.ts`): from the back window to the front one, so the stacking stands and the front window is placed last, then activated; a maximized window is restored first. Cascade puts the back window at the area's top-left and each next one `--window-frame-inset` plus `--window-title-bar-height` (SM_CXSIZEFRAME plus SM_CXSIZE, whole pixels) further down and right, starting again from the area's left or top past its edge, and, while more than one window is arranged, holds a resizable window between 4/7 and 5/7 of the area (`classicyCascadeRects`). Tile Windows Horizontally stacks the windows one above another (one column, adding columns while a row would be shorter than three SM_CYMIN and a column wider than two SM_CXMIN, `classicyTileGrid`); Tile Windows Vertically sets them side by side (one row, adding rows likewise); each resizable window takes its cell, never below its minimum, and one that does not size keeps its size at its cell's top-left (`classicyTileRects`; SM_CXMIN and SM_CYMIN from the theme's caption metrics, `classicyArrangeMetrics`, Windows 98's 112 by 27). ReactOS's own `TileWindows` lays `MDITILE_HORIZONTAL` side by side, but Windows as shipped stacks the windows for Tile Windows Horizontally (and Wine's MDI tiling agrees), so the OS wins. Each window is placed through its own `place` command (the window registry). A divider; **Minimize All Windows** (`taskbar-minimize-all`; WIG App. B, Table B.3, p.359: WINDOWS+M), which dispatches `ClassicyWindowCollapse` for every window button's window that is not minimized and has a Minimize box, from the one handler, the active window last, so React commits them once and the focus passes on once (to the desktop when nothing is left on screen), disabled when there is none; and below it, while there is one, the menu's one **Undo** (`taskbar-undo`, explorer's "&Undo %s": **Undo Cascade**, **Undo Tile** or **Undo Minimize All**, SHIFT+WINDOWS+M, `CLASSICY_TASKBAR_UNDO_TITLES`), which undoes the last of those: the windows Minimize All minimized that are still minimized are expanded (`ClassicyWindowExpand`), or the arranged windows go back to the rects they had, maximized again where they were (a run of arrangements returns to the places before the first, as explorer backs the windows up only when nothing is arranged), then the window that was active is activated; a Minimize All is forgotten once one of its windows is restored or closed by other means, a window opens that was not open after it, or another window is activated (the focus going to the desktop keeps it; WIG App. B Table B.3, p.359, shell addendum B21: `ClassicyTaskbarMinimizedAll`'s `open` and `focus`), an arrangement once none of its windows is open or the menu opens with no window to arrange (remembered per taskbar mount); then a divider and **Properties**, which opens the Control Strip control panel (`CONTROL_STRIP_MANAGER_APP_ID`), drawn under the shell as Taskbar Properties (below). Explorer's menu holds Minimize All Windows and its Undo both, so Minimize All Windows stays, dimmed with nothing left to minimize. **Quick Launch** (`ClassicyTaskbarQuickLaunch.internal.tsx`; Windows 98's, Internet Explorer 4's desktop update), shown after the Start button unless the user turned it off: `div.classicyTaskbarQuickLaunch` (`data-classicy-part="taskbar-quick-launch"`, `role="toolbar"`, "Quick Launch"), a band led by its gripper (`span.classicyTaskbarGripper`), then `ul.classicyTaskbarQuickLaunchButtons` of flat `button.classicyTaskbarQuickLaunchButton`s (`classicyQuickLaunchItems`), in Windows 98 SE's order (Launch Internet Explorer Browser, Launch Outlook Express, Show Desktop, View Channels, then the user's own): the Finder (Windows 98's browser and Explorer launcher, while the Finder is mounted: a Finder window on the startup disk, `ClassicyAppFinderOpenFolder`, or the one open brought forward, restored when minimized), **Show Desktop** (`CLASSICY_QUICK_LAUNCH_SHOW_DESKTOP_LABEL`, its glyph an empty `span.classicyTaskbarShowDesktopIcon` the package draws: Windows 98's ToggleDesktop, Minimize All Windows while a window button's window is shown, else the Undo of the Minimize All that hid them; it shares the menu's Undo), then each mounted app marked `showInQuickLaunch`, in the order marked, opening it with `ClassicyAppOpen` and its internal identity, drawn by its display name and icon (`img.classicyTaskbarQuickLaunchIcon`); an app has one button. Each button's `aria-label` and tooltip (500 ms, whatever Balloon Help says) is its name; a press takes no focus and the click runs it; button 2 opens the taskbar's menu led by its **Open** (`taskbar-quick-launch-open`, the default item) and Toolbars ▸. While Quick Launch shows the bar is a rebar of two bands, so the window buttons' band leads with its gripper too (`span.classicyTaskbarGripper`, `data-classicy-part="taskbar-tasks-gripper"`, `aria-hidden`); with it hidden neither gripper is drawn, as comctl32's rebar draws a gripper only beside another sizable band. **Paging** (`classicyTaskbarTasksPerPage`, ReactOS `UpdateButtonsSize`): when the window buttons at their least width (the package's `min-width` on the list's items, and its `column-gap`, read from the computed style on mount, on a resize and as windows come and go) no longer fit the row, the list carries `classicyTaskbarTasksPaged` and shows one row of as many as fit beside the up/down control (`div.classicyTaskbarPager`, `data-classicy-part="taskbar-pager"`: `button.classicyTaskbarPagerUp` "Previous row of window buttons", disabled on the first row, and `button.classicyTaskbarPagerDown` "Next row of window buttons", disabled on the last; each acts at the press, taking no focus, and on Enter and Space), as Windows 95/98's task band scrolled its rows with an up-down control at its right; the row holding the active window's button comes into view whenever that window changes; a package that sets no least width never pages. The Start button's right-click shows Windows 98 SE's menu for its Start Menu folder (shell addendum B11; `classicyStartButtonMenuItems`, `CLASSICY_START_BUTTON_MENU_IDS`): **Open** (the default, bold, access key O) and **Explore** (E), both opening a Finder window on the derived Applications folder, the folder Start ▸ Programs lists (Classicy has no Start Menu folder and its Finder no Explorer pane, so Explore opens the same window; Windows 98's Find... is left out, Classicy having no Find), opened at the release under `contextMenu.openOn: "release"`, with no Help item; a window button's, a Quick Launch button's and a tray icon's show their own, and neither the browser's menu nor the desktop's ever opens over the taskbar. **The keyboard** (shell addendum B10; WIG Ch.5 Table 5.1, pp.35–36, "Keyboard Navigation" p.35): the Start button is one Tab stop, Quick Launch one (a toolbar), the window buttons one and the status area one, Shift+Tab in reverse; each group has a roving focus (`tabIndex` 0 on one member, the one last focused, else, for the window buttons, the active window's, else the first; `classicyTaskbarTabStop`, `useClassicyTaskbarRovingGroup`), Left and Right (Up and Down at a side) moving to the previous and next member and Home and End to the first and last (`classicyTaskbarRovingKey`; the window buttons turn the page to show the one focused); Enter or Space runs a window button's click and opens a tray icon's surface; Shift+F10 or the Application key opens a focused tray icon's menu (under `keyboard.contextMenuKey`); the status area's roving focus takes the menu bar extensions' triggers too. Each focused button draws the package's dotted focus rectangle inside its bevel (Windows 98's `b.focus-rect`, `_Taskbar.scss`). **The Start menu** (WIG Ch.3 "The Start Button", p.15, Figure 3.1; plan 0020-w98 §3) is a `ClassicyBevelButtonPopup` (`#classicy-start-menu`, `role="menu"` named by the Start label, `classicyStartMenu` beside `classicyBevelButtonPopup`) placed against the Start button: below it where there is room, so at the foot of the desktop flipped above it onto the taskbar band's top edge (the menu bounds end at the band), at the button's left, on whole pixels inside the desktop, drawn whole wherever it fits there (`menuScrollMargin={0}`: its scroll cap, and its submenus', keep no margin from the band). Under a layout with `taskbar.startBanner` its first child is the banner (`div.classicyStartMenuBanner`, `data-classicy-part="start-menu-banner"`, `aria-hidden`: `span.classicyStartMenuBannerTitle`, then `span.classicyStartMenuBannerEdition` when the banner has an edition), beside the menu; with none, no banner. While the active package registers its own `startMenuBanner` art (`useClassicyOwnAsset`, never the default package's) the banner is that bitmap instead: `classicyStartMenuBannerArt` beside `classicyStartMenuBanner`, `role="img"` named by the layout's title and edition ("Windows 98"), with no text inside (Windows 98 draws Explorer's bitmap 157 from `--classicy-art-start-menu-banner`, anchored to the banner's foot, the space above it its first row stretched, as Explorer painted it: ReactOS `CMenuDeskBar::_OnPaint`; shell addendum B2). Its items, top to bottom: **About This Computer** (the Apple menu's `about` item, left out with its divider when the Apple menu has none), a divider, **Programs ▸** (one item per app the derived Applications folder lists, `isClassicyApplicationsEntry`, whose app is mounted, by its display name and icon, opening it with `ClassicyAppOpen` and its internal identity, sorted by display name; a disabled "(Empty)" when there is none), **Documents ▸** (plan 0020-w98 E2: the documents Finder opened this session that still exist, by file name and icon, sorted by name as Windows lists its Recent folder, each opening again through Finder's open; a disabled "(Empty)" when there is none; Windows 98 led it with My Documents, a folder Classicy does not have), **Settings ▸** (**Control Panel ▸**: the Apple menu's app entries for mounted apps the Applications folder does not list, so every bundled control panel and no bundled app, by display name, sorted, or "(Empty)"; a divider; then the system Help menu's **Show Balloons** / **Hide Balloons** ⌥H, which the headless screen bar dispatches, so the toggle stays reachable with no window open), **Help** (Apple Guide's About Balloon Help topic), **Run...** (the Run dialog, `ClassicyDesktop`'s row), a divider, the Special menu's **Empty Trash…** (drawn with the active package's Trash art, full while anything is in the Trash) and **Reset PRAM…**, then a divider and Windows 98's last group: **Log Off <name>...** (only with a `userName`, `ClassicyDesktop`'s) and **Shut Down...** (the Shut Down Windows dialog). Windows 98 SE's Start menu (explorer.exe's menu 204) also has Favorites and Find ▸ Files or Folders…: Classicy keeps no favorites and its Finder and file browser have no search, so both are left out. The shell's own items keep Windows' three periods ("Run...", "Shut Down..."), Classicy's their "…". First-level items carry their icons through `image` (the core icons `system.macos`, `system.folders.applications`, `system.folders.recentDocuments`, `system.folders.controlPanels`, `system.help`, `system.files.application`, `system.bigSwitchOn` (Reset PRAM…), `system.security.key` and `system.bigSwitchOff` (Shut Down...), read at render) and no keyboard equivalent. The shell's items carry Windows 98 SE's access keys (explorer.exe's menu 204; shell addendum B7): **P**rograms, **D**ocuments, **S**ettings (**C**ontrol Panel, **T**askbar & Start Menu...), **H**elp, **R**un..., **L**og Off <name>..., Sh**u**t Down...; About This Computer, Empty Trash…, Reset PRAM… and the balloon toggle take the automatic picks (`layout.menu.accessKeys` `"auto"`), so a letter in the open menu runs its item under Windows 98. It opens with no item selected, however it was opened, as Windows' does: Down Arrow selects the first item and Up Arrow the last, from the Start button or wherever the focus is, and the arrows then walk the items shown, dimmed ones included, as Windows' menu loop does (a closed submenu's are passed over; the surface's `keyboard`). A choice, Escape, a press outside it, a scroll or a resize closes it; idleness never does (the Mac's sticky menus close after 15 seconds). Structure only: the package's stylesheet sizes and draws every part, the grippers, Quick Launch's buttons and the up/down control included (Windows 98's in `_Taskbar.scss` and `_StartMenu.scss`, from its `taskbar` and `startMenu` knobs and its `startMenu` colors: §8, "Windows 98") **Docking and Taskbar Properties** (plan 0020-w98 E4; `ClassicyTaskbarDock.internal.ts`, `ClassicyTaskbarProperties.internal.tsx`): a button-1 press on the taskbar's empty area (the bar, the bands around their buttons, the status area around its icons; never a button or a gripper) and a drag past Windows' drag rectangle (`CLASSICY_TASKBAR_DRAG_THRESHOLD_PX`, 4) carries it to the edge whose quarter of the desktop, cut by its diagonals, holds the pointer (`classicyTaskbarEdgeAt`, ReactOS `CTrayWindow::GetDraggingRectFromPt`), drawn there live (`dragging`), and the release, or a lost pointer stream, docks it there: `ClassicyDesktopTaskbarSetEdge { edge }` (`"top" | "right" | "bottom" | "left"`), stored as `System.Manager.Desktop.taskbar.edge` (absent, the bottom; read through `classicyTaskbarEdge`, which takes anything else as the bottom). The root carries `classicyTaskbarEdgeTop|Right|Bottom|Left`, and at a side `classicyTaskbarVertical`: the base stacks the regions in a column (the window buttons one under another, each a "row" of the paging, which measures down the band: the list's height, the items' `min-height`, its `row-gap`) and the package sets the width. The band lies on that edge (its width at a side; `setClassicyTaskbarBand(px, owner, edge)`, `getClassicyTaskbarInsets`/`useClassicyTaskbarInsets`, a `getClassicyTaskbarBand` of 0 off the bottom), so window geometry, maximize, Cascade and Tile, Clean Up's grid (which starts past a left or top band) and every menu's bounds keep to the work area it leaves (§4.1), and the Start menu and the tray's pop-ups open toward the desktop: below (flipping above from the bottom), or to the right of a side taskbar (flipping left from the right one). **Sizing** (shell addendum B5; WIG Ch.3 "The Taskbar", p.15; `ClassicyTaskbarSize.internal.ts`): the root's first child is `span.classicyTaskbarSizer` (`data-classicy-part="taskbar-sizer"`, `aria-hidden`), which the base lays along the inner edge (the side facing the desktop) and the package sizes (Windows 98: the bar's margin on that side, under the `resizeUd` cursor role with `ns-resize`, or `resizeLr` with `ew-resize` at a side; the arrow over the rest of the bar). A button-1 press on it with no modifier, then a drag, sizes the taskbar live (`classicyTaskbarSizeFor`, `classicyTaskbarThicknessAt`, `measureClassicyTaskbarSize`): at the top and bottom by whole rows of window buttons (the nearest, one at least, at most as many as keep it within half the desktop, `classicyTaskbarMaxRows`; a row's pitch is the Start button's height and the window buttons' `row-gap`), at a side in px between the Start button's width (with the bar's padding across) and half the desktop, as ReactOS's `CTrayWindow::CalculateValidSize` bounds it; the release, or a lost pointer stream, stores it for that edge, `ClassicyDesktopTaskbarSetSize { edge, size }` into `System.Manager.Desktop.taskbar.size[edge]` (kept per edge, as Windows keeps a rect per edge; read by `classicyTaskbarSize`, which takes anything invalid as one row, or the package's width at a side; persisted as it stands, no migration needed: absent is today's taskbar). A side taskbar takes its width inline; a top or bottom one past a row carries `classicyTaskbarRows` (the package lets its height follow its contents) and its window buttons' list `classicyTaskbarTasksRows` with `--classicy-taskbar-rows` and `--classicy-taskbar-columns` (the buttons a row holds, `ceil(count / rows)`, or the page's) inline, which Windows 98 lays as a grid filled a row at a time, each column between the buttons' least and greatest width (ReactOS `UpdateButtonsSize`); paging (`classicyTaskbarTasksPerPage`'s `rows`) starts only when every row is full, a page then being every row. The band publisher measures the bar as drawn, so the work area, maximize, the icon grid, Clean Up and every menu's bounds take the bigger band off the docked side, and the Start menu and tray pop-ups open toward the desktop as before. Button 2 on the sizer opens the taskbar's own menu. **Taskbar Properties**, the face of the Control Strip control panel under a taskbar (its window "Taskbar Properties", `CLASSICY_TASKBAR_PROPERTIES_TITLE`, which the taskbar menu's Properties opens; Windows 98 names the panel "Taskbar & Start Menu" through its `apps`), (`div.classicyTaskbarProperties`: a tab per page, each a `classicyTaskbarPropertiesPage`, the Documents group's note a `classicyTaskbarPropertiesText`, then the OK, Cancel and Apply row, `classicyTaskbarPropertiesButtons`) holds Windows 98 SE's two pages: Taskbar Options, the check boxes **Always on top**, **Auto hide**, **Show small icons in Start menu** and **Show Clock** (`CLASSICY_TASKBAR_PROPERTIES_OPTIONS`), stored on OK or Apply, never before (`ClassicyDesktopTaskbarSetOptions { options }`, each boolean given written to `taskbar.alwaysOnTop`, `autoHide`, `smallStartMenuIcons`, `showClock`; `classicyTaskbarOptions` gives Windows 98's defaults: on top, not hidden, large icons, the clock), with Apply dimmed until a choice changes and Cancel dropping them; and Start Menu Programs, whose Documents menu group's **Clear** empties Start ▸ Documents and the Run history (`ClassicyDesktopTaskbarClearHistory`); above Taskbar Options' check boxes its preview (`ClassicyTaskbarPropertiesPreview`, `div.classicyTaskbarPropertiesPreview`, `aria-hidden`), drawn from the page's choices before Apply as explorer.exe's dialog 6 draws it: the frame holds the desktop picture and, over it, `classicyTaskbarPropertiesPreviewStartMenu` (the large-icon Start menu) unless *Show small icons* is checked, `…PreviewTaskbar` unless *Auto hide* is, `…PreviewNoClock` over it while *Show Clock* is off, and `…PreviewWindow` (a window's edge over the taskbar) unless *Always on top* is; the base sheet only positions them, the package sizes, places and paints them (Windows 98: system art `taskbarPreview` and `taskbarPreviewShadow`, explorer.exe bitmaps 149–153); Windows 98's Customize Start menu group (Add..., Remove..., Advanced..., which edit a Start Menu folder Classicy has none of) are left out. *Always on top* off: the root carries `classicyTaskbarBelow` (z-index 15, under every window and over the desktop icons) except while it is in use (pressed or focused since a window was last activated, its Start menu open, being moved), as a taskbar that is not topmost comes forward when used; it also takes no band (`setClassicyTaskbarBand(0, …)`), so the work area is the whole desktop and a maximized window covers it, as Windows 98 SE's explorer.exe gives the tray's edge back to the work area unless Always on top is set and Auto hide is not (its work-area routine; the audit's "Next pass"). *Auto hide*: the root carries `classicyTaskbarAutoHide`, takes no band (the work area is the whole desktop) and, `collapsed` while hidden, is slid off its edge by an inline `translate` to a 2 px strip (`CLASSICY_TASKBAR_AUTOHIDE_STRIP_PX`, `classicyTaskbarHiddenTranslate`), coming in 50 ms after the pointer reaches it and going 2 s after it leaves while nothing of it is open or focused (ReactOS `AUTOHIDE_DELAY_SHOW`, `AUTOHIDE_DELAY_HIDE`), at ReactOS's speeds (1 px per 10 ms away, 10 px per 10 ms back; `classicyTaskbarAutoHideDuration`, the inline `transition-duration`; none under reduced motion); its Start menu (CTRL+ESC included) shows it. *Show small icons in Start menu*: the Start menu carries `classicyStartMenuSmallIcons` and no banner. *Show Clock* off: no clock (a host's `DateAndTime.show: false` hides it either way). Every one of these is read only by the taskbar and the panel's taskbar face, which only a layout with `taskbar` mounts. |
| `ClassicyControlStripManager` | none | the Control Strip control panel (`ControlStripManager.app`, in `ClassicyControlPanels`): show/hide the strip; show/hide and reorder each module the host has not disabled |
| `ClassicyKeyboardManager` | none | the Keyboard control panel (`KeyboardManager.app`, "Keyboard"), mounted by `ClassicyControlPanels` only under the package's `layout.keyboard.editableShortcuts` (Windows 98; §8): a Shortcuts tab listing, under each mounted app's display name, the bundled commands that carry a shortcut (`CLASSICY_BUNDLED_MENU_SHORTCUTS`, `ClassicyKeyboardShortcutCatalog.ts`), each a `ClassicyKeyboardEquivalentField` writing `ClassicyDesktopSetShortcutOverride` (its `inUse` from `classicyKeyboardShortcutsInUse`: the app's other commands and `CLASSICY_NATIVE_EDIT_SHORTCUTS`), and Reset (`ClassicyDesktopResetShortcutOverrides`) |
| `ClassicyPopUpSlider` | `value` *, `onChange(value)` *, `ariaLabel` *, `min? (0)`, `max? (100)`, `step? (1)`, `disabled?` | HIGOS8 Figure 2-16's vertical slider (17 × 73) for a bevel button's `popupContent`; drag/click, arrows, Page Up/Down, Home/End |
| `ClassicyPixelArt` | `rows` (`string[]` of palette tokens, `.` transparent) **or** `art` (a `ClassicySystemArtKey` holding pixel art, read from the active package at render time), `className?`, `style?` | themed, pixel-exact inline-SVG art (tokens `K W 1–7 b c d m n` map to theme colors). `useClassicyPixelArtRows(key)` returns a key's rows; a package registers rows as system art with `encodeClassicyPixelArtRows(rows)` (a `data:text/x-classicy-pixel-art,…` source, `CLASSICY_PIXEL_ART_MIME`), and `decodeClassicyPixelArtRows(src)` reads one back outside React |

#### Windows shell exports

The Windows 95/98 shell (plan 0020-w98) adds these public helpers and types
beside the `ClassicyTaskbar` row above. Each is inert under a layout without
the flag it names: Platinum, System 7 and Storybook's `mirrored` package
never reach them.

| Export | Where | What it is |
|---|---|---|
| `ClassicyTaskbarProps` | `Taskbar/ClassicyTaskbar.tsx` | the taskbar's props (`disabledModules?`, `hideModules?`, `userName?`, `className?`, `style?`) |
| `ClassicyStoreTaskbar` | `Desktop/ClassicyDesktopManager.tsx` | `System.Manager.Desktop.taskbar`, every field optional, Windows 98's default when absent: `quickLaunch`, `runHistory`, `shutDownChoice`, `edge`, `alwaysOnTop`, `autoHide`, `smallStartMenuIcons`, `showClock` |
| `ClassicyTaskbarOptions`, `CLASSICY_TASKBAR_OPTION_KEYS` | the same | Taskbar Properties' four options as `ClassicyDesktopTaskbarSetOptions` takes them, and their keys |
| `ClassicyDesktopSystemDialog` | the same | `systemDialog`'s values: `"emptyTrash"`, `"resetPram"` and the shell's `"shutDown"`, `"run"`, `"logOff"` (accepted only under `layout.taskbar`) |
| `ClassicyShutDownChoice`, `CLASSICY_SHUT_DOWN_CHOICES`, `isClassicyShutDownChoice(v)` | the same | Shut Down Windows' choices in its order (`"standBy"`, `"shutDown"`, `"restart"`) and their guard |
| `CLASSICY_RUN_HISTORY_LIMIT`, `classicyRunHistoryWith(history, command)` | the same | Run's history size (26, RunMRU's a to z) and the history with `command` first, once (compared without case), cleaned |
| `classicyWindowsMinimize(ds)`, `classicyHasTaskbar(ds)` | `AppManager/ClassicyAppHelpers.ts` | store-free reads of the stored package's `window.collapse: "minimize"` and `taskbar` |
| `isClassicyPrimaryWindow(w)`, `isClassicyWindowMinimized(w)`, `isClassicyWindowShown(app, w)`, `classicyAppPalettesHidden(app)` | the same | a window that is neither modal nor a palette; a collapsed primary window; a window on screen under minimize (open, not minimized, a palette not hidden with its app); an app whose every open primary window is minimized |
| `classicyAttentionWindow(app, windowId?)`, `requestClassicyAppAttention(ds, appId, windowId?)` | the same | the window whose button stands for an app asking for attention, and the reducer step behind `ClassicyAppRequestAttention` (returns whether it set `attention`) |
| `isClassicyWindowRestoreRect(v)`, `hasWindowZoomed(m)` | `AppManager/ClassicyActionPredicates.ts` | a valid `{ position, size }` rect (`restoreRect`, `ClassicyWindowZoom`'s `restore`), and the zoom payload guard that checks it |
| `ClassicyStoreSystemAppWindowRect` | `AppManager/ClassicyAppManager.ts` | `{ position: [x, y], size: [w, h] }`, a window's persisted `restoreRect` |
| `ClassicyMaximizedWindowRect`, `ClassicyMaximizedWindowRectInput`, `ClassicyWindowChromeEdges` | `Window/ClassicyWindowMaximize.ts` | `classicyMaximizedWindowRect`'s result, input (the desktop's size, the menu bar's band, the taskbar's insets, the window's chrome) and the chrome on each side |
| `ClassicyWindowSystemMenuCommand` | `Window/ClassicyWindowSystemMenu.ts` | the window pop-up menu's commands (`restore`, `move`, `size`, `minimize`, `maximize`, `close`), each a window registry command |

Desktop icon `kind` values (sort order): `drive`, `directory`, `app_shortcut`,
`shortcut`, `trash`, `file`, `icon`, and `file_shortcut` (a Desktop Folder
item that is a file shortcut, `classicyDesktopItemIconAction`). Kinds
`app_shortcut`, `shortcut` and `file_shortcut` get the alias arrow badge +
italic label (`isAliasKind(kind)` predicate is exported) under every
package. Trash and drive icons carry stock balloon help automatically
(`defaultBalloonForKind(kind, title)`).

### 4.8 Balloon help

```tsx
<ClassicyBalloonHelp content="Click to open" title="Open File" position="top-left" delay={600}>
    <ClassicyButton>Open</ClassicyButton>
</ClassicyBalloonHelp>
```

- Positions: `top-left | top-center | top-right | bottom-left | bottom-center | bottom-right` (default `top-left`); `delay` default the package's `layout.balloonHelp.delayMs`, else 600 ms.
- Rendered via portal into `#classicyDesktop`, so never clipped by overflow.
- The wrapper is `position: relative; display: inline-block`. If that breaks
  your layout, use the hook instead — zero added DOM:

```tsx
const { handlers, balloon } = useClassicyBalloonHelp(myRef, { content: 'Hi', position: 'top-right' })
return <div ref={myRef} {...handlers}>target{balloon}</div>
```

- Globally disabled via `dispatch({ type: 'ClassicyDesktopSetBalloonHelp', disableBalloonHelp: true })`.
- The hook's optional third argument, `{ force: true }`
  (`ClassicyBalloonHelpOptions`), shows the balloon even while balloon help
  is turned off: for a tooltip rather than a help balloon, which Windows
  shows whatever the toggle says (`ClassicyTaskbar`'s window buttons use it
  for a title cut short, WIG Ch.3 "Window Buttons", p.15). Omitted, or
  `force: false`, the toggle hides it as before; a `config` is still needed.
- Where it goes is the active package's `layout.balloonHelp.placement` (§8,
  "Layout declarations"). `anchor` (the default; Platinum, System 7): against
  the anchor, on the side `position` prefers, flipped where there is no room,
  its tail pointing at it. `pointer` (Windows 98's ToolTip; WIG Ch.7
  "Tooltip Controls", p.133): it opens once the pointer has rested on the
  anchor for the delay (a move restarts the wait), with its top-left corner at
  the pointer's hot spot and no tail: below the pointer, its container
  carrying `classicyBalloonHelpPointerBelow` (the package's stylesheet sets
  how far under the cursor: Windows 98 `margin-top: var(--tooltip-pointer-offset)`,
  20 px, Wine's TOOLTIPS_Show), moved left to end at the desktop's right edge
  (never past its left), and above the anchor where it would pass the
  desktop's bottom (`classicyBalloonHelpPointerAbove`, its bottom at the
  anchor's top; Windows 98 two pixels clear); a shown tip stays where it
  opened. A press on the anchor hides it, and cancels a pending one, until the
  pointer leaves. The pointer is followed by `mousemove` and `mousedown`
  listeners the hook adds to the anchor element itself, so `handlers` keeps
  its keys (`onMouseEnter`, `onMouseLeave`, `aria-describedby`) and never
  overrides the anchor's own handlers (a desktop icon's drag). The settling
  is `resolveBalloonPointerPlacement(point, box, bounds)`, exported beside
  `resolveBalloonPosition`.
- What's This? and F1, under the package's `layout.balloonHelp.contextHelp`
  `"whatsThis"` (§8; Windows 98; WIG Ch.12 "Context-Sensitive Help",
  pp.273-275; App. B Table B.2): the help a balloon shows is also the
  element's context-sensitive Help. Every anchor given a config is
  registered with it (`registerClassicyHelpAnchor`, a WeakMap, whatever the
  layout and whether balloons are shown; nothing changes on the page), and
  `BalloonHelp/ClassicyWhatsThis.internal.ts` (internal, not in the barrel)
  holds the mode: `startClassicyWhatsThis(scope?)` (a window's root, else
  the active window; again, it ends the mode), `stopClassicyWhatsThis()`,
  `useClassicyWhatsThisActive()` and `showClassicyContextHelp(anchor, at?)`.
  While the mode is on (session state, never persisted) the document
  element carries `classicyWhatsThisMode` and the active window shows the
  `help` cursor role (`--classicy-cursor-help`, else the browser's `help`
  keyword; `ClassicyBalloonHelp.scss`); a button-1 or button-2 press in the
  scope is swallowed with the rest of that press: on an element with help
  (itself or its nearest described ancestor) it shows that help as a
  pop-up at the press and ends the mode, on anything else it keeps the
  mode. A press on a menu title or item, or button 2 on a
  `ClassicyContextualMenuTarget`, passes through and keeps the mode until
  the menu closes; a control carrying `data-classicy-whats-this` (the
  command's own "?" box) passes through too; Escape (taken from everything
  else, a dialog's Cancel included), a press outside the scope (which goes
  on to what it pressed), the window losing focus or the command again ends
  it. The pop-up (`ClassicyWhatsThisPopup`, mounted by
  `ClassicyContextualMenuProvider`) is `classicyBalloonHelpContainer` >
  `classicyBalloonHelp classicyBalloonHelpContext` (`role="tooltip"`, the
  title and text as a balloon's) in `#classicyDesktop`, centered across the
  press with its top there, or below an element (F1, a call with no point),
  kept on the desktop (`resolveClassicyContextHelpPlacement`, WinHelp's
  placement as Wine's winhlp32 has it); the next press or key (not a bare
  modifier), which it takes, or the window losing focus closes it. F1 (no
  modifier) shows the focused element's help below it, or, with none,
  dispatches `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT`; Shift+F1 starts or ends
  the mode on the active window (`useClassicyContextHelpKeys`, mounted by
  the provider; keys outside the desktop are left alone, both taken with
  `preventDefault`). A right-click on a described control in a window that
  opens no menu of its own shows a menu holding "What's This?" alone
  (access key W, user.exe's "&What's This?"), which shows the help at the
  click. Without the key none of this runs: F1 and Shift+F1 stay the
  browser's, and the functions do nothing.
- `useClassicyBalloonHelp(ref, config, options?)`: `options.force` shows
  the balloon even while balloon help is turned off (`disableBalloonHelp`),
  for a tip that is a tooltip (the shell's step 4 contract,
  `ClassicyBalloonHelpOptions`); omitted, the toggle hides it as before.
- ToolTip timing and gating, each under its key of the package's
  `layout.balloonHelp` (§8; Windows 98; WIG Ch.12 "Tooltips", p.276;
  Wine's `tooltips.c`), every key absent keeping the behavior above
  (Platinum, System 7): `delayMs` is the wait where the config names no
  `delay` (Windows 98 500, the double-click time); `reshowMs` (100): a tip
  whose pointer arrives within that long of leaving another *shown* tip's
  element, page-wide (a module stamp), waits only that long, for its whole
  visit (TTDT_RESHOW, "moved from one to another"; the WIG's "display the
  new tooltip immediately"); `autoPopMs` (5000): a shown tip hides after
  that long without a pointer move over its element (each move restarts
  it), and stays hidden until the pointer leaves; `hideOnPress`: a press
  (`pointerdown` or `mousedown`) on the element hides the tip, or cancels
  its wait, until the pointer leaves, at the anchor too (at the pointer it
  always did); `activeWindowOnly`: an element in an inactive window
  (its `.classicyWindow` root without the `active` state, read from the
  document when the tip would show and watched while it shows, so the hook
  imports nothing of the window's) shows no tip, a shown one hides
  when its window goes inactive, and the next move or arrival starts again
  once it is active; an element outside any window (desktop icons, the
  taskbar) is unaffected. The What's This? pop-up is not a tip and follows
  none of these.
- `unlabeledTips` (Windows 98; WIG Ch.12 "Tooltips", p.276, Figure 12.6;
  App. C "User Assistance", p.364): a `ClassicyBevelButton` with no text
  children and an accessible name (`aria-label`, else `iconAlt`) shows that
  name as its tip, forced (`force`), through a small internal component
  mounted only while there is one (`ClassicyBevelButtonTip`), so a button
  without adds no hook and no DOM; the tip's id joins the button's
  `aria-describedby` while it shows. A toolbar's icon-only buttons
  (`ClassicyButtonToolbar`) are named this way.
- The rich text editor's toolbar tips (MDXEditor's Radix tooltips): under
  every package (the audit's 12.10; a defect everywhere), they open in a
  `classicyRichTextEditorPopups` element the editor appends to its root's
  `.classicyDesktop` (`document.body` outside one), MDXEditor's
  `overlayContainer` from the first render, so the package draws
  `.classicyRichTextEditorPopups [data-radix-popper-content-wrapper] > *`:
  Platinum's and System 7's help balloon box (white, a one-pixel black
  line, the balloon's round corners, padding, widths and text; no tail),
  Windows 98's ToolTip. The base sheet gives it only the balloons' z-index
  (100000), so it shows above the windows.

### 4.9 QuickTime media primitives

`QuickTimeVideoEmbed` (required: `appId`, `name`, `url`, `type: "audio"|"video"`;
optional: `windowId` (the window whose focus enables the keyboard shortcuts;
default `${appId}_MoviePlayer_${url}`), `subtitlesUrl`, `autoPlay`,
`hideControls`, `controlsDocked`,
`muted`, `playing`/`onPlayingChange`, `volume`/`onVolumeChange`,
`captionsEnabled`/`onCaptionsEnabledChange`, `captionStyle`, `onMediaElement`,
`crossOrigin`, `playsInline`) plus the individual controls:
`QuickTimePlayPauseButton`, `QuickTimeFullscreenButton`, `QuickTimeSeekBar`,
`QuickTimeVolumeControl`, `QuickTimeCaptionsOverlay`, and hooks
`useQuickTimePlayback`, `useQuickTimeSubtitles`, `useControllableState`.

A `captionStyle`'s colors reach the cue as custom properties, not inline
`color`: `--classicy-caption-fg` and `--classicy-caption-bg` (`"r, g, b"`) and
`--classicy-caption-fg-alpha` / `--classicy-caption-bg-alpha`, composed by
`.quickTimePlayerCaptions.quickTimePlayerCaptionsCustomStyle` in
`QuickTimeCaptionsOverlay.scss`. The themed caption look (Platinum: theme
colors, a glow and a saturating filter) is the package's, on
`.quickTimePlayerCaptions:not(.quickTimePlayerCaptionsCustomStyle)`, so it
never touches a cue with a `captionStyle`; a package that themes captions
should skip that class the same way, or its layer beats the viewer's colors.

That rule sits in `classicy.base`, so the end user's caption colors no
longer carry inline precedence. Host CSS in `classicy.user`, or unlayered,
overrides them: `.quickTimePlayerCaptions { color: yellow }` there wins over
the viewer's chosen foreground. Caption colors are an accessibility
preference, so a host should not restyle `.quickTimePlayerCaptions` color or
background unless it means to override the viewer. To theme captions and
still honor a `captionStyle`, select
`.quickTimePlayerCaptions:not(.quickTimePlayerCaptionsCustomStyle)` (the
class is set only when a `captionStyle` is passed).

`QuickTimeVideoEmbed` also takes `options` (passed to `react-player` as its
`config`) and the media callbacks `onReady` (ready to play), `onWaiting`
(stalled, waiting for data) and `onPlaying` (playback started or resumed).

### 4.10 Built-in apps

**Do NOT mount these yourself** — `ClassicyDesktop` renders all of them
automatically (`FinderAboutThisComputer` is mounted by Finder). Mounting them
as children would double-mount every app. They are listed here so you know
what exists and what the `ClassicyAppManagerProvider` `disable*` props turn
off:

| Component | Purpose | Disable via provider prop |
|---|---|---|
| `Finder` | The Finder (file browsing, trash, Applications) | always on |
| `ClassicyControlPanels` | Appearance, Date & Time, Drive Setup, Sound panels | always on |
| `SimpleText` | Text editor | `disableSimpleText` |
| `HyperCard` | Stack player (+ `HyperCard/Editor/*` authoring UI) | `disableHyperCard` |
| `PDFViewer` | PDF viewer | `disablePDFViewer` |
| `MoviePlayer` | QuickTime movie player | `disableMoviePlayer` |
| `QuickTimePictureViewer` | Picture viewer | `disablePictureViewer` |
| `WebViewer` | Web browser | `disableWebViewer` |
| `Calculator` | Four-function calculator (Apple menu and Applications) | `disableCalculator` |
| `AppleGuide` | Help system extension: a window per open topic (`AppleGuideWindow`) and, under `layout.help.topicWindow` `"winhelp"` (§8), the Help Topics browser (`ClassicyHelpTopics`) while it is open | always on |

The components are still individually exported (all take no props) for
advanced setups that build their own desktop shell. The four control panels
are also individually exported (`ClassicyAppearanceManager`,
`ClassicyDateAndTimeManager`, `ClassicyDriveSetup`, `ClassicySoundManager`),
and `PDFViewerDocument` (`{ url, data? }` — data = gzip+base64url bytes) is a
standalone PDF renderer with zoom/pan usable inside any consumer window.

An Appearance Package may rename or re-icon any built-in app by its id
(`apps: { "MoviePlayer.app": { name: "Media Player" } }`, §8, "App display
overrides"). The ids, `*AppInfo` constants and action types below never
change with the package. The bundled apps dispatch literal file action types
(`ClassicyAppMoviePlayerCloseFile`, `ClassicyAppPictureViewerCloseFile`,
`ClassicyAppPDFViewerCloseFile`, `ClassicyAppSimpleTextOpenFile`/`CloseFile`),
never ones built from a name.

#### Driving the built-in apps by dispatch

Each media app exports an `*AppInfo` constant (`{ id, name, icon }` — ready
for `ClassicyAppOpen`) and open/close actions. One dispatch opens a document:

```ts
import { MoviePlayerAppInfo } from '@classicy/classicy'
dispatch({
    type: 'ClassicyAppMoviePlayerOpenDocument',
    document: { url: 'https://example.com/clip.mp4', name: 'Clip', type: 'video' },
})
```

| App (`*AppInfo` id) | Action | Payload |
|---|---|---|
| Movie Player (`MoviePlayer.app`) | `ClassicyAppMoviePlayerOpenDocument` / `OpenDocuments` / `CloseDocument` | `document` (or `documents[]`): FS path string OR `{ url*, name?, type? ("audio"\|"video"\|"image"), icon?, subtitlesUrl? }`; deduped/matched by `url` |
| | `ClassicyAppMoviePlayerOpenFile` / `CloseFile` | `{ path: string }` (ClassicyFileSystem path) |
| Picture Viewer (`PictureViewer.app`) | `ClassicyAppPictureViewerOpenDocument` / `OpenDocuments` / `CloseDocument` | `document`: path string OR `{ url*, name?, icon? }` |
| | `ClassicyAppPictureViewerOpenFile` / `CloseFile` | `{ path: string }` |
| PDF Viewer (`PDFViewer.app`) | `ClassicyAppPDFViewerOpenFile` / `CloseFile` | `{ path: string }` (FS path only) |
| Web Viewer (`WebViewer.app`) | `ClassicyAppWebViewerOpenUrl` / `CloseUrl` | `{ url*: string, title?: string }`; `url` is the window identity — re-opening focuses the existing window |

Opening a file that is already open brings its app forward with the app's
last-focused window; under a package's `layout.document.reopenActivates`
(§8; Windows 98) the file's own window comes forward instead, in the generic
`ClassicyApp${name}OpenFile` route and the Movie Player's, Picture Viewer's
and PDF Viewer's `OpenFile` cases (`focusClassicyReopenedWindow`, which an
app with its own reducer calls with its own window key).

Exported zod schemas / types / guards: `MoviePlayerOpenFileSchema`,
`MoviePlayerData`/`isMoviePlayerData`, `PictureViewerOpenFileSchema`,
`isPictureViewerData`, `PDFViewerData`/`isPDFViewerData`,
`WebViewerOpenUrlSchema`, `WebViewerData`/`isWebViewerData` (prefer
`parseAppData` for new code).

---

## 5. Asset registries

Every swappable image, cursor, wallpaper and font is registered under an
appearance **package id** and read back through one registry
(`src/Appearance/ClassicyAssetRegistry.ts`). Platinum registers everything it
ships as package `"platinum"` (`packages/appearance/platinum/src/assets/platinumAssets.ts`
plus the icon tree in `ClassicyIcons.ts`); a host registers its own assets at
app entry, once, before rendering.

Five kinds (`ClassicyAssetKind`):

| Kind | Holds | Register with |
|---|---|---|
| `icons` | the nested icon tree (`ClassicyIcons`: `classicy`, `applications`, `controlPanels`, `system`, `ui`, and your own namespaces) | `registerClassicyIcons` |
| `cursors` | one cursor image per `ClassicyCursorRole` | `registerClassicyCursors` |
| `wallpapers` | desktop wallpapers by display name, each with the filename themes name it by | `registerClassicyWallpapers` |
| `fonts` | font faces, `fonts.<family>.<weight>-<style>` | `registerClassicyFonts` |
| `systemArt` | named pieces of system artwork (`ClassicySystemArtKey`) | `registerClassicySystemArt` |

An asset is a `ClassicyAssetSource`, a plain string: an imported URL, a relative,
`http(s)` or `blob:` URL, a `data:` URI, or an absolute URL on the library
module's own protocol (`new URL(import.meta.url).protocol`) or the page's
(`location.protocol`), so `file:` (Electron), `app:`, `tauri:`, `capacitor:` and
extension hosts work. `isClassicyAssetSource` refuses any other scheme,
`javascript:` and `vbscript:` always (case-insensitive, after trimming), and any
string holding a `"`, `\`, CR or LF, which could break out of the quoted CSS
`url("…")` every emitter writes. Spaces and parentheses are fine.
`registerClassicyAssets` (so every `registerClassicy*` registrar) checks each
leaf with it: an invalid leaf is skipped with a `classicyLog` warning naming the
kind, package and dotted path, and the rest of the tree still registers. A
namespace whose every leaf is skipped is left out, so it never replaces an
existing asset with an empty namespace.

### Registering

```ts
import {
    registerClassicyAssets,   // (kind, packageId, tree, options?: { variant? }) — the primitive
    registerClassicyIcons,    // <T extends ClassicyAssetTree>(icons: T, packageId = "platinum"): T
    registerClassicyCursors,  // (packageId, Partial<Record<ClassicyCursorRole, ClassicyAssetSource | { src, hotspot: [x, y] }>>, options?)
    registerClassicyWallpapers, // (packageId, Array<{ name: string; src: ClassicyAssetSource; file?: string; legacyDigests?: string[] }>)
    registerClassicyFonts,    // (packageId, ClassicyFontFace[])
    registerClassicySystemArt, // (packageId, Partial<Record<ClassicySystemArtKey, ClassicyAssetSource>>, options?)
} from '@classicy/classicy'

// ClassicyFontFace = { family: string; src: ClassicyAssetSource | ClassicyAssetSource[];
//   weight?: string ("normal"); style?: string ("normal") }   (an array = fallback sources in order)

// Module scope in your entry file, before the first render:
export const AppIcons = registerClassicyIcons({ myApp: { app: tvIcon } })  // returns its argument, typed
registerClassicySystemArt('platinum', { aliasBadge: myAliasArrow })       // replaces ONE key, nothing else
registerClassicyCursors('platinum', { hand: myHand, ibeam: { src: myIBeam, hotspot: [7, 4] } })
registerClassicyWallpapers('platinum', [{ name: 'Bubbles', file: 'bubbles.png', src: bubblesPng }])
registerClassicyFonts('platinum', [{ family: 'MyFace', src: [myWoff2, myTtf] }])
```

- **Document icons by type.** The icon tree's optional `system.files.byType`
  family (`system.files.byType.<type>`, a `ClassicyFileSystemEntryFileType`
  value) is the document icon of an entry of that type that stores none of
  its own: `iconImageByType(type, packageId?)` reads it (the active or given
  package, then the default package) before the generic
  `system.files.file`. Platinum and System 7 register none, so every type
  draws the generic page as before; Windows 98 registers the text document,
  Imaging's, and the video and sound clips (WIG Ch.10 "Registering Icons",
  p.200; the audit's 10.4).
- **Deep merge.** Registration merges into the package's tree for that kind:
  new leaves are added, an existing leaf is replaced, and sibling entries are
  kept. `registerClassicyIcons({ system: { files: { document } } })` therefore
  replaces only `system.files.document`, not the rest of `system`. A leaf replaced by a namespace (or
  the reverse) logs a `classicyLog` warning and the new value wins. The keys
  `__proto__`, `constructor` and `prototype` are ignored.
- **Per-package namespaces and fallback.** Each package id has its own tree per
  kind. A read looks in the active package first, then in `"platinum"`, so a
  package only registers what it changes. The active package is the store's
  `System.Manager.Appearance.packageId` resolved against the registered
  Appearance Packages, read at call time: an id whose package is not
  registered reads as `"platinum"`. `useClassicyAsset`, `useClassicyAssetTree`
  and `useClassicyAssetVars` re-render when it changes
  (`ClassicyDesktopChangeAppearancePackage`, or the stored package
  registering later). Register overrides of the stock art under `"platinum"`,
  and a package's own art under its id.
  `registerClassicyIcons(icons, packageId)` takes the id last, and defaults to
  `"platinum"`.
- **Fonts write CSS.** `registerClassicyFonts(packageId, faces)` also writes the
  `@font-face` rules into `<style id="classicy-fonts-<packageId>">` (placed
  after `classicy-styles`) and registers each face's primary source in the
  tree. A face with an unsafe family, descriptor or source is skipped with a
  warning. Platinum's thirteen faces are `.woff2` files in `dist/assets/`.
  A face may name its `file` (any non-empty name for its bytes, such as the
  basename): faces of two packages with the same family, weight, style and
  `file` share one rule, in the element of the package whose first
  `registerClassicyFonts` call came first (a re-registration that changes
  that package's file hands the face back), so a host loading Platinum and
  System 7, whose five faces are copies of Platinum's, writes each face
  once. Each package's asset tree still names its own source. A face with
  no `file` (or one that is not a non-empty string, warned) is never shared.
- **Wallpapers** register as `wallpapers.<name>`; the Appearance Manager's
  Desktop tab lists the merged tree. **Fonts** feed its Fonts tab the same way.
  A wallpaper's `file` (a plain filename, holding no `|`; anything else is
  ignored with a warning) is the portable reference a theme's
  `desktop.backgroundImage` holds and persists, resolved at render through
  the wallpaper index (`ClassicyWallpaperIndex.ts`, store-free). A filename
  is unique within its package only: a bare filename means the theme's own
  package's (then Platinum's, then the active one's), and another package's
  wallpaper is named **`<package>|<file>`** (`"platinum|default.png"` in a
  theme of a package that has its own `default.png`;
  `CLASSICY_WALLPAPER_PACKAGE_SEPARATOR`). A theme stores a wallpaper bare
  when it is its own package's, or Platinum's and its package has no file of
  that name, and qualified otherwise: decided from the theme's package and
  Platinum only, never the active package (session state), so a stored theme
  renders the same image whichever package is active. Neither
  half holds a `:` or `/`, so a reference never reads as a URL, a `data:`
  URI or a path; it resolves to that package's wallpaper only, or to no
  image while that package has not registered it. So two packages
  registering `default.png` stay two Desktop-tab choices, each stored and
  rendered as its own. Its optional `legacyDigests`
  (`classicyWallpaperDigest(dataUri)`: payload length and FNV-1a 64, the
  media type ignored) name the `data:` URIs older builds inlined it as;
  Platinum registers those of every 2.x build
  (`platinumLegacyWallpapers.ts`). The index:
  `resolveClassicyWallpaper(value, packageId?)` (the given package,
  Platinum, then the active one, so the active package never takes over a
  bare name Platinum owns; `getThemeVars` passes the theme's own package;
  `data:`, `blob:`, http(s) and `//` URLs, in any case, and registered
  sources pass through; a filename, or a path whose basename is one, also
  with a bundler hash stripped in a path (`/assets/azul_dark-0a1b2c3d.png` →
  `azul_dark.png`: `-` and exactly 8 of `[A-Za-z0-9_-]`, not all lowercase
  letters, before the extension, so `sunny-afternoon.png` and
  `sunny-evenings.png` keep their names), resolves to its
  source; a name registered without a file resolves by name; anything else
  is `""`, one warning per value), `classicyWallpaperFilename(value)` (the
  filename for a registered filename, its exact source, or a plain base64
  `data:` URI matching a legacy digest, a registered `<package>|<file>`
  itself; else `undefined`; never by basename),
  `classicyWallpaperReference(packageId, file, themePackage)` (bare for the
  theme's own package, `<package>|<file>` for another's),
  `classicyWallpaperReferenceFor(value, themePackage)` (that reference for
  the wallpaper `value` names, qualified for every package but the theme's:
  a bare filename is searched in the theme's package, Platinum, the active
  package, then every other package in registration order, the first that
  registers it winning, so when two other packages share the filename the
  pick depends on the host's active package; theme files use it),
  `portableClassicyWallpaper(value, packageId?)` (the stored form: a bare
  filename and a `<package>|<file>` as they are, so they resolve as before,
  except a reference to the theme's own package, stored bare; any other
  registered form, or the basename rule above for a path, by its filename
  when it is the theme's package's, or Platinum's and the theme's package
  has no such file, else as `<package>|<file>`; else the value) and
  `withPortableClassicyWallpaper(theme)` (for `theme.package`), `listClassicyWallpapers(packageId?)`
  and `defaultClassicyWallpaper(packageId?)` (the package's `default.png`,
  else its first, else Platinum's; `""` with none). A wallpaper's `file` is
  its identity, not the name of the file its `src` points at: since 3.7
  Platinum's and System 7's wallpapers ship as WebP under unchanged
  identities (`azul_dark.png` is the file `azul_dark.webp`, Platinum's
  `default.jpg` is `default_photo.webp`), so saved themes, theme files and
  2.x digests resolve as before. Each package's index also knows the
  emitted file's name: when no package registers any of a value's names as
  an identity, a bare `azul_dark.webp`, or a local path to that file from
  any build, hashed or not (`/assets/azul_dark-AbC12345.webp`), resolves to
  the wallpaper (`resolveClassicyWallpaper`) and stores as its identity,
  `"azul_dark.png"` (`portableClassicyWallpaper`; `classicyWallpaperFilename`
  takes the bare name only). A remote URL is stored that way only when its
  name carries a bundler hash (another build's emitted file); an unhashed
  `https://…/azul_dark.webp` may be a host's or user's own image and is kept
  as a URL, which still renders. An identity name always wins. `ClassicyThemeSchema`
  (files, imports, `ClassicyDesktopLoadThemes`) accepts a wallpaper filename
  or `<package>|<file>` only once a package has registered it; a package's
  own `defaults` and `presets` (`ClassicyPackageThemeSchema`) may name any
  plain filename or `<package>|<file>`, so its wallpapers may register after
  it.

### Reading (the rule)

Read an asset when you render or when you act, never once at import time.

```tsx
import { useClassicyAsset, useClassicyAssetTree, resolveClassicyAsset } from '@classicy/classicy'

// In a component: re-renders when that path is (re)registered, even after mount.
const alias = useClassicyAsset('systemArt', 'aliasBadge') ?? ''
const icon = useClassicyAsset('icons', 'applications.myApp.app') ?? ''

// Outside React (event handlers, reducers, utilities): read at call time.
const url = resolveClassicyAsset('cursors', 'hand')   // string | undefined

// A whole merged kind (a stable COPY, the default package's under the active one):
const wallpapers = useClassicyAssetTree('wallpapers')
```

- `resolveClassicyAsset(kind, dottedPath, packageId?, variant?)` returns the
  leaf from the given (or active) package's variant tree, then its base tree,
  then the default package's (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`,
  `"platinum"`, where the core's icon tree registers), else `undefined`.
  Components use `?? ""`. `variant` defaults to the active theme's when that
  theme belongs to the package, even when `packageId` is given; `""` reads
  the base tree alone. `resolveClassicyOwnAsset(kind, dottedPath, packageId?,
  variant?)` (and the hook `useClassicyOwnAsset(kind, path)`, for the active
  package) reads the package's own variant and base trees only, never the
  default package's: `undefined` says the package registered nothing there
  itself (the taskbar draws its Start flag and Start menu banner from a
  package's own `appleMenu` and `startMenuBanner` art only, never
  Platinum's Apple). `resolveClassicyThemeAsset(kind, dottedPath, theme)`
  resolves for a theme that need not be active (a preview of a sibling
  theme): `theme.package` (Platinum when absent) at `theme.assetVariant`,
  else its base tree, never the active theme's variant, with no warning.
- **Per-theme variants**: `registerClassicyAssets(kind, packageId, tree, {
  variant: "bw" })` (and `registerClassicyCursors`/`registerClassicySystemArt`
  with the same last argument) registers an extra tree for a named variant of
  the package (`CLASSICY_ASSET_VARIANT_NAME`: a letter or digit, then letters,
  digits, `_` or `-`, at most 64), deep-merged like the base tree. A theme
  selects it with `assetVariant: "bw"`, which the schema, theme files,
  persistence and custom-theme forks keep. The variant applies only while the
  active theme belongs to the drawn package; `variant` defaults to that
  theme's, and every reader (`useClassicyAsset`, `useClassicyAssetTree`,
  `resolveClassicyAsset`, the published `--classicy-art-*` /
  `--classicy-cursor-*`) follows a theme switch. A variant the package never
  registered draws the base tree, with one `classicyLog` warning per package
  and variant per page (checked after the current task, so trees registered
  in the same module evaluation never warn). A variant is registered by its
  first accepted leaf: a variant registration whose every leaf is dropped
  (or that holds none) registers nothing, so a theme naming it is still
  warned. Wallpapers vary by name only
  (`registerClassicyWallpapers` registers the base tree); a theme picks its
  wallpaper with `desktop.backgroundImage` anyway.
- **Small icon images**: an `icons` leaf may be `{ src, small? }` as well as a
  string (base and variant trees alike). `resolveClassicyAsset` and
  `useClassicyAsset` still return the `src` string, so every `icon={…}` prop
  and persisted URL is unchanged; `resolveClassicyIcon(path)` returns both
  images. Small renders look the URL up: `resolveClassicyIconImage(src, px |
  true)` / `useClassicyIconImage` return the leaf's `small` when `px` is at
  most `CLASSICY_SMALL_ICON_SIZE` (16; `true` for a CSS-sized small surface),
  else `src`. `ClassicyIcon` (`size`), menu item icons, `ClassicyControlLabel`
  (`iconSize="sm"`), the file browser's list view, Control Strip modules
  (`ClassicyBevelButton` `iconSmall`, which picks the image only: it is for
  a surface whose stylesheet draws the button's icon at 16 px, as the
  Control Strip's does, and never sizes the icon) and the 16 px icons in PDF Viewer, About
  This Computer and Finder Preferences do this; a leaf with no `small`
  scales as before. A string registered over a leaf replaces it (no `small`).
  The keys decide the form: an object whose keys are `src` and optionally
  `small`, and nothing else, is a leaf, so a namespace whose only icons are
  named `src` (and `small`) registers as one; name such icons otherwise.
  List box and pop-up menu option icons, the window title bar's proxy icon and
  menu bar extension icons draw small too; `ClassicyIcon` and desktop icons
  draw small when `size` (or, without it, the theme's `desktop.iconSize`) is
  16 or less. A small image belongs to its `src` image: a leaf with no `small`
  that shares a `src` with a leaf that has one draws that `small`. If leaves
  sharing a `src` declare different `small` images, the most specific tree
  wins (variant, then the active package, then the default package), within a
  tree the first key, with one `classicyLog` warning per such `src`.
  `ClassicyInputDialog` draws its icon at the regular 32 px, so it draws the
  regular image. Platinum registers one small image of its own, the list
  view's 16 px folder (`system.folders.directory`, `art/folder-small.webp`,
  cut pixel for pixel from HIGOS8 Fig. 2-24), over the core's 32 px folder.
- **Selected icon images** (3.5, story 0197-s0z):
  `registerClassicySelectedIconImages(packageId, { [image]: selectedImage },
  { variant? })` gives, for an icon image's URL (full-size or small, as drawn),
  the image a selected icon draws instead, for the package's base look or,
  with `variant`, that variant's. `resolveClassicyIconImage(src, px, true)` /
  `useClassicyIconImage(src, px, true)` return it while that look is active
  (after the follow and small steps below), else the image unchanged. A
  selected `ClassicyIcon` or desktop icon draws it once it has loaded (each
  icon preloads it when it mounts; until then it keeps its plain image, so
  the package's own selected look never drops before the image arrives) and
  adds the `SelectedImage` part class to its mask pair (`classicyIconSelectedImage`,
  `classicyDesktopIconSelectedImage`), so the package's stylesheet can leave
  out its own selected look there; the mask keeps the plain image's shape.
  The small-icon `<img>` surfaces take it only when they can draw an icon
  selected (`ClassicyIconImage`'s `selectable` and `selected`; without
  `selectable` nothing is preloaded): the Finder list view does, for a
  selected row's icon (the table's cell context carries `selected`; the
  base sheet's darkening filter stands down over a selected image, marked
  `classicyIconSelectedImage`; System 7 replaces that filter with one keyed
  on `iconSelection.invert`, which inverts the icon in its 1-bit theme, as
  a selected desktop icon, and darkens it as the base sheet does in
  color). Menus, title bars, tabs and list boxes do
  not: 7.5 drew a selected Standard File row inverted with its icon as it
  is. A failed preload is not retried on the page.
  System 7 registers every color icon's pre-rendered selected rendering for
  System 7 Color (7.5 darkened through the 8-bit color table, which no CSS
  filter matches; `docs/system7-asset-inventory.md`, "Selected color icons").
- **A core icon URL stands for its key** (story 0193-801). Before picking
  the small image, `resolveClassicyIconImage` / `useClassicyIconImage` map a
  URL the default package registers for an icon key (the core's icons,
  `ClassicyIcons.*`, and anything a host registers there) to the image the
  active theme draws for that key: its variant tree, then the active
  package's base tree, then the default package's. So every icon surface
  draws an icon held as the core's URL (a captured `ClassicyIcons.*` value, a
  stored file-system `_icon`, a persisted desktop icon record, an `icon` prop)
  as the active package's, and follows a package or theme switch, while the
  value itself never changes. Under the default package with no variant every
  URL draws as is. Another package's URL and any URL no default-package key
  holds draw unchanged; a URL several keys share stands for the first in tree
  order, with one `classicyLog` warning per URL (naming the keys) when the
  active theme draws those keys differently.
  - **Store core URLs.** Code that stores an icon stores the core's
    (`resolveClassicyAsset("icons", path, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`,
    `iconImageByType(type, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`, the
    generic page, since the default package registers no
    `system.files.byType` key), never the active package's, so the stored bytes are the same under every package
    and nothing keeps another package's art after a switch. The file system
    does this for new folders, the derived folders, the Desktop Folder's
    desktop icons, and the Open and Save dialogs' volumes (their entries'
    fallback icons, the volumes' own icons and a saved file's icon).
  - **Opting out.** A host that wants an image drawn as is under every
    package passes its own URL (its own file, or an icon registered under
    its own key), not the core's: only a URL a default-package key holds
    follows the package.
  - **The surfaces.** `ClassicyIcon`, desktop icons, menu items, list box
    and pop-up menu options, the file browser's list view, the
    window title bar's proxy icon, menu bar extensions, `ClassicyControlLabel`,
    `ClassicyBevelButton`, PDF Viewer, About This Computer and Finder
    Preferences, and, since this story, `ClassicyTree`'s `leftIcon` and
    `rightIcon` (the Open and Save lists), `ClassicyTabs`' tab icons,
    `ClassicyComboBox`'s option icons, `ClassicyInputDialog`'s icon, `ClassicyAboutWindow`'s app icon,
    `ClassicyAssistant`'s label and accessory icons and the startup screen's
    extension parade, which drew a plain `<img>` before. Small surfaces
    (tree rows, standard and small tabs, combo box options, the assistant's
    label icon and `sm` accessory) draw the small image; the others draw the
    regular image. Pictures that are not icons (a picture well, a HyperCard
    image, Picture Viewer, the startup logo) stay plain `<img>`s, and the
    alerts, QuickTime controls and About This Computer's logo read their art
    from the registry at render.
- `useClassicyAsset(kind, path)` and `useClassicyAssetTree(kind)` subscribe via
  `useSyncExternalStore` (`subscribeClassicyAssets(listener)` is the raw
  subscription). The tree is a copy, stable until the next registration;
  never mutate it.
- **Never capture an asset in a module-scope constant**
  (`const arrow = ClassicyIcons.system.alias`). The value is frozen at import:
  it misses a host's later re-registration of that key under the default
  package, and an asset that is not an icon (system art, cursors, wallpapers)
  misses package switches too. A captured core icon URL does follow a package
  or theme switch on the icon surfaces (above), but not where it is used as
  anything else (a CSS `url()`, a plain `<img>`). `ClassicyIcons` is only the
  Platinum icon tree that gets registered; components read through the
  registry. Registration-time values such as a Control Strip module's
  `fileIcon` may name a core icon URL.

### Migrating icon overrides (breaking change)

Two things changed for code that registered or read icons:

- **`ClassicyIcons` is a snapshot.** The constant is only the Platinum icon
  tree as shipped. It does not reflect later `registerClassicyIcons` calls
  (`ClassicyIcons['myApp']['icon']` is `undefined` at runtime). Read icons
  through `useClassicyAsset('icons', path)` or
  `resolveClassicyAsset('icons', path)`, not the constant; keep the typed value
  `registerClassicyIcons` returns if you want autocomplete. The 2.x idiom
  `registerClassicyIcons({ applications: { ...ClassicyIcons.applications, mine } })`
  followed by a read of `ClassicyIcons.applications.mine` therefore yields
  `undefined` at runtime (no type error when the read goes through a cast).
  Drop the spread (registrations merge) and read your own key from the
  returned value. `resolveClassicyAsset` returns leaves only and
  `useClassicyAssetTree` is a hook, so a host that indexes a namespace by data
  keeps the object it registered.
- **System art and cursors moved out of the icon tree.** Platinum registers
  these as system art and cursors when `platinumAssets.ts` loads, and every
  consumer now reads the system-art key or cursor role, so registering the
  icon path no longer changes what is drawn:

| Icon path | Now drawn from | Register with |
|---|---|---|
| `system.alias` | system art `aliasBadge` | `registerClassicySystemArt(pkg, { aliasBadge })` |
| `system.apple` | system art `appleMenu` | `registerClassicySystemArt(pkg, { appleMenu })` |
| `system.desktop.trashEmpty` | system art `trashEmpty` | `registerClassicySystemArt(pkg, { trashEmpty })` |
| `system.desktop.trashFull` | system art `trashFull` | `registerClassicySystemArt(pkg, { trashFull })` |
| `ui.helpButton` | system art `helpButton` | `registerClassicySystemArt(pkg, { helpButton })` |
| `classicy.logo` | system art `aboutLogo` | `registerClassicySystemArt(pkg, { aboutLogo })` |
| `system.macosSvg` | system art `startupLogo` | `registerClassicySystemArt(pkg, { startupLogo })` |
| `ui.cursors.watch`, `hand`, `resizeLr`, `resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR` | the cursor role of the same name | `registerClassicyCursors(pkg, { watch, hand, … })` |

`pkg` is `"platinum"` to replace Platinum's art, or your own package's id for
art only that package uses (reads fall back to `"platinum"`). Three of
these icon paths stay registered, because the core draws their files too:
`classicy.logo`, `system.macosSvg` and `ui.cursors.hand` (the PDF viewer's
pan-tool button draws it). The others are gone (below). The screen saver's
built-in logos read `classicy.logo` and `system.macosSvg` too, when they draw;
replace those with `registerClassicyScreenSaverLogo` (from
`@classicy/appearance-platinum`).

- **Seven icon paths are gone.** They are no longer in `ClassicyIcons` or the
  Platinum icon tree, so `ClassicyIcons.system.bomb` is a type error and
  `undefined`, and `resolveClassicyAsset('icons', 'system.bomb')` returns
  `undefined`. Nothing in Classicy drew any of them. To keep one, register
  your own image under the path (`registerClassicyIcons({ system: { bomb } })`;
  the 2.1.7 images are in that release's source, under `assets/img/`):

| Removed icon path | Replacement |
|---|---|
| `system.bomb` | None |
| `system.files._229`, `system.files._232Messages` | None. Their image files never existed, so both were `""` in 2.1.x |
| `ui.halftoneSmall` | None. Classicy's halftone is system art `halftone`, a different image (an SVG dot cell Platinum uses as a mask) |
| `ui.menuDropdownArrows` | System art `popupArrows`: the same double arrow, filled with `currentColor` instead of `#221f20` |
| `ui.stripe` | None. It is a diagonal hatch; the title-bar stripes are system art `windowStripes`, a different, horizontal pattern |
| `ui.tab` | Nearest: system art `tabOutline`, the same tab shape drawn as an open outline in `currentColor` rather than filled |

- **Thirteen more icon paths are gone (3.0).** Platinum was the only reader of
  their files, which moved out of the core's `assets/` into the Platinum
  package (`packages/appearance/platinum/src/assets/`, plan 0015 §3.3), so the
  core's icon tree no longer has them. Read the replacement, which Platinum
  registers with the same file:

| Removed icon path | Read instead |
|---|---|
| `system.apple` | system art `appleMenu` |
| `system.alias` | system art `aliasBadge` |
| `system.desktop.trashEmpty`, `system.desktop.trashFull` | system art `trashEmpty`, `trashFull` |
| `ui.helpButton` | system art `helpButton` |
| `ui.cursors.watch`, `resizeLr`, `resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR` | the cursor role of the same name |
| `controlPanels.appearanceManager.platinum` | the Platinum package's `icon` (`getClassicyAppearancePackage("platinum")?.icon`), the same image |
| `ui.cursors.add`, `eyedropper`, `handCounting`, `highlight`, `menu`, `plus`, `precision`, `rom`, `shortcut`, `spin` | None. The files were unread and are deleted; register your own at the path (`registerClassicyIcons`) to keep one |

Read system art with `useClassicyAsset('systemArt', key)`,
`resolveClassicyAsset('systemArt', key)`, or `var(--classicy-art-<key>)` in
CSS inside a desktop ("System art", below); a cursor with
`resolveClassicyAsset('cursors', role)` or `useClassicyCursor`.

### Migrating to the shared vocabulary (breaking change)

The vocabulary and cascade work (§4.0.1) renamed Classicy's state classes and
layered its stylesheet. Host CSS, end-to-end tests and code that read
Classicy's class names need these changes.

**Renamed and removed classes.** A component's state is now a bare class beside
its root, so every class that folded a state into its name is gone, and a few
strays were renamed. The table lists every class name Classicy's source
emitted before the change and no longer emits, generated from a diff of the
two source trees:

| Component | Old class | Now |
|---|---|---|
| ClassicyWindow | `classicyWindowActive` | `.classicyWindow.active` |
|  | `classicyWindowInactive` | `.classicyWindow.inactive` |
|  | `classicyWindowCollapsed` | `.classicyWindow.collapsed` |
|  | `classicyWindowDragging` | `.classicyWindow.dragging` |
|  | `classicyWindowZoomed` | `.classicyWindow.expanded` (since 3.8; it had no rule, and before 3.8 a zoomed window carried no class) |
|  | `hidden` | `.classicyWindowContents.collapsed` / `.classicyWindowContentsModal.collapsed` (the window's contents while collapsed); the global `.hidden` utility is gone |
|  | `block` | none (the contents of an expanded window carry no extra class) |
| ClassicyButton | `classicyButtonDefault` | `.classicyButton.default` |
|  | `classicyButtonDepressed` | `.classicyButton.pressed` |
| ClassicyCheckbox | `classicyCheckboxDefault` | `.classicyCheckbox.default` |
|  | `classicyCheckboxMixed` | `.classicyCheckbox.mixed` |
| ClassicyRadioInput | `classicyRadioInputDefault` | `.classicyRadioInput.default` |
|  | `classicyRadioInputMixed` | `.classicyRadioInput.mixed` |
|  | `classicyRadioInputWrapperChecked` | `.classicyRadioInputWrapper.checked` |
|  | `classicyRadioInputWrapperDisabled` | `.classicyRadioInputWrapper.disabled` |
| ClassicyMenu, ClassicyBevelButton menus | `classicyMenuItemDisabled` | `.classicyMenuItem.disabled` |
|  | `classicyMenuItemOpen` | `.classicyMenuItem.open` |
| Menu bar | `classicyDesktopMenuAppleMenu` | `classicyDesktopMenuApple` (or `[data-classicy-part="apple"]`) |
| ClassicyPopUpMenu | `classicyPopUpMenuOpen` | `.classicyPopUpMenu.open` |
|  | `select--disabled` | `.classicyPopUpMenu.disabled` |
|  | `classicyPopUpMenuButtonDisabled` | `.classicyPopUpMenuButton.disabled` |
| ClassicyListBox | `classicyListBoxDisabled` | `.classicyListBox.disabled` |
|  | `classicyListBoxOptionSelected` | `.classicyListBoxOption.selected` |
|  | `classicyListBoxOptionDisabled` | `.classicyListBoxOption.disabled` |
| ClassicyTabs | `classicyTabButtonActive` | `.classicyTabButton.selected` (tabs are `selected`, not `active`) |
| ClassicyTree | `classicyTreeNodeSelected` | `.classicyTreeNodeLabelHolder.selected` |
|  | `classicyTreeNodeDisabled` | `.classicyTreeNodeLabelHolder.disabled` |
| ClassicyTable, Finder list view | `classicyTableRowSelected` | `.classicyTableRow.selected` |
|  | `classicyTableColumnHeaderSelected` | `.classicyTableColumnHeader.selected` (the sorted column) |
|  | `classicyFileBrowserViewTableRowSelected` | `.classicyFileBrowserViewTableRow.selected` |
| ClassicyIcon, ClassicyDesktopIcon | `classicyIconActive` | `.classicyIcon.selected` |
|  | `classicyIconDragging` | `.classicyIcon.dragging` |
|  | `classicyDesktopIconActive` | `.classicyDesktopIcon.selected` |
|  | `classicyDesktopIconOpen` | `.classicyDesktopIcon.open` |
|  | `classicyDesktopIconActiveAndOpen` | `.classicyDesktopIcon.selected.open` |
|  | `classicyDesktopIconDragging` | `.classicyDesktopIcon.dragging` |
| ClassicyControlStrip | `classicyControlStripCollapsed` | `.classicyControlStrip.collapsed` |
|  | `classicyControlStripMoving` | `.classicyControlStrip.dragging` |
| ClassicyPlacard, ClassicyImageWell | `classicyPlacardDisabled` | `.classicyPlacard.disabled` |
|  | `classicyImageWellDisabled` | `.classicyImageWell.disabled` |
|  | `classicyImageWellSelected` | `.classicyImageWell.selected` |
| Disabled-only controls | `classicyComboBoxDisabled` | `.classicyComboBox.disabled` |
|  | `classicyControlLabelDisabled` | `.classicyControlLabel.disabled` |
|  | `classicyLinkDisabled` | `.classicyLink.disabled` |
|  | `classicyOutputDisabled` | `.classicyOutput.disabled` |
|  | `classicyPopUpSliderDisabled` | `.classicyPopUpSlider.disabled` |
|  | `classicySliderDisabled` | `.classicySlider.disabled` |
|  | `classicySliderTicksDisabled` | `.classicySliderTicks.disabled` |
| ClassicyDisclosure, ClassicyFileInput | `classicyDisclosureInnerOpen` | `.classicyDisclosureInner.open` |
|  | `classicyFileInputError` | `.classicyFileInputMessage.error` |
| Color pickers | `classicyColorPickerSwatchDisabled` | `.classicyColorPickerSwatch.disabled` |
|  | `classicyColorPickerCrayonSelected` | `.classicyColorPickerCrayon.selected` |
|  | `classicyColorPickerModeListItemSelected` | `.classicyColorPickerModeListItem.selected` |
|  | `classicyColorPickerSlider--red` | `classicyColorPickerSliderRed` |
|  | `classicyColorPickerSlider--green` | `classicyColorPickerSliderGreen` |
|  | `classicyColorPickerSlider--blue` | `classicyColorPickerSliderBlue` |
|  | `classicyColorPickerSlider--cyan` | `classicyColorPickerSliderCyan` |
|  | `classicyColorPickerSlider--magenta` | `classicyColorPickerSliderMagenta` |
|  | `classicyColorPickerSlider--yellow` | `classicyColorPickerSliderYellow` |
|  | `classicyColorPickerSlider--black` | `classicyColorPickerSliderBlack` |
| Drive Setup | `driveSetupList` | `classicyDriveSetupList` |
|  | `driveSetupList__tableContainer` | `classicyDriveSetupListTable` |
|  | `driveSetupList__table` | `classicyDriveSetupListGrid` |
|  | `driveSetupList__head` | `classicyDriveSetupListHead` |
|  | `driveSetupList__row` | `classicyDriveSetupListRow` |
|  | `driveSetupList__row--selected` | `.classicyDriveSetupListRow.selected` |

Four selectors also left the stylesheets without ever being emitted
(`classicyIconOpen`, `classicyIconActiveAndOpen`,
`classicyRadioInputLabelDisabled` and the bare `classicyColorPickerSlider`).
A host rule on them never matched anything, so there is nothing to migrate.

**Other breaking changes:**

- **Radio groups default to rows.** `ClassicyRadioInput`'s `align` now
  defaults to `"rows"`, which is how every group already rendered (the old
  documented `"columns"` default never applied, because its rule lost the
  cascade). Two visible effects: an explicit `align="columns"` now really
  stacks, and default groups no longer carry the
  `classicyRadioInputGroupColumns` class, so a host selector on that class
  stops matching them.
- **No `data-state`.** `ClassicyBevelButton`, `ClassicyPlacard` and
  `ClassicyImageWell` no longer set a `data-state` attribute, and the exported
  type `ClassicyBevelButtonState` is deleted. Select the state classes instead:
  BevelButton `on` → `.checked`, `pressed-off`/`pressed-on` → `.pressed`,
  `mixed` → `.mixed`, `disabled-off`/`disabled-on` → `.disabled` (plus
  `.checked` for `disabled-on`), and `.open` while its menu or panel shows;
  Placard `pressed`/`disabled` → `.pressed`/`.disabled`; ImageWell
  `selected`/`disabled` → `.selected`/`.disabled`.
- **`@classicy/classicy/scss/*` is the vocabulary.** It now resolves to
  `src/Appearance/vocabulary/` (`@use "@classicy/classicy/scss/vocabulary"`). The old
  theme partials (`appearance`, the mixins) are now Platinum's, at
  `@classicy/appearance-platinum/scss/*`, under new names: see "Migrating to
  Appearance Packages" below.
- **`.hidden` and `classicyWindowZoomed` are gone.** Classicy no longer ships
  a global `.hidden { visibility: hidden }` utility; a host that relied on it
  must define its own. A collapsed window's contents are
  `.classicyWindowContents.collapsed`.
- **A consumer `zIndex` is dropped** on `ClassicyWindow`, `ClassicyIcon` and
  `ClassicyDesktopIcon`: their state classes own stacking (§4.0.1).
- **Classicy's CSS is layered** (§1, "Cascade layers"). Unlayered host CSS and
  every host layer now beat every Classicy rule whatever the specificity, so a
  host `button { … }` or Tailwind v4's Preflight overrides Classicy's
  controls. Keep broad resets beneath Classicy in the reserved sublayer
  `classicy.base.host`, and for Tailwind v4 replace `@import "tailwindcss";`
  with the granular form shown in §1.
- **State classes are bare generic names** (`active`, `open`, `error`,
  `selected`, `disabled`, `checked`, …). A host's own global `.active { … }`
  or `.error { … }` now matches Classicy elements too and, being unlayered,
  wins. Scope such rules to your own markup (`.my-nav .active`).
- **The screen-saver cursor rule no longer uses `!important`.** It is a
  layered rule with id-level specificity, so an unlayered host
  `* { cursor: … }` now shows a pointer over a running screen saver. Scope
  host cursor rules, or put them in the reserved `classicy.base.host`
  sublayer (§1); any other host layer still outranks Classicy.

### Migrating to the scoped packages (breaking change)

The framework was published as `classicy` through 2.x. It is
`@classicy/classicy` now, and the Platinum look is a second package,
`@classicy/appearance-platinum`. The unscoped name stops at 2.x; do not mix
the two in one dependency tree.

1. Swap the dependency: `pnpm remove classicy`, then
   `pnpm add @classicy/classicy @classicy/appearance-platinum` (same version).
2. Rewrite every specifier, including the ones inside strings: imports and
   re-exports, deep paths (`classicy/dist/classicy.css`, `classicy/scss/*`,
   `classicy/fonts`), `vi.mock("classicy", …)`,
   `importOriginal<typeof import("classicy")>()` and `optimizeDeps` lists. Run
   this from the repository root, then read the diff (a quoted word `classicy` that is
   not a specifier, such as a storage key, must stay). The command is for GNU
   sed; on macOS use `gsed`, or `perl -pi -e` with the same pattern:

   ```sh
   git grep -lE "['\"]classicy(['\"/])" -- . ':!pnpm-lock.yaml' \
     | xargs sed -i -E "s#(['\"])classicy(['\"/])#\1@classicy/classicy\2#g"
   ```

   The pass also turns `@use "classicy/scss/appearance"` (and `scrollbars`,
   `assets`) into a path that does not exist, because those partials moved to
   Platinum's package. Fix those lines by hand from the table in "Migrating to
   Appearance Packages" below.

3. Import `@classicy/appearance-platinum` once at the entry (§1).
4. Auto-bump tooling (Renovate, scripts, pnpm `minimumReleaseAgeExclude`) lists
   both names and moves them together.

The scoped names exist from 3.0.0 on; a lower range does not resolve.

### Migrating to Appearance Packages (breaking change)

Classicy's look is now the Platinum **Appearance Package** (§8, "Appearance
Packages"): structure stays in `classicy.css` (`classicy.base`), and every
bevel, border, gradient and piece of art moved into Platinum's own stylesheet
(`classicy.package`, scoped under
`.classicyDesktop[data-classicy-appearance="platinum"]`). Rendering inside
`ClassicyDesktop` looks exactly as before. What changes for hosts:

- **The theme partials moved and were renamed.** Through 2.1.x, Platinum's
  SCSS was `classicy/scss/appearance`, `classicy/scss/scrollbars` and
  `classicy/scss/assets` (with the theme list at `classicy/scss/themes.json`
  and the fonts at `classicy/scss/fonts`); `@classicy/classicy/scss/*` is now the
  vocabulary. Platinum's SCSS is at `@classicy/appearance-platinum/scss/*`
  (`mixins`, `scrollbars`, `assets`), and the mixins are renamed to
  kebab-case with a `platinum-` prefix. The helpers that are not Platinum's
  moved to the vocabulary, `@classicy/classicy/scss/layout`. (Pre-release builds
  exposed the same partials as `classicy/scss-platinum/*`; that bridge is
  gone too, and the table applies to it unchanged.)

  ```scss
  // before (2.1.x)
  @use 'classicy/scss/appearance';
  .bar { @include appearance.platinumWindowControlBoxBorder; }
  // after
  @use '@classicy/appearance-platinum/scss/mixins';
  .bar { @include mixins.platinum-window-control-box-border; }
  ```

  | Before (`classicy/scss/appearance`, `scrollbars`, `assets`) | Now |
  |---|---|
  | `appearance.platinumMenuFrame`, `platinumMenuDivider` | `mixins.platinum-menu-frame`, `platinum-menu-divider` |
  | `appearance.platinumBoxShadow`, `platinumWindowBoxShadow` | `mixins.platinum-box-shadow`, `platinum-window-box-shadow` |
  | `appearance.platinumWindowBorder` | `mixins.platinum-window-border` |
  | `appearance.platinumWindowHeaderBorder`, `platinumWindowHeaderBorderDepressed` | `mixins.platinum-window-header-border`, `platinum-window-header-border-depressed` |
  | `appearance.platinumWindowInnerBoxShadow`, `platinumWindowInnerBoxShadowOuter`, `platinumWindowInnerBorder` | `mixins.platinum-window-inner-box-shadow`, `platinum-window-inner-box-shadow-outer`, `platinum-window-inner-border` |
  | `appearance.platinumWindowControlBox`, `platinumWindowControlBoxBorder`, `platinumWindowControlBoxDepressable` | `mixins.platinum-window-control-box`, `platinum-window-control-box-border`, `platinum-window-control-box-depressable` |
  | `appearance.platinumWindowUndepressable`, `platinumWindowDepressable`, `platinumWindowDepressed` | `mixins.platinum-window-undepressable`, `platinum-window-depressable`, `platinum-window-depressed` |
  | `appearance.platinumDepressableDefault`, `platinumDepressableBoxShadowActive` | `mixins.platinum-depressable-default`, `platinum-depressable-box-shadow-active` |
  | `appearance.theme-halftone($color, $size)` | `mixins.platinum-halftone($token, $size)`: `$token` is a color custom-property name (`"--color-black"`), not a color, and the dots are painted on the element's `::before` (the element gets `position: relative`) |
  | `appearance.encode-color($string)` | Nothing: removed, since `platinum-halftone` no longer bakes a color into its data URI |
  | `appearance.px-rect(…)` | `layout.classicy-px-rect(…)` (`@use '@classicy/classicy/scss/layout'`) |
  | `appearance.no-select` | `layout.classicy-no-select` |
  | `scrollbars.scrollbars`, `scrollbars-split-arrows`, `scrollbars-themed` | `scrollbars.platinum-scrollbars`, `platinum-scrollbars-split-arrows`, `platinum-scrollbars-themed` |
  | `scrollbars.scrollbars-inactive` | Nothing: removed. Classicy included it on the inactive window's root, which never scrolls (its contents do), so it never drew; if you used it on a scroller of your own, copy its rules from the 2.1.7 source, `src/SystemFolder/ControlPanels/AppearanceManager/styles/scrollbars.scss` (no Classicy release after 2.1.7 ships them) |
  | `scrollbars.sb-glyph-up`/`-down`/`-left`/`-right`, `sb-btn-box`, `sb-btn-pressed` | `scrollbars.platinum-scrollbar-glyph-up`/`-down`/`-left`/`-right`, `platinum-scrollbar-button-box`, `platinum-scrollbar-button-pressed` |
  | `assets.$…` (the art variables) | Gone: read the registered art as `var(--classicy-art-<key>)` ("System art", below). `@classicy/appearance-platinum/scss/assets` exports only `platinum-root-properties` |
  | `classicy/scss/themes.json` (the theme list) | `getAllThemes()` (the `presets` of `packages/appearance/platinum/src/platinum.json`) |
  | `classicy/scss/fonts` (the `@font-face` rules) | Nothing: the Platinum package registers its fonts at runtime. Strict-CSP hosts link `@classicy/appearance-platinum/classicy-platinum.fonts.css` (§1) |
- **Hand-built Classicy markup needs the vocabulary.** Markup a host builds to
  look like Classicy's (a CMS chrome, a custom menu bar or title bar) needs the
  bare state classes (§4.0.1) and the part attributes that flex `order` keys on:
  `data-classicy-part` on menu-bar clusters (`apple`, `app`, `help`,
  `switcher`, `extensions`, `clock`) and `data-classicy-control` on title-bar
  boxes (`close`, `zoom`, `collapse`). Without them the parts sort by their
  default order and, for one, the zoom box lands left of the title.
- **Compiling Platinum's SCSS needs a package importer.** Its partials `@use`
  the vocabulary as `pkg:@classicy/classicy/scss/*`, so pass Sass's
  `NodePackageImporter` (Vite: `css.preprocessorOptions.scss.importers`). Import
  it from the Sass package the build compiles with: `sass-embedded` for a host
  on `sass-embedded`, `sass` for one on `sass`.
- **Components outside a desktop lose their look.** The package's rules only
  match inside an element carrying `class="classicyDesktop"` and
  `data-classicy-appearance="platinum"`; wrap standalone components in one,
  with the theme and asset variables spread on it (§1, "Cascade layers"). A
  portal that falls back to `document.body` (no `#classicyDesktop` mounted) is
  unstyled the same way.
- **Strict-CSP hosts link three files.** `dist/classicy.css` no longer
  carries the look, and `dist/fonts.css` is gone: link
  `@classicy/appearance-platinum/classicy-platinum.css` right after
  `classicy.css`, then `@classicy/appearance-platinum/classicy-platinum.fonts.css`
  for the fonts (§1). Both are the Platinum package's, in its own `dist/`.
- **Platinum's art is registered system art.** The window, menu, pop-up,
  slider and tab art is read as `var(--classicy-art-<key>)`, which only
  `ClassicyDesktop` (and Storybook's frame) define. A standalone component
  needs `useClassicyAssetVars()` spread on its wrapper too, or its art is
  missing: for a slider the thumb's whole `background` shorthand, body
  gradient included, is invalid at computed-value time. The published
  `platinum-window-control-box` and `platinum-window-control-box-depressable`
  mixins draw their dither from `--classicy-art-window-dither`, so a host
  using them outside a desktop must define it (or accept no dither). They
  and `platinum-menu-divider` draw only the look: the box's size and its
  `::before`/`::after` geometry, and the divider's full-width stretch, are
  base structure ("What the base sheets already carry", §8), so a host
  including them on an element of its own sets those itself.
- **The window frame draws the window's title bar.** `ClassicyWindowFrame`
  renders `ClassicyWindowTitleBar` (§4.1); its `classicyWindowFrameTitleBar`
  and `classicyWindowFrameTitleText` classes are gone. Target
  `.classicyWindowFrame .classicyWindowTitleBar` and
  `.classicyWindowFrame .classicyWindowTitleText` instead.
- **The Control Strip and pop-up slider row constants are no longer
  exported** (`controlStripTab`, `controlStripCollapseGlyph`,
  `controlStripScroll{Left,Right}{,Disabled}`, `controlStripModuleArrow`,
  `popUpSliderTrack`, `popUpSliderThumb`). They are Appearance Package data:
  read them with `useClassicyPixelArtRows(key)` (key `controlStripCollapse`
  for the old `controlStripCollapseGlyph`), draw them with
  `<ClassicyPixelArt art={key} />`, and replace them with
  `registerClassicySystemArt(packageId, { [key]: encodeClassicyPixelArtRows(rows) })`.
- **Text glyphs moved to package CSS.** The menu check and mixed dash, the
  pop-up and combo-box check, the bevel button arrows (▸ ▾), the placard
  arrow (▾), the file input's remove cross (✕) and the HyperCard tools
  palette's armed ✓ are no longer text: each component renders an empty
  `aria-hidden` span and the package draws the glyph as `::before`/`::after`
  content (§8, "Glyphs and colors a package supplies"). A host test or script
  that reads those spans' `textContent`, or queries `getByText("✓")`, now
  gets `""` or no match; assert the state instead (`aria-checked`,
  `aria-pressed`, the `checked`/`mixed`/`selected` state classes).
- **Checkable menu items and palette entries changed role.** A
  `ClassicyMenuItem` with `checked` set (`true`, `false` or `"mixed"`) renders
  as `role="menuitemcheckbox"` with that `aria-checked` (§4,
  `ClassicyMenuItem`), so `getByRole("menuitem", { name })` misses it; query
  `menuitemcheckbox` (and, since 3.8, `menuitemradio` for an option item,
  one with `mark: "bullet"`, such as Finder's View as Icons / View as
  List). A HyperCard tools-palette entry is `role="button"` with
  `aria-pressed` (a toggle: pressing the armed entry again disarms it).
- **Caption colors are custom properties.** A `captionStyle`'s colors reach
  the cue as `--classicy-caption-fg`/`-bg` and their `-alpha` properties,
  composed by `.quickTimePlayerCaptions.quickTimePlayerCaptionsCustomStyle` in
  `classicy.base`, not as inline `color`/`background-color`. A host reading
  the cue's `style.color` gets `""`, and the precedence changed: host CSS in
  `classicy.user`, or unlayered, now beats the viewer's caption colors. To
  theme captions and still honor a `captionStyle`, select
  `.quickTimePlayerCaptions:not(.quickTimePlayerCaptionsCustomStyle)` (§4.9).
- **`ClassicyKbd` wraps each modifier glyph** in its own
  `<span class="classicyKbdModifier" data-classicy-part="modifier-<name>">`
  (inside its own cap in `keycaps`). The text is unchanged, but snapshots of
  its child structure change.
- **Host overrides keep working.** Unlayered host CSS, host layers and
  `classicy.user` outrank `classicy.package` just as they outrank
  `classicy.base`, and resets in the reserved `classicy.base.host` sublayer
  still yield to both.
- **Appearance Manager and Screen Saver behavior changes.** The Screen
  Saver's schema-derived options form is now `ClassicySchemaForm` (§4.4), so
  an undescribed field shows its humanized key ("Speed seconds") instead of
  the raw key, and a number entry is clamped to the field's `.min()`/`.max()`
  and rounded for `.int()`, with an implicit floor of 0 when there is no
  `.min()` ("Screen savers", the two behavior changes). Custom themes are now
  one slot per package: a non-Platinum theme persisted under the legacy
  `"custom"` id (an import made before its package registered) is moved aside
  to `custom-2` (or the next free number), keeping its name and data, the
  first time a Platinum built-in forks (§8, "Custom themes and color edits").
- **Fixed: Firefox and the tab strip's scroll bar.** In the shipped
  `dist/classicy.css` the tabs stylesheet came before the desktop's, so the
  desktop's Firefox scroll-bar fallback beat `.classicyTabScroller
  { scrollbar-width: none }` and Firefox users of the built library saw a
  scroll bar under tab strips. The package re-asserts the tab scroller's rule
  after the desktop's, so it is hidden everywhere.

### Upgrading: package knobs and the pixel-literal purge (Part H)

Platinum renders pixel-identical. What changes for hosts and package
authors:

- **Breaking: `POPUP_MENU_MAX_HEIGHT` is removed** from the public barrel
  (it was `300`). A pop-up menu's or combo box's height cap is the theme
  variable `--menu-pop-up-max-height` (Platinum `menu.popUpMaxHeight`, 300),
  which `ClassicyPopUpMenu` and `ClassicyComboBox` read once per opening.
  `classicyPopUpMenuPlacement(anchor, contentHeight, viewportHeight,
  selected?, maxHeightCap?)` takes the cap as a new last argument; omitted,
  it is Platinum's 300. Code that imported the constant reads the variable
  (`readClassicyThemeVar("--menu-pop-up-max-height", undefined, el)`) or
  passes its own cap.
- **Breaking for packages: two more reserved name spaces.** A measurement
  whose variable is one of the 119 named derivations (35 before Part H), or
  starts with `--color-` (H-R16), is skipped by the walker with a warning and
  refused as a knob. Rename such a family or key (§8, "Reserved names").
- **Breaking for host CSS: more sizes are derivations.** Part H added 84
  named derivations (the tab, slider, QuickTime, Finder, startup-screen and
  window-chrome sizes among them; §8, "Named derivations"). They are values
  `getThemeVars` sets, so a host that overrides an input variable such as
  `--window-padding-size` no longer moves them: change the theme, or
  override the derived variable (the "Overriding sizes from a host" table).
- **Breaking for standalone components: no pixel fallbacks.** Classicy's
  stylesheets read their sizes as `var(--x)` with no `Npx` fallback, and the
  knob variables (`--dialog-alert-min-width`, `--pager-cell-height`, …) are
  new. A component rendered outside `ClassicyDesktop` needs the full
  `getThemeVars(theme)` spread on its wrapper (§1), or those declarations
  are invalid at computed-value time and compute as `unset`.
- **Breaking for SCSS hosts that `@use` Platinum's mixins**
  (`@classicy/appearance-platinum/scss/*`). No mixin name or parameter
  changed, but two now read knob variables only `getThemeVars` emits:
  `platinum-menu-frame` reads `--menu-frame-border-width`, `-bevel-width`,
  `-shadow-start`, `-shadow-gap` and `-shadow-width`, and
  `platinum-scrollbars` reads `--scrollbar-thumb-grip-width` and `-height`.
  They are look-only knobs, Platinum's own: inside a desktop Platinum's
  themes emit them, and a package that `@use`s the mixins declares them in
  its own `defaults.measurements` (the core floor holds only the structural
  knobs); a host that includes the mixins anywhere else spreads
  `getThemeVars(theme)` there too. The inset shadows of the `platinum-window-*` and
  `platinum-depressable-*` mixins and of the scroll-bar track now read the
  derivation `--control-frame-width` (border × 2) where they computed
  `--window-border-size * -2`, so a host that overrides only
  `--window-border-size` on a subtree no longer moves them: it overrides
  `--control-frame-width` as well.
- **New: package knob families** (§8, "Package knob families"). Platinum's
  `defaults.measurements` gains 21 families (95 keys), emitted as
  `--<family>-<key>`. A package can resize pixel-matched surfaces by
  overriding the values (84 of them are structural: base stylesheets read
  them). Theme files may carry them; an exported theme carries all of them.
- **Visual change: the Appearance Manager's Options tab** now shows six
  groups under Platinum (Control strip, Menu frame, Pager, Balloon help, Pop
  up slider, Scrollbar; 42 knobs) instead of "The Platinum package has no
  options." (H-R4).
- **Changed signature: `withDefaultThemeMetrics(theme, defaults?)`.** It
  takes the defaults to fill from, family → key → number
  (`ClassicyThemeMeasurementDefaults`), and returns
  `ClassicyThemeWithMetrics<T>`. Called with one argument it still fills only
  the core five. To complete a package's families as well, pass
  `classicyThemeMeasurementDefaults(theme.package)` (new; Platinum's floor
  merged with the package's own values). `withDefaultThemeMetricsList(themes,
  defaultsFor?)` takes a per-theme picker, and the new
  `withoutDefaultThemeMeasurements(theme, defaults)` is its inverse.
- **Persisted state is smaller.** A stored theme keeps only the package-family
  values a user changed (`sanitizeStateForPersistence`, H-R17); `getThemeVars`
  fills the rest from the theme's package when it reads it, so a later change
  to a package's knob defaults reaches existing users. The same strip is
  applied to the active theme before saved state, or a host's
  `defaultState`, is merged over the defaults, by
  `withoutDefaultActiveThemeMeasurements(state)`
  (`ClassicyAppManagerUtils.tsx`). It reaches the public barrel but is
  `@internal`, for `ClassicyAppManagerProvider` alone: hosts never call it,
  and it may change without notice.
- **New: `popupAnchorInset` may be a function.** `ClassicyBevelButton`'s
  `popupAnchorInset` also accepts `(button) => Partial<ClassicyBevelPopupRect>`,
  called each time the surface opens, so the inset can be read from theme
  variables (the Control Strip reads `--strip-menu-overlap` this way).
- **Fixed: a pop-up slider dragged away and back to its starting value**
  now reports the return (`onChange` fires): the drag compared each value
  against the value at press time, not the last one it reported.

Two names in the Part H work were dropped before release and never shipped:
the `crashScreen.artWidth` knob and the `controlStripPopup` family (now
`stripMenu.overlap`).

### System art

`ClassicySystemArtKey` is a union of 46 keys. Platinum registers 36 of them;
the rest resolve to `undefined` and their consumers fall back to the stylesheet
default (or draw nothing). Each registered entry is published on the desktop
root as `--classicy-art-<kebab-key>` (pixel art excepted: its
`data:text/x-classicy-pixel-art` sources are no CSS images).

| Registered by Platinum | Notes |
|---|---|
| `appleMenu`, `sadMac`, `startupLogo`, `trashEmpty`, `trashFull`, `aliasBadge`, `helpButton`, `aboutLogo` | read by the menu bar, crash screen, startup screen, Finder, desktop icons, `ClassicyHelpButton`, About This Computer |
| `windowStripes`, `windowStripesRed` | the title-bar pinstripes, gray and red, in their own colors: each stripe band's `background` image (`platinum-title-bar-stripes` in `_mixins.scss`) |
| `windowUtilityTexture` | the windoid's title-bar texture, tiled 4px × 3px on its center band |
| `windowGrip`, `windowDither` | the grow-box grip and the control boxes' luminosity dither (images) |
| `zoomGlyph`, `collapseGlyph` | the control-box glyphs, their boxes' `::after` images (the zoom glyph in its own `#231f20`; the collapse glyph's `currentColor` draws black) |
| `submenuArrow`, `popupArrows` (and their aliases `triangle`, `downArrow`) | the submenu triangle (`::after` image) and the pop-up double arrow (the indicator's image) |
| `sliderThumb`, `sliderThumbRect`, `sliderStrikes` | the slider thumb's image layers |
| `tabOutline` | the tab wrapper's image |
| `quickTimeThumbSlider`, `quickTimeVolumeSlider` | the QuickTime controller's seek and volume thumbs, their `::-webkit-slider-thumb` images |
| `halftone`, `halftoneLarge` | the open-icon dot pattern (the mask of `platinum-halftone`'s `::before`, no fallback) and the pre-boot dither |
| `controlStripTab`, `controlStripCollapse`, `controlStripScrollLeft`, `controlStripScrollLeftDisabled`, `controlStripScrollRight`, `controlStripScrollRightDisabled`, `controlStripModuleArrow`, `popUpSliderTrack`, `popUpSliderThumb` | `ClassicyPixelArt` rows (`<ClassicyPixelArt art={key} />`, `useClassicyPixelArtRows`) |

Unregistered by Platinum (11 keys): `newFolderGlyph` (pixel art the file
dialog's New Folder button draws after "New", in its part
`classicyFileDialogNewGlyph`, which the base sheet hides; System 7 shows it
and hides the noun part `classicyFileDialogNewNoun`), `openFolderIcon` (the
image the flat file dialog's pop-up draws for the folder shown, else the
folder icon; System 7 registers 7.5's), `fileDialogFolderIcon` (the image a
flat file dialog's list draws for a folder row with no icon of its own, else
the folder icon; System 7 registers Standard File's, the folder two rows
higher), `controlStripTabRight` (a strip docked
right draws this art unflipped, marking its tab `classicyControlStripTabRight`,
when the active package registers it, else the left tab mirrored; System 7
registers 7.5.5's), `aboutBackground` (no Platinum art),
`menuCheck`, `menuDash` (the menu check and dash are `::before` glyphs in
Platinum's menu partial), `ditherChecker` (the dither vocabulary's checker
tile, a mask, §8 "Dither vocabulary"; Platinum draws no dithers) and
`helpMenuTitle` (the menu bar draws it in place of the Help menu's title
text when the active package registers it, else the word "Help", which
stays the image's `alt`; Platinum titles its Help menu with the word) and
`startMenuBanner` (the Windows shell's Start menu banner bitmap: the taskbar
draws it while the active package registers its own, marking the banner
`classicyStartMenuBannerArt` and naming it with the layout's
`taskbar.startBanner` text, else that text; Windows 98 registers Explorer's
bitmap 157; Platinum and System 7 have no taskbar) and `bootScreen` (a
full-screen boot image: while the active package registers its own, read
with `useClassicyOwnAsset`, `ClassicyStartupScreen` draws it alone,
`div.classicyStartupScreen.classicyStartupScreenImage` with the `<img>`
contained in it, in place of the panel, progress bar and extensions parade,
keeping the boot sound, `duration` and the once-per-session gating; Windows
98 registers its animated LOGO.SYS as a GIF, and the Windows 95 theme's
`windows95` asset variant Windows 95's; Platinum and System 7 register none
and draw the panel).

The window, menu, pop-up, slider, tab and QuickTime art is drawn as **image layers**,
never masks, so it shows the colors the file holds (`currentColor` draws black
in an image), and a package recolors it by registering recolored files. A mask
over a theme color would recolor with the theme, but it anti-aliases edges
(and the stripes' row boundaries, drawn at fractional scales and positions)
differently from the one image: up to 21 levels off in Chromium and 25 in
Firefox for the stripes. Platinum must render as it did before it was a
package.

Images also load where masks may not. `mask-image` URLs are fetched in CORS
mode, and the CSS Masking spec requires that of every engine: a mask whose
file comes from another origin without CORS headers is dropped. Firefox
enforces it today; Chromium still draws such a mask, but that leniency is not
guaranteed. Both draw masks from `file:` pages, and a background image always
loads. So Platinum's art is safe when a host serves `dist/assets/` from a CDN
or packages the app for `file:`. Platinum's one mask art, the open icon's
halftone (below), is registered as an inline `data:` URI, so it needs no fetch
at all. System 7 does the same for its masks: the dither checker (below),
the art its title bars mask a token layer with, `windowStripes` (the
racing stripes) and `windowUtilityTexture` (the windoid's drag-bar dots),
and the 1-bit `appleMenu` and `helpMenuTitle` art, which masks an open
Apple or Help title's inversion layer, all registered as inline `data:`
URIs (their files still ship in `dist/assets/`, and its `verify:dist`
allows exactly these). Its color `appleMenu` and `helpMenuTitle` art stays
a file: the same mask is fetched there, but the layer it masks draws
nothing in color (`menuBar.titleArtInvert` is 0), so a mask dropped there
changes no pixel. The masks that remain are the icons'
`--classicy-icon-mask` (the icon's own image, any URL the host gives, and
the alias badge; `ClassicyFileBrowser`'s list rows,
`classicyFileBrowserViewTableRowContainer`, carry it too, the row's icon,
for a package that draws a selected icon through its shape, as Windows 98
does, while the row's `<img>` is unchanged): a host serving those from
another origin must send CORS headers, in every engine.

The four title-bar cap keys (`titleBarCapLeft`, `-Right`, `-LeftRed`,
`-RightRed`) and the split windoid keys (`windowUtilityShade`,
`windowUtilityHighlight`) are gone from the union: the caps were 0 px tall and
never painted, and the windoid texture is one image, `windowUtilityTexture`.

The icon dither (`platinum-halftone`, on every icon mask's `::before`) reads
`--classicy-art-halftone` as an alpha **mask**, tiled at 7% of the icon under
the icon mask, painted with a color token. There is no built-in fallback:
Platinum registers `halftone` (as an inline `data:` URI, so the mask never
needs a CORS fetch; `dist/assets/halftone.svg` still ships with the rest of
the art), asset lookups fall back to Platinum, and
`ClassicyDesktop` publishes the variable on its root, so a standalone
component's wrapper needs `useClassicyAssetVars()` (as for all of Platinum's
art) or its open icons lose the dither. Registering a `halftone` art changes
the dither of every icon. Only an image whose alpha carries the pattern works
there: a pixel-art source (`data:text/x-classicy-pixel-art`) is not an image,
so it cannot serve as that mask.

`triangle` and `downArrow` are true aliases of `submenuArrow` and
`popupArrows`: `registerClassicySystemArt` writes each alias with its key, so
registering either name registers both (a package that registers only
`submenuArrow` also covers `triangle`), and when one call gives the two names
different art, the key's art wins with a warning.

`registerClassicySystemArt` also checks each source's form against its key and
logs a `ClassicyAssetRegistry` warning, without refusing it, when it would draw
nothing: a plain image for one of the nine pixel-art keys (`controlStrip*`,
`popUpSlider*`, which need `encodeClassicyPixelArtRows` rows), or pixel art
for an image key. In development it also logs a key outside the union, such
as a removed `titleBarCap*` key registered by a JS host.

Platinum's own test (`platinumAssets.test.ts`) classifies every key in an
exhaustive `Record<ClassicySystemArtKey, boolean>`, so adding a key to the union
without deciding whether Platinum registers it is a type error (the registry's
own form table, `"image"` or `"pixelArt"` per key, is exhaustive the same way).

### Cursor roles

`ClassicyCursorRole`: `arrow`, `watch`, `hand`, `ibeam`, `crosshair`,
`resizeLr`, `resizeUd`, `resizeNwse`, `resizeNesw`, `resizeU`, `resizeD`,
`resizeL`, `resizeR`, `help`, `notAllowed`, `appStarting`. Platinum registers `arrow`, `watch`, `hand`, `resizeLr`,
`resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR`; `ibeam`, `crosshair`,
`resizeNwse` and `resizeNesw` have no Platinum file and stay unregistered, so
the browser's own cursor shows for them. `help` is the contextual Help
pointer What's This? shows over the active window (§4.8; WIG Ch.12 p.273,
Figure 12.2), read as `--classicy-cursor-help` with the browser's `help`
keyword behind it; Mac OS had no such mode, so neither Platinum nor System 7
registers it. `notAllowed` (Windows' Unavailable, the slashed circle) and
`appStarting` (Working in Background, the arrow with a small hourglass; WIG
Ch.4 Table 4.1) are read only by the Windows 98 package's stylesheet (a
refused drop's `data-classicy-drop="none"`, a loading PDF), as
`--classicy-cursor-not-allowed` and `--classicy-cursor-app-starting` with
the browser's `no-drop` and `progress` keywords behind them; Windows 98
registers USER.EXE's cursors 110 and 111, and no Mac package registers
either.

`useClassicyCursor()` returns a stable `setCursor(role?)` that reads the role
from the registry at call time and sets `document.body.style.cursor`; a role
with no registered cursor (or no argument) restores the default. For a cursor
over one element, use CSS instead: `cursor: var(--classicy-cursor-<role>,
url('data:,')) <x> <y>, <keyword>` (the window grow box, a window's sizing
border under `layout.window.frameEdges: "resize"`, §4.1, and the split-view
dividers do this; inside a desktop, `.classicyDesktop { cursor: default }`
hides a body cursor anyway).

### CSS variables

`ClassicyDesktop` defines one custom property per registered cursor and system
art entry on its root element, as a `url("…")` value (`useClassicyAssetVars`
returns the same map; the names are camelCase keys turned kebab-case):

- `--classicy-cursor-<role>`: `--classicy-cursor-arrow`, `-watch`, `-hand`,
  `-ibeam`, `-crosshair`, `-resize-lr`, `-resize-ud`, `-resize-nwse`,
  `-resize-nesw`, `-resize-u`, `-resize-d`, `-resize-l`, `-resize-r`.
- `--classicy-art-<key>`: one per system-art key, e.g.
  `--classicy-art-alias-badge`, `--classicy-art-window-grip`,
  `--classicy-art-slider-thumb`.

Only registered entries are defined, and they update when a registration
changes. Use them in your own SCSS inside the desktop, with a fallback because
an undefined variable voids the whole declaration:

```scss
.myDivider {
  cursor: var(--classicy-cursor-resize-lr, url('data:,'))
    var(--classicy-cursor-resize-lr-hotspot, 8 8), col-resize;
}
```

A cursor registered as `{ src, hotspot: [x, y] }` (whole numbers, 0–127) also
defines `--classicy-cursor-<role>-hotspot` (`"x y"`); the hotspot belongs to
the image, so a role reads it from whichever tree its image resolves from.
`useClassicyCursor` sets it too, and `resolveClassicyCursorHotspot(role)`
returns it. Without one, the stylesheet's fallback applies (`8 8` above).
Because the hotspot is stored with the image, never hotspot an image another
package shares, such as the core's own cursor images: the hotspot would
follow that image into every package that draws it. Register a file of your
own with the hotspot, or leave the shared image without one (System 7 keeps
the core's hand that way, unhotspotted).
`ClassicySplitView`, the window's grow box and the PDF viewer's pan tool use
exactly this form. The
variables are scoped to the desktop root, so they do not exist outside it.

Platinum draws all of its window, menu, pop-up, slider and tab art from these
variables (image layers, see "System art"); `_assets.scss` holds no art, only
the package root's custom properties (`platinum-root-properties`).

---

## 6. Untrusted Actions (HyperCard script safety)

Actions dispatched with trust `"untrusted"` (e.g. effects from interpreted
HyperCard stack scripts) must pass **two kernel-enforced checks** before any
handler runs:

1. **Guarded floor** — types matching `ClassicyDesktop*` or `ClassicyWindow*`
   prefixes, plus `ClassicyAppFinderEmptyTrash` and
   `ClassicyAppHCEditSetScript`, are unconditionally unreachable. Nothing can
   opt back in — allowlisting a guarded type has **no effect**.
2. **Deny-by-default allowlist** — the type must also be allowlisted. The
   default allowlist contains exactly one entry: `ClassicyAppOpen` (so a stack
   can open apps with zero host configuration).

APIs:

```ts
import { isUntrustedActionAllowed, registerClassicyUntrustedActionAllowlist } from '@classicy/classicy'

registerClassicyUntrustedActionAllowlist('ClassicyAppMyCustomEffect')

// At a dispatch site handling script-authored action types:
if (!isUntrustedActionAllowed(actionType)) return  // drop quietly
dispatch(action, 'untrusted')                       // the kernel re-checks anyway
```

Prefer `scriptable: true` on a `registerApp` action entry — it allowlists the
type AND validates script args against the action's zod `params` before
dispatch. Also exported: `isActionTrustGuarded`, `isActionTrustPermitted`,
`isUntrustedActionAllowlisted`, `getClassicyUntrustedActionAllowlist`,
`checkClassicyActionTrust(trust, type)` (`isActionTrustPermitted` plus the
kernel's `[ClassicyDesktopStateEventReducer] Rejected untrusted action`
warning on refusal) and `classicyActionTrustOf(value)` (fails closed: only the
literal `"trusted"` is trusted).

**Work done on an action's behalf keeps its trust.** Plugin handlers receive
the kernel's trust, normalized, as their third argument; anything a handler
reduces for the action, from inside the reducer, must go through the same
check, forwarding the trust it received or `classicyActionTrustOf(trust)`
(`classicyDesktopStateEventReducer(ds, next, trust)`,
`routeClassicyAppOpenFile(…, trust)`, or `checkClassicyActionTrust` before a
direct handler call). `dispatchToPlugin` carries no trust and is always
trusted. Finder's open-with follows this rule, so a host that allowlists
`ClassicyAppFinderOpenFile` for untrusted use must **also** allowlist each
target app's OpenFile type (its declared `<prefix>OpenFile`, or the generic
`ClassicyApp${name}OpenFile`) and, for legacy QuickTime documents,
`ClassicyAppMoviePlayerOpenDocument`. A URL shortcut never opens under
untrusted trust: `ClassicyDesktopOpenUrl` is on the guarded floor.

---

## 7. File System & Sync Adapters

`ClassicyFileSystem` is a browser-local, localStorage-primary file system using
colon-separated paths (`Macintosh HD:Documents:note.txt`). Access it with the
`useClassicyFileSystem()` hook; mutate ONLY through its methods (`writeFile`,
`mkDir`, `rmDir`, `move`, `load`, `setMetadata`) — never touch `fs.fs` or entries
directly.

**Names are compared without case, and kept as typed**, as on HFS (Mac OS 8,
System 7) and FAT (Windows 95/98), under every package: `resolve`, `move`,
`writeFile`, `mkDir`, `rmDir` and `setMetadata` find `Macintosh
HD:Documents:Plan.txt` by `macintosh hd:documents:PLAN.TXT`, `move` refuses a
destination (or a new `name`) whose folder holds another entry of that name in
any case as `exists` (a change of case alone renames in place), `writeFile` of
a case-only twin replaces it under its stored name, `mkDir` keeps a folder
already there under another case, and the Trash numbers a case-only clash. An
exact spelling always wins, so a tree saved before this rule, which may hold
twins such as `Plan.txt` beside `plan.txt`, keeps each reachable by its own
name (another spelling finds the first in the folder's order). Journal
entries and returned paths spell every name as stored. `fs.storedPath(path)`
returns that spelling (or `undefined`), and `classicyFileSystemEntryKey(parent,
name)` the key a name is stored under in a folder object (exact first; only
entries, never `_` metadata, match without case).

All instances for one storage key share a single live tree: a mutation through
any of them is visible through every one, and is announced to
`subscribeClassicyFileSystem(storageKey, listener)` (snapshot:
`getClassicyFileSystemVersion(storageKey)`, a mutation counter). The hook
subscribes, so its component re-renders with a fresh `fs` on every change;
`useClassicyFileSystemAccessor()` returns a stable `() => fs` for event handlers
that shouldn't re-render. `System.Manager.Desktop.fsVersion`
(`ClassicyDesktopFileSystemVersionBump`) is only a reload token, for when the
*stored* tree is replaced behind the live one (adapter reconcile, Drive Setup).

`fs.move(path, toFolderPath, { name?, metadata? })` → `{ ok: true, path }` |
`{ ok: false, reason }` (`name` renames into the destination; `metadata` is
patched onto the entry in the same journaled move, `undefined` values removing
keys),
reason one of `missing`, `not-a-folder`, `same-folder`, `into-itself`, `locked`
(drive, `_system`, `_readOnly` item, or read-only source/target folder),
`exists` (never replaces). `renameClassicyFileSystemItem(fs, path, name,
dispatch)` renames in the item's own folder through `fs.move` (a change of
case alone included), dispatches `ClassicyAppFinderPathsMoved`, re-places a
Desktop Folder item's icon where it was, refuses an empty name, `:` or a
leading `_` as invalid and every `move` refusal in an alert, and returns the
new path; under `layout.files.names` "windows" a name holding one of `\ / : *
? " < > |` is refused in Windows 98's "Rename" box instead. The naming rules
are store-free in `ClassicyFileNames.ts`: `isClassicyValidFileName(name,
packageId?)` (Windows' nine characters refused under `files.names`
"windows", else `:` alone), `classicyFileNameRefusal(packageId?)` (Windows
98's text, else undefined), `CLASSICY_WINDOWS_FORBIDDEN_FILE_NAME_CHARACTERS`,
`CLASSICY_WINDOWS_FILE_NAME_REFUSAL`, and `classicyFirstFreeName(fs, folder,
base, { extension? })` / `classicyFirstFreeNameAmong(names, base, {
extension? })`, the first free of "base", "base (2)", "base (3)"… compared
without case, the extension after the number. `fs.copy(path, toFolderPath, {
name? })` → `{ ok: true, path }` | `{ ok: false, reason }` (Explorer's Copy
and Paste, §7 "Cut, Copy and Paste") copies deeply, the original kept: every
entry of the copy a new one created now (`_createdOn`), its other fields as
the original's (`_modifiedOn`, `_readOnly` and `_icon` included), the
entries a derived overlay generated left out, and the Trash's markers and a
placeholder's mark dropped (`CLASSICY_COPY_DROPPED_METADATA`); it keeps the
original's name, else, where the destination holds that name in any case,
takes Windows 95's "Copy of <name>", "Copy (2) of <name>"…
(`classicyFirstFreeCopyName(taken, name)`, shell32.dll's "Copy () of "
template; the WIG wrote "Copy 2 of Sample"), so it never replaces; `name`
names it instead. Reason one of `missing` (also an unusable `name`),
`not-a-folder`, `into-itself`, `locked` (a drive, `_system` or `_derived`
entry, or a read-only, system or derived destination: the Trash takes no
copy) and `exists` (a `name` taken). Journaled as one `copy` (§7
"Mirroring to a backend"). `moveClassicyFileSystemItems(fs, paths, destination,
dispatch, { desktopLocation?, desktopLocationFor? })` (`ClassicyFileMove.ts`) is the Finder's
wrapper: moves, dispatches `ClassicyAppFinderPathsMoved { moves: {from, to}[] }`
(Finder windows follow moved folders), places desktop icons, and shows an alert
for the first refusal; a desktop destination's icons go to `desktopLocation`,
stepping down, else where `desktopLocationFor(index)` puts each, asked as
each is placed (a Paste's next free cells), else the desktop is laid out
afresh. `copyClassicyFileSystemItems(fs, paths, destination, dispatch, {
desktopLocation?, desktopLocationFor? })` is its copy, the same options
placing the copies' desktop icons, dispatching nothing for the originals,
and returning the copies made. `desktopLocationFor(index, from)` is also
given the original's path, so a copy's icon can go where its original's
outline was let go (`classicyDesktopIconLocation(options, index, from)`,
exported, resolves the options for one icon). `activateClassicyDropWindow(target, dispatch)`
activates an inactive Finder window a drop landed in, under
`layout.transfer.activateDropWindow` (§8). A drop's effect (a copy or
shortcuts, under `layout.transfer`'s copy modifier and transfer menu, §8)
goes through `transferClassicyFileSystemItems(fs, paths, destination,
dispatch, effect = "move", options?)` (`File/ClassicyFileCommands.internal.ts`):
`"move"` is `moveClassicyFileSystemItems`, `"copy"`
`copyClassicyFileSystemItems`, and `"link"`
`linkClassicyFileSystemItems(fs, paths, destination, dispatch, options?)`, a
shortcut to each item in the tree and not in the Trash ("Shortcut to
<name>", "Shortcut (2) to <name>"), its desktop icon placed by the options
(else the first free cell) and the new icons selected; a folder that takes
no new item (the Trash, a read-only, system or derived folder) takes none,
Windows 98's offer of the desktop instead being asked
(`ClassicyAppFinderOfferDesktopShortcut`). Each returns what it
transferred, `{ from, to }[]`; Finder's drop handler uses it, as the
desktop's (`moveDesktopItems` in `ClassicyDesktop`, by the drop's effect) does.

**Trash** (`ClassicyTrash.ts`): a root-level folder `CLASSICY_TRASH_PATH`
(`"Trash"`), made by `ensureClassicyTrash(fs, icon?)` (Finder runs it on every
tree change; it journals nothing once the Trash exists with that icon). The
folder stores as its `_icon` the **default** package's (Platinum's)
`trashEmpty` art by default, never the active package's, so a package or
theme switch leaves the saved tree as it is; given a Trash whose stored
`_icon` differs (saved by an older build, or under another package), it
rewrites it through `fs.setMetadata`, never to `""` (with no default art
registered the stored icon is left until there is). Nothing draws that
`_icon`: the Trash window's title bar and a file browser's icon and list
views draw the **active** package's `trashFull` or `trashEmpty` art at render,
as the desktop's Trash icon does (3.7; before, the folder kept the art of the
package active when it was made). `trashClassicyFileSystemItems(fs,
paths, locations?)` records `_trashed`/`_trashedFrom`/`_trashedName`/
`_trashedLocation` and numbers clashing names; `restoreClassicyFileSystemItems`
puts items back (refusals add `no-origin`); `emptyClassicyTrash`;
`listClassicyTrashItems`, `isInClassicyTrash`, `isClassicyTrashItem`. Finder
wrappers with alerts and icon handling: `moveClassicyItemsToTrash(fs, paths,
dispatch, { confirmed?, trust? })`, `restoreClassicyTrashItems(fs, paths,
dispatch)`. A drop on the Trash routes through `moveClassicyFileSystemItems`.
Under `layout.finder.commands` "windows", while Finder is mounted
(`classicyDeleteConfirms()`), `moveClassicyItemsToTrash` moves nothing and
returns `[]`: it dispatches `ClassicyAppFinderConfirmDelete { paths }` under
`trust` (Finder's data `confirmDelete: { paths, trust }`, session-only), and
Finder shows Windows 98 SE's Confirm File Delete box
(`classicyDeleteConfirmation`), whose Yes calls it again with `confirmed`,
its follow-up dispatches under the request's trust, and whose No moves
nothing (`ClassicyAppFinderConfirmDeleteClose`), so every route asks: the
menus, the browsers' and the desktop's Delete and ⌃⌫, and a drop on the
Trash. Special menu:
`ClassicyDesktopShowSystemDialog { dialog: "emptyTrash" | "resetPram" | null }`
(`Desktop.systemDialog`, never persisted, like the refusal alerts'
`Desktop.errorDialog`); `classicySpecialMenuItems(dispatch,
idPrefix, trashName?)` and `ClassicyEmptyTrashAlert` are the shared pieces, The same
action opens the Windows shell's own dialogs, `"shutDown"`, `"run"` and
`"logOff"` (`ClassicyShellSystemDialog`, `CLASSICY_SHELL_SYSTEM_DIALOGS`,
`isClassicyShellSystemDialog`; plan 0020-w98 E2), but only while the active
package's layout declares `taskbar` (§8, "Layout declarations"): under any
other layout they are unknown values and close the dialog, as before.
`SYSTEM_DIALOG_WINDOW_IDS` names each dialog's window (`shut_down`, `run`,
`log_off`). Finder's open also records each document it opens (a file it
routes to an app or opens itself, a legacy QuickTime document; a trusted
open only; never a program, a folder or a refused file) in the session's
recent documents (`ClassicyRecentDocuments.internal.ts`: most recent first,
once, at most 15, store-free and never persisted, a move renaming them),
which the Windows shell's Start ▸ Documents lists (§4.7, `ClassicyTaskbar`).
each naming the Trash as the package shows it (`useClassicyTrashName`,
Windows 98's "Recycle Bin", §8 "Desktop icon overrides"). Under
`layout.finder.commands` "windows" the alert is Windows 98 SE's own
confirmation (`classicyEmptyTrashConfirmation(itemCount, only?)`,
shell32.dll's strings): one file "Confirm File Delete" / "Are you sure you
want to delete '<name>'?", one folder "Confirm Folder Delete" / "Are you
sure you want to remove the folder '<name>' and all its contents?", more
"Confirm Multiple File Delete" / "Are you sure you want to delete these
<n> items?", Yes (the default) and No, the lone item's original name read
through the file system accessor; an empty Recycle Bin gets the note "The
Recycle Bin is empty.", since Windows dimmed the command instead and the
desktop renders the alert whenever it is asked for. Elsewhere it is worded
as Mac OS 8 wrote it. Once the
alert's OK removes something, the desktop plays `ClassicyTrashEmpty`
(`ClassicySoundPlayInterrupt`), an optional sprite (§10): Windows 98's pack
plays its Empty Recycle Bin sound, and a pack without it, Platinum's and
System 7's, plays nothing.

### Entry format

An entry is a plain object: underscore-prefixed keys are metadata
(`ClassicyFileSystemEntryMetadata`), non-underscore keys are children.
`_type` is required; everything else optional:

| Field | Type | Meaning |
|---|---|---|
| `_type` * | `ClassicyFileSystemEntryFileType` | one of `file, shortcut, app_shortcut, extension, drive, directory, text_file, markdown, pdf, image, video, audio, stack, file_shortcut` |
| `_mimeType` | `string` | MIME type |
| `_creator` / `_format` | `string` | select the opening application for the file |
| `_label` / `_comments` | `string` | standard Mac metadata fields |
| `_url` | `string` | URL to fetch content from; also the target of a `shortcut` |
| `_openIn` | `"classicy" \| "browser" \| "browser-new"` | how a shortcut's `_url` opens (absent = `"classicy"`, the in-desktop WebViewer window) |
| `_targetPath` | `string` | for a `file_shortcut`, the path of the entry it opens, as stored when it was made; a target moved, renamed or trashed since leaves it pointing at nothing (see "File shortcuts" below) |
| `_data` | `unknown` | file contents; a string read via `resolveFileSystemEntrySource` is gzip+base64url bytes and takes precedence over `_url` |
| `_icon` / `_badge` | `string` / `ReactNode` | icon URL / badge overlay |
| `_createdOn` / `_modifiedOn` | `Date` | timestamps |
| `_readOnly` / `_nameLocked` / `_trashed` / `_system` / `_invisible` | `boolean` | content locked / name locked / in Trash / system file / hidden |
| `_derived` | `boolean` | generated by a derived-folder overlay (Applications, Extensions, Control Strip Modules); dropped when the overlay is rebuilt |
| `_placeholder` | `boolean` | a seeded stand-in in a derived folder that gives way to the app or module of its name while it is exactly as seeded (Platinum's invisible SimpleText and Calculator in Applications; unmarked ones from older builds are recognized by their exact seeded shape). Once edited (a `_modifiedOn`, other `_data`, any other key changed) it is the user's file. Any other entry, a user's file included, keeps its name, and the app is listed beside it as "<own name> (<id>)", numbered ("… 2") when that name is taken too. "Exactly as seeded" means Platinum's stand-in, every key and value (`CLASSICY_SEEDED_PLACEHOLDER`, in the internal `ClassicyDerivedFolderPlaceholders.internal.ts`): a host-marked `_placeholder` of any other shape is kept like a user's file, and the app is suffixed. A host tree merged over `Applications:SimpleText` or `Calculator` inherits the marker, so it gives way only while it equals the seed. A placeholder that gives way is consumed, not shadowed (K-R13 m2): the derived entry replaces it in the live tree and is never persisted, so after the first write the stored folder no longer holds it, and the marker and the legacy-shape check matter only on a tree's first build. A package that renames SimpleText shows no SimpleText placeholder either, and one that names an app "Calculator" consumes that placeholder the same way; both are invisible, so nothing visible is lost. See §8, "App display overrides" |
| `_versions` | `ClassicyFileSystemEntry[]` | prior versions |

Content helpers: `useResolvedMediaSource(url, data, mimeType)` turns an
entry's `_url`/`_data` into a src usable by `<img>`/`<video>` (decompresses
`_data` into an object URL, revoked on unmount);
`resolveFileSystemEntrySource` is the non-hook equivalent;
`compressToBase64` / `decompressFromBase64` produce/consume the `_data`
format. Seed-tree helpers for the provider's `defaultFileSystem` prop:
`DefaultFSContent` (the stock tree) and `mergeClassicyFileSystemEntries`.
A live tree is seeded from a deep copy of its default tree, so neither
`DefaultFSContent` nor a host's `defaultFileSystem` is ever changed by edits.
`getClassicySharedFileSystem(storageKey? = "classicyStorage", separator?)`
(`ClassicyFileSystem.ts`) is a store-free reader of the live tree already
shared under a key, `undefined` while no instance has read one; it never
seeds, reloads or persists a tree (Finder's reducer resolves a file
shortcut's target through it).

### Property sheets

Explorer's Properties (WIG Ch.2 "Putting Theory into Practice", pp.12-13;
Ch.5 "Properties", p.51; App. B Table B.2, p.358; the audit's 2.2, 5.27 and
B.10), reached from Finder's and the desktop's menus, Alt+Enter and an Alt
double-click under `layout.finder.commands` "windows" (§8): Finder renders
one `ClassicyFilePropertiesWindow` (`src/SystemFolder/Finder/`) for each
sheet in its data's `properties` (session-only: `sanitizeStateForPersistence`
drops it and every `properties:` window record, as Windows reopens no sheet
after a restart), opened by `ClassicyAppFinderPropertiesOpen { paths }` (an
item, or a multiple selection) or `{ appId }` (an application's desktop
icon), which brings the sheet forward when it is open (`focusWindow`) rather
than opening a second, and closed by `ClassicyAppFinderPropertiesClose { key }`,
which drops its window record too, so the next opens where Windows opens
one. A sheet follows its items when they move or are renamed (Finder's
`ClassicyAppFinderPathsMoved`, its window record moving with it).

| Export (`File/ClassicyFileProperties.ts`, store-free) | What it does |
| --- | --- |
| `classicyPropertiesKey(target)` | a sheet's key: one path, several sorted paths joined by `::` (an empty name no path holds), or `:` and an app id (a leading separator no path has) |
| `classicyPropertiesWindowId(key)`, `isClassicyPropertiesWindowId(id)` | `properties:<key>`, the sheet's window id |
| `classicyPropertiesOpenAction(target)` | the action that opens or focuses `target`'s sheet |
| `classicyDesktopIconPropertiesTarget(icons, selectedIds, iconId)` | what Properties on a desktop icon describes: the selection's items when the icon is in it, else the icon's item (a Desktop Folder item, a drive, the Trash) or application, else nothing (a host's URL shortcut) |
| `classicyFormatPropertiesDate(value)` | Windows 98's General page date, "Wednesday, November 25, 2026 1:04:05 PM", in the page's time zone; `(unknown)` for none |
| `classicyFormatByteSize(bytes)`, `classicyPropertiesSize(bytes)` | shlwapi's StrFormatByteSize, three significant digits truncated ("1.23KB", "12.3KB", "123KB"), and the Size row, "1.23KB (1,263 bytes)" (shell32.dll's "%1 (%2 bytes), %3 bytes used", whose space used on disk has no Classicy clusters) |
| `classicyCountFolderContents(entry)` | a folder's files and folders all the way down, for "Contains:" ("%1 Files, %2 Folders") |
| `classicyPropertiesAttributesEditable(entry)` | whether Read-only and Hidden may be written: no drive, system or derived entry |
| the strings | `CLASSICY_PROPERTIES_TITLE`, `classicyPropertiesCaption` ("<name> Properties"), `classicyPropertiesMultipleName` ("<first>, ..."), `CLASSICY_PROPERTIES_MULTIPLE_TYPES`, `classicyPropertiesAllOfType`, `classicyPropertiesAllIn`, `CLASSICY_PROPERTIES_VARIOUS_FOLDERS`, `classicyPropertiesCount`, `CLASSICY_PROPERTIES_UNKNOWN`: shell32.dll's |

`ClassicyFilePropertiesWindow` (`appId` *, `fs` *, `paths?` or `targetAppId?`,
`index?` (its cascade place), `trashIcon?`, `className?`, `style?`) is a
modeless window titled "<name> Properties" with no Minimize or Maximize
(Ch.8 "Property Sheets", p.145; `collapsable`, `zoomable` and `resizable`
off), its pageview path `/Finder/properties` (`classicyWindowPagePath`: its
id holds a path), and a tab strip with Windows 98 SE's General page
(shell32.dll's dialogs): a file's icon and name (an edit field when it may
be renamed, `classicyCanRename`; renamed through
`renameClassicyFileSystemItem`, whose refusals it shows, a hidden extension
kept), Type (the package's `fileTypeNames`), Location, Size, Created,
Modified and the Read-only (R) and Hidden (d) attributes (`_readOnly`,
`_invisible`); a folder's Contains and no Modified, as shell32's folder page
has none; a drive's label, Type and "Used space:" (its items' sizes summed all the way down, as a folder's Size is, `calculateSizeDir`); the Trash's folder page
with nothing editable; a multiple selection's "%1 Files, %2 Folders", "All
of type …" or "Multiple Types", "All in …" or "Various Folders", their size
and the attributes, a mixed one drawn mixed (`ClassicyCheckbox`'s `mixed`)
and written only when changed; an application's icon, display name and Type
"Application". OK applies and closes, Cancel (and Escape) closes, Apply
(access key A) applies and stays, dimmed until something changes; writes
go through `fs.setMetadata`. Windows 98's MS-DOS name, Accessed, Archive and
System attributes, a drive's file system, free space, capacity and Disk
Cleanup, a shortcut's Shortcut tab and the Recycle Bin's settings have no
Classicy data and are not shown; an item that is gone closes its sheet.

`openClassicyAppAtTab(dispatch, appId, key, index)`
(`Tabs/useClassicySessionTab.ts`): opens a closed app on the tab `index` of
its remembering strip `key` (the session's remembered tab set first), or
brings an open one forward as it stands; false, opening nothing, for an app
not loaded. The desktop's Display Properties is
`openClassicyAppAtTab(dispatch, APPEARANCE_MANAGER_APP_ID,
APPEARANCE_MANAGER_TABS_KEY, APPEARANCE_MANAGER_DESKTOP_TAB)`.

### File shortcuts

A `file_shortcut` entry (`ClassicyFileSystemEntryFileType.FileShortcut`)
is Windows' shortcut to a file, folder or drive (WIG Ch.10 "Registering
Commands", pp.200-201, and "System Naming Conventions", p.210; Windows 98
SE's Create Shortcut, its names and its message boxes as shell32.dll holds
them). `_targetPath` names what it opens; `_icon` is its target's icon as
stored when it was made (the target's own `_icon`, else the core's icon for
its type, which every icon surface draws as the active package's; for an
entry a derived folder lists for an application, that app's record icon,
never the display icon the folder draws it by), and `_creator` the app of a
shortcut to an application's entry. `ClassicyFileShortcut.ts` (public):

| Export | Use |
|---|---|
| `createClassicyFileShortcut(fs, targetPath, folder, { path?, appIcon? })` | writes a shortcut to the entry at `targetPath` in `folder` (a write, journaled and persisted), named `classicyFileShortcutPath(fs, targetPath, folder)` unless `path` gives one; a shortcut to a shortcut is a copy of it, pointing where it points (Windows 98 makes no shortcut to a shortcut: "You cannot create a shortcut to another shortcut. Either copy the shortcut…"); `undefined` when the target is gone or the write was refused |
| `classicyShortcutName(name, n?)` / `classicyFirstFreeShortcutName(fs, folder, name)` | "Shortcut to <name>", "Shortcut (2) to <name>"… (shell32.dll's "Shortcut () to %s.lnk"), the first free one compared without case |
| `resolveClassicyFileShortcut(fs, shortcut)` | `{ found: true, path, entry }` for the target, following a shortcut to a shortcut (up to sixteen, never in a circle), or `{ found: false, path }` with the path that is missing |
| `isClassicyFileShortcut(entry)` | `_type === "file_shortcut"` |
| `classicyShortcutProblem(targetPath, packageId?)` | the box for a target that is gone: Windows 98 SE's `{ title: "Problem with Shortcut", message: "The file or folder '<target>' that this shortcut refers to cannot be found." }` under `layout.finder.commands` "windows", else `{ message: CLASSICY_SHORTCUT_MISSING_ORIGINAL }` ("The original item for this shortcut could not be found.", the core's text for a URL shortcut with no URL) |
| `CLASSICY_SHORTCUT_TITLE`, `CLASSICY_SHORTCUT_PROBLEM_TITLE`, `CLASSICY_SHORTCUT_DESKTOP_OFFER`, `classicyShortcutMissingMessage(path)` | shell32.dll's "Shortcut", "Problem with Shortcut", "Windows cannot create a shortcut here.\nDo you want the shortcut to be placed on the desktop instead?" and the missing-target text |

Opening one (Finder's `ClassicyAppFinderOpenFile` with the shortcut as
`file`, as a double-click in either view or on the desktop sends it) opens
its target under every package, read from the live tree, as a double-click
on the target would and under the trust the open arrived with: a folder or
drive through `ClassicyAppFinderOpenFolder`, anything else through the same
OpenFile case, each checked as a dispatch of its type would be
(`checkClassicyActionTrust`), so a script's open of a shortcut reaches no
route its open of the target could not. A missing target opens the
`_creator` app when it is loaded (the Applications folder renames an entry
with the package), else sets `Desktop.errorDialog` to
`classicyShortcutProblem` (Windows 98's search for the nearest match has no
Classicy counterpart). Under `layout.finder.commands` "windows" Create
Shortcut makes them (§8 `finder.commands`): beside each item; for one whose
folder takes no new item (`classicyCanMakeItemIn`: a drive at the root of
the tree, the Trash, an item of a derived, read-only or system folder)
`ClassicyAppFinderOfferDesktopShortcut { paths }` (Finder's data
`desktopShortcutOffer`, session-only), and Finder shows Windows 98 SE's
"Shortcut" box (Yes, No), whose Yes makes them in the Desktop Folder. A
drop on a shortcut to a folder moves nothing into it.

### Cut, Copy and Paste

Explorer's command transfers of files (WIG Ch.5 "Command Method",
pp.59-61, "Command Method Transfers", p.66; Windows 98 SE's menus and
names, shell32.dll; the remaining chapters' audit's 5.28), under
`layout.finder.commands` "windows" (§8; the menus they sit in are listed
there). The file clipboard, `File/ClassicyFileClipboard.ts` (public), holds
what Cut and Copy took, in the page and apart from the system clipboard,
which holds no Classicy file:

| Export | Use |
|---|---|
| `setClassicyFileClipboard(op, paths, storageKey?)` / `getClassicyFileClipboard()` / `clearClassicyFileClipboard()` | fill it (`op` `"cut"` or `"copy"`, the paths without repeats, of the tree under `storageKey`, Finder's `"classicyStorage"` by default; no paths empties it) and read or empty it (`{ op, paths, storageKey }`, frozen, or null) |
| `subscribeClassicyFileClipboard(listener)` / `useClassicyFileClipboard()` | be told of each change; the contents, live |
| `isClassicyFileCut(path, storageKey?)` / `useClassicyFileCutPaths(storageKey?)` / `useClassicyFileCut(path?, storageKey?)` | whether an item is cut and waiting for a Paste; the cut items' paths, live (empty unless a Cut of that tree is held); one item's, live |
| `classicyFileClipboardKey(e)` | `"cut"`, `"copy"` or `"paste"` for Ctrl+X, Ctrl+C or Ctrl+V (matched as the package matches ⌘, `shortcutMatchesEvent`: ⌘ or Ctrl on Mac OS, Ctrl alone under `layout.keyboard.command` "ctrl"), no Shift or Alt; else undefined |

While it holds a Cut, Escape pressed in a folder view
(`.classicyFileBrowserFill`), on a desktop icon, on the desktop or on the
page, outside a text field and not taken by anything first (a shown menu, a
dialog, a gesture), empties it, as Explorer cancels a Cut; and text cut or
copied in a field (the browser's `cut` and `copy` events) empties it, one
clipboard as Windows keeps one. The commands (`File/ClassicyFileCommands.internal.ts`,
Finder's and `useClassicyDesktopCommands`'s):

- **Cut** (`classicyCutItems`) and **Copy** (`classicyCopyItems`) fill the
  clipboard with the items that may be (`classicyCanCut`: what `fs.move`
  could move, no drive, system, read-only or derived entry, nor an item of a
  read-only folder, a Trash item included; `classicyCanCopy`: no drive,
  system or derived entry, nor anything in the Trash), replacing it; none
  leaves it as it was. A cut item is drawn cut until a Paste, another Cut or
  Copy, or Escape: `classicyFileCut` on its `ClassicyIcon` (`cut`), its
  `ClassicyDesktopIcon` and its list row's container
  (`.classicyFileBrowserViewTableRowContainer`), which only Windows 98's
  stylesheet draws (WIG p.66's "checkerboard dither": the icon blended with
  the Window color, on the desktop with the Background, a list row's icon
  faded to half); a Copy draws nothing (p.66: "The Copy command requires no
  special feedback").
- **Paste** (`classicyPasteItems(fs, destination, dispatch, { commands?,
  at? })`) puts the clipboard's items still in the tree into a folder
  window's folder or the desktop's Desktop Folder (made on first use):
  moved for a Cut (`moveClassicyFileSystemItems`, the clipboard emptied once
  something moved; a Cut pasted into its own folder moves nothing and stays),
  copied for a Copy (`copyClassicyFileSystemItems`, "Copy of <name>" where
  the name is taken; the clipboard kept, so pastes repeat). The pasted
  items become the selection: in the window, placed through `commands`
  (`place`, the first at the white-space menu's point `at`, the rest each to
  a free cell of its own) and selected (`select`); on the desktop at `at`
  (stepping down) or each in the next free cell
  (`classicyNextFreeDesktopIconLocation`), then selected
  (`ClassicyDesktopIconSelectBox`). Nothing is pasted into a folder that
  takes no new item (`classicyCanMakeItemIn`: the Trash, a read-only, system
  or derived folder) or from another tree's clipboard; refusals are told in
  an alert, as a drag's are.
- **Paste Shortcut** (`classicyPasteShortcuts`, same arguments), after a
  Copy only: a shortcut to each copied item ("Shortcut to <name>", "File
  shortcuts" above) where a Paste would put it, placed and selected; the
  clipboard is kept.
- `classicyCanPaste(fs, folder, { shortcut? })` says whether Paste (or Paste
  Shortcut) would take anything, `folder` undefined for the desktop; the
  menus dim the items by it.

Windows 98 SE asked "Confirm File Replace" ("This folder already contains a
file named '%2'. Would you like to replace the existing file…", shell32.dll)
for a copy into another folder holding the name, and named the copy "Copy of
<name>" only in its own folder; Classicy names it so wherever the name is
taken, never replacing anything, as its moves refuse a clash rather than
replace. Its Edit menu's Undo Ctrl+Z (shell32.dll's "&Undo", which undid a
copy as "Copy of %s") has no Classicy counterpart (no file undo), and its
Invert Selection is a selection command no item here builds.

Browse UI: `ClassicyFileBrowser` (`fs` *, `path` *, `appId` *,
`display? ("icons"|"list")`, `dirOnClickFunc?`, `fileOnClickFunc?`,
`openItemsFunc?(paths)` — every selected item's path when a double-click
opens the whole selection (either view, under
`layout.selection.modifiers: "windows"`, and Return on a selected icon, as
Explorer opens its selection; Finder opens each; omitted, a double-click
opens its own item),
`onMoveItems?(paths, destination, outlineTopLeft, target?, effect?)`
(`target`: the drop target itself, its marked `element` included, which
Finder hands to `activateClassicyDropWindow`; `effect`: the drop's
`ClassicyFileDropEffect`, `"move"` unless the package's `layout.transfer`
made it `"copy"` or `"link"` (§8), the two also called for a drop in the
items' own folder, which then makes the copy or shortcut there; Finder
transfers by it, `transferClassicyFileSystemItems`),
`showInvisible? (true)` — list `_invisible` entries (Finder passes false),
`onDeleteItems?(paths)` — Delete/⌃⌫ with a selection,
`itemContextMenu?(path, selectedPaths) → ClassicyMenuItem[] | undefined` —
right-click on an item, `backgroundContextMenu?(at) → ClassicyMenuItem[] |
undefined` — a right-click on the view's white space (no item, no column
titles), given the client point (Finder's Explorer menu under
`layout.finder.commands` "windows"), `commandsRef?` —
`ClassicyFileBrowserCommands`: `selectedPaths()`, and for Explorer's
commands `select(paths)` (the selection, alone), `rename(path)` (the name
edited in place, in either view), `place(path, at?)` (where a new item's
icon goes in the icon view: the client point, else the first free cell;
call it before making the item), `arrange(key)` (Arrange Icons, `"name" |
"kind" | "size" | "modified"`: the icon view laid out once in that order,
the list view sorted by that column), `lineUp()` (Line Up Icons, each icon
to its nearest free cell, `classicyLineUpIconPlaces`) and `display()`; each
of `select` and `rename` waits for an item not listed yet, so a caller may
ask right after making it, `selectionApiRef?` — `{ selectAll }`, either view
(the list view's also `select` and `sortBy`, `ClassicyTable`'s),
`onRenameItem?(path, name) → newPath | undefined` — a rename committed in
either view (the icon view's slow click; `rename`; F2 in the list view under
`layout.fileBrowser.keys: "windows"`, as the icon view's), the list view's
field `classicyFileBrowserViewTableRename` in the name cell (structure in the
base sheet, the look the package's: Windows 98's list view edit control);
under `layout.files.extensions: "hideRegistered"` every view's field (and
label) shows the name without a registered type's extension and puts it
back on the name it reports (`useClassicyDisplayFileName`, §8), and the list
view's Kind column names types the package's way (`fileTypeNames`,
`useClassicyFileTypeDisplayName`);
`onPropertiesItems?(paths)` — Explorer's Properties from the keyboard and
the mouse (WIG App. B Table B.2, p.358; Ch.5 "View Shortcuts", p.47):
Alt+Enter (⌥↩) in the view calls it with the selection's paths (none when
nothing is selected; Finder then shows the folder's own sheet), an Alt
double-click on an icon or anywhere along a list row with the selection
holding the item (else the item alone), in place of opening it, both
defaults prevented; Finder passes it under `layout.finder.commands`
"windows", and without it Alt+Enter and an Alt double-click do what Enter
and a double-click do;
`onClipboardCommand?(command, paths)` — Explorer's Ctrl+X, Ctrl+C and
Ctrl+V in the view (WIG Ch.5 "Shortcut Keys for Transfer Operations",
pp.67-68; `classicyFileClipboardKey`): called with `"cut"`, `"copy"` or
`"paste"` and the selection's paths (none when nothing is selected), the
key's default prevented, never in a text field (a name being edited keeps
the browser's own); Finder passes it under `layout.finder.commands`
"windows" (§7 "Cut, Copy and Paste"), and without it the keys are not the
browser's. Either view draws an item cut and waiting for a Paste with
`classicyFileCut` whatever the prop (`useClassicyFileCutPaths`, the
browser's `fs.storageKey`);
`selectedPaths?` / `onSelectionChange?` — the list view's
selection, which its selection rectangle (`layout.fileBrowser.regionSelect`)
selects through, the browser holding it when no `selectedPaths` is given), with
`ClassicyFileBrowserViewIcons` (its own `openItemsFunc?` and
`onSelectionChange?(paths)`, the selection in the view's order in the commit
that draws it) / `ClassicyFileBrowserViewTable` as the
individual views. With `onMoveItems`, items drag as Mac OS 8 Finder items: a
dotted outline (icon shape ∪ label box) follows the pointer; let go on a folder
or drive (`destination {kind:"folder", path}`) or the desktop (`{kind:"desktop"}`)
the callback moves them. A list-view row's drag carries the selection when the
row is in it, else the row alone, read when the drag begins (the pointer past
the threshold), so under `layout.selection.selectOn: "press"` it carries what
the press selected; its rows passing `rowsDrag` to the table, a press dragged
across them selects no range.

**Icon view selection** (`ClassicyFileBrowserViewIcons`, the Finder's icon
windows): one selection for the view's icons, kept by the view
(`ClassicyIcon`'s controlled `selected`), as Mac OS 8's Finder kept it (HIG7
"Selecting", pp.288-291), under every package: a click selects one icon, a
click on empty space deselects, Shift-, ⌘- or Control-click adds an icon or
takes it out (the Finder's icons are discrete objects: a discontinuous
selection); an arrow key selects the nearest icon its way (the desktop's 45°
sector, `nearestIconInDirection`) and focuses it, an arrow with nothing
selected the first; typing selects the first icon, alphabetically, whose name
starts with the keys typed within a second (`CLASSICY_FILE_BROWSER_TYPEAHEAD_MS`);
a press on empty space focuses the view and, dragged, draws the selection
rectangle (`classicyFileBrowserSelect`, the desktop's dotted outline in the
base sheet, `aria-hidden`), selecting the icons it touches, added to the
selection with Shift, ⌘ or Control; a click on a selected icon's name that
no second click follows within `CLASSICY_FILE_BROWSER_RENAME_DELAY_MS` (500
ms, the double-click time) opens the name for renaming (with `onRenameItem`;
not a drive, a `_system`, `_readOnly` or derived item, or one in a read-only
folder), the renamed icon staying where it was; Edit ▸ Select All selects
every icon. Under `layout.fileBrowser.keys: "windows"` (Windows 98) the
modified clicks, the rectangle's modifiers, the paging keys and a repeated
letter follow Explorer instead, Shift's range being the icons in the
rectangle the anchor's icon and the item span (comctl32's icon view), and F2
renames (§8, "Layout declarations"). The view reports its selection, in the
view's order, through `onSelectionChange` in the commit that draws it, so
`ClassicyFileBrowser`'s `commandsRef.selectedPaths()`, its Delete key and its
item menus read the view's state, not the DOM. Windows 98's layout adds, each
behind its key (§8): a press selects (`selection.selectOn: "press"`: an
unselected icon or any modified press at once, a plain press on a selected
icon leaving its click to reset the selection to it, a double-click's second
press nothing); button 2 selects an unselected icon alone, keeps a selection
it lands in, and on empty space clears it and draws the rectangle
(`selection.secondaryButton: "select"`); a drag of a selected icon carries
the whole selection, outlining each, let go in its own folder moving every
selected icon as far (`fileBrowser.iconSelection: "view"`); the rectangle
scrolls the window toward an edge the pointer is near or past, and the list
view takes one too (`fileBrowser.regionSelect`); Space selects the keyboard's
icon (Control-Space toggles it), Return alone opens, and the holder is a
`role="listbox"` `aria-multiselectable` of `role="option"` icons
(`selection.keyboard: "windows"`); one icon is the view's Tab stop
(`selection.iconNavigation: "roving"`); a double-click or Return on a
selected icon hands the whole selection to `openItemsFunc`
(`selection.modifiers: "windows"`); Escape mid-rectangle puts back the
selection the press found (`input.escapeCancels`). The rules are pure
functions in `ClassicyFileBrowserIconSelection.ts`
(`classicyIconClickSelection`, `classicyIconInDirection`, `classicyIconPage`,
`classicyIconTypeahead`, `classicyIconRange`, `classicyIconRectRange`,
`classicyIconMarqueeSelection`, `classicyRectsIntersect`; the readers
`classicyIconViewDragsSelection` and `classicyFileBrowserRegionSelect`); the
rectangle itself, both views', is `startClassicyFileBrowserMarquee`
(`File/ClassicyFileBrowserMarquee.internal.ts`, with the pure
`classicyFileBrowserMarqueeScroll`).
Finder's item menus (an icon or a list row) hold Move To Trash or, in the
Trash, Restore (none deeper in it), with no default item, as Mac OS 8's
Finder set none (HIGOS8 "Contextual Menus", pp.94-95: "you should not set a
default item"), and a desktop file or folder icon has none. Under
`layout.finder.commands: "windows"` (Windows 98; §8) every one of them, a
desktop file or folder icon's included (stored with the icon,
`ClassicyDesktopIconAdd { contextMenu }`, and taken away again by a re-add
with `contextMenu: null` once the package offers none), leads with Open, the
default item (`isDefault`), the command a double-click runs, as Windows'
icon pop-up menus do (WIG Ch.7 "Icon Pop-up Menus", pp.102-103). Under the
same key the menus are Windows 98 SE Explorer's (shell32.dll's menus and
letters; the remaining chapters' audit's 1.21, 5.23, 5.39, 5.40, 10.3, 9.3
and A.4; this supersedes lane 2's decision to keep the Mac's commands
alone): an item's menu is Open (bold, O), its handler's verbs (the app that
opens its type, while mounted: `registerApp`'s `verbs`, each run on every
selected item that app opens; none for a folder; 10.6), then Create
Shortcut (S), Delete (D, drawn with Del, `keyboardShortcut: "⌦"` as a native
key) and Rename (m; dimmed for more than one item or one that may not be
renamed); an Extension's leads with
Properties (r, its default), which opens the control panel that sets it up
(`classicyExtensionControlPanelId`: a Control Strip module's the Control
Strip panel, the Screen Saver extension's the Screen Saver panel), as its
double-click does (Mac OS 8's "This file adds functionality to your
computer. It cannot be opened." stays for an extension no panel sets up);
an app shortcut's desktop menu and a drive's lead with Open, their default,
too (a stored event, `ClassicyDesktopIconOpen` or
`ClassicyAppFinderOpenFolder`), and a drive's and the Trash's end with
Create Shortcut (S), which offers the desktop (both lie at the root of the
tree, where Windows 98 SE asks "Windows cannot create a shortcut here. Do you
want the shortcut to be placed on the desktop instead?"). A folder window's
File menu is Open ⌃O, New ▸, Create Shortcut, Delete, Rename and Close (the
Trash's Open, Restore and Close); its View
menu Large Icons and Details (the icon and list views), Arrange Icons ▸ (by
Name, by Type, by Size, by Date, each a sort key the Finder's views have; in
the list view only the shown columns') and Line Up Icons (dimmed in the
list view, as Windows 98 SE dims it in the details view); and a right-click
on its white space (`ClassicyFileBrowser`'s `backgroundContextMenu`) View ▸,
Arrange Icons ▸, Line Up Icons and New ▸. New ▸ holds Folder (F), then the
document types the mounted apps declare (`registerApp`'s `creates`, sorted,
by their first free letter: SimpleText's Text Document); it makes "New
Folder", "New Folder (2)"… (`classicyFirstFreeName`, Windows 98's numbering)
or "New Text Document.txt" in the window's folder (none in the Trash or a
read-only, derived or system folder), its icon where the white-space menu
was opened (else the first free cell), selected alone, its name edited at
once (`ClassicyFileBrowserCommands`' `place`, `select` and `rename`).
Create Shortcut (`classicyCreateShortcuts`) makes "Shortcut to <name>"
("Shortcut (2) to <name>"… on a clash), a `file_shortcut` ("File
shortcuts" above), beside each selected item: in a window's folder in the
first free cell, selected there, not renamed (Windows 98 SE leaves the name
as made); beside a Desktop Folder item on the desktop, selected; for the
items whose folder takes none, the desktop offer, whose Yes makes them in
the Desktop Folder; the Trash's items have none, as the Recycle Bin's
lacked it. An application's own desktop icon (`app_shortcut`, no entry of
the tree) has no Create Shortcut: the desktop's File ▸ Create Shortcut
passes it over. The File menus list no verbs (Explorer's listed the
selection's at the top of its File menu; Classicy's File menus are built
without the selection).
Delete, on every route (the menus, the browsers' and the desktop's Delete
and ⌃⌫, a drop on the Trash), asks Windows 98 SE's question first while
Finder is mounted (`moveClassicyItemsToTrash`, `classicyDeleteConfirms`):
"Confirm File Delete" ("Are you sure you want to send '<name>' to the
Trash?"), "Confirm Folder Delete" ("Are you sure you want to remove the
folder '<name>' and move all its contents to the Trash?") or "Confirm
Multiple File Delete" ("Are you sure you want to send these <n> items to the
Trash?"), Yes and No (`classicyDeleteConfirmation`; Finder's
`confirmDelete` data, session-only, under the trust the request arrived
with). Windows 98 SE's Send To (optional, WIG p.67), Select All on the white
space (it stays in Edit and on ⌃A), Refresh (nothing to do in a live tree),
Undo Delete and Undo Rename (Classicy has no file undo), Auto Arrange (the
Finder's View Options' Keep arranged) and Small Icons and List (no Classicy
view) are left out. Drop targets are any element marked
`data-classicy-drop-folder="<path>"` or `data-classicy-drop-desktop`
(`CLASSICY_DROP_FOLDER_ATTRIBUTE`/`…DESKTOP…`); windows, the menu bar, the
Control Strip, the Windows shell's taskbar (`.classicyTaskbar`) and dialogs
block drops. An element marked `data-classicy-drop-activate`
(`CLASSICY_DROP_ACTIVATE_ATTRIBUTE`, the taskbar's window buttons) takes no
drop but answers a drag resting on it, and is found before the blocking
check (`findClassicyFileDropActivator`): once a drag has rested on it for
`CLASSICY_DROP_ACTIVATE_DELAY_MS` (500, the double-click time), from the
move that brought it there, it gets one `classicy:dropactivate` event
(`CLASSICY_DROP_ACTIVATE_EVENT`, a plain `Event` that does not bubble and
carries nothing of the drag); moving on it starts no new wait, leaving it
stops the wait and coming back starts it again, and the drag ending, however
it ends, stops it. It is not highlighted. The drag engine is
`startClassicyFileDrag` (`ClassicyFileDrag.ts`); its optional `onStart()` (at
the 4 px threshold) and `onEnd({ dropped, canceled, lost })` (exactly once
per start; Escape and a lost pointer stream, a window `blur`, a
`pointercancel` or the page turning hidden, end it canceled, and only the
lost stream sets `lost`) callbacks are how the views emit
the appearance `dragStart`/`dragEnd` events (§8, "Package hooks"). Its
`onDrop(target, point, outlineTopLeft, effect)` gets what the drop does,
`ClassicyFileDropEffect` (`"move"`, `"copy"`, `"link"`; Windows'
`DROPEFFECT_*`): a move, unless the package's `layout.transfer.copyModifier`
read Control (a copy) or Control and Shift (shortcuts) at the release (§8).
Further options: `start.ctrlKey`/`start.shiftKey` (the press's keys, which
the copy modifier never reads, though a Control press on a Mac host moves
throughout), `canDrop?(target)` (a target it refuses is neither highlighted
nor dropped on, `onDrop` getting `null`), `effects?(target)` (the effects a
target takes for the dragged items, which bound the copy modifier; none
refuses the target; default `classicyFileDropDestinationEffects`, a move
alone into the Trash), and for a button-2 drag `button: 2` (only that
button's release ends it) with `onMenu?(target, point, outlineTopLeft,
effect)`, called over a target in place of `onDrop` to show the source's
transfer menu, `effect` being what a plain drop there would do, the
browser's `contextmenu` after such a release swallowed
(`swallowClassicyFileDragContextMenu`). While the outline is shown, under
every package, the desktop root (the `.classicyDesktop` around the source)
carries `data-classicy-drop`, the drop effect under the pointer: `"none"`
while nothing there takes the drop (a window, the menu bar, the Control
Strip, a dialog, a target `canDrop` refuses), else `"move"`, `"copy"` or
`"link"`, removed when the drag ends, however it ends (§4.0.1); only a
package's stylesheet reads it (Windows 98's pointers). The sources share
Windows 98 SE's transfer menu through `useClassicyFileDropMenu()`
(`File/ClassicyFileDropMenu.ts`): `{ secondaryDrags, startsDrag(e),
dragOptions(e, { effects, onStart?, transferAt }) }`, where `transferAt(target,
point, outlineTopLeft)` returns the function that does the transfer by an
effect; under `layout.transfer.secondaryButton: "menu"` a button-2 press
starts a drag, whose `onStart` first closes the item's own menu the press
asked for and whose release over a target shows the menu
(`classicyFileDropMenuItems(effects, defaultEffect, ak, onChoose)`,
shell32.dll's menu 200, "Move Here", "Copy Here", "Create Shortcut(s) Here",
a separator, "Cancel", the items whose effect the drop cannot make left
out, as `classicyFileDropEffects(fs?, paths, destination)` says: a move
alone into the Trash, menu 201, no copy of a drive, a system or derived
entry or a Trash item, no shortcut to a Trash item; the default item the
plain drop's), with the bundled access keys M, C and S; Cancel, Escape or a
click elsewhere does nothing. The menu goes through the desktop's
contextual menu with `helpItem: false`, so it carries no leading Help
item, as Windows' drop menu has none. While the
pointer rests within a line step of the edge of a `ClassicyScrollArea`'s
viewport that holds a drop target (a Finder window's contents, a file
browser), the area scrolls toward that edge a line (its `lineStep`) per
press-repeat interval (120 ms, a held scroll arrow's rate), the first after
one interval, until it reaches its end (within a pixel counts) or the
pointer leaves the band; the drop target under the still pointer is found
again after each line. Only the topmost element under the pointer counts,
the dragged element aside, as for the drop target; `findClassicyFileDragAutoScroll(x,
y, { exclude?, elementsFromPoint? })` returns `{ viewport, dx, dy }` or
`null`. Under `layout.transfer.autoScroll` (§8; Windows 98) the WIG's
velocity rule replaces that band and rate, with Windows 98 SE's figures from
shell32.dll's `DAD_AutoScroll` (`File/ClassicyFileDragAutoScroll.internal.ts`):
the pointer is sampled at the drag's start, on every move and every 100 ms
(`CLASSICY_DRAG_SCROLL_SAMPLE_INTERVAL_MS`, the WIG's figure) into a ring of
three (`addClassicyDragScrollSample`); at each sample the area under it
scrolls a line toward each edge the pointer is past when the ring is full,
its velocity (`classicyDragScrollVelocity`: the three pairs' `|Δx| + |Δy|`
times 1024 over one more than their `|Δt|`, rounded down) is at most 20
(`CLASSICY_DRAG_SCROLL_MAX_VELOCITY`) and 250 ms
(`CLASSICY_DRAG_SCROLL_INTERVAL_MS`, half the double-click time) have passed
since the last scroll; the zone runs from the icon size
(`--desktop-icon-size`, Windows' "Shell Icon Size") inside the viewport's
edges to the small icon size (`--icon-small-size`) outside them, over its
scroll bars (`classicyDragScrollEdges`, `findClassicyFileDragVelocityScroll`),
toward an end the axis can still reach. This is automatic scrolling as WIG Ch.5 "Scrolling When Transferring
by Dragging" (pp.64-65) and Ch.6 "Automatic Scrolling" (p.91) and HIG7 p.274
("your application can also scroll the document (using automatic
scrolling)") describe, and as the Mac OS and Windows Finders/Explorer did, so
it runs under every package; it changes nothing outside a drag. An icon
dropped back in its own folder moves as far as the pointer did across the
folder's contents, the scroll the drag caused (or the wheel's) counted. The
desktop's files and folders live in the invisible `Desktop Folder` on the
startup disk; Finder mirrors it as desktop icons (`kind` `file`/`directory`,
`filePath` set).

### Mirroring to a backend

```ts
import { registerClassicyFileSystemAdapter } from '@classicy/classicy'

registerClassicyFileSystemAdapter({
    id: 'my-backend',
    // journal mode: every mutation, with a persisted monotonic seq (gap = missed delivery)
    onChange: (entry) => { /* { seq, op: "write"|"mkdir"|"rmdir"|"meta"|"load"|"move"|"copy", path, to? (move, copy), data?, metadata?, unsetMetadata? (move: removed keys; copy: keys left off), timestamp } */ },
    // snapshot mode: debounced full tree + sha256 hash
    onSnapshot: (snapshot) => { /* { tree, hash, seq, storageKey, timestamp } */ },
    // two-way boot sync; errors degrade to local-wins
    reconcile: async (local) => ({ action: 'useLocal' }),  // or { action: 'replace', tree }
}, { snapshotDebounceMs: 500 })
```

All hooks are optional (capability-based). Register at app entry before
rendering. Re-registering an id replaces it; `unregisterClassicyFileSystemAdapter(id)`
removes it. Adapter exceptions are isolated — a faulty adapter can never block
local operation. Derived folders (Applications, Extensions, Control Strip
Modules) never journal, and their `_derived` entries never reach persistence:
`snapshot()` (the localStorage write and every adapter snapshot, whose `tree`
and `hash` are built from the stripped serialization) leaves them out at any
depth, and they are rebuilt on load. So switching Appearance Packages, which renames derived
entries, never changes persisted bytes or a snapshot hash. Their icons follow
the active package without a rebuild: each derived folder's own icon and a
Control Strip module file's default icon are the core's URLs (as are the
seeded folders' and drive's, and a new folder's), which every icon surface
draws as the active package's and theme variant's (§5, "A core icon URL
stands for its key"); so does an app's or module's icon given as a core URL
(the built-in modules' `fileIcon`s are). **Upgrading:** an
adapter sees one snapshot-hash change on the first save after upgrading to a
build with this rule, as the derived entries leave the persisted tree.

---

## 8. Theming

Themes are JSON presets of an Appearance Package (`ClassicyTheme` objects;
see "Appearance Packages" below). Platinum's 21 built-ins, the `presets` of
`packages/appearance/platinum/src/platinum.json`, ship with ids
`default, azul, bondi, copper, crimson, emerald, frenchBlue, gold, ivy,
lavender, pistachio, magenta, nutmeg, poppy, plum, rose, sapphire, silver,
teal, turquoise, sunny`.

```ts
type ClassicyTheme = {
    id: string
    name: string
    package: string   // the Appearance Package it belongs to ("platinum")
    color: { outline; select; highlight; black; white; alert; error;
             system: number[7]; theme: number[7];
             window: { border; borderOutset; borderInset; frame; title; document } }  // colors are ints
    typography: { ui; uiSize; header; headerSize; body; bodySize; mono; monoSize; digital; digitalSize;
                  uiSmall?;                // the small UI text's family (System 7's Geneva)
                  families?: Record<string, { font; size?; weight? }> }  // a package's own fonts (below)
    measurements: { window; control; button; groupBox; layout;  // the 20 core metrics (below)
                    [family: string]: Record<string, number> }   // plus a package's own families
    desktop: { iconSize; iconFontSize; backgroundImage; backgroundColor;
               backgroundSize; backgroundRepeat; backgroundPosition }
    sound: { pack: string; disabled: string[] }
}
```

There is **no `registerTheme` function**. The registration seam is the store:

```ts
import { getAllThemes, getTheme, getThemeVars } from '@classicy/classicy'

// Add/replace themes (replaces the whole list — include the stock ones to keep them):
dispatch({ type: 'ClassicyDesktopLoadThemes', availableThemes: [...getAllThemes(), myTheme] })
dispatch({ type: 'ClassicyDesktopChangeTheme', activeTheme: 'myTheme' })  // no-op if id unknown
```

The loaded list is not persisted (built-ins come from the code; below), so
dispatch `ClassicyDesktopLoadThemes` on every boot.

### Custom themes and color edits

Built-in themes (`Appearance.availableThemes` and every package's `presets`)
are never mutated. Every theme edit — `ClassicyDesktopChangeColor`,
`ChangeMetric` (both forms), `ChangeAppearanceOption`, `ChangeFont`,
`ChangeFontSize`, `ChangeBackground`, `ChangeBackgroundPosition`/`Repeat`/`Size`
— goes through
`editActiveClassicyTheme` (`ClassicyCustomTheme.ts`):

- **First edit while a built-in is active** deep-copies it into its
  package's "Custom" slot, `classicyCustomThemeSlotId(theme.package)`:
  `"custom"` for the default package (`CLASSICY_CUSTOM_THEME_ID`, so state
  saved before packages existed keeps its Custom theme) and
  `custom-<packageId>` for any other. Every slot is named "Custom"
  (`CLASSICY_CUSTOM_THEME_NAME`). The fork lands in `Appearance.customThemes`,
  overwriting only that package's previous Custom, becomes active, and takes
  the edit.
- **A slot held by another package's theme is moved aside, not
  overwritten.** A fork whose package's slot id is held by a theme of another
  package (an import made before that package was registered, or a legacy
  non-Platinum `"custom"` theme, which moves to `custom-2` on a Platinum fork)
  first renames that theme to `<slotId>-<n>`. The moved theme keeps its name
  and data, and the new id avoids every theme id, that theme's package's
  presets and every registered package's Custom slot.
- **Edits while a custom theme is active** modify it in place (the active copy
  and its `customThemes` entry stay in sync).
- An edit that changes nothing (same value, unknown font slot) does not fork.
- **Font sizes are bounded once**, in `ClassicyThemeFontSizes.ts`:
  `CLASSICY_THEME_FONT_SIZE_MIN`–`MAX` (8–72 px, inclusive; fractions
  allowed). `ClassicyDesktopChangeFontSize` takes a `fontType` from
  `CLASSICY_THEME_FONT_SIZE_KEYS` (`uiSize`, `bodySize`, `headerSize`,
  `monoSize`, `digitalSize`) and a `fontSize` within the bounds; anything else
  (negative, zero, NaN, an infinity, a string, a size past 72) is refused with
  a `classicyLog` warning and changes nothing. `ClassicyThemeSchema` holds the
  five typography sizes and `desktop.iconFontSize` to the same bounds, so
  theme files, `ClassicyDesktopImportTheme` and `ChangeAppearanceOption`
  (`typography.uiSize`, `desktop.iconFontSize`, …) agree, and the Fonts tab's
  size fields use them and dispatch a typed size clamped to them. A package's
  knob-family font sizes are held to the same bounds **by key name**: any
  measurement key, in any family of any package, that is `fontSize` or ends
  in `FontSize` (`isClassicyFontSizeMeasurementKey`; Platinum's
  `pager.fontSize`, `hyperCard.fontSize`, `appleGuide.headerFontSize` and
  `bodyFontSize`). The schema refuses one outside 8–72 (a theme file reports
  `measurements.hyperCard.fontSize: must be at least 8`),
  `ClassicyDesktopChangeMetric` and the Options tab bound it to the knob's
  range intersected with 8–72 (`getThemeMetricFamilyBounds(knob, key)`), and
  Platinum's defaults and its one Options-tab range (`pager.fontSize`, 8–32)
  sit inside it (pinned in `ClassicyThemeFontSizes.test.ts`). Persisted
  sizes outside 8–72, core and knob, are clamped into it on load
  (`migrateClassicyState`, through `withClassicyThemeFontSizesClamped`; by
  key name over whatever families the stored theme carries, H-R17).
- `ClassicyDesktopChangeTheme` looks the id up in the active package's
  `availableThemes` entries (the registered package for `packageId`, else
  the default), then that package's own themes (its `defaults`, unless a
  preset has their id, and its `presets`), then `customThemes`, and last the
  other packages' `availableThemes` entries. So a preset whose id another
  package's built-in also uses (`default`, say) activates the active
  package's own theme, and the next edit forks into that package's Custom
  slot. It activates a copy, so switching to a built-in and back to the
  Custom theme restores the edits; a package's own theme is completed the
  way a package switch completes its defaults (missing metric groups filled
  in, a registered wallpaper held by its filename). It never
  changes `packageId`: it can activate another package's `availableThemes`
  entry, which the Appearance Manager never offers. `ClassicyDesktopLoadThemes`
  leaves `customThemes` alone.

**Built-in themes are never persisted; they come from the code on every
load** (`ClassicyBuiltInThemes.internal.ts`), so a preset fixed, added or
removed by a later release reaches existing users. Only `customThemes` and the
user's choice (`packageId`, the active theme) are saved:

- `sanitizeStateForPersistence` drops `availableThemes`, and the load path
  drops one saved by an older build, so the registered packages' current
  list (`getAllThemes()`, which `ClassicyDesktop` loads when it mounts, or
  when the first package registers) applies. A host's `ClassicyDesktopLoadThemes` list is
  session state: dispatch it on every boot, as packages are registered.
- A built-in active theme (its id names one of its package's `defaults` or
  `presets`, that package registered) is saved as a reference,
  `{ id, package }`, with `defaults: true` when the id is its package's
  `defaults.id`. The flag belongs to the saved reference only: the load path
  removes it before the merge, and theme files and imports strip it like any
  unknown key. Every other active theme is saved whole: a custom theme,
  a host-loaded theme, or a theme of a package not registered at save time.
- Every saved theme holds a registered wallpaper by its filename, never the
  URL a build resolved it to (that URL breaks when the host rebuilds). On
  load, a `migrateClassicyState` step stores `portableClassicyWallpaper`:
  a registered source, a 2.x save's inlined `data:` URI (by legacy digest)
  and an older build's path or hashed asset URL (by basename, hash
  stripped) become the filename (`<package>|<file>` for a wallpaper of
  neither the theme's package nor Platinum, or Platinum's where the theme's
  package has its own file of that name; a bare filename is never rewritten,
  so a Platinum-only host's saved bytes are unchanged). A value that matches nothing is kept: a
  `data:` or http(s) URL still renders; any other value (a relative path, an
  unknown filename) renders no image.
- On load, an active theme whose id names a built-in of its own package is
  replaced by the current preset, completed as `ClassicyDesktopChangeTheme`
  completes it, whether it was saved as a reference or whole and whatever
  data it held. Built-ins are never edited (edits fork a Custom theme), so
  data that differs is a stale preset, or an edit made in place by a build
  before custom themes (v0.83), and both give way. A reference to a preset
  the package no longer has falls back to the package's `defaults`, as a
  package switch does, with one `classicyLog` warning; a whole theme whose id
  names no built-in (a host-loaded theme) is kept. For a package not
  registered yet this happens when it registers, Platinum included (the
  store loads before Platinum registers): a reference holds the default
  theme's data under its id until then, and is saved as the reference
  meanwhile. The same registration stores by its filename the wallpaper of
  every theme of that package (active, host-loaded or custom) that a `data:`
  URI or an older build's URL saved before the wallpaper index had it; a
  theme of another package is left until its own package registers.
- Custom themes are never replaced by a preset (only their wallpaper is
  stored by filename, above). State saved before custom themes existed
  loads with `customThemes: []`.

Read helpers:
`listClassicyThemes(appearance)` (built-ins then customs),
`listClassicyPackageBuiltInThemes(pkg)` (a package's own themes: its
`defaults` first unless a preset has their id, then its `presets`),
`listClassicyPackageThemes(appearance, pkg)` (the theme menu's list for one
package: its own themes and its host-loaded `availableThemes`, once per id
with a loaded theme replacing the built-in it shares an id with, then its
custom themes), `findClassicyTheme(appearance, id, pkg?)` (ChangeTheme's
order above, `pkg` being the active package; without it, `availableThemes`
then `customThemes`), `isCustomThemeActive(appearance)`
and `classicyCustomThemeSlotId(packageId)`.

`ClassicyDesktopChangeColor` addresses one of the 28 color variables:

```ts
// Scalars: no index.
dispatch({ type: 'ClassicyDesktopChangeColor', colorKey: 'select', color: 0x3366cc })
// Palettes: index 0–6 maps to --color-system-01 … -07 / --color-theme-01 … -07.
dispatch({ type: 'ClassicyDesktopChangeColor', colorKey: 'theme', index: 2, color: 0x9999ff })
// A package color (3.5): one the active package declares in `colorFamilies`.
dispatch({ type: 'ClassicyDesktopChangeColor', family: 'grayRamp', key: 'step2', color: 0x222222 })
```

| `colorKey` | CSS variable |
|---|---|
| `black`, `white`, `alert`, `error`, `outline`, `select`, `highlight` | `--color-<key>` |
| `system` / `theme` + `index` 0–6 | `--color-system-0N` / `--color-theme-0N` |
| `windowBorder`, `windowBorderOutset`, `windowBorderInset`, `windowFrame`, `windowTitle`, `windowDocument` | `--color-window-border`, `-border-outset`, `-border-inset`, `-frame`, `-title`, `-document` |
| `desktopBackground` | `--desktop-background-color` |

`color` must be an integer 0x000000–0xFFFFFF; `index` is required for the
palettes and must be absent otherwise. Invalid payloads are ignored
(`hasThemeColorChange`). `CLASSICY_THEME_COLOR_TARGETS` lists all 28 targets
with their CSS variable, label and group; `getThemeColor(theme, target)` /
`setThemeColor(theme, target, color)` read and write one. The Appearance
Manager's Colors tab (`useColorsTab`) is built from that table. Like every
`ClassicyDesktop*` action, these are unreachable to untrusted (HyperCard)
dispatches.

`ClassicyDesktopChangeMetric` does the same for the 20 layout metrics, with
identical fork-on-first-edit semantics:

```ts
dispatch({ type: 'ClassicyDesktopChangeMetric', metricKey: 'buttonGap', value: 16 })
```

`metricKey` is one of `CLASSICY_THEME_METRIC_KEYS` — `windowBorderSize`,
`windowControlSize`, `windowPaddingSize`, `windowScrollbarSize`,
`windowTitleBarHeight`, `windowUtilityTitleBarHeight`, `controlHeight`,
`controlLabelGap`, `controlStaticTextHeight`, `buttonMinWidth`,
`buttonTextPadding`, `buttonGap`, `groupBoxMarginSide`, `groupBoxMarginTop`,
`groupBoxMarginBottom`, `groupBoxTitlePad`, `groupBoxGap`, `layoutItemGap`,
`layoutGroupGap`, `layoutDialogEdge` — the camelCase spelling of
`measurements.<family>.<key>`. `value` is whole pixels within the target's
`min`–`max` (0 or 1 to 512; the sizes a zero would collapse have `min` 1).
Invalid payloads are ignored (`hasThemeMetricChange`).
`CLASSICY_THEME_METRIC_TARGETS` (`ClassicyThemeMetricTargets.ts`) lists every
target with its CSS variable, label, group and bounds; `getThemeMetric` /
`setThemeMetric` read and write one. Derived variables (frames, bevels, the
edit-field height, …) have no target — change the input they derive from.

`ClassicyDesktopChangeMetric` also takes a **family form** for an Appearance
Package's knobs (`ClassicyAppearancePackage.knobs`):

```ts
dispatch({ type: 'ClassicyDesktopChangeMetric', family: 'controlStrip', key: 'cellHeight', value: 30 })
```

`family` and `key` are lowercase-first camelCase names (`CLASSICY_MEASUREMENT_NAME`;
never `constructor`/`prototype`, never one of the five core groups — those use
`metricKey`), and the variable they make must not be one `getThemeVars` sets
itself (`isReservedClassicyThemeVar`; see "Reserved names" under "CSS custom
properties"): `menu.minWidth` would make the derivation `--menu-min-width`,
which the walker skips, so the edit could never take effect, and a family
`classicy` would make a reserved `--classicy-*` name. The knob must be declared by the **active** package, resolved
as `resolveClassicyAppearancePackage` resolves it (the registered package for
`Appearance.packageId`, else the registered default package; see "The active
package" below). `value` must be within the knob's bounds,
`getThemeMetricFamilyBounds(knob, key)`: its declared `min`–`max` intersected
with 0–512 (8–72 when `key` names a font size,
`isClassicyFontSizeMeasurementKey`), or `undefined` when the two do not
meet — such a knob is not editable
at all (the reducer refuses every value; the Options tab leaves it out). The
Options tab also leaves out a knob whose family or key fails
`isThemeMetricFamilyTarget`, which the reducer refuses too, and logs one
`ClassicyAppearance` warning per package naming every knob it left out. A
declared knob the theme does not carry yet is created; a family the theme
carries as something other than an object is left alone. Undeclared knobs,
out-of-range values and unwritable families are refused with a
`ClassicyDesktopManager` warning; none forks. Helpers:
`isThemeMetricFamilyTarget`, `isValidThemeMetricFamily`,
`getThemeMetricFamily` (NaN when absent), `setThemeMetricFamily`,
`getThemeMetricFamilyKnob`, `getThemeMetricFamilyBounds`
(`ClassicyThemeMetricTargets.ts`); predicate `hasThemeMetricFamilyChange`.

`ClassicyDesktopChangeAppearanceOption { path, value }` sets one theme value by
dotted path, with the same fork-on-first-edit semantics:

```ts
dispatch({ type: 'ClassicyDesktopChangeAppearanceOption', path: 'sound.pack', value: 'platinum' })
```

`path` is 2–4 segments matching `CLASSICY_APPEARANCE_OPTION_SEGMENT`
(`/^[A-Za-z][A-Za-z0-9]*$/`), never `__proto__`/`constructor`/`prototype`, and
never rooted at `id`, `name`, `package` or `measurements` (metrics go through
`ClassicyDesktopChangeMetric`). It must name an existing field the theme
schema declares — no key is ever created — and `value` is validated against
that field's own `ClassicyThemeSchema` sub-schema only (an unrelated invalid
field never blocks the write). The field may be a scalar (`desktop.iconSize`)
or an object or tuple (`color.window`, `sound.disabled`), which is replaced
whole by the re-validated value (zod strips unknown keys). Refusals (`path` |
`missing` | `schema`) log a `ClassicyDesktopManager` warning and do not fork.
`sound.pack` is also refused, with the same warning, when the pack belongs to
a package other than the active one (a pack's `packageId`; shared packs have
none), the packs the Sound tab offers. Helpers in
`ClassicyAppearanceOptions.ts`: `parseClassicyAppearanceOptionPath`,
`getClassicyAppearanceOption`, `applyClassicyAppearanceOption`. Like every
`ClassicyDesktop*` action, both are unreachable to untrusted (HyperCard)
dispatches.

`getAllThemes()` lists the registered packages' built-in themes (each
package's `defaults` and `presets`, in registration order), and
`getTheme(id, overrides?)` returns the one with that id (the first one for
an unknown id), a deep-merged clone when given `overrides`; with no package
registered both serve the core's own `CLASSICY_CORE_DEFAULT_THEME` (no
wallpaper, the core floor's measurements). `getThemeVars(theme)` returns the
CSS custom-property map. Platinum's SCSS is importable via
`@classicy/appearance-platinum/scss/*` (`mixins`, `scrollbars`, `assets`; the
`platinum-*` mixins), the state vocabulary via `@classicy/classicy/scss/vocabulary`
(§4.0.1), and the layout helpers and package wrapper via
`@classicy/classicy/scss/layout` and `@classicy/classicy/scss/package`.

Theme-authoring helpers: `hexToInt` / `intToHex` convert between hex strings
and the integer colors themes use. Wallpapers go through the asset registry
(§5): `resolveClassicyWallpaper(value)` maps a `desktop.backgroundImage` (a
wallpaper's filename, as themes hold it) to its URL and
`classicyWallpaperFilename(value)` is its inverse; Platinum's 47 wallpapers are
registered by `packages/appearance/platinum/src/assets/platinumWallpapers.ts`.

### Appearance Packages

An **Appearance Package** is a complete look the desktop switches to as a
unit: its CSS, its default theme and presets, its arrangement, and the assets,
sound packs and hooks that go with it. Classicy ships three, each its own npm
package, which the core neither imports nor exports: Platinum,
`@classicy/appearance-platinum` (`packages/appearance/platinum/` in the
repository), System 7, `@classicy/appearance-system7`
(`packages/appearance/system7/`; "System 7", below), and Windows 98,
`@classicy/appearance-windows98` (`packages/appearance/windows98/`; "Windows
98", below). A host imports any of them at its entry
(`import '@classicy/appearance-platinum'`), and the desktop
draws only the stop screen until some package registers. Themes are presets of a
package, and every theme names its package in `theme.package`.

```ts
import { registerClassicyAppearancePackage, classicyKnobsToSchema, getTheme } from '@classicy/classicy'
import irixCss from './irix.scss?inline'   // one @layer classicy.package block (below)

registerClassicyAppearancePackage({
    id: 'irix',                       // kebab-case
    name: 'IRIX',
    css: irixCss,
    defaults: { ...getTheme('default'), id: 'irix', name: 'IRIX', package: 'irix' },
    presets: [/* more ClassicyTheme objects, package: 'irix' */],
    knobs: { controlStrip: { cellHeight: { label: 'Cell height', min: 16, max: 40, default: 22 } } },
    options: classicyKnobsToSchema({ /* the same knobs */ }),
    layout: {
        window: { growBoxCorner: 'bottom-right' },
        menuBar: { placement: 'screen' },
        desktop: { iconGridOrigin: 'top-right' },
    },
    sounds: [/* ClassicySoundPack objects, registered with registerClassicySoundPack */],
})
```

`ClassicyAppearancePackage` fields:

| Field | Meaning |
|---|---|
| `id`, `name` | Kebab-case id (`"platinum"`); display name, 1–64 chars |
| `icon` | Optional asset source (§5) shown beside the package's name in the Appearance Manager's Themes tab; a package without one shows the generic package glyph (the icon tree's `system.extension`). Platinum's is `platinum.webp` in its art |
| `css` | The compiled stylesheet: exactly one `@layer classicy.package { … }` block, every rule scoped under `.classicyDesktop[data-classicy-appearance="<id>"]` |
| `defaults` | The theme a switch to the package activates; `defaults.package` must be the package's `id` |
| `presets` | Built-in themes offered with the package (Platinum's 21) |
| `knobs` / `options` | Tunable measurement families (`family → key → { label, min, max, default }`, values under `theme.measurements.<family>`, emitted as `--<family>-<key>`), and the zod schema `classicyKnobsToSchema(knobs)` builds from them |
| `colorLabels` | Optional: the Colors tab's labels for the core's colors in the package's own words, `Partial<Record<cssVar, string>>` keyed by each `CLASSICY_THEME_COLOR_TARGETS` entry's `cssVar` (another key, or an empty label, is refused); a color without one keeps the core's label (`useColorsTab`'s `colorLabels`, the active theme's package's). Platinum and System 7 declare none; Windows 98 names nine (the audit's 1.2) |
| `layout` | `{ window.growBoxCorner, window.centering?, menuBar.placement, menuBar.idleTimeoutMs?, desktop.iconGridOrigin, menu?, keyboard?, finder?, files?, scrollBar?, patternOrigin?, slider?, fileDialog?, fileBrowser?, fileList?, tree?, balloonHelp?, selection?, contextMenu?, mouse?, input?, dialog?, icon? }`; read with `useClassicyAppearanceLayout()` / `getClassicyAppearanceLayout(packageId?)`, as CSS variables with `classicyLayoutVars(layout)`. See "Layout declarations" below |
| `assets`, `sounds` | Descriptive: register the package's art with the asset registries under its id (§5) and its sound packs with `registerClassicySoundPack` (§10) |
| `apps` | `Record<appId, { name?, icon?, description? }>` (`ClassicyAppIdentityOverride`): display overrides per app; read with `useClassicyAppIdentity` / `resolveClassicyAppIdentity`. See "App display overrides" below |
| `fileTypeNames` | `Partial<Record<ClassicyFileSystemEntryFileType, string>>`: the package's names for the file types (WIG Ch.10 "The Application Identifier Key", pp.197-198: title case, at most 40 characters; every word must begin with a character that is no lower-case letter, a display name's character rules apply, a key must be a type and none may be `__proto__`, `constructor` or `prototype`), shown in a list view's Kind column (`ClassicyFileBrowser`) and a property sheet's Type (`ClassicyFilePropertiesWindow`) in place of the core's ("Text file", "Directory", "Pdf"); a type it names not keeps the core's. Display only. Stored as a frozen copy, as `apps` is. Read with `fileTypeDisplayName(type, packageId?)` (`File/ClassicyFileBrowserUtils.ts`; the active package's without an id), `getClassicyFileTypeNames(packageId?)` (store-free, `src/Appearance/ClassicyFileTypeNames.ts`) or, live in components, `useClassicyFileTypeDisplayName()` / `useClassicyFileTypeNames()`. Windows 98 names directory "File Folder", drive "Local Disk", text_file "Text Document", video "Video Clip", app_shortcut "Application", shortcut "Internet Shortcut", file_shortcut "Shortcut", stack "HyperCard Stack" and pdf "PDF Document" (`windows98FileTypeNames.ts`); Platinum and System 7 declare none. The core's "Pdf" stays under the Mac packages: changing a core default would change their Kind column and needs its own HIGOS8 check (the audit's 10.2) |
| `desktopIcons` | `{ trash?: { name?, description? }, startupDisk?: { name?, icon?, description? }, drive?: { description? } }` (`ClassicyDesktopIconOverrides`): display overrides for the desktop's own icons, the Trash (whose name every surface takes, 1.15), the startup disk and the other drives' balloon copy; read with `useClassicyDesktopIconIdentity` / `resolveClassicyDesktopIconIdentity`. See "Desktop icon overrides" below |
| `hooks` | `{ decorate?, on? }`: what the package adds to each component's root, and its handlers per component and event; components call them through `useClassicyAppearance` ("Package hooks", below) |

**Registering.** `registerClassicyAppearancePackage(pkg)` runs at module
scope. It validates the package against `ClassicyAppearancePackageSchema`
(everything but `css`, `options` and `hooks`); an invalid package is logged
as a `ClassicyAppearance` error and not registered. A valid one has its CSS
written to `<style id="classicy-appearance-<id>">` (§1, "Cascade layers") and
is stored; re-registering an id replaces the package and its stylesheet in
place. `unregisterClassicyAppearancePackage(id)` removes a package and its
stylesheet (it returns whether one was removed); a store whose
`packageId` still names it resolves as for any unregistered id until it
switches. The default package, `"platinum"`, is refused (a `ClassicyAppearance`
warning, and `false`), since every unregistered id resolves to it while it is
registered; replace it by re-registering its id. Read the registry with `getClassicyAppearancePackage(id)`,
`listClassicyAppearancePackages()` (registration order),
`subscribeClassicyAppearancePackages(listener)`, or the hook
`useClassicyAppearancePackages()`.

**Writing the CSS.** Wrap the rules in the vocabulary's package mixin, which
adds the layer and the scope; Platinum's mixins are there to reuse:

```scss
@use "@classicy/classicy/scss/package";
@use "@classicy/appearance-platinum/scss/mixins";

@include package.classicy-package("irix") {
  .classicyButton { @include mixins.platinum-window-depressable; }
}
```

Compile it to a string (`?inline` in Vite) and pass it as `css`; Classicy
never wraps it.

**What the base sheets already carry.** Structure is in `classicy.base`, so a
package draws only the look and never re-declares a component's geometry. In
particular (Part B ruling R10, story 0088-sz9):

- the window control boxes (`.classicyWindowCloseBox`, `…ZoomBox`,
  `…CollapseBox`) are `--window-control-size` square
  (`--window-utility-control-box-size` for a windoid's close and collapse
  boxes), with two layers to paint in: `::before` fills the box, and
  `::after`, in flow after it, is pulled back up over it from the box's
  outer border edge. Platinum paints its dither on `::before` and its glyph
  art on `::after`; set `background-*` on them, not their size;
- a menu divider (`.classicySeparatorHorizontal` in any menu) stretches
  across the menu and is pulled out over the menu's padding to its full
  inner width; a package sets only its border colors.

Platinum's `platinum-window-control-box`, `platinum-window-control-box-depressable`
and `platinum-menu-divider` mixins therefore carry no sizes: included on an
element of your own, they draw the look, and the element's size is yours to
set.

**Glyphs and colors a package supplies.** Some text glyphs are look, so the
components render an empty span and the package draws the glyph as `::before`
content: the menu check and mixed dash (`.classicyMenuItemCheck.checked`,
`.mixed`; an option item's gutter, `mark: "bullet"`, carries
`classicyMenuItemBullet` beside it, where Windows 98 draws its round bullet
and Platinum and System 7 their check), the pop-up and combo-box check
(`.classicyPopUpMenuCheck.checked`),
the bevel button arrows (`.classicyBevelButtonArrowHorizontal`,
`.classicyBevelButtonArrowVertical`), the placard arrow
(`.classicyPlacardArrow`) and the file input's remove cross
(`.classicyFileInputRemoveGlyph`); the HyperCard tools palette's armed entry
(`role="button"`, `aria-pressed`, `.selected`; a toggle: pressing the armed
entry again disarms it; Windows 98 draws no ✓ but latches the entry, the
ButtonHilight / ButtonFace checker in the pressed rings) gets its " ✓" as `::after`
content on the aria-hidden `.classicyHyperCardPaletteEntryMark` after its
label. Platinum uses the font's ✓ – ▸ ▾ ✕ and
writes them as escapes with `string.unquote('"\\2713"')`, because Sass
decodes a quoted escape and prepends `@charset`; that keeps the Sass output
ASCII. The shipped files stay ASCII because the library build sets
`esbuild: { charset: "ascii" }` (Vite's CSS minifier would otherwise write
the glyphs raw), and verify:dist (invariant 9) fails the build if any
`dist/*.css` holds a non-ASCII byte without opening with
`@charset "UTF-8";`. A host that links `classicy-<id>.css` from a page that
is not UTF-8 therefore still draws the glyphs. A package also declares, on
its root, the Color Picker's crayon tints
(`--classicy-color-picker-crayon-{outline,facet-light,facet-dark,strip-dark,strip-light,gloss,band,line-1,line-2,end-outline}`)
and the color wheel's `--classicy-color-picker-crosshair` (white when unset);
a package that declares none leaves the crayons unshaded (each tint falls
back to `transparent`).

**The active package.** `System.Manager.Appearance.packageId` (persisted,
default `CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, `"platinum"`; state saved
before packages existed loads as Platinum) names it. It resolves to that
package when registered, else the default package (Platinum) when
registered, else the first registered package, else
`CLASSICY_FALLBACK_APPEARANCE_PACKAGE` (the core default theme and the
default layout with no CSS or hooks, used only while no package is
registered at all, for lone components: `ClassicyDesktop` then draws
`ClassicyNoAppearancePackage` instead, below). When the stored id is not
registered, the desktop logs one `ClassicyAppearance` warning per id per
page naming the package it draws instead, except for the default package's
id: the default state seeds it, so a host that registers only its own
package is not warned. Components read it with `useActiveClassicyAppearancePackage()`;
reducers, effects and other non-hook code with
`resolveClassicyAppearancePackage(packageId?)` (the store's id at call time
when omitted). Code that must not import the store (the desktop reducer)
uses the store-free `getRegisteredClassicyAppearancePackageOrDefault(id)`
from `ClassicyAppearancePackageRegistry.ts`: the same chain without the
fallback, which `resolveClassicyAppearancePackage` adds
(`resolveClassicyAppearancePackage` is built on it). The desktop reducer reads
the active package through it for the family form's knobs, ChangeTheme's
search and ImportTheme's reserved ids, so the reducer and the Appearance
Manager agree on the active package; `theme.package` is provenance only (which
package's Custom slot a fork lands in, which themes a package lists). The desktop root carries the **resolved** id as
`data-classicy-appearance`, so CSS and JS agree while a persisted id's package
has not registered yet; the attribute follows when it does.

**No package, no desktop.** While no package is registered, `ClassicyDesktop`
renders `ClassicyNoAppearancePackage` in place of the desktop and stops: no
`#classicyDesktop`, menu bar, icons, windows or Control Strip, and none of its
children are mounted. The screen says "No Appearance Package is loaded",
that Classicy needs one to draw its desktop, and shows
`import "@classicy/appearance-platinum";` as the import to add at the app's
entry. It is not the Sad Mac, since nothing crashed. The first time it mounts
it logs one `classicyLog("error", "Appearance", …)` per page. Its base styles
read only the core default theme's variables, which it sets on its own root
(no package look applies); it takes `className` and `style` (passed through
from the desktop's own). The desktop replaces it as soon as a package
registers.

**Switching.** `dispatch({ type: 'ClassicyDesktopChangeAppearancePackage',
packageId: 'irix' })` sets `packageId` and activates a copy of the package's
`defaults`, unless the active theme already belongs to it (`theme.package`).
An unregistered id, the default `"platinum"` included, is a logged no-op, and
like every `ClassicyDesktop*` action it is unreachable to untrusted (HyperCard)
dispatches.

**Another package's defaults give way to the drawn package's.** When the
active theme is its own package's defaults theme (by id: the registered
package's `defaults.id`, or, while the default package is not registered,
`CLASSICY_CORE_DEFAULT_THEME`'s, or, for another package that is not
registered, a pending saved reference flagged `defaults: true`) and the
desktop draws another package, the
store activates the drawn package's `defaults`, completed as a switch
completes them, without writing `packageId`. It checks at store creation, on
every registry change and whenever the drawn package changes through the
store (a `packageId` written by a `defaultState` seed included), in one store
write, and writes nothing when nothing changes. So a first session (the
default state seeds `packageId: "platinum"` and the core stand-in) whose only
package is another draws that package's own defaults, a knob edit forks into
`custom-<id>`, a Platinum session's saved `{ id: "default", package:
"platinum" }` reloads under another package on that package's defaults, and a
save made with only another package reloads with Platinum, once Platinum is
drawn, on Platinum's. A host that dropped a package heals too: a saved
`{ id: "foo-default", package: "foo", defaults: true }` loads, with `foo`
never registering, on the drawn package's defaults; a reference to one of its
presets, or a defaults reference saved before the flag existed, stays
pending. Never replaced: a custom theme, a preset (any other
theme of a package), or a host-loaded theme of a package not registered. The
cost: another package's defaults theme chosen explicitly lasts until the
next load or drawn-package change.

**A `defaultState` seed's theme tweaks.** A provider `defaultState` whose
`activeTheme` changes the theme's data but not its id (`{ desktop: {
iconSize: 64 } }`) is merged over the defaults of the package its
`packageId` draws (`withSeededPackageDefaults`; the current theme without
one, or when that package is not registered) and forked into that package's
Custom theme, as a first edit forks a built-in, so it is saved whole and
survives a reload (`withClassicyDefaultStateSeed`). A seed that leaves the
theme as it is creates no custom theme, and one that gives the theme an id
of its own is the host's theme, merged and saved whole as before. While the
fork is the active theme as the seed left it, it follows the drawn package
for the session: when the drawn package changes (a package registering
after mount included), the seed's `activeTheme` is merged over the drawn
package's defaults, completed as a switch completes them, and forked into
its Custom slot, replacing the old fork. A seed that names its theme's
`package` stays on that package. Any edit, `ChangeTheme` or package switch
ends this; the user's choice wins. Being a custom theme, the fork no longer
follows later changes to the package's default colors, fonts or wallpaper;
its knob values equal to the defaults are stripped on save, so knob default
changes still reach it. A seed is applied at most once per page session
(`wasDefaultStateSeedApplied`): a provider remount never seeds again.

**`theme.package`.** Every theme names its package. A theme without one is
Platinum's: persisted state is migrated on load (`migrateClassicyState`),
`ClassicyDesktopLoadThemes` fills it in, and theme files default it (below).
A theme for a package that is not registered is refused (`This theme needs
the "<id>" appearance package, which is not installed.`): the Appearance
Manager's Load Theme… refuses it before any dispatch
(`parseClassicyThemeFile`) and shows the error in its own alert; a raw
`ClassicyDesktopImportTheme` for an uninstalled package sets
`Desktop.errorDialog`; a raw dispatch whose payload fails the schema is
ignored silently. The default package gets no exception, and counts only
once it registers.

#### App display overrides

A package's `apps` shows any app, bundled or a host's, under another name,
icon or balloon copy, keyed by the app's id. It is display only: the app keeps
its own identity everywhere else.

```ts
import { registerClassicyAppearancePackage } from '@classicy/classicy'
import mediaPlayerIcon from './media-player.svg'

registerClassicyAppearancePackage({
    id: 'media',
    // name, css, defaults, layout, … as above
    apps: {
        'MoviePlayer.app': {
            name: 'Media Player',
            icon: mediaPlayerIcon,           // an asset source: a URL or a data: URI, written into url("…")
            description: 'Plays movies and sound.',
        },
        'TV.app': { name: 'Television' },    // a host app, by its ClassicyApp id
    },
})
```

Each field falls back on its own (`{ name }` alone keeps the app's icon).
Platinum declares no `apps`, so under it every surface shows the app's own
identity. The Storybook-only `renamed` package
(`storybook/.storybook/RenamedPackage.ts`: Platinum's CSS rescoped, plus the
two overrides above with their own icons; parameters `renamedParameters` from
`renamed.ts`) is the proof and the template, in the `Desktop/App`
`RenamedByPackage` story. As with `mirrored`, the unit that registers it is the
story file: every story in `ClassicyApp.stories.tsx` lists the package, though
only `RenamedByPackage` switches to it.

**Where the override shows.** Every surface resolves at render and follows
`ClassicyDesktopChangeAppearancePackage` (or a re-registration) live:

| # | Surface | Shows |
|---|---|---|
| D1 | Desktop icon label, image, alt text and mask (`kind: "app_shortcut"` only) | name, icon |
| D2 | Desktop icon balloon title | name |
| D3 | Desktop icon balloon copy, when the app passes no `desktopIconBalloonHelp` | `description`, else the manifest's |
| D4 | Desktop type-select (typing a name selects an unlabeled app shortcut) | name |
| D5 | Special ▸ Clean Up / Arrange by Name order of app shortcuts | name |
| D6 | Applications folder entry (Finder's views, file dialogs) | name (as the entry's key), icon |
| D7 | Extensions folder entry | name (as the entry's key), icon |
| D8 | App Switcher title, icon and menu entries | name, icon |
| D9 | Apple menu "About <app>" (Finder's included, with no app focused) | name |
| D10 | Apple-menu app entries (`addSystemMenu`, the control panels) | name, icon |
| D11 | The app's own About item in a window's menu bar (`menuBar.placement: "window"`) | "About <name>", by the rule below |
| D12 | About box heading and icon (`ClassicyAboutWindow`, every `useClassicyAboutMenu` app and the desktop's Finder About) | name, icon |
| D13 | Window titles that are the app name: the six control panels (Appearance, Control Strip, Date & Time, Drive Setup, Screen Saver, Sound), HyperCard with no stack open, HyperCard's answer dialog | name |
| D14 | The six control panels' window proxy icons | icon |
| D15 | Startup parade title and icon | name; the icon for `bootIcon={true}` entries and extensions (an entry with an icon of its own keeps it) |
| D16 | The Control Strip's "Open Control Strip Control Panel" | name |
| D17 | The Screen Saver module's "Open Screen Saver Control Panel" | name |

A Control Strip module with an `appId` also shows that app's display name, but
only when the package renames the app (otherwise its own `label`), in the
button's `aria-label`, the Control Strip control panel and its file in Control
Strip Modules (`classicyControlStripModuleLabel`). A module with no `appId`
keeps its `label`.

**What never changes.**

- **Ids.** The app's id and its `ClassicyApp` `name`/`icon` props, which stay
  the internal identity.
- **Action types.** Finder's generic `` `ClassicyApp${record.name}OpenFile` ``
  (an app's own declared `<prefix>OpenFile` comes from its manifest, not a name),
  `ClassicyApp`'s `` `ClassicyApp${name}CloseFile` `` (from the prop) and the
  bundled apps' literal types (§4.10).
- **Routing.** Plugin prefixes, `ClassicyAppOpen`/icon-open payloads, the
  derived entries' `_creator` (the app id, which is what opens them) and
  `ClassicyDesktopIconRemove`'s `appName` match.
- **Records.** `apps[id].name`/`icon` (which `loadApp` refreshes from the
  props on every mount; but see the `defaultState` note under Upgrading),
  desktop icon `appName`/`icon`, `systemMenu` items'
  `title`/`image`/`eventData`, stored menus' `` `About ${name}` `` titles, and
  parade entries, which carry only a `followsAppIcon` flag, never the
  override.
- **Persisted state.** `classicyDesktopState` and the file-system tree hold
  no display name or icon; `ClassicyAppIdentityPersistence.test.tsx` renames
  apps and checks the sanitized state.
- **Analytics.** The pageview title's app segment
  (`classicyWindowPageTitle(currentApp?.name, …)`), the About box's and the
  desktop icon's `track` payloads, and every path (built from the app id).
- **Quit** items stay a plain "Quit", never "Quit <display name>" (under a
  taskbar the window menu bar draws the app's Quit item, an id ending
  `_quit` or a "Quit" title, as Windows' "Exit" at the File menu's end,
  `withClassicyWindowsFileMenu`, a title that names no app), and
  HyperCard's window keeps the default proxy icon.

Two consequences follow:

- Window titles go to GA verbatim (§9), so a window titled with the app's
  display name (D13) sends it as the pageview title's window segment, and a
  window's `track` payload carries its `icon` prop, the display icon for the
  control panels (D14). The app segment and the path stay internal.
- Positions are layout, not identity. Arrange by Name sorts app shortcuts by
  display name, and an arrangement made under one package stays after a
  switch: nothing re-sorts. "Never stored" covers names, icons and
  descriptions, not icon locations computed from them.

**Precedence.** For display, the package beats the `ClassicyApp` `name` and
`icon` props, which stay the internal identity and the default display. A
desktop icon's non-empty `label` beats both. For balloon copy, a stored
balloon (the app passed `desktopIconBalloonHelp`) beats the package's
`description`, which beats the manifest's, which beats the kind's stock copy.

**Validation.** `apps` is checked with the rest of the package by
`ClassicyAppearancePackageSchema` (an invalid package is logged and not
registered). Each override is `ClassicyAppIdentityOverrideSchema`, a strict
object (unknown keys refused). Nothing is trimmed or transformed: the
registry keeps the package as given, except that a package with `apps` is
stored as a shallow copy whose `apps` is a frozen copy of the validated value
(each override frozen too, K-R13). Mutating the object passed to
`registerClassicyAppearancePackage` afterward changes nothing, and
`getClassicyAppearancePackage(id)` returns that copy, not the object given.

- **App id keys:** 1–128 characters, never `__proto__`, `constructor` or
  `prototype` (checked on the raw object's own keys, since zod's record skips
  an own `__proto__`).
- **`name`:** 1–64 characters, with no leading or trailing whitespace, no
  leading `_` (file-system metadata keys) and no `:` (the path separator). It
  may hold no control character (C0, DEL, C1), U+2028 or U+2029, no bidi
  control (U+202A–U+202E, U+2066–U+2069, U+200E, U+200F, U+061C) and no
  invisible character: U+200B, U+2060, U+FEFF, U+00AD, the invisible operators
  U+2061–U+2064, the Hangul fillers U+115F, U+1160, U+3164 and U+FFA0, the tag
  characters U+E0000–U+E007F, and the variation selectors U+FE00–U+FE0F and
  U+E0100–U+E01EF, except VS16 (U+FE0F) right after an emoji (`\p{Emoji}`, so
  "❤️", ZWJ sequences such as "🏳️‍🌈" and keycaps pass). That refuses CJK
  ideographic variation sequences (`葛` + U+E0100) and standardized variants
  (`一` + U+FE00) too, though Japanese proper names may use them, so write the
  base ideograph alone. It is checked by code
  point (K-R13), so characters outside the BMP are seen, and it is not a
  prototype key either. The joiners U+200C and U+200D are allowed. The rules
  exist because the derived folders use the name as a file-system key.
- **`icon`:** an asset source (`isClassicyAssetSource`: a URL or a `data:`
  URI, never a script scheme).
- **`description`:** 1–512 characters, with no leading or trailing whitespace.

Lookups use `Object.hasOwn`, so an app id such as `"constructor"` never
reaches the prototype.

**Reading it.** `src/Appearance/ClassicyAppIdentity.ts` is store-free: it
never imports the app manager, so reducers may use it. The active package id
comes from `Appearance.packageId` (through the asset registry's package
source), never `activeTheme.package`.

```ts
type ClassicyAppIdentity = { name: string; icon: string; description?: string }
type ClassicyAppIdentityOverrides = Readonly<Record<string, ClassicyAppIdentityOverride>>

useClassicyAppIdentity(appId: string | undefined, fallback: ClassicyAppIdentity): ClassicyAppIdentity
useClassicyAppIdentityOverrides(): ClassicyAppIdentityOverrides
resolveClassicyAppIdentity(appId: string, fallback: ClassicyAppIdentity, packageId?: string): ClassicyAppIdentity
getClassicyAppIdentityOverrides(packageId?: string): ClassicyAppIdentityOverrides
classicyAppIdentityFrom(overrides: ClassicyAppIdentityOverrides, appId: string, fallback: ClassicyAppIdentity): ClassicyAppIdentity
CLASSICY_NO_APP_IDENTITY_OVERRIDES   // the frozen {} of a package with no `apps`
```

- **Components** call `useClassicyAppIdentity(id, { name, icon })`. It is
  live (it re-renders on a package switch or re-registration) and memoized on
  the fallback's fields, so an inline literal is fine. `appId === undefined`
  returns the fallback, for callers that gate on an icon's kind.
- **Reducers and effects** call `resolveClassicyAppIdentity`. `packageId`
  defaults to the active package, and an unregistered id resolves as
  Platinum.
- **Many apps at once** (the folders, the switcher, the parade):
  `useClassicyAppIdentityOverrides()` (reference-stable: the package's own
  `apps` object) with `classicyAppIdentityFrom`, which returns `fallback`
  itself when the override changes nothing.

The helpers built on it:

- `ClassicyAppSwitcherUtils.ts` (`src/SystemFolder/SystemResources/Desktop/MenuBar/`)
  holds the menu helpers, including the one the window menu bar uses:
  `appSwitcherAppsFrom(apps, overrides?)`;
  `withClassicyAppIdentityMenuItems(items, overrides)`, which retitles and
  re-images the Apple-menu app entries (ids
  `` `${CLASSICY_SYSTEM_MENU_APP_PREFIX}${appId}` ``, `"system_menu_<appId>"`)
  and leaves their `eventData` alone; and
  `withClassicyAppIdentityAboutItem(items, appId, appName, overrides)`.
- `classicyControlStripModuleLabel(module, overrides)`, in
  `ClassicyControlStripRegistry.ts`.
- `classicyDerivedAppEntryNames(folderName, sources, reservedNames, separator)`,
  with `ClassicyDerivedAppEntrySource` (`{ appId, name, displayName }`), in
  `ClassicyFileSystemApplications.ts`, plus
  `resetClassicyDerivedAppEntryNameWarnings()` for tests.

**About titles (K-R8, K-R9).** Stored menus (a window's `menuBar`/`appMenu`
record and `Desktop.appMenu`) keep `` `About ${internal name}` ``. The title is
resolved where it is drawn:

- **The screen menu bar** always titles the hoisted Apple-menu item "About
  <display name>". It finds the item by `${appId}_about`, then any `_about`
  id, then a title of "About".
- **A window's own menu bar** (`ClassicyWindowMenuBar`, window placement)
  under a taskbar (`layout.taskbar`) moves the About item it finds (as the
  screen bar finds it) to the end of its Help menu, always titled "About
  <display name>". With no taskbar it runs
  `withClassicyAppIdentityAboutItem`. That finds the item only by its exact
  id, `${appId}_about`, at any depth, and retitles it only when its title is
  `` `About ${record name}` ``. A plain "About" (the `useClassicyAboutMenu`
  item, which SimpleText, Web Viewer, Movie Player, Picture Viewer, PDF Viewer
  and Finder store as is) or any other wording is drawn as stored. A host app
  whose About item uses another id keeps its stored title in its window's
  menu bar.

**Derived folders: keys and collisions.** The Applications, Extensions and
Control Strip Modules folders are the one place a display name becomes a
file-system key. Their entries are `_derived`: read-only, name-locked, opened
by `_creator`, never journaled or persisted (§7), and rebuilt on every
file-system change and on a package switch with no store change.
`classicyDerivedAppEntryNames` names the Applications entries (in desktop icon
order) and the Extensions entries (in app record order):

1. **Reserved first:** the folder's static entries, except untouched
   placeholders (`_placeholder`, §7), and the own names of the apps the
   package does not rename.
2. **An app that is not renamed** keeps its own name unless a static entry
   holds it. Two such apps that share a name stay last-wins, as before.
3. **A renamed app** takes its display name when that is free, holds no
   separator (`fs.separator`) and does not start with `_`. Otherwise it falls
   back to its own name or, when that is taken too, to "<own name> (<id>)".

When that name is taken too (by a static entry, an own name or a display
name already placed), it is numbered: "<own name> (<id>) 2", then "… 3". So
no app drops out and no static file is overwritten. Each fallback logs one
`ClassicyFileSystem` warning per folder, display name, app id and name used (`Name "TV" already taken in Applications;
using "TV (TV.app)"`, or `App display name unusable in …`).

In Control Strip Modules a module's file is named by
`classicyControlStripModuleLabel`. When a static entry holds that name, or a
display name holds the file system's separator (`fs.separator`, K-R13), a
renamed module falls back to its own label, then to "<label> (<id>)"; a module
shown under its own label goes straight to "<label> (<id>)". Either is
numbered when needed. Of two modules with one name, the later takes "<name>
(<id>)", numbered ("<name> (<id>) 2") when that is taken too. A module's own
label is used as given, separator or not, as an app's own name is in
Applications.

The builders are `buildControlStripModulesFolder(modules, reservedNames?,
separator? = ":")` and `withControlStripModulesFolder(tree, modules,
separator? = ":")`, in `ClassicyFileSystemControlStripModules.ts`. Each module
is a `ClassicyControlStripModuleFile`: `{ id, name, label?, icon, appId? }`.
`name` is the file name the overlay wants, `classicyControlStripModuleLabel`'s
result; `label` is the module's own label. When `label` is given and differs
from `name`, `name` is a display name: it never hides a static file, and the
first fallback is `label`. With `label` omitted, `name` is the own label.

**Upgrading.** What a host sees change with this feature, under any package:

- **File-system adapters see one snapshot-hash change** on the first save after
  upgrading, as the derived entries leave the persisted tree (§7).
- **A static entry in a derived folder is never overwritten.** A user's file
  named like an app is kept, and the app is listed beside it as "<own name>
  (<id>)". Only an untouched placeholder (`_placeholder`) gives way.
- **`apps[id].name`/`icon` follow the props.** `loadApp` refreshes them on
  every mount, where they were frozen at first load, so the App Switcher and
  the parade show a renamed or re-iconed app's current values. One exception
  (K-R13 m1): `ClassicyAppManagerProvider` merges a host `defaultState` in an
  effect that runs after its children's `ClassicyAppLoad`, so on a first
  session (no saved state) a seeded `apps[id].name`/`icon` wins over the
  props and is persisted until the next reload, when hydration skips the seed
  and `loadApp` refreshes the record. No package display data is involved.
  Seed only what the props do not set.
- **Desktop icon balloons are resolved at render.** `ClassicyApp` stores a
  balloon only when it is given `desktopIconBalloonHelp`, untitled unless the
  app gave a title; the manifest description is no longer copied into the
  record. An untitled balloon given to `ClassicyDesktopIconAdd` for any kind
  is now titled with the name the icon shows, and an empty-string `label`
  falls back to that name in the balloon title and the stock copy.
- **`fs.snapshot()` leaves out derived entries.** Not only the hash: the
  serialized tree itself (Drive Setup's pre-erase rollback copy, every
  adapter snapshot's `tree`) holds no `_derived` entry at any depth (§7).
- **`DefaultFSContent`'s two stand-ins carry `_placeholder: true`.**
  `Applications:SimpleText` and `Calculator` in the exported stock tree are
  marked, so a freshly seeded tree persists the marker (§7).
- **Control Strip Modules numbers duplicates.** A module whose "<name>
  (<id>)" is taken too is listed as "<name> (<id>) 2", then "… 3".
- **Error alerts are session-only.** `sanitizeStateForPersistence` clears
  `Desktop.errorDialog`, as it clears `systemDialog`, so a reload no longer
  shows an alert that was open (K-R13; a refusal message may name a derived
  entry by its display name).
- **Every asset `url()` is quoted.** Inline CSS variables and styles that
  carry an asset are written `url("…")`: `--classicy-icon-mask` (desktop
  icons, the alias badge, `ClassicyIcon`), `--desktop-background-image`,
  `--classicy-preboot-halftone`, the screen savers' sprite variables, About
  This Computer's banner and the body cursor (`useClassicyCursor`, which also
  escapes `"` and `\`). An unquoted `url()` cannot hold whitespace, `'`, `(`
  or `)`, so a `data:` SVG icon lost its mask. A host test or stylesheet that
  matched the unquoted string must expect the quotes; what is drawn is
  unchanged.
- **Packages with `apps` are stored as a copy.**
  `getClassicyAppearancePackage(id)` returns a shallow copy whose `apps` is
  frozen (above); a package with no `apps` is still stored as given.
- **PDF Viewer's close reaches its own reducer.** It dispatched
  `"ClassicyAppPDF ViewerCloseFile"` (with a space), which only the generic
  handler caught; it now dispatches `ClassicyAppPDFViewerCloseFile`. The two
  agree on every state the UI can reach. On a close with no record, the PDF
  reducer creates one; on a close with invalid `data`, it replaces `data` with
  `{ openFiles: [] }`.

#### Desktop icon overrides

A package's `desktopIcons` shows the desktop's own icons by other names, as
`apps` shows the apps: the Trash (Windows 98's Recycle Bin) and the startup
disk (its My Computer), and gives the other drives balloon copy. Display only, and absent by default: a package that
declares none (Platinum, System 7) draws today's labels, images and stock
balloons.

```ts
registerClassicyAppearancePackage({
    id: 'windows98',
    // name, css, defaults, layout, apps, … as above
    desktopIcons: {
        trash: { name: 'Recycle Bin', description: 'Contains deleted items you can permanently remove or restore.' },
        startupDisk: { name: 'My Computer', icon: myComputerIcon, description: 'Displays the contents of your computer.' },
        drive: { description: 'Shows the files and folders on this disk.' },
    },
})
```

- **`trash`** (`kind: "trash"`, the Trash Finder adds, `filePath:
  "Trash"`): `name` and `description`. Its image is the package's
  `trashEmpty`/`trashFull` art already, so there is no `icon`.
- **`startupDisk`**: `name`, `icon` and `description` for the drive icon
  standing for the startup disk, the first drive (`classicyStartupDisk(fs)`).
  `ClassicyDesktop` reads it through the file-system accessor only while the
  active package declares `startupDisk`, and passes `startupDisk` to that
  drive's `ClassicyDesktopIcon`; other drives keep theirs.
- **`drive`** (the audit's 12.5): `description` only, the balloon copy of
  every other drive icon (`kind: "drive"`; the startup disk too while the
  package declares no `startupDisk`), in place of the kind's stock "This is
  a disk icon…". Its label and image stay its own.

**Where it shows.** The icon's label, image, alt text and mask; its balloon
(title the shown name; the `description` in place of the kind's stock copy;
a stored balloon still wins); and desktop type-select, which matches the
shown name. A non-empty `label` beats the override, as for `apps`.

**My Computer** (Windows 98 SE's shell folders, shell32's `CLSID_MyComputer`
and `CLSID_ControlPanel`; `Finder/FinderShellFolders.ts`,
`FinderShellFolderIds.ts`, `FinderShellFolderWindow.tsx`). While the active
package declares `startupDisk` (`classicyFinderShowsMyComputer(packageId?)`,
store-free), opening the startup disk's icon (its double-click, Enter, the
desktop's File ▸ Open, `classicyOpenDesktopIcon`/`classicyIsMyComputerIcon`)
dispatches `ClassicyAppFinderOpenShellFolder { folder: "myComputer" }` in
place of its drive's `ClassicyAppFinderOpenFolder`, and its menu is My
Computer's (`classicyMyComputerContextMenu`: Open, the default under
Explorer's commands, and Properties, System Properties, which is About This
Computer; Alt+Enter and the desktop's Properties open it too). Finder draws
each open shell folder as a window that stands for no path (ids
`finder_my_computer`, `finder_control_panel`): My Computer, titled and drawn
with the override's `name` and `icon`, lists every drive at the tree's root
in its order, by its own name and icon (the Trash is no drive), then a
Control Panel folder (`classicyMyComputerItems`); Control Panel lists Start
▸ Settings ▸ Control Panel's entries (`classicyControlPanelMenuItems`, the
mounted control panels by display name, sorted;
`classicyControlPanelFolderItems`), each opening its panel. Opening a drive
there opens its own window, as before. The icons lie on the icon view's
lattice (`cleanupIcon`) in that order and do not move; a click selects one
(modified clicks as the icon view's under `fileBrowser.keys`), the arrows,
Home and End (under "windows") and type-ahead move the selection, a
double-click or Enter opens; button 2 shows a drive's menu
(`buildDriveContextMenu`, as on the desktop) or Open. The window's menus are
File (Open, Close), Edit (Select All), View (Large Icons) and Help, and its
footer is Explorer's status bar under `finder.commands` "windows" (the
objects, or a lone selected control panel's description, as Control Panel's
status bar shows it, and the zone), else "n items". Windows 98 SE opened
these folders in Web View; Classicy has none, so they show the classic
style's Large Icons, and leave out Printers, Dial-Up Networking and
Scheduled Tasks, which Classicy has none of. `ClassicyAppFinderCloseShellFolder
{ folder }` closes one. Finder's `shellFolders` (the open ones, in open
order) is session state: `sanitizeStateForPersistence` drops it and the
windows' records, the reducer ignores the open action under a package
without the override, and Finder draws none while the active package has
none, so Platinum's and System 7's trees, menus and persisted state never
change.

**What never changes.** The icons' records (`appId`, `appName`, `icon`,
`filePath`), the Trash's path and the drive's, the open actions, analytics
payloads and persisted state.

**The Trash's name everywhere else** (the audit's 1.15; WIG Ch.1
"Consistency", p.2, Ch.10 "Recycle Bin Integration", p.212). `trash.name`
names the Trash on every surface that names it, display only
(`File/ClassicyTrashName.ts`: `CLASSICY_TRASH_NAME` "Trash",
`classicyTrashDisplayName(packageId?)` store-free, `useClassicyTrashName()`
live): the Trash window's title (Finder, `op === CLASSICY_TRASH_PATH`), its
property sheet's name and caption and its items' Location, the Empty item
(`Empty ${name}`, `confirms`, so "Empty Trash…" under the Mac packages and
"Empty Recycle Bin" under Windows 98, its access key B on the Trash icon's
menu under `menu.accessKeys`, shell32.dll's "Empty Recycle &Bin"; Restore's
E was there already) in the Trash icon's menu and every Special menu
(`classicySpecialMenuItems(dispatch, idPrefix, trashName?)`, which reads the
active package itself when no name is given, so the desktop's own call
needs no change), Delete's question (`classicyDeleteConfirmation(fs, paths,
trashName)`: "Are you sure you want to send 'x' to the Recycle Bin?"), the
refusal alerts of a move into or out of it, and the Empty alert
(`ClassicyEmptyTrashAlert`, below). `CLASSICY_TRASH_PATH`, the folder's
stored name and every saved byte keep "Trash".

**Validation.** `ClassicyDesktopIconOverridesSchema`, strict at every level
(only `trash`, `startupDisk` and `drive`; the Trash takes no `icon`, a drive
only a `description`), each `name` under
the `apps` display-name rules, each `icon` an asset source, each
`description` 1–512 characters with no surrounding whitespace. The registry
stores a frozen copy of the validated value, as for `apps`.

**Reading it.** In `ClassicyAppIdentity.ts`, store-free like the rest:

```ts
type ClassicyDesktopSystemIcon = "trash" | "startupDisk" | "drive"

useClassicyDesktopIconIdentity(icon: ClassicyDesktopSystemIcon | undefined, fallback: ClassicyAppIdentity): ClassicyAppIdentity
useClassicyDesktopIconOverrides(): Readonly<ClassicyDesktopIconOverrides>
resolveClassicyDesktopIconIdentity(icon: ClassicyDesktopSystemIcon, fallback: ClassicyAppIdentity, packageId?: string): ClassicyAppIdentity
getClassicyDesktopIconOverrides(packageId?: string): Readonly<ClassicyDesktopIconOverrides>
classicyDesktopIconIdentityFrom(overrides, icon, fallback): ClassicyAppIdentity
CLASSICY_NO_DESKTOP_ICON_OVERRIDES   // the frozen {} of a package with no `desktopIcons`
```

#### Icon dimming

A package's optional `iconDimming` declares how it dims an icon, per pixel;
the core draws the result on a canvas (`ClassicyIconDimming.ts`). Three
surfaces read it: `hiddenApp`, a hidden application's icon in the
Application menu (HIG7 p.127), `disabledItem`, the icon of a
`ClassicyTree` row that cannot be chosen (a `disabled` node: the files a
Save box dims), and `disabledControl`, a disabled bevel or toolbar button's
image (`ClassicyBevelButton`'s `icon` while `disabled`). Each is optional, in
`variants` too. A rule is data, validated at registration:

```ts
iconDimming: {
    hiddenApp: {
        blend: { color: '#FFFFFF', amount: 0.5 }, // each channel halfway to white, rounded down
        bits: 4,                                  // keep 4 bits per channel, widened by repeating them (0x7 -> 0x77)
        palette: ['#FFFFFF', '#FFFFCC', /* … */], // then the nearest entry over all three channels (ties: the earlier)
    },
    variants: { bw: { hiddenApp: null } },        // under a theme's assetVariant; null: no rule
}
```

Only `blend` is required; `bits` defaults to 8 and `palette` to none. A
pixel's alpha is never changed, so the icon keeps its mask.

`disabledControl` may instead be an **emboss** (`ClassicyIconEmbossRule`),
the way Windows draws a disabled control's image (DrawState's
`DSS_DISABLED`; comctl32's `TOOLBAR_DrawMasked`): every pixel that is opaque
(alpha 128 or more) and not pure white becomes the `shadow` color, over the
same pixels one down and right in the `highlight` color, everything else
clear (`embossClassicyIconPixels`). The two colors are theme colors,
addressed as the Colors tab addresses them (`ClassicyThemeColorTarget`),
read from the active theme when the image is drawn
(`classicyIconEmbossColors`, through the asset registry's link to the
store), so the emboss follows the scheme:

```ts
iconDimming: {
    disabledControl: {
        emboss: {
            highlight: { colorKey: 'system', index: 0 }, // ButtonHilight
            shadow: { colorKey: 'system', index: 4 },    // ButtonShadow
        },
    },
}
```

Windows 98 declares exactly that, and only that. A package that declares no
`disabledControl` rule (Platinum, System 7) draws a disabled button's image
as before, dimmed by its stylesheet; one that declares an emboss marks the
image `classicyIconDimmedImage`, and Windows 98's sheet draws it at full
opacity (the base halves a disabled bevel button's image). The dimmed image
is a `data:` URL, cached per source, rule and size for the page (except a failed load, which is drawn again on the next request: a cross-origin icon without CORS fails to load under `crossOrigin = "anonymous"`, and `onerror` carries no reason, so that cannot be told from a network error and is requested again on each dimmed mount; each source logs one `warn`), and the
`<img>` drawing it carries the part class `classicyIconDimmedImage`
(`CLASSICY_ICON_DIMMED_IMAGE_CLASS`), so the package's stylesheet dimming
stands down: write that dimming as the fallback,
`.classicyDesktopMenuAppHidden > p > img:not(.classicyIconDimmedImage)`.
The fallback draws when the package declares no rule (or `null` under the
variant), before the image is ready, and for an icon a canvas cannot read:
**a cross-origin icon served without CORS** fails to load for the canvas (one
that loads but taints it is refused alike), so its pixels
cannot be read (the core loads icons with `crossOrigin = "anonymous"`, so a
cross-origin host that sends CORS headers is read; one that does not fails
that load and is logged once per source at `warn`). This is a browser limit, not a
choice: serve icons from the page's origin, as `data:` URLs, or with CORS.

System 7 and Platinum declare the same `hiddenApp` rule
(`system7IconDimming.ts`, `platinumIconDimming.ts`), and System 7 the same
again for `disabledItem` (`color-dialog-standardfile-save.png`: SimpleText's
dimmed icon, every pixel; null in 1-bit, where its stylesheet's checker
dims the icon, `:where(.classicyTreeNodeLabelHolder).disabled
.classicyTreeNodeIcon:not(.classicyIconDimmedImage)`): blend halfway to white, 4 bits, the Macintosh
8-bit system palette (the 6x6x6 cube, then the red, green, blue and gray
ramps). It reproduces 7.5.5's dimmed Finder icon and 8.1's dimmed Stickies
icon pixel for pixel. System 7's `bw` variant declares none: 1-bit dims
through the 50% checker. Components draw an icon dimmed with
`ClassicyMenuItem.imageDimmed` (the App Switcher sets it on a hidden app's
row); `useClassicyDimmedIconImage(src, dimmed)` and
`resolveClassicyIconDimmingRule(purpose, packageId?, variant?)` are the
hook and the store-free reader.

#### Package hooks

A package's `hooks` are its behavior: what it adds to a component's root
element (`decorate`), and what it does when a component emits an event (`on`):
play a feedback sound, or decorate the root for a moment (Platinum's menu-item
flash). Every wired component calls `useClassicyAppearance` on its root;
feedback sounds and the menu flash live in the package, never in component
code.

```ts
import { playClassicyAppearanceSound, registerClassicyAppearancePackage } from '@classicy/classicy'

registerClassicyAppearancePackage({
    // … id, name, css, defaults, layout (above)
    hooks: {
        decorate: (component, state) =>
            component === 'Button' ? { attrs: { 'data-irix-bevel': state.pressed ? 'in' : 'out' } } : undefined,
        on: {
            Button: {
                press: () => { playClassicyAppearanceSound('ClassicyButtonClickDown') },
                release: (ctx) => {
                    if ((ctx.detail as { input?: string })?.input !== 'keyboard')
                        playClassicyAppearanceSound('ClassicyButtonClickUp')
                },
            },
            MenuItem: {
                press: () => ({ className: 'irixMenuItemBlink' }),  // decorate until…
                release: () => ({}),                                 // …the action runs
            },
        },
    },
})
```

`decorate` must be a pure function of `(component, state)`: its result is
memoized on the component's state classes and the package, so anything else
it reads (the active theme, the store, the time) goes stale until one of
those changes.

**The hook.** `useClassicyAppearance(component, state, ref?)` returns
`{ className, style?, attrs, emit }`:

- `component` is the PascalCase name, a `ClassicyComponentName` (a key of
  `CLASSICY_COMPONENT`); `state` is the object the component passes
  `classicyStateClasses`; `ref` is its root element.
- `className` is the state classes, then the class `decorate()` returned,
  then the class of the last decoration a handler returned. `style` and
  `attrs` are decorate's, then the emitted one's.
- `emit(event, detail?)` runs `hooks.on[component][event]` synchronously
  with `{ component, event, element, state, detail }` (the latest state and
  `ref.current`). Its type (`ClassicyAppearanceEmit`) requires a `dragEnd`
  detail carrying `lost`, and a `release` detail carrying `lost` and
  `canceled` (below); every other event's detail is optional.
- With no package hooks the result is a pure function of `state`
  (`classicyStateClasses(state)`, no `style`, `attrs` `{}`), so a component
  renders exactly as before.

The active package is read without the store (it follows the store's
`Appearance.packageId` through the asset registry's package source), so a
component rendered with a mocked or partial store, or none, resolves to
Platinum.

**The 16 events.** `mount`, `unmount`, `press`, `release`, `click`, `open`,
`close`, `focus`, `blur`, `collapse`, `expand`, `zoom`, `select`, `change`,
`dragStart`, `dragEnd` (`ClassicyAppearanceEvent`, derived from the frozen
`CLASSICY_APPEARANCE_EVENTS` list). Which component emits which, with what
`detail`, is in the table below.

**Decorations.** A handler that returns a decoration (even `{}`) replaces the
emitted one; returning nothing (`void`) keeps it. So `press` can return a
class and `release` can return `{}` to clear it, while a handler that only
plays a sound leaves the decoration alone. Further:

- The emitted decoration belongs to the package whose handler returned it:
  switching packages drops it (switching back does not bring it back).
  Re-registering the same id keeps it.
- `attrs` may only add `data-*` attributes outside `data-classicy-*`
  (compared case-insensitively). Anything else (`id`, `role`, `aria-*`, part
  attributes) is dropped and, in development, reported once per package and
  key.
- Package code never breaks a component. A handler or `decorate()` that
  throws is logged as a `ClassicyAppearance` error and counts as returning
  nothing.
- `mount` is emitted once after the first commit, and `unmount` on unmount,
  with `element: null` (React has detached refs by then). In development
  StrictMode a handler sees `mount`, `unmount`, `mount`.

**Precedence on the root.** Components merge a decoration with their own
attributes and the consumer's passthrough props (§4.0.1):

- **className:** the package's class directly follows the state classes
  (the hook returns them together), and the consumer's `className` comes
  last. The component's own modifier classes sit before or after that pair
  depending on the component (a window's type class and the Slider's
  `classicySliderHighlighted` come before it); class order has no effect on
  the cascade. `MenuItem` keeps its old slot, after the item's own
  `className`.
- **style:** the component's own, then the package's, then the consumer's
  `style`. For `ClassicyWindow`, `ClassicyIcon`, `ClassicyDesktopIcon` and
  `ClassicyControlStrip`, position, geometry and stacking stay the
  component's: the window protects exactly `width`, `height`, `left`,
  `top`, `minWidth` and `minHeight` and drops `zIndex`; a package's
  `transform`, `margin`, `right`, `bottom`, `maxWidth` and the like do apply.
  The control strip's three position custom properties
  (`--classicy-control-strip-bottom`, `--classicy-control-strip-top-inset`
  and `--classicy-control-strip-phase`, `1px` while the strip's origin, its
  left plus its top in viewport pixels, is odd, else the base sheet's `0px`,
  for a package aligning a screen-fixed pattern to the strip: System 7's
  1-bit checker) are its own: a package's style never sets them, in the default position
  included (a consumer `style` still may), but a package's inline
  `bottom`/`left` does apply and beats the SCSS.
- **attrs:** the package's `data-*` first, so the component's own attributes
  always win.

**Sounds.** A handler plays a sprite with
`playClassicyAppearanceSound(sound, { interrupt? })`. It goes through the
emitting component's own sound dispatch (`ClassicySoundPlay`, or
`ClassicySoundPlayInterrupt` with `{ interrupt: true }`), so mute, volume and
the active sound pack apply as for any other sound. It works only inside a
handler; called anywhere else it logs a `ClassicyAppearance` warning and does
nothing.

**`detail.input`.** `"pointer" | "keyboard"` (the `ClassicyAppearanceInput`
type): how the press behind the event was made. It is present only on events a component emits from both a pointer
path and a keyboard path, merged into the detail (or `{ input }` where the
event has no other detail), so a package can react to one path only. Every
user gesture with a keyboard path emits from it. Rules:

- Events from one path only carry no `input`.
- A `change` produced by text entry (Input) or by file selection or drop
  (FileInput) never carries `input`. A context-menu paste or a text drop is
  still text entry.
- It comes from the last press or release: pointer down or up, mouse down
  or up, or a key down other than a bare modifier (Shift, Control, Alt,
  Meta, CapsLock and the like), through five passive capture listeners on
  `document`, installed once per realm by the hook. So a key pressed while
  the mouse is held does not make the release read as keyboard input, and a
  Shift- or Control-click reads as pointer input. A `close` with no press
  behind it reports the latest press. Handlers that only a pointer can reach
  (Placard's mouse down and up, MenuItem's hover) pass `"pointer"` outright.

**`detail.lost`.** Every `dragEnd` and `release` carries `lost: boolean`
(`ClassicyAppearanceDragEnd`, an alias of `ClassicyGestureEnd`) beside its
own fields: `true` when the gesture ended because the pointer stream was
lost (a window `blur`, a `pointercancel`, the page turning hidden), `false`
for a release. A lost
window move or resize, Control Strip drag, icon drag or slider press still
ends where it is, as a release there would, and still emits its one
`dragEnd`; `lost` lets a package tell the two apart, say to skip a drop
sound or animation for a gesture the user never let go of. A file drag's
`lost` is `true` only for a lost stream, so `canceled: true, lost: false` is
Escape or the source unmounting. Every `release` also carries
`canceled: boolean` (`ClassicyAppearanceRelease`), and every mouse `press`
on Button, BevelButton, Placard or RadioInput ends in exactly one
`release`, reported at the next mouseup anywhere (in the capture phase, so
an element that stops it cannot swallow it): released over the control,
`lost: false, canceled: false`; let go elsewhere (dragged off, a held bevel
menu let go over an item or outside, another radio item), `{ input:
"pointer", lost: false, canceled: true }`; lost, `{ input: "pointer",
lost: true, canceled: true }`, since a lost press is canceled as a lost file
drag is (RadioInput adds `itemId` to each). A mouseup over a control
pressed elsewhere still reports a `release` there, `canceled: false`.
A Return or Space press on Button or Placard ends in exactly one `release`
too: at its keyup, `{ input: "keyboard", lost: false, canceled: false }`;
when the window loses focus or the page is hidden first, `{ input:
"keyboard", lost: true, canceled: true }`; when focus moves off the control
first (a script focuses something else, or blurs it), `{ input: "keyboard",
lost: false, canceled: true }`, since the keyup will come, to another
element. A canceled key press's late keyup, if it still reaches the
control, reports nothing and is prevented, so the browser does not click
the control for it (Return clicks on keydown, so its click has already
run). MenuItem releases say `lost: false, canceled: false`. A held
bevel menu's canceled or lost `release` comes first, at the mouseup or the
loss; then the menu's `close`, then (let go over an item, once its flash
ends) the item's action. Platinum's window `dragEnd` sound plays either
way, but a canceled `release`, lost or not, is silent (no button-up click
for a press not let go of over the control, as before it was emitted). A
handler reads them as `(ctx.detail as ClassicyAppearanceRelease).canceled`
and `(ctx.detail as ClassicyAppearanceDragEnd).lost`. Host callbacks fired at
a gesture's end take the same shape as a trailing argument:
`ClassicySplitView`'s `onResizeCommit(sizes, { lost })` and
`ClassicySlider`'s `onCommitFunc(value, { lost })` (`false` on a key
release); a one-argument handler still type-checks.

**Events per component.** The decoration lands on the root listed. "States"
are exactly the state classes the component already emitted; states shown on
inner elements (rows, tab buttons, items) stay there.

| Component | Decoration root | States | Events (detail) |
|---|---|---|---|
| Button | `button.classicyButton` | default, pressed | press `{ input }`, release `{ input, lost, canceled }` (mouse, Return/Space; one per press: let go off the button, or focus leaving it before the keyup, `canceled: true`; lost, `lost: true, canceled: true`), click `{ input }` |
| BevelButton | `button.classicyBevelButton` | disabled, mixed, pressed, checked, open | press, release `{ lost, canceled }` (mouse only, one per press; let go off the button, a held menu let go over an item included, `{ input: "pointer", lost: false, canceled: true }`; lost, `{ input: "pointer", lost: true, canceled: true }`; a hold-trigger press that ends any of these ways before its delay opens nothing), click `{ input }`, open `{ trigger: "click" \| "hold", input }`, close `{ input }` |
| Checkbox | `input.classicyCheckbox` | default, mixed, checked, disabled | change `{ checked, input }` |
| RadioInput | `div.classicyRadioInputGroup` | none (item states stay on `.classicyRadioInputWrapper`) | press `{ itemId }` and release `{ itemId, lost, canceled }` (mouse only, on the input or label, one per press; a press let go off its item, `canceled: true`, or lost, `lost: true, canceled: true`, adds `input: "pointer"`), change `{ itemId, input }` (click, arrow keys) |
| PopUpMenu | `div.classicyPopUpMenu` | disabled, open | open `{ input }`, change `{ value, input }`, close `{ input }` |
| ComboBox | `div.classicyComboBox` | disabled, open (while its list is shown) | open `{ input }` (typing, an arrow key, the arrow button), change `{ value, input }` (a pick from the list), close `{ input }` |
| Input | `input.classicyInput` | none (`isDefault` keeps `classicyInputDefault`) | focus `{ input }`, blur `{ input }`, change `{ value }` (text entry: no `input`) |
| ListBox | `div.classicyListBox` | disabled | select `{ value, selected, input }` (click, Space, arrows, Home/End, type-select; `selected: false` for a Ctrl/⌘-click deselect), focus/blur `{ input }` when focus enters or leaves the list |
| Slider | `input.classicySlider` | disabled (`highlighted` keeps its modifier class) | change `{ value, input }` (drag, click, arrow keys); dragStart `{ value }` and dragEnd `{ value, lost }` bracket every pointer press, a plain track click included (pointer only; one dragEnd per dragStart, even when released outside the input or when the pointer stream is lost: a window `blur`, a `pointercancel`, the page hidden, which also commits the value through `onCommitFunc`, with `lost: true`) |
| Placard | `.classicyPlacard` (`button` when interactive, else `div`) | disabled, pressed (also while its menu is open) | press `{ input }` and release `{ input, lost, canceled }` (mouse, Return/Space; one per press: let go off the placard, or focus leaving it before the keyup, `canceled: true`; lost, `lost: true, canceled: true`), click `{ menu, input }`, open `{ input }`, close `{ input }` |
| Tabs | `div.classicyTabContainer` | none (`selected` stays on `.classicyTabButton`) | press `{ tabId, input }` (mousedown, or the tab an arrow/Home/End key lands on), select `{ tabId, input }` (mouseup, or that key); change `{ scroll: -1 \| 1 }` from the scroll arrows (pointer only: they are not focusable) |
| Disclosure | `div.classicyDisclosure` | none (`open` stays on `.classicyDisclosureInner`) | expand `{ input }`, collapse `{ input }` (click, Enter, Space, ⌘/Ctrl+→/←) |
| Tree | `ul.classicyTree` | none (row states stay on rows) | expand/collapse `{ nodeId, open, input }`, select `{ nodeId, input }` |
| Table | `div.classicyTableContainer` | none (`selected` stays on rows and headers) | select `{ rowId, selected, input }` (⌘A emits nothing); change `{ columnId, desc }` from a sortable header (pointer only: headers are not focusable); dragStart/dragEnd with the detail a cell reports through its context's `emitDrag` (the file browser's list view: a Finder outline drag, below, whose `dragEnd` carries `lost`), pointer only |
| Link | `a.classicyLink` | disabled | click `{ input }` (never while disabled) |
| FileInput | `div.classicyFileInputHolder` | none (`error` stays on `.classicyFileInputMessage`) | change `{ fileName }` for an accepted addition (the button or `addFiles`): the first file only of a batch, nothing on a refusal or removal, no `input` |
| Window | `div.classicyWindow` | collapsed, active, inactive, dragging, expanded (active: a modal or the front window; dragging: the store's `moving`; expanded: the store's `zoomed`) | focus `{ input }` (became focused); collapse/expand `{ input }`, or `{ all: true, input }` once for an Option-click collapse-all; zoom `{ zoomed, input, cause }`; close `{ input }`; dragStart/change `{ kind: "move" \| "resize" }` and dragEnd `{ kind, lost }` from a pointer drag; from a keyboard Move or Size mode (the window registry's `move`, `size`) the same with `input: "keyboard"`, and dragEnd's `canceled` (true for ESC) |
| Alert | `div.classicyAlert` (the body inside the alert's window) | none | open (once per mount); close `{ buttonId, input }` (the button that dismissed it: click, Return, Escape, ⌘.) |
| Menu | the menu's root `<ul>` (its classes come from `navClass`; a submenu is its own Menu) | none | open/close `{ itemId, input }` when its open submenu changes |
| MenuItem | `li.classicyMenuItem` | disabled, open, default (the item's `isDefault`) | press `{ itemId, input }` (a leaf chosen: click or Return), release `{ itemId, input, lost: false, canceled: false }` (that leaf's flash ends), open `{ itemId, input }` (a submenu opened by click or Return), focus `{ itemId, input }`, blur `{ itemId, input }` |
| DesktopIcon | `div.classicyDesktopIcon` | selected, open, dragging | select `{ input }` (a press or click on the icon; the desktop's arrow keys and type-ahead), open `{ input }` (double-click, Enter/Space), dragStart/dragEnd (pointer only): dragStart with no detail and dragEnd `{ lost }` for a positional drag, `{ kind: "file", … }` for a Finder outline drag (below) |
| Icon | `div.classicyIcon` | dragging, selected | select `{ selected }` (a click toggle), open `{ input }` (double-click, Enter/Space; only with an open action), dragStart/dragEnd (pointer only): dragStart with no detail and dragEnd `{ lost }` for a positional drag, `{ kind: "file", … }` for a Finder outline drag (below) |
| Taskbar | `nav.classicyTaskbar` | none (`open` stays on the Start button, the window buttons' states on each button) | none beyond `mount` and `unmount` |
| ControlStrip | `div.classicyControlStrip` | collapsed, dragging | collapse/expand `{ input }` (tab or collapse box, click or keys, a drag on a collapsed tab); dragStart `{ kind: "resize" }` (tab drag) or `{ kind: "move" }` (Control-drag of the collapse box) and dragEnd `{ kind, lost }`, pointer only; a drag whose pointer stream is lost ends where it is, storing that width or position, with its `dragEnd` (`lost: true`) |
| Assistant | `div.classicyAssistant` | none | change `{ page, input }` (pager arrows, ←/→; not for a refused or no-op move) |

Every wired component also emits `mount` and `unmount` (no `input`).

Notes on timing and repeats:

- **`close` timing** (BevelButton, PopUpMenu, ComboBox, Placard): it is
  emitted from a passive effect after the commit that hides the surface, so
  it arrives after paint and after a pick's `change`, about a frame later than
  `open`, which the opening handler emits synchronously. A Menu's `open` and
  `close` both come from a passive effect on its open submenu, a commit
  after the change.
- **`select` is per gesture**, not per change (ListBox, Table, DesktopIcon). A
  repeat re-emits `select { selected: true }` though nothing changed:
  re-clicking the selected row, Space on it, or an arrow, Home or End press at
  a boundary, auto-repeat included. A Shift range selection reports only the
  pivot row.
- **RadioInput `change`** fires on user selection only. A parent that passes a
  new `inputs` array emits nothing.

Window:

- `zoom { zoomed, input, cause }`: `cause` is `"zoom"` (the zoom box, a click
  or a key), `"collapse"` or `"resize"`. Collapse and a resize start fire
  `zoom { zoomed: false }` wherever the zoom sound plays; a package that
  wants only zoom-box toggles filters on `cause === "zoom"`.
- `change { kind }` fires while the pointer moves over the window. A fast
  move whose pointer leaves the window reports no `change` until the pointer
  is back over it.
- A move's `dragStart` arrives at the drag threshold. A resize's arrives on
  mousedown, preceded by `zoom { zoomed: false, cause: "resize" }`. There is
  exactly one `dragEnd` per gesture, released on the window or anywhere on the
  document, or ended by the pointer stream being lost (a window `blur`, a
  `pointercancel`, the page turning hidden; its `dragEnd` says
  `lost: true`). A lost gesture ends where it is, as a release there would:
  the window keeps the position and size it was dragged to, and the store's
  `dragging`/`moving`/`resizing` flags clear.
- `close` means the window's own close box, or a modal's Escape. Closes
  dispatched straight to the store emit no `close`: `useClassicyWindowClose`,
  SimpleText, HyperCard, and any `ClassicyWindowClose` dispatch.

Alert: `open` fires once per mount. Under development StrictMode a package
sees `open, open` with no `close` between, because the effect has no cleanup
to pair it.

Menu and MenuItem:

- A `Menu` decoration lands on the list's `<ul>`. `CLASSICY_COMPONENT.Menu`
  names the root class `classicyMenu`, but the `<ul>` carries the caller's
  `navClass` (`classicyDesktopMenu`, `classicyContextMenu`, or a submenu's
  class) instead.
- Menu `open`/`close`: `input` is how the submenu was opened (a hover is
  `"pointer"`), and that open's input also tags the close it causes. A close
  by the menus closing reads the last press.
- MenuItem `focus` is emitted for the item's own keyboard focus, or a pointer
  hover over the item or its own content (not over a submenu's items). It may
  repeat while hovered and is not paired one to one with `blur`, which is
  emitted when the item's own focus leaves or the pointer leaves the item.
- MenuItem `release` is emitted once, when this item's own flash ends: an
  `animationend` of any name on the item itself, or the 400 ms fallback,
  whichever comes first. Then the item's action runs, exactly once.
- A divider is not a MenuItem: it emits nothing and is not decorated.

DesktopIcon and Icon:

- DesktopIcon `select` is emitted when a gesture changes the selection to
  this icon (it becomes selected, or a multiple selection collapses to it),
  once per gesture: a press or click on the icon (`input` from that press),
  or a key press that selects it (the desktop's arrow keys and type-ahead,
  `input: "keyboard"`), which the icon reports after the selection commits:
  the desktop marks the id it selects, and the icon reports only a marked
  change, never inferring it from the last key. A click that re-selects an
  icon an arrow key deselected mid-press reports again. A click on the icon
  that already is the whole selection emits nothing, so a double-click is
  `select, …, open`. A selection rectangle and a selection set in code emit
  nothing, even right after a key press; the `selected` state class is
  authoritative.
- Icon `select { selected }` is emitted only by a click toggle. Selection
  set programmatically (after a positional or file drag) emits nothing; the
  `selected` state class is authoritative.
- `dragStart` (no detail) and `dragEnd { lost }` bracket every pointer
  press that can move the icon itself, a plain click included, mirroring
  the `dragging` state (as on the Slider). Finder outline drags (file-backed desktop icons,
  `ClassicyIcon` with `onFileDrag`) emit `{ kind: "file" }` events instead, as
  described next, and the `dragging` class stays off for them: the outline
  moves, not the icon.

Finder outline drags (`startClassicyFileDrag`): a file-backed desktop icon
(DesktopIcon), an icon in a file browser's icon view (Icon) and a row in its
list view (Table, through the cell's `emitDrag`) emit them through their own
emitter:

- `dragStart { kind: "file" }`, once, when the pointer has traveled
  `CLASSICY_FILE_DRAG_THRESHOLD` (4 px) and the outline appears. A press that
  never travels that far is a click and emits no drag event.
- `dragEnd { kind: "file", dropped, canceled, lost }`, exactly once per
  `dragStart`, after the outline is removed and before the move is made:
  `{ dropped: true, canceled: false, lost: false }` for a release over a
  drop target (the move may still be refused: a locked item, the same
  folder), `{ dropped: false, canceled: false, lost: false }` for a release
  over nothing (or over a window that refuses drops),
  `{ dropped: false, canceled: true, lost: true }` for the pointer stream
  being lost (a window `blur`, a `pointercancel`, the page turning hidden),
  and `{ dropped: false, canceled: true, lost: false }` for Escape or for
  the source unmounting mid-drag (a Finder window closing, a folder view
  switching). A canceled drag's outline and drop-target highlight are
  removed, nothing is dropped, and the `dragEnd` arrives before the
  source's `unmount`. A lost stream also abandons a press that has not
  dragged yet, with no event.
- The detail is exactly those fields. It never carries the dragged items'
  paths or names, how many there are, the drop target or the pointer, so a
  package learns no more of the user's data than from a window or icon
  drag. Pointer only, so no `input`.

`startClassicyFileDrag` reports the same moments to any caller through
optional `onStart()` and `onEnd({ dropped, canceled, lost })` callbacks
(a `ClassicyFileDragEnd`); a drag the caller abandons (the function it
returns) after `onStart` ends as canceled, not lost, which is how each
source ends its drag when it unmounts (it keeps that function and calls it
from a layout-effect cleanup). An `onEnd` that throws is logged
(`classicyLog`, subsystem `ClassicyFileDrag`) and the drop still happens.

**Platinum's hooks.** `platinumAppearanceHooks`
(`packages/appearance/platinum/src/hooks.ts`, exported by Platinum's own index, not by
`@classicy/classicy`) holds Platinum's feedback
sounds and its menu-item flash. It is the very object Platinum registers, so
it is deeply frozen and read-only to the type checker; a package that builds
on it composes a new object:
`on: { ...platinumAppearanceHooks.on, Button: { ...platinumAppearanceHooks.on?.Button, press } }`. They play for exactly the causes and inputs
that played them before the sounds moved out of the components. Sprite names
are `ClassicySoundSpriteId`s, so a misspelled sprite fails the type check.

| Component | Event | Platinum |
|---|---|---|
| Button | press / release | `ClassicyButtonClickDown` / `ClassicyButtonClickUp` (mouse and Return/Space) |
| BevelButton | press / release | `ClassicyButtonClickDown` / `ClassicyButtonClickUp` (mouse only, as emitted) |
| BevelButton | open | `ClassicyMenuOpen` |
| Placard | press / release | `ClassicyButtonClickDown` / `ClassicyButtonClickUp`, pointer only (Return/Space are silent) |
| RadioInput | press / release | `ClassicyInputRadioClickDown` / `ClassicyInputRadioClickUp` |
| Tabs | press | `ClassicyTabClickDown`, pointer only |
| Tabs | select | `ClassicyTabClickUp` (mouseup, and the tab an arrow, Home or End lands on) |
| Tabs | change | `ClassicyTabClickUp` (the scroll arrows) |
| Assistant | change | `ClassicyTabClickUp` |
| Window | focus | `ClassicyWindowFocus` |
| Window | collapse / expand | `ClassicyWindowCollapse` / `ClassicyWindowExpand` |
| Window | zoom | `ClassicyWindowZoomMaximize` when `zoomed`, else `ClassicyWindowZoomMinimize` (any `cause`) |
| Window | close | `ClassicyWindowClose` |
| Window | dragStart | `ClassicyWindowMoveIdle` for a move; a resize start is silent |
| Window | change | `ClassicyWindowMoveMoving` for a move |
| Window | dragEnd | `ClassicyWindowMoveStop`, as an interrupt |
| MenuItem | press | `ClassicyMenuItemClick`, and returns `{ className: "classicyMenuItemFlash" }` (the flash) |
| MenuItem | release | returns `{}`: clears the flash |
| MenuItem | open / focus | `ClassicyMenuOpen` / `ClassicyMenuItemHover` |

Everything else is unmapped (silent): MenuItem `blur` (no pack has a blur
sprite), the Menu list's own `open`/`close` (a submenu opened by hover was
silent before too), Placard `click`/`open`/`close`, RadioInput `change`, and
every event the table above does not list. The flash class and its keyframes
(`classicyMenuItemFlashKeyframes`) are in Platinum's `_Menu.scss`, in
`classicy.package`.

Behavior that follows from the move:

- **A component with no package hooks is silent.** A component rendered while
  only `CLASSICY_FALLBACK_APPEARANCE_PACKAGE` applies (no package registered:
  a lone-component test that never imports `@classicy/appearance-platinum`, or a host
  that never loads Platinum), or under a package whose hooks map nothing,
  plays no feedback sounds. Rendering `ClassicyDesktop` does not register
  Platinum: import it (in the repo's tests, `@/__tests__/withPlatinum`).
- **A menu with no package flash does not flash.** Under a package whose
  MenuItem `press` returns no decoration (or with no package hooks), a chosen
  item gets no flash class. In a body-level portal outside every
  `.classicyDesktop`, Platinum's class is set but no package CSS animates it.
  Either way the item's action runs, once, through the 400 ms fallback.
- **Error beeps and the boot sound stay in Classicy.** `ClassicySoundPlayError`
  (Window, Alert, Assistant) follows the alert sound preference, and the
  startup screen plays `ClassicyBoot`; both are behavior, not look, and no
  package can change them.

Storybook shows the hook surface: every wired component's
**AppearanceHooks** story renders it under the `storybook-probe` package
(`storybook/.storybook/ClassicyAppearanceProbe.tsx`), which the probe
registers on mount and unregisters on unmount, so no other story (the
Appearance Manager's Packages tab included) lists it. Platinum's CSS is off
there, every decorated root is outlined, and every event is logged in the
Actions panel. Under the probe the structure holds (the window control
boxes keep their size and their `::before`/`::after` layers, the menu
dividers their full width; story 0088-sz9), and package-owned art and glyphs
(the stripes, glyphs and arrows, the tab outline, the placard ▾, the menu
check) are absent by design: they are Platinum's look, not the component's
(ruling E23).

#### System 7

`@classicy/appearance-system7` (`packages/appearance/system7/`) is the second
Appearance Package: System 7.5 in black and white and in color. It is built
the way a third-party package would be (it reaches the core only as
`@classicy/classicy`; `System7SourceImports.test.ts`), and it is the worked
example of the capabilities 3.5 added for it. Install and import it like
Platinum (§1); its README lists what it ships.

- **Themes.** `system7` ("System 7", the package's defaults: every color
  black or white, `assetVariant: "bw"`, `dither.tileSize: 2`) and
  `system7-color` ("System 7 Color": the Standard window colors from System
  7.5's `wctb`/`cctb` tables, no variant, `dither.tileSize: 0`). Both set
  `sound.pack: "system7"` and the optional knobs `menuBar.bandHeight: 20`
  and `uiText.smallFontSize: 9` (9 px small text, System 7's small size;
  "Package knob families"). Layout: grow box bottom right, menu bar on the
  screen, icon grid from the top right, and `window.centering:
  "wholePixel"`, so a centered alert or dialog lands on whole pixels.
- **Per-theme variants** (§5). Icons and system art register a color base
  tree and a `bw` variant tree under `system7`; the 1-bit theme selects
  `bw`, and a key the variant lacks falls back to the base. Cursors are one
  set for both themes, with hotspots (`{ src, hotspot }`, §5 "CSS
  variables").
- **Standard File, the Application menu, the list view** (story 0214-c61,
  the 7.5.5 captures). Layout `fileDialog: { frame: "fixed", navigation:
  "flat", saveName: "selected" }` and the `fileDialog` knobs (`width`,
  `height`; `popUpLeft`/`Top`/`Width`,
  `volumeLeft`/`Top`/`Gap`/`LineHeight`/`IconDrop`/`Condense` (the disk's
  name condensed a pixel a character, as Standard File draws it),
  `listLeft`/`Top`/`Width`/`Height`,
  `buttonsLeft`, `buttonWidth`, `ejectTop`, `desktopTop`, `dividerTop`,
  `dividerWidth`, `cancelTop`, `openTop`, `filterLeft`/`Top`, the list's
  `listRowHeight`/`listRowInset`/`listIconGap`, the pop-up's `popUpTail`
  (5: six pixels from the name's ink to the triangle) and
  `popUpContentDrop` (1: its icon and name a row lower than a plain
  pop-up's), and the Save box's `save*` counterparts with `saveNew*`,
  `newGlyphGap`/`newGlyphRaise`: px from the inside of the box's inner
  line) place Standard File's parts (`_FileDialog.scss`; the folder pop-up
  centered over the list with an odd pixel of room on its right, as 7.5
  rounds it); a folder row draws Standard File's own folder
  (`fileDialogFolderIcon`, two rows higher than the Finder's), and a file
  a Save box dims has its icon dimmed too (`iconDimming.disabledItem`); the
  Save box opens with its default name selected, the field's whole line
  highlighted (its `selected` state); the
  Application menu's title is the front app's small icon alone
  (`menuBar.switcherTitleStart`/`End` 9, `menuBar.endInset` 6), inverted
  while open in 1-bit (`menuBar.titleArtInvert`), its menu right-aligned
  under it, a hidden application's icon dimmed (the checker in 1-bit; in
  color by the package's `iconDimming` rule, §8 "Icon dimming", with
  `menuItem.hiddenIconOpacity`/`hiddenIconOpacityScale` as the fallback
  opacity; Platinum declares the same rule, its fallback 0.46 opacity); list rows are white, 18 px apart
  (`fileBrowserList.rowPadding` 1, no row lines), each row's parts placed
  by System 7's own `fileBrowserList` knobs, read only by its stylesheet
  (`disclosureWidth` 15 and `disclosureTop` 4, the triangle's gutter;
  `iconStart` 7 and `iconEnd` 10, either side of the icon), the name in the
  desktop label's 12-row box (`iconLabel.height`, `textTop`, `pad`); its
  column titles sit above the list, over the window's vertical bar (layout
  `fileBrowser.listColumnTitles: "aboveList"`), in a white band
  `headerStrip.height` tall over the double rule the window header gives up,
  the sorted one underlined with no triangle, the name column's
  `fileBrowserList.titleInset` (1) into the names' boxes and every title
  `headerStrip.titleDrop` (1) below the band's middle. The underline is a
  box, not a `text-decoration`, so no engine's underline metrics move it:
  `headerStrip.underline` (1) thick, `headerStrip.underlineTop` (12) below
  the top of its title's line box, which is the header strip's height. A
  list with nothing scrolling above it to hold the titles (a modal's
  contents) draws them the same way in its own header row; small text is
  Geneva (`typography.uiSmall`).
- **The desktop and the menu bar** (story 0216-1im). The desktop icons sit
  on 7.5's rows (the optional knobs `desktopIconGrid.rowGap: 20` and
  `top: 28`, "Package knob families"); the screen's bottom corners are
  rounded in black like its top ones, by a layer over the desktop (above
  windows, menus and the Control Strip, under the startup screen, no
  pointer events); the Help title's box overlaps the Application title's by
  `menuBar.titleOverlap`, as the application's titles overlap; the clock
  drops the core's margin after it and pads its end by `menuBar.clockEnd`
  (1), so its last ink sits two pixels before Help's box. A keyboard-current
  menu item is inverted, as a tracked one, with no focus ring. A pull-down
  with no room on the right (the Help menu, at the bar's right end) hangs
  with its frame's right edge on its title's right edge, as 7.5's does
  (§4.5 "Where menus open": the core flips it, `classicySubMenuFlipLeft`,
  and the package's own rule places it, `right: 0`).
- **Dimmed controls, group boxes, lists** (story 0218-ll9, the 7.5
  captures). Dimmed, a checkbox's frame and a radio button's circle stay
  black (only the mark and the label dim); a pop-up's frame, shadow and
  triangle are masks over the package's dimmed pattern (`dimmed-pattern()`
  in `src/styles/_pixel.scss`: black where x + y is odd from the window's
  content origin, at both depths, as Memory's 1-bit and color captures
  draw Apple's dimmed pop-up), and its text goes through the same black
  checker (`dimmed-checker`); a slider
  loses its channel's checker band and goes through a 2 x 2 checker in
  black at both depths. The primary group box's dots are one checker on a
  `::before` layer masked to the frame's ring,
  and its title (the primary kind's only, `.classicyControlGroupFieldsetPrimary >
  .classicyControlGroupLegend`) drops the leading `groupBox.titlePad`, moved on by
  as much; the secondary, solid kind keeps the pad on both sides.
  A list row's text is lifted `listBox.textLift` (1) above centered.
- **Dither phase** (story 0219-c62). Every pattern a part is dimmed or
  dotted with lies from the window's content origin (outside a window, the
  desktop's corner, the screen's), as 7.5 laid them from the window's port,
  so a part keeps the window's phase wherever it and its window sit. Its
  layout declares `patternOrigin: { ControlGroup, PopUpMenu, Separator,
  Slider: "window" }` and names by selector in `patternOrigin.elements`
  every other element its stylesheet dims through the core's dither or a
  pattern of its own (dimmed labels, links, menu titles and items, field
  text, list rows, push buttons and their default ring, bevel buttons,
  little arrows, the hidden application's menu icon, Standard File's
  divider; `system7.css.test.ts` pins that every rule reading the origin
  reads it on a published element). QuickDraw's arithmetic gives two phases
  from the origin (`_pixel.scss`, `$dim-x`/`$dim-y` and `$rule-x`/`$rule-y`):
  the standard gray pen inks where x + y is even, so a dotted rule (the
  Views and Sound panels' group boxes, Date & Time's and Standard File's
  separators, the menus' dividers) is even, and dimming by erasing through
  the gray leaves the ink where it is odd, so a dimmed part (Memory's
  pop-up and slider, Clock Options' and Standard File's dimmed text, the
  menus' dimmed titles, items and hidden icon, the Chooser's dimmed OK ring,
  ports of both parities) is odd; a dimmed pop-up is the black checker in
  color too (Memory; Clock Options' gray pop-ups are its own drawing).
  The captures that differ draw by position, not
  through the pen: dots laid from a part's own start (Memory's y 115
  separator, the Chooser's color divider, Clock Options' group boxes) or a
  frame drawn with the pen rather than dimmed (Clock Options' dimmed pop-up
  frames and menu-bar Finder icon). A dimmed mixed checkbox's dash takes the
  dimmed phase; a dimmed checked checkbox's X keeps its checker at the
  box's corner: HIG p.207 dots both diagonals, which no fixed phase can, and
  no capture shows one. The scroll tracks' dots keep the window's phase too
  (`scrollBar.patternOrigin`).
- **Small icons** (§5). Exported icons are `{ src, small }` leaves: the 32 px
  image, and the 16 px one where System 7 had both sizes.
- **Alert sounds** (§10). The `system7` pack declares six `alerts` (Droplet,
  Indigo, Quack, Simple Beep, Sosumi, Wild Eep) with `defaultAlert:
  "ClassicyAlertSimpleBeep"`, so the Sound tab lists those six under System 7.
  Simple Beep is rendered from its square-wave synthesizer commands in the
  waveform the 7.5.5 Sound Manager was recorded playing (an 8-bit square),
  8-bit at 22,050 Hz.
- **Dither vocabulary** ("Dither vocabulary", below): dimmed menu items,
  labels and controls, and menu dividers, through
  `@classicy/classicy/scss/dither`, in a dedicated dim ink
  (`--color-theme-06`: black in the 1-bit theme, gray in color).
- **Scroll bars** (§4.0.1): it draws `ClassicyScrollArea`'s parts, and fixes
  the scroll box's length (equal `min-*`/`max-*` lengths along the bar). Its
  layout declares `scrollBar.thumbDrag: "onRelease"`: a dragged box stays
  put while its outline follows the pointer (a black ring under the
  track's dots, matching `*-scrollbox-dragging.png`), snapping back past
  `scrollBar.snapBack` (24 px past the bar's own pixels on any side, as
  7.5.5's scroll bars were measured; HIG p.165 gives "a little more than
  the width of the scroll box"), `scrollBar.fitsBars: "shown"`: document windows and
  list boxes keep their bars, hollow, while the content fits (HIG p.160),
  and `scrollBar.patternOrigin: "window"`: the track's 25% dots are laid
  from the window's content origin, the same phase in every window
  wherever it lies, as the 7.5 captures draw them.
- **Title bars.** The title and its gap in the stripes are centered on the
  whole bar whatever boxes it has (a window with a close box and no zoom
  box included, as Find File and the control panels are), an odd pixel of
  room going to the right, as 7.5 rounds it.
- **Dialog knobs.** `dialog.alertMaxWidth` 324 (SimpleText's save-changes
  alert, 370 px outside, its message wrapped as 7.5 wraps it),
  `button.minWidth` 60 (SimpleText's Save and Cancel), a push button's
  label centered as QuickDraw centered it (an odd pixel of room on its
  right: `pushButton.labelShift` 0.5 moves half a pixel of the spacing
  class's left padding to the right, the sum and so a label-sized button's
  width unchanged, so a plain label and one wrapped in an inline,
  inline-block or block child are placed alike; a host that sets its own
  padding gets it exactly), and an alert's label and message on one 16 px
  pitch.
- **Alerts** (HIG p.201). The buttons that are neither the default nor
  Cancel (Don't Save) go first, by `order: -1` on `[data-classicy-role=
  other]`, the first `alertLayout.otherButtonInset` (73 px) from the inner
  line, under the message text, and the last takes the free room, so Cancel
  and the default button stay at the lower right, apart from it. A help
  button (System 7's alerts had none) is kept, pinned at the far left
  (`order: -2`); beside a Don't Save it takes no room and Don't Save follows
  it, keyed on the button row's `classicyAlertButtonsHaveHelp` and
  `classicyAlertButtonsHaveOther`, which `ClassicyAlert` sets from its
  buttons (no `:has()`, so Firefox 113 and later).
- **No `:has()` for a look Firefox 113–120 needs.** The chosen tab (its
  wrapper's `selected`), an Application or Apple menu item's 18 px row and
  the open 1-bit Apple and Help titles' inversion (`classicyMenuItemHasImage`,
  which `ClassicyMenu` sets on an item whose title holds an image, from
  `icon` or `image`), the dimmed little arrows' frame (`classicyLittleArrows`
  `disabled`) and the pressed radio button (the input draws the two-pixel
  ring over the wrapper's circle on its own `:active`, under the mark it
  shows unpressed) are keyed on plain classes. The only `:has()` rules left
  in System 7's sheet are the window menu bar's and the menu bar's, each a
  twin of a plain rule (`ClassicyBrowserFloor.repo.test.ts` holds every
  compiled sheet to that).
- **Dialogs.** The modal double frame (HIG p.190), with no title bar on a
  fixed modal, and a `dialogFrame.inset` (13 px, HIG p.196) on every modal's
  inner area except one marked `classicyWindowContentsSelfPadded` (§4.1),
  whose content pads itself: alerts, the input and keyboard-equivalent
  dialogs and dialog-layout forms. Keyed on the class, not `:has()`, so
  Firefox 113–120 gives them one inset too.
- **Small structural hooks**: `classicyWindowModalFixed` (a fixed modal has
  no title bar; the FixedModal story is a `modal movable={false}` window,
  Standard File's Open dialog, so it neither beeps nor takes the error
  scrim), the pop-up's `open` state (the triangle hides and the label
  inverts while the menu is open) and the `helpMenuTitle` art (the Help menu
  is System 7's balloon glyph).
- **Hooks**: `system7AppearanceHooks` decorates a pressed menu item with
  `classicyMenuItemFlash` and an inline `animationIterationCount: 3` (the
  blink: three cycles of 40 ms back to black on white and 40 ms inverted,
  240 ms in all, System 7's default count, General Controls' Menu Blinking)
  and plays no sound: System 7 had no interface feedback sounds.
- **Screen savers.** Platinum's twelve, offered under both packages
  (`packages: ["platinum", "system7"]`), Bouncing Ball by default (§11).
- **Tabs.** System 7.5 had no tab control; System 7's tabs are drawn from
  its own vocabulary (1 px black lines on white), not copied from an
  original.

**The Platinum boundary.** The saver source stays in Platinum's
`src/screenSavers/`. The design's rule, "the only Platinum path System 7 may
import is the saver registration module", covers that module and its SCSS
index together: System 7's `src/index.ts` imports
`../../platinum/src/screenSavers/platinumScreenSavers` (for its side effect;
nothing of it is re-exported, so System 7's declarations never reference
Platinum's files), and its `src/styles/_screenSavers.scss` loads
`screenSavers/_platinumScreenSavers.scss`, the index that lists the twelve
saver partials once, then adds System 7's own reduced-motion pause rule.
Nothing else of Platinum's is reachable: not its mixins, its hooks, its logo
registry module on its own, a saver partial on its own, or
`pkg:@classicy/appearance-platinum/scss/*`; `System7SourceImports.test.ts`
pins both halves. Because the partials ship in neither tarball,
`@classicy/appearance-system7/scss/system7` is not for host compilation; the
sheet ships compiled.

**Beside Platinum.** A host may load both. Both bundles evaluate the saver
registration module, so the twelve ids register twice with equal
definitions (the registry replaces each in place), and the Logo saver's
image registry keeps its state on `globalThis`
(`Symbol.for("@classicy/screen-saver-logos@1")`), so both copies share one
list, and one record of the stock logos whose missing icon was logged, so
each warning shows once. Mixing versions of the two Appearance Packages is unsupported: an
older Platinum can re-register the savers under `platinum` only, or keep its
own logo registry, which then diverges from System 7's.

#### Windows 98

`@classicy/appearance-windows98` (`packages/appearance/windows98/`) is the
third Appearance Package: Windows 95 and 98, as 98.css, os-gui and React95
re-create them, and, through its layout, the Windows 95/98 shell (plan
0020-w98): a taskbar where Mac OS draws its menu bar and Control Strip,
and a menu bar in each window. It is built as a third-party
package would be (it reaches the core only as `@classicy/classicy`, and
nothing of Platinum's or System 7's; `Windows98SourceImports.test.ts`). It
registers Windows 98 Second Edition's own icons and system art, read from
the Windows 98 SE CD (`docs/windows98-asset-inventory.md` maps every key to
its resource), its cursors (USER.EXE's), its interface font (98.css's
recreation of MS Sans Serif, CC BY-SA 3.0), Windows 98's names for the
bundled apps, the Trash and the startup disk, its wallpapers and desktop
patterns, and its screen savers; the glyphs Windows drew in the scheme's
colors stay pixel art drawn from theme tokens. Install and import it like Platinum (§1); its
README lists what it ships and every asset's source.

- **Themes.** Thirty-four, every one `package: "windows98"`, `sound.pack:
  "windows98"`, no `assetVariant`, `dither.tileSize: 0`: the thirty-three
  color schemes of Windows 98 Second Edition's Display control panel, each
  read from the scheme its `SHELL2.INF` writes (`[schemes.reg]`, under
  `HKCU\Control Panel\Appearance\Schemes`: a NONCLIENTMETRICS, the icon
  font and 29 COLORREFs), named exactly as Windows 98 names them, and
  `windows95` ("Windows 95"). The order is the Display control panel's
  (a sorted combo box) after `windows98` ("Windows Standard", the defaults)
  and `windows95`: Brick, Desert, Eggplant, the twelve High Contrast schemes
  (`windows98HighContrast1`, `…1Large`, `…1ExtraLarge`, the same for `2`,
  `Black` and `White`), Lilac, Lilac (large), Maple, Marine (high color),
  Plum (high color), Pumpkin (large), Rainy Day, Red, White, and Blue (VGA),
  Rose, Rose (large), Slate, Spruce, Storm (VGA), Teal (VGA), Wheat, Windows
  Standard (extra large) (`windows98ExtraLarge`) and (large)
  (`windows98Large`); every id 3.7 shipped is kept, so a saved choice still
  resolves. Each scheme maps its colors as Windows draws them: `system`
  ButtonHilight, ButtonLight, ButtonFace, the mid gray between ButtonFace
  and ButtonShadow, ButtonShadow, the one between ButtonShadow and
  ButtonDkShadow, ButtonDkShadow; `window.document` Window, `black`
  WindowText, `window.border` and `outline` WindowFrame, `highlight`
  Hilight (its tints and shades in `theme`), `window.title` TitleText,
  `desktop.backgroundColor` Background; the rest in the package colors
  (below). The named schemes' captions are flat, as the INF stores them;
  Windows Standard and its two sizes keep USER's built-in 0 0 128 → 16 132
  208 and 128 128 128 → 181 181 181 gradients, which a fresh Windows 98
  draws. Windows 95 keeps the palette it shipped with (Windows Standard's
  with ButtonLight on the face, flat captions) and takes Windows Standard's
  metrics and fonts. The metrics are the scheme's: `window.scrollbarSize`
  (iScrollWidth), `window.titleBarHeight` (iCaptionHeight),
  `titleBar.buttonWidth`/`buttonHeight` (SM_CXSIZE − 2 by SM_CYSIZE − 4,
  Wine's caption buttons), `window.utilityTitleBarHeight`
  (iSmCaptionHeight), `menuBar.titleHeight` (iMenuHeight), `sizingBorder.width`
  (iBorderWidth) and `sizingBorder.frame` (SM_CXFRAME, 3 plus it, which the
  stylesheet sets as each window's `--window-frame-inset`, so the frame's
  padding, edges, grip, drag band, keyboard sizing and the taskbar's
  Cascade step follow it), `titleBar.markUnit` (2 in a caption button 24
  or more tall, where the marks are drawn at twice their size, else 1),
  `titleBar.gap` (1: SM_CYCAPTION's last row) and `utilityTitleBar`'s
  11 x 11 tool-window Close in every scheme (Wine's `draw_close_button`);
  the fonts the scheme's caption, small caption, menu,
  message box and icon fonts (`typography.families`, "Package font
  families"; the icon font's size `desktop.iconFontSize`): Arial and Times
  New Roman where Windows 98 names them; MS Sans Serif, a bitmap face, at
  the size GDI draws it (the largest of its 11, 13, 16, 18, 24 and 32 px
  faces at or under the request, 11 for any smaller), the pixel face named
  first only at 11 px, its one cut. The UI font stays 11 px MS Sans Serif in
  every scheme (`"Pixelated MS Sans Serif"`, the package's own face, then MS
  Sans Serif, Microsoft Sans Serif, Tahoma, Arial; Fixedsys, Lucida Console,
  Courier New for monospaced text, which the host supplies): a dialog's font is its template's, not the scheme's. The desktop
  labels are white, black on High Contrast White's white desktop.
- **Color families** ("Package color families"): `titleBar` (`active`,
  `activeGradient`, `inactive`, `inactiveGradient`, `text`, `inactiveText`:
  ActiveTitle, GradientActiveTitle, InactiveTitle, GradientInactiveTitle,
  TitleText, InactiveTitleText), `selection` (`text`: HilightText),
  `tooltip` (`face`, `text`: InfoWindow, InfoText, each scheme's own: Brick's
  dark red on its pale face, Plum's, Marine's), `desktop` (`text`: the
  desktop labels'), `text` (`button`, `gray`: ButtonText, the ink of buttons,
  menus, tabs and arrows, and GrayText, disabled text; High Contrast #1's
  ButtonText is white beside its yellow WindowText, every High Contrast
  GrayText green), `scrollBar` (`track`: Scrollbar), `sizingBorder`
  (`active`, `inactive`: ActiveBorder and InactiveBorder, High Contrast
  Black's yellow and green), `startMenu` (`banner`, `bannerGradient`,
  `bannerText`: the Start menu banner's blue, navy and white, the same in
  every theme, as Windows 98 SE's banner bitmap, explorer.exe bitmap 157,
  was under every scheme), the Windows colors no palette slot holds,
  editable in the Colors tab. Every stylesheet read carries a `--color-*`
  fallback. A disabled control's glyph (DFCS_INACTIVE) and a disabled
  button's label (DSS_DISABLED) are embossed in ButtonShadow, not GrayText.
- **Knob families** ("Package knob families"): `pixel` (`unit`, the
  pixel-art grid), `titleBar` (button width and height, the gap before
  Close, the end, icon and text insets, the gap below), `pushButton`,
  `checkbox`, `radio`, `popUp`, `field` (`height`, every single-line field's,
  21: Windows' edit and combo box height, plus the text's padding),
  `tabControl` (`height`, a tab's, 21; the radius, lift and padding),
  `progressBar` (block width and gap, the stripe, the inset), `tooltip` (`paddingX`, `paddingY` and `pointerOffset`, 20: a ToolTip at the pointer stands that far under its hot spot; `shadow`, 6: how far right and down What's This?'s pop-up casts its shadow, Figure 12.3),
  `menuItem`, `menuBar` (`titleHeight`, 18: a window menu bar's titles,
  which the band draws under a row of ButtonFace, 19 px in all, as Wine's
  `calc_menu_bar_size` and `NC_DoNCPaint` lay out a menu bar: `SM_CYMENU`;
  the titles in the scheme's menu font and MenuText; the core's derived
  `--window-menu-bar-height` is 21, and a host's
  `--classicy-window-menu-bar-height` still wins), `taskbar` (the
  taskbar's sizes, which only the package's stylesheet reads, the core's
  band being the bar's measured height: `height` 28, `buttonHeight` 22,
  SM_CYSIZE 18 plus two edges, the Start button, the window buttons and
  the status area 2 px under the bar's two-row edge and 2 px above its
  bottom; `startButtonWidth` 54, the Start button's least width;
  `startGap` 4, SM_CXSIZEFRAME, before the window buttons, where ReactOS's
  explorer places the task band; `buttonMaxWidth` 160, SM_CXMINIMIZED, and
  `buttonMinWidth` 22, SM_CXSIZE plus two edges, a window button's widest
  and narrowest, `buttonGap` 3, comctl32's BUTTON_SPACINGX, between them
  (ReactOS `UpdateButtonsSize`); `buttonPaddingX` 3 and `iconGap` 3, a
  button's icon from its left side and from its label; `trayIconSize` 16
  and `trayIconPitch` 20, the status area's icons and their cells, two
  pixels each side as explorer's `ICON_BORDER` has them; `trayPaddingX` 3,
  inside the status area's ends; `clockPaddingX` 5, ReactOS's
  `TRAY_CLOCK_WND_SPACING_X`; the pitch and padding read from Figure
  10.2, the rest from Wine and ReactOS; `quickLaunchButtonWidth` 23, a
  Quick Launch button, a 16-pixel icon and comctl32's toolbar padding
  `DEFPAD_CX` 7; `gripperWidth` 3, `gripperInset` 2 and `gripperGap` 4, a
  band's gripper as comctl32's rebar draws it (`GRIPPER_WIDTH`,
  `REBAR_PRE_GRIPPER`, also its inset from the row's top and bottom, and
  `REBAR_ALWAYS_SPACE`); `bandEndGap` 4, `REBAR_POST_CHILD`, after Quick
  Launch's last button; the window buttons' up/down control is
  `--window-scrollbar-size` wide, SM_CXVSCROLL), `startMenu` (the Start menu's
  sizes, which only the package's stylesheet reads: `bannerWidth` 21, the
  banner bitmap's width; `bannerFontSize` 18, its letters' 10-pixel x-height
  and 13-pixel ascenders; `bannerInset` 5, the text's start above the
  banner's foot; `itemHeight` 32 and `iconSize` 32, the first level's rows
  and their large icons; `iconInset` 2 and `iconGap` 4, an icon from the
  banner and from its label), `shellDialog` (the shell's Shut Down, Run and
  Log Off dialogs, plan 0020-w98 E2, which only the package's stylesheet
  reads: Windows 98 SE's shell32 templates 1065, 1003 and 1071 in dialog
  units at MS Sans Serif 8, a horizontal unit 1.5 px and a vertical one
  1.625, MulDiv-rounded: `shutDownWidth` 317, `runWidth` 341 and
  `logOffWidth` 282, 211, 227 and 188 units; `top` 7, the icon and the text
  at y 11 units (18 px) below the dialog margin; `shutDownBodyGap` 14 and
  `runBodyGap` 11, the text at x 38 and 36 units beside the 32 px icon;
  `promptGap` 13, `optionHeight` 16 and `optionGap` 3, Shut Down's choices
  from y 27 units, ten units tall twelve apart; `shutDownButtonsGap` 18,
  `shutDownButtonsInset` 48, `shutDownButtonWidth` 78 and `shutDownBottom`
  8, OK and Cancel 52 units wide from x 39 units under the choices,
  `buttonGap` 6 (four units) apart; `runFieldGap` 10 and `runButtonsGap`
  21, the Open box at y 37 units and the buttons at y 63, `runButtonWidth`
  75 and `runBottom` 13; `logOffTop` 10, `logOffSide` 12, `logOffBodyGap`
  30, `logOffPromptTop` 14, `logOffButtonsGap` 20, `logOffButtonsInset` 62,
  `logOffButtonWidth` 65, `logOffButtonGap` 10 and `logOffBottom` 13, Log
  Off's icon at (8, 6) units, its question at (49, 15) and Yes and No 43
  units wide from (49, 38)), `menu` (`popUpMaxHeight`, 106: a drop-down's
  open list eight 13-px rows and its line, the WIG's three to eight items),
  `dialog` (`alertMaxWidth` and `inputMaxWidth`, 415: the core's structural
  family set to the WIG's largest secondary window, 234 dialog base units,
  so a message box or input dialog never grows to the core's 460; the
  package declares no `menuFrame`, its menu frame being `window-frame` from
  `--window-border-size`),
  `appleGuide` (`headerFontSize` and `bodyFontSize`, 11: the core's
  structural family's two type sizes at MS Sans Serif 8, so the Help topic
  window's title band and topic read at the system font's size, where the
  floor's, Platinum's, are 13 and 14; its other keys the floor's),
  `listBox` (`rowHeight`, 13: the 8-point MS Sans Serif row), `toolbar`
  (`buttonWidth`/`buttonHeight`, 24 x 22, and `largeButtonWidth`/
  `largeButtonHeight`, 32 x 30: the WIG's two toolbar button sizes, for a
  medium or small and a large ClassicyButtonToolbar; and `restBevel`, the
  rest bevel's ring width: 0, the flat TBSTYLE_FLAT button, in every
  Windows 98 scheme, 1, the raised one, in Windows 95's, Figure 7.34),
  `slider`, `growBox`, `utilityTitleBar`,
  `desktopLabel` (`shadow`, the desktop labels' text shadow offset, 1; 0
  sends the shadow out of the desktop, the stock Windows 98 label),
  `scrollBar` (`solidTrack`: 1 where ButtonHilight is not Window, the track
  then the solid Scrollbar brush, Wine's DEFWND_ControlColor; 0 the 50%
  checker), `taskbar.solidActive` (the same switch for the active task
  button: comctl32's `TAB_EraseTabInterior` fills a selected TCS_BUTTONS
  item with the checker only where ButtonHilight is Window, else with
  Scrollbar), `sizingBorder` (`width`, iBorderWidth: 1, 2 in Rose (large), 6
  or 7 in the large High Contrast schemes, the band of ActiveBorder or
  InactiveBorder between the window's edge and its last ring of ButtonFace;
  `frame`, SM_CXFRAME) and `menuBar` (`titleHeight`,
  iMenuHeight: 18, up to 38), the last two read by the window frame and the
  menu bar, and `desktopIconGrid` (`rowGap` and `columnGap` 43: Windows'
  75 px IconSpacing over a 32 px icon); `knobs`, and so the Options tab,
  covers `titleBar` (its button sizes up to 40), `progressBar`, `field`,
  `popUp` (`height`), `tabControl`, `desktopLabel`, `toolbar` (`restBevel`,
  "Raised buttons") and `scrollBar` (`solidTrack`, "Solid track"). Layout: the shell,
  `menuBar.placement: "window"`, `taskbar: { startLabel: "Start",
  startBanner: { title: "Windows", edition: "98" } }` and `window: {
  collapse: "minimize" }`: no menu bar crosses the top of the screen (the
  screen bar is headless and `--menu-bar-height` is 0; it still dispatches
  keyboard equivalents), each window with an `appMenu` draws its own bar,
  ending with one Help menu (the system's items, the registered and the
  app's own, then "About <name>"; WIG Ch.7 "The Help Menu", p.99; §8,
  "Window menu bars"), and a
  `ClassicyTaskbar` (§4.7) runs along the bottom in the Control Strip's
  place: the Start button, labelled "Start", whose menu (About This
  Computer, Programs, Settings ▸ Control Panel and the balloon toggle,
  Help, Empty Trash…, Reset PRAM…) carries the banner "Windows" "98",
  CTRL+ESC opening it too; a button per open primary window; and the status
  area, the Control Strip's modules (Sound, Screen Saver, Appearance and
  any a host registers) as notification icons, then the menu bar
  extensions and the clock (WIG Ch.3 "The Taskbar", "The Start Button",
  "Window Buttons" and "The Status Area", pp.15–16, Figure 3.1; Ch.10
  "Taskbar Integration", pp.211–212); the taskbar's measured height is the
  band windows, Clean Up and every menu keep above. Minimize sends a
  primary window to its taskbar button, which brings it back (a palette
  goes with its app's last window, a dialog has no Minimize), and focus
  passes to the next window on screen (WIG Ch.6 "Minimizing Windows",
  p.85; §4.1, "Minimize"); the same stored `collapsed` flag is WindowShade
  under Platinum and System 7, so nothing is lost on a switch. Grow box
  bottom right, the menu bars' `idleTimeoutMs: 0` (an open menu stays until
  the next click), `menu: { keys: "windows", submenuDelayMs: 400, disabledItems:
  "browse", accessKeys: "auto", shortcutSpelling: "names", emptySubmenus:
  "placeholder" }` (the menus take Windows' keyboard, a cascading menu opens
  and closes on Windows' 400 ms time-out, a pop-up menu's on hover too, the
  keyboard browses dimmed items,
  every menu title, item, label of a focusable control and push button
  (OK and Cancel excepted) takes an access key, underlined by `_Menu.scss`,
  `_TextField.scss` (labels, a check box's and an option button's among
  them), `_Button.scss` and `_Tabs.scss` (a tab given one) (`b.access-key`:
  a pixel thick, a pixel below the baseline, as `DrawText` draws a prefixed
  character), so Alt+F opens File, Alt alone activates the bar and Alt and
  a control's key reaches it, ahead of any ⌥ chord, the bundled menus and
  message boxes carrying Windows 98's own letters (Cu&t, Select &All,
  &Yes, &No, &Retry), a menu's shortcuts read "Ctrl+Backspace" and
  "Ctrl+X", the Edit menu's Clear "Del", and an empty submenu shows a
  dimmed "(Empty)"), icon grid
  from the top left, `window.centering:
  "wholePixel"` (a centered alert or dialog lands on whole pixels, as under
  System 7, so its pixel-grid bevels stay sharp), `scrollBar.fitsBars:
  "shown"`, a window's bars drawn, disabled, where its content fits, as
  Windows kept them, `scrollBar.liveSnapBack: true` with `snapBackScale:
  { across: 8, along: 2 }` (a dragged scroll box snaps back, the document
  with it, while the pointer is more than 128 px to the side of a 16-px bar
  or 32 px past its ends, and follows again on return, WIG Ch.6 "Scroll
  Box", p.89; Wine's `point_in_scroll_rect`), and `fileDialog: { frame: "movable", navigation:
  "flat", saveName: "selected", listFlow: "columns" }`: the Open and Save As
  boxes titled and movable, one folder at a time under the path pop-up
  (Windows' Look in), the list flowing in columns as the list view's List
  mode (Left and Right move a column), Save As opening with the name selected
  (WIG Ch.8, Figures 8.6 and 8.7), `fileBrowser.keys: "windows"` (the icon
  view's Shift ranges, the rectangle two icons span, Control toggles,
  Control-Shift setting the range to the anchor's state, a selection
  rectangle adding with Shift and toggling with Control, Home, End and the
  page keys, a letter typed again stepping on, F2 to rename, WIG Ch.5
  "Selection"), `fileBrowser.iconSelection: "view"` (a drag of a selected
  icon carries the whole selection, p.44, p.66), `fileBrowser.regionSelect:
  true` (the list view's selection rectangle from below its rows, either
  view's scrolling the window toward an edge the pointer passes, p.42) and
  `fileList.foldersFirst: true` (folders before files, as Explorer lists
  them, last when a list sorts down), `keyboard: { contextMenuKey: true,
  command: "ctrl", editableShortcuts: true }` (Shift+F10 and the
  Application key open the focused selection's contextual menu, a file
  view's or the desktop's selected item's at its icon's center, WIG Appendix B
  Table B.2; a Command equivalent answers to Control alone, never the
  Windows key, and reads `Ctrl+`, WIG Ch.4 "Shortcut Keys", p.28, Table
  B.3; the bundled apps' shortcuts are the user's to change, in the
  Keyboard control panel's Shortcuts tab, WIG Ch.4 p.27), `finder.commands: "windows"` (Finder's
  item menus lead with Open, their default item, WIG Ch.7 "Icon Pop-up
  Menus", pp.102-103, and its menus are Explorer's: File ▸ Open, New ▸,
  Create Shortcut, Delete and Rename, View ▸ Large Icons, Details, Arrange
  Icons ▸ and Line Up Icons, the same on a folder's white space, Delete
  asking Windows 98 SE's "Confirm File Delete" first, an Extension's
  Properties opening its control panel, an item's handler's verbs after
  Open, Create Shortcut making "Shortcut to <name>" or offering the desktop,
  a missing target's "Problem with Shortcut", Properties last on every
  item's, drive's, app's and the Trash's menu and in the File menus, and on
  Alt+Enter and an Alt double-click, opening Windows 98 SE's General page,
  the empty desktop's opening Display Properties, Cut, Copy, Paste and
  Paste Shortcut on the item menus, the Edit menus and the white spaces and
  on Ctrl+X, Ctrl+C and Ctrl+V, a Paste moving a Cut's items or copying a
  Copy's as "Copy of <name>", WIG Ch.1 p.8, Ch.2 pp.12-13, Ch.5 pp.45, 47,
  51, 59-61, 66-69, Ch.10 pp.199-201, 210),
  `files: { names: "windows", unregisteredOpen: "openWith", extensions:
  "hideRegistered" }` (a name holds none of `\ / : * ? " < > |`, refused in
  Windows 98's words, and New Folder is "New Folder (2)" on a clash; a type
  no application but the Finder opens opens in Open With; a registered
  type's extension is hidden, Finder Preferences offering "Hide file
  extensions for known file types", WIG Ch.10 pp.192, 210),
  `transfer: { activateDropWindow: true, secondaryButton: "menu",
  copyModifier: "ctrl", autoScroll: true, desktopIconDrag: "outline" }` (a
  drop into an inactive Finder window activates it, WIG Ch.5 p.62; a
  button-2 drag of files ends in Windows 98 SE's Move Here, Copy Here,
  Create Shortcut(s) Here and Cancel menu, pp.62-64; Control at the release
  copies and Control with Shift makes shortcuts, pp.67-68; a file drag
  scrolls the area under it by the WIG's velocity rule with shell32's
  figures, pp.64-65; an application's, drive's or the Trash's desktop icon
  drags as an outline the desktop alone takes, p.66), its
  `fileTypeNames` naming the types as Windows 98 does ("File Folder",
  "Text Document", "Local Disk", WIG Ch.10 pp.197-198),
  `tree.keys: "windows"` (a bare Right Arrow expands a branch or goes into
  it, a bare Left Arrow collapses it or goes up, WIG Ch.7 "Tree View
  Controls", pp.123-124) and `balloonHelp.placement: "pointer"` (help as a
  ToolTip under the resting pointer, gone on a press, WIG Ch.7 "Tooltip
  Controls", p.133; the `tooltip` family's `pointerOffset`, 20, sets how far
  under the pointer, as Wine's TOOLTIPS_Show places it), and the mouse's
  conventions: `selection.secondaryButton: "select"` (a right-click on an
  unselected desktop icon or list row selects it alone first, one on a
  selected item keeps the selection for its menu, WIG Ch.5 pp.37-38),
  `selection.selectOn: "press"` (lists, tables, the Finder's list view and
  trees select at the button-1 press, pp.37-38), `selection.dragRange: true`
  (a press dragged across a list's rows selects them, the list scrolling
  toward a pointer past its ends, pp.37-39), `selection.modifiers:
  "windows"` (Control-Shift-click adds the anchor's range in the anchor's
  state, keeping the rest, p.39, and a double-click opens the whole
  selection, App. A Tables A.2 and A.3; on the desktop Control-click
  toggles an icon, Shift-click takes the anchor's rectangle, and a Shift or
  Control rectangle adds or toggles, pp.38-39, 42), `selection.pageKeys: "move"`
  (Page Up and Page Down move a list's, a table's and a tree's keyboard
  row to the page's edge, then a page further, Ch.5 Table 5.1, pp.35-36),
  `selection.keyboard: "windows"` (Space selects a table's row, Control,
  ⌘ or Option with a navigation key moves a multi list's keyboard row
  alone, Shift+F8 toggles Add mode, pp.43-44, and in the icon view Space
  selects, Control-Space toggles, Return alone opens, the view a list box of
  options, as a desktop icon's Space and Enter do; `tree.keys: "windows"`
  also makes a tree's Control chords scroll it, App. B Table B.1, p.357),
  `selection.iconNavigation: "roving"` (the icon view, and the desktop, one
  Tab stop, Table 5.1, pp.35-36),
  `contextMenu.openOn: "release"` (the menu opens when button 2 comes up,
  p.38), `mouse: "windows"` (a tab chosen at the press, an icon moving only
  past 4 px, only button 1 dragging, WIG Ch.4 "Mouse Actions", pp.24-25) and
  `input.escapeCancels: true` (Escape puts back a divider, a slider, an icon
  or a column edge mid-drag, Ch.4 "Shortcut Keys", p.27);
  and `window: { zoom: "maximize", titleDoubleClick: "zoom" }`: the
  Maximize button fills the screen above the taskbar with the frame off
  the screen, Restore (drawn on `expanded`) returns the
  window to the rect it had, even after a reload, a maximized window neither
  moves nor sizes and has no size grip, a double-click on the caption
  maximizes or restores it, and a window with only one of Minimize and
  Maximize draws the other embossed and unavailable beside it, as Windows
  95/98 draws the pair (the Calculator's grayed Maximize; a
  window with neither, a control panel's, draws Close alone; WIG Ch.6 "Maximizing Windows" and "Restoring Windows",
  pp.84–85; §4.1, "Maximize and restore"); and `window:
  { frameEdges: "resize" }`: a resizable window sizes from any edge of its
  four-pixel frame and from its corners, each reaching a caption's height
  along both edges, and a dialog's or other fixed window's frame does
  nothing (WIG Ch.6 "Sizing Borders", p.83; §4.1, "Frame-edge sizing");
  and `window: { systemMenu: true }`: every window has the window pop-up
  menu (Restore, Move, Size, Minimize, Maximize and Close; Move and Close on
  a dialog; Move, Size and Close on a palette), from a right-click on its
  title bar, a press on its icon and ALT+SPACE, Close bold with ALT+F4, a
  double-click on the icon and ALT+F4 closing the window, and its Move and
  Size moving and sizing it with the arrow keys (WIG Ch.7 "The Window Pop-up
  Menu", p.102; §4.1, "The window pop-up (system) menu"); its Minimize, like
  the caption's Minimize box, sends the window to its taskbar button, and a
  right-click on a taskbar button opens its window's menu (WIG Ch.7
  "Command Buttons", p.112). `window: { captionTooltips: true }`: each
  caption button names itself in a tooltip after 500 ms (Windows 98 as
  shipped); `window: { utilityTitle: true }`: a palette's (tool window's)
  caption shows its title, in the small caption font; and `dialog: { caption: "titled" }`: every dialog and message
  box has a titled caption (its app's name when untitled; an About box
  "About <name>") with a Close box, its Cancel (a message box's only
  button when it has no Cancel; embossed and unavailable on a Yes/No
  question, where ALT+F4 does nothing too), and moves by it, alerts included
  (WIG Ch.8, pp.145, 164, 166; §4.1, "Dialog and message box captions").
  Until the package registers cursors of its own, the edges show the
  default package's (Platinum's) `resizeUd` and `resizeLr` art, as the size
  grip shows its `resizeLr`, and the corners the browser's diagonal resize
  cursors, which Platinum does not register.
- **The look** (`src/styles/windows98.scss`, one `components/_<Name>.scss`
  partial per component, `_bevels.scss` and `_pixel.scss`): the four-ring
  bevels as inset box-shadows of the system tokens (`raised`, `pressed`,
  `sunken`, `window-frame`, `etched`), every glyph (the title-bar buttons'
  marks, scroll arrows, the check and the radio dot, menu and pop-up
  arrows, the slider's thumb) as `classicy-px-rect` layers in units of
  `--pixel-unit` (`px()`, `pixel-art()`, `runs()`), the title bar's
  gradient from `title-bar-gradient`, the title-bar buttons reordered by
  CSS `order` (Minimize is Classicy's `collapse`, Maximize its `zoom`, drawn
  as Restore while the window carries `expanded`, Close last after
  `--title-bar-close-gap`) and shown on inactive windows too, the dialog's
  three-ring fixed frame on every modal and on any window that cannot be
  sized (`classicyWindowNoResize`: the control panels, the About windows,
  the Calculator), its drag band and placard corner following,
  a window's menu bar (`_MenuBar.scss`, every rule scoped under
  `.classicyWindowMenuBar` or `.classicyDesktopMenuBar`, so none reaches
  the taskbar's `clock` and `extensions` parts) as the flat 20 px band
  above, its titles MenuText with one average character
  (`--menu-item-padding-x`) each side, plain under the pointer (Windows 98's
  menu bar tracks no hover; the raised title under the pointer is
  Explorer's command bar), sunken one ring (BDR_SUNKENOUTER: ButtonShadow
  at the top and left, ButtonHilight at the bottom and right, the text one
  pixel down and right, as ReactOS's `MENU_DrawMenuItem` offsets a
  highlighted, ungrayed menu bar item's, where Wine draws it in place:
  shell addendum B8) while open or tracked by the keyboard (`:focus-visible`,
  or the title focused in the root list's `focused` state: ALT or F10, then
  the arrows), with no Hilight band or
  focus rectangle, an unavailable one GrayText embossed (sunken in GrayText
  alone, in place, when the keyboard reaches it), an inactive window's bar
  drawn as an active one's (no rule reads `inactive` there: MenuText titles,
  access keys underlined, no hot-tracking; WIG Ch.9 "Display Layout",
  p.187, Figure 9.6; B12), each pull-down hanging from its
  title's bottom-left corner (Wine's `MENU_DrawMenuItem` and
  `MENU_ShowSubPopup`; a screen bar a host forces with `placement="screen"`
  is the same flat strip, with no taskbar dress), the taskbar
  (`_Taskbar.scss`, plan 0020-w98 §7; WIG Ch.3, pp.15–16, Figure 3.1;
  Ch.10, pp.211–212, Figure 10.2) as Windows 98 draws it: a 28 px ButtonFace
  bar (`taskbar` knobs, above) with the raised edge on its top, a
  ButtonLight row over a ButtonHilight row (DrawEdge EDGE_RAISED, BF_TOP),
  everything in it 22 px tall on whole pixels, 2 px under the edge and 2 px
  above the bottom; the Start button 2 px from the left, a raised push
  button at least 54 wide (the soft EDGE_RAISED of `b.raised`), its glyph
  Windows 98's Start flag (Explorer's bitmap 143, its `appleMenu` art, 16 x
  16 from `--classicy-art-apple-menu`, `image-rendering: pixelated`, while
  the glyph carries `classicyTaskbarStartFlag`; shell addendum B2), else
  the package's own 16 x 14 pixel art (a small window, a ButtonFace frame
  outlined in ButtonDkShadow, a caption in the active title's two colors
  with a dash of title text, a Window-colored body), then
  its label bold, pushed in while its menu is open (the soft EDGE_SUNKEN of
  `b.pressed`, its contents a pixel down and right, no checker: a pushed
  button, not a checked one); the window buttons each an even share of
  the row up to 160 px and never under 22, 3 px apart (ReactOS
  `UpdateButtonsSize`), the 16 px icon then the title cut with an ellipsis,
  raised at rest, pushed in on a plain face while held (`pressed`), the
  active window's (`active`) pushed in over the ButtonHilight/ButtonFace
  checker, its title bold and its contents a pixel down and right
  (comctl32's selected TCS_BUTTONS item, Figure 3.1's "Document" button;
  a press on it keeps the checker), a minimized window's (`collapsed`)
  plain raised, a window asking for attention
  (`classicyTaskbarTaskAttention`) raised with a Hilight interior and a
  HilightText title (comctl32's TCIS_HIGHLIGHTED button, Wine's
  `TAB_EraseTabInterior`), toggling with the plain face three times at the
  caret-blink rate (530 ms a phase, Windows' ForegroundFlashCount 3) and
  then held, not animated under reduced motion, nothing under the pointer, the dotted focus rectangle three
  pixels in on both kinds of button; past one row, each window button at
  its least width (`classicyTaskbarTasksPaged`) beside the up/down control,
  16 px wide and the buttons' height, its two buttons the up-down
  control's (raised, a 5-pixel triangle, flat while pressed, embossed while
  dimmed on the first or last row; plan 0020-w98 E1); Quick Launch after
  the Start button, its band and the window buttons' each led by
  comctl32's rebar gripper (3 px of BDR_RAISEDINNER on ButtonFace, 2 px in
  from the band's start and from the row's top and bottom, 4 px before the
  band's toolbar), its buttons flat toolbar buttons 23 px wide (no edge at
  rest, BDR_RAISEDINNER under the pointer, BDR_SUNKENOUTER pressed there,
  the icon a pixel down and right), 4 px after its last, Show Desktop's
  glyph the package's own 16 x 16 pixel art (a desk pad in the desktop's
  color with a sheet of paper and a pencil); and the status area 2 px from the
  right, a pane in one sunken ring (BDR_SUNKENOUTER) holding the
  notification icons and the menu bar extensions as flat 16 px icons in
  20 px cells with no bevel at rest, held or open (Windows 98's tray drew
  none), and the clock, its text 5 px in from either side in the UI font,
  tabular figures; the active button's checker is drawn in every scheme, as
  the scroll-bar track's is (comctl32 fills a selected TCS_BUTTONS item
  with the solid Scrollbar color where Window and ButtonHilight differ, by
  the rule user32 applies to a scroll bar's track, but the themes carry no
  Scrollbar color); the status area's pop-ups, a module's menu every
  menu's and its panel (Sound's slider) in the dialog frame (the window
  edge and one ring of ButtonFace inside it, SM_CXDLGFRAME 3, as Windows
  98's own tray volume pop-up, sndvol32's DS_MODALFRAME dialog, wore it);
  the Start menu (`_StartMenu.scss`, plan 0020-w98 §3 and §7) in one dialog
  frame around its banner and its items (the shell's menu band is WS_POPUP
  | WS_DLGFRAME, ReactOS `CMenuDeskBar`), the menu list's own frame
  cleared, the banner 21 px wide down its left side, its full height:
  Windows 98 SE's own banner bitmap (explorer.exe bitmap 157, its
  `startMenuBanner` art, every pixel kept, while the banner carries
  `classicyStartMenuBannerArt`; shell addendum B2) upright at the banner's
  foot, the space above it the bitmap's first row (navy) stretched, as
  Explorer painted it (ReactOS `CMenuDeskBar::_OnPaint`: a StretchBlt of
  row 0, then a BitBlt at the foot), one `border-image` whose 1-row top
  slice spans all but the last 232 pixels and whose middle is the other 232
  rows; without the art, a gradient from the package's `startMenu` colors
  drawn smooth from that bitmap (navy above the 98th row from the foot,
  blue from the 52nd row to the 28th, back toward navy at the foot), its
  text reading upward in the UI font at 18 px from 5 px above the foot,
  white, the layout's title bold and its edition regular; the first level 32 px rows of
  32 px icons, 2 px in and 4 px before the label, and every submenu an
  ordinary menu with 16 px icons; the shell's own dialogs
  (`_ShellDialog.scss`, plan 0020-w98 E2) at Windows 98 SE's shell32
  templates (the `shellDialog` knobs), Shut Down's and Log Off's buttons
  from under their text, Run's right-aligned, the screen behind Shut Down
  and Log Off dimmed with a 50% checker of black pixels over everything,
  the taskbar included, Stand by's screen black and Shut down's Windows 98's
  LOGOS.SYS drawn, "It's now safe to turn off / your computer." centered in
  orange on black in a bold sans serif sized from the screen's height (the
  CD holds no LOGOS.SYS to take the pixels from; the colors are the
  package's own constants, `--windows98-shell-black` and
  `--windows98-shell-safe-text`, the same in every scheme as the bitmap
  was),
  balloon help drawn as a ToolTip with no tail, a menu's keyboard item the
  one band while the keyboard moved the tracking last (the core's `focused`
  on the root list: an item under the resting pointer plain, a dimmed one
  embossed, and the rule that tracks the pointer's item alone standing
  down), a message box's buttons
  centered (as MessageBox centers them; a dialog's stay right-aligned), a
  selected icon blended with a 50% dither of the highlight (Explorer's
  ILD_BLEND50) through the icon's own shape, on the desktop, in the icon
  component and in the Finder's list (whose rows carry `--classicy-icon-mask`
  for it, §5), a cut icon waiting for a Paste (`classicyFileCut`, §7 "Cut,
  Copy and Paste") blended the same way with the Window color, on the
  desktop with the Background (WIG Ch.5 p.66's "checkerboard dither",
  LVIS_CUT), a cut list row's icon faded to half, the folder row under a
  file drag drawn as a selected one (its name in Hilight and its icon
  dithered, LVIS_DROPHILITED, WIG Ch.5 p.67), the pointer during a file drag
  the arrow over everything, no-drop where nothing takes the drop, the
  arrow with a plus for a copy and with the shortcut curl for shortcuts
  (from the desktop root's `data-classicy-drop`, §4.0.1; WIG Ch.5 Figures
  5.16 and 5.17, Ch.4 Table 4.1; the host's own `no-drop`, `copy` and
  `alias` until the package registers Windows 98's), the pressed side of a
  scroll-bar track inverted from
  the track's `--classicy-scroll-page-start`/`-length` (§4.4 "Scroll bars"),
  and a scroll arrow at the end of its travel embossed as a fitting bar's
  are (the core's `disabled` on the arrow, §4.0.1; WIG Ch.6 "Scroll
  Arrows", p.87), a split view's split box (`classicySplitViewSplitBox`, a
  `splittable` view's while its split is closed) a raised ButtonFace box at
  the end of the scroll bar (WIG Ch.6 Figure 6.11) and its divider, flat
  ButtonFace at rest, drawn in the halftone while it moves (`dragging`: the
  moving split bar of Figure 6.12, ButtonFace checked with ButtonDkShadow),
  a set image well's option-set border (two solid rings
  inside its client edge, WindowText outside ButtonHilight, WIG Ch.13
  Figure 13.13, drawn as an overlay so it lies over the picture) and the
  HyperCard editor's handles as Hilight squares in a one-ring HilightText
  border (`_HyperCard.scss`; WIG Ch.13 "Handles", pp.319-320), a check
  list's flat check boxes (`ClassicyListBox`'s `checkboxes`, the
  `list-check` part: a ButtonShadow ring outside a ButtonFace one, the 7 × 7
  check while the row is chosen, the chosen row plain; WIG Ch.7 Figure 7.15,
  Ch.13 "Flat Appearance", p.309), an inactive window's tree, list view and
  Finder selections in ButtonFace under WindowText with the icons unblended
  and no focus rectangle (the core's `inactive` on the tree, the table and
  the icon; comctl32's SHOWSELALWAYS look, WIG Ch.13 "Highlighting", p.318;
  a list box keeps its Hilight, as user32's does), the dotted focus
  rectangle on the focus icon's label alone, in a window and on the
  desktop, while it has the focus, never on every selected label, and no
  browser ring on an icon (LVIS_FOCUSED; WIG Ch.5 "Keyboard Selection",
  p.43, "Selection Feedback", p.36: `_Icon.scss`, `_Desktop.scss`), either
  folder view's selection rectangle, and the desktop's, as DrawFocusRect's
  dots XORed over what lies under them (white dots under `mix-blend-mode:
  difference`; the desktop's over its icons, `z-index` 11, and hidden while
  a press has not moved, `classicyDesktopSelectEmpty`, WIG Ch.5 "Region
  Selection", p.42), and a
  meter's warning zones patterned over their color, a WindowText 25% stipple on a
  suboptimal zone's blocks and the 50% checker on a bad zone's
  (`_ProgressBar.scss`; WIG Ch.14 "Visual Disabilities", p.329), a
  toolbar button's bevel from `--toolbar-rest-bevel` (raised at rest under
  Windows 95, flat with a one-ring hot track under Windows 98's schemes,
  `_Button.scss`), a solid track's Scrollbar fill an inset box-shadow over
  the checker spread by `--scroll-bar-solid-track` (its held side inverted
  by a `::after` of white in `mix-blend-mode: difference`, DSTINVERT), the
  menus in `--package-font-menu`, a message box in `--package-font-message`
  and icon labels in `--package-font-icon`, text with no color of its own
  WindowText, and, under `@media (forced-colors: active)` (Windows' High
  Contrast setting, `_ForcedColors.scss`, last), the drawing kept
  (`forced-color-adjust: none`) with every token pointed at a CSS system
  color (ButtonFace, ButtonBorder, ButtonText, Canvas, CanvasText,
  Highlight, HighlightText, GrayText, LinkText), the wallpaper hidden (WIG
  Ch.14 "Color", p.334). It also draws a shortcut's badge (Windows' overlay, drawn over the whole icon) sized to
  the icon (`--alias-badge-size`), the size grip under the diagonal size
  cursor (`resizeNwse`, where the base reads `resizeLr`), kept through a
  grip resize (`.classicyWindow.classicyWindowResizing .classicyWindowResizer`),
  the normal select arrow (`arrow`) over a window being moved
  (`.classicyWindow.dragging`), where the base shows its grabbing hand for
  both (WIG Ch.4 "Mouse Pointers", p.23, Table 4.1; Ch.6 "Moving Windows",
  p.83; the shell addendum's B4), and the desktop's
  text drawn unsmoothed (`-webkit-font-smoothing: none`, as Windows drew its
  bitmap MS Sans Serif), and a desktop picture whole pixels
  (`image-rendering: pixelated` on the desktop, `auto` again on its
  children but the desktop icons, which keep the base's `pixelated`), the
  Desktop tab's preview showing the desktop's own background
  (its color under its picture, tiled as the theme lays it; the `<img>`'s
  own image pushed out with `object-fit: none` at `100vw 100vh`, as System
  7's preview does).
- **Wallpapers and desktop patterns** (`src/assets/windows98Wallpapers.ts`,
  `WINDOWS98_WALLPAPERS`, `WINDOWS98_DESKTOP_PATTERNS`, exported;
  `docs/windows98-asset-inventory.md`, "Wallpapers" and "Desktop
  patterns"): registered with `registerClassicyWallpapers` under
  `windows98`, so the Desktop tab lists them (after the default package's)
  while Windows 98 is active. The nineteen wallpaper bitmaps of Windows 98 SE
  (`WIN98_22.CAB`), every pixel kept, as `wallpapers/<name>.webp`, each
  labeled by the long name Setup installed it under and held by a theme as
  that name in lower case with hyphens (`black-thatch.bmp`, …; spaces are
  not allowed in a wallpaper filename); and the nineteen desktop patterns
  `shell.inf` writes to `control.ini [Patterns]` (not Windows 3.1's
  thirteen), each an 8 x 8 tile drawn from its eight bytes, a 1 bit opaque
  black and a 0 bit clear (`pattern-<name>.png`, shipped as
  `pattern-<name>.webp`, labeled "<Name> Pattern"), so the desktop color
  the base sheet draws under its picture shows through: a pattern is drawn
  in the scheme's Background and black, as Windows drew it, and follows
  every scheme. No preset names one (Windows Standard is plain teal).
- **Screen savers** (`src/screenSavers/`, `windows98ScreenSavers.ts`;
  inventory "Screen savers"): seven, offered under `windows98` only, each a
  port of its `.scr` on the CD, named as `applets.inf` named its file, with
  its Settings dialog's options as a zod `configSchema` (the derived form)
  and its `control.ini` reader's defaults: Flying Through Space
  (`flying-through-space`: warp speed 1-20, 10; stars 10-200, 25), Flying
  Windows (`flying-windows`: warp 1-20, 20; windows 5-75, 25; Wingdings'
  0xFF glyph, its outline read from the CD's `wingding.ttf`, in the default
  palette's colors 1 to 14), Mystify Your Mind (`mystify-your-mind`: per
  polygon Active, Lines 1-15, Two colors or Multiple random colors; Clear
  screen), Curves and Colors (`curves-and-colors`: Speed 0-8, Lines 1-80,
  Curves 2-10, Density 0-6, One color or Multiple random colors, Clear
  screen), Scrolling Marquee (`scrolling-marquee`: Position, Background
  color, Speed 1-60, Text, and Format Text's font, style, size, effects and
  color; "Where do you want to go today?" in red bold 72-point Arial), 3D
  Pipes (`3d-pipes`: Single or Multiple, Traditional with Elbow, Ball, Mixed
  or Cycle joints or Flex, Resolution 0-200, Solid (its sixteen teapot
  materials) or Textured (its own striped texture,
  `Pipes/pipes-texture.webp`), drawn with WebGL, black without it) and Blank
  Screen (`blank-screen`, the package's `defaultScreenSaver`: Windows 98 set
  none). The canvas savers run through `useWindows98Saver`: they tick on
  Windows 98's 55 ms timer tick (`windows98TimerPeriod`), draw on a canvas
  one CSS pixel to a pixel (`image-rendering: pixelated`) with a software
  surface that draws as GDI did (whole-pixel rectangles, Bresenham lines
  with the last pixel left out, filled glyph outlines), erase by drawing in
  black, draw one still frame under `prefers-reduced-motion: reduce` (and
  stop or resume as the preference changes), stop while the page is hidden,
  and start over when their box changes size. Mystify and Curves and Colors
  are `transparentBackground` savers that paint the screen black themselves
  while Clear screen is on, and draw over the desktop when it is off. Their
  stylesheet (`_windows98ScreenSavers.scss`, through `styles/_screenSavers.scss`)
  sits at the package layer's root, keyed on the savers' classes, and ends
  with the reduced-motion pause; no saver sets `cursor`. Each saver's
  component and schema are exported, as Platinum's are.
- **Icons and system art** (`src/assets/windows98Assets.ts`, the key map in
  `windows98Icons.ts`, `docs/windows98-asset-inventory.md`): lossless WebP of
  Windows 98 SE's resources, one base tree for every theme. 85 icon keys draw
  a file: an icon group's 32 px image with its own 16 px one (`{ src, small }`
  leaves, `icons/<binary>-<group>-<size>.webp`), a 16 px image alone (the
  tray's volume icons), a cell of IE 5's toolbar (`browseui.dll` bitmaps 265
  and 266) or Web View's sky (`classicy.bg`); 110 reuse another key's (the
  Fallback rule: a system folder a plain folder, a DVD the CD-ROM drive, …);
  the other 101 are the core's. Its own leaves `windows98.explorer`,
  `windows98.recycleBinEmpty` and `windows98.recycleBinFull` give the
  Finder's override icon and the Trash their 16 px images. System art:
  `appleMenu` (Explorer's Start flag, bitmap 143, drawn 16 x 16 as the Start
  button's glyph), `startMenuBanner` (Explorer's bitmap 157, the "Windows98"
  banner, 21 x 233, every pixel kept), `trashEmpty`/`trashFull` (the Recycle
  Bin), `aliasBadge` (the shortcut overlay), `startupLogo`/`aboutLogo` (the
  About box's Windows logo), `openFolderIcon` and `fileDialogFolderIcon`;
  the other keys resolve to the default package's art, which the stylesheet
  hides or draws over from tokens. A core icon URL follows (§5): under
  Windows 98 a stored folder draws `shell32.dll`'s folder.
- **Cursors** (`WINDOWS98_CURSORS`, exported): USER.EXE's system cursors
  (`cursors/user-cursor-<id>.png`, 32 x 32, black, white and clear, a pixel
  that inverted the screen drawn black), every `ClassicyCursorRole`
  registered `{ src, hotspot }` at the resource's own hotspot (cursor id,
  then hotspot): `arrow` 100 at 0, 0; `watch` 102, the hourglass, at 16, 16;
  `hand` 114, IDC_HAND, at 5, 0; `ibeam` 101 and `crosshair` 103 at 15, 16;
  `resizeLr` 107 at 16, 16; `resizeUd` 108 at 15, 16; `resizeNwse` 105 and
  `resizeNesw` 106 at 16, 16; `help` 112, Help Select (What's This?'s
  pointer), at 5, 7; and, from `windows98AssetAdditions.ts`
  (`WINDOWS98_CURSOR_ADDITIONS`), `notAllowed` 110, Unavailable (a refused
  drop), at 15, 15 and `appStarting` 111, Working in Background (a PDF
  loading), at 0, 0. Windows had no one-way size cursors, so
  `resizeU`/`resizeD` draw 108 and `resizeL`/`resizeR` 107.
- **Fonts** (`src/assets/windows98Fonts.internal.ts`,
  `WINDOWS98_FONT_FACES`): `"Pixelated MS Sans Serif"` normal and bold
  (`fonts/PixelatedMSSansSerif-<weight>-normal.woff2`), lou's FontStruct
  recreations of MS Sans Serif 8 pt as 98.css converted them, licensed CC
  BY-SA 3.0; their four readme and license files sit beside them and ship in
  the tarball (`files: "src/assets/fonts/*.txt"`). No face is shared with
  another package. Registered at runtime as `<style
  id="classicy-fonts-windows98">`, and emitted as
  `dist/classicy-windows98.fonts.css` for strict-CSP hosts.
- **Names** (`src/windows98Apps.ts`): `apps` shows the Finder as Windows
  Explorer (with its icon), SimpleText as Notepad, the Appearance Manager as
  Display, the Sound Manager as Sounds, Date and Time as Date/Time, the
  Control Strip as Taskbar & Start Menu, Apple Guide as Windows Help, Movie
  Player as Media Player, Picture Viewer as Imaging and Web Viewer as
  Internet Explorer, with Windows 98's descriptions, and gives the PDF
  viewer, HyperCard and Drive Setup verb-first descriptions of their own
  (12.6); `desktopIcons` shows the Trash as the Recycle Bin (its name on
  every surface: the window, Empty Recycle Bin, Delete's question, the
  Empty alert; 1.15) and the startup disk as My Computer, with Windows 98's
  own InfoTips, and gives the other drives "Shows the files and folders on
  this disk." (12.5) ("Desktop icon overrides"). Opening My Computer opens
  its window, listing the drives and Control Panel, whose window lists the
  control panels (same section, "My Computer").
- **What lane 3 left** (`src/assets/windows98AssetAdditions.ts`): the
  document icons by type (`system.files.byType`: the text document,
  shell32.dll #152; Imaging's document, kodakimg.exe #129; the video and
  sound clips, quartz.dll #100 and #200; 10.4), and USER.EXE's Unavailable
  (cursor 110, `notAllowed`, the refused drop's pointer) and Working in
  Background (cursor 111, `appStarting`, a PDF loading) pointers.
  `crashScreen: "fatalException"` draws Windows 98's fatal-exception screen
  in place of the Sad Mac (1.14).
- **Documents.** `document: { confirmUnsavedClose: true, reopenActivates:
  true }`, `window.restoreViewState: true` and `menu.standardShortcuts:
  "windows"` (§8, "Layout declarations"): SimpleText asks Notepad's "The
  text in the <name> file has changed." / "Do you want to save the
  changes?" with Yes, No and Cancel before a changed document closes, from
  its close box, File ▸ Close or Quit (WIG Ch.1 "Forgiveness", pp.2-3); an
  open document's or folder's own window comes forward when it is opened
  again (Ch.6 "Opening and Closing Windows", pp.94-95); a document window's
  caret and scroll offsets come back with it (Ch.2 "Persistence", p.12);
  and File ▸ Open… and Save take Ctrl+O and Ctrl+S (App. B Table B.2,
  p.358).
- **Text.** `text: { wordSelect: "trailingSpace" }`, `edit: { scope:
  "window", menu: "windows" }` and `textField: { contextMenu: "edit" }`
  (§8, "Layout declarations"): a double-click takes the word and the spaces
  after it (WIG Ch.5 "Selection Shortcuts", p.44); the Edit commands act
  only on a field of the active window ("Operations for a Multiple
  Selection", p.44); the bundled Edit menu is Notepad's, Undo, Cut, Copy,
  Paste, Delete (Del), Select All, dimmed by the field's selection
  ("Command Method", p.59); and a right-click on a text field shows
  user.exe's edit menu, Undo, Cut, Copy, Paste, Delete, Select All, at the
  pointer, or at the field's center from Shift+F10.
- **Wizards, Help topics and HyperCard's tools.** `assistant: { navigation:
  "buttons" }` (§8, "Layout declarations"): a `ClassicyAssistant` is a
  wizard, "< Back" and "Next >" push buttons in the pager's place (WIG
  Ch.12 "Wizard Buttons", p.289), drawn by `_Assistant.scss` as Windows 98
  SE's comctl32 template places them: a ButtonFace page, the title band
  ruled off by the etched line (ButtonShadow over ButtonHilight, a window
  header strip's), the etched line above the footer's buttons, Back and
  Next first and touching, then the page's own (Finish, Cancel), every one
  a push button (23 × 75 at least), no page number (pp.289-290). Apple
  Guide's window is a WinHelp task topic window (`_AppleGuide.scss`; Ch.12
  "Task Topic Windows", p.280): the title band and topic on InfoWindow in
  InfoText and the UI font at the `appleGuide` knobs' 11 px, a WindowFrame
  line under the title band ("Nonscrolling Regions", p.283) and a text jump
  green (`help.jump`, "Jumps", p.283; LinkText under forced colors).
  `help: { topicWindow: "winhelp" }` (§8): that window can be sized and
  carries WinHelp's command buttons above the topic, Help Topics, Back and
  Options (Copy), on a ButtonFace band ruled off by a WindowFrame line
  (Figure 12.10), and Help Topics opens winhlp32's browser, a ButtonFace
  dialog laid out in its dialog units (the tab control and the buttons 6 px
  in, the Contents page 18 px right of the tab's edge and 44 px below its
  top), its tree a tree view with the client edge and no lines or buttons
  (pp.284-288, Figure 12.13). The Help menu's built-in topic reads "Using
  Help" under Windows 98, two "how" steps, the ToolTip and What's This?
  (pp.280-281), Platinum and System 7 keeping "About Help".
  `balloonHelp: { contextHelp: "whatsThis" }` (§8, §4.8): What's This?
  and F1, the help a ToolTip shows given as WinHelp's context-sensitive
  pop-up, the ToolTip's InfoWindow box with Figure 12.3's shadow, the box
  moved `tooltip.shadow` (6) right and down behind it in a one-pixel
  checker of WindowFrame and transparent (`classicyBalloonHelpContext`,
  `_BalloonHelp.scss`; measured on Figure 12.3 at 600 dpi), and, while the
  mode is on, the `help` pointer over the active window, repeated in the
  package's layer so it beats the package's own `cursor: default` on its
  buttons, check boxes and option buttons.
  `balloonHelp: { unlabeledTips: true, delayMs: 500, autoPopMs: 5000,
  reshowMs: 100, hideOnPress: true, activeWindowOnly: true }` (§8, §4.8;
  WIG Ch.12 "Tooltips", p.276; Wine's `tooltips.c`, TTDT_AUTOMATIC on the
  500 ms double-click time): an icon-only toolbar button is named by a
  ToolTip, shown after half a second, gone after five seconds, on a press
  or when the pointer leaves, the next one a tenth of a second after the
  pointer comes straight from a shown one, and none in an inactive window;
  a tip's title (a desktop icon's name) is its first line, plain, with no
  gap (Figure 12.5; TTM_SETTITLE's bold title came with comctl32 5.80,
  after Windows 98's 4.72); the rich text editor's toolbar tips are
  ToolTips, the balloon's box with their text on one line
  (`.classicyRichTextEditorPopups [data-radix-popper-content-wrapper] >
  *`). `menu.itemHelp: "statusBar"` (§8, §4.5; "Status Bar Messages",
  pp.276-277, Figure 12.7): a highlighted menu item's help goes to the
  window's status bar (a `ClassicyPlacard` with `menuStatus`), not a
  balloon. In
  HyperCard's editor the armed part tool is a latched toolbar button, the
  ButtonHilight / ButtonFace checker in the pressed rings (`_HyperCard.scss`;
  Ch.13 "Option-Set Appearance", pp.304-305), and Escape disarms it
  (`input.escapeCancels`).
- **The shell's own surfaces under these keys** (the shell addendum's
  section C: what the package's layout asks of the desktop, the windows,
  the Start menu and the window bars). The desktop's bar and white-space
  menus are Explorer's (`finder.commands`); a press on its empty area
  selects by Windows' rules (button 2 starts the rectangle, its menu at
  the release; Shift adds, Control toggles; a middle press does nothing),
  Escape takes the rectangle back, its keys rove a focus icon and Space
  selects, and a file let go on a folder is moved, copied (Control) or
  linked (Control+Shift, or the button-2 menu, which carries no Help
  item), the folder's window then activated. A window moves and sizes by
  button 1 alone, and Escape puts a move or a resize back; a window
  reopened comes back at its scroll offset (`window.restoreViewState`). A
  dialog with described controls draws the "?" caption box, which starts
  What's This?; a window bar's Help leads with Help Topics (H) and What's
  This? (W, ⇧F1), and Start ▸ Help opens the Help Topics browser. Each is
  read from its own key, so Platinum, System 7 and `mirrored` keep
  today's desktop, windows and menus.
- **Icon dimming.** `iconDimming.disabledControl`, an emboss in
  ButtonHilight (`system` 0) and ButtonShadow (`system` 4): a disabled
  toolbar button's image as DrawState's DSS_DISABLED draws it ("Icon
  dimming").
- **Theme files.** `themeFileImporter` `{ extensions: [".theme"], read:
  readWindows98ThemeFile }` (`windows98ThemeFile.ts`, exported): a Windows
  `.theme` file (Plus! for Windows 95, Windows 98's Desktop Themes) loads
  through Load Theme… as a custom theme of the package. Its
  `[Control Panel\Colors]` map as the schemes' do (a color it lacks is
  Windows Standard's; GradientActiveTitle and GradientInactiveTitle, which
  no Plus! file has, take their base color, a flat caption), `[Metrics]`'s
  NonclientMetrics and IconMetrics (decimal bytes, ANSI or wide, told apart
  by length) give the metrics and fonts as the schemes' do and the icon
  spacing, `[Control Panel\Desktop]`'s wallpaper is kept by its file name
  when a package registers it (case aside, else none; `TileWallpaper` tiles,
  `WallpaperStyle=2` stretches), and `[Theme] DisplayName`, else the file
  name, names it. Sounds, cursors, icons and screen savers are not read.
- **Sound** (`src/assets/sounds/windows98.ts`). One pack, `windows98`,
  ogg and m4a, from Windows 98 SE's own WAVs (the CD's `C:\WINDOWS\MEDIA`
  files, `src/assets/sounds/windows98/sprites/<sprite>.wav`), mapped as
  its default scheme (`MMOPT.INF`, `MOTOWN.INF`) maps the events:
  `ClassicyBoot` The Microsoft Sound (Start Windows), `ClassicyBeep` Ding
  (Default sound), `ClassicyEmailNewMail` Notify (New Mail Notification),
  `ClassicyTrashEmpty` Recycle (Empty Recycle Bin; an optional sprite).
  `alerts` are the Media folder's eight short WAVs (Chimes, Chord, Ding,
  Logoff, Notify, Recycle, Start, Tada; `defaultAlert` Ding, the Default
  sound an error beep plays), and `alertTypeSounds` gives an alert box
  Chord, its icon's event (Asterisk for a note, Exclamation for a caution,
  `ClassicyAlertExclamation`, Critical Stop for a stop) while the user has
  picked no alert. `ClassicyAlertExclamation` (Chord again) is kept from
  the earlier pack but no longer offered. Each WAV's file and SHA-256 is in
  `docs/windows98-asset-inventory.md`, "Sounds". The scheme gives opening,
  closing, maximizing, minimizing and menus no sound, and the package's
  one hook (below) plays nothing, so controls play no feedback.
- **Dialogs, menus, the Colors tab and the pointers** (the remaining
  chapters' audit's L4-K). `hooks` (`windows98AppearanceHooks`, exported,
  deeply frozen as Platinum's are) holds one handler pair, a chosen menu
  item's: the press gives the item `windows98MenuItemChosen`, whose 1 ms
  animation (`_Menu.scss`) draws nothing and ends within a frame, so the
  core runs the command on its `animationend` at once, with no flash and
  no sound, where it waited for the 400 ms fallback (WIG Ch.4 "Mouse
  Actions", p.24; Ch.7 "Drop-down Menu Interaction", p.97; 1.19 / 4.7);
  the release clears it. `menu.confirmEllipsis: false` drops the ellipsis
  from Empty Trash and Reset PRAM (1.13); `dialog.flushInput: true` keeps a
  held Return out of the alert it raised (10.20); `icon.aliasBadge:
  "everywhere"` draws the shortcut overlay in the Finder's icon and list
  views over the whole image, as on the desktop (11.2). `colorLabels` names
  nine core colors in Windows' words: the Display Properties Items of
  Windows 98 SE's Appearance tab (deskcp16.dll) where an Item is the color
  (`--desktop-background-color` Desktop, `--color-window-document` Window,
  `--color-highlight` Selected Items, `--color-system-03` 3D Objects), and
  the colors Windows offered as no Item, derived from 3D Objects and each
  Item's font color, by their `[Control Panel\Colors]` names in words
  (`--color-system-01` Button Highlight, `-02` Button Light, `-05` Button
  Shadow, `-07` Button Dark Shadow, `--color-black` Window Text); the Items
  that are no core color (the title bars, the window borders, the scroll
  bar, the ToolTip) are its color families (1.2). The message box's Help
  button is a 75 x 23 push button reading its accessible name ("Help"),
  last in the row (WIG Ch.12 "The Help Command Button", p.278, Figure 12.8;
  12.14). The startup screen shows no extensions parade (1.16; the boot
  sound is The Microsoft Sound). The pointers follow Table 4.1
  (WIG Ch.4 "Mouse Pointers", pp.23-24), each in the cursor registry's
  idiom with the host's keyword behind it (`b.registry-cursor`,
  `_bevels.scss`): the arrow over list and tree rows, the list view's expand
  buttons, the tab strip's scroll arrows, the pager's arrows, sliders and
  their thumbs (disabled too) and the Colors tab's swatches and crayons,
  where the base shows the hand or the slashed circle (4.1); the two-headed
  `resize-lr` / `resize-ud` over the split dividers, kept while a drag lasts
  where the base turns to the one-way arrows (4.2); the hourglass (`watch`,
  `wait`) over the startup screen and the host's `progress` pointer over the
  PDF viewer's "Loading…" (`_PDFViewer.scss`; 4.5). ClassicyLink's hand and
  the HyperCard editor's handles stay.
- **Build.** `pnpm --filter @classicy/appearance-windows98 build`: its
  `verify:dist` holds System 7's invariants for its own files, with
  nothing inlined (its `dist/assets` is its two woff2 faces, its package
  icon, its art, icons, wallpapers and pattern tiles and 3D Pipes' texture,
  each byte for byte its WebP, its cursors, each byte for byte its PNG, and
  the two sprites; zod is carried, as Platinum carries it, and is in
  `dependencies`; invariant 6 holds
  `classicy-windows98.fonts.css` to the runtime's rules). Storybook
  registers it only through `storybook/.storybook/windows98.ts` (its own
  stories) or the Package toolbar.
- **Storybook (the shell).** `Appearance/Windows 98/Shell`
  (`Windows98Shell.stories.tsx`, plan 0020-w98 step 20) draws the shell on
  the story desktop, each story leaving `parameters.classicy.controlStrip`
  unset so the status area holds the strip's modules: the taskbar with three
  windows (one active, one minimized), the Start menu with Programs open, a
  tray icon's menu and the Sound panel, a window menu bar's Help, a maximized
  window, the system menu, the three message box types (WIG Figure 8.17),
  the "Windows 95" and "Rainy Day" schemes, and the extras: the taskbar's
  menu, Quick Launch with its tooltip, task-band paging, Shut Down, Run,
  Start ▸ Documents, Log Off (the decorator's `parameters.classicy.userName`
  is the desktop's `userName`), the flashing task button, the Start and
  caption-button tooltips, Taskbar Properties, docking left and top, Auto
  hide and small Start menu icons; then the scenes the build steps left
  out: `MultiRowTaskbar` (the taskbar sized to two rows by
  `ClassicyDesktopTaskbarSetSize`, ten window buttons wrapping onto the
  second), `ApplicationModalDialog` (a movable `ClassicyAlert`, a plain
  modal and so application-modal, over its own app's window, which is
  `inert`, while Paint and the taskbar stay usable: the play opens the
  Start menu over it; a non-movable alert is `type="error"` and keeps the
  desktop-wide scrim) and `MyComputerAndControlPanel`
  (`ClassicyAppFinderOpenShellFolder` for both shell folders). `storybook/.storybook/windows98.ts`
  holds the helpers: `WithActions` (store actions once on mount),
  `WhenWindowsOpen` (window registry commands and actions, run once every
  named window is mounted and open), `noteRecentDocuments`, and the play
  helpers, which act with the events the shell listens for
  (`openStartMenu(doc, path)`, `openTrayIcon(doc, label, button)`,
  `openTaskbarMenu`, `chooseMenuItem`, `openWindowMenu(doc, appId,
  windowId, menuId)`, `hoverForTooltip`, `untilSelector`, `untilElement`,
  `pressElement`, `clickElement`, `contextClickElement`, `hoverElement`);
  `Windows98StoryHelpers.test.tsx` covers them. The "?" caption box has no
  story: no window passes the title bar's `onHelp` until What's This? is
  wired (E3).

### Layout declarations

A package's **arrangement** (where the parts of a surface go, as opposed to
how they look) has two halves:

1. **CSS `order` and flex direction** on the parts that carry a part
   attribute or part class (table below). The base stylesheet gives each
   part an explicit `order`; a package overrides the numbers in its own CSS.
   Which parts exist is behavior and never changes: a package may only
   reorder or hide them, except through the `scrollBar` group below, which
   keeps scroll bars drawn while the content fits (`fitsBars`) and adds a
   drag outline during a thumb drag (`thumbDrag`).
2. **The package's `layout` block**, for the three arrangements that need
   JavaScript as well as CSS, the optional `window.centering`,
   `menuBar.idleTimeoutMs` and `mouse`, and the optional `menu`,
   `keyboard`, `finder`, `scrollBar`, `patternOrigin`, `slider`,
   `fileDialog`, `fileBrowser`, `fileList`, `tree`, `balloonHelp`,
   `selection`, `contextMenu` and `input` groups, which declare behavior
   rather than arrangement, the optional `taskbar` group, which
   gives the desktop a Windows taskbar in its Control Strip's place, and the
   optional `dialog` group, which captions modals as Windows does. The groups and each of their keys are
   optional, so a package that leaves one out keeps the core's behavior;
   Platinum declares only `slider`.

| Key | Values (Platinum's first) | Drives |
|---|---|---|
| `window.centering` (optional) | `exact`, `wholePixel` | where `ClassicyWindow` puts a window opened at a symbolic `"center"` (an alert, a dialog), on first paint and on each re-center as its content resizes (`resolvePosition(pos, size, menuBarHeight?, centering?, bottomBand?)`). `exact` (Mac OS 8): half the free space, on a half pixel when that space is odd, which a browser may resample. `wholePixel` (System 7 and Windows 98): rounded to a whole pixel (`Math.round`), so one-pixel lines and bitmap text stay crisp. Other positions are never rounded |
| `window.restoreViewState` (optional) | `false`, `true` | whether a window's view state comes back with it (WIG Ch.2 "Persistence", p.12: "view state information, such as cursor position, scroll position, and window size and location, should be preserved so it can be restored when an object's view is reopened"; Ch.6 "Opening and Closing Windows", p.94: "reinstate the other related view information, such as selection state, scroll position"; the audit's 2.1). Absent or `false` (Platinum, System 7): a window's record keeps its size, place, zoom and collapse alone, and a reopened window starts at the top with the caret at the start. `true` (Windows 98): `useClassicyWindowViewState(appId, windowId)` (`Window/ClassicyWindowViewState.internal.ts`) hands back `{ initialScroll, onScrollSettled, initialCaret, onCaretSettled }`, the record's `scroll` and `caret` as the window mounted (finite values only) and callbacks writing new ones through `ClassicyWindowSetScroll` once they settle, for the window's content `ClassicyScrollArea` and a document's `ClassicyTextEditor`; without the key every member is `undefined` and the reducer writes nothing. SimpleText's plain-text windows (with a file) put their caret and scroll back, and `ClassicyWindow` hands the scroll pair to its own content scroll area, so a Finder folder or a Markdown document reopens at its offset (under the key only). The record keeps both across a close and a reload |
| `window.growBoxCorner` | `bottom-right`, `bottom-left`, `top-right`, `top-left` | the grow box's corner (base CSS keyed on `[data-classicy-grow-box]`, the grip's two drawn edges included, which stay on its content side) and which corner a resize drag keeps fixed (`computeClassicyWindowResize`, below) |
| `window.collapse` (optional) | `shade`, `minimize` | what the collapse box does (and Option-click collapse-all, and a `ClassicyWindowCollapse` dispatch). `shade` (the default, Mac OS 8's WindowShade, every package but Windows 98): the window rolls up into its title bar. `minimize` (Windows 95/98, WIG Ch.6 "Minimizing Windows", p.85; Windows 98 declares it): the box is "Minimize", a primary window leaves the screen (`classicyWindowMinimized`, `display: none`, its tree kept mounted) and keeps its taskbar button, the box's click does not bubble, the zoom is kept, focus passes to the next window down that is on screen (the app's own, else another app's by `zOrder`, else the desktop; `ClassicyWindowClose` and a modal's `ClassicyWindowDestroy` too), and focusing the window again restores it (§4.1, "Minimize"). A modal or utility window draws no collapse box there and its collapse is refused (a stored one drawn expanded and kept), and an app's palettes are hidden while every one of its open primary windows is minimized (WIG Ch.8, p.145). Either way it is the store's `collapsed` flag, so a window minimized under one package is shaded under another. Requires `taskbar` (the schema refuses it without one: a minimized window comes back through its taskbar button). The root gains no attribute or custom property for it |
| `window.zoom` (optional) | `standard`, `maximize` | what the zoom box does (and the window registry's `maximize` and `restore`). `standard` (the default, Mac OS 8, every package but Windows 98): it toggles the window between the rect the user gave it and its standard state, the content's ideal size within the desktop less `--window-zoom-margin` (`zoomMode`, `idealSize`). `maximize` (Windows 95/98, WIG Ch.6 "Maximizing Windows" and "Restoring Windows", pp.84–85; the audit's 6.6; Windows 98 declares it): the box is "Maximize", "Restore" while maximized; the window's content box takes the work area (the desktop less the menu bar's band and the taskbar's) with its frame just outside it, as Windows grows a maximized window's rect by its frame (`classicyMaximizedWindowRect`); `zoomMode` and `idealSize` are ignored; the rect it had goes with the zoom (`ClassicyWindowZoom`'s `restore`) and is stored as the record's `restoreRect`, deleted on un-zoom, so Restore survives a reload; while maximized the root carries `classicyWindowMaximized` (base rule `max-height: none`) beside `expanded`, the window is not clamped on screen, its caption's drag is refused, its frame edges and grow box are not drawn, and it takes the work area again on mount, on a band change and on a desktop resize (§4.1, "Maximize and restore"). A primary window with only one of the zoom and collapse boxes draws the other unavailable beside it (`zoomDisabled`, `collapseDisabled`), Windows 95's Minimize and Maximize pair (Wine's `NC_DrawCaption`). A utility window has no Maximize button there (WIG Ch.8, p.164, Figure 8.16), so it draws no zoom box and a stored zoom is drawn unmaximized. Either way it is the store's `zoomed` flag, so a window maximized under one package is a zoomed one under another (clamped back on screen, un-zoomed to its `restoreRect`). The root gains no attribute or custom property for it |
| `window.titleDoubleClick` (optional) | `collapse`, `zoom` | what a double-click on the caption does. `collapse` (the default, Mac OS 8): it collapses the window while the desktop's `doubleClickTitleToCollapse` preference is on. `zoom` (Windows 95/98 as shipped, Wine's `NC_HandleNCLButtonDblClk`; Windows 98 declares it): it runs the zoom box's toggle (maximize or restore, under `window.zoom: "maximize"`) whatever the preference says (the preference stays stored and applies again under another package), and does nothing on a window that draws no zoom box or on a modal's caption, never a collapse (§4.1, "The caption's double-click"). The root gains no attribute or custom property for it |
| `window.frameEdges` (optional) | `move`, `resize` | what the four frame edges do. `move` (the default, Mac OS 8, whose frame is a drag region; every package but Windows 98): a press on an edge moves the window, as the title bar does. `resize` (Windows 95/98, WIG Ch.6 "Sizing Borders", p.83; the audit's 6.5; Windows 98 declares it): a resizable window drawn at its size has a sizing border, its root carrying `classicyWindowSizingBorder`: each edge (the frame's width, `--window-frame-inset`, `SM_CXFRAME`) sizes it from that edge and eight corner arms (`classicyWindowFrameCorner-<corner>-<h\|v>`, reaching `--window-title-bar-height` past the inside of the frame along each edge, as Wine's `NC_HandleNCHitTest` makes a corner `SM_CXSIZE` long) size both edges of their corner, with the registry's resize cursors; a press activates the window and takes the pointer's capture, the moving edges follow the pointer (`computeClassicyWindowEdgeResize`, below) and stop at the work area, the minimum size and the height reserve's cap, so the release clamp never moves a window just sized. A non-resizable window's edges (modals included) do nothing, and a maximized window draws none (§4.1, "Frame-edge sizing"). The root gains no attribute or custom property for it |
| `window.systemMenu` (optional) | `false`, `true` | whether windows have the window pop-up (system) menu. `false` (the default, every package but Windows 98): a right-click on the title bar shows the window's or its app's `contextMenu`, as anywhere in the window, the title bar's icon is inert, the window registry's `systemMenu` command reports `false`, and no key is bound. `true` (Windows 95/98, WIG Ch.6 "Title Bars", "Title Bar Icons", "Title Bar Buttons", pp.76–80; Ch.7 "The Window Pop-up Menu", p.102; Ch.8, pp.145 and 164; App. B, Table B.2, p.358; the audit's 6.2, 6.3, 7.10 and 8.7; Windows 98 declares it): the menu (Restore, Move, Size, Minimize, Maximize and Close; Move and Close on a modal; Move, Size and Close on a palette; each enabled as Wine's `MENU_InitSysMenuPopup` enables it; Close the bold default with ALT+F4; `classicyWindowSystemMenuItems`, below) opens at the pointer on a right-click anywhere in the title bar and on a window button's right-click on the taskbar, and drops from the caption's bottom-left on a press on its icon and on ALT+SPACE (the first item selected), with no Help item, the arrows walking it and ESC closing it; a double-click on the icon and ALT+F4 close the window through its Close box's path (veto included; nothing when it cannot close), and the menu's Move and Size run the keyboard modes (§4.1, "The window pop-up (system) menu"). `ClassicyDesktop` binds ALT+SPACE and ALT+F4 only under it (ALT+F6 and ALT+SHIFT+F6 follow `taskbar`, below). The root gains no class, attribute or custom property for it |
| `window.captionTooltips` (optional) | `false`, `true` | whether each title-bar box names itself in a tooltip. `false` (the default, every package but Windows 98): none. `true` (Windows 98 as shipped; Windows 95 had none, and the 1995 guidelines say nothing; Windows 98 declares it): a box shows its label ("Close"; "Maximize" or "Restore", "Minimize" under the shell's flags, else "Zoom" and "Collapse"; "Help" for a help box) after the pointer rests on it 500 ms, whatever Balloon Help says, hidden by a press on it (`ClassicyWindowTitleBar`'s `buttonTooltips`, §4.1). The root gains no class, attribute or custom property for it |
| `window.utilityTitle` (optional) | `false`, `true` | whether a utility window's (palette's) title bar shows its title. `false` (the default, every package but Windows 98): one title-less band, as Mac OS 8's and System 7's windoids. `true` (Windows 98: a WS_EX_TOOLWINDOW caption carries its title in the small caption font, Wine's `draw_nc_caption`; WIG Ch.8 "Palette Windows", p.163): the bar draws the title text before its band, no icon (`ClassicyWindowTitleBar`'s `utilityTitle`, §4.1). The root gains no class, attribute or custom property for it |
| `dialog.caption` (optional group `dialog`) | `plain`, `titled` | how a `modal` window is captioned. `plain` (the default, Mac OS 8, every package but Windows 98): the title it is given, a Close box only when `closable`, and an alert or a `movable={false}` modal fixed in place. `titled` (Windows 95/98, WIG Ch.8 "Appearance and Behavior", p.145, Figure 8.1; "Message Boxes", p.164; "Message Box Types", p.166, Figure 8.17; Windows 98 declares it): every modal's caption has a title (its app's display name when it is given none), a Close box (closing a `closable` modal, running `onCaptionClose` for any other, drawn unavailable with neither, as for a Yes/No message box) whose path the window pop-up menu's Close and ALT+F4 follow, and moves the dialog, an alert included (no `classicyWindowModalFixed`) (§4.1, "Dialog and message box captions"). Every other window is unaffected. The root gains no attribute or custom property for it |
| `menuBar.placement` | `screen`, `window` | `screen` (Platinum, System 7): the one menu bar across the top. `window` (Windows 98, under its taskbar; Storybook's `mirrored` package, with none): the screen bar renders nothing (it stays mounted and still dispatches and registers keyboard equivalents), and each window with an `appMenu` draws it in a `ClassicyWindowMenuBar` under its title bar |
| `taskbar` (optional group) | absent; `{ startLabel?, startBanner? }` | the Windows 95/98 shell's taskbar (WIG Ch.3 "The Taskbar", pp.15–16, Figure 3.1; Ch.9, p.175; Ch.10 "Taskbar Integration", pp.211–212). Absent (Platinum, System 7): `ClassicyDesktop` draws its Control Strip and no taskbar. Present (Windows 98: `{ startLabel: "Start", startBanner: { title: "Windows", edition: "98" } }`): it mounts `ClassicyTaskbar` (§4.7) in the Control Strip's place, at the same point among its children, and draws no Control Strip (its stored settings are kept; its modules are the taskbar's notification icons, and the menu bar extensions sit beside them); the taskbar's measured height is the band windows, Clean Up and every menu keep above, and each window's menu bar ends with the Help menu ("Window menu bars", below). The Start button opens the Start menu, and CTRL+ESC does too (§4.7, `ClassicyTaskbar`); ALT+F6 and ALT+SHIFT+F6 go to the focused app's next and previous window (§4.1, "The window pop-up (system) menu"). `startLabel` (1–24 characters, trimmed, no control character; `"Start"` when absent) is the Start button's label and the Start menu's accessible name. `startBanner` (`{ title, edition? }`, each one line of 1–24 characters, trimmed, no control character; absent, no banner) is the Start menu's banner, the vertical strip down its left side (`classicyStartMenuBanner`, its first child): `title` (`classicyStartMenuBannerTitle`), then `edition` (`classicyStartMenuBannerEdition`), which the package sets reading upward, the title bold. It is text in the layout, not art in the theme, so it is the same under every scheme, as Windows 98 drew its banner under every color scheme. Requires `menuBar.placement: "window"` (the schema refuses it beside a screen bar). The root gains no attribute or custom property for it |
| `menuBar.idleTimeoutMs` (optional) | a whole number of ms, `0` to `3600000` | how long an open menu waits, untouched, before it closes itself: read by every `ClassicyMenuProvider` given no `idleTimeoutMs` (the screen and window bars, contextual menus, pop-up bevel buttons' menus) through `useClassicyMenuIdleTimeout`. Absent (Platinum, System 7): 15000, HIGOS8 "Sticky Menus" (p.92). `0` (Windows 98): never, as a Windows menu stays until the next click (WIG Ch.7 "Drop-down Menu Interaction", p.97; Ch.14 "Timing and Navigational Interfaces", p.333) |
| `menu.keys` (optional) | `mac`, `windows` | how menus take the keyboard ("Menu keyboard and press tracking", §4.5). `mac` (the default, Platinum, System 7: Mac OS 8's and System 7's menus had no keyboard navigation, HIGOS8 "Sticky Menus" (p.92)): Return chooses the focused item as a click does, and nothing else is taken (a pop-up bevel button's menu keeps its own Up/Down walk and Escape); the root list never carries `focused`. `windows` (Windows 98; WIG Ch.7 "The Menu Bar and Drop-down Menus" (pp.97-98), "Pop-up Menu Interaction" (p.101)): roving focus through every menu tree (Up/Down wrapping, Right/Left into and out of submenus and across a bar's titles, Home/End, Return and Space, typing to the next item), Escape a level at a time (an open contextual menu included), F10 to a bar and back, a pop-up shown with focus outside it taking Escape, Up, Down and its access keys from the document, access keys typed in a menu and Alt with a title's (`menu.accessKeys`), and the `focused` state on the root list while the keyboard tracks |
| `menu.submenuDelayMs` (optional) | a whole number of ms, `0` to `10000` | a cascading menu's pointer time-outs ("Menu keyboard and press tracking", §4.5). Absent (Platinum, System 7): a hovered submenu opens at once and stays open until another opens or the menus close, and a pop-up menu's submenus open on a click. Set (Windows 98: 400, `SPI_GETMENUSHOWDELAY`; WIG Ch.7 "Cascading Menus", pp.104-105): it waits that long under a resting pointer before opening (a leave cancels it), an open one closes that long after the pointer rests on another item of its list unless the pointer returns to it first, a pop-up menu's open on hover too, and a dimmed item's never on hover. Bar titles switch at once either way; a click, Return or an arrow key opens at once |
| `menu.disabledItems` (optional) | `skip`, `browse` | how the menus' keyboard treats a dimmed item. `skip` (the default, as Mac OS menus and the pop-up bevel buttons' menus did): Up, Down, Home, End and typing pass over it. `browse` (Windows 98; WIG Ch.7 "Menu Items", p.107: disabling "does not prevent the user from browsing or choosing it"): it is tracked like any other, and choosing it does nothing |
| `menu.accessKeys` (optional) | `explicit`, `auto` | which menu titles, menu items and control labels have an access key (`data-classicy-part="access-key"`; "Menu keyboard and press tracking", §4.5; `ClassicyControlLabel`, §4.4). Absent (Platinum, System 7: Mac OS had no access keys): none, a given `accessKey` included, so a Mac menu or label draws, names and takes nothing new. `explicit`: those given an `accessKey` alone. A menu's keys are typed through the menu keyboard (`menu.keys` `"windows"`); a label's Alt and key work under either value. `auto` (Windows 98; WIG Ch.7 "Menu Titles" (p.106), "Menu Item Labels" (p.109); Ch.8 pp.148-149): every other titled item, and every other label of a focusable control and every other `ClassicyButton` (OK and Cancel excepted, which Return and Escape reach: WIG Appendix B Table B.5), takes the first character of its text that no sibling (the menu's items, the bar's titles, the window's labels and buttons) holds: its first letter, a later word's first letter, a consonant, then a vowel (WIG Ch.4 "Access Keys", p.27), an explicit key reserved first, so the pick never takes it (Windows 98's Start menu, Favorites "a" and Find "F", passes both); `""` opts one out; a `ClassicyTabs` tab takes only one given. The bundled menus and message boxes give Windows 98's letters through `useClassicyBundledAccessKeys()`, which returns a key only under this key (the remaining chapters' audit's 4.12). Under it, Alt and a title's or a control's key wins over a menu item's Option (⌥) equivalent of the same chord (4.14: the access-key listeners run in the capture phase and `preventDefault`), and two siblings sharing a key log a development warning (`"Menu"`, `"Dialog"`) |
| `menu.shortcutSpelling` (optional) | `glyphs`, `names` | how `ClassicyKbd`'s `inline` form, a menu item's keyboard equivalent, and `ClassicyKeyboardEquivalentField`'s display spell a chord. `glyphs` (the default, Platinum, System 7): ⌃⌥⇧⌘ and the key. `names` (Windows 98; WIG Ch.7 "Shortcut Keys in Menu Items", p.110: "Ctrl+key ... and Shift+key", "Fn"): the keycaps' names joined by `+`, "Ctrl+Shift+S", ⌫ Backspace, ⌦ Del, Escape Esc, the arrows Up, Down, Left, Right (`formatKeyboardShortcutNames`); ⌘ as `Ctrl`, first, while `keyboard.command` is `"ctrl"`, and for a `nativeShortcut` item off a Mac whatever it says (the remaining chapters' audit's 1.12 and 5.30; WIG Ch.5 pp.67-68: the Edit menu's Undo Ctrl+Z, Cut Ctrl+X, Copy Ctrl+C, Paste Ctrl+V, Select All Ctrl+A), else `Win`; and the Edit menu's Clear shows the Delete key, "Del", as Windows 98's editors do (`useClassicyEditMenu`, a native key). Display only: the chord fires as before |
| `menu.emptySubmenus` (optional) | `leaf`, `placeholder` | an item given an empty `menuChildren`. `leaf` (the default): a plain item, chosen as any other. `placeholder` (Windows 98, as its Start menu and Favorites show an empty folder): a submenu of one dimmed "(Empty)" item (id `<id>_empty`, no access key) |
| `menu.itemHelp` (optional) | `balloon`, `statusBar` | where a menu item's help (`ClassicyMenuItem.balloon`) goes (the audit's 12.13; §4.5). `balloon` (the default, Platinum, System 7: Mac OS 8's Balloon Help): a balloon beside the item while balloons are on. `statusBar` (Windows 98; WIG Ch.12 "Status Bar Messages", pp.276-277, Figure 12.7): no balloon; while the item is highlighted (the pointer on its row, or the keyboard's focus) its `balloon.content`, or `balloon.disabledContent` while it is disabled, is the menus' status text (`useClassicyMenuStatusText`), `""` for an item with none, from the menu's opening to its closing; a `ClassicyPlacard` with `menuStatus` in the active window shows it in place of its children. A `ClassicyBevelButtonPopup` outside any window (the Start menu, the tray, the Control Strip) gives none. Recorded choices: the text runs while any menu tree that gives it is shown, page-wide (MenuHelp's simple mode), and no bundled window has a status placard, so the capability is shown in the `Appearance/Windows 98/ToolTips` story |
| `menu.confirmEllipsis` (optional) | `true`, `false` | whether a confirming item (`ClassicyMenuItem.confirms`: Empty Trash, Reset PRAM, whose command only opens a warning alert) takes an ellipsis (the audit's 1.13; §4). Absent or `true` (Platinum, System 7: HIGOS8 Ch.4 "Menu Items"): `ClassicyMenu` appends "…" ("Empty Trash…", "Reset PRAM…", byte for byte as before). `false` (Windows 98: WIG Ch.7 "Types of Menu Items", pp.107-108, "Don't use an ellipsis for commands that only display a message confirming the action"): the title as given, "Empty Trash" and "Reset PRAM" (with 1.15's names, L4-L's, the Windows title reads Explorer's "Empty Recycle Bin"). It applies to every menu, the contextual menus and the window menu bars included, since each draws through `ClassicyMenu` |
| `menu.standardShortcuts` (optional) | absent, `windows` | the standard shortcut keys a bundled document app's File menu carries (WIG Appendix B Table B.2, p.358: CTRL+O Open, CTRL+S Save, "Avoid assigning these keys to functions other than those listed"; the audit's B.4). Absent (Platinum, System 7, whose ⌘O and ⌘S the browser keeps): SimpleText's Open… and Save carry none. `windows` (Windows 98): they carry `⌃O` and `⌃S`, spelled Ctrl+O and Ctrl+S under `shortcutSpelling: "names"`, which the menu-shortcut dispatcher matches on `e.ctrlKey` and claims with `preventDefault`, so on a Windows host the browser's Open and Save Page never run (Chrome, Edge and Firefox let a page take both) |
| `keyboard.command` (optional) | `metaOrCtrl`, `ctrl` | which key a Command (⌘) keyboard equivalent answers to (the remaining chapters' audit's 4.19). `metaOrCtrl` (the default, Platinum, System 7): Command or Control, so a ⌘ equivalent works on any keyboard. `ctrl` (Windows 98; WIG Ch.4 "Shortcut Keys" (p.28), Appendix B Table B.3 (p.359): the Windows keys are for the system's own functions): Control alone, and a key pressed with the Windows key (`metaKey`) satisfies no shortcut: `shortcutMatchesEvent`, `canonicalChordsFromEvent` (so `ClassicyShortcutDispatcher` and `findMenuItemByShortcut`, unchanged), `classicyCommandKeyHeld` (`useKeyboardEquivalents`' and the keyboard-equivalent dialog's Command-period, HyperCard's editor keys) read it store-free at call time, so Win+letter runs no command and Win+period cancels nothing; `keyboardShortcutFromEvent` records Control as ⌘ on any host and a Windows-key chord as nothing; under `menu.shortcutSpelling` `"names"` a ⌘ chord reads `Ctrl+` |
| `keyboard.editableShortcuts` (optional) | `false`, `true` | `true` (Windows 98; the remaining chapters' audit's 4.15; WIG Ch.4 "Shortcut Keys" (p.27): "let the user change shortcut assignments where possible"): the bundled apps' menu shortcuts take the user's own. `System.Manager.Desktop.shortcutOverrides` maps a stable shortcut id (`CLASSICY_BUNDLED_MENU_SHORTCUTS`: the item's own id where it is stable, `${appId}_close_window` and `${appId}_quit`; `finder_file_open`, `finder_file_move_to_trash` and `finder_edit_select_all` for the Finder windows' and the desktop's items alike; `SimpleText.app_file_open`, `SimpleText.app_file_save`; HyperCard's `view_hypercard_tools`, `view_hypercard_inspector`) to a canonical chord (`"control+o"`), written by `ClassicyDesktopSetShortcutOverride { itemId, shortcut, defaultShortcut? }` (the item's own chord again removes the entry, and the map goes with its last) and `ClassicyDesktopResetShortcutOverrides { itemIds? }`, both only under this key, so Platinum's and System 7's persisted bytes never change; absent from the default state, kept by `sanitizeStateForPersistence`, validated on load (`migrateClassicyState`: usable ids, 1-128 characters and no prototype name, holding a chord with Command, Control, Option or a function key, canonical; the rest dropped). Applied where each menu is built: every bundled builder that sets a `keyboardShortcut` resolves it through `useClassicyMenuItemShortcuts()` / `useClassicyMenuItemShortcut(itemId, chord)` (the stored chord, in a menu item's form, while this key is on, else `chord`), so the menu bar's claims (`collectMenuChords`), `ClassicyShortcutDispatcher`'s `findMenuItemByShortcut` and the chord a menu draws follow with no change to `Desktop/MenuBar/`; a host's own items keep their chords. `ClassicyControlPanels` mounts the Keyboard control panel (`ClassicyKeyboardManager`, `KeyboardManager.app`, "Keyboard") only under this key, so the Apple menu, the Control Panels folder and the Start menu list it only then: its Shortcuts tab lists, under each mounted app's display name, the catalog's commands, each a `ClassicyKeyboardEquivalentField` ("Change…") whose `inUse` is the app's other commands at their current chords and the browser's edits (⌘Z, ⌘X, ⌘C, ⌘V, `CLASSICY_NATIVE_EDIT_SHORTCUTS`), a change applying at once, and Reset (R) restores every app's own. Recorded: Windows 98 had no such page (its programs' shortcuts were fixed; the WIG asks for one "where possible"), so the panel is Classicy's; the Edit menus' native shortcuts (the browser performs them), modifier-less chords (Finder's Delete ⌦) and the screen bar's Show Balloons ⌥H (a shell item) are not listed; a chord needs Control (⌘ under `keyboard.command` "ctrl") or a function key, the dialog's rule (WIG p.27: Ctrl combinations and function keys), though a current Alt chord (⌥W, ⌥Q) stays. Absent or `false` (Platinum, System 7, whose equivalents are the application's): every chord is the app's own, a stored override is kept but never applied, and no Keyboard panel is mounted |
| `keyboard.contextMenuKey` (optional) | `false`, `true` | `true` (Windows 98; WIG Ch.7 "Pop-up Menu Interaction" (p.101), Appendix B Tables B.2 and B.3): Shift+F10 and the Application (ContextMenu) key open the focused element's contextual menu, as a right-click on it does (`ClassicyContextualMenuProvider`, "Menu keyboard and press tracking", §4.5). The menu is the focused selection's (4.17, 11.4, B.6; WIG Ch.4 p.28, App. B Table B.2): a file view's selected item's (`itemContextMenu`) or the desktop's selected icon's, at the center of the item's icon (Explorer's LVIR_ICON center, ReactOS's `CDefView::OnContextMenu`; the audit's review), and a `contextmenu` the browser raises with no pointer position is sent the same way; a text field's opens at its center (Wine's `EDIT_WM_ContextMenu`, recorded by L4-G2) (§4.5, "Menu keyboard and press tracking"). Absent or `false` (Platinum, System 7: Mac OS contextual menus open from a Control-click alone, HIGOS8 "Contextual Menus" (p.93)): neither key is taken |
| `finder.commands` (optional) | `mac`, `windows` | which commands Finder's and the desktop's menus offer ("Icon view selection", §7). `mac` (the default, Platinum, System 7): Mac OS 8's menus byte for byte: an item's Move To Trash, or Restore in the Trash, with no default item (HIGOS8 "Contextual Menus" (pp.94-95): "you should not set a default item"), none on a desktop file, folder or app icon, a folder window's File menu Close Window, Close All Windows and Move To Trash, its View menu View as Icons and View as List, no white-space menu, Delete with no confirmation and Mac OS 8's alert on an Extension. `windows` (Windows 98; WIG Ch.1 "Understanding Users" (p.8); Ch.5 pp.45, 61, 67, 69; Ch.7 "Icon Pop-up Menus" (pp.102-103); Ch.9 p.176; Ch.10 pp.199-200; App. A Table A.1 note 3 (p.350); Windows 98 SE Explorer's menus and letters, shell32.dll; the audit's 1.21, 5.23, 5.28, 5.39, 5.40, 9.3, 10.3, 10.6, A.4): every item's menu, a desktop file's, folder's, app's and drive's included, leads with Open, its default item (`isDefault`), the command a double-click runs, an item's then its handler's verbs (`registerApp`'s `verbs`), Create Shortcut, Delete (Del) and Rename; a drive's and the Trash's icon end with Create Shortcut, which offers the desktop ("File shortcuts", §7); an Extension's leads with Properties, which (as its double-click) opens its control panel (`classicyExtensionControlPanelId`); a folder window's File menu is Open ⌃O, New ▸, Create Shortcut, Delete, Rename, Close; its View menu Large Icons, Details, Arrange Icons ▸ (by Name, Type, Size, Date) and Line Up Icons; its white space's menu (`backgroundContextMenu`) View ▸, Arrange Icons ▸, Line Up Icons, Paste, Paste Shortcut, New ▸ and Properties (the folder's); the desktop's (`useClassicyDesktopCommands`, `Desktop/ClassicyDesktopCommands.internal.tsx`, which `ClassicyDesktop` draws: the bar's File, Edit and View, Special after them, and the white-space menu in place of the desktop's own) File ▸ Open, New ▸, Create Shortcut, Delete, Rename, Edit ▸ Cut, Copy, Paste, Paste Shortcut and Select All, View ▸ Arrange Icons ▸ (by Name, Type) and Line Up Icons, and on its white space Arrange Icons ▸, Line Up Icons, Paste, Paste Shortcut, New ▸ and Properties; Cut, Copy, Paste and Paste Shortcut (WIG Ch.5 "Command Method" (pp.59-61), "Command Method Transfers" (p.66); the audit's 5.28; shell32.dll's "Cu&t", "&Copy", "&Paste" and "Paste &Shortcut", access keys t, C, P and S) sit in an item's menu after Open and the verbs (Cut and Copy; a Trash item's Cut alone, whose Paste takes it out of the Trash), in a folder window's Edit menu before Select All (Ctrl+X, Ctrl+C and Ctrl+V shown, native keys the browser takes, `onClipboardCommand`, and the desktop's hook, never in a text field) and on the white spaces (Paste and Paste Shortcut, the first pasted item at the menu's point), and fill and paste the file clipboard (§7 "Cut, Copy and Paste": a Paste moves a Cut's items, emptying it, or copies a Copy's, "Copy of <name>", keeping it; the pasted items selected; a cut item drawn `classicyFileCut` until a Paste, another Cut or Copy, or Escape); New ▸ makes "New Folder" (2)… or a registered type's "New <Type Name>" (`registerApp`'s `creates`) and starts its name's edit in place (the icon view's, the list view's and a desktop icon's field); Create Shortcut makes "Shortcut to <name>" ("Shortcut (2) to <name>"…, a `file_shortcut`) beside each item, placed and selected, or offers the desktop where none may be made; every Delete route asks Windows 98 SE's "Confirm File Delete" (Folder, Multiple File) box first while Finder is mounted (`classicyDeleteConfirms`). Properties (WIG Ch.2 "Putting Theory into Practice" (pp.12-13); Ch.5 "Properties" (p.51), "View Shortcuts" (p.47); App. B Table B.2 (p.358); the audit's 2.2, 5.27, B.10; shell32.dll's "P&roperties", access key r) ends every item's menu after a separator (an Extension's but its own, whose leading Properties is its control panel), a Desktop Folder item's, a drive's (`buildDriveContextMenu`'s `properties`), an app shortcut's (`ClassicyApp`'s stored menu) and the Trash's; a folder window's File menu holds it after Rename (the selection's, else the folder's own), and the desktop's File menu after Rename (the selected icons', else Display Properties); Alt+Enter (⌥↩ where the browser delivers it) and an Alt double-click run it on the selection in a folder window (`ClassicyFileBrowser`'s `onPropertiesItems`) and on a desktop icon. It opens the items' property sheet (`ClassicyAppFinderPropertiesOpen { paths } \| { appId }`, `ClassicyFilePropertiesWindow`, §7 "Property sheets"), or brings the open one forward; the empty desktop's Properties (its white-space menu's, last) opens Display Properties, the Appearance control panel on its Desktop tab (`openClassicyAppAtTab`), or brings it forward as it stands when it is open, as Windows activates an open control panel. Read with `layout.finder?.commands === "windows"` (`useClassicyWindowsFinderCommands()` in components) |
| `files.names` (optional) | `mac`, `windows` | how names are written (`File/ClassicyFileNames.ts`). `mac` and absent (Platinum, System 7; HFS): a name may hold anything but `:`, and the file dialog's New Folder prompt opens empty. `windows` (Windows 98; WIG Ch.10 "File Naming Conventions" (p.210); the audit's 10.9 and 10.10): a name may hold none of `\ / : * ? " < > \|` (`isClassicyValidFileName`; the WIG lists eight, Windows 98 as shipped refused the quotation mark too), a rename refused in Windows 98's "Rename" box, "A filename cannot contain any of the following characters:" and the nine (`CLASSICY_WINDOWS_FILE_NAME_REFUSAL`, shell32.dll), the file dialog dimming Save and Create for such a name, its New Folder prompt reading the refusal while the name holds one; and the New Folder prompt offers the folder's first free "New Folder", "New Folder (2)", "New Folder (3)"… (`classicyFirstFreeName`; Windows 98's parentheses over the WIG's "Document 2"), selected. The Trash's clash names and the derived folders keep their own numbering |
| `files.unregisteredOpen` (optional) | `default`, `openWith` | what opening a file no application but the Finder opens does (Finder's `ClassicyAppFinderOpenFile`, its last route: the type's `fileTypeHandlers` entry is the Finder's, or names no loaded app). `default` and absent (Platinum, System 7): the Finder's own plain file window (the generic OpenFile queue), else the alert "Finder cannot open the file type you requested.". `openWith` (Windows 98; WIG Ch.10 "Registering File Extensions" (p.192): Open With is an unregistered type's default command; the audit's 10.1): the open waits in Finder's data (`openWith: { path, trust }`, session-only) and Finder shows Windows 98 SE's Open With dialog (`ClassicyOpenWithDialog`, shell32.dll's words): "Click the program you want to use to open the file '<name>'.", "Choose the program you want to use:" (access key C) over the mounted apps but the Finder whose manifests declare their own `<prefix>OpenFile` or that handle any file type (`useClassicyOpenWithApps`, by display name), "Always use this program to open this type of file" (access key u, checked as Windows 98 opens it; it dispatches `ClassicyAppSetDefaultFileTypeHandler`), OK, which opens the file in the chosen app through `routeClassicyAppOpenFile` under the trust its open arrived with, or this action's when that is the lesser (`ClassicyAppFinderOpenWithChoose { appId }`), and Cancel (`ClassicyAppFinderOpenWithClose`). Windows 98's Other… and its line "If the program you want is not in the list, click Other." (no program browser) and "Description of '<ext>' files:" (no store of type names) are not shown. Under `finder.commands: "windows"` the item's first menu command, its default, reads "Open With…" for such a file (`classicyFinderOpensWithDialog`, `Finder/FinderContext.tsx`). Read with `layout.files?.unregisteredOpen` |
| `files.extensions` (optional) | `shown`, `hideRegistered` | whether names show their extension. `shown` and absent (Platinum, System 7): every surface shows the stored name. `hideRegistered` (Windows 98; WIG Ch.10 "System Naming Conventions" (p.210); Folder Options' "Hide file extensions for known file types", on by default; the audit's 10.8): a file (never a folder or a drive) whose type an application other than the Finder opens (`fileTypeHandlers`; `classicyFileTypeIsRegistered`) is shown without its final extension (a final `.` and one to five ASCII letters or digits, one at least a letter, after a name of its own: "Read Me.txt" reads "Read Me", "Version 1.2" and ".profile" stay) in the icon view's labels, the list view's names, a Desktop Folder item's label, the property sheet's name and caption and the Open With prompt (`useClassicyDisplayFileName()`; store-free `classicyDisplayFileName(name, entry, packageId?, { fileTypeHandlers, hideFileExtensions })` and `classicyHiddenFileExtension`, `File/ClassicyFileNames.ts`, which take the handler map as an argument, a store-free function reading no store); a rename in place (the icon view, the list view, a desktop icon, the property sheet) edits the shown name and keeps the extension; Finder Preferences' Views tab offers "Hide file extensions for known file types" (`ClassicyAppFinderSetHideFileExtensions { hide }`, Finder's persisted `hideFileExtensions`, on unless false). Finder's windows show folders, whose names are never shortened, so their titles are unchanged. Windows 98 only hid a registered extension (the registry's): Classicy's types are not keyed by extension, so the rule is the type's handler and the extension's shape. Read with `classicyFileExtensionsHidden(layout, hideFileExtensions?)` |
| `transfer.activateDropWindow` (optional) | boolean | whether a drop activates the window it lands in. Absent or `false` (Platinum, System 7; Mac OS 8's Finder): a drag moves the items into an inactive window, which stays inactive. `true` (Windows 98; WIG Ch.5 "Direct Manipulation Method" (p.62): "the user can drop an object in an inactive window. This action activates the window"; the audit's 5.31): after a drop that moved something into a Finder window that is not the `active` one, Finder's `onMoveItems` focuses it (`activateClassicyDropWindow(target, dispatch)`, `File/ClassicyFileMove.ts`: the `.classicyWindow` holding the drop target's element, when it is the Finder window of the `.classicyFileBrowserFill` root around it, keyed by that root's `data-classicy-drop-folder`, gets `ClassicyWindowFocus`); a drop on the desktop, a drive, the Trash icon, the active window or another app's window does nothing. The desktop's own drops onto a folder (`ClassicyDesktop`'s `moveDesktopItems`) do the same once something went. The `transfer` group holds the remaining chapters' audit's transfer keys |
| `transfer.secondaryButton` (optional) | `menu` | what a button-2 drag of files does. Absent (Platinum, System 7; Mac OS 8's Finder): a secondary press never drags, it opens the item's menu. `menu` (Windows 98; WIG Ch.5 "Nondefault Drag and Drop" (pp.62-63), Figure 5.13, "Canceling a Drag and Drop Transfer" (p.64); Ch.11 "Direct Manipulation" (pp.224-225); App. A Table A.1; the audit's 5.33, 11.7, A.5): `ClassicyIcon` with `onFileDrag`, a file browser's list rows and the desktop's file icons drag on button 2 too, ending only at its release; the item's own menu the press asked for is closed as the drag starts, and the release over a target shows Windows 98 SE's transfer menu at the pointer (`useClassicyFileDropMenu`, `File/ClassicyFileDropMenu.ts`; shell32.dll's menu 200: Move Here (M), Copy Here (C), Create Shortcut(s) Here (S), a separator, Cancel; menu 201, Move Here and Cancel, over the Trash), the plain drop's command bold (`isDefault`: Move Here, or Copy Here with Control held, as the copy modifier "may be used with either mouse button"), an effect the items cannot take left out (`classicyFileDropEffects`), the browser's `contextmenu` after the release swallowed. Choosing an item makes that transfer (`onMoveItems`, `onFileDrag`, `onMoveFilePaths` with its effect; a copy or shortcut in the items' own folder is made there); Cancel, Escape or a click elsewhere makes none. Create Shortcut(s) Here writes L4-A2's file shortcuts (the section left it out for want of them). A release over nothing drops nothing |
| `transfer.copyModifier` (optional) | `ctrl` | the modifier a file drag reads for its drop's effect. Absent (Platinum, System 7; Mac OS 8's Finder): every drop moves. `ctrl` (Windows 98; WIG Ch.5 "Shortcut Keys for Transfer Operations" (pp.67-68): "CTRL+drag ... a copy operation", "Direct Manipulation Transfers" (p.67), Figure 5.16; App. A Table A.3 and notes 2-3; the audit's 5.34, A.8): Control held at the release copies (`fs.copy`, "Copy of <name>" where the name is taken, as in the items' own folder), Control with Shift makes shortcuts (the shell's own rule, ReactOS's `CFSDropTarget::DragEnter` as Windows' drop targets take it; the 1995 table lists Control alone), read on every move, on every Control and Shift press and release while the outline is shown, and at the release, never at the press (notes 2-3: "releasing CTRL before the button reverts"); a press that began with Control on a Mac host (`isClassicyMacPlatform()`, its secondary click) moves throughout. A target that takes a move alone (the Trash, the Recycle Bin's menu 201) takes a move, and so does one where no dragged item may be copied. The desktop root's `data-classicy-drop` reads `copy` or `link` meanwhile (§4.0.1), which Windows 98 draws as the arrow with a plus or the shortcut curl. Finder's drop handler copies or links by the effect (`transferClassicyFileSystemItems`); the desktop's own drops onto a folder hand the effect to `onMoveFilePaths`, which `ClassicyDesktop`'s `moveDesktopItems` honors (`transferClassicyFileSystemItems`: a move, a copy or shortcuts); a copy or shortcut let go on the desktop itself is made by the icon |
| `transfer.autoScroll` (optional) | boolean | how a file drag scrolls the area under it. Absent or `false` (Platinum, System 7, and every package before: lane 2's automatic scrolling): while the pointer rests within a line step of an edge, a line per press-repeat interval. `true` (Windows 98; WIG Ch.5 "Scrolling When Transferring by Dragging" (pp.64-65), Figure 5.14; the audit's 5.35, extending 6.11): the WIG's velocity rule with Windows 98 SE's own figures, read from shell32.dll's `DAD_AutoScroll` (the WIG leaves the hot zone and threshold "XXX"; Wine's and ReactOS's are stubs): samples at the drag's start, on each move and every 100 ms (the WIG's figure), three kept; a line toward an edge when the velocity is at most 20 (`|Δx| + |Δy|` times 1024 over the milliseconds, around the ring), the pointer is within the icon size (32) inside the viewport's edge or the small icon size (16) outside it, over its scroll bar, 250 ms have passed since the last scroll (`GetDoubleClickTime() / 2`, where the section had guessed OLE's 50-ms `DD_DEFSCROLLINTERVAL`), and the axis is not at its end (§7) |
| `transfer.desktopIconDrag` (optional) | `live`, `outline` | how a desktop icon that stands for no file (an application, a drive, the Trash) is dragged. Absent or `live` (Platinum, System 7; Mac OS 8): the icon itself follows the pointer (with `mouse` and `input.escapeCancels` as they are). `outline` (Windows 98; WIG Ch.5 "Direct Manipulation Transfers" (p.66): "the object remains at its original location until the transfer completes", "Canceling a Drag and Drop Transfer" (p.64); the audit's 5.36): button 1 drags a dotted outline of every selected icon (`startClassicyFileDrag`, the icons' images and labels) while the icons stay put; only the desktop takes it (`canDrop`: a folder, a drive or the Trash neither highlights nor accepts it, and the desktop root reads `data-classicy-drop="none"` there); let go on the desktop, the icons move as far as the pointer did (one `ClassicyDesktopIconMove`, which carries the selection); Escape or a lost pointer stream leaves them where they were |
| `tree.keys` (optional) | `mac`, `windows` | how the keyboard drives a `ClassicyTree`. `mac` (the default, Platinum, System 7, as Mac OS 8's list views): Up, Down, Home, End and typing move the keyboard row, ⌘→ / ⌘← open and close the focused branch, and a bare Right or Left Arrow does nothing (its default left to the browser). `windows` (Windows 98; WIG Ch.7 "Tree View Controls", pp.123-124; comctl32's TREEVIEW_KeyDown): a bare Right Arrow expands a closed branch or moves to an open one's first child (a leaf stays), a bare Left Arrow collapses an open branch or moves to the row's parent (a closed root row stays), Shift allowed and Alt left to the browser, the key's default taken; a dimmed branch never toggles. Under `windows` the chords give way to the bare arrows and scroll instead, as comctl32's tree view takes every Control key (`TREEVIEW_KeyDown` hands it to `TREEVIEW_ScrollKeyDown`; WIG App. B Table B.1, p.357; the audit's B.3): Control (or ⌘) with Up or Down scrolls the tree's scroller one row (a registered scroll area's through its own `scrollBy`, else the nearest ancestor that scrolls), with Left or Right a row's height sideways, with Page Up or Page Down the page's whole rows, with Home or End to its top or bottom, the keyboard row and the selection staying put and the key's default taken. A `ClassicyTable`'s tree rows (`getSubRows`, the Finder's list view) read the same key for their expand keys (one key for both, recorded): ⌘→ / ⌘← (or Control) under `mac`, a bare Right and Left Arrow (Shift allowed) under `windows`, where the chords expand nothing. Read with `classicyWindowsTreeKeys(layout)` (`Keyboard/ClassicyListKeys.internal.ts`) |
| `balloonHelp.placement` (optional) | `anchor`, `pointer` | where `useClassicyBalloonHelp` (`ClassicyBalloonHelp`, the desktop icons' balloons) shows help (§4.8). `anchor` (the default, Platinum, System 7): Mac OS 8's balloon against the anchor, after the delay from the pointer's arrival. `pointer` (Windows 98; WIG Ch.7 "Tooltip Controls", p.133; Ch.12 "Tooltips"): a tip at the resting pointer, below it (`classicyBalloonHelpPointerBelow`, offset by the package) or above the anchor at the desktop's bottom (`classicyBalloonHelpPointerAbove`), moved left at its right edge, with no tail, hidden by a press on the anchor until the pointer leaves |
| `balloonHelp.contextHelp` (optional) | `whatsThis` | context-sensitive Help (the audit's 12.2, 12.3, 12.4 and B.5; §4.8). Absent (Platinum, System 7: Mac OS had no What's This? or F1): nothing; F1 and Shift+F1 stay the browser's, and `startClassicyWhatsThis` and `showClassicyContextHelp` do nothing. `whatsThis` (Windows 98; WIG Ch.12 "Context-Sensitive Help", pp.273-275, Figures 12.1-12.4; App. B Table B.2, p.358): What's This? (`startClassicyWhatsThis`, Shift+F1) sets a session-only mode on the active window, shown by `html.classicyWhatsThisMode` and the `help` cursor role over the active window (Figure 12.2); a click on an element `useClassicyBalloonHelp` describes shows its help as a pop-up (`classicyBalloonHelpContext`) at the click and ends the mode, one on nothing described keeps it, a menu title or button 2 on a `ClassicyContextualMenuTarget` passes through and keeps it until the menu closes, and Escape, a press outside the window or the command again ends it. F1 shows the focused element's help below it, or, with none, dispatches Help Topics (`APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT`); a right-click on a described control in a window that opens no menu shows a menu holding "What's This?" (W), which shows its help at once (Figure 12.4). Recorded choices: the mode's class is on the document element, not the window's root (the brief's move: the root is the shell's `ClassicyWindow`); the pop-up is WinHelp's placement as Wine's winhlp32 has it, centered across the click with its top there; the dismissing press or key is taken, as WinHelp's pop-up took it; choosing a menu item while the mode holds runs it (Windows would show the item's help, but no Windows 98 menu item carries any). Two commands start it beside Shift+F1: a window bar's Help ▸ What's This? under a taskbar (after Help Topics, access key W, ⇧F1 drawn as `nativeShortcut`, so the key hook alone runs it; `classicyWindowSystemHelpItems`), over that bar's window, and a dialog's "?" caption box (`ClassicyWindowTitleBar`'s `onHelp`, which `ClassicyWindow` passes for a non-alert `modal`, or a modeless window with `contextHelp`, whose content holds a described control, `classicyHasHelpAnchorWithin`), over the dialog |
| `balloonHelp.unlabeledTips` (optional) | boolean | absent or `false` (Platinum, System 7): an icon-only `ClassicyBevelButton` has its accessible name only. `true` (Windows 98; the audit's 12.9; WIG Ch.12 "Tooltips", p.276, Figure 12.6; App. C "User Assistance", p.364): a `ClassicyBevelButton` with no text children and an accessible name (`aria-label`, else `iconAlt`) shows that name as its ToolTip, balloon help on or off (`useClassicyBalloonHelp`'s `force`), the tip's id in its `aria-describedby` while it shows; a button passing `nameTip={false}` shows none (`ClassicyAlert`'s Help, which Windows 98's message box draws as a push button reading "Help", 12.14, so a tip would repeat its text: the audit's review) |
| `balloonHelp.delayMs` (optional) | integer 0-60000 | the wait before a tip shows where its config names no `delay` (the audit's 12.11; §4.8). Absent, 600 (Mac OS 8's balloons). Windows 98: 500, the double-click time, as Wine's `tooltips.c` sets TTDT_AUTOMATIC from it |
| `balloonHelp.autoPopMs` (optional) | integer 1-60000 | absent, a shown tip stays until the pointer leaves. Given (Windows 98: 5000, ten times the delay, TTDT_AUTOPOP), a shown tip hides after that long without a pointer move over its element (each move restarts it, as ID_TIMERPOP), and stays hidden until the pointer leaves (the audit's 12.11; WIG Ch.12 "Tooltips", p.276: "or after another time-out"). Recorded choice: a move after the time-out shows nothing until the pointer leaves, where Wine would wait again |
| `balloonHelp.reshowMs` (optional) | integer 0-60000 | absent, every tip waits its delay. Given (Windows 98: 100, a fifth of the delay, TTDT_RESHOW), a tip whose pointer arrives within that long of leaving another shown tip's element (any anchor's, page-wide) waits that long instead, for its whole visit (the audit's 12.11). Recorded choice: the WIG's "display the new tooltip immediately" (p.276) gives way to the reshow time Windows ships (Wine's "moved from one to another"); the previous tip must have shown |
| `balloonHelp.hideOnPress` (optional) | boolean | absent, a press hides a tip only at the pointer (`placement` `pointer`); a balloon at the anchor stays through it. `true` (Windows 98; the audit's 12.11; WIG Ch.12 "Tooltips", p.276: "until the user presses the button"): a press (`pointerdown`, `mousedown`) on the element hides the tip, or cancels its wait, until the pointer leaves, under either placement. Recorded choice: lane 2's "until the pointer leaves" (WIG Ch.7 p.133), where Wine waits again on the next move |
| `balloonHelp.activeWindowOnly` (optional) | boolean | absent, a tip shows in any window. `true` (Windows 98; the audit's 12.12; WIG Ch.12 "Status Bar Messages", p.276: "Like tooltips, the window typically must be active"): an element in an inactive window (its `.classicyWindow` root without the `active` state) shows no tip, a shown one hides when its window goes inactive, and the pointer's next move or arrival starts again once it is active; an element outside any window (desktop icons, the taskbar) is unaffected |
| `text.wordSelect` (optional) | `native`, `trailingSpace` | what a double-click in a `ClassicyInput` or a `ClassicyTextEditor` selects (WIG Ch.5 "Selection Shortcuts", p.44; the audit's 5.19). `native` (the default, Platinum, System 7, as TextEdit selected the word alone): what the browser selects, the word alone on macOS and Linux hosts. `trailingSpace` (Windows 98): once the browser has selected the word, `extendClassicyWordSelection` (`App/ClassicyWordSelect.internal.ts`) extends the selection forward over the spaces after it (U+0020, U+00A0), never a line break, a tab or a punctuation mark, as user32's edit control takes the word and the space after it; on a Windows host the browser has taken them already, and nothing changes |
| `edit.scope` (optional) | `any`, `window` | which field the Edit commands (`classicyEditCommands`, the bundled Edit menu) act on when the focus is not in one, a menu click having taken it (WIG Ch.5 "Operations for a Multiple Selection", p.44; the audit's 5.21). `any` (the default, Platinum, System 7, today's rule, a candidate for their check against HIGOS8 since the bug is under every package): the field last focused, wherever it is, so a word selected in SimpleText was deleted by Edit ▸ Clear chosen in another window. `window` (Windows 98): the last field only while its `.classicyWindow` root carries `active` (the focused window, a modal, a utility palette, each of which draws active), else none: every command does nothing, Undo has nothing to undo, and a field outside every window is no target. A focused field is the target under either. The undo state is read again when a press or its release activates another window (a tick after it, once the window's class has landed) |
| `edit.menu` (optional) | `mac`, `windows` | the form of the bundled Edit menu (`useClassicyEditMenu`; the shell's 5.44, built here). `mac` (the default, Platinum, System 7, byte for byte as before): Undo named after the last edit ("Undo Typing") or dimmed "Can't Undo", a divider, Cut, Copy, Paste, Clear (no shortcut but "Del" under `shortcutSpelling: "names"`) and Select All. `windows` (Windows 98; Windows 98 SE's Notepad, notepad.exe's "&Undo\tCtrl+Z", "Cu&t\tCtrl+X", "&Copy\tCtrl+C", "&Paste\tCtrl+V", "De&lete\tDel", "Select &All"; WIG Ch.5 "Command Method", p.59): "Undo" alone, dimmed with nothing to undo, a divider, Cut, Copy, Paste, Delete in Clear's place (its id still `<prefix>_clear`, Notepad's letter l, the Delete key), a divider, and Select All (⌘A, Ctrl+A, kept from Explorer's and WordPad's menus, which the browser's editing answers; Notepad's carried none), with `menu.accessKeys`' letters (U, t, C, P, l, A). Its items are dimmed as Notepad's menu-init dims them (Wine's `NOTEPAD_InitMenuPopup`) from `subscribeEditTargetState`: Cut, Copy and Delete while the target has no selection, Select All while it holds no text, every command while there is no target; Cut, Paste and Delete while it is read-only and Cut and Copy in a password field, as user.exe's edit menu has them; Paste is never dimmed by the clipboard, which a page cannot read without the user's permission |
| `textField.contextMenu` (optional) | `none`, `edit` | what a right-click on a text field does (WIG Ch.5 "Command Method", p.59; the audit's 5.29). `none` (the default, Platinum, System 7, whose text fields had no menu of their own): the right-click goes on to the window's or the app's menu. `edit` (Windows 98): `ClassicyInput`, `ClassicyTextEditor`'s `<textarea>`, `ClassicyRichTextEditor`'s text, `ClassicyComboBox`'s field and `ClassicySpinner`'s take it (`useClassicyTextFieldContextMenu`, `App/ClassicyTextFieldMenu.internal.ts`): a button-2 press keeps the selection (its default prevented, as Windows' edit control moves no caret on a right-click), the `contextmenu` focuses the field without scrolling, is taken (`preventDefault`, `stopPropagation`; one another handler took is left alone, and a disabled field takes none) and opens user.exe's edit menu at the pointer with no Help item (the Windows 98 SE CD's user.exe: "&Undo", "Cu&t", "&Copy", "&Paste", "&Delete", "Select &All"; a divider after Undo and before Select All; no shortcuts drawn), each item running the command on that field (`classicyEditCommandsFor`) with the selection it had put back. Dimmed as Wine's `EDIT_WM_ContextMenu` dims them: Undo with nothing to undo or read-only, Cut with an empty selection, a password or read-only field, Copy with an empty selection or a password field, Paste read-only, Delete with an empty selection or read-only, Select All while everything is selected (an empty field included); a number field, whose selection cannot be read, counts as selected while it holds text. Shift+F10 and the Application key (`keyboard.contextMenuKey`) open it at the field's center, where Windows places an edit control's keyboard menu (Wine's `EDIT_WM_ContextMenu`, "Windows places the menu at the edit's center"), as the key places every keyboard menu |
| `assistant.navigation` (optional) | `pager`, `buttons` | how a `ClassicyAssistant` (Apple Guide's topic window included) is moved through (the audit's 12.22). `pager` (the default, Platinum, System 7, the Mac OS Setup Assistant's): a `ClassicyPager` at the footer's right, its arrows around the page number, the page's own buttons at the left. `buttons` (Windows 98; WIG Ch.12 "Wizard Buttons", p.289, Figures 12.17 and 12.18; Windows 98 SE's comctl32.dll wizard template, "< &Back" and "&Next >"): two `ClassicyButton`s in `.classicyAssistantNav` in the pager's place, "< Back" (`classicyAssistantBack`, disabled on page 0) and "Next >" (`classicyAssistantNext`, disabled on the last page), with the access keys B and N where the package has access keys (`useClassicyBundledAccessKeys`), through the pager's own handlers (`canAdvance` refuses Next with the error sound; the `change` hook and `onPageChange` hear both); no page number is drawn. The package's stylesheet orders them and the page's buttons (Windows 98: Back and Next first, touching, then Finish and Cancel). Next is not made the default button, since the assistant has no Return handling of its own |
| `help.topicWindow` (optional) | `winhelp` | the window Apple Guide's help shows in (the audit's 12.15, 12.16, 12.18's lookup, 12.21). Absent (Platinum, System 7, Mac OS 8's Apple Guide): `AppleGuideWindow` is fixed at 700 × 322, pages with the assistant's navigation alone, and no window lists the topics (`APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` shows the `ABOUT_BALLOON_HELP_TOPIC_ID` topic). `winhelp` (Windows 98; WIG Ch.12 "Task Topic Windows", pp.279-280, Figure 12.10, and "The Help Topics Browser" / "The Help Topic Tabs", pp.284-288, Figure 12.13; winhlp32.exe on the Windows 98 SE CD): a topic's window is a primary window the user can size (at least 320 × 200), captioned with Apple Guide's display name and icon, with a row of command buttons above the topic (`appleGuideButtonBar`): "Help Topics" (access key T) dispatches `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT`, "Back" shows the previous page (dimmed on the first; no key, the footer's "< Back" holding B), and "Options" (O) drops a menu of "Copy" (o), which puts the page's text, after its title, on the clipboard (`classicyAppleGuidePageText`; WinHelp's Annotate…, Print Topic…, Font, Keep Help on Top and Use System Colors are left out: Classicy has no annotations, printing or help font). `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` opens `ClassicyHelpTopics`, winhlp32's modeless dialog "Help Topics: <Apple Guide's display name>" (428 × 403 inside the frame, its 285 × 248 dialog units): a Contents tab (access key C) with the prompt "Click a topic, and then click Display." (or "Click a book, and then click Open."), a tree of a book row per `book` and a page row per topic offered under the active package (the first row chosen), and Display (the default button; Open or Close on a book; also Return and a double-click) and Cancel (also Escape and the close box). Display shows the topic and closes the browser, as WinHelp does. Start ▸ Help (`classicyStartMenuItems`' `helpTopics`) and a window bar's Help ▸ Help Topics under a taskbar (`classicyWindowSystemHelpItems`, in place of About Balloon Help…, access key H, no ellipsis: Windows 98 SE's "&Help Topics") dispatch it; without the key Start ▸ Help shows the About Balloon Help topic and the window bar keeps About Balloon Help…. Index and Find are left out (no keywords or full-text index; the prompt drops "Or click another tab, such as Index."), and so is Print… |
| `selection.secondaryButton` (optional) | `menu`, `select` | what button 2 does to the selection it presses on. `menu` (the default, Platinum, System 7, as Mac OS 8's Control-click): it shows the object's menu, a desktop icon's collapsing the desktop's selection to it first, and a `ClassicyTable` row under it changes nothing. `select` (Windows 98; WIG Ch.5 "Selection with the Mouse", pp.37-38; Ch.11 "Accessing Commands for Selected Objects", p.234; App. A Table A.1, p.349): a press on an unselected desktop icon or table row (the Finder's list view) selects it alone before its `contextmenu`, so its menu acts on what is drawn selected, and a press on a selected one keeps the whole selection for its menu. `ClassicyListBox` and `ClassicyTree` ignore button 2 under either, as user32's list box does. The desktop's empty area reads it through `classicyDesktopSelectPress` (`Desktop/ClassicyDesktopSelectBox.internal.ts`: button 2 clears the icons and starts the rectangle as button 1 does) |
| `selection.selectOn` (optional) | `click`, `press` | when button 1 selects a row of a `ClassicyListBox`, a `ClassicyTable` (the Finder's list view) or a `ClassicyTree`. `click` (the default, Platinum, System 7, as Mac OS 8's List Manager): when the button comes up over it, so a press shows nothing. `press` (Windows 98; WIG Ch.5 "Selection with the Mouse", pp.37-38; Ch.13 "Highlighting", p.318, "shown on mouse down"; App. A Table A.1, p.349; user32's list box, comctl32's `LISTVIEW_LButtonDown` and tree view): at the press, which also sets the anchor, so a row dragged before it was selected is drawn selected as it goes, and the click ending the press adds nothing. A plain press on a selected row (a multi list box's, any table's) leaves the selection for its click to reset to that row, as comctl32's `nLButtonDownItem` does, so a drag from it carries the whole selection; the second press of a double-click (`detail` 2, Win32's `WM_LBUTTONDBLCLK`) changes nothing; a check list toggles at the press; button 2 never selects a list box's or a tree's row. The Finder's row drag reads the selection when the drag begins (past the threshold), so it carries what the press selected. Read with `classicySelectsOnPress(layout)` (`Utils/ClassicyMousePolicy.ts`) |
| `selection.dragRange` (optional) | `false`, `true` | whether a press dragged across a list's rows selects them (WIG Ch.5 "Mouse Selection", "Selection with the Mouse", p.37; "Selection Adjustment", pp.38-39): meaningful with `selectOn: "press"` (`classicyDragSelectsRange(layout)` is `false` without it), for a `ClassicyListBox` that is not a check list and a `ClassicyTable` whose rows do not drag (`rowsDrag`; the Finder's list view drags its files, so its multiple selection is by modifier clicks). Absent or `false` (Platinum, System 7): a drag selects nothing. `true` (Windows 98): from the press to the `mouseup` or a lost pointer stream, the row under the pointer (hit-tested with `elementFromPoint`, else by the rows' boxes) is the range's other end, the first or last row shown while the pointer is above or below the list, whose scroll viewport then scrolls a line step an animation frame toward it (user32's list box scrolls a row per timer tick there); a single selection list selects that row, a multi list the anchor's row to it (no modifier, or Shift), or keeps the selection the press found with that range set to the anchor's state (Control or ⌘, which toggled the anchor at the press; Control-Shift under `modifiers: "windows"`), the modifiers held at the press governing to the release (p.39); `onChangeFunc` / `onSelectionChange` fire on each change, and the keyboard row follows the pointer. Shared by both lists in `Utils/ClassicyListPressSelection.internal.ts` (`startClassicyListRangeDrag`, `classicyListDragSelection`, `classicyRangeSetTo`) |
| `selection.modifiers` (optional) | `mac`, `windows` | what Control (or ⌘) with Shift does to a multi `ClassicyListBox`'s or a `ClassicyTable`'s selection, and what a double-click opens. `mac` (the default, Platinum, System 7): Shift wins (the anchor's range replaces the selection), and a double-click opens the row under the pointer. `windows` (Windows 98; WIG Ch.5 "Selection Adjustment", p.39: "Only the selection made from the current anchor point is adjusted. Any other disjoint selections are not affected", the range taking the first item's state; App. A Tables A.2, pp.352-353, and A.3, p.356): Control-Shift-click keeps the other selections and sets every row from the anchor to the one clicked to the anchor's state, the anchor staying put (the WIG's rule, recorded over Wine's `LISTVIEW_AddGroupSelection`, which selects the range whatever the anchor's state: Wine reimplements comctl32 and is not the shipped OS); the second click of a double-click changes no selection; and a double-click calls `onActivateSelection(ids)` with the selection as its clicks left it (in the list's order; not called when it is empty), where given, in place of `onActivateRow` / `onActivateFunc`, so `ClassicyFileBrowser`'s `openItemsFunc` (the Finder's) opens every selected item. The desktop reads it too (the audit's 5.10 / A.6 and 5.11 / A.7; WIG Ch.5 "Selection Adjustment", pp.38-39, "Region Selection", p.42; App. A Table A.2, pp.351-353, Table A.3, pp.354-356 and its note 4): a button-1 Control- or ⌘-click on a desktop icon toggles it and makes it the anchor, a Shift-click selects the icons in the rectangle the anchor's icon and it span, replacing the rest (`classicyDesktopIconRectRange`: the icons whose corner lies in the union of the two icons' boxes, comctl32's icon-view range), Control (or ⌘) with Shift sets that rectangle to the anchor's state (`ClassicyDesktopIconSelect`, `classicyDesktopIconSelection`, the anchor in the session field `Desktop.selectionAnchor`, which a plain click sets too); an unselected icon takes the selection at the press, a selected one at the click, so a drag carries the selection; and a rectangle on the empty desktop pressed with Shift keeps the selection and adds what it covers (`classicyDesktopSelectPress`'s `keep: "union"`), with Control or ⌘ toggles what it covers (`"toggle"`; `classicyDesktopBoxSelection(base, boxed, keep, firstCoveredSelected?)`: every covered icon set to the first covered icon's toggled state when the desktop names it, note 4, else each toggled, as comctl32's marquee does), the press dispatching `ClassicyDesktopFocus` with `keepIconSelection: true` so the reducer keeps the selection. Read with `classicyWindowsSelectionModifiers(layout)` |
| `selection.pageKeys` (optional) | `scroll`, `move` | what Page Up and Page Down do in a `ClassicyListBox`, a `ClassicyTable` (the Finder's list view) and a `ClassicyTree`. `scroll` (the default, Platinum, System 7, as Mac OS 8's lists "scroll without moving the selection"): the list leaves them alone, so a scrolling table's or list box's scroll area pages, else the browser scrolls. `move` (Windows 98; WIG Ch.5 "Basic Navigation Keys", Table 5.1, pp.35-36, "Down one screen (next screen, same position)"; App. B Table B.1, p.357; the audit's 5.2 and B.3, correcting the Ch.7 "Single Selection List Boxes" row): Page Down moves the keyboard row to the last row wholly shown in the scroller the rows scroll in (below a table's pinned column titles), or, when it is there already, a page further, one row fewer than the page holds (`floor(viewport height / row height)`), so the row it left stays in sight; Page Up to the first row shown, or a page back. That is comctl32's list view in report view (`LISTVIEW_KeyDown`, VK_NEXT and VK_PRIOR), the 1995 text's "one screen" as Windows 98's Explorer lists shipped it; user32's list box steps the same page less one from the keyboard row, and Wine's tree view a whole page from it (`TREEVIEW_GetVisibleCount`), the three kept as the list view's one rule here (recorded); with no row laid out, the step is taken from the keyboard row. The key's default is taken and the row brought into view by the least scroll (`block: "nearest"`). A list box and a table select the row reached as their arrows do (Shift extends from the anchor; `selection.keyboard` below may make it a move alone); a tree moves its keyboard row alone, as its arrows do. `useListNavigation(rows, { pageRows })` carries it for the list box and the tree (a hook a host's own list may use: `pageRows` given, the page keys are its navigation keys too); the arithmetic is `classicyListPageIndex` (`Keyboard/ClassicyListKeys.internal.ts`). Read with `classicyPageKeysMove(layout)` |
| `selection.keyboard` (optional) | `follow`, `windows` | how the keyboard builds a multi `ClassicyListBox`'s (not a check list's) or a `ClassicyTable`'s selection. `follow` (the default, Platinum, System 7): the selection follows the keyboard row (Shift extends), a list box's Space selects (Control or ⌘ with it toggling), and a table leaves Space to its scroll area, which pages. `windows` (Windows 98; WIG Ch.5 "Keyboard Selection", p.43, "Disjoint Selection", pp.43-44; App. B Table B.2, p.358; comctl32's `LISTVIEW_KeySelection`; the audit's 5.16 and 5.18): Space is a table's Select key, choosing the keyboard row alone and making it the anchor (the drawn focus row while none has been moved to), Control or ⌘ with it toggling the row in a multi table and Shift with it extending from the anchor, the key's default taken, as a list box's Space already does; in a multi list box or table, Control, ⌘ or Option with an arrow, Home, End, Page Up or Page Down moves the keyboard row (the list box's focused row, the table's `focused` row) without selecting, as comctl32 moves the focus item (macOS takes Control and the arrows for Spaces, hence Option), Shift still extending; and Shift+F8 (fn+Shift+F8 on a Mac laptop) toggles Add mode, published as `data-classicy-selection-mode="add"` on the list's root (the list box's `role="listbox"`, the table's container), which no base, Platinum or System 7 rule reads: there the navigation keys and typing move the keyboard row alone, Space toggles the row and makes it the anchor, and Shift with a navigation key or Space sets the anchor's range to the anchor's state, the other selections staying. Leaving Add mode keeps the selection, and the next plain click or navigation key replaces it (p.44). A single selection list and a table's mouse are unchanged. `ClassicyFileBrowser`'s icon view reads it too (the audit's 5.16, its icon part): Space selects the keyboard's icon alone (the first, with none) and makes it the anchor, Control (or ⌘) with Space toggles it, Shift with Space takes the anchor's rectangle (`fileBrowser.keys`), and Return alone opens (Space opens an icon under `follow`); the view's holder is then a `role="listbox"` with `aria-multiselectable`, each icon a `role="option"` with `aria-selected` (`ClassicyIcon`'s `listOption`), so assistive technology is not promised Space activation; an uncontrolled `ClassicyIcon` selects on Space and toggles on Control-Space itself. The desktop reads it too (the audit's 5.16 and 5.18, their desktop parts): a desktop icon is a `role="option"` with `aria-selected` whose Space selects it alone, Control or ⌘ with Space toggling it and Shift with Space extending to it, its Enter alone opening it (`classicyDesktopSpaceSelection`); the desktop root is a `role="listbox"` with `aria-multiselectable` (`classicyDesktopListboxAttributes(layout)`); and Control, ⌘ or Option with an arrow, Home, End or a page key moves the desktop's focus icon alone (`classicyDesktopKeyCommand`'s `"focus"`, `ClassicyDesktopIconMoveFocus`). The desktop has no Add mode: comctl32's list view, which Explorer's desktop is, takes no Shift+F8, Control with the arrows and Space building a disjoint selection there. Read with `classicyWindowsSelectionKeys(layout)` |
| `selection.iconNavigation` (optional) | `each`, `roving` | how Tab reaches a view's icons (`ClassicyFileBrowser`'s icon view). `each` (the default, Platinum, System 7, today's rule): every icon is a Tab stop. `roving` (Windows 98; WIG Ch.5 Table 5.1, pp.35-36, "Keyboard Selection", p.43; Ch.7 "List View Controls", p.123: an icon view is one field the arrows move inside; the audit's 5.17, its icon-view part): one icon has `tabIndex` 0, the one last pressed or moved to, else the first in the view's order, the rest -1 (`ClassicyIcon`'s `tabStop`), reached by the arrows, Home, End and typing. The desktop reads it too (the audit's 5.17 and B.2; App. B Table B.1, p.357): only its focus icon has `tabIndex` 0 (`classicyDesktopFocusIconId(icons, Desktop.focusIcon)`: the icon last pressed or moved to, kept in the session field `Desktop.focusIcon`, else the first in the desktop's order, `Desktop.icons`, the order every Clean Up and sort lays them out in, comctl32's item index: Windows 98 as shipped over the 1995 text's "topmost position", the same icon on an arranged desktop); and the desktop's keys (`classicyDesktopKeyCommand(e, { icons, selectedIds, focusIconId, layout })`, `Desktop/ClassicyDesktopKeyNav.ts`) move an arrow from the focus icon to the nearest icon its way (`nearestIconInDirection`; with none that way the focus stays), with no focus icon from the first selected icon, with nothing selected to the first icon, Home and Page Up to the first icon, End and Page Down to the last (comctl32 steps a page of the screen's slots, which on the one-screen desktop reaches the first or last icon), selecting the icon reached alone, or with Shift the anchor's rectangle to it. Read with `classicyIconsRoveFocus(layout)` (`Keyboard/ClassicyListKeys.internal.ts`) |
| `contextMenu.openOn` (optional) | `event`, `release` | when a contextual menu opens (`ClassicyContextualMenuProvider`, §4.5). `event` (the default, Platinum, System 7, as Mac OS 8 opened its menus at the Control-press): at the `showContextMenu` call, so at the press on macOS and Linux hosts and at the release on Windows hosts, as the browser raises `contextmenu`. `release` (Windows 98; WIG Ch.5 "Selection with the Mouse", p.38: "display the contextual pop-up menu for the selected objects when the user releases the mouse button"; Ch.7 "Pop-up Menu Interaction", p.101): a call made while button 2 is down (or, on a macOS host, a Control-press of button 1) is held and the menu opens at that button's `mouseup`, on every host; a newer call replaces it, a lost pointer stream or `hideContextMenu` drops it |
| `contextMenu.helpItem` (optional) | `true`, `false` | whether a contextual menu gets the leading Help item when the caller's `ClassicyContextualMenuOptions.helpItem` is unsaid (§4.5). `true` (the default, Platinum, System 7: HIGOS8 p.93, every contextual menu leads with a Help item, a disabled placeholder when the items hold none). `false` (Windows 98: WIG Ch.7 "Pop-up Menus", pp.100-101, and shell32's own item menus hold no Help item): the items open as given. A caller's explicit `helpItem` wins either way. |
| `contextMenu.placement` (optional) | `click`, `corner` | where a contextual menu opens when the caller's `ClassicyContextualMenuOptions.placement` is unsaid. `click` (the default, Platinum, System 7: HIGOS8 "Contextual Menus"): 1 px below and right of the click. `corner` (Windows 98: `TrackPopupMenu` puts the menu's top-left corner at the point `WM_CONTEXTMENU` carries): at the click itself. A caller's explicit `placement` wins. |
| `document.confirmUnsavedClose` (optional) | `false`, `true` | whether closing a changed document asks first (WIG Ch.1 "Forgiveness", pp.2-3; Ch.5 "View Operations", p.46, "Transactions", p.49; the audit's 1.17 / 5.25). Absent or `false` (Platinum, System 7, a candidate for their parity check since Mac OS 8 asks too): SimpleText's close box, File ▸ Close and Quit close the document and drop its working copy, as before. `true` (Windows 98): a document whose working copy differs from its file's text (`fs.resolve(path)._data`; the Markdown editor's own rewrite of the file as it loads counts as no change), or an untitled one holding any text, shows Notepad's message box first (notepad.exe's strings, read from the Windows 98 SE CD): a movable `ClassicyAlert` titled with the app's display name, the caution (exclamation) icon, "The text in the <name> file has changed." over "Do you want to save the changes?" ("Untitled" for a new document; Notepad's `%%` is its file's full path, Classicy shows the window's title, its paths being Mac volume paths), and Yes (the default), No and Cancel. Yes saves (an untitled document through Save As…, the close waiting for the dialog: saved, the window closes without reopening under the new name; cancelled, it stays) and closes; No closes, discarding the working copy; Cancel keeps the window open. The close box (`ClassicyWindow`'s `onBeforeClose`) and File ▸ Close go through it, and Quit brings each changed document forward in turn and asks, each answered Yes or No closing, a Cancel stopping the Quit with the rest open |
| `document.reopenActivates` (optional) | `false`, `true` | what opening a document or folder that is already open does (WIG Ch.6 "Opening and Closing Windows", pp.94-95: "Activates the existing window of the object and displays it at the top of the window Z order"; Ch.5 "View Operations", p.46; Ch.9 "Single Document Window Interface", p.175; the audit's 5.24 / 9.2). Absent or `false` (Platinum, System 7, a candidate for their check against HIGOS8 since Mac OS 8 raises the document's window too): the app comes forward with its last-focused window, which may be another document's. `true` (Windows 98): after the open brings the app forward, `focusClassicyReopenedWindow(ds, appId, windowId, wasOpen)` (`ControlPanels/AppManager/ClassicyDocumentReopen.ts`, store-free; `classicyReopenActivates(ds)` reads the key) focuses the object's own window when it was open already and its window is registered and not closed: the kernel's generic `*OpenFile` route (`${appId}_file_${path}`, ClassicyApp's file window), the PDF Viewer's (`${appId}_file_${path}`), Picture Viewer's (`${appId}_PictureViewer_${path}`) and Movie Player's (`${appId}_MoviePlayer_${path}`) OpenFile cases, and Finder's `ClassicyAppFinderOpenFolder` (the folder's path, so a desktop drive or folder icon raises its open window). An app with a reducer of its own calls it with its own key |
| `document.titleAppName` (optional) | `false`, `true` | whether a document window's title names its application (WIG Ch.6 "Title Text", pp.78-79, Figure 6.6). `false` (the default, Platinum, System 7): the document's name alone. `true` (Windows 98, as its Notepad titles "Untitled - Notepad"): SimpleText titles each document window "<document> - <app display name>", which its taskbar button shows too. |
| `mouse` (optional) | `mac`, `windows` | the press discipline (WIG Ch.4 "Mouse Actions", pp.24-25). `mac` (the default, Platinum, System 7): a `ClassicyTabs` tab is chosen when the button comes up over it; a non-file icon follows the pointer from its first move (`ClassicyDesktopIcon` keeping its grab, `ClassicyIcon` without `onFileDrag` centered under it); any button drags a split view's divider, a table's column edge and a non-file icon. `windows` (Windows 98): a tab is chosen at the button-1 press (comctl32 selects on WM_LBUTTONDOWN, Wine's `TAB_LButtonDown`: the OS as shipped, over the 1995 text's release); a non-file icon moves only once the pointer is 4 px from the press (`CLASSICY_MOUSE_DRAG_THRESHOLD`, SM_CXDRAG, `Math.hypot` as a window's title-bar drag measures), keeping its grab; only button 1 drags (`isClassicyGestureButton(e, layout)`, `Utils/ClassicyMousePolicy.ts`), a desktop icon ignoring the middle button and the others altogether (button 2 still selects it); a window moves (its caption, a moving frame edge) and sizes (its grow box, a sizing frame edge) by button 1 alone, as Windows' WM_NCLBUTTONDOWN does, and a press of the empty desktop by a button other than 1 and 2 does nothing (`classicyDesktopSelectPress`'s `"ignore"`); under `mac` every button moves and sizes a window, and the desktop's middle button starts the rectangle, as before. `ClassicyLink` keeps its middle-click new tab, a redundant shortcut the WIG allows. The readers of this key, the `selection` group's and `contextMenu.openOn` are pure and exported, each taking the layout: `isClassicyGestureButton`, `classicyIconDragThreshold`, `classicyTraveledPast(start, point, threshold)`, `classicyTabSelectsOnPress`, `classicySecondaryButtonSelects`, `classicySelectsOnPress`, `classicyDragSelectsRange`, `classicyWindowsSelectionModifiers`, `classicyContextMenuOpensOnRelease` |
| `input.escapeCancels` (optional) | `false`, `true` | whether Escape takes back a direct manipulation in progress (WIG Ch.4 "Shortcut Keys", p.27: "Use the ESC key to stop a function in process or to cancel a direct manipulation operation"; Ch.1 "Forgiveness", pp.2-3). Absent or `false` (Platinum, System 7): only a file drag, System 7's on-release thumb drag, a pop-up and a combo list cancel on Escape, under every package. `true` (Windows 98): a capture-phase document `keydown` for Escape, while a gesture lasts (`useClassicyEscapeCancel(active, onCancel)` for one held in state, `onClassicyEscapeCancel(onCancel, layout?)` for one held in a closure; `Keyboard/useClassicyEscapeCancel.internal.ts`), prevents the key, stops it there and puts back what the press found: a split view's sizes (closed again if it was), a slider's value, a non-file icon's place (the desktop's carrying its selection back), a table column's width, a window's position and size (`ClassicyWindow`'s caption move, grow-box resize and frame-edge sizing: the inline geometry and the record put back, the release that follows moving nothing), the desktop's selection rectangle (the selection the press found comes back: a Shift or Control press's, else none, since a plain press cleared it) and the Control Strip's Control-drag and tab drag (the position kept, the stored width put back, the release no click on the collapse box or the tab); nothing is committed, and a `dragEnd` the gesture reports carries `canceled: true`. In HyperCard's editor, Escape on the card (`HyperCardEditorOverlay`) or in the Tools palette (`HyperCardToolsPalette`) disarms an armed part tool (`ClassicyAppHCEditSetPlacing` with no `partType`; WIG Ch.1 "User in Control", p.1: a mode is easy to cancel; the audit's 1.4), whatever is selected, the next Escape deselecting the part as it always has |
| `dialog.flushInput` (optional) | `false`, `true` | whether a dialog takes the keys pressed before it showed (WIG Ch.10 "Message Notification", p.212; the audit's 10.20; §4.5). Absent or `false` (Platinum, System 7: today's behavior): `useKeyboardEquivalents` runs the default action on any Return keydown, an auto-repeat of a Return held from the command that raised the alert included, which then dismisses the alert the moment it mounts. `true` (Windows 98): every auto-repeated keydown is ignored, and so is every keydown that came before the hook mounted (an event stamped earlier than a fresh event at mount), until the dialog is armed by a keyup anywhere or a new keydown after the mount. The defect stands under every package, but it is gated here: changing Platinum's and System 7's dialogs waits for a check against HIGOS8 and HIG7. The group also holds `caption` and `modality` |
| `dialog.modality` (optional) | `desktop`, `application` | what a `modal` window blocks (WIG Ch.10 "Message Notification", p.212, "Modeless Interaction", p.214; Ch.8 "Modeless vs. Modal", p.147; the audit's 10.21, the shell addendum's B18; §4.1, "Application-modal dialogs"). Absent or `desktop` (Platinum, System 7: today's behavior): every modal draws the desktop-wide `classicyWindowModalScrim` (z-index 360, above the taskbar's 355), so a press anywhere else beeps. `application` (Windows 98, MB_APPLMODAL): a modal draws no scrim; its own app's other modeless windows (the window registry's, those opening meanwhile included) carry `inert`, and a press over one, caught in a document capture-phase `mousedown`, beeps (`ClassicySoundPlayError`), activates the dialog and gives the focus back to its control focused last; other apps, the desktop and the taskbar stay usable (CTRL+ESC opens the Start menu, the scrim test finding none), and the dialog leaves the modal-front band while its app is not the focused one, so the focused app's windows come in front of it. An alert of `type="error"` and a system-modal dialog (`ClassicyWindowModalOwnerContext` `"system"`: `Desktop.errorDialog`, Empty Trash, Reset PRAM, the shell's Shut Down and Log Off) keep the scrim; Run, the taskbar's (`"taskbar"`), takes none and disables no window. The root gains no attribute or custom property for it |
| `icon.aliasBadge` (optional) | `desktop`, `everywhere` | where a shortcut's badge (the `aliasBadge` system art) is drawn (WIG Ch.11 "Displaying Objects", p.230, Figure 11.11; the audit's 11.2). Absent or `desktop` (Platinum, System 7: Mac OS 8 badges aliases on the desktop alone): the desktop's icons only, and `ClassicyIcon`'s `alias` changes nothing. `everywhere` (Windows 98: the shell's shortcut overlay in every view): also a `ClassicyIcon` given `alias` (the Finder's icon view passes `isAliasKind(_type)`) and a shortcut's row in the list view, each image and its badge inside a `classicyIconImage` element (`classicyIconMaskOuter classicyIconAliasBadge` in the icon view, `span.classicyIconAliasBadge` after the row icon in the list view). The 16 px row takes the same art scaled: the asset registry holds no small image for the badge |
| `crashScreen` (optional) | `sadMac`, `fatalException` | what `ClassicyCrashScreen` draws when a descendant throws (WIG Ch.1 "Consistency", p.2; the audit's 1.14), read at render with the store-free `getClassicyAppearanceLayout()`, so the fallback stays self-contained. Absent or `sadMac` (Platinum, System 7): the `sadMac` system art on black, as before. `fatalException` (Windows 98, which has no picture for it): Windows 98's fatal-exception screen in VGA text mode, `classicyCrashScreenFatalException` (parts `Title`, `Message`, `Line`, `Prompt`), light gray `#AAAAAA` on blue `#0000AA` (literals, as the Sad Mac's black, outside any theme), the text sized in viewport units, 80 columns: shell.vxd's " Windows " title, inverted and centered; vwin32.vxd's `A fatal exception %12x has occurred at %24x:%38x in VXD %4s. The current application will be terminated.` filled with the well-known capture's 0E, 0028:C0011E36 and VMM(01) + 00010E36, wrapped at Windows' 80 columns, and its two bullets; shell.vxd's "Press any key to continue" with the text-mode cursor, centered. A click or any key reloads; the accessible name says the system crashed and a key restarts it |
| `desktop.iconGridOrigin` | `top-right`, `top-left`, `bottom-right`, `bottom-left` | the corner desktop icons are laid out from, by Clean Up (`ClassicyDesktopIconCleanup`) and when an icon is added. Switching packages does not move existing icons; the next Clean Up does |
| `fileDialog.navigation` (optional) | `tree`, `flat` | how `ClassicyFileDialog` browses. `tree` (the default, Mac OS 8): folders expand in place under disclosure triangles. `flat` (System 7.5's Standard File): the list shows one folder's contents, every row by its small icon (an entry's own, else the generic folder's or document's), a folder row is selectable and entered by a double-click or Open (a folder row with no icon of its own draws the package's `fileDialogFolderIcon` system art, else the folder icon), Save saves into the folder shown (while a folder is selected its default button reads Open and, like Enter, enters it; focusing or typing in the name field deselects the list, so Enter saves), New Folder enters the new folder, and the pop-up (`aria-label` "Folder") lists the folder's path upward, each level by its small icon, then the other volumes |
| `fileDialog.frame` (optional) | `movable`, `fixed` | how `ClassicyFileDialog` (Open and Save) is framed. `movable` (the default, Mac OS 8, HIGOS8 p.59): a movable modal window with a title bar. `fixed` (System 7, `*-755-dialog-standardfile-layout.png`): a fixed modal dialog box (`movable={false}`: the double frame, no title bar, `classicyWindowModalFixed`) |
| `fileBrowser.listColumnTitles` (optional) | `inList`, `aboveList` | where `ClassicyFileBrowser`'s list view (the Finder's) draws its column titles (`ClassicyTable`'s `headerPlacement`). `inList` (the default, Mac OS 8): the list's first row, pinned while it scrolls, beside the vertical bar. `aboveList` (System 7, HIG p.218, `*-755-finder-list-row-selected.png`): above the list's scrolling region, in its window's scroll area's head (`classicyScrollAreaHead`, the window's full width, over the vertical bar's column, scrolled sideways with the rows), so the vertical bar starts under them; the titles drawn there are a copy (`classicyTableDetachedHeader`, `aria-hidden`, its columns sized from the list's), while the list keeps its own header row for assistive technology, laid out with no height (`classicyTableHeaderHidden`); the window's header, when it has one, is marked `classicyWindowHeaderAboveHead` meanwhile, so a package can move its bottom rule under the titles |
| `fileDialog.saveName` (optional) | `plain`, `selected` | how the Save box opens. `plain` (the default, Mac OS 8): the modal focuses its first control. `selected` (System 7.5, `*-dialog-standardfile-save.png`): the name field is the modal's first focus (`initialFocusRef`) and, once it shows the default name, takes focus with the whole name selected (the field's `selected` state, which System 7 draws as TextEdit's whole-line highlight) |
| `fileDialog.listFlow` (optional) | `single`, `columns` | how a flat list (`fileDialog.navigation: "flat"`) lays out its rows. `single` (the default): one column, scrolling down. `columns` (Windows 98, WIG Ch.8 "Open Dialog Box", Figure 8.6, the list view's List mode): the well carries `classicyFileOpenDialogWellColumns` and the rows flow in columns, top to bottom then left to right, as many to a column as the list's height holds and each column as wide as the widest row (measured by `ClassicyFileDialog` from the rows, published on the well as `--classicy-file-dialog-list-rows` and `--classicy-file-dialog-list-column-width`, remeasured when the rows change or the list is resized); the list scrolls sideways (its horizontal bar takes the package's fits policy, the vertical none); Left and Right Arrow move the focus a column (none past the last, as Wine's `LISTVIEW_GetNextItem`), Up and Down a row, through the column breaks. The tree navigation ignores it |
| `fileBrowser.keys` (optional) | `mac`, `windows` | how `ClassicyFileBrowser`'s icon view answers modified clicks and keys ("Icon view selection", §7). Under either: a click selects one icon, an arrow the nearest icon its way, typing the icon whose name starts with the keys typed (a second's buffer), a drag across empty space selects the icons the rectangle touches, a slow second click on a selected icon's name renames it. `mac` (the default, Platinum, System 7, HIG7 pp.288-291): Shift-, ⌘- or Control-click adds an icon or takes it out; Home, End and the page keys are left to the window, which scrolls. `windows` (Windows 98, WIG Ch.5 "Selection", pp.38-45): Shift-click and Shift with an arrow, Home or End select the icons whose top left lies in the rectangle the anchor's icon and the item span (the union of their boxes, right and bottom edges out), replacing the rest, the anchor staying: comctl32's icon-view group selection (`LISTVIEW_SetGroupSelection` outside the list and report views), the OS as shipped over a run of the view's order (`classicyIconRectRange`); Control (or ⌘) adds or takes out one and moves the anchor; Control with Shift keeps the other selections and sets that rectangle's icons to the anchor's state, the anchor staying (WIG p.39, as `selection.modifiers` has it for a list; Wine's `LISTVIEW_AddGroupSelection` selects an index range whatever the state, and WIG's rule is kept, as for a list); a selection rectangle (either view's) drawn with Shift adds what it touches, with Control (or ⌘, with or without Shift) toggles it (the symmetric difference, as comctl32's marquee inverts the items it covers while Control is down, `LISTVIEW_MarqueeHighlight`), with neither selects it alone (`classicyIconMarqueeSelection`; under `mac` any of them adds); Home, End, Page Up and Page Down select the first icon, the last and the farthest icon a viewport's height up or down; a letter typed again steps to the next icon starting with it, a longer buffer searching on from the focused one; F2 renames the selected icon |
| `fileBrowser.iconSelection` (optional) | `perIcon`, `view` | what a drag of a selected icon in `ClassicyFileBrowser`'s icon view carries. `perIcon` (the default, Platinum, System 7, today's rule): the icon pressed alone. `view` (Windows 98; WIG Ch.5 "Operations for a Multiple Selection", p.44, "Direct Manipulation Transfers", p.66; App. A Tables A.1-A.3; the audit's 5.8, 5.22 and A.1): the view's whole selection (the icon is in it; the selection a press made under `selection.selectOn: "press"`, read when the drag begins), each selected icon's image and label in the outline (`ClassicyIcon`'s `fileDragParts`), `onMoveItems` getting every path in the view's order; let go in its own folder, every selected icon moves as far as the pointer went (`ClassicyIcon`'s `moveBy`), and the click ending the drag leaves the selection as it is. The view keeps one selection under either (lane 2 made that every package's, as Mac OS 8's Finder kept it: a click selects an icon, a press on empty space clears it, Select All works), so the key is the drag alone; Mac OS 8's Finder dragged its whole selection too, a question for the every-package review. Read with `classicyIconViewDragsSelection(layout)` |
| `fileBrowser.regionSelect` (optional) | boolean | `true` (Windows 98; WIG Ch.5 "Region Selection", p.42; Ch.7 "List View Controls", p.123, correcting its row; the audit's 5.12): `ClassicyFileBrowser`'s list view takes a selection rectangle (`classicyFileBrowserSelect`, the icon view's, drawn in the browser's root) from a button-1 press on its empty space (below its last row; never a row, a row's name, the column titles or the scroll area's head), or button 2 under `selection.secondaryButton: "select"`: the press clears the list's selection unless Shift, Control or ⌘ is held (button 2 always: comctl32's `LISTVIEW_LButtonDown` and `LISTVIEW_RButtonDown`), and, dragged 2 px, the rows whose names (`[data-classicy-file-path]`, the name cell, the report view's item bounds) it touches are selected live through the table's controlled `selected` (the browser holds it when the caller passes no `selectedPaths`) and `onSelectionChange`, with `fileBrowser.keys`' rectangle modifiers; and while either view's rectangle is drawn the window's scroll area scrolls toward an edge the pointer is within a line step of, or past, a line (`lineStep`) per press-repeat interval (120 ms), the first after one interval, while the axis can go further, measuring again after each (`classicyFileBrowserMarqueeScroll`; lane 2's file-drag automatic scrolling, past the edge too, as comctl32's marquee scrolls while the pointer is outside the list, `LISTVIEW_ScrollTimer`; HIG7 p.289 asks the same of a Mac view, a question for the every-package review). The release or a lost pointer stream removes the rectangle and keeps the selection; Escape under `input.escapeCancels` removes it and puts back the selection the press found. Absent or `false`: the list view has no rectangle, and the icon view's never scrolls. Read with `classicyFileBrowserRegionSelect(layout)` |
| `fileList.foldersFirst` (optional) | `false`, `true` | how file lists order their items. Absent or `false` (Mac OS 8's Finder): folders and files sort together. `true` (Windows 98, Explorer): folders (and drives) first, each group in its own order, in the icon view (arranged or not) and the list view (`ClassicyTable`'s `sortGroup`); a descending sort of the list reverses the whole order, folders last, as Explorer negates a compare that puts folders first (Wine's `ShellView_ListViewCompareItems`, ReactOS's `CDefView::ListViewCompareItems`). The file dialogs' volumes (`fileSystemVolume`, `desktopVolume`) list folders first already, under every package |
| `slider.thumbDrag` (optional) | `live`, `onRelease` | how a `ClassicySlider` drawn with a `ghost` drags. `live` (the default): the indicator follows the pointer and the value changes as it goes, the ghost with it. `onRelease` (Platinum, HIGOS8 p.34, Figure 2-17, "a slider with a downward pointing indicator shadowed by a ghost indicator"): the indicator stays where it was while the ghost follows the pointer, and the value changes once, when the button comes up (`onChangeFunc`, then `onCommitFunc`); a lost pointer stream drops the ghost's value. A slider without a ghost drags live under either, the HIG's "live feedback" (p.35); the keyboard and the wheel are unaffected; touch stays the browser's live drag, even under `onRelease` |
| `scrollBar.fitsBars` (optional) | `hidden`, `shown` | whether bars stay while the content fits. `hidden` (Mac OS 8): a window draws its bars only while its content overflows (or it has a placard), a `ClassicyListBox` its vertical bar only while its rows do. `shown` (System 7, HIG p.160, "If the document is no larger than the window, the scroll bars are inactive"): a document window always draws both bars, and a list box (`ClassicyListBox`, Standard File's list) its vertical bar, in the `fits` state (no thumb) while their axis fits. It is the default of `ClassicyWindow`'s `fitsScrollBars` for a resizable, non-utility window; a window with no size box or a utility window keeps the `hidden` rule, and a window passing `fitsScrollBars={false}` (Movie Player, Picture Viewer, a HyperCard card) does too. Lists read it through `useClassicyFitsBarPolicy(keep?)` (`"always"` or `"auto"`), windows through `useClassicyFitsScrollBars()` |
| `scrollBar.thumbDrag` (optional) | `live`, `onRelease` | how a `ClassicyScrollArea` thumb drag scrolls. `live` (Mac OS 8): the content follows the thumb. `onRelease` (System 7, HIG p.165): the thumb stays put and a drag outline (`data-classicy-part="scroll-drag-outline"`, `.classicyScrollBarDragOutline`, the thumb's length, which the package draws) follows the pointer; the content scrolls when the button comes up. While the pointer is more than the theme variable `--scroll-bar-snap-back` (px; System 7's knob `scrollBar.snapBack`, 24; a theme that does not emit it gets the bar's own thickness, "the width of the scroll box", times `scrollBar.snapBackScale` across and along the bar) past the bar's own pixels on any side (its box grown by that much, the right and bottom edges counted out, as QuickDraw's `PtInRect`), the outline sits back over the thumb, and a release there scrolls nothing. Escape or a lost pointer stream cancels the drag, scrolling nothing; while the outline is held, the keys and the wheel are swallowed, so the content never moves under it (Mac OS tracked the mouse alone). Arrows, the track, and the keys and wheel outside a drag are unaffected |
| `scrollBar.liveSnapBack` (optional) | `true`, `false` | whether a live thumb drag snaps back. Absent or `false` (Mac OS 8, Platinum): the content follows the thumb wherever the pointer goes. `true` (Windows 98; WIG Ch.6 "Scroll Box", p.89: "If the user starts dragging the scroll box and then moves outside of the scroll bar, the scroll box returns to its original position … if the user moves the pointer back within the scroll-sensitive area, the scroll box returns to tracking the pointer"): while the pointer is outside the bar's box grown by the snap-back distance (the theme's `--scroll-bar-snap-back` on every side, else the bar's thickness times `snapBackScale`, the right and bottom edges counted out), the content is scrolled back to where the drag started and the thumb drawn there; coming back, it follows the pointer again; a release out there leaves the content where the drag started. Read once per drag. The keys, the wheel and Escape are left alone (Windows' thumb tracking dispatched them) |
| `scrollBar.snapBackScale` (optional) | `{ across, along }`, numbers 0–64 | the snap-back distance, as multiples of the bar's thickness across the bar (to either side) and along it (past either end), for an on-release drag and a live one that `liveSnapBack` lets snap back, where the theme emits no `--scroll-bar-snap-back` (which wins, in px on every side). Absent: 1 each way. Windows 98: `{ across: 8, along: 2 }`, the rectangle Windows grew a scroll bar by before the thumb snapped back (Wine's `point_in_scroll_rect`, `InflateRect(width × 8, width × 2)` for a vertical bar, shared by ReactOS), so 128 px to either side of a 16-px bar and 32 px past its ends; proportional, as the WIG's "proportional to the width of the scroll bar" asks, so a larger scroll bar metric widens it |
| `patternOrigin.<Component>` (optional) | `element`, `window`, `desktop` | where a component's patterns are laid from, per component: `ControlGroup`, `PopUpMenu`, `Separator`, `Slider` (`CLASSICY_PATTERN_ORIGIN_COMPONENTS`; another key is refused). `element` (the default, and a component left out): the core publishes nothing and watches nothing, and the package lays its pattern where its stylesheet anchors it (the part's own corner). `window` (System 7, as QuickDraw laid a pattern from the window's port): the window's content origin (inside its frame, under its title bar; outside a window, the desktop's corner). `desktop`: the desktop's corner (outside a desktop, the viewport's), whatever window holds the part. The core publishes that origin on each of the component's pattern-bearing elements (a `ControlGroup`'s fieldset; a `PopUpMenu`'s button and its indicator; a `Separator`'s rule; a `Slider`'s range input and its tick rail), from the element's padding-box corner (inside its computed border, not `clientLeft`, which Firefox makes a text field's border and padding), as `--classicy-pattern-origin-x` / `-y` (whole pixels on the device-pixel grid), and keeps it current on the scroll bars' signals (below, and the window's own attributes, so a window moved on the desktop republishes). An element with no client rects (not rendered: `display: none`, a hidden tab panel, a closed menu) is given none, and loses what it had, until it renders; so are a scroll bar and its track. One watcher per window (outside one, per desktop, else per document body) serves every part in it, scroll bars included: each signal reads every part, then writes the changed values; a DOM change and a scroll are read in the next animation frame, once however many came (before it paints; a change made in an animation frame callback is read the frame after), and a style write on an element marked `data-classicy-paint-only-style` (it repaints that element alone: `CLASSICY_PAINT_ONLY_STYLE_ATTRIBUTE`, `ClassicyPaintOnlyStyle.internal.ts`) not at all, and a settle signal (a resize, a transition or an animation ending, a font loading) at once (`ClassicyPatternOrigin.internal.ts`, `useClassicyPatternOrigin`) |
| `patternOrigin.elements` (optional) | `{ selector, origin: "window" \| "desktop" }[]` | any other element a package fills or masks with a pattern (the core's dither mixins included: `classicy-dither-mask/-text/-line($x, $y)` place the checker's tile from the padding box, `mask-origin: padding-box`, when given a position), by CSS selector. Every `ClassicyWindow` publishes the origin on the matching elements whose nearest window it is, and `ClassicyDesktop` on those outside every window (menus, the menu bar), each selector queried on its own each signal, so an element that starts matching (a control dimmed, a menu opened) is published and one that stops has the properties removed, and its box and ancestors are watched like a component's (`useClassicyPatternOriginElements`, `watchClassicyPatternOriginSelector`). A selector the browser cannot parse (`:has()` before Firefox 121) is skipped with one warning, never refusing the package |
| `scrollBar.patternOrigin` (optional) | `element`, `window` | where a pattern in a bar is laid from. `element` (the default): the core publishes nothing, and a package anchors its track pattern where its stylesheet does. `window` (System 7, as QuickDraw laid a pattern from the window's port: the 7.5 Finder list, 7.5.5 Scrapbook and 7.5.5 Finder captures, three screen phases, one window phase): the core publishes the window's content origin (inside its frame, under its title bar; outside a window, the desktop's corner) on each bar and on its track, from that element's padding-box corner, as `--classicy-scroll-origin-x` / `-y` (whole pixels, the bar measured where its snap nudge puts it on the device-pixel grid), kept current as the bar, the window, its title bar or anything between them resizes, the DOM inside the window (outside one, the desktop's or the body's) changes, the desktop's attributes change, a stylesheet is added, removed or edited, anything in the window scrolls (outside one, anything in the document), a transition or an animation ends, a font loads, the viewport resizes, and a frame after the pointer or the focus moves (a pseudo-class rule) (`ClassicyScrollPatternOrigin.internal.ts`, on the window's shared pattern-origin watcher, `patternOrigin` above). A part inside the bar offsets the bar's (System 7's drag outline subtracts `--classicy-scroll-outline-offset`) |

**Reading it.** `useClassicyAppearanceLayout()` (components; re-renders on a
package switch) and `getClassicyAppearanceLayout(packageId?)` (reducers and
effects; store-free, so a reducer may import it; with no id it reads the
active package at call time) resolve the active package from
`System.Manager.Appearance.packageId`, never from `activeTheme.package`, by
the chain every reader shares: the stored id's package when registered, else
the registered default package's (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`),
else the first registered package's, else, with no package registered,
`CLASSICY_DEFAULT_APPEARANCE_LAYOUT` (the fallback package's layout).

**On the desktop root.** `ClassicyDesktop` publishes the resolved layout on
its root element, beside `data-classicy-appearance`, as two attributes and
three custom properties (spread by `ClassicyDesktop` from
`classicyLayoutVars(layout)`; `getThemeVars` only sees the theme and emits
none of them):

| Root attribute | Custom property |
|---|---|
| `data-classicy-grow-box` | `--classicy-layout-grow-box-corner` |
| `data-classicy-menu-bar` | `--classicy-layout-menu-bar-placement` |
| — | `--classicy-layout-icon-grid-origin` |

Values are the bare keywords (`bottom-right`, `screen`, …). The attributes
are on the desktop root only: a component rendered outside a
`ClassicyDesktop` (a Storybook Controls story's frame, say) sees neither, so
`[data-classicy-grow-box="…"] .classicyWindow …` rules do not reach it.

The layout also overrides one theme variable on the root.
`classicyLayoutThemeVars(layout)` returns `{ "--menu-bar-height": "0px" }`
under `menuBar.placement: "window"` (the screen bar is headless, so it has
no band) and `{}` under `screen`. `ClassicyDesktop` spreads it after the
theme's variables, so it wins over the theme's 30 px, and before the host's
`style`, which still wins over both. Window geometry reads that value
(`windowViewportFloor`, below).

**Parts a package may `order`:**

| Surface | Flex items (base `order`) | Notes |
|---|---|---|
| Window title bar | `[data-classicy-control="close"]` 10, `.classicyWindowTitle` 20, `[data-classicy-control="zoom"]` 30, `[data-classicy-control="collapse"]` 40 | the stripes are `.classicyWindowTitleLeft`/`Center`/`Right`, which a package may hide (`display: none`) |
| Alert top row (`.classicyAlertTop`) | `.classicyAlertIcon` 10, `.classicyAlertBody` 20 | |
| Alert buttons (`.classicyAlertButtons`) | each button by `[data-classicy-role="default\|cancel\|other"]` | no base `order`: the button list's order, default last; flip with `flex-direction`. Help keeps `margin-right: auto` |
| Taskbar (`.classicyTaskbar`) | `[data-classicy-part]` `taskbar-start` 10, `taskbar-quick-launch` 15, `taskbar-tasks-gripper` 18, `taskbar-tasks` 20, `taskbar-pager` 25, `taskbar-tray` 30 | the window buttons' list grows (`flex: 1 1 auto; min-width: 0`) and each button may shrink to nothing, its label cut with an ellipsis; the package sizes every part |
| Start menu (`.classicyStartMenu`) | none (DOM order: `start-menu-banner` first, then the menu) | a flex row, the banner (`flex: 0 0 auto`) the surface's full height beside the menu; the package draws the frame, the banner's colors and its upward text, and sizes the items |
| Shell dialog (`.classicyShellDialog`, a flex column) | none (DOM order: `.classicyShellDialogTop` (`.classicyShellDialogIcon`, then `.classicyShellDialogBody`), Run's `.classicyShellDialogField`, then `.classicyShellDialogButtons`) | the Windows shell's Shut Down, Run and Log Off dialogs (plan 0020-w98 E2), laid out as `ClassicyInputDialog` is; their buttons stand in Windows' order in the DOM (the default first, Cancel next); the package sizes each to Windows' dialog units |
| Menu bar (`.classicyDesktopMenu`) | `[data-classicy-part]` `apple` 10, `app` 20, `help` 30, `extensions` 40, `clock` 50, `switcher` 60 | `extensions` carries `margin-left: auto`, which pushes the right-hand cluster over. A title with balloon help is wrapped in an anchor; that anchor is the flex item, ordered by the part it wraps (`:has()`), and sized by its title. Window menu bars use the same rules |
| Tabs (`.classicyTabContainer`, a flex column) | `.classicyTabButtonsRow` (strip), `.classicyTabsHolder` (panel) | `stripPosition="bottom"` (`.classicyTabStripBottom`) moves the strip below with `order: 1` and moves its 1 px overhang to the top edge |
| Disclosure header (`.classicyDisclosureHeader`) | the triangle, then `.classicyControlLabelHolder` | `labelPosition="left"` (`.classicyDisclosureLabelLeft`) sets the label's `order: -1` |

**Window menu bars.** With `menuBar.placement: "window"`, `ClassicyWindow`
renders a `ClassicyWindowMenuBar` (root `.classicyWindowMenuBar`,
`data-classicy-part="window-menu-bar"`) with the window's `appMenu` directly
under the title bar. Utility windows, modals, collapsed windows and windows
with an empty `appMenu` get none. It has its own `ClassicyMenuProvider`:
menus stick as the screen bar's do and close on a selection, a re-click of
the open title, a mouse-down outside the bar
(`useClassicyMenuCloseOnOutsideMouseDown`), or the package's idle time-out
(`layout.menuBar.idleTimeoutMs`; 15 s when it declares none). Another
window's bar counts as outside, so only one window's menu is open at a time.
A switch to window placement closes any menu open on the screen bar. Its
height is `--classicy-window-menu-bar-height` when a host or package sets it
(it inherits), else `control size × 1.75` (Windows 98's stylesheet draws
Windows' 20 px band instead, its `menuBar.titleHeight` and a row above and
below; "Windows 98", above), and the window's contents shrink by it. While it draws the bar, the window root carries
`classicyWindowWithMenuBar`, which keys that sizing; a separate
`:has(> .classicyWindowMenuBar)` rule repeats it, so a browser without
`:has()` still fits the window together. Limits of this placement without a
taskbar (Storybook's `mirrored` package): the Apple, Help and App Switcher
menus, the clock and menu bar extensions have no home in a window bar and are
not shown, and the bar draws the `appMenu` as given (its About item retitled
by `withClassicyAppIdentityAboutItem`, below). Under a taskbar
(`layout.taskbar`, the Windows 95/98 shell), where no screen bar is drawn, the
bar ends with Help, as a Windows menu bar does (WIG Ch.7 "The Menu Bar and
Drop-down Menus", p.97; "The Help Menu", p.99): the `appMenu` with its About
item (found as the screen bar finds it) and its top-level Help menus taken
out, then a last menu titled "Help" (`` `${appId}_${windowId}_help-menu` ``,
`data-classicy-part="help"`, base `order` 30, so it is last; access key H
under `layout.menu.accessKeys`, Notepad's "&Help", shell addendum B7) holding the
system's Help items (About Balloon Help…, or Help Topics and What's This?
under their keys; never the Show/Hide Balloons toggle, Windows 98's ToolTips
always showing, WIG Ch.12 p.276, shell addendum B19), then, each
after a divider, the app's registered items (`useClassicyHelpMenu`) and the
items of its own Help menus (an item repeating the balloon toggle dropped),
then a divider and "About <display name>" when the app has an About item (no
ellipsis, WIG p.99; access key A under `menu.accessKeys`, Notepad's "&About
Notepad"; the item keeps its handler, its title from
`classicyAppIdentityFrom`). The app's menus before it follow Windows' File
menu (WIG Ch.7 "The File Menu", p.98; shell addendum B1,
`withClassicyWindowsFileMenu`): the Special menu (id ending `_special` or
titled "Special") is not drawn, its Empty Trash… and Reset PRAM… being in
the Start menu and Empty Recycle Bin on the Trash's own menu; the File menu
ends with a divider and Exit, the app's Quit item (id ending `_quit` or
titled "Quit") retitled (access key X) and moved there, and a File menu with
no Quit (a Finder folder window's) ends with a divider and Close, its Close
Window item retitled (access key C). The window bars dispatch no keyboard
equivalents: the headless screen bar still does, over the focused window's
`appMenu` and the system Help, which under a taskbar holds no balloon
toggle, so ⌥H runs nothing there. A `ClassicyMenuBarExtension` renders nothing
while the placement is `window` with no taskbar, portals into the taskbar's
status area under a layout that declares `taskbar` (its region keeps the id
`classicyDesktopMenuExtensions`), and reappears in the screen bar's new
extensions region when the placement returns to `screen`. It follows the
package layout only (its placement and its taskbar's presence): a bar forced
to `placement="screen"` under a window-placement package is not re-queried. The headless screen bar reserves no band: in
window placement `ClassicyDesktop` sets `--menu-bar-height: 0px` on its root
(`classicyLayoutThemeVars(layout)`, spread after the theme's variables and
before the host's `style`, which still wins), so windows are placed, zoomed,
dragged and resized up to the screen's top edge. In screen placement the
band is the theme's `--menu-bar-height` (30 px under Platinum; 20 under
System 7, whose themes set the optional knob `menuBar.bandHeight`).

`ClassicyDesktopMenuBar`'s `placement` prop affects only that bar; windows
follow the package layout, never the prop. `placement="window"` under
Platinum makes the screen bar headless while no window draws a bar, so no
menus are on screen (keyboard equivalents still fire). `placement="screen"`
under a window-placement package draws the screen bar and, in each window
with an `appMenu`, a window bar as well.

**`computeClassicyWindowResize(corner, rect, pointer, chrome, fudge?,
minimum?, floor?, ceiling?)`** → `{ size: [w, h], position: [left, top] }`.
Pure; the size and position for a resize drag whose grow box is in
`corner`. The corner opposite the grow box is the anchor: the size is the pointer's
distance from it plus `fudge` (default 5, which keeps the grow box under the
pointer; `ClassicyWindow` passes the live `--window-resize-inset`, 5 px under
Platinum, read once per gesture), and the position keeps the anchor fixed.
`rect` is the window's bounding rect when the drag started (left, top,
right, bottom) and `chrome` its frame padding plus border, which the rect
includes and the applied size does not. Two optional limits apply only on an
axis whose grow box moves the left or top edge:

- `minimum` (`[w, h]`, default `[0, 0]`): the window's minimum content size.
  CSS draws the window at least that size, so the moved edge stops there;
  the returned size stays raw.
- `floor` (`[x, y]`, default `[0, 0]`): the lowest left/top the window may
  take; past it the size shrinks so the edge stops at the floor.
  `ClassicyWindow` passes its viewport floor, `windowViewportFloor`
  (`[0, menuBarHeight]`: the screen's left edge and the menu bar's
  underside, where `menuBarHeight` is the desktop root's live
  `--menu-bar-height`, 30 px under Platinum and 0 under window placement,
  read once per theme and menu-bar placement). It is module-private to
  `ClassicyWindow.tsx` and shared there with `clampWindowPositionToViewport`,
  which re-applies it after every move and resize, so a theme whose menu bar
  is not 30 px still releases a top-edge resize exactly where it stopped.

`bottom-right` moves no edge, ignores both limits, and gives the numbers
Classicy always used.

A third optional limit applies only on an axis whose grow box moves the
right or bottom edge (both axes of `bottom-right`):

- `ceiling` (`[right, bottom]`, default `[Infinity, Infinity]`, no limit):
  the largest right/bottom that edge may reach, measured as the release
  clamp measures it, the left or top plus the content size; past it the
  size shrinks so the edge stops there (never below 0). `ClassicyWindow`
  passes `[Infinity, innerHeight − band]`, the taskbar's top, only while a
  taskbar's band is published (plan 0020-w98 §2), so a drag into the
  taskbar stops at its top instead of being moved back up by the release
  clamp. With no taskbar it passes none, and the numbers are today's.

`ClassicyWindow` writes `size` as the window's width and height during the
drag and, for any other corner, `position` as its left and top.

Types: `ClassicyWindowRect` is the `rect` argument (`{ left, top, right,
bottom }`, viewport pixels, frame included); `ClassicyWindowResizeResult` is
the return value (`{ size, position }`, both `[number, number]`).

**`computeClassicyWindowEdgeResize(edges, startRect, startPointer, pointer,
chrome, minimum?, floor?, ceiling?, maximum?)`** → `{ size: [w, h],
position: [left, top] }`. Pure; the size and position for a frame-edge
sizing drag (`layout.window.frameEdges: "resize"`, §4.1, "Frame-edge
sizing"). `edges` (`ClassicyWindowSizingEdges`: `"top"`, `"right"`,
`"bottom"`, `"left"`, `"top-left"`, `"top-right"`, `"bottom-left"`,
`"bottom-right"`, Windows' eight sizing hit-test codes; a corner names both
of its edges) move by the pointer's travel since the press, `pointer −
startPointer` rounded to whole pixels; every other edge stays, so a left or
top drag keeps the right or bottom edge where it was. `startRect` is the
window's bounding rect at the press (frame included) and `chrome` its frame
padding plus border, as for `computeClassicyWindowResize`. Each moving edge
stops at a limit, as Windows confines a sizing drag's pointer to the work
area and stops the edge at the window's tracking sizes (Wine's
`sys_command_size_move`):

- `floor` (`[x, y]`, default `[0, 0]`): the lowest left/top a moving left or
  top edge may take (`ClassicyWindow` passes `windowViewportFloor`).
- `ceiling` (`[right, bottom]`, default `[Infinity, Infinity]`): the largest
  right/bottom a moving right or bottom edge may reach, measured as the
  release clamp measures it, the left or top plus the content size.
  `ClassicyWindow` passes the work area's, `[innerWidth, innerHeight − band]`
  (the taskbar's top while one is mounted, else the viewport's bottom),
  always: frame-edge sizing exists only under that flag.
- `minimum` and `maximum` (`[w, h]`, defaults `[0, 0]` and `[Infinity,
  Infinity]`): the content size CSS draws at least and at most;
  `ClassicyWindow` passes its `minimumSize` and, for the height, its
  containing block's height less `--window-max-height-reserve` (the
  `max-height` every window has), read once per gesture.

The size is never below 0, and the minimum wins over every other limit, as
CSS's `min-height` beats `max-height`; it can conflict with the floor or the
ceiling only for a window stored below its minimum, because the release
clamp keeps every stored rect between the two. `ClassicyWindow` writes
`size` as the window's width and height during the drag and, for a moving
left or top edge, `position` as its left or top.

**Icon grid.** Clean Up walks the grid one grid step at a time: the icon
cell plus its padding (`cell + padding` from `classicyDesktopIconMetrics`,
computed from the theme as `--desktop-icon-cell` and `--desktop-icon-padding`
are: `iconSize × 2 + iconSize / 4`, on both axes), down each
column from the origin's edge, then to the next column. Every counted column
fits the viewport, and a bottom origin also keeps its last row clear of the
menu bar, so no cleaned-up icon lands off-screen. In a viewport too short
for even one row below that band, a bottom origin's one row is clamped to
the top origins' first-row height (`4 × padding`). While a taskbar is
mounted (plan 0020-w98), rows are laid out in the height above its band: a
bottom origin's rows are measured up from the taskbar's top, and a top
origin counts only the rows whose cell ends above it (`floor(height /
pitch)`, the count with no taskbar, can let the last row run past the
bottom, by up to `3 × padding` with the default row geometry, where the
taskbar would cover it), as Windows' icon view starts a new column unless
an icon fits whole (comctl32 `LISTVIEW_NextIconPosLeft`). An icon dragged
by hand may still be dropped anywhere. With no taskbar the grid is exactly
as described.
`classicyDesktopIconGridPosition(metrics, col, row, origin?)` is the
grid-position-to-location function. `metrics` is a
`ClassicyDesktopIconMetrics` (`{ size, padding, cell }`, below under
"Reading a metric from JS"; `cell` excludes the padding, and the step is
`cell + padding`); `origin` defaults to
`CLASSICY_DEFAULT_APPEARANCE_LAYOUT.desktop.iconGridOrigin`.

**A package that rearranges.** The Storybook-only `mirrored` package
(`storybook/.storybook/MirroredPackage.ts` and `mirrored.scss`) is the proof
that every slot works and the template for a new package: Platinum's look,
rescoped by including Platinum's component mixins inside
`classicy-package("mirrored")`, then the flips (close box right, zoom and
collapse left, stripes hidden, the alert's icon right and default button
leftmost, the App Switcher leading the menu bar, the tab strip and its
outlines under the panel, the disclosure label first), plus a `layout` with
all three keys flipped. Its six `Mirrored` stories (`desktop-window`,
`dialogs-alert`, `desktop-desktop`, `desktop-menubar`, `controls-tabs`,
`controls-disclosure`) are rendered with `mirroredParameters`, from
`storybook/.storybook/mirrored.ts`. Importing that module registers the
package, and only those six story files import it (never `preview.tsx`), so
the package is registered only in an iframe that has loaded one of those
files. A fresh load of any other story never sees it, but Storybook keeps
one preview iframe across sidebar navigation, so a story visited after a
`Mirrored` one in the same session lists it too.

**Changes from earlier builds** (Platinum's pixels are unchanged):

- The menu bar's clusters are flex items placed by `order`, not floats.
  The deprecated `ClassicyDesktopMenuWidgetSound`, mounted outside the menu
  bar in a container that is not a flex row, now floats left (it floated
  right).
- A balloon-wrapped top-level menu title is as wide as its title, not the
  whole bar.
- `ClassicyDisclosure` renders one DOM order, triangle then label, for both
  label positions; a left label is moved first by CSS. Code that read a
  left-label header's `firstElementChild` as the label now gets the
  triangle. A non-interactive `ClassicyTriangle`'s `<svg>` is
  `aria-hidden`, so the header's accessible name is its label alone in both
  positions (it was "More info Toggle" or "Toggle More info").
- Clean Up counts columns by the grid step (icon cell plus padding), not
  `iconSize + padding`, so on a
  desktop with more icons than fit the icons wrap to the first column
  instead of running off-screen.

### Theme files (save / load)

The Appearance Manager's Themes tab has **Save Theme…** (downloads the
*active* theme, built-in or custom) and **Load Theme…** (picks a `.json`
file, imports it, selects it; and, while the active package has a theme
file importer, a file of another system's format, below). A load error shows a stop alert with the
reason; a theme for a package that is not installed is refused this way
before anything is dispatched. A theme for another *installed* package
switches to that package first (`ClassicyDesktopChangeAppearancePackage`),
then imports, so the active theme and the active look agree. That switch is
the panel's: a programmatic `ClassicyDesktopImportTheme` leaves `packageId`
alone. Helpers live in `ClassicyThemeFile.ts`; the schema in
`ClassicyThemeSchema.ts`.

**Another system's theme files.** A package may read another system's theme
files (`ClassicyAppearancePackage.themeFileImporter`,
`ClassicyAppearanceThemeFileImporter`: `{ extensions, read(text, fileName)
}`, `extensions` lower case with the dot). While it is the active package,
Load Theme…'s picker accepts those extensions beside JSON
(`classicyThemeFileAccept(importer)`, `"application/json,.json,.theme"`), a
file whose name ends in one (case aside, `isClassicyForeignThemeFile`) is
read as text and handed to `read`, and the theme it returns is validated as
a Classicy theme file's theme (`parseClassicyForeignThemeFile`, through
`readClassicyTheme`: unknown keys stripped, every string held to its CSS
role, its package installed) before `ClassicyDesktopImportTheme` adds it as
a custom theme; a refusal (`{ ok: false, error }`), a throw or a file over
the size limit shows in the panel's alert. A package without an importer
(Platinum, System 7) leaves the picker at JSON and reads every file as one.
Windows 98's reads Windows `.theme` files (the Windows 98 section).

File format — a versioned envelope, saved as `<theme-name>.classicy-theme.json`:

```json
{ "format": "classicy-theme", "version": 1, "theme": { "id": "azul", "name": "Azul", "color": {…}, … } }
```

- Loading also accepts a **bare theme object** (no envelope), e.g. an entry
  copied from the `presets` of `packages/appearance/platinum/src/platinum.json`. A `format` other than `"classicy-theme"`, a
  missing version, or a version other than `1` is rejected (a higher version
  reports "saved by a newer version of Classicy").
- `theme.package` names the theme's Appearance Package (`"platinum"` when
  absent, so older files load as Platinum). Loading refuses a theme whose
  package is not registered with `This theme needs the "<id>" appearance
  package, which is not installed.` The default package
  (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, `"platinum"`) gets no exception:
  it counts as installed only once it registers.
- `desktop.backgroundImage` is written as the registered wallpaper's
  **filename** (`"azul_dark.png"`) — the URL a build resolves it to (dev path,
  inlined `data:` URI) is build-specific — or, for another package's than the
  theme's, as **`<package>|<file>`** (`"platinum|azul_dark.png"` in a theme of
  another package; `classicyWallpaperReferenceFor`), and kept so on load, as
  every theme holds it (`getThemeVars` resolves it). On import a bare
  filename the theme's package does not register is pinned to the first of
  Platinum, the importing host's active package, then every other package in
  registration order that registers it (so with two other packages sharing
  the filename, the pick depends on the importing host), and renders; one no
  package registers is refused (`This theme has invalid
  settings: desktop.backgroundImage: must be a registered wallpaper …`). A plain http(s) URL is
  kept; anything else (custom `data:`/`blob:` URL, relative path) is written
  as `""` (no image).

`ClassicyThemeSchema` (zod) mirrors `ClassicyTheme` (checked both ways at
compile time). Unknown keys are **stripped**, not rejected (a newer file with
an extra optional field still loads; nothing undeclared reaches the store),
except in `measurements`, where an unknown family is an Appearance Package's
and is kept. Types are strict:

| Field | Rule |
|---|---|
| colors (incl. `desktop.backgroundColor`) | integer `0x000000`–`0xFFFFFF` |
| `color.system` / `color.theme` | exactly 7 colors |
| `name` | 1–64 chars after trimming |
| typography sizes, `desktop.iconFontSize` | 8–72 (`CLASSICY_THEME_FONT_SIZE_MIN`–`MAX`) |
| `desktop.iconSize` | positive, ≤ 512 |
| `package` | ≤ 64 chars; defaults to `"platinum"` |
| `measurements.<family>.*` (core and package families) | ≥ 0, ≤ 512 |
| a package measurement whose key is `fontSize` or ends in `FontSize` (`hyperCard.fontSize`, `appleGuide.bodyFontSize`) | 8–72, like the typography sizes |
| package family and key names (`measurements.controlStrip.cellHeight`) | lowercase-first camelCase (`CLASSICY_MEASUREMENT_NAME`, `/^[a-z][A-Za-z0-9]*$/`) |
| font stacks | letters, digits, spaces, `"` `'` `,` `.` `_` `-` only |
| `backgroundRepeat`, string `backgroundPosition`/`backgroundSize` | CSS keyword chars (`A-Za-z0-9 % . -`) |
| `desktop.backgroundImage` | `""`, a registered wallpaper (filename, `<package>\|<file>` or its registered source), or an absolute http(s) URL with no whitespace, quotes, `()`, `\`, `;`, `<>`, `{}` — it lands in the double-quoted `url("…")` that `getThemeVars` writes, and none of those characters may break out of it (`isSafeClassicyThemeBackgroundImage`) |
| `sound.pack` | a registered sound pack id (e.g. `"platinum"`); see §10 |

```ts
import {
    exportClassicyTheme,      // (theme) => JSON string (envelope, portable wallpaper)
    downloadClassicyTheme,    // (theme) => { ok: true } | { ok: false, error } — round-trip checked first
    parseClassicyThemeFile,   // (text) => { ok: true, theme } | { ok: false, error }
    readClassicyTheme,        // (unknown) => same result; validate + make loadable (no envelope)
    readClassicyLoadedThemes, // (unknown[]) => { themes, dropped: { index, id, issue }[] }; ClassicyDesktopLoadThemes' check
    classicyThemeFileName,    // ({ name }) => "french-blue.classicy-theme.json"
    assignImportedClassicyThemeIdentity, // (theme, existingThemes, reservedIds?) => theme with unique id/name
} from '@classicy/classicy'

const result = parseClassicyThemeFile(await file.text())
if (result.ok) dispatch({ type: 'ClassicyDesktopImportTheme', theme: result.theme })
else showError(result.error)  // e.g. "This theme has invalid settings: color.system: …"
```

`ClassicyDesktopImportTheme { theme }` — the payload is untrusted:
`hasImportableTheme` validates it against the schema (invalid → ignored),
then the reducer refuses a theme for an uninstalled package (above) with a
`ClassicyAppearance` warning and `Desktop.errorDialog`
`{ title: "Appearance", message }`, else strips undeclared keys, holds a registered wallpaper by its filename or as `<package>|<file>` (pinned as above), assigns a
fresh identity, **appends** it to `customThemes` and activates a copy (the
same copy-on-activate as `ChangeTheme`; the sound manager reloads itself when
the active theme's `sound.pack` changes).
Identity rules (`assignImportedClassicyThemeIdentity`):

- The file's `id` is ignored. The id is `custom-<slug of the name>`
  (`custom-theme` if the slug is empty), with `-2`, `-3`, … on collision with
  any built-in, custom or active-package theme id (its defaults and presets) — and never a Custom fork
  slot the next edit on a built-in would overwrite: `"custom"`, the theme's
  own package's slot, or any id in `reservedIds` (ImportTheme passes every
  registered package's `classicyCustomThemeSlotId`). So an import can never
  overwrite an existing theme or hide behind a preset ChangeTheme finds
  first, and re-importing the same file adds a second entry.
- The name is kept unless a theme already has it (case-insensitive, the
  active package's presets included); then
  `" 2"`, `" 3"`, … is appended, counting up from an existing trailing number
  (`"Azul 2"` → `"Azul 3"`).

An imported theme is a custom theme, so edits modify it in place (no fork).
Like every `ClassicyDesktop*` action it is unreachable to untrusted
(HyperCard) dispatches.

Themes a host hands to `ClassicyDesktopLoadThemes` pass the same schema,
one entry at a time (`readClassicyLoadedThemes`): each is completed from its
package's metric defaults, parsed, and a registered wallpaper held by its filename. An
entry that fails is dropped with a `ClassicyDesktopManager` warning naming
its id (or index) and first issue, and the rest load; a list with no valid
entry leaves `availableThemes` unchanged (an empty list still empties it).
Unlike an import, a theme for an unregistered package is kept, since a host
may load its themes before registering the package. A dropped theme is not
in the list, so `ClassicyDesktopChangeTheme` can never activate it.

### Appearance Manager tabs

`ClassicyAppearanceManager` (mounted by `ClassicyDesktop` with the other
control panels) is one 480 px window with eight tabs in the compact strip,
which scrolls sideways when they overflow. Each tab is a hook in
`ControlPanels/AppearanceManager/ClassicyAppearanceManager.<Tab>.tsx` that
takes its values and callbacks as props and returns a `TabIndividual`
(`{ title, children }`), so a host can render one tab in its own window
(Storybook's `System/AppearanceManager` stories do). Measurements write through
`ClassicyDesktopChangeMetric` (`metricKey` or `{ family, key }`); everything
else through its own action or `ClassicyDesktopChangeAppearanceOption`. Every
edit on a built-in theme forks its package's Custom theme (above).

| Tab | Hook (props) | What it shows and dispatches |
|---|---|---|
| Themes | `useThemesTab({ packageIcon?, packageName, themesList, switchTheme, activeThemeId, smartScrolling, toggleSmartScrolling, doubleClickTitleToCollapse, toggleDoubleClickTitleToCollapse, saveTheme, loadThemeFile })` | "The current Appearance Package is <name>" with `packageIcon` (the active package's `icon`, from `useActiveClassicyAppearancePackage().icon`), else the generic package glyph (the icon tree's `system.extension`); the theme pop-up, `listClassicyPackageThemes` for the active package plus the active theme when it is not among them, so the pop-up is never blank (`ClassicyDesktopChangeTheme`); Save Theme… / Load Theme… (above); the scrolling and collapse checkboxes |
| Packages | `usePackagesTab({ packages, activePackageId, changePackage })` | A `ClassicyRadioInput` (`name="appearance_package"`, input ids `appearancePackageInputId(id)` → `appearance_package_<id>`) titled "Appearance Package" (which names its `radiogroup`) and listing every registered package as "<name> (<n> themes)" ("(1 theme)" for one), counting its selectable built-ins (`listClassicyPackageBuiltInThemes`: its defaults and presets, once per id), the active one on, and under it each package's seven `defaults.color.theme` swatches (`li[data-package-id]`, `aria-label` "<name> colors"); in the Colors tab's 210 px scroll region. Picking one dispatches `ClassicyDesktopChangeAppearancePackage { packageId }`, which keeps `customThemes` |
| Options | `useOptionsTab({ pkg, theme, editingCustomTheme, changeMetric })` | The active package's `knobs`: one group per family (humanized family name), one spinner per knob (its `label`), showing `measurements.<family>.<key>`, or, when the theme lacks it, the value `getThemeVars` draws (`classicyThemeMeasurementDefaults(theme.package)`, the package's defaults over the core floor; H-R29c), and the knob's `default` only when neither has the key; ids `appearanceOptionInputId({ family, key })` → `appearance_option_measurements_<family>_<key>`. Built with `ClassicySchemaForm`; entries are whole pixels clamped to `getThemeMetricFamilyBounds` and dispatched as `ClassicyDesktopChangeMetric { family, key, value }` (never `ChangeAppearanceOption`). Carries the fork notice ("Changing an option creates a Custom theme from “<name>”." / "Editing the “<name>” theme."). Knobs the reducer would refuse are left out: a family or key failing `isThemeMetricFamilyTarget` (a core group such as `window`, a name that is not lower camel case, or a pair making a reserved variable such as `menu.minWidth` → `--menu-min-width`) or bounds that are `undefined`; the left-out knobs are reported in one `ClassicyAppearance` warning per package. A package with no editable knob shows "The <name> package has no options." Under Platinum the tab shows six groups, "Control strip", "Menu frame", "Pager", "Balloon help", "Pop up slider" and "Scrollbar" (42 knobs; "Package knob families" below) |
| Desktop | `useDesktopTab({ bg, themePackage?, bgPosition, bgRepeat, bgSize, changeBackground, setBackgroundURL, alignBackground, repeatBackground, backgroundSize })` | The wallpaper picker (None first, which stores `""`: no picture, the desktop's solid color; then the wallpaper registry, §5), a picture URL field, and position, tiling and size (`ClassicyDesktopChangeBackground*`). `bg` is the resolved picture, `""` for none (the picker reads None and the preview shows the desktop color) |
| Colors | `useColorsTab({ theme, editingCustomTheme, changeColor, appId, colorFamilies?, colorLabels? })` (`colorLabels`: the same package's names for the core's colors, by `cssVar`, each picker's `labelTitle` taking its label where given) | The 28 `CLASSICY_THEME_COLOR_TARGETS` swatches in groups (`appearanceColorPickerId(target)`), then one group per family of the active package's `colorFamilies` (`appearanceColorFamilyPickerId(family, key)`; "Package color families"), dispatching `ClassicyDesktopChangeColor` (the family form for a package color), with the fork notice |
| Fonts | `useFontsTab({ typography, changeFont, changeFontSize, fontFamilies?, changeFamilyFont?, changeFamilyFontSize? })` | A family pop-up (the font registry, §5) and a size per typography slot (`ClassicyDesktopChangeFont`, `ClassicyDesktopChangeFontSize`); then a row per package font the theme holds (`typography.families`, labeled by the active package's `fontFamilies`, a size beside each that has one; "Package font families") |
| Metrics | `useMetricsTab({ theme, editingCustomTheme, changeMetric })` | One spinner per `CLASSICY_THEME_METRIC_TARGETS` entry, grouped by `CLASSICY_THEME_METRIC_GROUPS` (Window, Controls, Buttons, Group Boxes, Layout), ids `appearanceMetricSpinnerId({ metricKey })` → `appearance_metric_<metricKey>`. Entries are rounded to whole pixels and clamped to the target's bounds, then dispatched as `ClassicyDesktopChangeMetric { metricKey, value }`; an empty entry dispatches nothing (the field shows its minimum until the next edit). Fork notice: "Changing a metric creates a Custom theme from “<name>”." |
| Sound | `useSoundTab({ soundPacks, soundPack, changeSoundPack, alerts, alertSound, changeAlertSound, alertVolume, changeAlertVolume, previewAlertVolume })` | The Sound Pack pop-up (`#soundPack`): `useClassicySoundPacks()` packs with no `packageId` or the active package's, plus the active theme's pack when another package owns it, written by `ClassicyDesktopChangeAppearanceOption { path: "sound.pack", value }`; Alert Sound and Alert Volume (§10; the slider auditions the alert when released, not when its drag's pointer stream is lost). `alerts` (`readonly { value, label }[]`, optional; new in 3.5, and a call without it works as in 3.1) is what the Alert Sound pop-up lists; omitted, it is the alerts of the pack that plays for the active theme (the registered pack named by `sound.pack`, else the default pack, `classicyPackAlerts(pack)`), and `alertSound` the alert in effect (`resolveClassicyAlertSound(pack, stored)`) |

`appearanceThemeEditNotice(themeName, editingCustomTheme, change)` returns
the shared notice string (Colors passes "a color", Metrics "a metric",
Options "an option").
Testing note: `ClassicyTabs` keeps every panel mounted, so panel tests scope
text queries to the visible `tabpanel`.

### CSS custom properties

The active theme is materialized as CSS custom properties by
`getThemeVars(theme)` and applied inline on the desktop root by
`ClassicyDesktop` — so they are available to (and only to) elements rendered
inside the desktop. **Style your own components with these variables**, never
hard-coded colors/sizes, and they will follow theme changes automatically:

```css
.myPanel {
    background: var(--color-system-03);
    border: var(--control-frame-width) solid var(--color-window-border);
    font-family: var(--ui-font);
    font-size: var(--ui-font-size);
}
```

Theme-driven variables (values change per theme):

| Family | Variables |
|---|---|
| Core palette | `--color-black`, `--color-white`, `--color-alert`, `--color-error`, `--color-outline`, `--color-select`, `--color-highlight` |
| System grays | `--color-system-01` … `--color-system-07` (light → dark; `03` is the standard control-surface gray) |
| Theme accents | `--color-theme-01` … `--color-theme-07` (light → dark accent ramp) |
| Window chrome | `--color-window-border`, `--color-window-border-outset`, `--color-window-border-inset`, `--color-window-frame`, `--color-window-title`, `--color-window-document` |
| Window metrics | `--window-control-size`, `--window-border-size`, `--window-padding-size`, `--window-scrollbar-size`, `--window-scrollbar-arrow-size` |
| Typography | `--header-font`/`--header-font-size`, `--body-font`/`--body-font-size`, `--ui-font`/`--ui-font-size`, `--mono-font`/`--mono-font-size`, `--digital-font`/`--digital-font-size` |
| Package colors | `--package-color-<family>-<key>`: the active theme's `color.families` ("Package color families" below), e.g. Platinum's `--package-color-gray-ramp-step2` |
| Package fonts | `--package-font-<name>`, `-size`, `-weight`: the active theme's `typography.families` ("Package font families"), e.g. Windows 98's `--package-font-menu-size`; none for a theme without them |
| Desktop | `--desktop-icon-size`, `--desktop-icon-font-size`, `--desktop-background-image`, `--desktop-background-color`, `--desktop-background-repeat`, `--desktop-background-position`, `--desktop-background-size`; fixed: `--icon-small-size` (16px), `--icon-size-regular` (32px) |

**Package color families.** An Appearance Package may declare colors of its
own beside the 28 core colors (`CLASSICY_THEME_COLOR_TARGETS`, which do not
change), the way it declares measurement families. They are additive, 3.5.

- **Theme data.** `color.families.<family>.<key>`, a 24-bit RGB integer
  (`ClassicyThemeColors.families?`, `ClassicyThemeColorFamilies`). Family and
  key names are lowercase-first camelCase (`CLASSICY_MEASUREMENT_NAME`;
  `constructor` and `prototype` refused). `families` sits under `color` so a
  theme's colors stay in one place, and no core color key is or will be
  named `families`.
- **Variables.** Each leaf is emitted by `getThemeVars` as
  `--package-color-<family>-<key>`, kebab-cased (`classicyColorFamilyVars`,
  `classicyColorFamilyVarName`, `ClassicyThemeColorFamilies.ts`):
  `grayRamp.step2` → `--package-color-gray-ramp-step2`, `stepA` →
  `--package-color-gray-ramp-step-a`. The `--package-color-` prefix
  (`CLASSICY_PACKAGE_COLOR_VAR_PREFIX`) is the packages' namespace: no core
  variable has it, and it is reserved whole (`isReservedClassicyThemeVar`),
  so no measurement family (`packageColor`, say) can make one; the walker
  skips such a measurement with one warning. `--color-*` stays the core's
  (H-R16). Two leaves that kebab-case to one variable (`grayRamp.stepA`,
  `gray.rampStepA`): the first in key order wins, one `ClassicyAppearance`
  warning. A leaf that is not a 24-bit color, or a bad name, emits nothing.
  Read them from a package's own stylesheet only, and always with a core
  token as fallback (`var(--package-color-gray-ramp-step2,
  var(--color-system-07))`): a theme of another package drawn under the
  package (a host-loaded theme, one a dropped package left) emits none, and
  a read without a fallback would be an invalid declaration. No base
  stylesheet reads one (the core floor holds none); the var-coverage test
  checks each package sheet against its own themes' emitted variables and
  requires the fallback. Collisions resolve the declared families first
  (the theme's package's `defaults.color.families`), so a family a theme
  file adds never shadows one the package declares.
- **Package metadata.** `ClassicyAppearancePackage.colorFamilies`
  (`ClassicyAppearanceColorFamilies`): family → `{ label, colors: key →
  { label } }`, like `knobs`. The package schema refuses a declared color
  that `defaults.color.families` holds no value for.
- **Completion.** `classicyThemeColorFamilyDefaults(packageId)` is the
  registered package's `defaults.color.families` (a missing id the default
  package's; an unregistered id `undefined`: never another package's, since a
  package's colors are its own look). `withDefaultThemeColorFamilies(theme,
  defaults)` fills a theme saved before a family existed key by key
  (copy-on-write; present valid colors win, unknown families and keys are
  kept). `getThemeVars`, the Colors tab, theme export, host-loaded themes
  (`readClassicyLoadedThemes`) and package activation complete; a theme of an
  unregistered package is left whole.
- **Editing.** The Colors tab adds one group per declared family after the
  core groups (the family's `label`; a swatch per color, labeled by its
  `label`; id `appearance_color_family_<family>_<key>`). An edit dispatches
  the family form `ClassicyDesktopChangeColor { family, key, color }`
  (`ClassicyThemeColorFamilyChange`, predicate `hasThemeColorFamilyChange`,
  which requires no `colorKey`). The tab lists, and the reducer accepts,
  only the colors the active theme's own package declares
  (`isDeclaredThemeColorFamily`; an unregistered package declares none,
  others are refused with a warning), so an edit never writes a family the
  theme's package does not draw and writes through
  `editActiveClassicyTheme`, so the first edit forks a built-in into its
  package's Custom theme, as every color edit does (`setThemeColorFamily`
  creates the family when the theme lacks it). The `{ colorKey, index?,
  color }` form is unchanged.
- **Persistence.** Built-ins persist as references, as before. Every other
  theme of a registered package is stored without the family colors equal
  to its package's defaults (`withoutDefaultThemeColorFamilies`, as
  measurements are, H-R17), so a later fix to a package's color reaches
  every theme that never changed it; a theme of an unregistered package is
  stored whole.
- **Theme files.** `ClassicyThemeSchema` keeps `color.families` (each leaf a
  color, names as above, `constructor` and `prototype` refused), optional,
  so a file without it loads. Export
  writes every family color, completed. A build without the capability
  strips the unknown key, so a file with families still loads there in its
  core colors; a theme whose package is not registered is refused as
  before.
- **Platinum** declares `grayRamp`, HIGOS8's 16-step gray ramp in 0x11
  steps, `step1` (#111111) to `stepE` (#EEEEEE) (0 and F are black and
  white), labeled "Gray Ramp" "1" … "E", in `platinum.json`
  `defaults.color.families` only (the presets are filled when it
  registers). Its slider reads them (the channel's #222222 border and
  #AAAAAA etch and fill, the tick's #888888 shadow, the ghost's grays), so
  it draws Figs. 2-18 and 2-19 at rest, and Fig. 2-17's ghost in the figure's own grays. **System 7** declares
  `outlineTriangle.checker` (#9999FF in color, white in 1-bit) and
  `controlStrip.face` / `darkEdge` / `shadow` / `pressedFace` (#CCCCCC /
  #444444 / #AAAAAA / #888888; white / black / black / white, the 1-bit
  strip drawing its grays through the 50% checker), and
  `controlStrip.pressedGlyphInk` / `pressedGlyphLight` / `pressedGlyphDark`
  (black / #777777 / #222222; white / black / black), a pressed collapse
  box's glyph darkened, inverted in 1-bit, as 7.5.5 draws it. **Windows 98**
  declares `titleBar`, `selection`, `tooltip`, `desktop`, `text`
  (`button`, `gray`: ButtonText and GrayText), `scrollBar` (`track`:
  Scrollbar), `sizingBorder` (`active`, `inactive`: ActiveBorder and
  InactiveBorder), each scheme's own values from Windows 98 SE's SHELL2.INF
  (the Windows 98 section below), and `help` (`jump`: a Help topic's text
  jump, WinHelp's green, #008000 in every scheme).

**Package font families.** An Appearance Package may hold fonts of its own
in a theme beside the core typography (`ui`, `header`, `body`, `mono`,
`digital`, which do not change), the way it holds colors. Additive, 3.8;
Platinum and System 7 hold none and emit none.

- **Theme data.** `typography.families.<name>`: `{ font, size?, weight? }`
  (`ClassicyThemeFontFamily`, `ClassicyThemeFontFamilies`,
  `ClassicyThemeFontFamilies.ts`): `font` a font stack the schema's
  `fontStack` accepts (family names, quotes and commas), `size` a font size
  within 8–72 px, `weight` 100 to 900 in hundreds. Names are
  lowercase-first camelCase (`constructor`, `prototype` and `__proto__`
  never). Windows 98 holds each scheme's `caption`, `smallCaption`, `menu`,
  `message` and `icon` fonts there (the icon font's size is the theme's
  `desktop.iconFontSize`, so it has none).
- **Variables.** `getThemeVars` emits `--package-font-<name>` (the stack),
  `--package-font-<name>-size` (px, when set) and
  `--package-font-<name>-weight` (when set), kebab-cased
  (`classicyFontFamilyVars`, `classicyFontFamilyVarName`): `smallCaption` →
  `--package-font-small-caption`. The prefix
  (`CLASSICY_PACKAGE_FONT_VAR_PREFIX`) is reserved whole
  (`isReservedClassicyThemeVar`), so no measurement family makes one; two
  names that make one variable (`smallCaption`'s size and a family
  `smallCaptionSize`) keep the first in key order, one warning. A malformed
  entry, an unsafe stack, a size or weight out of bounds emits nothing.
  Read them from a package's own stylesheet with a core fallback, a
  typography variable for a stack or a size and a keyword for a weight
  (`var(--package-font-menu, var(--ui-font))`,
  `var(--package-font-menu-weight, normal)`): the var-coverage test
  requires it.
- **Package metadata.** `ClassicyAppearancePackage.fontFamilies`
  (`ClassicyAppearanceFontFamilies`): name → `{ label }`. The package
  schema refuses a declared font that `defaults.typography.families` holds
  no value for.
- **Editing.** The Fonts tab adds a row per family the active theme holds
  after the core rows, in the declared order and labeled by it (else by
  name; `listClassicyThemeFontFamilies`): a family pop-up (the font
  registry) and a size spinner when the entry has a size. They dispatch
  `ClassicyDesktopChangeFont { family, font }` and
  `ClassicyDesktopChangeFontSize { family, fontSize }` (predicates
  `hasFontFamilyFont`, `hasFontFamilySize`), which edit only a family the
  active theme holds, checked before the edit so a refused change never
  forks a built-in; the `fontType` forms are unchanged. The weight is the
  theme's.
- **Persistence and theme files.** The families are stored, exported and
  imported with the theme, whole (`ClassicyThemeSchema` keeps them,
  optional; a build without the capability strips them and loads the theme
  in the core fonts). A theme without them is not completed from its
  package: every read has its core fallback.

**Layout metrics** are theme data too. The inputs live in the theme JSON under
`measurements.<family>` (Platinum defaults in `CLASSICY_DEFAULT_THEME_METRICS`,
`ClassicyThemeMetrics.ts`; they are Apple's HIG Ch. 3 values).
`classicyMeasurementVars` (same file) emits every numeric input as
`--<family>-<key>`, kebab-cased. An Appearance Package may add families of its
own (`measurements.controlStrip.cellHeight` → `--control-strip-cell-height`).
Family and key names must be lowercase-first camelCase; other names are
refused by the schema and skipped by the walker. When two inputs kebab-case to
the same variable (`windowTitle.barHeight` and `window.titleBarHeight`), the
first wins: core inputs always win, then package families in key order. Each
collision is logged once as a `ClassicyAppearance` warning. The core inputs:

| Theme JSON | Variable | Platinum |
|---|---|---|
| `measurements.window.borderSize` | `--window-border-size` | 1 |
| `measurements.window.controlSize` | `--window-control-size` | 12 |
| `measurements.window.paddingSize` | `--window-padding-size` | 6 |
| `measurements.window.scrollbarSize` | `--window-scrollbar-size` | 17 |
| `measurements.window.titleBarHeight` | `--window-title-bar-height` | 19 |
| `measurements.window.utilityTitleBarHeight` | `--window-utility-title-bar-height` | 10 |
| `measurements.control.height` | `--control-height` (also `--button-height`) | 20 |
| `measurements.control.labelGap` | `--control-label-gap` | 5 |
| `measurements.control.staticTextHeight` | `--control-static-text-height` | 16 |
| `measurements.button.minWidth` | `--button-min-width` (standard OK/Cancel) | 58 |
| `measurements.button.textPadding` | `--button-text-padding` | 8 |
| `measurements.button.gap` | `--button-gap` | 12 |
| `measurements.groupBox.marginSide` / `marginTop` / `marginBottom` | `--group-box-margin-side` / `-top` / `-bottom` | 10 / 12 / 10 |
| `measurements.groupBox.titlePad` | `--group-box-title-pad` | 3 |
| `measurements.groupBox.gap` | `--group-box-gap` (frame to frame, stacked) | 12 |
| `measurements.layout.itemGap` | `--layout-item-gap` | 4 |
| `measurements.layout.groupGap` | `--layout-group-gap` | 16 |
| `measurements.layout.dialogEdge` | `--layout-dialog-edge` | 12 |

**Package knob families.** Platinum adds 24 families of its own (105 keys)
to the core five, in `packages/appearance/platinum/src/platinum.json`
`defaults.measurements` only (the 21 presets carry the core five and are
filled from `defaults` when Platinum registers them, H-R8). Each key is
emitted as `--<family>-<key>` like a core input. Pixel-matched surfaces
(the Control Strip, the menu frame, the Pager, Balloon Help, the pop-up
slider, the scroll-bar thumb grip, HyperCard, Finder, Apple Guide, the
Color Picker, the dialogs and the file input) read these instead of `Npx`
literals.

- **Options tab (H-R4).** Platinum declares `knobs` metadata
  (`{ label, min, max, default }`, `default` equal to the
  `defaults.measurements` value, every value a whole number) for six
  families only: `controlStrip`, `menuFrame`, `pager`, `balloonHelp`,
  `popUpSlider` and `scrollbar`, 42 knobs. Those six are the Options tab's
  groups under Platinum. The other 18 families are emitted and editable in
  theme files, but have no knob and no spinner.
- **Structural knobs (H-R13).** A knob variable that a base stylesheet
  (`classicy.base`) or component code reads is part of the component's
  interface, not of Platinum's look: every package's themes must emit it.
  The core floor guarantees that: `CLASSICY_CORE_MEASUREMENT_DEFAULTS`
  (`src/Appearance/ClassicyCoreTheme.ts`, the core's own data at Platinum's
  values) holds the core five and every structural knob, and
  `classicyThemeMeasurementDefaults` completes every theme from it before
  the package's own values, so a package changes such geometry by
  overriding the knob's value, never the base CSS. 85 of the 105 are
  structural ("Structural: yes"; `ClassicyCoreTheme.test.ts` parses this
  table, so the floor and the column cannot drift). Two of the rest are
  the optional `fileBrowserList` knobs (below). The other 18 are
  look-only: read only by Platinum's own partials (`_ControlStrip.scss`,
  `_mixins.scss`, `_BevelButton.scss`, `_scrollbars.scss`, `_Window.scss`,
  `_QuickTimeMovieEmbed.scss`, `_Slider.scss`), they are not in the floor and come only from
  Platinum's `platinum.json`. A package with stylesheets of its own may
  ignore them, unless it `@use`s Platinum's published mixins
  (`platinum-menu-frame` and `platinum-scrollbars` read the `--menu-frame-*`
  and `--scrollbar-thumb-grip-*` knobs): it then declares them in its own
  `defaults.measurements`.
- **Optional knobs.** A third kind of knob is read by a core derivation but
  has no floor value: `menuBar.bandHeight`. `--menu-bar-height` is
  `menuBar.bandHeight` when a theme sets it to a finite number of zero or
  more (a negative band is ignored), else
  `window.controlSize × 2.5` (`ClassicyThemeDerivations.ts`). It cannot be
  structural, since a floor value would freeze Platinum's band, which must
  keep following the editable control size (H-R25); a package whose band
  does not follow its control size sets it instead (System 7: 20, with its
  11 px window boxes). Like any package knob it is also emitted as its own
  variable (`--menu-bar-band-height`), and it is not in the table below,
  which lists Platinum's knobs. Use this pattern when a derivation needs a
  package escape hatch from its formula: read the knob first, fall back to
  the formula, and give the knob no core default. A second one is
  `uiText.smallFontSize`: `--ui-font-size-small` is the knob when a theme
  sets it to a positive finite number, else `typography.uiSize × 0.8`, so
  Platinum's small text keeps following the Fonts tab while System 7's is
  9 px, a whole size (`uiText.smallFontSize: 9`; `× 0.8` of its 12 px UI size
  would be 9.6 px). It sets the size only; the family is the theme's
  optional `typography.uiSmall` (emitted as `--ui-font-small` only when set;
  small control labels and the slider's readout and tick labels read
  `var(--ui-font-small, var(--ui-font))`, so a theme without it, Platinum's,
  keeps the UI family; System 7 sets Geneva, as 7.5.5's Memory control panel
  draws its slider ticks and labels; pop-ups stay in the UI family, as 7.5.5
  draws them in Chicago; the name is reserved, so no package measurement can
  make it; the Appearance Manager's Fonts tab shows a "Small UI Font" row
  for a theme that has the field, and `ClassicyDesktopChangeFont` takes
  `fontType: "uiSmall"`). Two more optional knobs are read by core code with
  Mac OS 8's values as the fallback: `fileDialog.width` and `fileDialog.height`
  (`--file-dialog-width`/`-height`, the Open box's size; System 7: 355 x
  195, the 7.5.5 Standard File box without QuickTime's Preview area) and
  `fileDialog.saveWidth`/`saveHeight` (the Save box's), read once per
  opening and theme. Its key names a font size, so the theme schema and the load-time
  heal hold it to 8–72 px; it is emitted as `--ui-text-small-font-size` too.
  Component code reads one
  more, `scrollBar.snapBack` (`--scroll-bar-snap-back`), with no floor value
  either: a `ClassicyScrollArea` under a package whose layout declares
  `scrollBar.thumbDrag: "onRelease"` reads it once per thumb drag, and a
  theme that does not emit it snaps back at the bar's own thickness, "the
  width of the scroll box" (System 7 sets 24, measured on 7.5.5). The file
  browser's list view reads four more the same way, the family
  `fileBrowserList`: `smallIconSize`, `mediumIconSize` and `largeIconSize`
  (`--file-browser-list-<step>-icon-size`, `LIST_VIEW_ICON_SIZE_VARS`), a
  step's icon size in px, and `rowPadding`
  (`--file-browser-list-row-padding`), the space above and below a row's
  icon and label. A step the theme gives no size above 0 keeps
  `desktop.iconSize` scaled (`listViewIconSize`: 0.25, 0.375, 0.667), and a
  theme with no `rowPadding` keeps `--file-browser-list-icon-spacing` all
  round. A list with no `listViewOptions` draws the medium step's size
  when the theme gives one, else 18 px as before. Platinum sets
  `mediumIconSize: 16` and `rowPadding: 1`, HIGOS8 Figures 2-24 and 2-43:
  16 px small icons in 18 px rows a 1 px line apart, a 19 px pitch (its
  small and large steps stay scaled, 12 and 32). System 7 sets
  `mediumIconSize: 16` alone, so its 16 px small icons draw unscaled
  (0.375 × 32 is 12). Platinum's two are in the table below as not
  structural: they have no floor value, so a package that sets neither is
  not sized by Platinum's. The desktop's Clean Up and icon placement
  (`classicyDesktopIconMetrics`, `classicyDesktopIconGridPosition`, both
  reducer paths, reading the theme) read two more, the family
  `desktopIconGrid`: `rowGap`, the room under an icon's box before the next
  row's (rows step by `desktop.iconSize` plus it, so the pitch follows an
  edited icon size; the metrics' `rowPitch`), and `top`, the first row's
  top for a top origin and the highest a bottom origin's row goes (the
  metrics' `top`), and `columnGap`, the room beside an icon's box before the
  next column's (columns step by `desktop.iconSize` plus it; the metrics'
  `columnPitch`). Each is read from the theme completed by its package's
  defaults (`withDefaultThemeMetrics(theme,
  classicyThemeMeasurementDefaults(theme.package))`, as `getThemeVars`
  reads every knob), so a saved Custom theme, which persistence stores
  without the values equal to those defaults, keeps its package's rows.
  Each counts when that value is a finite number of zero or more; unset in
  the theme and in its package, rows and columns step by `cell + padding`,
  rows from `4 × padding`, so Platinum, which sets none, lays its desktop
  out as before. System 7 sets `rowGap: 20` and `top: 28` (7.5's rows: label
  tops at y 60, 112, 164, 216 under its 20 px bar, a 52 px pitch for its
  32 px icons; `*-desktop-menubar-icons.png`). Windows 98 sets `rowGap` and
  `columnGap` 43 over its 32 px icons, Windows' 75 px IconSpacing both ways
  (Wine `sysparams.c`, 1125 twips).
- **Knobs over fixed art.** Three knobs place or size a drawing whose
  pixels are fixed, so their ranges are what the art allows:
  `popUpSlider.trackLeft` and `popUpSlider.thumbLeft` are locked to their
  defaults (4–4 and 1–1), since a sideways move would take the thumb off
  the track (H-R23); `popUpSlider.trackTop` (0–32) moves the track, and the
  pointer math reads it with `readClassicyThemeVar` once per press;
  `balloonHelp.tailOffset` is 12–14, bounded by the 14 px tail drawing
  (H-R22). The thumb's 57 px travel and the 20 × 14 tail are fixed in TSX.
- **JS readers.** `ClassicyControlStrip` reads `--control-strip-module-width`
  plus `--control-strip-border-width` as its scroll step (H-R12), and
  `--strip-menu-overlap` with `--control-strip-border-width` as the inset of
  a module's menu or panel (`modulePopupInset`), each once per gesture.
  `ClassicyPopUpMenu` and `ClassicyComboBox` read `--menu-pop-up-max-height`
  once per opening (H-R26) and pass it to `classicyPopUpMenuPlacement`.

The table was generated from `platinum.json` by a one-off script, with each
variable's readers found by searching `src` (tests and stories excluded):

| Theme JSON (`measurements.…`) | Variable | Platinum | Options tab (label, range) | Structural | Read by |
|---|---|---|---|---|---|
| `controlStrip.cellHeight` | `--control-strip-cell-height` | 22 | "Cell height", 12–64 | yes | ClassicyControlStrip.scss |
| `controlStrip.narrowCellWidth` | `--control-strip-narrow-cell-width` | 13 | "Narrow cell width", 6–40 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleWidth` | `--control-strip-module-width` | 30 | "Module width", 16–96 | yes | ClassicyControlStrip.scss, ClassicyControlStrip.tsx |
| `controlStrip.borderWidth` | `--control-strip-border-width` | 1 | "Border width", 0–4 | yes | ClassicyControlStrip.scss, ClassicyControlStrip.tsx |
| `controlStrip.bevelWidth` | `--control-strip-bevel-width` | 1 | "Bevel width", 0–4 | no | _ControlStrip.scss |
| `controlStrip.pressedShift` | `--control-strip-pressed-shift` | 1 | "Pressed shift", 0–4 | yes | ClassicyControlStrip.scss |
| `controlStrip.collapseGlyphLeft` | `--control-strip-collapse-glyph-left` | 2 | "Collapse glyph left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.collapseGlyphTop` | `--control-strip-collapse-glyph-top` | 7 | "Collapse glyph top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.scrollGlyphLeft` | `--control-strip-scroll-glyph-left` | 2 | "Scroll glyph left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.scrollGlyphTop` | `--control-strip-scroll-glyph-top` | 6 | "Scroll glyph top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleIconLeft` | `--control-strip-module-icon-left` | 2 | "Module icon left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleIconTop` | `--control-strip-module-icon-top` | 3 | "Module icon top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleArrowLeft` | `--control-strip-module-arrow-left` | 22 | "Module arrow left", 0–64 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleArrowTop` | `--control-strip-module-arrow-top` | 7 | "Module arrow top", 0–32 | yes | ClassicyControlStrip.scss |
| `menuFrame.borderWidth` | `--menu-frame-border-width` | 1 | "Border width", 0–4 | no | _mixins.scss |
| `menuFrame.bevelWidth` | `--menu-frame-bevel-width` | 1 | "Bevel width", 0–4 | no | _mixins.scss, _BevelButton.scss |
| `menuFrame.shadowWidth` | `--menu-frame-shadow-width` | 1 | "Shadow width", 0–4 | no | _mixins.scss |
| `menuFrame.shadowStart` | `--menu-frame-shadow-start` | 1 | "Shadow start", 0–8 | no | _mixins.scss |
| `menuFrame.shadowGap` | `--menu-frame-shadow-gap` | 0 | "Shadow gap", 0–4 | no | _mixins.scss |
| `pager.borderWidth` | `--pager-border-width` | 1 | "Border width", 0–4 | yes | ClassicyPager.scss |
| `pager.arrowWidth` | `--pager-arrow-width` | 42 | "Arrow width", 16–96 | yes | ClassicyPager.scss |
| `pager.cellHeight` | `--pager-cell-height` | 36 | "Row height", 16–96 | yes | ClassicyPager.scss |
| `pager.glyphHalfHeight` | `--pager-glyph-half-height` | 8 | "Glyph half height", 2–32 | yes | ClassicyPager.scss |
| `pager.glyphDepth` | `--pager-glyph-depth` | 11 | "Glyph depth", 2–32 | yes | ClassicyPager.scss |
| `pager.punchHalfHeight` | `--pager-punch-half-height` | 5 | "Punch half height", 1–32 | yes | ClassicyPager.scss |
| `pager.punchDepth` | `--pager-punch-depth` | 7 | "Punch depth", 1–32 | yes | ClassicyPager.scss |
| `pager.pageMinWidth` | `--pager-page-min-width` | 32 | "Page minimum width", 8–128 | yes | ClassicyPager.scss |
| `pager.pageTopBorder` | `--pager-page-top-border` | 2 | "Page top border", 0–8 | yes | ClassicyPager.scss |
| `pager.fontSize` | `--pager-font-size` | 12 | "Font size", 8–32 | yes | ClassicyPager.scss |
| `balloonHelp.cornerRadius` | `--balloon-help-corner-radius` | 8 | "Corner radius", 0–32 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.minWidth` | `--balloon-help-min-width` | 80 | "Minimum width", 32–320 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.maxWidth` | `--balloon-help-max-width` | 220 | "Maximum width", 80–512 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.titleGap` | `--balloon-help-title-gap` | 3 | "Title gap", 0–16 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.tailOffset` | `--balloon-help-tail-offset` | 12 | "Tail offset", 12–14 | yes | ClassicyBalloonHelp.scss |
| `balloonHelp.tailInset` | `--balloon-help-tail-inset` | 8 | "Tail inset", 0–64 | yes | ClassicyBalloonHelp.scss |
| `popUpSlider.width` | `--pop-up-slider-width` | 17 | "Width", 8–64 | yes | ClassicyPopUpSlider.scss |
| `popUpSlider.height` | `--pop-up-slider-height` | 73 | "Height", 32–256 | yes | ClassicyPopUpSlider.scss |
| `popUpSlider.trackLeft` | `--pop-up-slider-track-left` | 4 | "Track left", 4–4 | yes | ClassicyPopUpSlider.scss |
| `popUpSlider.trackTop` | `--pop-up-slider-track-top` | 3 | "Track top", 0–32 | yes | ClassicyPopUpSlider.scss, ClassicyPopUpSlider.tsx |
| `popUpSlider.thumbLeft` | `--pop-up-slider-thumb-left` | 1 | "Thumb left", 1–1 | yes | ClassicyPopUpSlider.scss |
| `scrollbar.thumbGripWidth` | `--scrollbar-thumb-grip-width` | 7 | "Thumb grip width (across the bar)", 3–32 | no | _scrollbars.scss |
| `scrollbar.thumbGripHeight` | `--scrollbar-thumb-grip-height` | 8 | "Thumb grip height (along the bar)", 3–32 | no | _scrollbars.scss |
| `hyperCard.fontSize` | `--hyper-card-font-size` | 11 | — | yes | HyperCard.scss |
| `hyperCard.handleSize` | `--hyper-card-handle-size` | 6 | — | yes | HyperCard.scss |
| `hyperCard.paletteMaxWidth` | `--hyper-card-palette-max-width` | 220 | — | yes | HyperCard.scss |
| `hyperCard.indent` | `--hyper-card-indent` | 12 | — | yes | HyperCard.scss |
| `finder.padding` | `--finder-padding` | 8 | — | yes | FinderAboutThisComputer.scss, FinderPreferences.scss |
| `finder.aboutBannerWidth` | `--finder-about-banner-width` | 260 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutBannerHeight` | `--finder-about-banner-height` | 120 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutBannerShadowOffset` | `--finder-about-banner-shadow-offset` | 4 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutBannerShadowBlur` | `--finder-about-banner-shadow-blur` | 6 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutRowGap` | `--finder-about-row-gap` | 12 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutIconSize` | `--finder-about-icon-size` | 56 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutLabelWidth` | `--finder-about-label-width` | 80 | — | yes | FinderAboutThisComputer.scss |
| `finder.aboutValueWidth` | `--finder-about-value-width` | 60 | — | yes | FinderAboutThisComputer.scss |
| `appleGuide.headerHeight` | `--apple-guide-header-height` | 42 | — | yes | AppleGuide.scss |
| `appleGuide.headerPaddingX` | `--apple-guide-header-padding-x` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.headerFontSize` | `--apple-guide-header-font-size` | 13 | — | yes | AppleGuide.scss |
| `appleGuide.bodyFontSize` | `--apple-guide-body-font-size` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingY` | `--apple-guide-body-padding-y` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingX` | `--apple-guide-body-padding-x` | 20 | — | yes | AppleGuide.scss |
| `appleGuide.paragraphGap` | `--apple-guide-paragraph-gap` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.listIndent` | `--apple-guide-list-indent` | 18 | — | yes | AppleGuide.scss |
| `appleGuide.listItemGap` | `--apple-guide-list-item-gap` | 2 | — | yes | AppleGuide.scss |
| `appleGuide.footerHeight` | `--apple-guide-footer-height` | 48 | — | yes | AppleGuide.scss |
| `appleGuide.footerPaddingX` | `--apple-guide-footer-padding-x` | 10 | — | yes | AppleGuide.scss |
| `picker.wheelMax` | `--picker-wheel-max` | 240 | — | yes | ClassicyColorPicker.scss |
| `picker.labelOverhang` | `--picker-label-overhang` | 14 | — | yes | ClassicyColorPicker.scss |
| `picker.modeListWidth` | `--picker-mode-list-width` | 90 | — | yes | ClassicyColorPicker.scss |
| `picker.itemPaddingY` | `--picker-item-padding-y` | 3 | — | yes | ClassicyColorPicker.scss |
| `picker.crayonHoverLift` | `--picker-crayon-hover-lift` | 8 | — | yes | ClassicyColorPicker.scss |
| `picker.crayonSelectedLift` | `--picker-crayon-selected-lift` | 5 | — | yes | ClassicyColorPicker.scss |
| `picker.boxLipHeight` | `--picker-box-lip-height` | 22 | — | yes | ClassicyColorPicker.scss |
| `picker.fieldWidth` | `--picker-field-width` | 44 | — | yes | ClassicyColorPicker.scss |
| `picker.unitWidth` | `--picker-unit-width` | 14 | — | yes | ClassicyColorPicker.scss |
| `dialog.alertMinWidth` | `--dialog-alert-min-width` | 280 | — | yes | ClassicyAlert.scss |
| `dialog.alertMaxWidth` | `--dialog-alert-max-width` | 460 | — | yes | ClassicyAlert.scss |
| `dialog.alertLabelOffset` | `--dialog-alert-label-offset` | 1 | — | yes | ClassicyAlert.scss |
| `dialog.inputMinWidth` | `--dialog-input-min-width` | 300 | — | yes | ClassicyInputDialog.scss |
| `dialog.inputMaxWidth` | `--dialog-input-max-width` | 460 | — | yes | ClassicyInputDialog.scss |
| `dialog.keyboardEquivalentMinWidth` | `--dialog-keyboard-equivalent-min-width` | 300 | — | yes | ClassicyKeyboardEquivalent.scss |
| `dialog.keyboardEquivalentMaxWidth` | `--dialog-keyboard-equivalent-max-width` | 420 | — | yes | ClassicyKeyboardEquivalent.scss |
| `dialog.fileDialogMinHeight` | `--dialog-file-dialog-min-height` | 220 | — | yes | ClassicyFileOpenDialog.scss |
| `formControl.fileInputHiddenSize` | `--form-control-file-input-hidden-size` | 1 | — | yes | ClassicyFileInput.scss |
| `controlPanel.listMaxHeight` | `--control-panel-list-max-height` | 180 | — | yes | DriveSetupList.scss |
| `controlPanel.colorsScrollMaxHeight` | `--control-panel-colors-scroll-max-height` | 210 | — | yes | ClassicyAppearanceManager.Colors.scss |
| `progressBar.stripeWidth` | `--progress-bar-stripe-width` | 10 | — | yes | ClassicyProgressBar.scss |
| `utilityTitleBar.textureWidth` | `--utility-title-bar-texture-width` | 4 | — | no | _Window.scss |
| `utilityTitleBar.textureHeight` | `--utility-title-bar-texture-height` | 3 | — | no | _Window.scss |
| `boot.halftoneTile` | `--boot-halftone-tile` | 4 | — | yes | ClassicyBootSequence.scss |
| `helpButton.glyphSize` | `--help-button-glyph-size` | 14 | — | yes | ClassicyHelpButton.scss |
| `quickTime.captionShadowBlur` | `--quick-time-caption-shadow-blur` | 3 | — | no | _QuickTimeMovieEmbed.scss |
| `menu.popUpMaxHeight` | `--menu-pop-up-max-height` | 300 | — | yes | ClassicyComboBox.tsx, ClassicyPopUpMenu.scss, ClassicyPopUpMenu.tsx |
| `table.resizerWidth` | `--table-resizer-width` | 15 | — | yes | ClassicyTable.scss |
| `stripMenu.overlap` | `--strip-menu-overlap` | 3 | — | yes | ClassicyControlStrip.tsx |
| `dither.tileSize` | `--dither-tile-size` | 0 | — | yes | _dither.scss |
| `slider.pixel` | `--slider-pixel` | 1 | — | no | _Slider.scss |
| `slider.channel` | `--slider-channel` | 7 | — | no | _Slider.scss |
| `slider.thumbAlong` | `--slider-thumb-along` | 15 | — | no | _Slider.scss |
| `slider.thumbAcross` | `--slider-thumb-across` | 17 | — | no | _Slider.scss |
| `slider.thumbRise` | `--slider-thumb-rise` | 3 | — | no | _Slider.scss |
| `slider.tickWidth` | `--slider-tick-width` | 3 | — | no | _Slider.scss |
| `slider.tickHeight` | `--slider-tick-height` | 8 | — | no | _Slider.scss |
| `fileBrowserList.mediumIconSize` | `--file-browser-list-medium-icon-size` | 16 | — | no | ClassicyFileBrowser.tsx (optional; HIGOS8 Fig. 2-24) |
| `fileBrowserList.rowPadding` | `--file-browser-list-row-padding` | 1 | — | no | ClassicyFileBrowserViewTable.scss (optional; HIGOS8 Fig. 2-24) |

`formControl.fileInputHiddenSize` is the `formControl` family's first knob.
The family holds the sizes of form-control parts outside dialogs, which no
dialog or core family fits (the core `control` family is a persisted
contract). It sizes `ClassicyFileInput`'s visually hidden native input, off
the border metric (H-R29b), so the input never collapses to 0×0, which some
screen readers skip, when Border is 0.

The `slider` family is Platinum's slider drawn from the HIGOS8 figures
(Platinum's `_Slider.scss`; Figures 2-18 and 2-19 at rest, the 1996 draft's
Figure 13 for the vertical; pressed is the at-rest art a step down the
ramp, Fig. 2-17 less its doubled row): the art's grid pixel
(`pixel`), the channel's thickness (`channel`, 7), the indicator's box
(`thumbAlong` x `thumbAcross`, 15 x 17: the 16-row indicator and a spare
row, which the base sheet's turn carries past the point; Platinum sets them
as `--slider-thumb-width`/`-height` on the track group, so the base sheet
sizes and places the native thumb by them, and writes the turned
indicators' art into the box pre-turned), how far its flat side lies past
the channel (`thumbRise`), and the tick marks' size (`tickWidth` x
`tickHeight`). The input's thickness (`thumbAcross - pixel + thumbRise`,
19, odd like the channel so the centered channel sits on a whole pixel),
the thumb's margins on a vertical channel (`channel + thumbRise -
(thumbAcross + thumbAlong) / 2` pointing left, `(thumbAcross - thumbAlong)
/ 2 - thumbRise` pointing right) and Firefox's translations of its centered
thumb (`(thumbAcross - channel) / 2 - thumbRise`, and its negation) are
derived from them. All look-only: only Platinum reads them.

`dither.tileSize` is the switch of the dither vocabulary
(`@classicy/classicy/scss/dither`, §8 "Dither vocabulary"): the edge of the
checker tile its mixins mask with, in px. It is 0 in the core floor and in
Platinum, which draws no dithers, so the mixins draw plain ink; a 1-bit
theme sets it to its tile's size (2 for a 2 × 2 checker). It is structural
because the core's vocabulary reads it, so every package emits it.

`--progress-bar-stripe-period` is not a knob: it is the derivation
`progressBar.stripeWidth × 2` (H-R27b), so the band and its period never
disagree. Two names went away during Part H: `crashScreen.artWidth` (the Sad
Mac renders outside the desktop, so no theme variable reaches it; the art
keeps its intrinsic size, H-R27a), and the `controlStripPopup` family, renamed
`stripMenu` (`--strip-menu-overlap`) so it cannot collide with a future
`controlStrip.popup*` key (H-R27c).

**Deliberate token couplings.** A few sites read a padding or size token
for a part that is not quite that token's role, because the values matched
and a knob would only have duplicated them: the gaps in Finder Preferences
(`FinderPreferences.scss`, `gap: var(--finder-padding)` twice) and in About
This Computer's usage items (`FinderAboutThisComputer.scss`,
`gap: var(--window-padding-size)`) read padding tokens; the Color Picker's
crayon preview strip is `height: var(--control-height)`; and the crayon
box's lip sits `margin-top: var(--window-padding-size)` below the crayons. A
theme that edits one of those tokens moves these parts with it.

**Filling in missing measurements (H-R2, H-R17).** A theme may lack a
family or a key: one saved before the family existed, an imported file, a
host's partial package. `ClassicyThemeMetrics.ts` fills it key by key:

- `classicyThemeMeasurementDefaults(packageId)` returns what a theme of that
  package is completed with: the core five
  (`CLASSICY_DEFAULT_THEME_METRICS`) and the structural knobs (the core
  floor, `CLASSICY_CORE_MEASUREMENT_DEFAULTS`), then the registered
  package's own `defaults.measurements`, merged key by key with the
  package's values winning. A package that declares part of a family keeps
  the floor's structural keys it leaves out, but never a look-only knob: a
  package that draws with Platinum's stylesheet declares those itself
  (Storybook's Test Pack declares `controlStrip { cellHeight, tabWidth,
  bevelWidth }`; `storybook/.storybook/StorybookPackageKnobs.test.ts` checks
  every Storybook package). An unknown or missing id gets the registered
  default package's (never another registered package's), else the floor
  alone. The result is frozen and cached per package registration.
- `withDefaultThemeMetrics(theme, defaults = CLASSICY_DEFAULT_THEME_METRICS)`
  fills every family and key `defaults` names. It is copy-on-write (the
  same theme back when nothing is missing), keeps families and keys
  `defaults` does not name, and never mutates its input. Its return type is
  `ClassicyThemeWithMetrics<T>`, the input type with complete
  `measurements`; `defaults` is a `ClassicyThemeMeasurementDefaults`
  (family → key → number). `withDefaultThemeMetricsList(themes,
  defaultsFor?)` does the same over a list.
- **Who fills what (H-R17).** The state migration (`migrateClassicyState`)
  runs before a host can register its package, so it fills only the core
  five. Knob families are filled at read time: `getThemeVars` completes the
  theme from `classicyThemeMeasurementDefaults(theme.package)` before it
  walks it, so a theme that reaches it unmigrated (a preview, a story, a
  test) never emits `undefined` or `NaNpx`. The Options tab shows a knob's
  default when the theme lacks the key. Theme export, Platinum's
  registration of its presets, `ClassicyDesktopLoadThemes` and package
  activation fill from the theme's own package as well.
- **Persistence.** `sanitizeStateForPersistence` stores each theme without
  the package-family values equal to its package's defaults
  (`withoutDefaultThemeMeasurements(theme, defaults)`), and drops a family
  that this empties. So persisted state keeps only what a user changed, and
  a later change to a package's knob defaults reaches existing users. A
  theme whose package is not registered when state is saved (Platinum's
  included, before Platinum registers) is stored whole, so an edit that
  happens to equal another package's value is never lost.

**Derived metrics** are computed by `getThemeVars` from those inputs, so a
theme that changes an input gets them for free (never stored in JSON):

| Variable | Formula | Platinum |
|---|---|---|
| `--control-frame-width` | `borderSize × 2` | 2 |
| `--control-bevel-sm` / `-md` / `-lg` | `borderSize × 2 / 3 / 4` | 2 / 3 / 4 |
| `--button-default-ring` | `borderSize × 3` | 3 |
| `--control-row-height` | `controlSize × 1.5` (one-line control row: placard, list-box row) | 18 |
| `--edit-field-height` | `control.height + borderSize × 2` | 22 |
| `--progress-height` | `controlSize` | 12 |
| `--help-button-width` / `-height` | `control.height` / `control.height + borderSize` | 20 / 21 |
| `--layout-focus-gap` | `paddingSize` (preferred gap when focus rings show) | 6 |
| `--window-scrollbar-arrow-size` | `scrollbarSize / 4` | 4.25 |

**Named derivations** are the Platinum proportions the stylesheets and the
window geometry share, named once (`CLASSICY_THEME_DERIVATIONS`,
`ClassicyThemeDerivations.ts`: each entry has `cssVar`, `formula`, `doc` and
`compute`). `getThemeVars` emits them last, after every other variable, so a
theme that changes an input moves them all. Values are rounded to three
decimals, except the font sizes, which are emitted **unrounded**
(`unrounded: true`): `--window-header-font-size`,
`--ui-font-size-small`/`-caption`/`-compact`/`-mini`/`-large`/`-xlarge`, the
checkbox X mark's size and line height, the balloon and QuickTime time text,
and About This Computer's four sizes. They replaced
`calc(var(--ui-font-size) / 1.5)` and the like, which the browser computed at
full precision, and a rounded `9.333px` moves the computed `font-size`
(`9.33333px`). So a 14 px UI font gives `--ui-font-size-small: 11.200000000000001px`
(JS `14 * 0.8`). In the formulas, `controlSize`, `paddingSize` and
`borderSize` are `measurements.window.*`, `uiSize` is
`typography.uiSize`, and `iconSize`/`iconFontSize` are `desktop.*`:

| Variable | Formula | Platinum (px) | Read by |
|---|---|---|---|
| `--window-collapsed-height` | `controlSize × 1.25` | 15 | ClassicyWindow.scss |
| `--window-utility-collapsed-height` | `controlSize × 0.5` | 6 | ClassicyWindow.scss |
| `--window-frame-inset` | `paddingSize / 1.25` | 4.8 | ClassicyWindow.scss |
| `--window-zoom-margin` | `paddingSize + borderSize × 2` | 8 | ClassicyWindow.tsx |
| `--window-resize-inset` | `max(0, paddingSize - borderSize)` | 5 | ClassicyWindow.tsx |
| `--window-header-font-size` | `uiSize × 0.865` | 12.11 (unrounded) | ClassicyWindow.scss |
| `--window-title-stripe-height` | `controlSize × 1.25` | 15 | ClassicyWindowTitleBar.scss |
| `--menu-bar-height` | `menuBar.bandHeight` (when 0 or more), else `controlSize × 2.5` | 30 | ClassicyWindow.tsx |
| `--menu-min-width` | `controlSize × 15` | 180 | ClassicyMenu.scss |
| `--menu-item-icon-size` | `controlSize × 1.25` | 15 | ClassicyMenu.scss |
| `--menu-item-icon-gap` | `controlSize × 0.5` | 6 | ClassicyMenu.scss |
| `--popup-height` | `controlSize × 2.125` | 25.5 | ClassicyPopUpMenu.scss |
| `--popup-mini-size` | `controlSize × 1.3125` | 15.75 | ClassicyPopUpMenu.scss |
| `--popup-arrow-width` | `controlSize × 1.75` | 21 | ClassicyPopUpMenu.scss |
| `--control-glyph-size` | `controlSize × 1.25` | 15 | ClassicyAssistant.scss, ClassicyFileBrowserViewTable.scss, ClassicyLittleArrows.scss, ClassicyProgressBar.scss, QuickTimeMovieEmbed.scss |
| `--control-square-size` | `controlSize × 2` | 24 | ClassicyButton.scss, ClassicyButtonToolbar.scss, ClassicySpinner.scss, ClassicyTabs.scss, ClassicyWindowTitleBar.scss |
| `--button-square-width` | `controlSize × 4` | 48 | ClassicyBevelButton.scss, ClassicyButton.scss |
| `--control-padding` | `paddingSize × 0.5` | 3 | ClassicyAssistant.scss, ClassicyBevelButton.scss, ClassicyButton.scss, ClassicyButtonToolbar.scss, ClassicyDatePicker.scss, ClassicyFileInput.scss, ClassicyFileOpenDialog.scss, ClassicyKbd.scss, ClassicyListBox.scss, ClassicyMenu.scss, ClassicyMeter.scss, ClassicyOutput.scss, ClassicyPlacard.scss, ClassicyPopUpMenu.scss, ClassicySeparator.scss, ClassicySpinner.scss, ClassicyTabs.scss, ClassicyTree.scss, ClassicyWindow.scss, ClassicyWindowTitleBar.scss, QuickTimeMovieEmbed.scss, _Button.scss |
| `--control-padding-tight` | `paddingSize / 4` | 1.5 | ClassicyButtonToolbar.scss, ClassicyWindow.scss, _Window.scss |
| `--control-padding-narrow` | `paddingSize / 3` | 2 | ClassicyButtonToolbar.scss, ClassicyPlacard.scss, ClassicyPopUpMenu.scss, ClassicyTabs.scss |
| `--control-padding-loose` | `paddingSize / 1.5` | 4 | ClassicyButtonToolbar.scss, ClassicyListBox.scss, ClassicyPlacard.scss, ClassicyPopUpMenu.scss, ClassicyTabs.scss |
| `--control-padding-wide` | `paddingSize × 1.5` | 9 | ClassicyPopUpMenu.scss, ClassicyStartupScreen.scss, ClassicyTabs.scss |
| `--ui-font-size-small` | `uiText.smallFontSize`, else `uiSize × 0.8` | 11.200000000000001 (unrounded) | ClassicyColorPicker.scss, ClassicyControlGroup.scss, ClassicyControlLabel.scss, ClassicyPopUpMenu.scss, ClassicySlider.scss, ClassicyTable.scss, ClassicyTextEditor.scss |
| `--ui-font-size-caption` | `uiSize × 0.75` | 10.5 (unrounded) | _Checkbox.scss, ClassicyControlGroup.scss, ClassicyKbd.scss, ClassicyMenu.scss, ClassicyMeter.scss |
| `--ui-font-size-compact` | `uiSize × 10 / 12` | 11.666666666666666 (unrounded) | ClassicyButtonToolbar.scss, ClassicyPlacard.scss, ClassicyTabs.scss |
| `--ui-font-size-mini` | `uiSize / 1.5` | 9.333333333333334 (unrounded) | ClassicyBevelButton.scss, ClassicyButton.scss, ClassicyButtonToolbar.scss, ClassicyPlacard.scss |
| `--ui-font-size-large` | `uiSize × 1.5` | 21 (unrounded) | ClassicyTabs.scss |
| `--tab-height` | `controlSize × 4 / 2.5` | 19.2 | ClassicyTabs.scss |
| `--tab-min-width` | `controlSize × 4` | 48 | ClassicyTabs.scss |
| `--tab-min-width-large` | `controlSize × 9` | 108 | ClassicyTabs.scss |
| `--slider-thumb-width` | `controlSize × 2` | 24 | ClassicySlider.scss |
| `--slider-thumb-height` | `controlSize × 1.75` | 21 | ClassicySlider.scss |
| `--desktop-icon-padding` | `iconSize / 4` | 12 | ClassicyDesktopIconContext.tsx, ClassicyFileBrowserUtils.ts |
| `--desktop-icon-cell` | `iconSize × 2` | 96 | ClassicyDesktopIcon.scss, ClassicyDesktopIconContext.tsx, ClassicyFileBrowserUtils.ts |
| `--desktop-icon-label-pad` | `iconFontSize / 4` | 3 | ClassicyDesktopIcon.scss, ClassicyIcon.scss |
| `--focus-ring-width` | `borderSize` | 1 | ClassicyColorPicker.scss, ClassicyControlStrip.scss, ClassicyLink.scss, ClassicyPopUpSlider.scss |
| `--focus-ring-inset` | `borderSize × 3` | 3 | ClassicyColorPicker.scss, ClassicyControlStrip.scss |
| `--layout-item-gap-half` | `itemGap / 2` | 2 | HyperCard.scss |
| `--control-corner-radius` | `borderSize × 2` | 2 | ClassicyKbd.scss |
| `--window-shadow-offset` | `borderSize × 2` | 2 | ClassicyWindowFrame.scss |
| `--window-frame-inset-whole` | `floor(paddingSize / 1.25)` | 4 | ClassicyWindowFrame.scss |
| `--progress-bar-stripe-period` | `progressBar.stripeWidth × 2` (a package knob) | 20 | ClassicyProgressBar.scss |
| `--window-max-height-reserve` | `controlSize × 4 + paddingSize` | 54 | ClassicyWindow.scss |
| `--window-contents-chrome-height` | `controlSize + paddingSize × 1.5` | 21 | ClassicyWindow.scss, ClassicyWindowMenuBar.scss |
| `--window-contents-header-chrome-height` | `controlSize × 3 + paddingSize` | 42 | ClassicyWindow.scss, ClassicyWindowMenuBar.scss |
| `--window-modal-contents-chrome-height` | `controlSize × 2 + paddingSize` | 30 | ClassicyWindow.scss |
| `--window-utility-contents-chrome-height` | `controlSize × 0.25 + paddingSize × 1.5` | 12 | ClassicyWindow.scss |
| `--window-placard-end-reserve` | `controlSize × 3.5` | 42 | ClassicyWindow.scss |
| `--window-modal-title-reserve` | `controlSize × 5` | 60 | ClassicyWindow.scss |
| `--window-menu-bar-height` | `controlSize × 1.75` | 21 | ClassicyWindowMenuBar.scss |
| `--ui-font-size-xlarge` | `uiSize × 2` | 28 (unrounded) | ClassicyControlLabel.scss, ClassicyTextEditor.scss, ClassicyPopUpMenu.scss |
| `--control-label-spacing` | `controlSize / 2` | 6 | ClassicyControlLabel.scss, ClassicyRadioInput.scss |
| `--radio-mark-width` | `controlSize / 3` | 4 | ClassicyRadioInput.scss |
| `--radio-mixed-mark-top` | `controlSize / 2.5` | 4.8 | ClassicyRadioInput.scss |
| `--radio-mixed-mark-height` | `controlSize / 4` | 3 | ClassicyRadioInput.scss |
| `--radio-mixed-mark-border` | `controlSize / 8` | 1.5 | ClassicyRadioInput.scss |
| `--checkbox-x-mark-font-size` | `uiSize × 1.25` | 17.5 (unrounded) | _Checkbox.scss |
| `--checkbox-x-mark-line-height` | `uiSize × 0.65` | 9.1 (unrounded) | _Checkbox.scss |
| `--balloon-help-font-size` | `uiSize × 0.85` | 11.9 (unrounded) | ClassicyBalloonHelp.scss |
| `--quick-time-time-font-size` | `uiSize × 0.85` | 11.9 (unrounded) | QuickTimeMovieEmbed.scss |
| `--quick-time-control-icon-size` | `controlSize × 0.875` | 10.5 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-track-inset` | `paddingSize × 0.75` | 4.5 | QuickTimeMovieEmbed.scss |
| `--finder-about-font-size` | `uiSize × 0.8571` | 11.9994 (unrounded) | FinderAboutThisComputer.scss |
| `--finder-about-title-font-size` | `uiSize × 1.8571` | 25.9994 (unrounded) | FinderAboutThisComputer.scss |
| `--finder-about-heading-font-size` | `uiSize × 1.0714` | 14.9996 (unrounded) | FinderAboutThisComputer.scss |
| `--finder-about-copyright-font-size` | `uiSize × 0.7857` | 10.9998 (unrounded) | FinderAboutThisComputer.scss |
| `--menu-item-padding-inline` | `paddingSize × 1.25` | 7.5 | ClassicyMenu.scss |
| `--slider-thumb-corner-radius` | `borderSize × 1.5` | 1.5 | none since 3.5 (Platinum's knob is pixel art); kept for hosts |
| `--tab-scroll-arrow-size` | `controlSize / 3` | 4 | ClassicyTabs.scss |
| `--tab-scroll-arrow-size-large` | `controlSize / 2.25` | 5.333 | ClassicyTabs.scss |
| `--tab-min-width-medium` | `controlSize × 7` | 84 | ClassicyTabs.scss |
| `--tab-height-large` | `controlSize × 3` | 36 | ClassicyTabs.scss |
| `--tab-large-padding-top` | `paddingSize × 0.75` | 4.5 | ClassicyTabs.scss |
| `--assistant-header-gap` | `controlSize × 0.5` | 6 | ClassicyAssistant.scss |
| `--assistant-accessory-icon-medium` | `controlSize × 1.75` | 21 | ClassicyAssistant.scss |
| `--assistant-accessory-icon-large` | `controlSize × 2.5` | 30 | ClassicyAssistant.scss |
| `--button-toolbar-square-button-width` | `controlSize × 3` | 36 | ClassicyButtonToolbar.scss |
| `--desktop-icon-label-gap` | `iconFontSize / 2` | 6 | ClassicyDesktopIcon.scss |
| `--disclosure-triangle-offset` | `controlSize / 2` | 6 | ClassicyTriangle.scss |
| `--file-browser-list-icon-spacing` | `iconSize / 16` | 3 | ClassicyFileBrowserViewTable.scss |
| `--menu-sub-menu-offset-block` | `paddingSize × 4` | 24 | ClassicyMenu.scss |
| `--menu-sub-menu-offset-inline` | `paddingSize × 2` | 12 | ClassicyMenu.scss |
| `--picker-swatch-size` | `controlSize × 2.5` | 30 | ClassicyColorPicker.scss |
| `--picker-layout-gap` | `paddingSize × 2` | 12 | ClassicyColorPicker.scss |
| `--quick-time-undocked-video-inset` | `borderSize × 4` | 4 | QuickTimeMovieEmbed.scss |
| `--quick-time-controls-end-reserve` | `controlSize × 2` | 24 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-bar-length` | `controlSize × 5` | 60 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-bar-offset` | `controlSize × 1.75` | 21 | QuickTimeMovieEmbed.scss |
| `--quick-time-thumb-rise` | `controlSize × 0.5` | 6 | QuickTimeMovieEmbed.scss |
| `--quick-time-thumb-shift-inline` | `controlSize × 0.25` | 3 | QuickTimeMovieEmbed.scss |
| `--quick-time-volume-track-top` | `controlSize × 0.25` | 3 | QuickTimeMovieEmbed.scss |
| `--quick-time-progress-track-top` | `controlSize × 0.25` | 3 | QuickTimeMovieEmbed.scss |
| `--quick-time-progress-track-height` | `controlSize × 0.75` | 9 | QuickTimeMovieEmbed.scss |
| `--radio-offset-top` | `controlSize / 2` | 6 | ClassicyRadioInput.scss |
| `--tab-gap` | `paddingSize × 2` | 12 | ClassicyTabs.scss |
| `--tab-padding-inline` | `paddingSize × 3` | 18 | ClassicyTabs.scss |
| `--tab-scroll-button-min-width` | `controlSize × 3` | 36 | ClassicyTabs.scss |
| `--tab-small-row-indent` | `controlSize / 2` | 6 | ClassicyTabs.scss |
| `--tab-small-padding-inline` | `paddingSize × 2` | 12 | ClassicyTabs.scss |
| `--tab-small-icon-size` | `controlSize × 0.75` | 9 | ClassicyTabs.scss |
| `--tab-large-padding-inline` | `paddingSize × 4` | 24 | ClassicyTabs.scss |
| `--text-editor-height-inset` | `borderSize × 4` | 4 | ClassicyTextEditor.scss |
| `--text-editor-auto-min-height` | `controlSize × 3` | 36 | ClassicyTextEditor.scss |
| `--time-picker-period-min-width` | `uiSize × 4` | 56 | ClassicyTimePicker.scss |
| `--window-title-cap-offset` | `paddingSize / 2` | 3 | ClassicyWindowTitleBar.scss |
| `--window-utility-control-box-size` | `max(0, utilityTitleBarHeight - borderSize × 4)` | 6 | ClassicyWindow.scss |
| `--appearance-manager-swatch-label-gap` | `layout.itemGap / 2` | 2 | ClassicyAppearanceManager.Colors.scss |
| `--drive-setup-list-min-height` | `controlSize × 8` | 96 | DriveSetupList.scss |
| `--startup-screen-panel-gap` | `paddingSize × 3` | 18 | ClassicyStartupScreen.scss |
| `--startup-screen-panel-padding-block` | `paddingSize × 6` | 36 | ClassicyStartupScreen.scss |
| `--startup-screen-panel-padding-inline` | `paddingSize × 8` | 48 | ClassicyStartupScreen.scss |
| `--startup-screen-extensions-inset` | `paddingSize × 2` | 12 | ClassicyStartupScreen.scss |
| `--control-group-legend-overhang` | `uiSize × 0.75 × 1.4 / 2` | 7.35 | ClassicyControlGroup.scss |
| `--keyboard-equivalent-display-inset` | `layout.groupGap × 2` | 32 | ClassicyKeyboardEquivalent.scss |
| `--slider-vertical-min-height` | `controlSize × 8` | 96 | ClassicySlider.scss |
| `--slider-tick-length` | `paddingSize × 0.75` | 4.5 | ClassicySlider.scss |
| `--slider-tick-labels-height` | `uiSize × 1.2` | 16.8 | ClassicySlider.scss |
| `--table-sort-arrow-height` | `uiSize × 0.5` | 7 | ClassicyTable.scss |
| `--window-frame-body-padding` | `paddingSize × 2` | 12 | ClassicyWindowFrame.scss |

The table's types and one helper are public:

- `ClassicyThemeDerivation`: one entry, `{ cssVar, formula, doc, compute,
  unrounded? }`. `compute(inputs)` returns CSS pixels; `unrounded: true` marks
  the font sizes.
- `ClassicyThemeDerivationInputs`: what `compute` may read,
  `{ measurements, typography: { uiSize }, desktop: { iconSize, iconFontSize } }`
  (a `ClassicyTheme` satisfies it).
- `classicyThemeDerivations(inputs)`: every entry as `cssVar` → pixel string,
  rounded or unrounded as above. `getThemeVars` spreads it last.

Equal formulas are separate names on purpose: each name is one role (H-R6),
and a package may want two roles apart. These 21 groups share a formula
(`c` = `controlSize`, `p` = `paddingSize`, `b` = `borderSize`, `u` =
`uiSize`, `g` = `layout.itemGap`):

| Formula | Names |
|---|---|
| `c × 1.25` | `--window-collapsed-height`, `--window-title-stripe-height`, `--menu-item-icon-size`, `--control-glyph-size` |
| `c × 0.5` (or `c / 2`) | `--window-utility-collapsed-height`, `--menu-item-icon-gap`, `--control-label-spacing`, `--assistant-header-gap`, `--disclosure-triangle-offset`, `--quick-time-thumb-rise`, `--radio-offset-top`, `--tab-small-row-indent` |
| `c × 2.5` | `--menu-bar-height`, `--assistant-accessory-icon-large`, `--picker-swatch-size` |
| `c × 1.75` | `--popup-arrow-width`, `--slider-thumb-height`, `--window-menu-bar-height`, `--assistant-accessory-icon-medium`, `--quick-time-volume-bar-offset` |
| `c × 2` | `--control-square-size`, `--slider-thumb-width`, `--quick-time-controls-end-reserve` |
| `c × 3` | `--tab-height-large`, `--button-toolbar-square-button-width`, `--tab-scroll-button-min-width`, `--text-editor-auto-min-height` |
| `c × 4` | `--button-square-width`, `--tab-min-width` |
| `c × 5` | `--window-modal-title-reserve`, `--quick-time-volume-bar-length` |
| `c × 8` | `--drive-setup-list-min-height`, `--slider-vertical-min-height` |
| `c / 3` | `--radio-mark-width`, `--tab-scroll-arrow-size` |
| `c / 4` (or `c × 0.25`) | `--radio-mixed-mark-height`, `--quick-time-thumb-shift-inline`, `--quick-time-volume-track-top`, `--quick-time-progress-track-top` |
| `c × 0.75` | `--quick-time-progress-track-height`, `--tab-small-icon-size` |
| `p × 0.5` (or `p / 2`) | `--control-padding`, `--window-title-cap-offset` |
| `p × 0.75` | `--quick-time-volume-track-inset`, `--tab-large-padding-top`, `--slider-tick-length` |
| `p × 2` | `--menu-sub-menu-offset-inline`, `--picker-layout-gap`, `--tab-gap`, `--tab-small-padding-inline`, `--startup-screen-extensions-inset`, `--window-frame-body-padding` |
| `p × 3` | `--tab-padding-inline`, `--startup-screen-panel-gap` |
| `p × 4` | `--menu-sub-menu-offset-block`, `--tab-large-padding-inline` |
| `b × 2` | `--control-corner-radius`, `--window-shadow-offset` |
| `b × 4` | `--quick-time-undocked-video-inset`, `--text-editor-height-inset` |
| `u × 0.85` | `--balloon-help-font-size`, `--quick-time-time-font-size` |
| `g / 2` | `--layout-item-gap-half`, `--appearance-manager-swatch-label-gap` |

The earlier derived variables, outside this table, have equal pairs of their
own: `--control-frame-width` and `--control-bevel-sm` (`b × 2`, the
formula of the named `--control-corner-radius` and `--window-shadow-offset`,
which H-R5 names apart: a key cap's corner and a frame's drop shadow); and
`--control-bevel-md`, `--button-default-ring` and the named
`--focus-ring-inset` (`b × 3`).

Three pairs were checked against H-R6 and kept apart, the first two under
H-R28d and the third as a 6.2a acceptance:

- `--assistant-header-gap` and `--menu-item-icon-gap` (`c × 0.5`): both
  are an icon-to-title gap, but in different components. The menu gap is
  part of the menu item's own metrics (with `--menu-item-icon-size` and
  `--menu-min-width`), and the Assistant's is its window header's; a
  package that respaces menus should not move the Assistant header. This is
  G's own precedent: `--menu-item-icon-size` and `--control-glyph-size` share
  `c × 1.25` and stay apart.
- `--button-toolbar-square-button-width` (`c × 3`) and the square-button
  scale: the toolbar's three square sizes step `--button-square-width`
  (`c × 4`, large), this name (`c × 3`, medium) and `--control-square-size`
  (`c × 2`, small). No existing name has the medium step's formula, so there
  is nothing to merge; only the toolbar has a medium square size (push and
  bevel buttons have none), so the name stays toolbar-scoped.
- `--appearance-manager-swatch-label-gap` and `--layout-item-gap-half`
  (`g / 2`): H-R19's role is a compact list row's vertical padding; the
  Colors tab's is the gap between a swatch and the label centered over it
  (H 6.2a acceptance).

H 6.2b's other equal formulas are separate roles in separate components:
the Drive Setup list's minimum height and a vertical slider's minimum length
(`c × 8`); the startup panel's gap and a tab's inline padding (`p × 3`); the
startup extension parade's inset and the window frame body's padding among
the `p × 2` names; and a slider's tick length among the `p × 0.75` names.

The contract's `--menu-item-height` is not emitted, because no stylesheet
reads a menu row height.

**Reserved names.** `getThemeVars` spreads the measurement inputs first and
sets everything else after them, so a package measurement whose variable it
sets itself could never take effect. Those variables are reserved
(`isReservedClassicyThemeVar(name)`, `ClassicyThemeMetrics.ts`):

- the palette, font and desktop variables (`CLASSICY_THEME_NON_MEASUREMENT_VARS`, 44 names);
- the derived metrics above (`CLASSICY_THEME_DERIVED_VARS`, 15 names);
- the named derivations (`CLASSICY_THEME_DERIVATIONS`, 119 names);
- every `--classicy-*` name. That prefix is Classicy's own: the desktop root
  sets `--classicy-layout-*` after the theme's variables, and
  `--classicy-art-*` and `--classicy-cursor-*` are read with fallbacks a
  stray value would void. So a package family named `classicy` (or
  `classicyLayout`, …) makes nothing;
- every `--color-*` name (H-R16). That prefix is the palette's, so a
  measurement family whose kebab name starts with `color-` (`colorPicker` →
  `--color-picker-*`) makes nothing; this is why the Color Picker's family
  is `picker`.

**For package authors: derivation names are reserved, wherever they sit.**
Several named derivations live in what looks like a knob family's
namespace: `--balloon-help-font-size`, `--menu-item-padding-inline`,
`--picker-swatch-size`, `--progress-bar-stripe-period`,
`--quick-time-time-font-size` and others (H-R28c). A knob that would make
one of those names (`balloonHelp.fontSize`, `menu.itemPaddingInline`) is
skipped by the walker with one `ClassicyAppearance` warning and refused by
the Options tab and the reducer, never silently applied. Check a new knob
against `isReservedClassicyThemeVar(classicyMeasurementVarName(family, key))`
before shipping it; a test pins that no Platinum knob collides with a
derivation.

`classicyMeasurementVars` skips a leaf whose variable
(`classicyMeasurementVarName(family, key)`) is reserved and logs one
`ClassicyAppearance` warning (`menu.minWidth` → `--menu-min-width`;
`desktop.iconSize` → `--desktop-icon-size`). `isThemeMetricFamilyTarget`
refuses the pair as well, so `ClassicyDesktopChangeMetric` rejects it and the
Options tab leaves such a knob out. Tests fail when `getThemeVars` emits a
variable in none of the three lists, and when a core input takes a reserved
name.

**Overriding sizes from a host.** The derived metrics and named derivations
are values `getThemeVars` computes from the theme and sets inline on the
desktop root, not `calc()`s in the stylesheets. Overriding an *input*
variable (`--window-control-size: 16px` in `ClassicyDesktop`'s `style`, or in
host CSS on an element inside the desktop) changes that variable and the
multipliers still left (below), but it **no longer rescales the derived sizes**:
`--menu-min-width` stays 180px. To rescale everything, change the theme
(`measurements.window.controlSize` in a theme file, or
`ClassicyDesktopChangeMetric`). To change one size, override the derived
variable itself:

| Input variable | Derived variables to override |
|---|---|
| `--window-control-size` | `--window-collapsed-height`, `--window-utility-collapsed-height`, `--window-title-stripe-height`, `--menu-bar-height`, `--menu-min-width`, `--menu-item-icon-size`, `--menu-item-icon-gap`, `--popup-height`, `--popup-mini-size`, `--popup-arrow-width`, `--control-glyph-size`, `--control-square-size`, `--button-square-width`, `--tab-height`, `--tab-min-width`, `--tab-min-width-large`, `--slider-thumb-width`, `--slider-thumb-height`, `--control-row-height`, `--progress-height`, `--window-max-height-reserve`, `--window-contents-chrome-height`, `--window-contents-header-chrome-height`, `--window-modal-contents-chrome-height`, `--window-utility-contents-chrome-height`, `--window-placard-end-reserve`, `--window-modal-title-reserve`, `--window-menu-bar-height`, `--control-label-spacing`, `--radio-mark-width`, `--radio-mixed-mark-top`, `--radio-mixed-mark-height`, `--radio-mixed-mark-border`, `--quick-time-control-icon-size`, `--tab-scroll-arrow-size`, `--tab-scroll-arrow-size-large`, `--tab-min-width-medium`, `--tab-height-large`, `--assistant-header-gap`, `--assistant-accessory-icon-medium`, `--assistant-accessory-icon-large`, `--button-toolbar-square-button-width`, `--disclosure-triangle-offset`, `--picker-swatch-size`, `--quick-time-controls-end-reserve`, `--quick-time-volume-bar-length`, `--quick-time-volume-bar-offset`, `--quick-time-thumb-rise`, `--quick-time-thumb-shift-inline`, `--quick-time-volume-track-top`, `--quick-time-progress-track-top`, `--quick-time-progress-track-height`, `--radio-offset-top`, `--tab-scroll-button-min-width`, `--tab-small-row-indent`, `--tab-small-icon-size`, `--text-editor-auto-min-height`, `--drive-setup-list-min-height`, `--slider-vertical-min-height` |
| `--window-padding-size` | `--control-padding`, `--control-padding-tight`, `--control-padding-narrow`, `--control-padding-loose`, `--control-padding-wide`, `--window-frame-inset`, `--window-frame-inset-whole`, `--window-zoom-margin`, `--window-resize-inset`, `--layout-focus-gap`, `--quick-time-volume-track-inset`, `--menu-item-padding-inline`, `--tab-large-padding-top`, `--window-title-cap-offset`, `--menu-sub-menu-offset-block`, `--menu-sub-menu-offset-inline`, `--picker-layout-gap`, `--tab-gap`, `--tab-padding-inline`, `--tab-small-padding-inline`, `--tab-large-padding-inline`, `--startup-screen-panel-gap`, `--startup-screen-panel-padding-block`, `--startup-screen-panel-padding-inline`, `--startup-screen-extensions-inset`, `--slider-tick-length`, `--window-frame-body-padding` (and the four window contents chrome heights and `--window-max-height-reserve`) |
| `--window-border-size` | `--control-frame-width`, `--control-bevel-sm`, `--control-bevel-md`, `--control-bevel-lg`, `--button-default-ring`, `--edit-field-height`, `--help-button-height`, `--focus-ring-width`, `--focus-ring-inset`, `--control-corner-radius`, `--window-shadow-offset`, `--slider-thumb-corner-radius`, `--quick-time-undocked-video-inset`, `--text-editor-height-inset` (and `--window-zoom-margin`, `--window-resize-inset`, `--window-utility-control-box-size`) |
| `--window-scrollbar-size` | `--window-scrollbar-arrow-size` |
| `--window-utility-title-bar-height` | `--window-utility-control-box-size` |
| `--control-height` | `--button-height`, `--edit-field-height`, `--help-button-width`, `--help-button-height` |
| `--ui-font-size` | `--ui-font-size-small`, `--ui-font-size-caption`, `--ui-font-size-compact`, `--ui-font-size-mini`, `--ui-font-size-large`, `--window-header-font-size`, `--ui-font-size-xlarge`, `--checkbox-x-mark-font-size`, `--checkbox-x-mark-line-height`, `--balloon-help-font-size`, `--quick-time-time-font-size`, `--finder-about-font-size`, `--finder-about-title-font-size`, `--finder-about-heading-font-size`, `--finder-about-copyright-font-size`, `--time-picker-period-min-width`, `--control-group-legend-overhang`, `--slider-tick-labels-height`, `--table-sort-arrow-height` |
| `--desktop-icon-size` / `--desktop-icon-font-size` | `--desktop-icon-padding`, `--desktop-icon-cell`, `--file-browser-list-icon-spacing` / `--desktop-icon-label-pad`, `--desktop-icon-label-gap` |
| `--layout-item-gap` | `--layout-item-gap-half`, `--appearance-manager-swatch-label-gap` |
| `--layout-group-gap` | `--keyboard-equivalent-display-inset` |
| `--progress-bar-stripe-width` | `--progress-bar-stripe-period` |

JS geometry reads the variables the window inherits from its desktop root
(below), so overriding `--menu-bar-height`, `--window-zoom-margin` or
`--window-resize-inset` in `ClassicyDesktop`'s `style` moves windows too.
`--window-zoom-margin` and `--window-resize-inset` are read at each zoom and
resize gesture, so an override takes effect live; `--menu-bar-height` is read
when a window mounts and again on a theme or menu-bar placement change, so an
override made later reaches mounted windows at the next such change. Desktop
Clean Up does not follow any of them: it reads the theme.

**Color helpers.** Stylesheets never hold a literal color. They use a
`--color-*` token, or a variant of one from
`src/Appearance/vocabulary/_color.scss` (`@use "@classicy/classicy/scss/color" as c;`
in host SCSS). Each helper takes the token's custom-property **name** as a
string, and a Sass percentage. It expands to `color-mix`, so the variant
follows the active theme:

| Helper | Expands to | Example (Platinum) |
|---|---|---|
| `classicy-tint($token, $pct)` | `color-mix(in srgb, var($token), white $pct)` | `classicy-tint("--color-error", 80%)` → `#ffcccc` (error title bars) |
| `classicy-shade($token, $pct)` | `color-mix(in srgb, var($token), black $pct)` | `classicy-shade("--color-error", 20%)` → `#cc0000` (FileInput error text) |
| `classicy-alpha($token, $pct)` | `color-mix(in srgb, var($token) $pct, transparent)` | `classicy-alpha("--color-black", 50%)` → black at 50% (icon drag overlays) |

A token that is not a string starting with `--` (`"color-error"`, or a Sass
color such as `red`) fails the compile (`classicy-token`), and so does a
`$pct` that is not a percentage from 0% to 100% (`0.5`, `5px`, `120%`;
`classicy-percentage`).

`node bin/classicyLiteralColorSweep.ts` prints every literal color left in
`src/**/*.scss` and exits 1 when there is one. The same check is exported as
`findClassicyLiteralColors`, and a test runs it. A literal is a hex color;
an `rgb()`/`rgba()`, `hsl()`/`hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`
or `oklch()` whose first argument is a number (spaces allowed); a `color()`
with a color space; or any CSS named color (`gray`, `red`, `silver`, …). It
skips:

- comments, including a `//` comment at the end of a line;
- these spans, blanking only the span so the rest of its line is still
  checked: a `var(--classicy-x, <fallback>)` fallback and a data URI. A
  theme variable's fallback (`var(--color-black, #000)`) is not skipped:
  `getThemeVars` always sets the variable, so the literal is dead (H-R14);
- the helpers' own definitions and the screen savers' ported art under
  `packages/appearance/platinum/src/screenSavers/` (whole files);
- the crash screen's `var(--color-black, black)`: the Sad Mac replaces the
  desktop, so it renders outside the element that carries the theme; and,
  for the same reason, Windows 98's fatal-exception screen's VGA light gray
  `#aaaaaa` on blue `#0000aa` (its four declarations);
- in `ClassicyColorPicker.scss`, only the crayon box's art (its cardboard,
  bevel, lip and lip edge) and the RGB/CMYK slider tracks, each listed by
  declaration (`EXEMPT_DECLARATIONS`);
- an Appearance Package's custom-property declarations under
  `src/Appearance/<Package>/` (not `vocabulary`), whether a private constant
  or a value for a component-interface variable: Part E's
  `--platinum-stripe-dark: #787878` and
  `--classicy-color-picker-crosshair: #ffffff`, say. Only the declaration is
  skipped: a property rule such as `color: #c00` in a package partial is
  still a hit.

**Dither vocabulary.** System 7 draws dimmed text and dimmed controls
through a 50% checker, and its menu dividers as dotted rules, on 1-bit
screens, and in plain gray on color ones (HIG p.60, p.62).
`src/Appearance/vocabulary/_dither.scss`
(`@use "@classicy/classicy/scss/dither" as d;`) holds the mixins; the theme
switches them, never the stylesheet:

| Mixin | Draws |
|---|---|
| `classicy-dither-mask` | the element through the checker (a dimmed control) |
| `classicy-dither-text($on)` | `color: var($on)`, through the checker |
| `classicy-dither-line($on)` | `background-color: var($on)`, through the checker; the element's size is the rule's (a 1 px height for a dotted rule) |

The ink `$on` is one token for every theme, because it is fixed when the
stylesheet compiles: name a theme token whose *value* is black in the 1-bit
theme and the dim gray in the color theme (a system-palette entry, such as
`--color-system-05`, that the black-and-white theme sets to black), e.g.
`@include d.classicy-dither-text("--color-system-05")`. Never
`--color-black`, which is black in every theme. `$on` is a token name,
checked like the color helpers' (`classicy-token`).

The mask is a full cover with the checker tile excluded
(`mask-composite: exclude`), the tile sized square by the theme knob
`dither.tileSize` (`--dither-tile-size` for both dimensions, §8 "Package knob
families", so art without an intrinsic size draws too). At 0 (the core
floor's value, and Platinum's) the tile draws nothing and the ink is plain,
so a color theme dims and draws rules solid, in its gray value of `$on`; a
1-bit theme sets the tile's size (2 for a 2 × 2 checker) and the ink shows
where the tile is transparent. The tile is the active package's
`ditherChecker` system art (`--classicy-art-dither-checker`), best a raster
mask as Platinum's `halftone` is (a gradient is pixel-exact at 1x but smears
at fractional zoom); with none registered the mask drops out and the ink is
plain. A package may also declare the tile itself, as a custom property on
its package root (any image value, a CSS gradient included): it serves while
no art is registered, and a registered `ditherChecker`, which
`ClassicyDesktop` publishes inline on the same root, takes its place. System
7 does both: it registers a 2 × 2 SVG tile, imported `?inline` (a mask
fetched by URL is a CORS request, as for Platinum's `halftone`; with the
title-bar stripe and drag-bar dot PNGs, also masks, it is one of the
`data:` URIs System 7's `verify:dist` allows), and declares the same checker
as a `conic-gradient` on its package root. Its 1-bit theme sets
`dither.tileSize` to 2, its color theme to 0. Platinum registers no tile.

Limits of the mask:

- It covers the whole element, so include a mixin on an element that holds
  only the ink (a label, a rule), not on one that also paints a face.
- It clips to the border box: anything painted outside it (an `outline`, a
  `box-shadow` default-button ring) is hidden.
- It replaces the element's own `mask-image`, so it is not for icons
  (`ClassicyIcon.scss` masks their shape) or any other masked element.
- The checker's phase starts at each element's own corner unless the mixin
  is given a position (`$x`, `$y`): a package that needs a fixed phase, as
  QuickDraw's patterns had, passes the origin the core publishes on the
  elements its layout's `patternOrigin` names, offset to its pattern's
  phase (§8 "Layout declarations").

**Reading a metric from JS.** Code that needs a theme size in pixels reads
the variable instead of hard-coding the number:
`readClassicyThemeVar(name, fallback?, el?)` (`ClassicyThemeMetricReader.ts`).

- **What it reads.** The computed value of `name` on `el`, else
  `#classicyDesktop`, else `<html>`. A finite value of 0 or more is returned:
  `0px` is a real value (window placement's `--menu-bar-height`).
- **Fallback.** Anything else, or no DOM, returns `fallback`. It defaults to
  `classicyDefaultThemeVarPx(name)`, the core default theme's value (Platinum's),
  computed once. That throws, after logging, for a name `getThemeVars` does
  not emit, so pass an explicit fallback for a package-only variable.
- **Cost.** Each call forces a style read. Read once per gesture, theme or
  layout pass, never per render or `mousemove`, and never from a reducer:
  reducers compute from `getThemeVars(theme)`.
- **Readers.** `ClassicyWindow` passes its own element as `el`, so it reads
  the desktop it is in (custom properties inherit) even with several desktops
  on a page. It reads `--menu-bar-height` (once per active theme and
  menu-bar placement; also its viewport floor, `windowViewportFloor`),
  `--window-zoom-margin` (zoom) and `--window-resize-inset` (once per resize
  gesture; the `fudge` it passes to `computeClassicyWindowResize`). Balloon help reads `--window-control-size`.
- **The desktop-icon grid** has two forms, both returning
  `ClassicyDesktopIconMetrics { size, padding, cell }`:
  - `classicyDesktopIconMetrics(theme)` is pure, from the theme. Desktop
    Clean Up uses it, inside the reducer.
  - `readClassicyDesktopIconMetrics(theme, el?)` reads the live
    `--desktop-icon-size`/`-padding`/`-cell`, each falling back to the theme.
    Finder's icon and list views use it.

  So a host's inline `--desktop-icon-*` override on the desktop moves
  Finder's icons but not desktop Clean Up. Resize the desktop grid with the
  theme's `desktop.iconSize`.

**Pixel literal gate.** No bare `Npx` is left in `src/**/*.scss` or a
workspace Appearance Package's `packages/appearance/<id>/src/**/*.scss`
(Platinum's): every size reads a core token, a named derivation or a knob.
`node bin/check-pixel-literals.ts` (chained into `pnpm lint`, and run over
those roots by `bin/check-pixel-literals.test.ts`) lists any literal as
`<file>:<line> <literal>` and exits 1. It counts a literal beside a `var()`
read on the same line, Sass declarations (`$x: 22px`) and interpolations, a
package's own `--<pkg>-*: Npx` constants, and a `var(--x, Npx)` fallback
(after its own `var(`'s comma, tracked with a parenthesis stack, so the
`1px` in `classicy-px-rect(var(--color-white), 1px, …)` is bare). It exempts
only `0px`, `calc(infinity * 1px)`, `@media`/`@container` preludes,
comments (`/* */` across lines, and `//` except the `://` of a URL),
`url(…)` payloads (nested parentheses and quotes included) and the screen
savers' ported art under `packages/appearance/platinum/src/screenSavers/`. There is no
allowlist: any literal in any file fails the gate.
A theme variable's pixel fallback is dead, since `getThemeVars` always sets
the variable, so none is left either:
`ClassicyAppearance.varCoverage.test.ts` fails on a `var(--x, Npx)`, and on a
`var(--…)` read in `src/**/*.scss` that is neither emitted by
`getThemeVars`, declared as a custom property in a stylesheet, set from
TS/TSX (a style-object key or `setProperty`), a desktop-root
`--classicy-art-*`, `--classicy-cursor-*` or `--classicy-layout-*` name, nor
a host hook. The two host hooks, `--classicy-window-menu-bar-height` and
`--hc-transition-duration`, are set by nothing in Classicy, so every read of
them must carry a fallback (`reads a host hook only with a fallback`).

**Multipliers in SCSS (the multiplier gate).** A theme variable scaled by a
bare number (`calc(var(--x) * 3)`, `var(--h) / -2`) is a proportion with no
name, so stylesheets read a named derivation (above) or a knob instead. The
pixel-literal gate's scanner also finds these sites
(`scanMultipliersInSource`, `kind: "multiplier"`, in
`bin/check-pixel-literals.ts`), in the same `.scss` files outside the screen
savers and comments. A site is a chain of terms joined by `*` and `/` that
holds something that scales and at least one unitless number. What scales is
a `var()` read; a call, parenthesized group or Sass interpolation (`#{…}`)
holding one or a Sass variable; or a bare Sass variable. The chain's numbers
are multiplied (divided after a `/`), and the chain is a site unless the
product is +1 or -1 (H-R28a): `* -1` alone is a sign flip and needs no name
(H-R7), but `var(--x) * -1 / 2` and `2 * 3 * var(--x)` are sites. A chain is
one site, reported whole at its first operator's line (`var(--r) / 3 * 2`).
A Sass variable that holds a number counts as that number, bare (`* $n`) or
interpolated (`* #{$n}`), since that is what it compiles to: a constant
(`$cp-crayon-tip: 0.31;`, `$f: math.div(1, 2);`, `$g: $f * 2;`), declared at
the top level or inside a block and read within its scope (an inner
declaration shadows an outer one, as in Sass), and a loop variable over
numbers (`@each` over a list or a map's values, `@for` over a range), which
makes a site when any pass's factor is not +1 or -1. So does an
interpolation, group or call that is plain arithmetic over numbers and those
variables (`* #{1 - $cp-crayon-tip}`, which compiles to `* 0.69`, or
`* (2)`). A `@mixin` or `@function` parameter, defaults included, is
unresolved over its body, even where a file constant has its name, since the
caller may pass a number or a theme read; so is a variable declared in the
body as arithmetic over one (`$g: $f * 2;`), and so is an earlier parameter
read in a later one's default (`$b: $a * 2`). A parameter scaling a theme
read (`calc(var(--x) * #{$f})`) or scaled by a number (`$size * 2`) is a
site, and arithmetic over one in an interpolation is one site with its chain
(`var(--x) * #{$f * 2}`); a ratio of two parameters (`$a / $b`) is not, and a
sign flip never makes a site (`$size * -1`, `$a * $b * -1`). Factors with a
unit (`$deg * 1deg`), ratios of two variables, a number scaling a number and
a variable scaling by a constant from another module (`m.$f`) are not sites.
Not seen at all (none is live): `math.div(var(--x), 2)`. The pixel scanner,
likewise, counts a unit written after an interpolation (`#{$n}px`,
`1#{$n}px`, `.#{$n}px`), unless it is in a selector, which it knows by
context: the statement holding it ends at a block's `{` before any `;` or
`}`, and is neither an at-rule nor, as Sass reads a name, a colon and
whitespace, a nested property (`.gap-#{$n}px { … }` and
`a:hover .g-#{$n}px { … }` are names, not lengths;
`@include m(#{$n}px) { … }` and `font: #{$n}px { family: x; }` still
count). It exempts only an
`@media`/`@container` prelude itself, interpolations included (`@media
#{$mq} and (min-width: 600px)`), up to its `{`, never a rule written after it
on the same line; an `@media` nested after other text on its line
(`.a { @media (…) { … } }`) is not seen as a prelude, so its lengths are
reported (a false positive; none is live). A pixel length built by string
concatenation (`$n + px`) is not seen (none is live).
Flagged although not a product (none is live): a slash that CSS reads as a
separator after a theme read, such as `font: var(--size)/1.2 …`,
`grid-row: var(--a) / 3`, `aspect-ratio: var(--w) / 2` or the alpha in
`rgb(var(--r) var(--g) var(--b) / 0.5)`. Sums and
differences of named variables need no name either (H-R7), so a size less a
border on each side is written `var(--x) - var(--window-border-size) -
var(--window-border-size)`.

`bin/multiplier-allowlist.json` holds the sites that stay, per file, as
groups of `{ count, reason }`, each reason one line saying why the sites are
geometry rather than a role. The same ratchet applies to a
file's total: a new site fails `pnpm lint` (and the vitest gate) with
`<file>:<line> <site>`, and a removed one asks for the count to be lowered
(`tighten the multiplier allowlist for …`). The count is per file, not per
group, so the reasons describe a file's kept sites but are not matched to
them site by site. The list is edited by hand, since
every group needs its reason; `node bin/check-pixel-literals.ts
--list-multipliers` prints every site. Every other multiplier is named, so
the list ends at these 46 sites over 14 files, the sites kept on purpose
(Part G), the H-R7 and H-R21 geometry, two on/off switches and the button
spacing scale:

- `ClassicyIcon.scss`, the two `desktop-icon-size × 2`: the `size` prop sets
  `--desktop-icon-size` per icon, and the root's `--desktop-icon-cell` would
  not follow it.
- `ClassicyDesktopIcon.scss`, `desktop-icon-size / 4`: the alias badge is a
  quarter of the icon, which is not the grid padding.
- `ClassicyWindow.scss`, `window-scrollbar-size / 4`: the utility window's
  local arrow size, from its local scroll-bar size.
- `_scrollbars.scss`, the three arrow forms: Platinum glyph geometry.
- `_ControlStrip.scss`, the eight multiples of `control-strip-bevel-width`
  (`× 2`, `× 3`, `× 4`, alone or as `100% - …`): positions on the Control
  Strip art's bevel-pixel grid inside `classicy-px-rect` (H-R7), not theme
  proportions.
- System 7's `_pixel.scss`, the one `box-pixel × n` in its `px()`
  helper: the pressed close and zoom boxes' starburst, the windoid close
  box's cross, the menu bar's screen corners, the menu checkmark, the
  menu and pop-up triangles, the push buttons' rounded corners and
  default ring, and the controls' art (the checkbox's X, the radio
  button's circle and dot, the little arrows, the slider, the outline
  triangle, the dotted group box and separator), one-pixel rectangles on
  the art's pixel grid inside `classicy-px-rect` (H-R7), as the Control
  Strip's.
- Windows 98's `_pixel.scss`, the one `pixel-unit × n` in its `px()`
  helper: the title-bar buttons' marks, the scroll arrows, the check, the
  radio ring and dot, the pop-up and menu arrows and the slider's thumb,
  one-pixel rectangles on the art's grid (H-R7), as System 7's.
- Windows 98's two switches, each a knob of 0 or 1 times ten thousand
  pixels: `_Desktop.scss`'s label shadow (`desktopLabel.shadow`; at 0 the
  shadow is sent out of the desktop) and `_ScrollBar.scss`'s solid track
  (`scrollBar.solidTrack`; the inset fill's spread, nothing at 0 and the
  whole track at 1). On/off switches, not theme proportions (H-R7).
- Platinum's `_Slider.scss`, the one `slider-pixel × n` in its `px()`
  helper: the slider drawn pixel for pixel from HIGOS8 Figures 2-18 and
  2-19 at rest (the channel and its caps, the indicator, the knob, the
  ghost, the tick marks and the ticks' half-width shift), pressed being the
  at-rest art a ramp step down (Fig. 2-17 less its doubled row), one-pixel rectangles on the
  art's grid inside `classicy-px-rect` (H-R7), as System 7's; and the one
  `/ 2` in its `half()` helper: the thumb's centering across the channel
  (Chromium places a vertical thumb's box from the channel's edge and the
  quarter turn swings it about its center, so its margin is the knobs' sum
  or difference halved; Firefox centers the box, so its translation is half
  the box's overhang of the channel), geometry, not a role (H-R21).
- `HyperCard.scss`, the twelve `hyper-card-handle-size / -2`: a selection
  handle is pulled half its own size over the corner or edge it marks
  (H-R7); and the four `50% - hyper-card-handle-size / 2`: a side handle
  centered on its edge (H-R21).
- `ClassicySlider.scss`, the four `#{$thumb-w} / 2` and `#{$thumb-h} / 2`:
  the tick rail, tick labels and ghost thumb are inset by half the thumb's
  own size, so a value lands under the thumb's center (H-R21); and
  `($track-h - $thumb-h) / 2`, the thumb's margin-top, which centers the
  thumb on the track's center line (H-R21).
- `ClassicyColorPicker.scss`, the crayon rows' overlap
  `-1 * (100% / var(--cp-crayon-cols)) * var(--cp-crayon-aspect) *
  #{1 - $cp-crayon-tip}`: each row slides up by all but a crayon's tip, the
  top 31% of the 36 × 96 crayon drawing. It scales the component's own
  variables, not a theme metric (crayon-art geometry, H-R7). The scanner
  sees it since H 7.1 reads the file's number constants.
- `ClassicyButton.scss`, the three `* #{$mult}` in the spacing loop: the
  `Sm`/`Md`/`Lg`/`Xl` padding and margin classes scale `--control-padding`
  and `--window-padding-size` by the Sass map `$classicy-button-spacing`
  (0.5, 1, 1.5, 2). The scale is named in Sass, and it still follows the
  Metrics tab, since it multiplies the live metrics (H 6.2a). The scanner
  sees it since the final review's fixes read loop variables (H-R29a).

H 6.2b's 24 pending sites: 23 were named and one, `ClassicySlider.scss:6`,
is kept (the thumb-on-track centering above). The 23 became 14 new
derivations (in the table above, from `--window-utility-control-box-size`
on); the PopUpMenu's Large size reads `--ui-font-size-xlarge`, the role 6.2a
named; and the keyboard-equivalent box's line height, the field less its
border above and below, is the difference `var(--edit-field-height) -
var(--window-border-size) - var(--window-border-size)`.

**Multipliers of editable metrics stay derivations (H-R25).** A multiplier
of a metric a user can edit (the Metrics tab's 20 targets, the Fonts tab's UI
size, the desktop icon sizes) is named as a derivation of that metric, never
a fixed knob, even when only one component reads it: a knob would stop
following the metric, and the Metrics tab would silently stop rescaling that
part. A knob may replace only a multiple of a value no user edits (a package
constant, a knob family). `ClassicyThemeDerivations.metricScaling.test.ts`
edits each metric through its action (`ClassicyDesktopChangeMetric`,
`ClassicyDesktopChangeFontSize`, `ClassicyDesktopChangeAppearanceOption`) and
checks that every variable H 6.2 named follows it, as its `calc()` did. It
also sweeps every whole-pixel value of each metric a name reads (the Metrics
tab's 0 or 1 to 512; 1 to 512 for the font and icon sizes) and checks the
emitted value against the `calc()` it replaced; at whole-pixel inputs H
6.2b's names lose nothing to the three-decimal rounding. Metrics can be
fractional (`isValidThemeMetric` has no integer check, and the theme schema
takes any number), and at fractional inputs a rounded name may differ from
the old `calc()` by at most 0.0005 px, G's three-decimal policy. A third
sweep holds each name still while every metric it does not list runs
through its whole range, so a derivation that secretly read another metric
(the tick length as `padding × 0.75 × border`, say) fails.

There are no `--hig-*` variables (removed 2026-10-27, no aliases).

---

## 9. Analytics

```ts
import { useClassicyAnalytics, classicyWindowPagePath } from '@classicy/classicy'

const { track, page } = useClassicyAnalytics()  // referentially stable; silent no-ops without GA config
track('button_pressed', { which: 'ok' })         // event name gets the "classicy_" prefix
page('/myapp/settings', 'Settings')              // pageview paths are NOT prefixed
```

Configure via `ClassicyAppManagerProvider` (`gaMeasurementIds`,
`gtmContainerId`, `appName`, `eventPrefix`).

`ClassicyWindow` emits a pageview when it opens and again on each focus of an
already-open window. The path is derived as `/<app>/<window>`; window ids
containing `:` or `/` are treated as user data and collapse to `/file` or
`/folder`. That collapse is *syntactic* — **if your window id embeds user or
consumer data without a separator (e.g. a bare relative URL), pass
`analyticsPath` explicitly**, building it with
`classicyWindowPagePath(appId, "<safe-token>")` so the app segment stays in
sync. Use `analyticsExclude` to suppress a window's pageviews entirely. Window
*titles* go to GA verbatim (deliberate, for readable content reports). The
pageview title's app segment is the app record's internal name, but its window
segment is the window's title, so a window titled with an Appearance Package's
display name for its app (the control panels, HyperCard) sends that name
(§8, "App display overrides"). The About box's and desktop icons' `track`
payloads keep the app's own name and icon; a window's `track` payload carries
its `icon` prop, which for the control panels' windows is the display icon.

---

## 10. Sound

`ClassicySoundManagerProvider` is mounted for you by
`ClassicyAppManagerProvider` (React context/useReducer, not Zustand). Sounds
are Howler sprite keys from the active sound pack (the bundled Platinum pack
by default).

```ts
import { useSoundDispatch, useClassicyAlertSound } from '@classicy/classicy'

const player = useSoundDispatch()
player({ type: 'ClassicySoundPlay', sound: 'ClassicyWindowOpen' })
player({ type: 'ClassicySoundPlayInterrupt', sound: 'ClassicyBeep' })  // stops current, then plays

const alert = useClassicyAlertSound()  // () => plays the configured alert sound
```

Control, window and menu **feedback sounds** (clicks, the window sounds, the
menu sounds) are not played by the components: the active Appearance
Package's hooks play them with `playClassicyAppearanceSound` (§8, "Package
hooks"), through the emitting component's dispatch. The error beep
(`ClassicySoundPlayError`) and the boot sound stay in the components.

Action types (string enum `ClassicySoundActionTypes`): `ClassicySoundPlay`
(skipped if muted, per-sound disabled, or already playing),
`ClassicySoundPlayInterrupt`, `ClassicySoundPlayError`, `ClassicySoundStop`,
`ClassicySoundDisable` / `ClassicySoundDisableOne` / `ClassicySoundEnableOne`
(muting = the `"*"` wildcard in `disabled`; toggle just the mute with
`EnableOne`/`DisableOne` `"*"` to keep per-sound choices), `ClassicyVolumeSet`
(`{ volume }` 0–100, clamped and rounded; the player's gain, kept across
pack loads),
`ClassicyAlertSound`, `ClassicySoundSetAlertSound`, `ClassicySoundSetAlertVolume`
(`{ alertVolume }` 0–100, clamped and rounded). `useSound()` reads state.
**Alert volume**: the persisted `Appearance.alertVolume` (default 100, set by
`ClassicyDesktopChangeAlertVolume` from the Appearance Manager's Sound tab) is
mirrored into sound state by the provider. Alerts — `ClassicyAlertSound` and
the sound `ClassicySoundPlayError` plays — play at system volume × alert
volume (set on that Howler sound id only); every other sound plays at the
system volume.
**Alert sounds come from the sound pack.** A pack lists the alerts the user
may pick, with display names, in `alerts` (`{ value, label }[]`, each
`value` a sprite id of the pack), and names the one played by default in
`defaultAlert`. A pack without `alerts` takes the default pack's
(Platinum's), as it takes its other sprites; `alerts: []` means none, and
alerts play nothing. Platinum's pack declares Bonk, Growl, Indigo, Quack,
Sosumi, Tabitha and Wild Eep, Sosumi by default; System 7's declares
Droplet, Indigo, Quack, Simple Beep, Sosumi and Wild Eep, Simple Beep by
default. The alert played is the stored `Appearance.alertSound` when the
active pack offers it, else the pack's default; the stored choice is never
rewritten, so switching packs and back restores it. The default state seeds
no `alertSound`, so a first session plays the active pack's default. The
store-free readers are `classicyPackAlerts(pack)`,
`classicyPackDefaultAlert(pack)` (`defaultAlert` when it is one of the
alerts, else the first) and `resolveClassicyAlertSound(pack, stored,
alertType?)` (the stored choice or Platinum's default when no pack is
known).
**Alert types** (3.8): a pack may give each alert type its own sound,
`alertTypeSounds: { note?, caution?, stop? }` (`ClassicyAlertTypeSounds`,
each a sprite id of the pack; `ClassicyAlertSoundType` is `ClassicyAlert`'s
`alertType` union). `ClassicyAlert` sends its type with the error sound it
plays on opening, `ClassicySoundPlayError { alertType }` (the fixed
variant's window sends it, through an internal context the alert provides;
every other error sound, a scrim click, a fixed modal's Escape, the
Assistant's refusal, carries none). While the stored choice is not one of
the pack's `alerts` (the default state stores none), such an alert plays
its type's sprite, else the default alert; a stored choice the pack offers
wins for every alert, and a type naming a sprite the pack lacks falls back
to the default (and is listed by `classicySoundPackMissingSprites`). Only
the pack's own: a pack never takes the default pack's. Windows 98's gives
every type Chord, Windows' message-box sound, beside its Ding beep;
Platinum's and System 7's declare none, so their alerts resolve exactly as
before (`classicyPackAlertTypeSound(pack, alertType)` is the store-free
reader).
`CLASSICY_ALERT_SOUNDS` (Platinum's seven) and `DEFAULT_ALERT_SOUND`
(`"ClassicyAlertSosumi"`) are deprecated: they are Platinum's values, kept
for existing imports; read the active pack instead.

**Sound packs**: a sound pack is one Howler audiosprite sheet registered under
a kebab-case id; a theme selects one with `sound.pack`. The earlier theme field
and the mutable sound-data record it keyed into no longer exist: persisted
state is healed on load, and a theme file that still uses the old field is
refused with a `sound.pack:` issue. Removed public symbols and their
replacements: `ClassicySounds` is now `registerClassicySoundPack` /
`getClassicySoundPack`; `loadSoundTheme` is a theme's `sound.pack`;
`ClassicySoundAction.file` is `ClassicySoundLoad { pack }`;
`ClassicyThemeSound.name` is `ClassicyThemeSound.pack`.

```ts
import { registerClassicySoundPack, CLASSICY_SOUND_SPRITE_IDS } from '@classicy/classicy'

registerClassicySoundPack({            // module scope, like the other registries
    id: 'my-pack',                     // /^[a-z0-9][a-z0-9-]{0,63}$/
    name: 'My Pack',                   // 1-64 chars
    packageId: 'my-package',           // optional provenance
    src: ['https://cdn.example/my-pack.ogg', 'https://cdn.example/my-pack.m4a'],
    sprite: { ClassicyBeep: [0, 600], ClassicyWindowMoveMoving: [700, 400, true] },
})
```

- `ClassicySoundPack` is `{ id, name, packageId?, src: string[], sprite, alerts?, defaultAlert?, alertTypeSounds? }`
  (`ClassicySoundPackSchema` validates it; an invalid pack is rejected with a
  `classicyLog` warning). `sprite` is `Record<string, [offsetMs, durationMs, loop?]>`.
  `src` entries must be resolvable by the page: `http(s)` URLs or `data:`
  URIs. The registry stores them as given and Howler resolves them against the
  page, never against the pack JSON. A pack JSON written by `pnpm build:audio`
  holds paths relative to itself (`./platinum.ogg`), so resolve them first.
  The fetched JSON must carry `id`, `name` and `sprite` (plus `src`):

  ```ts
  const json = await (await fetch(jsonUrl)).json()
  registerClassicySoundPack({
      ...json,
      src: json.src.map((s: string) => new URL(s, jsonUrl).href),
  })
  ```

  A bundled pack does the same at build time with
  `new URL('./x.ogg', import.meta.url)` or asset imports. The Platinum pack
  imports its two files, `platinum.ogg` and `platinum.m4a`
  (`packages/appearance/platinum/src/assets/sounds/platinum/`), which its
  build emits in `dist/assets/`; System 7's pack does the same with
  `system7.{ogg,m4a}`. Before 3.7 both also shipped an mp3 and an ac3, which
  no supported browser reached (Howler stops at the first it can play).
- Registry: `registerClassicySoundPack(pack)` (re-registering an id replaces
  the pack in place), `getClassicySoundPack(id)`, `listClassicySoundPacks()`
  (registration order), `playingClassicySoundPack(packs, themePackId)` (the
  pack that plays: the theme's, else the default pack), `subscribeClassicySoundPacks(listener)` and the live
  hook `useClassicySoundPacks()`. The stock `"platinum"` pack registers itself
  from `packages/appearance/platinum/src/assets/sounds/platinum.ts`. Re-registering the
  id of the pack that is currently active updates the registry but does not
  rebuild the playing Howl: the provider only reloads when the active pack id
  changes.
- **Sprite-id contract**: `CLASSICY_SOUND_SPRITE_IDS` lists the 41 sprite ids
  Classicy dispatches (it equals the Platinum sprite sheet's key set). A pack
  should define all of them. When a pack is loaded and lacks some, the manager
  logs a `warn` (`Sound pack is missing sprites; falling back to platinum`, with
  the missing ids) and plays those sprites from the Platinum pack when it is
  registered (the warning reads `…; they play nothing` when it is not); a
  sprite missing from both is not played. A pack that declares its own
  `alerts` need not define the contract's alert ids (`CLASSICY_CONTRACT_ALERT_SPRITE_IDS`, new in 3.5), only the
  alerts it declares (`classicySoundPackMissingSprites(pack)`).
  `CLASSICY_CONTRACT_ALERT_SPRITE_IDS` is the exported, `as const` list of
  Platinum's seven alert sprite ids (`ClassicyAlertBonk`, `ClassicyAlertGrowl`,
  `ClassicyAlertIndigo`, `ClassicyAlertQuack`, `ClassicyAlertSosumi`,
  `ClassicyAlertTabitha`, `ClassicyAlertWildEep`), the first seven entries of
  `CLASSICY_SOUND_SPRITE_IDS`; a pack that declares no `alerts` should define
  them.
- **Optional sprites** (3.8): `CLASSICY_OPTIONAL_SOUND_SPRITES` (`{ id,
  group, label, description }[]`; its ids `CLASSICY_OPTIONAL_SOUND_SPRITE_IDS`,
  `isClassicyOptionalSoundSprite(id)`) are dispatched by Classicy but not
  part of the contract: a pack may leave one out, its absence is never
  reported missing, and it plays only from the active pack when that pack
  defines it. The default pack never stands in for one, so a pack that
  lacks it plays nothing and stops nothing for it, even on
  `ClassicySoundPlayInterrupt`. While a pack that defines one plays, its
  label joins the sound state's `labels` (the Sound control panel's
  Disable Sounds list and HyperCard's sound picker), and leaves it when a
  pack without it loads; a pack that defines none keeps the labels array as
  it was. The one so far is `ClassicyTrashEmpty` ("System", "Empty
  Trash"), played after Special ▸ Empty Trash removes something; only
  Windows 98's pack defines it (Recycle, Windows' Empty Recycle Bin sound).
- **Single source of truth**: the active theme's `sound.pack` decides which
  pack plays. A host switches packs with `ClassicyDesktopChangeAppearanceOption
  { path: "sound.pack", value: "<pack id>" }` (the Sound tab's action: the pack
  must be shared or the active package's, and the first edit of a built-in
  theme forks it into Custom), or by activating or importing a theme that
  carries `sound.pack` (`ClassicyDesktopImportTheme`). `ClassicySoundLoad` is the provider's
  internal action: dispatching it directly works only until the provider's next
  sync, which reverts the player to the active theme's pack.
- **Boot and switching**: `ClassicySoundManagerProvider` reads
  `System.Manager.Appearance.activeTheme.sound.pack` from the persisted store
  and boots with that pack's player already built (Platinum if the pack is not
  registered yet). The sound modules register no pack themselves: with neither
  pack registered the provider builds no Howl, every sound dispatch is a silent
  no-op, and each missing pack id is logged once (`classicyLog("warn",
  "Sound", …)`). It reloads when the id changes, and when a pack registers
  after mount under the id the theme already names, with no page reload.
  Editing any other part of the theme never reloads it. The system volume
  (`ClassicyVolumeSet`) and the mute (`"*"` in `disabled`) carry over each
  reload.
- The reload is the reducer action `ClassicySoundLoad { pack, disabled }`
  (`pack` is the `ClassicySoundPack` object, not an id; `disabled` replaces the
  disabled list and defaults to the current one). The provider builds its
  Howls through `ClassicySoundLoad` (which calls `createSoundPlayer`).
- `pnpm build:audio` (`bin/make_audio_sprites.sh`) runs audiosprite over each
  `packages/appearance/platinum/src/assets/sounds/<name>/sprites/` directory (the
  default; the core ships no sprites), then over System 7's
  `packages/appearance/system7/src/assets/sounds/system7/sprites/` (WAV
  sources, no looping sprite), and writes `<name>.json` plus the
  encoded files next to it; the JSON carries `id` (the directory name), `name`,
  relative `src` and `sprite` (the files are ogg and m4a only: Howler plays the
  first it can, ogg in Chrome, Edge and Firefox, m4a in Safari), ready to feed `registerClassicySoundPack` once
  `src` is resolved. The encode is deterministic (ffmpeg runs bit-exact) and
  skipped when `<name>.sprites.sha256` still matches the sources, so an unchanged
  sound keeps its sprite bytes; `CLASSICY_AUDIO_FORCE=1` encodes anyway. Both
  packs' committed sprites are the bit-exact encode of mise's ffmpeg 8.0.1 as
  built on Linux against the distro's libvorbis and the AAC encoder, where a forced
  rebuild reproduces every file byte for byte. A build linked against other
  encoder libraries (Homebrew's on macOS) may encode the ogg
  differently; the stamp keeps an unforced build from rewriting them.
  The script and its ffmpeg shim run under bash 3.2 (macOS's `/bin/bash`) and
  later; `bin/makeAudioSprites.test.ts` refuses constructs newer than 3.2.

---

## 11. Other Extension Seams

| API | Purpose |
|---|---|
| `registerHyperCardPart` / `registerHyperCardCommand` / `registerHyperCardEffectHandler` / `registerHyperCardStack` / `registerHyperCardSaveProvider` (+ `registerHyperCardPartEditorMeta`, `registerHyperCardCommandEditorMeta`) | Extend HyperCard with custom parts, script commands, effects, preloaded stacks, and save backends |
| `registerAppleGuideTopic(topic: HelpTopic)` | Add help topics to Apple Guide; open one programmatically by dispatching the exported `APPLE_GUIDE_SHOW_TOPIC_EVENT` action type; `getAppleGuideTopic(id, packageId?)` reads back. A topic may name the Appearance Packages its variant is offered under (`packages`, as a screen saver's; absent or empty, every package): several variants share an id, a lookup taking the one offered under the active (or given) package, else the unrestricted one, and re-registering an id replaces only the variant offered under the same packages (Windows 98 words the built-in `ABOUT_BALLOON_HELP_TOPIC_ID` as "Using Help" for itself alone). `book` names the book the Help Topics browser lists it under. `listAppleGuideTopics(packageId?)` lists the topics offered (one per id, in first-registration order), `isAppleGuideTopicRegistered(id)` asks for any variant, `subscribeAppleGuideTopics` hears registrations, and `useAppleGuideTopic(id)` / `useAppleGuideTopics()` follow both the registry and the active package. Under `layout.help.topicWindow` `"winhelp"` (§8) `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` opens the Help Topics browser (`ClassicyHelpTopics`, window `APPLE_GUIDE_HELP_TOPICS_WINDOW_ID`; `ClassicyAppAppleGuideCloseTopics` closes it); without the key it shows the `ABOUT_BALLOON_HELP_TOPIC_ID` topic |
| `registerClassicyScreenSaver(def)` | Add screensavers to the idle-activated Screen Saver extension, offered under the Appearance Packages `def.packages` names (see "Screen savers" below) |
| `registerClassicyLogSink(sink)` | Receive Classicy's logs, errors, and crash reports in the host app (see "Logging & diagnostics" below) |
| `ClassicyMenuBarExtension` | Add menu bar items (see §4.5) |
| `classicyEditCommands`, `ensureEditTracker` | Programmatic Undo/Cut/Copy/Paste/Clear/Select All acting on the last-focused text field (native editing + Clipboard API); this is what `useClassicyEditMenu` uses — call directly from custom menus/toolbars. Under `layout.edit.scope` `"window"` (§8) the last field counts only while its window is active, and a command with no field does nothing |
| `classicyEditCommandsFor(field)`, `classicyEditCanUndo(field)`, `classicyEditFieldState(field)` | The same commands bound to one field whatever has the focus (a text field's own contextual menu, `textField.contextMenu`); whether that field has an edit to undo; what its selection holds (`{ selection, allSelected, text, readOnly, password }`, `selection` `null` where it cannot be read, a number field's) |
| `subscribeEditTargetState`, `getEditTargetStateSnapshot`, `getEditTargetStateServerSnapshot` | `useSyncExternalStore` source for the Edit commands' target, `{ target, selection, text, readOnly, password }`, its identity changing only when a flag does; the selection is watched (`selectionchange`, `select`, a key's release) only while something subscribes. `useClassicyEditMenu`'s Windows form (`edit.menu`) dims its items from it |
| `useFinderFolderSize`, `FinderContext` | Finder integration points |
| `useClassicyCursor()` | Platinum cursor management |
| `mergeClassicyState(base, overrides)`, `DefaultAppManagerState`, `sanitizeStateForPersistence` | Building custom `defaultState` for the provider |
| `wasHydratedFromStorage()`, `startAppManagerPersistence()`, `stopAppManagerPersistence()` | Persistence lifecycle control (tests, SSR, demos) |
| `resetStartupScreenSession()` (+ `hasShownStartupScreenThisSession`, `markStartupScreenShownThisSession`) | The startup screen shows once per browser session; reset in tests/demos |

### Authoring HyperCard stacks

A stack is plain JSON (`HCStack`): `{ name*: string, version?: "1" | "2",
size?: [w, h] (default [512, 342]), variables?: Record<string, string | number>,
backgrounds?: HCBackground[], cards*: HCCard[] (non-empty), stackScript?: HCEventHandlers }`.
Event handler keys (`HC_EVENT_NAMES`): `onOpenStack`, `onCloseStack`,
`onOpenCard`, `onCloseCard`, `onOpenBackground`, `onMouseUp`, `onMouseDown`,
`onIdle` — each an `HCAction[]`, discriminated by `do`: `go, put, add,
subtract, multiply, divide, set, show, hide, beep, play, answer, ask, visual,
wait, if, repeat, openApp` (plus registered plugin commands).

Validate with `validateStack(raw)` →
`{ ok: true, stack } | { ok: false, errors: string[] }`, preload via
`registerHyperCardStack`, and study the exported `HyperCardWelcomeStack` /
`HyperCardBuiltInStacks` as references. Save-provider authors can reuse
`serializeStack`, `stackFileName`, `downloadStack`, or
`registerDownloadSaveProvider()`.

### Screen savers

`ClassicyDesktop` auto-mounts the `ScreenSaver.app` extension: after
`timeoutMinutes` of real-world inactivity (wall clock — independent of the
Date & Time virtual clock) it covers the desktop with the selected
screensaver; any input wakes it (the waking keystroke/click is swallowed).
The core ships no saver: they come with an Appearance Package. Platinum
(`@classicy/appearance-platinum`) registers twelve After Dark-style savers
when imported (ids: `bouncing-ball`, `fade-out`, `fish`, `flying-toasters`,
`globe`, `hard-rain`, `logo`, `messages`, `messages2`, `rainstorm`,
`spotlight`, `warp`), offered under `platinum` and `system7`. System 7
(`@classicy/appearance-system7`) bundles the same registration module, so a
host loading System 7 alone gets them too (§8, "System 7"); both packages
name `defaultScreenSaver: "bouncing-ball"`. Platinum exports their components,
config schemas and options UIs under the names `@classicy/classicy` exported
them by in 3.0 (import them from the Platinum package now). Windows 98
(`@classicy/appearance-windows98`) registers its own seven, offered under
`windows98` only (ids: `3d-pipes`, `blank-screen`, `curves-and-colors`,
`flying-through-space`, `flying-windows`, `mystify-your-mind`,
`scrolling-marquee`; `defaultScreenSaver: "blank-screen"`; §8, "Windows
98"), canvas savers that pause themselves under reduced motion. The "Screen
Saver" control panel (part of `ClassicyControlPanels`) exposes saver choice,
timeout, on/off, and per-saver options.

Register your own at module scope (re-registering an id replaces it,
`packages` included, so Platinum's can be swapped out):

```tsx
import { registerClassicyScreenSaver } from '@classicy/classicy'
import { z } from 'zod'

registerClassicyScreenSaver({
    id: 'matrix',
    name: 'Matrix Rain',
    component: MatrixRain,            // FC<{ config }>: full-viewport visuals
    configSchema: z.looseObject({     // fields drive the auto-generated options form
        columns: z.number().int().min(10).max(80).default(40)
            .describe('Number of falling columns.'),
    }),
    configComponent: MatrixOptions,   // optional custom options UI (FC<{ config, onChange }>)
    transparentBackground: false,     // true = reveal the live desktop (e.g. spotlight effects)
    packages: ['platinum', 'acme'],   // offered under these Appearance Packages; omit = every package
})
```

**Which savers are offered.** Only the active Appearance Package's savers
are listed in the control panel and can run. A saver whose `packages` is
absent or empty is offered under every package; otherwise under the ids it
names. The saver in effect is the stored `selectedSaver` when offered, else
the package's `defaultScreenSaver` (an optional field on the package, naming
one of its savers; an unknown id is warned about once and ignored: the id is
checked when the package registers, so register its savers first, otherwise
a warning is logged though resolution still works, since it reads the
registry live), else the
first offered saver in registration order. The stored choice is never
overwritten, so a package switch and back restores it. With no saver offered
the panel says "This appearance has no screen savers.", Test and the Control
Strip's Sleep Now are disabled and the overlay never activates.
`ClassicyAppScreenSaverSetSaver` and `SetConfig` accept any registered saver,
including one only another package offers. To offer a Platinum saver under
your package too, re-register it with your id added to its `packages`, from the registered
definition (after `import '@classicy/appearance-platinum'`) or from the
exported parts (`ClassicyScreenSaverFish`, `FishConfigSchema`, …):

```tsx
import { getClassicyScreenSaver, registerClassicyScreenSaver } from '@classicy/classicy'
import '@classicy/appearance-platinum'

const fish = getClassicyScreenSaver('fish')
if (fish) registerClassicyScreenSaver({ ...fish, packages: [...(fish.packages ?? []), 'acme'] })
```

Keep the ids it already names (`platinum` and `system7`): a list of only
`['platinum', 'acme']` would stop offering it under System 7. Register it
after both packages' imports, since each package's bundle registers its
built-ins when it loads, replacing an earlier registration of the same id.

Options UI is two-tier: a saver's `configComponent` wins; otherwise a form is
derived from `configSchema` (number → spinner, boolean → checkbox, enum →
pop-up menu, string → input, nested object → titled group, `.describe()`
text as labels), drawn by `ClassicySchemaForm` (§4.4). `onChange`
patches are dispatched as `ClassicyAppScreenSaverSetConfig` and validated
against the schema; saved configs persist in
`apps["ScreenSaver.app"].data.saverConfigs`.

Two behavior changes in the derived form, now that `ClassicySchemaForm`
draws it:

- **Labels of undescribed fields.** A field with `.describe()` is labeled
  with that text, as before. A field without one used to show its raw key
  (`speedSeconds`); it now shows the humanized key ("Speed seconds": split on
  camel-case humps, first letter upper-cased, acronyms kept). The bundled
  savers describe every field and are unchanged; a third-party saver that
  relied on the raw key should add `.describe("…")` to keep its exact text.
- **Number entries are clamped.** A number field sends the value it shows:
  clamped to the field's `.min()`/`.max()` and rounded for `.int()` (typing
  99 in Warp's 3–9 `layers` saves 9, where it used to send 99), and an
  empty entry sends nothing. A field with no `.min()` is floored at 0, the
  spinner's own minimum: a `z.number()` meant to allow negatives now sends 0
  for −5, where it used to send −5 (the spinner showed 0 either way). Give
  such a field a custom `configComponent`.

Commands (all trusted-dispatch; `Activate` is also scriptable from HyperCard
stacks):

| Action | Payload | Effect |
|---|---|---|
| `ClassicyAppScreenSaverActivate` | — | start the saver now (ignored while disabled) |
| `ClassicyAppScreenSaverDeactivate` | — | dismiss it |
| `ClassicyAppScreenSaverSetSaver` | `{ saverId }` | choose a registered saver |
| `ClassicyAppScreenSaverSetTimeout` | `{ minutes }` | idle timeout (clamped 1–240) |
| `ClassicyAppScreenSaverSetEnabled` | `{ enabled }` | master switch (off also dismisses) |
| `ClassicyAppScreenSaverSetConfig` | `{ saverId, config }` | merge validated option values |

Registry read side: `getClassicyScreenSaver(id)`,
`listClassicyScreenSavers()` (name-sorted),
`resolveScreenSaverConfig(saver, saved?)`, and by package:
`isClassicyScreenSaverOffered(saver, packageId)`,
`listClassicyScreenSaversFor(packageId)`,
`resolveClassicyScreenSaverFor(packageId, selectedSaver?)`,
`activeClassicyScreenSaverPackageId(state?)`,
`subscribeClassicyScreenSavers(listener)` and `useClassicyScreenSavers()`
(live). The `active` flag is transient and
never persists — a reload always wakes up.

**Logo saver images.** The `logo` saver bounces one of a registry of images,
chosen in its options pop-up (config `{ logo: <id> }`). The registry, like
the saver, is `@classicy/appearance-platinum`'s; its state lives on
`globalThis`, so the copy System 7's bundle carries shares it. Three ship built in
(`CLASSICY_SCREEN_SAVER_LOGO_IDS`): `berkeley-systems` (the After Dark mark,
default), `classicy` (the Classicy wordmark) and `startup-screen` (the mark
the startup screen shows). Add your own at module scope; the pop-up is live,
and re-registering an id replaces that image in place:

```tsx
import { registerClassicyScreenSaverLogo } from '@classicy/appearance-platinum'
import logo from './acme-logo.png'

registerClassicyScreenSaverLogo({
    id: 'acme',
    name: 'Acme Corp',   // shown in the Logo pop-up
    src: logo,           // URL or data URI (or a () => string read at draw time), drawn on black
    width: 160,          // optional px; omit both to use the natural size,
    height: 60,          // give one to scale with the aspect kept
})
```

Logos list in registration order (built-ins first). Read side:
`getClassicyScreenSaverLogo(id)`, `listClassicyScreenSaverLogos()`,
`resolveClassicyScreenSaverLogo(id)` (unknown → default),
`useClassicyScreenSaverLogos()` (live), `unregisterClassicyScreenSaverLogo(id)`.
A saved config naming a logo that is no longer registered draws the default.

### Logging & diagnostics

All of Classicy's internal diagnostics flow through one pipeline that hosts
can tap. Register a sink at app entry (capability-based — implement any
subset; re-registering an id replaces it):

```ts
import { registerClassicyLogSink } from '@classicy/classicy'

registerClassicyLogSink({
    id: 'my-telemetry',
    onLog: (entry) => {},               // every entry, all levels
    onError: (entry) => sendToSentry(entry),  // error-level only (also passed to onLog)
    onCrash: (error, componentStack) => {},   // desktop render crashes (Sad Mac)
})
```

`ClassicyLogEntry`: `{ level: "debug" | "info" | "warn" | "error", subsystem,
message, details: unknown[], timestamp }` — `subsystem` matches the bracket
prefix Classicy has always printed (`registerApp`, `ClassicyFileSystem`,
`ClassicyShortcut`, `ScreenSaver`, …).

Delivery rules, chosen deliberately:

- **Sinks receive every entry in production builds too** — that is the point
  of the facility. Only the *console mirror* stays quiet in production for
  `debug`/`info`/`warn`; `error` always prints, so a production console is
  never silent about real failures.
- A throwing sink is isolated (logged to the console, never re-entered
  through the pipeline) and cannot starve other sinks or break Classicy.
- Crash reports (`onCrash`) come from the desktop's error boundary; the Sad
  Mac screen still appears and the boundary keeps its own `console.error`.
- The `debug: true` action-dispatch dumps (`console.group` state diffs)
  remain console-only dev tooling and do not flow through sinks.

Also exported: `unregisterClassicyLogSink(id)`, `getClassicyLogSinks()`, and
`classicyLog(level, subsystem, message, ...details)` — the emitter itself,
usable by consumer apps that want their own diagnostics in the same pipeline
their sinks already collect.

---

## 12. Date & Time (Virtual Clock)

The desktop runs a virtual clock (pausable, offsettable, boundable —
persisted in `System.Manager.DateAndTime`). Read and control it with:

```ts
import { useClassicyDateTime } from '@classicy/classicy'

const { localDate, localHMS, tzOffset, paused, boundaryLocked,
        setDateTime, setTzOffset, pause, resume } = useClassicyDateTime({ tick: true })
```

`tick: true` (default `false`) makes `localDate` (TZ-adjusted `Date`) and
`localHMS` (`"HH:MM:SS"`) advance every second, drift-free. Actions (all
routed via the `ClassicyManagerDateTime*` prefix):

| Type | Payload | Effect |
|---|---|---|
| `ClassicyManagerDateTimeSet` | `{ dateTime: Date }` (a real `Date` instance) | set the clock; clamped into `[minDateTime, maxDateTime]` |
| `ClassicyManagerDateTimeTZSet` | `{ tzOffset: string }` (numeric, −12…14) | set timezone offset |
| `ClassicyManagerDateTimeSync` | — | adopt host machine time + offset (honors bounds) |
| `ClassicyManagerDateTimePause` / `Resume` | — | freeze/unfreeze (`Resume` is a no-op while `boundaryLocked`) |
| `ClassicyManagerDateTimeLock` / `Unlock` | — | lock the control panel UI |

Pure helpers: `toLocalDate(iso, tzOffsetHours)`, `toLocalHMS(iso, tzOffsetHours)`.

---

## 13. URL Opening & Web Shortcuts

File-system entries with `_type: "shortcut"` carry `_url` plus `_openIn`, a
`ClassicyShortcutDisposition`:

- `"classicy"` (default, and the fallback for any invalid value) — opens in an in-desktop WebViewer window; `isSameOriginUrl(url)` decides iframe sandboxing
- `"browser"` — replaces the current page
- `"browser-new"` — new tab (`noopener,noreferrer`)

Programmatic navigation dispatches
`{ type: 'ClassicyDesktopOpenUrl', url: string, disposition?: ClassicyShortcutDisposition }`.
Invalid/non-http URLs raise the desktop error dialog; browser dispositions
are executed exactly once by the auto-mounted `ClassicyOpenUrlController`.
Note the action is on the guarded `ClassicyDesktop*` floor — it can never be
dispatched untrusted (stack scripts cannot navigate the page), so dispatch it
trusted from your own code. `readShortcutDisposition(value)` normalizes
untrusted disposition strings.

---

## 14. Rules & Gotchas for Agents

1. **Always select** when reading the store: `useAppManager(s => s.System.Manager.Applications.apps[id])`. The app slice is `Applications`, not `App`.
2. **Never mutate app/file-system state directly.** Apps change state only by dispatching actions handled by their registered handler; file system changes only via `fs.writeFile`/`mkDir`/`rmDir`/`setMetadata`.
3. **Module-scope registration, render-time reads**: `registerClassicyIcons` (and the other `registerClassicy*` asset registrars, §5), `registerApp`, `registerClassicyFileSystemAdapter`, and HyperCard registrations must run before first render (top-level of an entry module). Registering is module scope; reading an asset is not: use `useClassicyAsset`/`resolveClassicyAsset`, never a module-scope capture of an icon or art URL.
4. **App state schemas are loose and optional**: `z.looseObject` with `.optional()` top-level fields, or the kernel's own writes will "fail" your schema in dev warnings.
5. **Plugin prefix routing is insertion-order first-match**, not longest-match. Register more specific prefixes before general ones, and pick prefixes that don't collide with the built-in `ClassicyWindow*`/`ClassicyDesktop*`/`ClassicyApp*` families except intentionally under `ClassicyApp<YourApp>*`.
6. **Guarded actions can never be scripted**: `ClassicyDesktop*`, `ClassicyWindow*`, `ClassicyAppFinderEmptyTrash`, `ClassicyAppHCEditSetScript`. Allowlisting them is a silent no-op by design.
7. **`defaultState` only applies on first boot** (nothing hydrated). During development, clear `localStorage["classicyDesktopState"]` to see provider default changes.
8. **Window ids are data**: they feed analytics paths and persistence. Keep them stable and free of user content, or set `analyticsPath` explicitly.
9. **Colors are integers** (`0xRRGGBB`), not hex strings, throughout themes and color pickers.
10. **Styles come with the import** — the bundle injects `classicy.css` into `<head>`; the fonts are files in `dist/assets/` registered by the Platinum package (`@classicy/classicy/fonts` is a deprecated no-op). The Platinum package injects its look the same way. Only if a CSP blocks inline `<style>`, link `classicy.css`, then `classicy-platinum.css`, then `classicy-platinum.fonts.css`, first in `<head>` (§1); linking `classicy.css` alone gives a desktop with structure but no look, and leaving out the fonts file gives the browser's fonts. Structure lives in `@layer classicy.base` and the look in `@layer classicy.package`, both declared first, so any unlayered host rule *and any host layer* (Tailwind's preflight in `@layer base`, for example) on the same element and property beats either. Override in `@layer classicy.user` or with plain unlayered rules; put resets that must yield to Classicy in `classicy.base.host` (§1, Cascade layers).
11. Deprecated (still working, avoid in new code): `noDesktopIcon`, `inApplicationsFolder`, `registerAppEventHandler`, `registerClassicyUntrustedActionAllowlist` for app-owned actions, `isXData`-style hand-rolled guards (use `parseAppData`).
12. **Never mount the built-in apps yourself** (`Finder`, `SimpleText`, `HyperCard`, the viewers, `ClassicyControlPanels`, `AppleGuide`) — `ClassicyDesktop` renders them all automatically; mounting them as children double-mounts them. Use the provider's `disable*` props to remove the optional ones.
13. **Never build an action type, path or lookup from a display name.** The `ClassicyApp` `name` prop is the internal name: action types (`ClassicyApp${name}OpenFile`/`CloseFile`), records and analytics use it, and an Appearance Package may show another (§8, "App display overrides"). UI text that names an app reads `useClassicyAppIdentity(id, { name, icon })` (`resolveClassicyAppIdentity` outside React); nothing display-derived is written to the store, localStorage or the file-system journal.

---

## 15. Visual Parity Checks (repository tooling)

For work on Classicy itself (a refactor, an Appearance Package) rather than a
consumer app: `bin/parity/` shoots every Storybook story and four example-app
screens, then compares a before set with an after set pixel for pixel. These
tools live in the repository only, not in the npm package. Full guide:
[`bin/parity/README.md`](../bin/parity/README.md).

**Servers on chosen ports** (record the PIDs and stop them by PID):

```bash
pnpm build:storybook   # stories are shot from the static build, never `storybook dev`
(cd storybook/storybook-static && exec python3 -m http.server 6091 --bind 127.0.0.1) &
(cd example && exec node node_modules/vite/bin/vite.js --port 5391 --strictPort --host 127.0.0.1) &   # app shots
```

**Baseline, after set, compare** (data under the gitignored `.playwright-mcp/parity/`):

```bash
pnpm parity:shoot --base-url http://127.0.0.1:6091 --out .playwright-mcp/parity/x/before   # on the base commit
pnpm parity:app   --port 5391 --out .playwright-mcp/parity/x/before
# ... make the change ...
pnpm parity:shoot --base-url http://127.0.0.1:6091 --out .playwright-mcp/parity/x/after
pnpm parity:app   --port 5391 --out .playwright-mcp/parity/x/after
pnpm parity:compare .playwright-mcp/parity/x/before .playwright-mcp/parity/x/after \
  --summary .playwright-mcp/parity/x/ae.txt
```

`--filter <regex>` limits any command to matching story ids.

- **AE 0** (ImageMagick `compare -metric AE`, no fuzz) means the two PNGs are
  pixel-identical; any other number is the count of differing pixels, and
  `compare` prints each such shot by name and exits 1. A size change is an
  error, never AE 0.
- **Chromium flags** `--disable-gpu --disable-lcd-text --disable-partial-raster`
  are always set: without them about 7% of fresh contexts render rows 1 px
  differently at half-pixel offsets (GPU compositing, subpixel text and tiled
  raster depend on timing). Shots also pin the clock, use a fresh context per
  story, pause animations, and repeat until two frames are identical.
- **Mid-time shots:** animations are paused at t=0, so `shoot --mid` also
  shoots each story that has animations once ready (or is listed in
  `--mid-stories <file>`) as `<id>@mid.png`, every animation paused at
  `--at` (default `50%` of each iteration; or a time, `400ms`) and the fixed
  Date moved on by `--mid-clock`; `compare` compares those shots by name too.
  CSS animations and transitions only: `requestAnimationFrame` and canvas
  drawing are not frozen.
- **Requirements:** Playwright 1.57.0 is a pinned root devDependency (its
  Chromium build must match between a baseline and its after set); ImageMagick
  must be on `PATH`, and the compare stops with an install hint when it is not.
