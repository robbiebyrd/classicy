[Reference index](../AGENT-REFERENCE.md) · §1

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
`"R95 Sans Serif"` and `"Pixelated MS Sans Serif"` faces) and its `dist/assets/` (its fonts, its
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

The desktop is the containing block of everything placed on it and clips it
(`position: relative; overflow: hidden`, a box `ClassicyDesktop` holds at its
origin): its windows, icons and Control Strip are placed from its own corner
and cut at its edges, wherever a host puts it in its page, and it never
scrolls its page or itself, whatever is left past an edge: the browser's
scroll into view of a control it cuts off (a focus, a Tab, a find) stops at
the desktop's box, which is put back at once, and Classicy's own reveals
scroll only a row's own list (§4.1, "Dragging, the desktop's box and the
keyboard"). A host needs no `position` on its container.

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

The `@classicy/classicy/fonts` entry, a no-op through 3.x, was removed in
4.0: delete any `import '@classicy/classicy/fonts'` line.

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
build time from the same face list and rule writer: the twenty-three faces of
Charcoal (with its 12-pixel strike, `"Charcoal 12"`, plain and bold),
ChicagoFLF, Geneva (with its 10-pixel and 9-pixel strikes, `"Geneva 10"` and
`"Geneva 9"`, plain and bold),
AppleGaramond, Monaco, VCR OSD Mono and Apple Guide's body face,
`"Classicy Schoolbook 12"` (plain, bold, italic and bold italic), with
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
nonconforming, when the first PDF opens (in both builds: the UMD bundle, which
carries pdf.js inline, runs it only then too).
`@classicy/classicy/fonts` was removed in 4.0 (the Platinum package
registers its fonts), and `dist/fonts.css` no longer exists.

**Which format to use.** Each package ships an ES build and a UMD bundle:

| Consumer | Use | It resolves |
|---|---|---|
| A browser app through a bundler (Vite, webpack, esbuild, Rollup) | `import` | `dist/classicy.es.js` |
| A Node server (Next.js, Remix, Astro), ES modules | `import` | `dist/classicy.es.js` |
| A Node server or test runner in CommonJS | `require()` (Node 20.19, 22.12 or later) | `dist/classicy.umd.cjs` (also `main`), the UMD bundle |
| A page's `<script>` tag (unpkg, jsDelivr) | the file | `dist/classicy.umd.js` (also `unpkg` and `jsdelivr`), the same bundle byte for byte, globals `classicy`, `classicyAppearancePlatinum`, … |

Each Appearance Package is the same with its own names
(`dist/appearance-platinum.es.js`, `.umd.cjs`, `.umd.js`). The UMD bundle
ships under two names, byte for byte the same file (4.0.0): these packages
are `"type": "module"`, so Node reads `dist/classicy.umd.js` as an ES module
and cannot `require()` it, and runs `dist/classicy.umd.cjs` as CommonJS, which
`main` and the exports map's `require` (under `node`) name; the `.js` name is
for `<script>` tags and CDNs, which the `unpkg` and `jsdelivr` fields name
(jsDelivr serves a `.cjs` file as `application/node` with `nosniff`, which a
browser refuses to run from a `<script>` tag; unpkg serves it as
`text/javascript`). `require()` is supported in Node only. It needs Node 20.19, 22.12 or later
(and every Node from 23.0): the core's UMD bundle requires `react-player`,
which ships ES modules only, and those are the first releases whose own
`require()` loads an ES module without a flag (nodejs/node#55085, "module:
unflag --experimental-require-module", in the
[22.12.0](https://nodejs.org/en/blog/release/v22.12.0) and
[20.19.0](https://nodejs.org/en/blog/release/v20.19.0) notes). The bundle's
first statement, its Node guard (`bin/classicyUmdCommonJs.ts`), asks Node
itself, `process.features.require_module`, when the bundle runs as CommonJS
under Node (never in a browser or a test runner's sandbox), so on an older Node, on 22.10
and 22.11 (where that is off by default) or under `--no-require-module` it
throws an error naming those versions (`import` works there: checked on
20.18.3 and 22.11.0). Node 22.12.x and Node 23 before 23.5 print Node's own
`ExperimentalWarning` the first time `require()` loads an ES module (22.12 and
23.4 only when the `require()` comes from a path outside `node_modules`, a
linked checkout: nodejs/node#55960); 20.19, 22.13 and 23.5 on print it only
under `--trace-require-module` (nodejs/node#56194). Every such Node has
`process.getBuiltinModule` (20.16, 22.3), with which the UMD bundle reaches
Node's `url` module, never a static `require("url")`. For every other
`require` resolver the exports map's `require` is `null`, so a browser bundle
that `require()`s a Classicy package fails at its build, at the `require()`:
esbuild (`--platform=browser`) reports that `"."` `cannot be imported from
package "@classicy/classicy" because it was explicitly disabled by the package
author`, pointing at the `"default": null` under `"require"`, and webpack
(`target: "web"`) that `"." is not
exported under the conditions […"require"…"browser"]`. Use `import` there:
both bundlers would otherwise bundle `dist/classicy.umd.js` as the ES module
it is in a `"type": "module"` package, whose UMD wrapper then finds no
`module`, reads its dependencies from `window` and throws when the page
runs. `main` names `dist/classicy.umd.cjs`, for resolvers that read no
exports map (CommonJS ones).

**Server rendering (Next.js, Remix, Astro).** Every package's bundles load in
Node with no DOM (verify:dist invariant 19, the packages' invariant 11: each
bundle imported and each `.umd.cjs` required in a child Node, once with the
browser's globals deleted and once with Node's own, `localStorage` and
`sessionStorage` failing on any read; 4.0's `.umd.cjs` was required from
the packed tarballs under Node 22.22.3, 22.23.1, 24.19.0, 25.5.0 and
26.7.0, and Node 20.11.1 got the guard's error; story 0223-a0y ran the
`import` half under 20.18.3 and 22.11.0), so a server-rendering host imports Classicy as it is, without
`dynamic(() => import(…), { ssr: false })` or a client-only island.

What renders where: on the server, `ClassicyDesktop` (and `Classicy`) renders
an empty shell, `<div class="classicyDesktop">` with the host's `className`
and `style`. The client's hydration renders the same shell, so nothing can
mismatch, and the desktop draws right after it. Everything the desktop shows
waits for the client: the state saved in `localStorage`, the viewport, the
theme's CSS variables, the asset URLs (relative to the bundle's own URL,
which is a `file:` path on the server), sound and the startup screen. A host
that renders with `createRoot` draws the desktop on its first render, as
before. Lone components outside a desktop (a button, a pop-up menu, a
checkbox on the host's own page) render in full on the server. On the server
the provider builds no analytics instance (its queue timer is never cleared)
and no sound player, and nothing reads `localStorage` or `sessionStorage` (from
Node 25 Node defines both, and without `--localstorage-file` a read throws,
returns an object without `setItem`, or warns), so a server render starts no
timer, raises no warning and logs nothing. Import the Appearance Package
in a module both the server and the browser load (in Next.js's App Router, a
client module: "Next.js (App Router)", below). The
stylesheet still arrives with the JS (`<style id="classicy-styles">`,
inserted when the bundle loads in a browser); a host that wants it in the
server's HTML links `dist/classicy.css` and the package stylesheets, as a
strict-CSP host does.

- **One format per process.** A process that both `import`s and
  `require()`s Classicy loads two separate libraries, each with its own
  store and registries (Node's dual-package hazard): an Appearance Package
  `import`ed registers into the ES library only. Load the core and its
  packages the same way (`verify:host-types` checks it: `host-both.mjs`).
- **Stack traces and source maps.** Node runs `dist/classicy.umd.cjs`
  itself, so a stack trace names that file and its own lines and columns,
  and `--enable-source-maps` maps them through `classicy.umd.js.map`, which
  the bundle's `//# sourceMappingURL=` names under both of its names.
- **TypeScript in CommonJS.** The exports map's `require` has its own
  `types`: each declaration ships again as a `.d.cts` twin
  (`dist/types/src/index.d.cts`), so a `.cts` host, or a CommonJS one on
  `module: node16` or `nodenext`, type-checks `require("@classicy/classicy")`
  with or without `skipLibCheck` (`verify:host-types` checks `node16-cjs`,
  `node16-cjs-lib-check` and `nodenext-cjs`).
- **Jest.** Jest's CommonJS runtime reaches `dist/classicy.umd.cjs`, and the
  bundle runs in the test's own realm (its globals and fake timers). Jest 30 resolves a
  `require()` under `node` in every environment, `jsdom` included. Jest 29's
  `jsdom` environment resolves under `browser` instead, for which the exports
  map's `require` is `null` (`Cannot find module '@classicy/classicy'`), so
  give that environment Node's conditions,
  `testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`
  (every package with a `node` entry, not only Classicy, then resolves to it
  in those tests), or, narrower, map only the Classicy packages to the files
  Node's own resolution gives them, their `.umd.cjs` bundles, and every other
  package keeps the environment's `browser` conditions:

  ```js
  // jest.config.cjs, on Jest 29, instead of customExportConditions
  moduleNameMapper: {
  	"^@classicy/classicy$": require.resolve("@classicy/classicy"), // …/dist/classicy.umd.cjs
  	"^@classicy/appearance-platinum$": require.resolve("@classicy/appearance-platinum"),
  	"^@classicy/appearance-system7$": require.resolve("@classicy/appearance-system7"), // when you load it
  },
  ```

  Its `node` environment needs nothing. The rest is the
  host's in both versions: `react-player`, one of the core's dependencies,
  ships ES modules only, which Jest cannot `require()`, so transform it, and
  jsdom has no `structuredClone` (Platinum calls it when it registers),
  `TextEncoder` (the file system hashes with it when it boots) or
  `TextDecoder` (HyperCard reads stacks with it), so hand the environment
  Node's:

  ```js
  // jest.config.cjs (with @babel/plugin-transform-modules-commonjs installed)
  module.exports = {
  	transform: {
  		"^.+\\.js$": ["babel-jest", { plugins: ["@babel/plugin-transform-modules-commonjs"] }],
  	},
  	transformIgnorePatterns: ["/node_modules/(?!react-player/)"],
  	// testEnvironment: "./jsdom-environment.cjs" for the jsdom tests, and on Jest 29:
  	// testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] },
  };

  // jsdom-environment.cjs
  const { TestEnvironment } = require("jest-environment-jsdom");
  module.exports = class extends TestEnvironment {
  	constructor(...args) {
  		super(...args);
  		Object.assign(this.global, { structuredClone, TextEncoder, TextDecoder });
  	}
  };
  ```

  Jest 29's jsdom (20.0) cannot parse CSS cascade layers, so in each test
  file that loads the core it reports `Could not parse CSS stylesheet` for
  Classicy's stylesheet (Jest 30's jsdom 26 parses it), and Jest maps that
  report's stack through `classicy.umd.js.map`, which cost 1 to 2 s per test
  file where it was measured. An environment that drops those reports, and
  only those, saves both; add this to the constructor above:

  ```js
  	// Jest 29: jsdom 20 cannot parse CSS cascade layers.
  	const virtualConsole = this.dom.virtualConsole;
  	const report = virtualConsole.listeners("jsdomError");
  	virtualConsole.removeAllListeners("jsdomError");
  	virtualConsole.on("jsdomError", (error) => {
  		if (error.type !== "css parsing") for (const listener of report) listener(error);
  	});
  ```

  jsdom plays no audio, so in either version a test that draws the desktop
  logs the sound manager's `Failed to load audio sprite` error (`No codec
  support for selected audio sources.`). Checked against the packed
  packages with Jest 29.7.0 (jest-environment-jsdom 29.7.0, jsdom 20.0.3) and
  Jest 30.5.2 (jest-environment-jsdom 30.5.2, jsdom 26.1.0), each in its
  `node` and `jsdom` environments, with and without the setting: only Jest
  29's `jsdom` environment without it fails (story 0223-a0y). The
  `moduleNameMapper` alternative passed Jest 29.7.0's `node` and `jsdom`
  environments too, with the same output (story 0224-siu).

**Next.js (App Router).** The core's ES build starts with `"use client";`
(verify:dist invariant 20), so Next.js treats `@classicy/classicy` as a
client module: a server component (`app/page.tsx`, a layout) imports
Classicy's components and renders them, with no `"use client"` wrapper file
of the host's. (Without the directive Next.js evaluates the core as a
server module, and the build fails: `TypeError: (0 , V.createContext) is not
a function`.) In a server component every export of
the core is a client reference: render the components, passing them
serializable props (strings, numbers, plain objects, JSX children); a
function prop (`onClick`, a menu item's `onClickFunc`), a call of a function
export (`registerApp`, `registerClassicyIcons`, `classicyLog`) and a
constant's value belong in a client module. Route handlers, server actions
and `generateMetadata` run in that same server layer and have no client
module to move a call into, so they cannot call any Classicy function: React
refuses to call a client reference on the server (a route handler or server
action calling `getAllThemes()` answers 500 with `Attempted to call
getAllThemes() from the server but getAllThemes is on the client`).

The Pages Router needs none of this: its pages are not server components, so
a page imports the core and an Appearance Package as in any React app, with
no client file, and `getServerSideProps` may call Classicy's functions
(checked with a page that imports Platinum and `Classicy` and calls
`getAllThemes()` in `getServerSideProps`). The directive matters only to a
React Server Components bundler: a host without one (a Vite app, Remix or
React Router in framework mode, Astro, webpack, esbuild, Jest) is unaffected.
The one trace is a warning from Rollup used on its own: bundling the core it
prints `MODULE_LEVEL_DIRECTIVE: … Module level directives cause errors when
bundled, "use client" in "…/classicy.es.js" was ignored.` once per build. It
is harmless (Rollup drops the directive, which only an RSC bundler reads);
silence it in the host's Rollup config:

```js
// rollup.config.mjs
export default {
    // …
    onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && warning.message.includes('"use client"')) return;
        warn(warning);
    },
};
```

A Vite build prints nothing (checked with Vite 7.3.7, with and without
`@vitejs/plugin-react`, which filters this warning itself), and neither do
esbuild (0.28.2) or webpack (5.113.0).

The Appearance Packages carry no directive (their invariant 12): a package
registers itself when it runs, which must happen in the browser, so import
it from a client module, either the client component that renders the
desktop or, when server components render it, a client component of one
import that the root layout renders (the browser runs a client module a
server component imports only when the page renders one of its exports).
Imported from a server
component, it fails the build (`Attempted to call
encodeClassicyPixelArtRows() from the server but encodeClassicyPixelArtRows
is on the client`); were it a client module, that import would build and
never run, and the desktop would draw its "No Appearance Package is loaded"
screen.

```tsx
// app/classicy-packages.tsx
"use client";
import "@classicy/appearance-platinum";

export function ClassicyPackages() {
    return null;
}

// app/layout.tsx (a server component)
import { ClassicyPackages } from "./classicy-packages";

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body>
                <ClassicyPackages />
                {children}
            </body>
        </html>
    );
}

// app/page.tsx (a server component)
import { Classicy, ClassicyApp, ClassicyButton, ClassicyWindow } from "@classicy/classicy";

export default function Page() {
    return (
        <Classicy style={{ height: "100vh" }}>
            <ClassicyApp id="Hello.app" name="Hello" icon="/hello.svg">
                <ClassicyWindow id="hello" appId="Hello.app" title="Hello" defaultWindow>
                    <p>Rendered by a server component.</p>
                    <ClassicyButton>OK</ClassicyButton>
                </ClassicyWindow>
            </ClassicyApp>
        </Classicy>
    );
}
```

The page prerenders the desktop's empty shell (above), and the desktop
draws after hydration, with no hydration warning. The packages' files need
no setting: Next.js's bundler (Turbopack, its default, or webpack with
`next build --webpack`) reads each `new URL("assets/…", import.meta.url)`,
copies the file into its build and serves it under `/_next/static/media/`,
so nothing is copied into `public/`; no `transpilePackages` or
`serverExternalPackages` entry is needed either. Checked with Next.js 16.4.6
(React 19.3.1) on both bundlers, from the packed packages: `next build` and
`next start`, the Platinum desktop drawn in Chromium and Firefox with its
fonts, art and sprites loaded and no console error, and `next dev`, all
three routes drawn with no hydration warning (React reports hydration
mismatches in full only in development) (story 0224-siu).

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
`startupWordmark`, `bootScreen`, `controlStrip`, `themeLinks`,
`windowDragFeedback`, `userName`, `onLogOff`, `shutdownCommands`,
`sessionLock`, `className`,
`style`; §4) go to the desktop, whose root `#classicyDesktop` takes
`className` and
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
| `fileSystemStorageKey` | `string` | `"classicyStorage"` | The `localStorage` key the desktop's file system is kept under: the Finder's, every built-in app's and Recent Items', and that of every `useClassicyFileSystem()` / `useClassicyFileSystemAccessor()` called without a key of its own (published to reducers store-free, for Recent Documents, while the provider is mounted: on commit, before any child's effects, never by a render that does not commit; with two providers on one page, which share one store, the first mounted that is still mounted wins) |
| `defaultFileSystemSeedMigrations` | `ClassicyFileSystemSeedMigration[]` | — | Corrections applied to a **returning** visitor's persisted tree (see `ClassicyFileSystemSeedMigrations.ts`), after the core's own `DefaultFSSeedMigrations` (skipped in `"exclusive"` mode). Without an `id` an op runs every boot, kept harmless by its guards (`ifData`, or `ifUrl` on `delete`); with one it runs once per storage key, recorded in `localStorage["<key>:seedMigrations"]`, and a fresh seed records it unrun. Give every `add` an id, or a deleted entry returns on the next boot |
| `disableSimpleText`, `disablePDFViewer`, `disableMoviePlayer`, `disablePictureViewer`, `disableHyperCard`, `disableWebViewer`, `disableCalculator` | `boolean` | `false` | Turn off individual built-in apps. `ClassicyDesktop` also clears what a disabled app saved earlier (Apple-menu entry, icon record, open record; `classicyDisabledDefaultAppCleanup`, `ClassicyDisabledDefaultApps.ts`) unless the app is mounted anyway |
| `defaultMuted` | `boolean` | `false` | Boot with sound off (first mount only; not persisted) |
| `clockPersistence` | `"offset" \| "absolute"` | `"offset"` | How the desktop state saves the virtual clock (§12, "Clock persistence"): `"offset"` its lead over the host's clock, so it runs on while the page is closed and the minute tick changes nothing saved; `"absolute"` the moment it last showed, so a reload resumes there. A developer's choice, never saved. Projects that run the clock on real time as a playback position, such as 911realtime.org, set `"absolute"` |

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
and desktop state adapters (`isClassicySessionWritable()`; a desktop state
snapshot that comes due meanwhile is sent once this tab may write); while the lock's answer is
pending nothing mounts and writes wait, landing once it is granted
(`onClassicySessionOwned`). Another tab draws `ClassicySessionElsewhere`
("This desktop is open in another tab", **Use Here**) and writes nothing;
journal entries made while the answer is pending reach the adapters
(`onChange`) once it is granted, and the journal count is saved then.
Use Here (`takeOverClassicySession()`, a promise) asks the holder over the
channel; the holder answers (`ack`), writes what it has pending
(`onClassicySessionReleasing`, each returning `false` when its write failed;
a due desktop state snapshot is sent then too)
and, if one failed, refuses (`refused`: it keeps the desktop and the promise
rejects with `ClassicySessionTakeoverError`, `reason: "refused"`, which the
screen reports); else it stops writing, waits up to
`CLASSICY_SESSION_HANDOFF_WAIT_MS` (5 s) for adapter calls still running
(`onClassicySessionHandoff`, `settleClassicyFileSystemAdapterHooks`, which
waits for both adapters' calls) and
lets the lock go, and the asking tab reloads holding it. A holder that does
not answer within `CLASSICY_SESSION_ACK_TIMEOUT_MS` (2 s; no channel, a
stuck page) has the lock taken (`steal`), and on seeing it taken stops
writing. A tab still running a release from before 3.11 knows no lock and
keeps writing until it is reloaded. Without the Web Locks API, a refused
lock request (writes then go ahead, held ones first), or
`sessionLock={false}` (Storybook passes it), nothing is locked and every tab
writes, the last write winning, as before.
Because persisted state wins over
`defaultState`, clearing that key resets the desktop. A host can mirror it
to its own backend with `registerClassicyStateAdapter` (§7, "Mirroring the
desktop state").
